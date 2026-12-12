import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  call, cleanupTestData, createDistrict, createUser, loginAs, makeApp, owner, removeTestDistricts, type TestApp,
} from './helpers';

let t: TestApp;
beforeAll(async () => {
  t = await makeApp();
});
afterAll(async () => {
  await cleanupTestData();
  await removeTestDistricts();
  await t.close();
  await owner.end();
});
beforeEach(async () => {
  await cleanupTestData();
  await removeTestDistricts();
});

async function geofenced(districtIds: number[]) {
  const u = await createUser({ role: 'data_entry' });
  await owner.query('UPDATE app_user SET geofence_on = true WHERE id = $1', [u.id]);
  for (const id of districtIds) await owner.query('INSERT INTO user_district (user_id, boundary_id) VALUES ($1, $2)', [u.id, id]);
  return u;
}

// TASK-014a item 5: the pages name the user's own districts (design 04 note, design 05 geofence banner).
describe('GET /api/auth/me districts', () => {
  it('lists a geofenced Data Entry user\'s districts with both names', async () => {
    const a = await createDistrict('d1', 'العليا', 'Al Olaya');
    const b = await createDistrict('d2', 'الملز', null);
    const u = await geofenced([b, a]);
    const res = await call(t.app, 'GET', '/api/auth/me', { cookie: await loginAs(t.app, u) });
    expect(res.status).toBe(200);
    expect(res.body.user.districts).toEqual([
      { id: a, name_ar: 'العليا', name_en: 'Al Olaya', code: 'd1', muni_code: expect.anything() },
      { id: b, name_ar: 'الملز', name_en: null, code: 'd2', muni_code: expect.anything() },
    ]); // the codes let the asset form map outline them (US-041)
  });

  it('answers the same on login, so the page has them straight away', async () => {
    const a = await createDistrict('d1', 'العليا', 'Al Olaya');
    const u = await geofenced([a]);
    const res = await call(t.app, 'POST', '/api/auth/login', { body: { username: u.username, password: u.password } });
    expect(res.body.user.districts).toHaveLength(1);
  });

  it('is an empty list when geofencing is off, even if districts are still assigned', async () => {
    const a = await createDistrict('d1', 'العليا', 'Al Olaya');
    const u = await geofenced([a]);
    await owner.query('UPDATE app_user SET geofence_on = false WHERE id = $1', [u.id]);
    const res = await call(t.app, 'GET', '/api/auth/me', { cookie: await loginAs(t.app, u) });
    expect(res.body.user.districts).toEqual([]);
  });

  it('is an empty list for an admin and a viewer', async () => {
    for (const role of ['admin', 'viewer'] as const) {
      const u = await createUser({ role });
      const res = await call(t.app, 'GET', '/api/auth/me', { cookie: await loginAs(t.app, u) });
      expect(res.body.user.districts).toEqual([]);
    }
  });
});
