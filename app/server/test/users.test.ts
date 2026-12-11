import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { USER_CHANGE_LOCK } from '../src/modules/users/service';
import {
  call, cleanupTestData, createDistrict, createUser, keepOnlyTheseAdminsActive, loginAs, makeApp, owner,
  removeTestDistricts, sessionCount, PASSWORD, type FixtureUser, type TestApp,
} from './helpers';

let t: TestApp;
let admin: FixtureUser;
let adminCookie: string;

beforeAll(async () => {
  t = await makeApp();
});
afterAll(async () => {
  await removeTestDistricts();
  await cleanupTestData();
  await t.close();
  await owner.end();
});
beforeEach(async () => {
  await removeTestDistricts();
  await cleanupTestData();
  admin = await createUser({ role: 'admin' });
  adminCookie = await loginAs(t.app, admin);
});

const create = (body: Record<string, unknown>) =>
  call(t.app, 'POST', '/api/users', { cookie: adminCookie, body });
const valid = (over: Record<string, unknown> = {}) => ({
  username: 't_sara.k', full_name: 'Sara K', role: 'data_entry', password: 'Start2026', ...over,
});
const userCount = async () => Number((await owner.query("SELECT count(*) AS n FROM app_user WHERE username LIKE 't\\_%'")).rows[0].n);

describe('US-004 create a user', () => {
  it('AC1: creates the user, who appears in the list as Data Entry, active, geofencing off, and can log in', async () => {
    const res = await create(valid());
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      username: 't_sara.k', full_name: 'Sara K', role: 'data_entry', active: true, geofence_on: false, districts: [],
    });
    const list = await call(t.app, 'GET', '/api/users', { cookie: adminCookie });
    expect(list.body.users.find((u: { username: string }) => u.username === 't_sara.k')).toMatchObject({
      role: 'data_entry', active: true, geofence_on: false,
    });
    const login = await call(t.app, 'POST', '/api/auth/login', { body: { username: 't_sara.k', password: 'Start2026' } });
    expect(login.status).toBe(200);
  });

  it('never returns a password or hash, in the create reply or the list (TC-404)', async () => {
    const res = await create(valid());
    const list = await call(t.app, 'GET', '/api/users', { cookie: adminCookie });
    for (const raw of [res.raw, list.raw]) expect(raw).not.toMatch(/password|hash|salt|\$argon2/i);
  });

  it('stores only an argon2id hash', async () => {
    await create(valid());
    const { rows } = await owner.query("SELECT password_hash FROM app_user WHERE username = 't_sara.k'");
    expect(rows[0].password_hash).toMatch(/^\$argon2id\$/);
    expect(rows[0].password_hash).not.toContain('Start2026');
  });

  it('D-082: the username is stored in lowercase, any case is accepted on input', async () => {
    const res = await create(valid({ username: 'T_Sara.K' }));
    expect(res.status).toBe(201);
    expect(res.body.user.username).toBe('t_sara.k');
  });

  it('AC2: a username that differs only in case is refused with msg.username_taken (422), nothing created', async () => {
    await create(valid());
    const before = await userCount();
    const res = await create(valid({ username: 'T_SARA.K' }));
    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({ code: 'msg.username_taken', field: 'username' });
    expect(await userCount()).toBe(before);
  });

  it.each([
    ['ab', false], ['t_', false], ['sara k', false], ['sara-k', false], ['سارة', false],
    ['abc', true], ['a'.repeat(30), true], ['a'.repeat(31), false], ['a.b_c9', true],
  ])('AC3: username %j valid=%s', async (username, ok) => {
    const name = ok && username.length >= 3 ? username : username;
    const res = await create(valid({ username: name }));
    if (ok) {
      expect(res.status).toBe(201);
      await owner.query('DELETE FROM app_user WHERE username = $1', [name]);
    } else {
      expect(res.status).toBe(422);
      expect(res.body).toMatchObject({ code: 'msg.username_rule', field: 'username' });
    }
  });

  it.each([
    ['abcdefg', false], ['abcdefgh', false], ['12345678', false], ['abcdefg1', true], ['كلمةسر12', true],
  ])('AC4: password %j valid=%s', async (password, ok) => {
    const res = await create(valid({ password }));
    if (ok) expect(res.status).toBe(201);
    else {
      expect(res.status).toBe(422);
      expect(res.body).toMatchObject({ code: 'msg.password_rule', field: 'password' });
      expect(await userCount()).toBe(1); // only the admin fixture
    }
  });

  it('AC5: an empty or unknown role gives msg.required on role and nothing is created', async () => {
    for (const role of ['', undefined, 'boss']) {
      const res = await create(valid({ role }));
      expect(res.status).toBe(422);
      expect(res.body).toMatchObject({ code: 'msg.required', field: 'role' });
    }
    expect(await userCount()).toBe(1);
  });

  it('requires a full name of 1 to 100 characters (FR-005)', async () => {
    expect((await create(valid({ full_name: '   ' }))).body).toMatchObject({ code: 'msg.required', field: 'full_name' });
    const long = await create(valid({ full_name: 'x'.repeat(101) }));
    expect(long.status).toBe(422);
    expect(long.body).toMatchObject({ code: 'msg.max_length', field: 'full_name', params: { n: 100 } });
    expect((await create(valid({ full_name: 'x'.repeat(100) }))).status).toBe(201);
  });

  it('AC7: a full name with markup is stored and returned as the literal text (NFR-007)', async () => {
    const res = await create(valid({ full_name: '<b>Sara</b>' }));
    expect(res.status).toBe(201);
    expect(res.body.user.full_name).toBe('<b>Sara</b>');
  });

  it('reports every field error in errors[], with the first one at the top', async () => {
    const res = await create({ username: 'a', full_name: '', role: '', password: 'x' });
    expect(res.status).toBe(422);
    expect(res.body.errors.map((e: { field: string }) => e.field)).toEqual(['username', 'full_name', 'role', 'password']);
    expect(res.body.code).toBe(res.body.errors[0].code);
  });

  it('can create a Data Entry user with geofencing and districts in one request (FR-005)', async () => {
    const d1 = await createDistrict('d1', 'العليا', 'Al Olaya');
    const res = await create(valid({ geofence_on: true, districts: [d1] }));
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ geofence_on: true });
    expect(res.body.user.districts).toEqual([{ id: d1, name_ar: 'العليا', name_en: 'Al Olaya' }]);
  });

  it('geofencing on an admin or viewer at creation is 422 msg.geofence_role_invalid (D-083)', async () => {
    const d1 = await createDistrict('d1', 'العليا', 'Al Olaya');
    for (const role of ['admin', 'viewer']) {
      const res = await create(valid({ role, geofence_on: true, districts: [d1] }));
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('msg.geofence_role_invalid');
    }
    expect(await userCount()).toBe(1);
  });

  it('a malformed JSON body is 400 msg.bad_request, not a crash', async () => {
    const res = await call(t.app, 'POST', '/api/users', {
      cookie: adminCookie, body: '{not json', headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('msg.bad_request');
  });
});

describe('GET /api/users (FR-006)', () => {
  it('lists username, full name, role, active, geofencing and districts for every user', async () => {
    const de = await createUser({ role: 'data_entry', active: false });
    const res = await call(t.app, 'GET', '/api/users', { cookie: adminCookie });
    expect(res.status).toBe(200);
    expect(res.body.users.find((u: { id: number }) => u.id === de.id)).toMatchObject({
      username: de.username, role: 'data_entry', active: false, geofence_on: false, districts: [],
    });
  });
});

describe('US-005 change a role', () => {
  const put = (id: number, body: Record<string, unknown>, cookie = adminCookie) =>
    call(t.app, 'PUT', `/api/users/${id}`, { cookie, body });

  it('AC1: the list shows the new role and the next write by the user is 403 (same session)', async () => {
    const de = await createUser({ role: 'data_entry' });
    const cookie = await loginAs(t.app, de);
    expect((await put(de.id, { role: 'viewer' })).body.user.role).toBe('viewer');
    // a role-gated route that data_entry could reach is not available to viewer; users routes check the role now
    const refused = await call(t.app, 'POST', '/api/users', { cookie, body: valid() });
    expect(refused.status).toBe(403);
    const me = await call(t.app, 'GET', '/api/auth/me', { cookie });
    expect(me.body.user.role).toBe('viewer');
  });

  it('AC2: changing a geofenced Data Entry user to admin turns geofencing off and clears districts; back to Data Entry stays off', async () => {
    const d1 = await createDistrict('d1', 'العليا', 'Al Olaya');
    const de2 = await createUser({ role: 'data_entry' });
    expect((await put(de2.id, { geofence_on: true, districts: [d1] })).status).toBe(200);
    const toAdmin = await put(de2.id, { role: 'admin' });
    expect(toAdmin.body.user).toMatchObject({ role: 'admin', geofence_on: false, districts: [] });
    expect((await owner.query('SELECT count(*) AS n FROM user_district WHERE user_id = $1', [de2.id])).rows[0].n).toBe('0');
    const back = await put(de2.id, { role: 'data_entry' });
    expect(back.body.user).toMatchObject({ role: 'data_entry', geofence_on: false, districts: [] });
  });

  it('AC3: the last active admin cannot be demoted (msg.last_admin); with a second admin it can', async () => {
    await keepOnlyTheseAdminsActive([admin.id]);
    const refused = await put(admin.id, { role: 'data_entry' });
    expect(refused.status).toBe(422);
    expect(refused.body.code).toBe('msg.last_admin');
    expect((await owner.query('SELECT role FROM app_user WHERE id = $1', [admin.id])).rows[0].role).toBe('admin');
    const admin2 = await createUser({ role: 'admin' });
    const ok = await put(admin.id, { role: 'data_entry' });
    expect(ok.status).toBe(200);
    expect(ok.body.user.role).toBe('data_entry');
    void admin2;
  });

  it('a deactivated admin does not count as an active admin', async () => {
    await keepOnlyTheseAdminsActive([admin.id]);
    await createUser({ role: 'admin', active: false });
    expect((await put(admin.id, { role: 'viewer' })).body.code).toBe('msg.last_admin');
  });

  it('TC-461: username and full_name are read-only on edit (ignored)', async () => {
    const de = await createUser();
    const res = await put(de.id, { username: 'changed', full_name: 'Changed', role: 'viewer' });
    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe(de.username);
    expect(res.body.user.full_name).toBe(`Name ${de.username}`);
  });

  it('an unknown role value is 422 msg.required; an unknown user is 404 msg.user_not_found; a bad id is 404', async () => {
    const de = await createUser();
    expect((await put(de.id, { role: 'boss' })).body).toMatchObject({ code: 'msg.required', field: 'role' });
    expect((await put(999999999, { role: 'viewer' })).status).toBe(404);
    expect((await put(999999999, { role: 'viewer' })).body.code).toBe('msg.user_not_found');
    const bad = await call(t.app, 'PUT', '/api/users/abc', { cookie: adminCookie, body: { role: 'viewer' } });
    expect(bad.status).toBe(404);
  });

  it('user changes are serialised: an update waits while another change holds the lock (last-admin race)', async () => {
    const de = await createUser();
    const holder = await owner.connect();
    try {
      await holder.query('SELECT pg_advisory_lock($1)', [USER_CHANGE_LOCK]);
      let settled = false;
      const pending = put(de.id, { role: 'viewer' }).then((r) => {
        settled = true;
        return r;
      });
      await new Promise((r) => setTimeout(r, 400));
      expect(settled).toBe(false);
      await holder.query('SELECT pg_advisory_unlock($1)', [USER_CHANGE_LOCK]);
      expect((await pending).status).toBe(200);
    } finally {
      await holder.query('SELECT pg_advisory_unlock_all()').catch(() => undefined);
      holder.release();
    }
  });
});

describe('US-006 reset a password', () => {
  const reset = (id: number, password: unknown, cookie = adminCookie) =>
    call(t.app, 'POST', `/api/users/${id}/password`, { cookie, body: { password } });

  it('AC1: the new password works and the old one does not', async () => {
    const v = await createUser({ role: 'viewer', password: 'View2026' });
    expect((await reset(v.id, 'NewPass99')).status).toBe(200);
    const login = (p: string) => call(t.app, 'POST', '/api/auth/login', { body: { username: v.username, password: p } });
    expect((await login('View2026')).body.code).toBe('msg.login_failed');
    expect((await login('NewPass99')).status).toBe(200);
  });

  it('AC2: a 6-character password is refused with msg.password_rule and the old one still works', async () => {
    const v = await createUser({ role: 'viewer', password: 'View2026' });
    const res = await reset(v.id, 'short1');
    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({ code: 'msg.password_rule', field: 'password' });
    expect((await call(t.app, 'POST', '/api/auth/login', { body: { username: v.username, password: 'View2026' } })).status).toBe(200);
  });

  it('AC3: a reset ends every session of the user (next request 401)', async () => {
    const v = await createUser({ role: 'viewer' });
    const phone = await loginAs(t.app, v);
    const laptop = await loginAs(t.app, v);
    await reset(v.id, 'NewPass99');
    expect((await call(t.app, 'GET', '/api/auth/me', { cookie: phone })).status).toBe(401);
    expect((await call(t.app, 'GET', '/api/auth/me', { cookie: laptop })).status).toBe(401);
    expect(await sessionCount(v.id)).toBe(0);
  });

  it('is 404 for an unknown user and 422 for a missing password', async () => {
    expect((await reset(999999999, 'NewPass99')).status).toBe(404);
    const v = await createUser();
    expect((await reset(v.id, undefined)).status).toBe(422);
  });
});

describe('US-007 deactivate and reactivate', () => {
  const put = (id: number, body: Record<string, unknown>) => call(t.app, 'PUT', `/api/users/${id}`, { cookie: adminCookie, body });

  it('AC1/AC2: deactivating shows Deactivated, blocks login, and ends open sessions (next request 401)', async () => {
    const de = await createUser();
    const cookie = await loginAs(t.app, de);
    const res = await put(de.id, { active: false });
    expect(res.body.user.active).toBe(false);
    expect(await sessionCount(de.id)).toBe(0); // removed by the deactivation itself, not by the next request
    expect((await call(t.app, 'GET', '/api/auth/me', { cookie })).status).toBe(401);
    expect((await call(t.app, 'POST', '/api/auth/login', { body: { username: de.username, password: PASSWORD } })).body.code).toBe('msg.login_failed');
  });

  it('AC2 (defence in depth): a session that survived somehow is still refused for a deactivated account', async () => {
    const de = await createUser();
    const cookie = await loginAs(t.app, de);
    await owner.query('UPDATE app_user SET active = false WHERE id = $1', [de.id]); // bypasses the API
    expect((await call(t.app, 'GET', '/api/auth/me', { cookie })).status).toBe(401);
  });

  it('AC3: reactivating lets the user log in with their last password', async () => {
    const de = await createUser({ active: false });
    expect((await put(de.id, { active: true })).body.user.active).toBe(true);
    expect((await call(t.app, 'POST', '/api/auth/login', { body: { username: de.username, password: PASSWORD } })).status).toBe(200);
  });

  it('AC4: the last active admin cannot be deactivated (msg.last_admin)', async () => {
    await keepOnlyTheseAdminsActive([admin.id]);
    const res = await put(admin.id, { active: false });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('msg.last_admin');
    expect((await owner.query('SELECT active FROM app_user WHERE id = $1', [admin.id])).rows[0].active).toBe(true);
  });

  it('AC5: users are never deleted; there is no DELETE route (D-042)', async () => {
    const de = await createUser();
    const res = await call(t.app, 'DELETE', `/api/users/${de.id}`, { cookie: adminCookie });
    expect(res.status).toBe(405);
    expect(await userCount()).toBe(2);
  });

  it('a reactivated user can be changed in the same call as the role', async () => {
    const de = await createUser({ active: false });
    const res = await put(de.id, { active: true, role: 'viewer' });
    expect(res.body.user).toMatchObject({ active: true, role: 'viewer' });
  });
});

describe('US-037 geofencing settings, server side (D-030, D-049, D-070)', () => {
  const put = (id: number, body: Record<string, unknown>) => call(t.app, 'PUT', `/api/users/${id}`, { cookie: adminCookie, body });

  it('AC1: geofencing on with two districts shows on the user', async () => {
    const [d1, d2] = [await createDistrict('d1', 'العليا', 'Al Olaya'), await createDistrict('d2', 'الملز', null)];
    const de2 = await createUser();
    const res = await put(de2.id, { geofence_on: true, districts: [d1, d2] });
    expect(res.status).toBe(200);
    expect(res.body.user.geofence_on).toBe(true);
    expect(res.body.user.districts).toEqual([
      { id: d1, name_ar: 'العليا', name_en: 'Al Olaya' },
      { id: d2, name_ar: 'الملز', name_en: null },
    ]);
  });

  it('AC2: on with no district is 422 msg.select_district and nothing is saved', async () => {
    const de2 = await createUser();
    for (const body of [{ geofence_on: true }, { geofence_on: true, districts: [] }]) {
      const res = await put(de2.id, body);
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('msg.select_district');
    }
    expect((await owner.query('SELECT geofence_on FROM app_user WHERE id = $1', [de2.id])).rows[0].geofence_on).toBe(false);
  });

  it('a district id that is not a loaded district is 422 msg.select_district', async () => {
    const de2 = await createUser();
    const res = await put(de2.id, { geofence_on: true, districts: [987654321] });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('msg.select_district');
  });

  it('AC3: turning it off keeps the user and clears the districts', async () => {
    const d1 = await createDistrict('d1', 'العليا', 'Al Olaya');
    const de2 = await createUser();
    await put(de2.id, { geofence_on: true, districts: [d1] });
    const off = await put(de2.id, { geofence_on: false });
    expect(off.body.user).toMatchObject({ geofence_on: false, districts: [] });
  });

  it('replacing the districts replaces the whole list (AC6 precondition)', async () => {
    const [d1, d2] = [await createDistrict('d1', 'العليا', 'Al Olaya'), await createDistrict('d2', 'الملز', 'Al Malaz')];
    const de2 = await createUser();
    await put(de2.id, { geofence_on: true, districts: [d1] });
    const res = await put(de2.id, { districts: [d2] });
    expect(res.body.user.districts.map((d: { id: number }) => d.id)).toEqual([d2]);
    expect(res.body.user.geofence_on).toBe(true);
  });

  it('AC4 / TC-464: geofencing on an admin or viewer is 422 msg.geofence_role_invalid and no district rows exist', async () => {
    const d1 = await createDistrict('d1', 'العليا', 'Al Olaya');
    for (const role of ['admin', 'viewer'] as const) {
      const u = await createUser({ role });
      const res = await put(u.id, { geofence_on: true, districts: [d1] });
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('msg.geofence_role_invalid');
      expect((await owner.query('SELECT count(*) AS n FROM user_district WHERE user_id = $1', [u.id])).rows[0].n).toBe('0');
    }
    const de = await createUser({ role: 'data_entry' });
    expect((await put(de.id, { geofence_on: true, districts: [d1] })).status).toBe(200);
  });

  it('turning geofencing on in the same request that makes the user an admin is 422', async () => {
    const d1 = await createDistrict('d1', 'العليا', 'Al Olaya');
    const de = await createUser();
    const res = await put(de.id, { role: 'admin', geofence_on: true, districts: [d1] });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('msg.geofence_role_invalid');
    expect((await owner.query('SELECT role FROM app_user WHERE id = $1', [de.id])).rows[0].role).toBe('data_entry');
  });

  it('a request that changes the role to viewer and sends geofence_on=false is fine', async () => {
    const de = await createUser();
    const res = await put(de.id, { role: 'viewer', geofence_on: false });
    expect(res.status).toBe(200);
  });
});
