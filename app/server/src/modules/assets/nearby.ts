import type pg from 'pg';

type Db = Pick<pg.Pool, 'query'>;

export interface NearbyAsset {
  id: number;
  asset_no: string;
  name: string;
  distance_m: number;
}

// Nearby-asset check (D-002, geo-postgis): same category, not deleted, never the asset being edited.
// Distance is in metres on geography, from the stored 6-decimal coordinates. The test is inclusive: an asset exactly
// at the radius is nearby. ST_DWithin alone can differ from ST_Distance in the last digits, so the index prefilter
// is widened by 1 cm and ST_Distance <= radius decides.
export async function findNearby(
  db: Db,
  p: { categoryId: number; lng: number; lat: number; radiusM: number; excludeId: number | null },
): Promise<NearbyAsset[]> {
  const { rows } = await db.query<{ id: string; asset_no: string; name: string; dist_m: number }>(
    `SELECT id, asset_no, name, ST_Distance(location::geography, pt.g) AS dist_m
       FROM asset, (SELECT ST_SetSRID(ST_MakePoint($2, $3), 4326)::geography AS g) pt
      WHERE category_id = $1 AND deleted_at IS NULL AND id <> COALESCE($4::bigint, -1)
        AND ST_DWithin(location::geography, pt.g, $5::float8 + 0.01) -- uses the index; the exact test follows
        AND ST_Distance(location::geography, pt.g) <= $5::float8
      ORDER BY dist_m, id
      LIMIT 5`,
    [p.categoryId, p.lng, p.lat, p.excludeId, p.radiusM],
  );
  return rows.map((r) => ({ id: Number(r.id), asset_no: r.asset_no, name: r.name, distance_m: Math.round(r.dist_m * 100) / 100 }));
}
