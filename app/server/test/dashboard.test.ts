import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { owner } from './helpers';
import { addCategory, endWorld, inject, MUNI, PT, resetWorld, seedAsset, startWorld, type World } from './assets-helpers';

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

const riyadhMonth = (d: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(d).slice(0, 7);
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

// CR-05 (D-091, D-092): the extra figures of the redesigned dashboard.
describe('GET /api/dashboard: added in 30 days, monthly, recent, by municipality (CR-05)', () => {
  it('counts the assets registered in the last 30 days and leaves older and deleted ones out', async () => {
    const before = (await dash(w.c.admin)).body.added_30d as number;
    const cat = await addCategory('T9 Added', 10);
    await seedAsset(w.admin.id, { category_id: cat, point: PT.p, registered_at: daysAgo(2).toISOString() });
    await seedAsset(w.admin.id, { category_id: cat, point: PT.p, registered_at: daysAgo(29).toISOString() });
    await seedAsset(w.admin.id, { category_id: cat, point: PT.p, registered_at: daysAgo(31).toISOString() });
    await seedAsset(w.admin.id, { category_id: cat, point: PT.p, registered_at: daysAgo(1).toISOString(), deleted: true });
    expect((await dash(w.c.admin)).body.added_30d).toBe(before + 2);
  });

  it('counts the last 30 Riyadh days including today: from the start of the day 29 days ago', async () => {
    const before = (await dash(w.c.admin)).body.added_30d as number;
    const cat = await addCategory('T9 Edge', 10);
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(new Date());
    const start = new Date(`${today}T00:00:00+03:00`).getTime() - 29 * 86_400_000;
    await seedAsset(w.admin.id, { category_id: cat, point: PT.p, registered_at: new Date(start).toISOString() });
    await seedAsset(w.admin.id, { category_id: cat, point: PT.p, registered_at: new Date(start - 1000).toISOString() });
    expect((await dash(w.c.admin)).body.added_30d).toBe(before + 1);
  });

  it('gives the last 12 months, oldest first, zero-filled, in Riyadh months, without deleted assets', async () => {
    const first = (await dash(w.c.admin)).body.monthly as { month: string; count: number }[];
    const cat = await addCategory('T9 Monthly', 10);
    await seedAsset(w.admin.id, { category_id: cat, point: PT.p, registered_at: daysAgo(0).toISOString() });
    await seedAsset(w.admin.id, { category_id: cat, point: PT.p, registered_at: daysAgo(0).toISOString() });
    await seedAsset(w.admin.id, { category_id: cat, point: PT.p, registered_at: daysAgo(0).toISOString(), deleted: true });
    await seedAsset(w.admin.id, { category_id: cat, point: PT.p, registered_at: daysAgo(400).toISOString() }); // older than 12 months
    const r = await dash(w.c.admin);
    const monthly = r.body.monthly as { month: string; count: number }[];
    expect(monthly).toHaveLength(12);
    const keys = monthly.map((m) => m.month);
    expect(keys).toEqual([...keys].sort());
    expect(new Set(keys).size).toBe(12);
    expect(keys.at(-1)).toBe(riyadhMonth(new Date()));
    expect(keys.every((k) => /^\d{4}-(0[1-9]|1[0-2])$/.test(k))).toBe(true);
    expect(monthly.at(-1)!.count).toBe(first.at(-1)!.count + 2);
    expect(monthly.slice(0, 11).map((m) => m.count)).toEqual(first.slice(0, 11).map((m) => m.count));
  });

  it('lists the 5 newest assets with number, name, category, status and registration time', async () => {
    const cat = await addCategory('T9 Recent', 10);
    const made: number[] = [];
    for (let i = 0; i < 6; i++) {
      const a = await seedAsset(w.admin.id, { name: `T9 recent ${i}`, category_id: cat, status: i % 2 ? 'maint' : 'good', point: PT.p, registered_at: new Date(Date.now() + 1000 * (10 + i)).toISOString() });
      made.push(a.id);
    }
    await seedAsset(w.admin.id, { name: 'T9 recent deleted', category_id: cat, point: PT.p, registered_at: new Date(Date.now() + 60_000).toISOString(), deleted: true });
    const recent = (await dash(w.c.admin)).body.recent as { id: number; asset_no: string; name: string; category: { id: number; name_en: string; name_ar: string }; status: string; registered_at: string }[];
    expect(recent).toHaveLength(5);
    expect(recent.map((a) => a.id)).toEqual([...made].reverse().slice(0, 5));
    expect(recent[0]).toMatchObject({ name: 'T9 recent 5', status: 'maint', category: { id: cat, name_en: 'T9 Recent' } });
    expect(recent[0]!.asset_no).toMatch(/^GA-\d{6,}$/);
    expect(Number.isNaN(Date.parse(recent[0]!.registered_at))).toBe(false);
  });

  it('counts assets per municipality (top 10, highest first), names with the Arabic fallback, deleted assets left out', async () => {
    const cat = await addCategory('T9 Muni', 10);
    const ids: number[] = [];
    // 11 municipalities as thin boxes far from each other: the ones with more assets come first and only 10 are kept
    for (let i = 0; i < 11; i++) {
      const lng = 51 + i * 0.1;
      const r = await owner.query<{ id: string }>(
        `INSERT INTO boundary (layer, muni_code, code, name_ar, name_en, geom) VALUES ('municipality', $1, $2, $3, $4, ST_Multi(ST_MakeEnvelope($5, 20, $6, 20.05, 4326))) RETURNING id`,
        [MUNI, `m${i}`, `بلدية ${i}`, i === 10 ? null : `Muni ${i}`, lng, lng + 0.05],
      );
      ids.push(Number(r.rows[0]!.id));
      for (let k = 0; k <= i; k++) await seedAsset(w.admin.id, { category_id: cat, point: { lat: 20.01, lng: lng + 0.01 } });
    }
    await seedAsset(w.admin.id, { category_id: cat, point: { lat: 20.01, lng: 51.01 }, deleted: true });
    const rows = (await dash(w.c.admin)).body.by_municipality as { id: number; name_ar: string; name_en: string; count: number }[];
    const mine = rows.filter((m) => ids.includes(m.id));
    expect(rows.length).toBeLessThanOrEqual(10);
    expect(mine.map((m) => m.count)).toEqual([11, 10, 9, 8, 7, 6, 5, 4, 3, 2].slice(0, mine.length));
    expect(rows.map((m) => m.count)).toEqual([...rows.map((m) => m.count)].sort((a, b) => b - a));
    expect(mine[0]).toMatchObject({ id: ids[10], name_ar: 'بلدية 10', name_en: 'بلدية 10', count: 11 }); // no English name: the Arabic one
    expect(mine[1]).toMatchObject({ name_en: 'Muni 9', count: 10 });
    expect(mine.some((m) => m.id === ids[0])).toBe(false); // the smallest (1 asset) is cut by the limit
  });
});
