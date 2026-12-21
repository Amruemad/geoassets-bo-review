import { afterAll, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { owner } from './helpers';

afterAll(() => owner.end());

describe('migration 005_asset_request_id (V2-T5)', () => {
  it('records 005_asset_request_id.sql and is re-runnable in a transaction', async () => {
    const rec = await owner.query("SELECT name FROM schema_migrations WHERE name = '005_asset_request_id.sql'");
    expect(rec.rowCount).toBe(1);

    const sql = readFileSync(path.resolve(__dirname, '../migrations/005_asset_request_id.sql'), 'utf8');
    const c = await owner.connect();
    try {
      await c.query('BEGIN');
      await c.query(sql);
      await c.query('ROLLBACK');
    } finally {
      c.release();
    }
  });

  it('adds nullable asset.request_id uuid and partial unique index on (created_by, request_id)', async () => {
    const col = await owner.query(
      "SELECT data_type, is_nullable FROM information_schema.columns WHERE table_name = 'asset' AND column_name = 'request_id'",
    );
    expect(col.rows[0]).toEqual({ data_type: 'uuid', is_nullable: 'YES' });

    const idx = await owner.query<{ indexdef: string }>(
      "SELECT indexdef FROM pg_indexes WHERE tablename = 'asset' AND indexname = 'asset_created_by_request_id_uq'",
    );
    expect(idx.rows[0]?.indexdef).toContain('UNIQUE');
    expect(idx.rows[0]?.indexdef).toContain('(created_by, request_id)');
    expect(idx.rows[0]?.indexdef).toContain('request_id IS NOT NULL');
  });
});
