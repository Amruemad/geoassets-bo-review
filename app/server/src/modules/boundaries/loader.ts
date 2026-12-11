import type pg from 'pg';
import { LAYERS, normalizeLayer, type Layer, type Skipped } from './normalize';
import { fetchLayer, MAP_SERVICE_URL, BoundaryServiceError, type FetchOptions, type LayerData } from './service';

export { BoundaryServiceError, MAP_SERVICE_URL };

interface Db {
  query<R extends pg.QueryResultRow = pg.QueryResultRow>(text: string, values?: unknown[]): Promise<pg.QueryResult<R>>;
}

// Step 1, network only: nothing is written, so a failure leaves the loaded copy as it was.
export async function fetchBoundaries(baseUrl: string = MAP_SERVICE_URL, opts: FetchOptions = {}): Promise<LayerData[]> {
  const out: LayerData[] = [];
  for (const spec of LAYERS) out.push(await fetchLayer(baseUrl, spec.id, opts));
  return out;
}

export interface LayerReport {
  layer: Layer;
  service: number;
  loaded: number; // rows stored (one per key)
  merged: number; // extra features folded into an existing key
  skipped: number;
}

export interface LoadReport {
  layers: LayerReport[];
  skipped: Skipped[];
}

// Step 2: upsert on (layer, muni_code, code); the row id stays, so user_district links stay valid.
// The caller owns the transaction. Geometries go through ST_MakeValid and are stored as MultiPolygon in 4326.
export async function applyBoundaries(db: Db, data: LayerData[]): Promise<LoadReport> {
  const report: LoadReport = { layers: [], skipped: [] };
  for (const spec of LAYERS) {
    const d = data.find((x) => x.layerId === spec.id);
    if (!d) throw new Error(`Layer ${spec.id} (${spec.layer}) is missing from the fetched data`);
    const { rows, skipped, merged } = normalizeLayer(spec, d.meta, d.features);
    for (const r of rows) {
      await db.query(
        `INSERT INTO boundary (layer, muni_code, code, name_ar, name_en, parent_code, geom)
         VALUES ($1, $2, $3, $4, $5, $6,
                 ST_Multi(ST_CollectionExtract(ST_MakeValid(
                   (SELECT ST_Union(ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON(g), 4326))) FROM unnest($7::text[]) g)), 3)))
         ON CONFLICT ON CONSTRAINT boundary_key DO UPDATE SET
           name_ar = EXCLUDED.name_ar, name_en = EXCLUDED.name_en,
           parent_code = EXCLUDED.parent_code, geom = EXCLUDED.geom, loaded_at = now()`,
        [r.layer, r.muniCode, r.code, r.nameAr, r.nameEn, r.parentCode, r.geometries],
      );
    }
    report.layers.push({ layer: spec.layer, service: d.serviceCount, loaded: rows.length, merged, skipped: skipped.length });
    report.skipped.push(...skipped);
  }
  await verifyBoundaries(db);
  return report;
}

// Every stored geometry must be valid (the Eastern Province is invalid as served, D-066).
async function verifyBoundaries(db: Db): Promise<void> {
  const bad = await db.query('SELECT layer, code FROM boundary WHERE NOT ST_IsValid(geom)');
  if (bad.rowCount) throw new Error(`${bad.rowCount} stored boundary geometries are invalid after load`);
}

// Fetch, then write everything in one transaction. Throws without touching the data on a network failure.
export async function loadBoundaries(pool: pg.Pool, baseUrl: string = MAP_SERVICE_URL, opts: FetchOptions = {}): Promise<LoadReport> {
  const data = await fetchBoundaries(baseUrl, opts);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const report = await applyBoundaries(client, data);
    await client.query('COMMIT');
    return report;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
