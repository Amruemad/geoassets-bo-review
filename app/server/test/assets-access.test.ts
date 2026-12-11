import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { owner } from './helpers';
import {
  endWorld, historyCount, historyOf, inject, jpeg, multipart, PT, resetWorld, seedAsset, sendAsset, startWorld, type World,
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

async function create(point = PT.p) {
  const r = await sendAsset(w.t.app, 'POST', '/api/assets', w.c.admin, { name: 'Street light A', category_id: w.lights, point }, [await jpeg()]);
  return r.body.asset;
}

const get = (cookie: string | undefined, url: string) => inject(w.t.app, 'GET', url, cookie, undefined);

async function snapshot() {
  const a = await owner.query("SELECT id, name, status, deleted_at, version FROM asset ORDER BY id");
  const p = await owner.query('SELECT count(*) AS n FROM asset_photo');
  return JSON.stringify([a.rows, p.rows, await historyCount()]);
}

describe('delete and restore (US-015, US-044, US-045)', () => {
  it('US-015 AC3/AC4 a delete hides the asset everywhere and keeps the record, photos and history', async () => {
    const a = await create();
    const r = await inject(w.t.app, 'DELETE', `/api/assets/${a.id}`, w.c.admin, undefined);
    expect(r.status).toBe(200);
    expect(r.body.asset.deleted).toBe(true);
    const row = await owner.query('SELECT deleted_by, updated_by, updated_at FROM asset WHERE id = $1', [a.id]);
    expect(row.rows[0]).toMatchObject({ deleted_by: String(w.admin.id), updated_by: null, updated_at: null });
    expect((await owner.query('SELECT count(*) AS n FROM asset_photo WHERE asset_id = $1', [a.id])).rows[0].n).toBe('1');
    expect((await historyOf(a.id)).map((h) => h.action)).toEqual(['create', 'delete']);
    expect((await get(w.c.viewer, '/api/assets')).body.total).toBe(0);
    expect((await get(w.c.viewer, '/api/assets/map')).body.total).toBe(0);
    expect((await get(w.c.admin, '/api/assets')).body.total).toBe(0);
  });

  it('US-015 AC5 and US-023 AC4 non-admins get 404 for the asset and its photos; admins still see them', async () => {
    const a = await create();
    await inject(w.t.app, 'DELETE', `/api/assets/${a.id}`, w.c.admin, undefined);
    for (const c of [w.c.viewer, w.c.de]) {
      expect((await get(c, `/api/assets/${a.id}`)).status).toBe(404);
      expect((await get(c, a.photos[0].url)).status).toBe(404);
    }
    const adminView = await get(w.c.admin, `/api/assets/${a.asset_no}`);
    expect(adminView.status).toBe(200);
    expect(adminView.body.asset).toMatchObject({ deleted: true, can_edit: false });
    expect(adminView.body.asset.deleted_by.full_name).toBe('Admin One');
    expect((await get(w.c.admin, a.photos[0].url)).status).toBe(200);
  });

  it('a second delete of the same asset is 404 and writes no second entry', async () => {
    const a = await create();
    await inject(w.t.app, 'DELETE', `/api/assets/${a.id}`, w.c.admin, undefined);
    expect((await inject(w.t.app, 'DELETE', `/api/assets/${a.id}`, w.c.admin, undefined)).status).toBe(404);
    expect(await historyOf(a.id)).toHaveLength(2);
  });

  it('US-044 lists deleted assets with who and when, and finds one by number', async () => {
    const one = await create();
    const two = await create(PT.inB);
    for (const x of [one, two]) await inject(w.t.app, 'DELETE', `/api/assets/${x.id}`, w.c.admin, undefined);
    const all = await get(w.c.admin, '/api/assets/deleted');
    expect(all.body.total).toBe(2);
    expect(all.body.assets[0]).toMatchObject({ deleted_by: { full_name: 'Admin One' }, category: { name_en: 'Street lights' } });
    expect(all.body.assets[0].deleted_at).toBeTruthy();
    const found = await get(w.c.admin, `/api/assets/deleted?q=${two.asset_no}`);
    expect(found.body.assets.map((a: { asset_no: string }) => a.asset_no)).toEqual([two.asset_no]);
    expect((await get(w.c.admin, '/api/assets/deleted?q=zzz')).body.total).toBe(0);
  });

  it('US-045 restore brings back the same asset with its data and a history entry, without a nearby check', async () => {
    const a = await create();
    await inject(w.t.app, 'DELETE', `/api/assets/${a.id}`, w.c.admin, undefined);
    const twin = await sendAsset(w.t.app, 'POST', '/api/assets', w.c.admin, { category_id: w.lights, point: PT.n01 }, [await jpeg()]);
    expect(twin.status).toBe(201); // no warning while the first one is deleted (US-013 AC5)
    const r = await inject(w.t.app, 'POST', `/api/assets/${a.id}/restore`, w.c.admin, undefined);
    expect(r.status).toBe(200);
    expect(r.body.asset).toMatchObject({ asset_no: a.asset_no, deleted: false, registered_at: a.registered_at, version: 1, name: 'Street light A' });
    expect(r.body.asset.photos).toHaveLength(1);
    expect((await historyOf(a.id)).map((h) => h.action)).toEqual(['create', 'delete', 'restore']);
    expect((await get(w.c.viewer, '/api/assets')).body.total).toBe(2);
  });

  it('restoring an asset that is not deleted is 404', async () => {
    const a = await create();
    expect((await inject(w.t.app, 'POST', `/api/assets/${a.id}/restore`, w.c.admin, undefined)).status).toBe(404);
  });
});

describe('permission matrix for the asset routes (role-permissions, TC-367…TC-376 style)', () => {
  type Who = 'admin' | 'de' | 'viewer' | 'anon';
  const everyone: Who[] = ['admin', 'de', 'viewer'];
  interface Row {
    row: string;
    run: (cookie: string | undefined, id: number, photoUrl: string) => ReturnType<typeof inject>;
    allowed: Who[];
  }
  const form = () => multipart({ name: 'Matrix', category_id: w.lights, status: 'good', latitude: PT.inB.lat, longitude: PT.inB.lng });
  const rows: Row[] = [
    { row: 'GET /assets', run: (c) => get(c, '/api/assets'), allowed: everyone },
    { row: 'GET /assets/map', run: (c) => get(c, '/api/assets/map'), allowed: everyone },
    { row: 'GET /assets/:id', run: (c, id) => get(c, `/api/assets/${id}`), allowed: everyone },
    { row: 'GET /photos/:file', run: (c, _id, url) => get(c, url), allowed: everyone },
    { row: 'POST /assets', run: (c) => { const f = form(); return inject(w.t.app, 'POST', '/api/assets', c, f.payload, f.contentType); }, allowed: ['admin', 'de'] },
    { row: 'PUT /assets/:id', run: (c, id) => { const f = multipart({ category_id: w.lights, status: 'maint', version: 1 }); return inject(w.t.app, 'PUT', `/api/assets/${id}`, c, f.payload, f.contentType); }, allowed: ['admin', 'de'] },
    { row: 'DELETE /assets/:id', run: (c, id) => inject(w.t.app, 'DELETE', `/api/assets/${id}`, c, undefined), allowed: ['admin'] },
    { row: 'POST /assets/:id/restore', run: (c, id) => inject(w.t.app, 'POST', `/api/assets/${id}/restore`, c, undefined), allowed: ['admin'] },
    { row: 'GET /assets/deleted', run: (c) => get(c, '/api/assets/deleted'), allowed: ['admin'] },
    { row: 'GET /assets/:id/history', run: (c, id) => get(c, `/api/assets/${id}/history`), allowed: ['admin'] },
  ];

  const cookieOf = (who: Who) => (who === 'anon' ? undefined : w.c[who]);

  for (const r of rows) {
    for (const who of ['admin', 'de', 'viewer', 'anon'] as Who[]) {
      const allowed = r.allowed.includes(who);
      it(`${r.row} as ${who}: ${allowed ? 'allowed' : who === 'anon' ? '401' : '403'}`, async () => {
        const a = await create();
        const url = a.photos[0].url;
        const before = await snapshot();
        const res = await r.run(cookieOf(who), a.id, url);
        if (allowed) {
          // Restore of a live asset is 404; every other allowed call must get past the guard.
          expect([401, 403]).not.toContain(res.status);
        } else {
          expect(res.status).toBe(who === 'anon' ? 401 : 403);
          expect(await snapshot()).toBe(before);
        }
      });
    }
  }

  it('a forbidden role gets a translated message', async () => {
    const a = await create();
    const r = await get(w.c.viewer, `/api/assets/${a.id}/history`);
    expect(r.body.code).toBe('msg.forbidden');
    expect(r.body.message).toBeTruthy();
  });
});

describe('history is read only (US-042 AC8, US-043)', () => {
  it('lists entries newest first with the user, action, changes and category names', async () => {
    const a = await create();
    await sendAsset(w.t.app, 'PUT', `/api/assets/${a.id}`, w.c.de, { category_id: w.trees, version: 1 });
    const r = await get(w.c.admin, `/api/assets/${a.id}/history`);
    expect(r.status).toBe(200);
    expect(r.body.history.map((h: { action: string }) => h.action)).toEqual(['edit', 'create']);
    expect(r.body.history[0].user.full_name).toBe('De One');
    expect(r.body.history[0].changes.category_id).toEqual({
      old: { id: w.lights, name_ar: 'أعمدة الإنارة', name_en: 'Street lights' },
      new: { id: w.trees, name_ar: 'الأشجار', name_en: 'Trees' },
    });
  });

  it('keeps HTML in a name as literal text', async () => {
    const r = await sendAsset(w.t.app, 'POST', '/api/assets', w.c.admin, { name: '<b>x</b>', category_id: w.lights, point: PT.p }, [await jpeg()]);
    const h = await get(w.c.admin, `/api/assets/${r.body.asset.id}/history`);
    expect(h.body.history[0].changes.name.new).toBe('<b>x</b>');
  });

  it('any role sending PUT, PATCH, POST or DELETE to the history route is not 2xx and changes nothing', async () => {
    const a = await create();
    const before = await historyCount();
    for (const cookie of [w.c.admin, w.c.de, w.c.viewer, undefined]) {
      for (const method of ['PUT', 'PATCH', 'POST', 'DELETE']) {
        const res = await inject(w.t.app, method, `/api/assets/${a.id}/history`, cookie, undefined);
        expect(res.status, `${method}`).toBeGreaterThanOrEqual(400);
      }
    }
    expect(await historyCount()).toBe(before);
  });

  it('the running database role cannot update or delete a history row (NFR-009)', async () => {
    const a = await create();
    await expect(w.t.appPool.query('UPDATE asset_history SET action = $1 WHERE asset_id = $2', ['edit', a.id])).rejects.toThrow(/permission denied/);
    await expect(w.t.appPool.query('DELETE FROM asset_history WHERE asset_id = $1', [a.id])).rejects.toThrow(/permission denied/);
    expect(await historyOf(a.id)).toHaveLength(1);
  });

  it('404 for a history request about an asset that does not exist', async () => {
    expect((await get(w.c.admin, '/api/assets/999999999/history')).status).toBe(404);
    expect((await get(w.c.admin, '/api/assets/abc/history')).status).toBe(404);
  });
});

describe('photo route safety (US-012 AC9)', () => {
  it('serves a stored photo as an image to any logged-in role', async () => {
    const a = await create();
    for (const c of [w.c.admin, w.c.de, w.c.viewer]) {
      const r = await get(c, a.photos[0].url);
      expect(r.status).toBe(200);
      expect(r.headers['content-type']).toContain('image/jpeg');
      expect(r.headers['x-content-type-options']).toBe('nosniff');
    }
  });

  it.each([
    ['a path going up', '/api/photos/..%2F..%2F.env'],
    ['a name that is not ours', '/api/photos/secret.jpg'],
    ['a uuid with a different extension', '/api/photos/00000000-0000-4000-8000-000000000000.png'],
    ['a well-formed name that is not stored', '/api/photos/00000000-0000-4000-8000-000000000000.jpg'],
  ])('%s is 404 and never touches another file', async (_n, url) => {
    expect((await get(w.c.admin, url)).status).toBe(404);
  });

  it('a stored name whose file is missing on disk is 404, not a server error', async () => {
    const seeded = await seedAsset(w.admin.id, { category_id: w.lights, point: PT.p, photos: 1 });
    const file = (await owner.query('SELECT file_name FROM asset_photo WHERE asset_id = $1', [seeded.id])).rows[0].file_name;
    expect((await get(w.c.admin, `/api/photos/${file}`)).status).toBe(404);
  });
});

describe('details (US-023)', () => {
  it('AC1 returns the data the page shows, with names of the people and the category in both languages', async () => {
    const a = await create();
    await sendAsset(w.t.app, 'PUT', `/api/assets/${a.id}`, w.c.de, { category_id: w.lights, status: 'maint', version: 1 });
    const r = await get(w.c.viewer, `/api/assets/${a.id}`);
    expect(r.body.asset).toMatchObject({
      asset_no: a.asset_no, name: 'Street light A', status: 'maint', latitude: 26.4207, longitude: 50.0888,
      category: { name_ar: 'أعمدة الإنارة', name_en: 'Street lights' },
      created_by: { full_name: 'Admin One' }, updated_by: { full_name: 'De One' }, can_edit: false,
    });
    expect(r.body.asset.deleted_by).toBeUndefined();
    expect(r.body.asset.photos[0].url).toMatch(/^\/api\/photos\/[0-9a-f-]{36}\.jpg$/);
  });

  it('can be opened by asset number and 404s for unknown references', async () => {
    const a = await create();
    expect((await get(w.c.viewer, `/api/assets/${a.asset_no}`)).body.asset.id).toBe(a.id);
    expect((await get(w.c.viewer, '/api/assets/GA-999999')).status).toBe(404);
    expect((await get(w.c.viewer, '/api/assets/%27%20OR%201%3D1--')).status).toBe(404);
  });
});
