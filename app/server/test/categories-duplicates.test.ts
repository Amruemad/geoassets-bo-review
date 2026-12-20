import { afterAll, describe, expect, it } from 'vitest';
import type pg from 'pg';
import { findCategoryCollisions } from '../src/modules/categories/duplicates';
import { owner } from './helpers';

afterAll(async () => {
  await owner.end();
});

// The current unique indexes already refuse these names, so a collision can only be seeded after dropping them.
// Everything runs in one transaction that is rolled back: the report is proven read-only and the test leaves nothing behind.
async function inRolledBackTransaction(fn: (c: pg.PoolClient) => Promise<void>): Promise<void> {
  const c = await owner.connect();
  try {
    await c.query('BEGIN');
    await c.query('DROP INDEX category_name_ar_key');
    await c.query('DROP INDEX category_name_en_key');
    await fn(c);
  } finally {
    await c.query('ROLLBACK');
    c.release();
  }
}
const add = (c: pg.PoolClient, ar: string, en: string) =>
  c.query('INSERT INTO category (name_ar, name_en) VALUES ($1, $2) RETURNING id', [ar, en]).then((r) => Number(r.rows[0].id));
const count = async (c: pg.PoolClient) => Number((await c.query('SELECT count(*) AS n FROM category')).rows[0].n);

describe('category collision report', () => {
  it('reports an English pair that differs only by case and surrounding spaces', async () => {
    await inRolledBackTransaction(async (c) => {
      const a = await add(c, 'ت_واحد', 'T_Poles');
      const b = await add(c, 'ت_اثنان', '  t_poles ');
      const found = await findCategoryCollisions(c);
      expect(found).toEqual([{ field: 'name_en', first: { id: a, name_ar: 'ت_واحد', name_en: 'T_Poles' }, second: { id: b, name_ar: 'ت_اثنان', name_en: '  t_poles ' } }]);
    });
  });

  it('reports an Arabic pair that differs only by surrounding spaces', async () => {
    await inRolledBackTransaction(async (c) => {
      const a = await add(c, 'ت_أعمدة', 'T_One');
      const b = await add(c, ' ت_أعمدة ', 'T_Two');
      const found = await findCategoryCollisions(c);
      expect(found.map((f) => [f.field, f.first.id, f.second.id])).toEqual([['name_ar', a, b]]);
    });
  });

  it('reports nothing when names are different, and writes nothing', async () => {
    await inRolledBackTransaction(async (c) => {
      await add(c, 'ت_أ', 'T_A');
      await add(c, 'ت_ب', 'T_B');
      const before = await count(c);
      expect(await findCategoryCollisions(c)).toEqual([]);
      expect(await count(c)).toBe(before);
    });
  });
});
