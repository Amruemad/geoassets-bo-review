import { afterAll, describe, expect, it } from 'vitest';
import { testPool } from './db';

const pool = testPool();
afterAll(() => pool.end());

const TABLES = [
  'app_user', 'user_district', 'category', 'asset', 'asset_photo',
  'asset_history', 'boundary', 'import_job', 'session', 'schema_migrations',
];

// Every index and unique key named in architecture.md section 5.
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
  'asset_photo_position_uq',
  'asset_history_asset_idx',
];

describe('migration 001_init (architecture section 5)', () => {
  it('applies the migration and records it', async () => {
    const res = await pool.query("SELECT name FROM schema_migrations WHERE name = '001_init.sql'");
    expect(res.rowCount).toBe(1);
  });

  it('creates every table', async () => {
    const res = await pool.query<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'",
    );
    const names = res.rows.map((r) => r.table_name);
    for (const t of TABLES) expect(names).toContain(t);
  });

  it('creates every index and unique key', async () => {
    const res = await pool.query<{ indexname: string }>(
      "SELECT indexname FROM pg_indexes WHERE schemaname = 'public'",
    );
    const names = res.rows.map((r) => r.indexname);
    for (const i of INDEXES) expect(names).toContain(i);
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

  it('installs the postgis and citext extensions', async () => {
    const res = await pool.query<{ extname: string }>('SELECT extname FROM pg_extension');
    const names = res.rows.map((r) => r.extname);
    expect(names).toEqual(expect.arrayContaining(['postgis', 'citext']));
  });

  it('creates the asset number sequence', async () => {
    const res = await pool.query("SELECT 1 FROM pg_class WHERE relname = 'asset_no_seq' AND relkind = 'S'");
    expect(res.rowCount).toBe(1);
  });

  it('seeds the three categories with a 10 m nearby distance (D-046)', async () => {
    const res = await pool.query<{ name_en: string; nearby_distance_m: number }>(
      'SELECT name_en, nearby_distance_m FROM category ORDER BY name_en',
    );
    expect(res.rows.map((r) => r.name_en)).toEqual(['Guide signs', 'Street lights', 'Trees']);
    expect(res.rows.every((r) => r.nearby_distance_m === 10)).toBe(true);
  });

  it('keeps the asset_history action list to the audited events', async () => {
    const res = await pool.query<{ def: string }>(
      "SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conrelid = 'asset_history'::regclass AND contype = 'c'",
    );
    const defs = res.rows.map((r) => r.def).join(' ');
    for (const action of ['create', 'edit', 'status', 'delete', 'restore', 'import']) {
      expect(defs).toContain(`'${action}'`);
    }
  });
});
