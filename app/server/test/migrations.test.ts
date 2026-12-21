import { afterAll, describe, expect, it } from 'vitest';
import { testPool } from './db';

const pool = testPool();
afterAll(() => pool.end());

// Active tables after V2-T10 contract migration (007_contract_drops.sql).
const TABLES = [
  'app_user', 'category', 'asset', 'asset_photo',
  'boundary', 'session', 'login_throttle', 'schema_migrations',
];

const DROPPED_TABLES = ['user_district', 'asset_history', 'import_job'];

const INDEXES = [
  'app_user_username_uq',
  'boundary_key',
  'boundary_geom_gist',
  'category_name_ar_key',
  'category_name_en_key',
  'asset_no_uq',
  'asset_location_gist',
  'asset_active_location_gist',
  'asset_active_category_idx',
  'asset_active_status_idx',
  'asset_created_by_request_id_uq',
  'asset_photo_position_uq',
];

describe('schema after migrations 001..007 (V2-T10)', () => {
  it('applies and records every migration including 007_contract_drops.sql', async () => {
    const res = await pool.query<{ name: string }>('SELECT name FROM schema_migrations ORDER BY name');
    const names = res.rows.map((r) => r.name);
    expect(names).toEqual(expect.arrayContaining([
      '001_init.sql',
      '002_login_throttle.sql',
      '003_roles_expand.sql',
      '004_country_layer_expand.sql',
      '005_asset_request_id.sql',
      '006_category_unique_expand.sql',
      '007_contract_drops.sql',
    ]));
  });

  it('keeps every active table and has dropped obsolete tables', async () => {
    const res = await pool.query<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'",
    );
    const names = res.rows.map((r) => r.table_name);
    for (const t of TABLES) expect(names).toContain(t);
    for (const t of DROPPED_TABLES) expect(names).not.toContain(t);
  });

  it('keeps every active index and unique key', async () => {
    const res = await pool.query<{ indexname: string }>(
      "SELECT indexname FROM pg_indexes WHERE schemaname = 'public'",
    );
    const names = res.rows.map((r) => r.indexname);
    for (const i of INDEXES) expect(names).toContain(i);
    expect(names).not.toContain('asset_history_asset_idx');
  });

  it('makes the active-asset indexes partial (WHERE deleted_at IS NULL)', async () => {
    const res = await pool.query<{ indexname: string; indexdef: string }>(
      "SELECT indexname, indexdef FROM pg_indexes WHERE indexname LIKE 'asset_active_%'",
    );
    expect(res.rows).toHaveLength(3);
    for (const row of res.rows) expect(row.indexdef).toContain('WHERE (deleted_at IS NULL)');
  });

  it('uses GiST on the location and boundary geometry', async () => {
    const res = await pool.query<{ indexname: string; indexdef: string }>(
      "SELECT indexname, indexdef FROM pg_indexes WHERE indexname IN ('asset_location_gist','boundary_geom_gist')",
    );
    expect(res.rows).toHaveLength(2);
    for (const row of res.rows) expect(row.indexdef).toContain('USING gist');
  });

  it('installs the postgis and citext extensions and keeps ga_norm_ar for asset search', async () => {
    const res = await pool.query<{ extname: string }>('SELECT extname FROM pg_extension');
    const names = res.rows.map((r) => r.extname);
    expect(names).toEqual(expect.arrayContaining(['postgis', 'citext']));
    const fn = await pool.query("SELECT 1 FROM pg_proc WHERE proname = 'ga_norm_ar'");
    expect(fn.rowCount).toBe(1);
  });

  it('creates the asset number sequence', async () => {
    const res = await pool.query("SELECT 1 FROM pg_class WHERE relname = 'asset_no_seq' AND relkind = 'S'");
    expect(res.rowCount).toBe(1);
  });

  it('seeds the three categories without nearby_distance_m', async () => {
    const res = await pool.query<{ name_en: string }>('SELECT name_en FROM category ORDER BY name_en');
    expect(res.rows.map((r) => r.name_en)).toEqual(['Guide signs', 'Street lights', 'Trees']);
    const col = await pool.query(
      "SELECT 1 FROM information_schema.columns WHERE table_name = 'category' AND column_name = 'nearby_distance_m'",
    );
    expect(col.rowCount).toBe(0);
  });
});
