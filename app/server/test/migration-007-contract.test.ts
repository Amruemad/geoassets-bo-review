import { afterAll, describe, expect, it } from 'vitest';
import { testPool } from './db';

const pool = testPool();
afterAll(() => pool.end());

describe('migration 007_contract_drops (V2-T10)', () => {
  it('is recorded as applied', async () => {
    const r = await pool.query("SELECT 1 FROM schema_migrations WHERE name = '007_contract_drops.sql'");
    expect(r.rowCount).toBe(1);
  });

  it('drops obsolete tables and columns and keeps ga_norm_ar', async () => {
    const tables = await pool.query<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('user_district', 'asset_history', 'import_job')",
    );
    expect(tables.rows).toEqual([]);

    const cols = await pool.query<{ table_name: string; column_name: string }>(
      "SELECT table_name, column_name FROM information_schema.columns WHERE (table_name = 'app_user' AND column_name = 'geofence_on') OR (table_name = 'category' AND column_name = 'nearby_distance_m')",
    );
    expect(cols.rows).toEqual([]);

    const fn = await pool.query("SELECT 1 FROM pg_proc WHERE proname = 'ga_norm_ar'");
    expect(fn.rowCount).toBe(1);
  });

  it('enforces asset_photo position = 1 and boundary layer = country', async () => {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      const u = await c.query<{ id: string }>(
        "INSERT INTO app_user (username, full_name, role, password_hash) VALUES ('t_c007_' || md5(random()::text), 'T', 'admin', 'x') RETURNING id",
      );
      const a = await c.query<{ id: string }>(
        `INSERT INTO asset (name, category_id, status, location, created_by)
         VALUES ('t c007', (SELECT id FROM category LIMIT 1), 'good', ST_SetSRID(ST_MakePoint(46.7, 24.7), 4326), $1) RETURNING id`,
        [u.rows[0]!.id],
      );
      await c.query('SAVEPOINT s_photo');
      await expect(
        c.query(
          "INSERT INTO asset_photo (asset_id, file_name, width, height, bytes, position) VALUES ($1, 'bad.jpg', 10, 10, 100, 2)",
          [a.rows[0]!.id],
        ),
      ).rejects.toThrow(/asset_photo_position_check/);
      await c.query('ROLLBACK TO SAVEPOINT s_photo');

      await c.query('SAVEPOINT s_bnd');
      await expect(
        c.query(
          "INSERT INTO boundary (layer, code, name_ar, geom) VALUES ('province', '999', 'ت', ST_Multi(ST_GeomFromText('POLYGON((46 24,47 24,47 25,46 25,46 24))', 4326)))",
        ),
      ).rejects.toThrow(/boundary_layer_check/);
      await c.query('ROLLBACK TO SAVEPOINT s_bnd');
    } finally {
      await c.query('ROLLBACK').catch(() => undefined);
      c.release();
    }
  });

  it('leaves only country rows in boundary and position = 1 rows in asset_photo', async () => {
    const bnd = await pool.query("SELECT count(*)::int AS n FROM boundary WHERE layer <> 'country'");
    expect(bnd.rows[0].n).toBe(0);
    const photos = await pool.query('SELECT count(*)::int AS n FROM asset_photo WHERE position > 1');
    expect(photos.rows[0].n).toBe(0);
  });
});
