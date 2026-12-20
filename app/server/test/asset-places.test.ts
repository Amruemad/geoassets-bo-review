import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { owner } from './helpers';
import { endWorld, inject, MUNI, PT, resetWorld, seedAsset, startWorld, type World } from './assets-helpers';

let w: World;
let ctx: Awaited<ReturnType<typeof startWorld>>;
beforeAll(async () => {
  ctx = await startWorld();
});
afterAll(() => endWorld(ctx.t, ctx.photos));
beforeEach(async () => {
  w = await resetWorld(ctx.t);
});

const details = (cookie: string | undefined, id: number) => inject(w.t.app, 'GET', `/api/assets/${id}`, cookie, undefined);
const addMunicipality = (ar: string, en: string | null) =>
  owner.query("INSERT INTO boundary (layer, muni_code, code, name_ar, name_en, geom) VALUES ('municipality', $1, 'M1', $2, $3, ST_Multi(ST_MakeEnvelope(50, 26, 50.3, 26.5, 4326)))", [MUNI, ar, en]);

// CR-03 (D-091, D-092): the map popup shows the district and the municipality of an asset, found by point-in-polygon.
describe('GET /api/assets/:id: district and municipality (CR-03)', () => {
  it('names the district and the municipality that cover the asset', async () => {
    await addMunicipality('الدمام', 'Dammam');
    const a = await seedAsset(w.admin.id, { category_id: w.lights, point: PT.p });
    const r = await details(w.c.admin, a.id);
    expect(r.status).toBe(200);
    expect(r.body.asset.district).toEqual({ name_ar: 'العليا', name_en: 'Al Olaya' });
    expect(r.body.asset.municipality).toEqual({ name_ar: 'الدمام', name_en: 'Dammam' });
  });

  it('is null for a place with no matching boundary', async () => {
    const a = await seedAsset(w.admin.id, { category_id: w.lights, point: PT.khobar });
    const r = await details(w.c.admin, a.id);
    expect(r.body.asset.district).toBeNull();
    expect(r.body.asset.municipality).toBeNull();
  });

  it('uses the Arabic name when the English one is missing (D-064)', async () => {
    await addMunicipality('بلدية بلا اسم', null);
    const a = await seedAsset(w.admin.id, { category_id: w.lights, point: PT.p });
    expect((await details(w.c.admin, a.id)).body.asset.municipality).toEqual({ name_ar: 'بلدية بلا اسم', name_en: 'بلدية بلا اسم' });
  });

  it('a point on the border of two districts is covered by one of them (border counts as inside)', async () => {
    const a = await seedAsset(w.admin.id, { category_id: w.lights, point: PT.sharedEdge });
    const r = await details(w.c.viewer, a.id);
    expect(r.status).toBe(200);
    expect(['Al Olaya', 'Al Malaz']).toContain(r.body.asset.district.name_en);
  });

  it.each([['admin2'], ['viewer']] as const)('%s sees the same places', async (who) => {
    const a = await seedAsset(w.admin.id, { category_id: w.lights, point: PT.inB });
    expect((await details(w.c[who], a.id)).body.asset.district).toMatchObject({ name_en: 'Al Malaz' });
  });
});
