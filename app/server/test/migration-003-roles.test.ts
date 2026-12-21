import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import type pg from 'pg';
import { MIGRATIONS_DIR, migrate } from '../src/migrate';
import { loadTestEnv } from './test-env';
import { testPool } from './db';

// V2-T1: migration 003_roles_expand.sql is additive. It converts every data_entry user to viewer, lists them,
// accepts only admin and viewer from then on, and adds must_change_password. It touches no other table.
const pool = testPool();
afterAll(() => pool.end());

const FILE = '003_roles_expand.sql';

// Puts the database back into its release 1.2.1 shape inside the open transaction, so the migration can run on it.
async function backToRelease121(c: pg.PoolClient): Promise<void> {
  await c.query('ALTER TABLE app_user DROP CONSTRAINT app_user_role_check');
  await c.query('ALTER TABLE app_user DROP COLUMN must_change_password');
  await c.query('ALTER TABLE app_user ADD COLUMN IF NOT EXISTS geofence_on boolean NOT NULL DEFAULT false');
  await c.query("ALTER TABLE app_user ADD CONSTRAINT app_user_role_check CHECK (role IN ('admin', 'data_entry', 'viewer'))");
  await c.query("ALTER TABLE app_user ADD CONSTRAINT app_user_geofence_role CHECK (NOT geofence_on OR role = 'data_entry')");
}

async function addUser(c: pg.PoolClient, name: string, role: string, geofence = false): Promise<number> {
  const hasGeo = (await c.query("SELECT 1 FROM information_schema.columns WHERE table_name = 'app_user' AND column_name = 'geofence_on'")).rowCount === 1;
  if (hasGeo) {
    const { rows } = await c.query<{ id: string }>(
      "INSERT INTO app_user (username, full_name, role, password_hash, geofence_on) VALUES ($1, $2, $3, 'x', $4) RETURNING id",
      [name, name, role, geofence],
    );
    return Number(rows[0]!.id);
  }
  const { rows } = await c.query<{ id: string }>(
    "INSERT INTO app_user (username, full_name, role, password_hash) VALUES ($1, $2, $3, 'x') RETURNING id",
    [name, name, role],
  );
  return Number(rows[0]!.id);
}

const tableCounts = async (c: pg.PoolClient) => {
  const out: Record<string, string> = {};
  for (const t of ['app_user', 'category', 'asset', 'asset_photo', 'boundary', 'session']) {
    out[t] = (await c.query<{ n: string }>(`SELECT count(*) AS n FROM ${t}`)).rows[0]!.n;
  }
  return out;
};

describe('migration 003_roles_expand (V2-T1)', () => {
  it('is recorded as applied on the test database', async () => {
    const r = await pool.query('SELECT 1 FROM schema_migrations WHERE name = $1', [FILE]);
    expect(r.rowCount).toBe(1);
  });

  it('after it, the role check accepts admin and viewer only, and must_change_password defaults to false', async () => {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await expect(addUser(c, 't_mig_bad', 'data_entry')).rejects.toThrow(/app_user_role_check/);
      await c.query('ROLLBACK');
      await c.query('BEGIN');
      const id = await addUser(c, 't_mig_ok', 'viewer');
      const { rows } = await c.query('SELECT must_change_password FROM app_user WHERE id = $1', [id]);
      expect(rows[0].must_change_password).toBe(false);
      await c.query('ROLLBACK');
    } finally {
      await c.query('ROLLBACK').catch(() => undefined);
      c.release();
    }
  });

  it('converts a seeded data_entry user to viewer, lists it, keeps everything else and touches no other table', async () => {
    const sql = await readFile(`${MIGRATIONS_DIR}${FILE}`, 'utf8');
    const c = await pool.connect();
    const notices: string[] = [];
    c.on('notice', (n) => notices.push(n.message ?? ''));
    try {
      await c.query('BEGIN');
      await backToRelease121(c);
      const de = await addUser(c, 't_mig_de', 'data_entry');
      const geo = await addUser(c, 't_mig_geo', 'data_entry', true);
      const adm = await addUser(c, 't_mig_admin', 'admin');
      const vw = await addUser(c, 't_mig_viewer', 'viewer');
      const before = await tableCounts(c);

      await c.query(sql);

      const { rows } = await c.query('SELECT id, role, geofence_on, active, must_change_password FROM app_user WHERE id = ANY($1::bigint[]) ORDER BY id', [[de, geo, adm, vw]]);
      expect(rows.map((r) => [Number(r.id), r.role])).toEqual([[de, 'viewer'], [geo, 'viewer'], [adm, 'admin'], [vw, 'viewer']]);
      expect(rows.every((r) => r.must_change_password === false && r.active === true)).toBe(true);
      expect(rows[1].geofence_on).toBe(false); // a converted user is never geofenced (the old column stays until V2-T10)
      expect(await tableCounts(c)).toEqual(before); // no row added or removed anywhere
      const listed = notices.join('\n');
      expect(listed).toContain('t_mig_de');
      expect(listed).toContain('t_mig_geo');
      expect(listed).not.toContain('t_mig_admin');
      expect(listed).not.toContain('t_mig_viewer');
      const check = await c.query("SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname = 'app_user_role_check'");
      expect(check.rows[0].def).not.toContain('data_entry');
      await c.query('ROLLBACK');
    } finally {
      await c.query('ROLLBACK').catch(() => undefined);
      c.release();
    }
  });

  it('contract migration 007 later drops geofence_on, user_district, and app_user_geofence_role', async () => {
    const col = await pool.query("SELECT 1 FROM information_schema.columns WHERE table_name = 'app_user' AND column_name = 'geofence_on'");
    expect(col.rowCount).toBe(0);
    const tbl = await pool.query("SELECT 1 FROM information_schema.tables WHERE table_name = 'user_district'");
    expect(tbl.rowCount).toBe(0);
    const chk = await pool.query("SELECT 1 FROM pg_constraint WHERE conname = 'app_user_geofence_role'");
    expect(chk.rowCount).toBe(0);
  });

  it('names itself in the output even when there is nobody to convert', async () => {
    const sql = await readFile(`${MIGRATIONS_DIR}${FILE}`, 'utf8');
    const c = await pool.connect();
    const notices: string[] = [];
    c.on('notice', (n) => notices.push(n.message ?? ''));
    try {
      await c.query('BEGIN');
      await backToRelease121(c);
      await c.query(sql);
      expect(notices.join('\n')).toMatch(/003_roles_expand/);
      await c.query('ROLLBACK');
    } finally {
      await c.query('ROLLBACK').catch(() => undefined);
      c.release();
    }
  });
});

describe('migrate() forwards the notices a migration raises (V2-T1: the converted users are listed in the output)', () => {
  it('hands each RAISE NOTICE line to onNotice', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'ga-mig-'));
    writeFileSync(path.join(dir, '999_notice_probe.sql'), "DO $$ BEGIN RAISE NOTICE 'probe: converted to viewer: t_x'; END $$;");
    const lines: string[] = [];
    try {
      const applied = await migrate(loadTestEnv().DATABASE_URL, `${dir}${path.sep}`, { onNotice: (m) => lines.push(m) });
      expect(applied).toEqual(['999_notice_probe.sql']);
      expect(lines).toEqual(['probe: converted to viewer: t_x']);
    } finally {
      await pool.query("DELETE FROM schema_migrations WHERE name = '999_notice_probe.sql'");
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
