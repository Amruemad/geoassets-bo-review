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

describe('soft delete and removed history/deleted/restore routes (V2-T4, US-015)', () => {
  it('US-015 AC3/AC4 a delete hides the asset everywhere and keeps the record and photos without writing history', async () => {
    const a = await create();
    const r = await inject(w.t.app, 'DELETE', `/api/assets/${a.id}`, w.c.admin, undefined);
    expect(r.status).toBe(200);
    expect(r.body.asset.deleted).toBe(true);
    const row = await owner.query('SELECT deleted_by, updated_by, updated_at FROM asset WHERE id = $1', [a.id]);
    expect(row.rows[0]).toMatchObject({ deleted_by: String(w.admin.id), updated_by: null, updated_at: null });
    expect((await owner.query('SELECT count(*) AS n FROM asset_photo WHERE asset_id = $1', [a.id])).rows[0].n).toBe('1');
    expect(await historyOf(a.id)).toHaveLength(0);
    expect((await get(w.c.viewer, '/api/assets')).body.total).toBe(0);
    expect((await get(w.c.viewer, '/api/assets/map')).body.total).toBe(0);
    expect((await get(w.c.admin, '/api/assets')).body.total).toBe(0);
  });

  it('V2-T4 a deleted asset and its photos return 404 for both viewer and admin', async () => {
    const a = await create();
    await inject(w.t.app, 'DELETE', `/api/assets/${a.id}`, w.c.admin, undefined);
    for (const c of [w.c.viewer, w.c.admin]) {
      expect((await get(c, `/api/assets/${a.id}`)).status).toBe(404);
      expect((await get(c, `/api/assets/${a.asset_no}`)).status).toBe(404);
      expect((await get(c, a.photos[0].url)).status).toBe(404);
    }
  });

  it('a second delete of the same asset is 404', async () => {
    const a = await create();
    await inject(w.t.app, 'DELETE', `/api/assets/${a.id}`, w.c.admin, undefined);
    expect((await inject(w.t.app, 'DELETE', `/api/assets/${a.id}`, w.c.admin, undefined)).status).toBe(404);
  });

  it('V2-T4 removed routes /deleted, /restore, and /history return 404 for signed-in users (and /deleted hits GET /api/assets/:id auth guard for anon)', async () => {
    const a = await create();
    for (const c of [w.c.admin, w.c.viewer]) {
      expect((await get(c, '/api/assets/deleted')).status).toBe(404);
      expect((await inject(w.t.app, 'POST', `/api/assets/${a.id}/restore`, c, undefined)).status).toBe(404);
      expect((await get(c, `/api/assets/${a.id}/history`)).status).toBe(404);
    }
    // Anonymous requests to /api/assets/deleted match GET /api/assets/:id so requireSession returns 401 (no route leak).
    expect((await get(undefined, '/api/assets/deleted')).status).toBe(401);
    expect((await inject(w.t.app, 'POST', `/api/assets/${a.id}/restore`, undefined, undefined)).status).toBe(404);
    expect((await get(undefined, `/api/assets/${a.id}/history`)).status).toBe(404);
  });
});

describe('permission matrix for the asset routes (role-permissions, TC-367…TC-376 style)', () => {
  type Who = 'admin' | 'viewer' | 'anon';
  const everyone: Who[] = ['admin', 'viewer'];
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
    { row: 'POST /assets', run: (c) => { const f = form(); return inject(w.t.app, 'POST', '/api/assets', c, f.payload, f.contentType); }, allowed: ['admin'] },
    { row: 'PUT /assets/:id', run: (c, id) => { const f = multipart({ category_id: w.lights, status: 'maint', version: 1 }); return inject(w.t.app, 'PUT', `/api/assets/${id}`, c, f.payload, f.contentType); }, allowed: ['admin'] },
    { row: 'DELETE /assets/:id', run: (c, id) => inject(w.t.app, 'DELETE', `/api/assets/${id}`, c, undefined), allowed: ['admin'] },
  ];

  const cookieOf = (who: Who) => (who === 'anon' ? undefined : w.c[who]);

  for (const r of rows) {
    for (const who of ['admin', 'viewer', 'anon'] as Who[]) {
      const allowed = r.allowed.includes(who);
      it(`${r.row} as ${who}: ${allowed ? 'allowed' : who === 'anon' ? '401' : '403'}`, async () => {
        const a = await create();
        const url = a.photos[0].url;
        const before = await snapshot();
        const res = await r.run(cookieOf(who), a.id, url);
        if (allowed) {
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
    const r = await inject(w.t.app, 'DELETE', `/api/assets/${a.id}`, w.c.viewer, undefined);
    expect(r.body.code).toBe('msg.forbidden');
    expect(r.body.message).toBeTruthy();
  });
});

describe('photo route safety (US-012 AC9)', () => {
  it('serves a stored photo as an image to any logged-in role', async () => {
    const a = await create();
    for (const c of [w.c.admin, w.c.admin2, w.c.viewer]) {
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
  it('AC1 returns the data the page shows, with category in both languages and no created_by/updated_by', async () => {
    const a = await create();
    await sendAsset(w.t.app, 'PUT', `/api/assets/${a.id}`, w.c.admin2, { category_id: w.lights, status: 'maint', version: 1 });
    const r = await get(w.c.viewer, `/api/assets/${a.id}`);
    expect(r.body.asset).toMatchObject({
      asset_no: a.asset_no, name: 'Street light A', status: 'maint', latitude: 26.4207, longitude: 50.0888,
      category: { name_ar: 'أعمدة الإنارة', name_en: 'Street lights' },
      can_edit: false,
    });
    expect(r.body.asset.created_by).toBeUndefined();
    expect(r.body.asset.updated_by).toBeUndefined();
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
