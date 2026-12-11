import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { owner } from './helpers';
import { addCategory, endWorld, inject, PT, resetWorld, seedAsset, startWorld, type World } from './assets-helpers';

let w: World;
let ctx: Awaited<ReturnType<typeof startWorld>>;
beforeAll(async () => {
  ctx = await startWorld();
});
afterAll(() => endWorld(ctx.t, ctx.photos));
beforeEach(async () => {
  w = await resetWorld(ctx.t);
});

const dash = (cookie: string | undefined) => inject(w.t.app, 'GET', '/api/dashboard', cookie, undefined);

async function totals() {
  const r = await owner.query<{ status: string; n: string }>('SELECT status, count(*) AS n FROM asset WHERE deleted_at IS NULL GROUP BY status');
  const by = { good: 0, maint: 0, out: 0 };
  for (const row of r.rows) by[row.status as keyof typeof by] = Number(row.n);
  return by;
}

// US-032 (D-014, D-080): admin only; total, status and category; deleted assets are never counted.
describe('GET /api/dashboard (US-032)', () => {
  it('counts the total, each status and each category, and leaves deleted assets out', async () => {
    const before = await totals();
    const empty = await addCategory('T9 Empty', 10);
    const full = await addCategory('T9 Full', 10);
    const p = PT.p;
    await seedAsset(w.admin.id, { category_id: full, status: 'good', point: p });
    await seedAsset(w.admin.id, { category_id: full, status: 'good', point: p });
    await seedAsset(w.admin.id, { category_id: full, status: 'maint', point: p });
    await seedAsset(w.admin.id, { category_id: full, status: 'out', point: p, deleted: true });
    const r = await dash(w.c.admin);
    expect(r.status).toBe(200);
    expect(r.body.by_status).toEqual({ good: before.good + 2, maint: before.maint + 1, out: before.out });
    expect(r.body.total).toBe(before.good + before.maint + before.out + 3);
    const cats = r.body.categories as { id: number; name_ar: string; name_en: string; count: number }[];
    expect(cats.find((c) => c.id === full)).toMatchObject({ name_en: 'T9 Full', count: 3 });
    expect(cats.find((c) => c.id === empty)).toMatchObject({ name_en: 'T9 Empty', count: 0 });
    // every category is listed, sorted by count from high to low
    const counts = cats.map((c) => c.count);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
    expect(cats.reduce((n, c) => n + c.count, 0)).toBe(r.body.total);
  });

  it('stays consistent when every test asset is deleted', async () => {
    await owner.query("UPDATE asset SET deleted_at = now(), deleted_by = created_by WHERE deleted_at IS NULL AND created_by IN (SELECT id FROM app_user WHERE username LIKE 't\\_%')");
    const r = await dash(w.c.admin);
    expect(r.status).toBe(200);
    expect(r.body.total).toBe(r.body.by_status.good + r.body.by_status.maint + r.body.by_status.out);
  });

  it.each([['de'], ['de2'], ['viewer']] as const)('refuses %s with 403 (D-014)', async (who) => {
    const r = await dash(w.c[who]);
    expect(r.status).toBe(403);
    expect(r.body.code).toBe('msg.forbidden');
  });

  it('refuses a request with no session with 401', async () => {
    expect((await dash(undefined)).status).toBe(401);
  });

  it('is read only: other methods are 405', async () => {
    expect((await inject(w.t.app, 'POST', '/api/dashboard', w.c.admin, {})).status).toBe(405);
  });
});
