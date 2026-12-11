import type pg from 'pg';

interface Db {
  query<R extends pg.QueryResultRow = pg.QueryResultRow>(text: string, values?: unknown[]): Promise<pg.QueryResult<R>>;
}

// The Eastern Province in the service's province layer (D-062).
export const EASTERN_PROVINCE_CODE = '105';

// Spatial checks on the local copy of the boundaries, so they keep working if the map service is down (D-060).
// Arguments are (lng, lat), in that order. ST_Covers, so a point on a border counts as inside.

export async function isInsideProvince(db: Db, lng: number, lat: number): Promise<boolean> {
  const r = await db.query<{ ok: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM boundary
       WHERE layer = 'province' AND code = $3
         AND ST_Covers(geom, ST_SetSRID(ST_MakePoint($1, $2), 4326))
     ) AS ok`,
    [lng, lat, EASTERN_PROVINCE_CODE],
  );
  return r.rows[0]!.ok;
}

export interface DistrictHit {
  id: string;
  code: string;
  muni_code: string | null;
  name_ar: string;
  name_en: string | null;
  parent_code: string | null;
}

// The district that covers the point; when two share the border point, the lowest id.
export async function districtAt(db: Db, lng: number, lat: number): Promise<DistrictHit | null> {
  const r = await db.query<DistrictHit>(
    `SELECT id, code, muni_code, name_ar, name_en, parent_code
     FROM boundary
     WHERE layer = 'district' AND ST_Covers(geom, ST_SetSRID(ST_MakePoint($1, $2), 4326))
     ORDER BY id LIMIT 1`,
    [lng, lat],
  );
  return r.rows[0] ?? null;
}

// Geofence (D-012, D-019): the point is inside any of the user's districts.
export async function isInsideUserDistricts(db: Db, userId: number, lng: number, lat: number): Promise<boolean> {
  const r = await db.query<{ ok: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM user_district ud
       JOIN boundary b ON b.id = ud.boundary_id AND b.layer = 'district'
       WHERE ud.user_id = $1 AND ST_Covers(b.geom, ST_SetSRID(ST_MakePoint($2, $3), 4326))
     ) AS ok`,
    [userId, lng, lat],
  );
  return r.rows[0]!.ok;
}

// True when the Eastern Province and at least one district are loaded.
export async function boundariesLoaded(db: Db): Promise<boolean> {
  const r = await db.query<{ ok: boolean }>(
    `SELECT EXISTS (SELECT 1 FROM boundary WHERE layer = 'province' AND code = $1)
        AND EXISTS (SELECT 1 FROM boundary WHERE layer = 'district') AS ok`,
    [EASTERN_PROVINCE_CODE],
  );
  return r.rows[0]!.ok;
}
