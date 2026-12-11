import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { owner } from './helpers';
import { endWorld, inject, PT, resetWorld, seedAsset, startWorld, type World } from './assets-helpers';

let w: World;
let ctx: Awaited<ReturnType<typeof startWorld>>;

beforeAll(async () => {
  ctx = await startWorld();
});
afterAll(() => endWorld(ctx.t, ctx.photos));
beforeEach(async () => {
  w = await resetWorld(ctx.t);
});

const get = (url: string, cookie = w.c.viewer) => inject(w.t.app, 'GET', url, cookie, undefined);
const nos = (r: { body: { assets: { asset_no: string }[] } }) => r.body.assets.map((a) => a.asset_no);
const names = (r: { body: { assets: { name: string }[] } }) => r.body.assets.map((a) => a.name).sort();
const seed = (o: Parameters<typeof seedAsset>[1]) => seedAsset(w.admin.id, { photos: 1, ...o });

describe('list (US-018)', () => {
  it('AC1/AC2 pages of 25 with the total, newest first, deleted ones not counted', async () => {
    for (let i = 0; i < 30; i++) await seed({ name: `Asset ${i}`, category_id: w.lights, point: PT.p });
    await seed({ name: 'Gone', category_id: w.lights, point: PT.p, deleted: true });
    const first = await get('/api/assets');
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({ total: 30, page: 1, page_size: 25 });
    expect(first.body.assets).toHaveLength(25);
    expect(first.body.assets[0]).toMatchObject({
      name: 'Asset 29', status: 'good', has_photo: true, category: { name_ar: 'أعمدة الإنارة', name_en: 'Street lights' },
    });
    expect(first.body.assets[0].registered_at).toBeTruthy();
    const second = await get('/api/assets?page=2');
    expect(second.body.assets).toHaveLength(5);
    expect(names(first).concat(names(second))).not.toContain('Gone');
  });

  it('AC3 no assets gives an empty list and total 0', async () => {
    expect((await get('/api/assets')).body).toMatchObject({ assets: [], total: 0 });
  });

  it('AC5 an imported asset without a photo says so', async () => {
    await seed({ category_id: w.lights, point: PT.p, photos: 0 });
    expect((await get('/api/assets')).body.assets[0].has_photo).toBe(false);
  });

  it('refuses a page that is not a whole number from 1', async () => {
    expect((await get('/api/assets?page=0')).status).toBe(400);
    expect((await get('/api/assets?page=abc')).status).toBe(400);
  });
});

describe('search by number or name (US-019)', () => {
  it('AC1 finds GA-000123 by the number in either digit form, with or without GA-', async () => {
    const a = await seed({ name: 'Anything', category_id: w.lights, point: PT.p });
    await owner.query("UPDATE asset SET asset_no = 'GA-000123' WHERE id = $1", [a.id]);
    for (const q of ['GA-000123', '000123', '٠٠٠١٢٣', 'GA-٠٠٠١٢٣', 'ga-000123']) {
      expect(nos(await get(`/api/assets?q=${encodeURIComponent(q)}`)), q).toEqual(['GA-000123']);
    }
  });

  it('AC2 finds Arabic names whatever the spelling of alef, ta marbuta and ya', async () => {
    for (const name of ['أشجار الحديقة', 'إنارة الشارع', 'آبار المياه', 'مدرسة', 'مستشفى', 'اشجار السوق']) {
      await seed({ name, category_id: w.trees, point: PT.p });
    }
    const cases: [string, string][] = [
      ['اشجار', 'أشجار الحديقة'], ['انارة', 'إنارة الشارع'], ['ابار', 'آبار المياه'],
      ['مدرسه', 'مدرسة'], ['مستشفي', 'مستشفى'],
    ];
    for (const [q, found] of cases) expect(names(await get(`/api/assets?q=${encodeURIComponent(q)}`)), q).toContain(found);
    expect(names(await get(`/api/assets?q=${encodeURIComponent('أشجار')}`))).toContain('اشجار السوق');
  });

  it('AC3/AC4 ignores case and tashkeel', async () => {
    await seed({ name: 'Light Pole 12', category_id: w.lights, point: PT.p });
    await seed({ name: 'شَجَرَة', category_id: w.trees, point: PT.p });
    expect(names(await get('/api/assets?q=light%20pole'))).toEqual(['Light Pole 12']);
    expect(names(await get(`/api/assets?q=${encodeURIComponent('شجره')}`))).toEqual(['شَجَرَة']);
  });

  it('AC5/AC6/AC7 no match, soft-deleted assets and notes are not searched', async () => {
    await seed({ name: 'Tree X', category_id: w.trees, point: PT.p, deleted: true });
    await seed({ name: 'Plain', category_id: w.trees, point: PT.p, notes: 'near Olaya' });
    expect((await get('/api/assets?q=zzz')).body.total).toBe(0);
    expect((await get('/api/assets?q=Tree%20X')).body.total).toBe(0);
    expect((await get('/api/assets?q=Olaya')).body.total).toBe(0);
  });

  it('AC8 an SQL-looking search is just text', async () => {
    await seed({ name: 'Plain', category_id: w.trees, point: PT.p });
    const r = await get(`/api/assets?q=${encodeURIComponent("' OR 1=1--")}`);
    expect(r.status).toBe(200);
    expect(r.body.total).toBe(0);
    expect((await get('/api/assets?q=%25')).body.total).toBe(0); // % is not a wildcard
  });
});

describe('filters by category and status (US-020)', () => {
  beforeEach(async () => {
    for (let i = 0; i < 4; i++) await seed({ name: `Pole ${i}`, category_id: w.lights, status: 'good', point: PT.p });
    for (let i = 0; i < 2; i++) await seed({ name: `Lamp ${i}`, category_id: w.lights, status: 'maint', point: PT.p });
    for (let i = 0; i < 4; i++) await seed({ name: `Tree ${i}`, category_id: w.trees, status: 'good', point: PT.p });
  });

  it('AC1 Street lights + Needs maintenance is 2', async () => {
    expect((await get(`/api/assets?category=${w.lights}&status=maint`)).body.total).toBe(2);
  });
  it('AC2 two categories are OR (10); two statuses too', async () => {
    expect((await get(`/api/assets?category=${w.lights},${w.trees}`)).body.total).toBe(10);
    expect((await get(`/api/assets?category=${w.lights}&category=${w.trees}`)).body.total).toBe(10);
    expect((await get('/api/assets?status=good&status=maint')).body.total).toBe(10);
  });
  it('AC3 filters and search are AND', async () => {
    expect(names(await get(`/api/assets?category=${w.lights}&q=Pole`))).toEqual(['Pole 0', 'Pole 1', 'Pole 2', 'Pole 3']);
  });
  it('the map takes the same filters as the list', async () => {
    const r = await get(`/api/assets/map?category=${w.lights}&status=maint`);
    expect(r.body.total).toBe(2);
    expect(r.body.rows).toHaveLength(2);
  });
  it('refuses an unknown status value', async () => {
    expect((await get('/api/assets?status=broken')).status).toBe(400);
  });
});

describe('filters by district and municipality (US-021)', () => {
  let muni: number;
  beforeEach(async () => {
    const r = await owner.query<{ id: string }>(
      `INSERT INTO boundary (layer, muni_code, code, name_ar, name_en, geom)
       VALUES ('municipality', 't9_asset', 'M1', 'بلدية', 'Muni', ST_Multi(ST_MakeEnvelope(50.0, 26.3, 50.18, 26.5, 4326))) RETURNING id`,
    );
    muni = Number(r.rows[0]!.id);
    await seed({ name: 'in A', category_id: w.lights, point: PT.p });
    await seed({ name: 'A vertex', category_id: w.trees, point: PT.vertexA });
    await seed({ name: 'in B', category_id: w.lights, point: PT.inB });
    await seed({ name: 'shared', category_id: w.signs, point: PT.sharedEdge });
    await seed({ name: 'khobar', category_id: w.lights, point: PT.khobar });
  });

  it('AC1/AC2 a district gives what is inside it, border included', async () => {
    expect(names(await get(`/api/assets?district=${w.fx.districtA}`))).toEqual(['A vertex', 'in A', 'shared']);
  });
  it('AC3 a vertex shared by two districts is in both', async () => {
    expect(names(await get(`/api/assets?district=${w.fx.districtB}`))).toEqual(['in B', 'shared']);
  });
  it('AC4 a district and a category together', async () => {
    expect(names(await get(`/api/assets?district=${w.fx.districtA}&category=${w.trees}`))).toEqual(['A vertex']);
  });
  it('two districts are OR', async () => {
    expect(await get(`/api/assets?district=${w.fx.districtA},${w.fx.districtB}`).then((r) => r.body.total)).toBe(4);
  });
  it('AC6 a municipality gives what is inside it', async () => {
    expect(names(await get(`/api/assets?municipality=${muni}`))).toEqual(['A vertex', 'in A', 'shared']);
  });
  it('the map applies the district filter too', async () => {
    expect((await get(`/api/assets/map?district=${w.fx.districtB}`)).body.total).toBe(2);
  });
  it('a district id given as a municipality (wrong layer) matches nothing', async () => {
    expect((await get(`/api/assets?municipality=${w.fx.districtA}`)).body.total).toBe(0);
  });
});

describe('filter by registration date (US-022, Riyadh days)', () => {
  it('AC1 both ends are inclusive', async () => {
    for (const [name, at] of [['d1', '2026-12-01T09:00:00+03:00'], ['d5', '2026-12-05T09:00:00+03:00'], ['d10', '2026-12-10T09:00:00+03:00']]) {
      await seed({ name: name!, category_id: w.lights, point: PT.p, registered_at: at });
    }
    expect(names(await get('/api/assets?from=2026-12-05&to=2026-12-10'))).toEqual(['d10', 'd5']);
  });
  it('AC2 uses the Riyadh day, not the UTC day', async () => {
    await seed({ name: 'late', category_id: w.lights, point: PT.p, registered_at: '2026-12-09T21:30:00Z' }); // 00:30 on 10 Dec in Riyadh
    expect(names(await get('/api/assets?from=2026-12-10&to=2026-12-10'))).toEqual(['late']);
    expect((await get('/api/assets?from=2026-12-09&to=2026-12-09')).body.total).toBe(0);
    expect((await get('/api/assets?from=2026-12-11')).body.total).toBe(0);
  });
  it('AC4 from after to is 422 msg.date_range_invalid; a malformed date too', async () => {
    const r = await get('/api/assets?from=2026-12-10&to=2026-12-05');
    expect(r.status).toBe(422);
    expect(r.body.code).toBe('msg.date_range_invalid');
    expect((await get('/api/assets?from=10-12-2026')).status).toBe(422);
    expect((await get('/api/assets?from=2026-02-31')).status).toBe(422);
  });
});

describe('map payload (US-024, D-051)', () => {
  it('is one compact table: columns, one array per asset, no deleted assets', async () => {
    const a = await seed({ name: 'Pole', category_id: w.lights, status: 'out', point: PT.p });
    await seed({ name: 'Gone', category_id: w.lights, point: PT.inB, deleted: true });
    const r = await get('/api/assets/map');
    expect(r.status).toBe(200);
    expect(r.body.columns).toEqual(['id', 'asset_no', 'name', 'category_id', 'status', 'longitude', 'latitude']);
    expect(r.body.rows).toEqual([[a.id, a.asset_no, 'Pole', w.lights, 'out', 50.0888, 26.4207]]);
    expect(r.body.total).toBe(1);
  });
});

describe('10,000 assets (US-018 AC1, US-024 AC1, NFR-006)', () => {
  it('returns the whole map in under 1 second and the first list page in under 2 seconds', async () => {
    await owner.query(
      `INSERT INTO asset (name, category_id, status, location, created_by)
       SELECT 'Perf ' || g, $1, (ARRAY['good', 'maint', 'out'])[1 + g % 3],
              ST_SetSRID(ST_MakePoint(round((49.5 + random())::numeric, 6), round((26 + random())::numeric, 6)), 4326), $2
         FROM generate_series(1, 10000) g`,
      [w.lights, w.admin.id],
    );
    const timed = async (url: string) => {
      const t0 = performance.now();
      const r = await get(url, w.c.viewer);
      return { r, ms: performance.now() - t0 };
    };
    await timed('/api/assets/map'); // warm-up: planner and connection
    const map = await timed('/api/assets/map');
    const list = await timed('/api/assets');
    console.log(`PERF GET /api/assets/map 10,000 assets: ${map.ms.toFixed(0)} ms, ${(map.r.raw.length / 1024).toFixed(0)} KB; GET /api/assets page 1: ${list.ms.toFixed(0)} ms`);
    expect(map.r.body.total).toBe(10000);
    expect(map.ms).toBeLessThan(1000);
    expect(list.r.body.total).toBe(10000);
    expect(list.ms).toBeLessThan(2000);
    const search = await timed('/api/assets?q=Perf%209999');
    expect(search.r.body.total).toBe(1);
    expect(search.ms).toBeLessThan(2000);
  }, 60_000);
});
