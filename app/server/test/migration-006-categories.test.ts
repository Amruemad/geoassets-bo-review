import { readFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { owner } from './helpers';

afterAll(() => owner.end());

describe('migration 006_category_unique_expand (V2-T6)', () => {
  it('records 006_category_unique_expand.sql and replaces both unique indexes', async () => {
    const rec = await owner.query("SELECT name FROM schema_migrations WHERE name = '006_category_unique_expand.sql'");
    expect(rec.rowCount).toBe(1);

    const { rows } = await owner.query<{ indexname: string; indexdef: string }>(
      "SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'category' AND indexname IN ('category_name_ar_key', 'category_name_en_key') ORDER BY indexname",
    );
    expect(rows).toHaveLength(2);
    expect(rows[0]!.indexdef).toContain('btrim(name_ar)');
    expect(rows[0]!.indexdef).not.toContain('ga_norm_ar');
    expect(rows[1]!.indexdef).toContain('lower(btrim(name_en))');
  });

  it('aborts inside a transaction without changing anything if duplicate names exist', async () => {
    const sql = readFileSync(path.resolve(__dirname, '../migrations/006_category_unique_expand.sql'), 'utf8');
    const c = await owner.connect();
    try {
      await c.query('BEGIN');
      await c.query('DROP INDEX category_name_en_key');
      await c.query("INSERT INTO category (name_ar, name_en) VALUES ('ت_تصادم١', 'Collide')");
      await c.query("INSERT INTO category (name_ar, name_en) VALUES ('ت_تصادم٢', ' collide ')");
      await expect(c.query(sql)).rejects.toThrow(/006_category_unique_expand aborted/);
      await c.query('ROLLBACK');
    } finally {
      c.release();
    }
  });
});
