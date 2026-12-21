import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type pg from 'pg';

// The Kingdom of Saudi Arabia as one polygon file bundled with the app (V2-T3, source and licence in app/data/boundary/LICENSE.md).
export const COUNTRY_FILE = fileURLToPath(new URL('../../../../data/boundary/saudi-arabia-adm0.geojson', import.meta.url));
export const COUNTRY_CODE = 'SAU';

interface Query {
  query<R extends pg.QueryResultRow = pg.QueryResultRow>(text: string, values?: unknown[]): Promise<pg.QueryResult<R>>;
}
type Db = Query;
type Pool = Query & Pick<pg.Pool, 'connect'>;

export interface LoadResult {
  loaded: boolean; // false: the stored row already matches the file
  repaired: boolean; // true: ST_MakeValid had to fix the polygon
  hash: string;
}

// The Kingdom lies inside these limits; a file outside them is not this country (or has latitude and longitude swapped).
const LNG: [number, number] = [34, 56];
const LAT: [number, number] = [15, 33];

function walk(coords: unknown, visit: (lng: number, lat: number) => void): void {
  if (Array.isArray(coords) && typeof coords[0] === 'number') visit(coords[0] as number, coords[1] as number);
  else if (Array.isArray(coords)) for (const c of coords) walk(c, visit);
}

function checkFile(json: unknown): string {
  const fc = json as { type?: string; features?: { geometry?: { type?: string; coordinates?: unknown } }[] };
  if (fc?.type !== 'FeatureCollection' || !Array.isArray(fc.features) || fc.features.length !== 1) {
    throw new Error('The boundary file must be a FeatureCollection with one feature');
  }
  const g = fc.features[0]!.geometry;
  if (!g || (g.type !== 'Polygon' && g.type !== 'MultiPolygon')) throw new Error('The boundary geometry must be a Polygon or MultiPolygon');
  let bad = 0;
  walk(g.coordinates, (lng, lat) => {
    if (!(lng >= LNG[0] && lng <= LNG[1] && lat >= LAT[0] && lat <= LAT[1])) bad++;
  });
  if (bad > 0) throw new Error(`${bad} boundary coordinates are out of range (longitude ${LNG.join('..')}, latitude ${LAT.join('..')})`);
  return JSON.stringify(g);
}

// Reads and checks the file, then replaces the one country row in one transaction. Same file (same hash): nothing is written.
// `force` writes anyway. Errors leave the stored boundary as it was.
export async function loadCountry(db: Pool, file: string = COUNTRY_FILE, opts: { force?: boolean } = {}): Promise<LoadResult> {
  const raw = await readFile(file);
  const hash = createHash('sha256').update(raw).digest('hex');
  const geometry = checkFile(JSON.parse(raw.toString('utf8')));

  if (!opts.force) {
    const cur = await db.query<{ source_hash: string | null }>("SELECT source_hash FROM boundary WHERE layer = 'country' AND code = $1", [COUNTRY_CODE]);
    if (cur.rows.length === 1 && cur.rows[0]!.source_hash === hash) return { loaded: false, repaired: false, hash };
  }

  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const v = await client.query<{ valid: boolean }>('SELECT ST_IsValid(ST_SetSRID(ST_GeomFromGeoJSON($1), 4326)) AS valid', [geometry]);
    const repaired = !v.rows[0]!.valid;
    await client.query("DELETE FROM boundary WHERE layer = 'country'");
    await client.query(
      `INSERT INTO boundary (layer, code, name_ar, name_en, source_hash, geom)
       VALUES ('country', $1, 'المملكة العربية السعودية', 'Kingdom of Saudi Arabia', $2,
               ST_Multi(ST_CollectionExtract(ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON($3), 4326)), 3)))`,
      [COUNTRY_CODE, hash, geometry],
    );
    const ok = await client.query<{ valid: boolean }>("SELECT ST_IsValid(geom) AS valid FROM boundary WHERE layer = 'country'");
    if (!ok.rows[0]!.valid) throw new Error('The stored country boundary is not valid');
    await client.query('COMMIT');
    return { loaded: true, repaired, hash };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
}

// Arguments are (lng, lat), in that order. ST_Covers, so a point on the border counts as inside; there is no tolerance margin.
export async function isInsideKingdom(db: Db, lng: number, lat: number): Promise<boolean> {
  const r = await db.query<{ ok: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM boundary WHERE layer = 'country' AND ST_Covers(geom, ST_SetSRID(ST_MakePoint($1, $2), 4326))
     ) AS ok`,
    [lng, lat],
  );
  return r.rows[0]!.ok;
}

export async function boundaryLoaded(db: Db): Promise<boolean> {
  const r = await db.query<{ ok: boolean }>("SELECT EXISTS (SELECT 1 FROM boundary WHERE layer = 'country') AS ok");
  return r.rows[0]!.ok;
}
