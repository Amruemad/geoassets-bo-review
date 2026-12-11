import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { message } from '../src/core/messages';
import { fakeFetch } from './fixtures/boundary-service';
import { call, cleanupTestData, createUser, loginAs, makeApp, owner, type TestApp } from './helpers';

let t: TestApp;
let admin: string, de: string, viewer: string;

// The test database holds no real boundaries, so these tests may empty the table.
async function clearBoundaries(): Promise<void> {
  await owner.query('DELETE FROM user_district');
  await owner.query('DELETE FROM boundary');
}
const count = async () => Number((await owner.query('SELECT count(*) AS n FROM boundary')).rows[0].n);

beforeAll(async () => {
  t = await makeApp();
});
afterAll(async () => {
  await clearBoundaries();
  await cleanupTestData();
  await t.close();
  await owner.end();
});
beforeEach(async () => {
  await cleanupTestData();
  await clearBoundaries();
  admin = await loginAs(t.app, await createUser({ role: 'admin' }));
  de = await loginAs(t.app, await createUser({ role: 'data_entry' }));
  viewer = await loginAs(t.app, await createUser({ role: 'viewer' }));
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const refresh = (cookie?: string) => call(t.app, 'POST', '/api/boundaries/refresh', { cookie });
const loadFixture = async () => {
  vi.stubGlobal('fetch', fakeFetch().fetch);
  const res = await refresh(admin);
  vi.unstubAllGlobals();
  return res;
};

describe('POST /api/boundaries/refresh (TC-401)', () => {
  it('admin: runs the loader and returns the counts', async () => {
    const res = await loadFixture();
    expect(res.status).toBe(200);
    expect(res.body.layers.find((l: { layer: string }) => l.layer === 'district')).toMatchObject({ loaded: 2 });
    expect(await count()).toBe(7);
  });

  it('a second refresh keeps the same row ids, so user districts stay linked', async () => {
    await loadFixture();
    const before = (await owner.query('SELECT id FROM boundary ORDER BY id')).rows;
    expect(before).toHaveLength(7);
    await loadFixture();
    expect((await owner.query('SELECT id FROM boundary ORDER BY id')).rows).toEqual(before);
  });

  it('data entry and viewer get 403, logged out gets 401, and the loader is not run', async () => {
    const spy = vi.fn(fakeFetch().fetch);
    vi.stubGlobal('fetch', spy);
    expect((await refresh(de)).status).toBe(403);
    expect((await refresh(viewer)).status).toBe(403);
    expect((await refresh()).status).toBe(401);
    expect(spy).not.toHaveBeenCalled();
    expect(await count()).toBe(0);
  });

  it('the map service being down is 503 msg.boundaries_unavailable and the loaded copy is unchanged', async () => {
    await loadFixture();
    const before = (await owner.query('SELECT id, loaded_at FROM boundary ORDER BY id')).rows;
    vi.stubGlobal('fetch', fakeFetch({ failWith: new Error('offline') }).fetch);
    const en = await loginAs(t.app, await createUser({ role: 'admin', language: 'en' }));
    const res = await refresh(en);
    expect(res.status).toBe(503);
    expect(res.body.code).toBe('msg.boundaries_unavailable');
    expect(res.body.message).toBe(message('msg.boundaries_unavailable', 'en'));
    expect((await owner.query('SELECT id, loaded_at FROM boundary ORDER BY id')).rows).toEqual(before);
  });

  it('GET on the refresh path is 405 and no other boundary write route exists (TC-202)', async () => {
    expect((await call(t.app, 'GET', '/api/boundaries/refresh', { cookie: admin })).status).toBe(405);
    expect((await call(t.app, 'PUT', '/api/boundaries/1', { cookie: admin, body: {} })).status).toBe(404);
  });
});

describe('GET /api/boundaries?layer= (TC-400)', () => {
  beforeEach(loadFixture);

  it('lists districts with ids, codes, both names and the parent, for every role', async () => {
    for (const cookie of [admin, de, viewer]) {
      const res = await call(t.app, 'GET', '/api/boundaries?layer=district', { cookie });
      expect(res.status).toBe(200);
      expect(res.body.boundaries).toHaveLength(2);
      expect(res.body.boundaries.find((b: { muni_code: string }) => b.muni_code === '10501')).toEqual({
        id: expect.any(Number), layer: 'district', code: '6', muni_code: '10501',
        name_ar: expect.any(String), name_en: 'Al Shati', parent_code: '1050101',
      });
    }
  });

  it('shows the Arabic name when the English name is missing (D-064), even if the column is null', async () => {
    await owner.query("UPDATE boundary SET name_en = NULL WHERE layer = 'district' AND muni_code = '10502'");
    const res = await call(t.app, 'GET', '/api/boundaries?layer=district', { cookie: viewer });
    const row = res.body.boundaries.find((b: { muni_code: string }) => b.muni_code === '10502');
    expect(row.name_en).toBe(row.name_ar);
  });

  it('lists municipalities with their province as parent, and the other two layers', async () => {
    const muni = await call(t.app, 'GET', '/api/boundaries?layer=municipality', { cookie: viewer });
    expect(muni.body.boundaries.map((b: { code: string; parent_code: string }) => [b.code, b.parent_code]).sort()).toEqual([
      ['10501', '105'], ['10502', '105'],
    ]);
    expect((await call(t.app, 'GET', '/api/boundaries?layer=sub_municipality', { cookie: viewer })).body.boundaries).toHaveLength(1);
    expect((await call(t.app, 'GET', '/api/boundaries?layer=province', { cookie: viewer })).body.boundaries).toHaveLength(2);
  });

  it('never returns geometry', async () => {
    const res = await call(t.app, 'GET', '/api/boundaries?layer=district', { cookie: viewer });
    expect(res.body.boundaries.length).toBeGreaterThan(0);
    expect(res.raw).not.toMatch(/geom|coordinates|polygon/i);
  });

  it('a missing or unknown layer is 400 msg.bad_request', async () => {
    for (const q of ['', '?layer=street', '?layer=district&layer=province']) {
      const res = await call(t.app, 'GET', `/api/boundaries${q}`, { cookie: viewer });
      expect(res.status, q).toBe(400);
      expect(res.body.code).toBe('msg.bad_request');
    }
  });

  it('logged out is 401', async () => {
    expect((await call(t.app, 'GET', '/api/boundaries?layer=district')).status).toBe(401);
  });

  it('returns an empty list, not an error, when nothing is loaded', async () => {
    await clearBoundaries();
    const res = await call(t.app, 'GET', '/api/boundaries?layer=district', { cookie: viewer });
    expect(res.status).toBe(200);
    expect(res.body.boundaries).toEqual([]);
  });
});

describe('GET /api/boundaries/status', () => {
  it('empty table: loaded false, zero counts, loaded_at null', async () => {
    const res = await call(t.app, 'GET', '/api/boundaries/status', { cookie: viewer });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      loaded: false, counts: { province: 0, municipality: 0, sub_municipality: 0, district: 0 }, loaded_at: null,
    });
  });

  it('after a load: loaded true, the counts and the latest load time', async () => {
    await loadFixture();
    for (const cookie of [admin, de, viewer]) {
      const res = await call(t.app, 'GET', '/api/boundaries/status', { cookie });
      expect(res.body.loaded).toBe(true);
      expect(res.body.counts).toEqual({ province: 2, municipality: 2, sub_municipality: 1, district: 2 });
      const latest = (await owner.query('SELECT max(loaded_at) AS m FROM boundary')).rows[0].m as Date;
      expect(new Date(res.body.loaded_at).getTime()).toBe(latest.getTime());
    }
  });

  it('districts without the Eastern Province are not "loaded" (the same rule the checks use)', async () => {
    await loadFixture();
    await owner.query("DELETE FROM boundary WHERE layer = 'province' AND code = '105'");
    expect((await call(t.app, 'GET', '/api/boundaries/status', { cookie: viewer })).body.loaded).toBe(false);
  });

  it('logged out is 401', async () => {
    expect((await call(t.app, 'GET', '/api/boundaries/status')).status).toBe(401);
  });
});
