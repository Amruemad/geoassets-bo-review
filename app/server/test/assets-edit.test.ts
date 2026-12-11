import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { owner } from './helpers';
import {
  endWorld, historyCount, historyOf, jpeg, PT, resetWorld, seedAsset, sendAsset, startWorld, type World,
} from './assets-helpers';

let w: World;
let ctx: Awaited<ReturnType<typeof startWorld>>;

beforeAll(async () => {
  ctx = await startWorld();
});
afterAll(() => endWorld(ctx.t, ctx.photos));
beforeEach(async () => {
  w = await resetWorld(ctx.t);
});

const put = (cookie: string | undefined, id: number | string, input: Parameters<typeof sendAsset>[4], photos?: Buffer[]) =>
  sendAsset(w.t.app, 'PUT', `/api/assets/${id}`, cookie, input, photos);

// Creates an asset through the API (so it has a real photo) and returns its view.
async function create(cookie = w.c.admin, o: { name?: string; category_id?: number; point?: { lat: number; lng: number }; photos?: number } = {}) {
  const photos = await Promise.all(Array.from({ length: o.photos ?? 1 }, () => jpeg()));
  const r = await sendAsset(w.t.app, 'POST', '/api/assets', cookie, {
    name: o.name ?? 'Street light A', category_id: o.category_id ?? w.lights, point: o.point ?? PT.p, status: 'good',
  }, photos);
  expect(r.status).toBe(201);
  return r.body.asset;
}

const edit = (a: { name: string; category: { id: number }; status: string; version: number; notes: string | null }, extra: Partial<Parameters<typeof sendAsset>[4]> = {}) => ({
  name: a.name, category_id: a.category.id, status: a.status, notes: a.notes ?? undefined, version: a.version, ...extra,
});

describe('edit an asset (US-014)', () => {
  it('AC1 a status change shows who and when, bumps the version and writes the old and new value', async () => {
    const a = await create();
    const r = await put(w.c.de, a.id, { status: 'maint', category_id: a.category.id, version: a.version });
    expect(r.status).toBe(200);
    expect(r.body.asset).toMatchObject({ status: 'maint', version: 2, updated_by: { full_name: 'De One' } });
    expect(r.body.asset.updated_at).not.toBeNull();
    const h = await historyOf(a.id);
    expect(h).toHaveLength(2);
    expect(h[1]).toMatchObject({ action: 'edit', user_id: String(w.de.id), changes: { status: { old: 'good', new: 'maint' } } });
  });

  it('a partial body keeps the fields that were not sent', async () => {
    const a = await create();
    const r = await put(w.c.de, a.id, { status: 'out', version: a.version, category_id: a.category.id });
    expect(r.body.asset).toMatchObject({ name: 'Street light A', latitude: 26.4207, longitude: 50.0888 });
  });

  it('AC2 asset_no, registered_at, created_by and deleted_at sent by the client are ignored', async () => {
    const a = await create();
    const r = await put(w.c.de, a.id, edit(a, { status: 'maint', extra: { asset_no: 'GA-999999', created_by: String(w.de.id), deleted_at: '2020-01-01T00:00:00Z', deleted: 'true', registered_at: '2001-01-01T00:00:00Z' } }));
    expect(r.status).toBe(200);
    expect(r.body.asset).toMatchObject({ asset_no: a.asset_no, deleted: false, registered_at: a.registered_at });
    expect(r.body.asset.created_by.id).toBe(w.admin.id);
  });

  it('AC3 editing notes without moving never warns about the asset itself', async () => {
    const a = await create();
    const r = await put(w.c.de, a.id, edit(a, { notes: 'new notes' }));
    expect(r.status).toBe(200);
    expect(r.body.asset.notes).toBe('new notes');
  });

  it('AC4 moving next to another asset of the category warns and lists it; Save anyway records it', async () => {
    const other = await seedAsset(w.admin.id, { name: 'Other', category_id: w.lights, point: PT.n30, photos: 1 });
    const near = await create(w.c.admin, { name: 'Near', point: PT.p });
    const r = await put(w.c.de, other.id, { category_id: w.lights, status: 'good', latitude: PT.n03.lat, longitude: PT.n03.lng, version: 1 });
    expect(r.status).toBe(409);
    expect(r.body.nearby.map((n: { asset_no: string }) => n.asset_no)).toEqual([near.asset_no]);
    const again = await put(w.c.de, other.id, { category_id: w.lights, status: 'good', latitude: PT.n03.lat, longitude: PT.n03.lng, version: 1, confirm_nearby: true });
    expect(again.status).toBe(200);
    const h = await historyOf(other.id);
    expect(h[0]!.nearby_confirmed).toEqual([near.asset_no]);
    expect(h[0]!.changes.latitude).toEqual({ old: PT.n30.lat, new: PT.n03.lat });
  });

  it('AC5 changing the category next to an asset warns; changing only the status does not check', async () => {
    const lightsNear = await create(w.c.admin, { name: 'Light', category_id: w.lights, point: PT.p });
    const tree = await create(w.c.admin, { name: 'Tree', category_id: w.trees, point: PT.n03 });
    const status = await put(w.c.de, tree.id, { category_id: w.trees, status: 'maint', version: tree.version });
    expect(status.status).toBe(200);
    const cat = await put(w.c.de, tree.id, { category_id: w.lights, version: 2 });
    expect(cat.status).toBe(409);
    expect(cat.body.nearby[0].asset_no).toBe(lightsNear.asset_no);
  });

  it('AC6 removing the only photo and adding none is msg.photo_required', async () => {
    const a = await create();
    const r = await put(w.c.de, a.id, edit(a, { keep_photos: '' }));
    expect(r.status).toBe(422);
    expect(r.body.code).toBe('msg.photo_required');
    expect(await historyOf(a.id)).toHaveLength(1);
  });

  it('AC7 an imported asset without a photo needs one even for a status change (D-034)', async () => {
    const imp = await seedAsset(w.admin.id, { category_id: w.lights, point: PT.inB, photos: 0 });
    const refused = await put(w.c.de, imp.id, { category_id: w.lights, status: 'maint', version: 1 });
    expect(refused.body.code).toBe('msg.photo_required');
    const ok = await put(w.c.de, imp.id, { category_id: w.lights, status: 'maint', version: 1 }, [await jpeg()]);
    expect(ok.status).toBe(200);
    expect(ok.body.asset.photos).toHaveLength(1);
  });

  it('AC8 a second save based on an old version is refused with msg.edit_conflict and changes nothing', async () => {
    const a = await create();
    expect((await put(w.c.admin, a.id, edit(a, { status: 'maint' }))).status).toBe(200);
    const before = await historyCount();
    const late = await put(w.c.de, a.id, edit(a, { status: 'out' }));
    expect(late.status).toBe(409);
    expect(late.body.code).toBe('msg.edit_conflict');
    expect(late.body.nearby).toBeUndefined();
    expect(await historyCount()).toBe(before);
    const now = await owner.query('SELECT status FROM asset WHERE id = $1', [a.id]);
    expect(now.rows[0].status).toBe('maint');
  });

  it('refuses an edit without a version', async () => {
    const a = await create();
    const r = await put(w.c.de, a.id, { category_id: a.category.id, status: 'out' });
    expect(r.status).toBe(422);
    expect(r.body.errors).toContainEqual(expect.objectContaining({ field: 'version', code: 'msg.required' }));
  });

  it('AC9 a soft-deleted asset is 404 for editing, for admins too', async () => {
    const gone = await seedAsset(w.admin.id, { category_id: w.lights, point: PT.p, deleted: true, photos: 1 });
    expect((await put(w.c.de, gone.id, { category_id: w.lights, status: 'out', version: 1 })).status).toBe(404);
    expect((await put(w.c.admin, gone.id, { category_id: w.lights, status: 'out', version: 1 })).status).toBe(404);
  });

  it('AC10 the same field rules and messages apply on edit', async () => {
    const a = await create();
    const r = await put(w.c.de, a.id, edit(a, { name: 'x'.repeat(151) }));
    expect(r.body.errors).toContainEqual(expect.objectContaining({ field: 'name', code: 'msg.max_length' }));
    const bad = await put(w.c.de, a.id, edit(a, { latitude: '95', longitude: '50' }));
    expect(bad.body.errors).toContainEqual(expect.objectContaining({ field: 'latitude', code: 'msg.latitude_invalid' }));
  });

  it('US-011 AC7 moving to Manama is refused and the asset stays', async () => {
    const a = await create();
    const r = await put(w.c.de, a.id, edit(a, { point: PT.manama }));
    expect(r.status).toBe(422);
    expect(r.body.code).toBe('msg.outside_province');
    const row = await owner.query('SELECT ST_Y(location) AS lat FROM asset WHERE id = $1', [a.id]);
    expect(row.rows[0].lat).toBe(26.4207);
  });

  it('AC11 a Viewer gets 403 and PATCH is 405', async () => {
    const a = await create();
    expect((await put(w.c.viewer, a.id, edit(a, { status: 'out' }))).status).toBe(403);
    const patch = await w.t.app.inject({ method: 'PATCH', url: `/api/assets/${a.id}`, headers: { host: 'app.test', origin: 'http://app.test', cookie: w.c.admin }, payload: {} });
    expect(patch.statusCode).toBe(405);
  });
});

describe('history of an edit (US-042)', () => {
  it('AC2 one entry lists every changed field, old and new', async () => {
    const a = await create(w.c.de, { name: 'Tree 1', category_id: w.trees });
    await put(w.c.de, a.id, edit(a, { name: 'Tree 01', status: 'out' }));
    const h = (await historyOf(a.id))[1]!;
    expect(h.changes).toMatchObject({ name: { old: 'Tree 1', new: 'Tree 01' }, status: { old: 'good', new: 'out' } });
    expect(Object.keys(h.changes).sort()).toEqual(['name', 'status']);
  });

  it('AC3 adding one photo and removing another records both', async () => {
    const a = await create(w.c.de, { photos: 2 });
    const [first, second] = a.photos;
    const r = await put(w.c.de, a.id, edit(a, { keep_photos: String(first.id) }), [await jpeg()]);
    expect(r.status).toBe(200);
    expect(r.body.asset.photos).toHaveLength(2);
    expect(r.body.asset.photos.map((p: { id: number }) => p.id)).toContain(first.id);
    expect(r.body.asset.photos.map((p: { id: number }) => p.id)).not.toContain(second.id);
    const h = (await historyOf(a.id))[1]!;
    expect(h.changes.photos_added).toHaveLength(1);
    expect(h.changes.photos_removed).toHaveLength(1);
    // the removed file is gone from disk, the kept one is still there
    expect(existsSync(path.join(process.env.PHOTO_DIR!, second.url.split('/').pop()))).toBe(false);
    expect(existsSync(path.join(process.env.PHOTO_DIR!, first.url.split('/').pop()))).toBe(true);
  });

  it('AC4 a save with no change writes no entry and keeps the version and the last editor', async () => {
    const a = await create();
    const before = await historyCount();
    const r = await put(w.c.de, a.id, edit(a));
    expect(r.status).toBe(200);
    expect(r.body.asset.version).toBe(1);
    expect(r.body.asset.updated_by).toBeNull();
    expect(await historyCount()).toBe(before);
  });

  it('AC7 refused requests write nothing', async () => {
    const a = await create();
    const before = await historyCount();
    await put(w.c.de, a.id, edit(a, { name: '' }));
    await put(w.c.de, a.id, edit(a, { point: PT.riyadh }));
    await put(w.c.viewer, a.id, edit(a, { status: 'out' }));
    await put(w.c.de, a.id, { ...edit(a, { status: 'out' }), version: 99 });
    expect(await historyCount()).toBe(before);
  });
});

describe('geofence on edit (US-039, D-036)', () => {
  it('AC1/AC2 inside the district: a status change and a move to a district vertex are saved', async () => {
    const a = await create(w.c.admin, { point: PT.p });
    expect((await put(w.c.de2, a.id, edit(a, { status: 'maint' }))).status).toBe(200);
    expect((await put(w.c.de2, a.id, edit(a, { point: PT.vertexA, version: 2, status: 'maint' }))).status).toBe(200);
  });

  it('AC3 moving out of the districts is refused with 403 and the asset stays', async () => {
    const a = await create(w.c.admin, { point: PT.p });
    const r = await put(w.c.de2, a.id, edit(a, { point: PT.khobar }));
    expect(r.status).toBe(403);
    expect(r.body.code).toBe('msg.geofence_blocked');
    const row = await owner.query('SELECT ST_Y(location) AS lat FROM asset WHERE id = $1', [a.id]);
    expect(row.rows[0].lat).toBe(26.4207);
  });

  it('AC5 an asset outside the districts cannot be edited at all, even for its status', async () => {
    const outside = await create(w.c.admin, { point: PT.khobar });
    const r = await put(w.c.de2, outside.id, edit(outside, { status: 'out' }));
    expect(r.status).toBe(403);
    expect(r.body.code).toBe('msg.geofence_blocked');
  });

  it('AC6 an asset outside cannot be moved in', async () => {
    const outside = await create(w.c.admin, { point: PT.khobar });
    const r = await put(w.c.de2, outside.id, edit(outside, { point: PT.p }));
    expect(r.status).toBe(403);
  });

  it('AC4 the details tell the page that Edit is not offered outside the districts, but the asset can be viewed', async () => {
    const outside = await create(w.c.admin, { point: PT.khobar });
    const inside = await create(w.c.admin, { point: PT.p, category_id: w.trees });
    const o = await w.t.app.inject({ method: 'GET', url: `/api/assets/${outside.id}`, headers: { host: 'app.test', cookie: w.c.de2 } });
    expect(o.statusCode).toBe(200);
    expect(o.json().asset.can_edit).toBe(false);
    const i = await w.t.app.inject({ method: 'GET', url: `/api/assets/${inside.id}`, headers: { host: 'app.test', cookie: w.c.de2 } });
    expect(i.json().asset.can_edit).toBe(true);
    const v = await w.t.app.inject({ method: 'GET', url: `/api/assets/${inside.id}`, headers: { host: 'app.test', cookie: w.c.viewer } });
    expect(v.json().asset.can_edit).toBe(false);
  });

  it('AC7 with no district boundaries loaded a geofenced edit is 503; others still edit', async () => {
    const a = await create(w.c.admin, { point: PT.p });
    await owner.query("DELETE FROM user_district WHERE boundary_id IN (SELECT id FROM boundary WHERE layer = 'district' AND muni_code = 't9_asset')");
    await owner.query("DELETE FROM boundary WHERE layer = 'district' AND muni_code = 't9_asset'");
    const r = await put(w.c.de2, a.id, edit(a, { status: 'out' }));
    expect(r.status).toBe(503);
    expect(r.body.code).toBe('msg.boundaries_unavailable');
    expect((await put(w.c.de, a.id, edit(a, { status: 'out' }))).status).toBe(200);
  });

  it('US-037 AC6 changing the districts takes effect on the next save', async () => {
    const a = await create(w.c.admin, { point: PT.p });
    await owner.query('DELETE FROM user_district WHERE user_id = $1', [w.de2.id]);
    await owner.query('INSERT INTO user_district (user_id, boundary_id) VALUES ($1, $2)', [w.de2.id, w.fx.districtB]);
    const r = await put(w.c.de2, a.id, edit(a, { status: 'out' }));
    expect(r.status).toBe(403);
  });
});
