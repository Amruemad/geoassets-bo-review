import { normalizeArabic } from '@geoassets/shared';
import type pg from 'pg';
import type { AssetValues } from '../assets/rules';
import type { ImportMode } from '../assets/service';

type Db = pg.PoolClient;

// The name as compared for duplicates (US-035 AC2 to AC4): Arabic letter forms and digits, case and repeated spaces ignored.
// The SQL below applies the same steps to the stored name (ga_norm_ar is the SQL twin of normalizeArabic).
export const duplicateKey = (name: string): string => normalizeArabic(name).replace(/\s+/g, ' ').toLowerCase();

// Exact duplicate = same category, the same stored 6-decimal place and the same normalized name, among assets that are
// not deleted (D-031). Status and notes are not compared. Includes the rows saved earlier in the same file (D-041).
export const importMode: ImportMode = {
  async findDuplicate(db: Db, v: AssetValues): Promise<string | null> {
    const { rows } = await db.query<{ asset_no: string }>(
      `SELECT a.asset_no
         FROM asset a, (SELECT ST_SetSRID(ST_MakePoint($2, $3), 4326) AS g) pt
        WHERE a.category_id = $1 AND a.deleted_at IS NULL
          AND a.location && pt.g AND ST_Equals(a.location, pt.g)
          AND lower(regexp_replace(ga_norm_ar(a.name), '\\s+', ' ', 'g')) = $4
        ORDER BY a.id
        LIMIT 1`,
      [v.category_id, v.lng, v.lat, duplicateKey(v.name)],
    );
    return rows[0]?.asset_no ?? null;
  },
};
