import { afterAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { testPool } from './db';

const pool = testPool();
afterAll(() => pool.end());

// Runs the body inside a transaction as the app role geo_app, then rolls back.
async function asAppRole(body: (c: pg.PoolClient) => Promise<void>): Promise<void> {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    // Fixture as the owner: one user, one asset. Rolled back at the end.
    const u = await c.query<{ id: string }>(
      "INSERT INTO app_user (username, full_name, role, password_hash) VALUES ('role_test_' || md5(random()::text), 'Test', 'admin', 'x') RETURNING id",
    );
    const a = await c.query<{ id: string }>(
      `INSERT INTO asset (name, category_id, status, location, created_by)
       VALUES ('Role test', (SELECT id FROM category LIMIT 1), 'good', ST_SetSRID(ST_MakePoint(50.1, 26.4), 4326), $1)
       RETURNING id`,
      [u.rows[0]!.id],
    );
    await c.query('SET LOCAL ROLE geo_app');
    await body(c);
    void a;
  } finally {
    await c.query('ROLLBACK').catch(() => undefined);
    c.release();
  }
}

describe('asset_history is insert-only for the app role (NFR-009)', () => {
  it('lets the app role insert history', async () => {
    await asAppRole(async (c) => {
      await c.query(
        `INSERT INTO asset_history (asset_id, user_id, action, changes)
         VALUES ((SELECT id FROM asset WHERE name = 'Role test'), (SELECT id FROM app_user WHERE full_name = 'Test' ORDER BY id DESC LIMIT 1), 'create', '{}')`,
      );
    });
  });

  it('refuses UPDATE for the app role', async () => {
    await asAppRole(async (c) => {
      await expect(c.query("UPDATE asset_history SET action = 'edit' WHERE false")).rejects.toThrow(/permission denied/);
    });
  });

  it('refuses DELETE for the app role', async () => {
    await asAppRole(async (c) => {
      await expect(c.query('DELETE FROM asset_history WHERE false')).rejects.toThrow(/permission denied/);
    });
  });

  it('refuses TRUNCATE for the app role', async () => {
    await asAppRole(async (c) => {
      await expect(c.query('TRUNCATE asset_history')).rejects.toThrow(/permission denied/);
    });
  });
});
