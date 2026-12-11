import pg from 'pg';
import { afterAll, describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config';
import { migrate } from '../src/migrate';
import { testPool } from './db';
import { loadTestEnv } from './test-env';

const owner = testPool();
const config = loadConfig(loadTestEnv());
const appPool = new pg.Pool({ connectionString: config.appDatabaseUrl, max: 2 });

afterAll(async () => {
  await appPool.end();
  await owner.end();
});

describe('the running app connects as geo_app (D-086, NFR-009)', () => {
  it('logs in as geo_app, not as the owner', async () => {
    const { rows } = await appPool.query<{ current_user: string; is_super: string }>(
      "SELECT current_user, current_setting('is_superuser') AS is_super",
    );
    expect(rows[0]).toEqual({ current_user: 'geo_app', is_super: 'off' });
  });

  it('can insert asset history but cannot UPDATE it at runtime', async () => {
    const c = await appPool.connect();
    try {
      await c.query('BEGIN');
      const u = await c.query<{ id: string }>(
        "INSERT INTO app_user (username, full_name, role, password_hash) VALUES ('t_role_' || md5(random()::text), 'T', 'admin', 'x') RETURNING id",
      );
      const a = await c.query<{ id: string }>(
        `INSERT INTO asset (name, category_id, status, location, created_by)
         VALUES ('t role', (SELECT id FROM category LIMIT 1), 'good', ST_SetSRID(ST_MakePoint(50.1, 26.4), 4326), $1) RETURNING id`,
        [u.rows[0]!.id],
      );
      await c.query("INSERT INTO asset_history (asset_id, user_id, action) VALUES ($1, $2, 'create')", [
        a.rows[0]!.id,
        u.rows[0]!.id,
      ]);
      await c.query('SAVEPOINT s1');
      await expect(c.query("UPDATE asset_history SET action = 'edit'")).rejects.toThrow(/permission denied/);
      await c.query('ROLLBACK TO SAVEPOINT s1');
      await expect(c.query('DELETE FROM asset_history')).rejects.toThrow(/permission denied/);
    } finally {
      await c.query('ROLLBACK').catch(() => undefined);
      c.release();
    }
  });

  it('cannot read the migration bookkeeping table', async () => {
    await expect(appPool.query('SELECT * FROM schema_migrations')).rejects.toThrow(/permission denied/);
  });
});

describe('migrate() sets the app role password (D-086)', () => {
  it('is idempotent and keeps the password usable', async () => {
    const applied = await migrate(config.databaseUrl, undefined, { appDbPassword: loadTestEnv().APP_DB_PASSWORD });
    expect(applied).toEqual([]);
    const c = new pg.Client({ connectionString: config.appDatabaseUrl });
    await c.connect();
    await c.end();
  });

  it('escapes a password that contains quotes', async () => {
    const tricky = "a'b\"c;--";
    try {
      await migrate(config.databaseUrl, undefined, { appDbPassword: tricky });
      const bad = new pg.Client({ connectionString: config.appDatabaseUrl });
      await expect(bad.connect()).rejects.toThrow(/password authentication failed/);
      const url = new URL(config.appDatabaseUrl);
      url.password = tricky;
      const good = new pg.Client({ connectionString: url.toString() });
      await good.connect();
      await good.end();
    } finally {
      // restore the real password for the other tests
      await migrate(config.databaseUrl, undefined, { appDbPassword: loadTestEnv().APP_DB_PASSWORD });
    }
  });

  it('does not touch the role when no password is given', async () => {
    await migrate(config.databaseUrl);
    const c = new pg.Client({ connectionString: config.appDatabaseUrl });
    await c.connect();
    await c.end();
  });
});
