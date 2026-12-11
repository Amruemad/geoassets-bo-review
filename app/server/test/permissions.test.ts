import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  call, cleanupTestData, createUser, loginAs, makeApp, owner, PASSWORD, type FixtureUser, type TestApp,
} from './helpers';

let t: TestApp;
let admin: FixtureUser, de: FixtureUser, viewer: FixtureUser, target: FixtureUser;
let cookies: { admin: string; data_entry: string; viewer: string; anon: undefined };

beforeAll(async () => {
  t = await makeApp();
});
afterAll(async () => {
  await cleanupTestData();
  await t.close();
  await owner.end();
});
beforeEach(async () => {
  await cleanupTestData();
  [admin, de, viewer, target] = [
    await createUser({ role: 'admin' }),
    await createUser({ role: 'data_entry' }),
    await createUser({ role: 'viewer' }),
    await createUser({ role: 'data_entry' }),
  ];
  cookies = {
    admin: await loginAs(t.app, admin),
    data_entry: await loginAs(t.app, de),
    viewer: await loginAs(t.app, viewer),
    anon: undefined,
  };
});

type Who = keyof typeof cookies;
type Row = {
  tc: string;
  method: string;
  url: () => string;
  body: () => unknown;
  allowed: Who[];
};

// The permission matrix rows for the auth and users routes (test-plan.md, TC-367…TC-376).
const everyone: Who[] = ['admin', 'data_entry', 'viewer'];
const rows: Row[] = [
  { tc: 'TC-368 POST /auth/logout', method: 'POST', url: () => '/api/auth/logout', body: () => undefined, allowed: everyone },
  { tc: 'TC-369 GET /auth/me', method: 'GET', url: () => '/api/auth/me', body: () => undefined, allowed: everyone },
  { tc: 'TC-370 PUT /auth/me/language', method: 'PUT', url: () => '/api/auth/me/language', body: () => ({ language: 'en' }), allowed: everyone },
  { tc: 'TC-371 GET /users', method: 'GET', url: () => '/api/users', body: () => undefined, allowed: ['admin'] },
  { tc: 'TC-372 POST /users', method: 'POST', url: () => '/api/users', body: () => ({ username: 't_new.one', full_name: 'New', role: 'viewer', password: 'Start2026' }), allowed: ['admin'] },
  { tc: 'TC-373 PUT /users/:id role', method: 'PUT', url: () => `/api/users/${target.id}`, body: () => ({ role: 'admin' }), allowed: ['admin'] },
  { tc: 'TC-374 PUT /users/:id active=false', method: 'PUT', url: () => `/api/users/${target.id}`, body: () => ({ active: false }), allowed: ['admin'] },
  { tc: 'TC-374 PUT /users/:id active=true', method: 'PUT', url: () => `/api/users/${target.id}`, body: () => ({ active: true }), allowed: ['admin'] },
  { tc: 'TC-375 PUT /users/:id geofence', method: 'PUT', url: () => `/api/users/${target.id}`, body: () => ({ geofence_on: false, districts: [] }), allowed: ['admin'] },
  { tc: 'TC-376 POST /users/:id/password', method: 'POST', url: () => `/api/users/${target.id}/password`, body: () => ({ password: 'Reset2026' }), allowed: ['admin'] },
];

async function snapshot() {
  const users = await owner.query("SELECT id, role, active, geofence_on, password_hash, language FROM app_user WHERE username LIKE 't\\_%' ORDER BY id");
  const history = await owner.query('SELECT count(*) AS n FROM asset_history');
  return JSON.stringify([users.rows, history.rows]);
}

describe('permission matrix: auth and users routes (US-003, NFR-007)', () => {
  for (const row of rows) {
    describe(row.tc, () => {
      for (const who of ['admin', 'data_entry', 'viewer', 'anon'] as Who[]) {
        const ok = row.allowed.includes(who);
        const expected = ok ? 'allowed (2xx)' : who === 'anon' ? '401' : '403';
        it(`${who}: ${expected}`, async () => {
          const before = await snapshot();
          const res = await call(t.app, row.method, row.url(), { cookie: cookies[who], body: row.body() });
          if (ok) {
            expect(res.status, res.raw).toBeGreaterThanOrEqual(200);
            expect(res.status, res.raw).toBeLessThan(300);
          } else if (who === 'anon') {
            expect(res.status).toBe(401);
            expect(res.body.code).toBe('msg.unauthorized');
            expect(await snapshot()).toBe(before);
          } else {
            expect(res.status).toBe(403);
            expect(res.body.code).toBe('msg.forbidden');
            expect(res.body.message).toBe('ليست لديك صلاحية لتنفيذ هذا الإجراء.');
            expect(await snapshot()).toBe(before); // nothing changed, no history
          }
        });
      }
    });
  }

  it('TC-367 POST /auth/login is public (no session needed)', async () => {
    const res = await call(t.app, 'POST', '/api/auth/login', { body: { username: de.username, password: PASSWORD } });
    expect(res.status).toBe(200);
  });

  it('US-003 AC3: de1 and viewer1 get 403 on the users endpoints; the other 403 areas are covered when their routes exist', async () => {
    for (const who of ['data_entry', 'viewer'] as Who[]) {
      expect((await call(t.app, 'GET', '/api/users', { cookie: cookies[who] })).status).toBe(403);
    }
  });

  it('US-003 AC7: after the admin changes de1 to Viewer, the next call by de1 is 403 (role read on every request)', async () => {
    await call(t.app, 'PUT', `/api/users/${de.id}`, { cookie: cookies.admin, body: { role: 'viewer' } });
    const res = await call(t.app, 'POST', '/api/users', { cookie: cookies.data_entry, body: { username: 't_x', full_name: 'X', role: 'viewer', password: 'Start2026' } });
    expect(res.status).toBe(403);
  });

  it('role is checked before the request body: a viewer sending a bad body still gets 403', async () => {
    const res = await call(t.app, 'POST', '/api/users', { cookie: cookies.viewer, body: { nonsense: true } });
    expect(res.status).toBe(403);
  });

  it('US-006 AC4: password reset by a non-admin does not change the password', async () => {
    await call(t.app, 'POST', `/api/users/${viewer.id}/password`, { cookie: cookies.data_entry, body: { password: 'Hacked2026' } });
    expect((await call(t.app, 'POST', '/api/auth/login', { body: { username: viewer.username, password: PASSWORD } })).status).toBe(200);
  });
});

describe('D-083 / TC-467: Origin check on every state-changing request', () => {
  const makeUserBody = { username: 't_origin', full_name: 'O', role: 'viewer', password: 'Start2026' };

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('%s with a foreign Origin is 403 msg.forbidden and changes nothing', async (method) => {
    const before = await snapshot();
    const url = method === 'POST' ? '/api/users' : `/api/users/${target.id}`;
    const res = await call(t.app, method, url, { cookie: cookies.admin, origin: 'https://evil.example', body: method === 'POST' ? makeUserBody : { role: 'viewer' } });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('msg.forbidden');
    expect(await snapshot()).toBe(before);
  });

  it('a request with no Origin header is 403', async () => {
    const res = await call(t.app, 'POST', '/api/users', { cookie: cookies.admin, origin: null, body: makeUserBody });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('msg.forbidden');
  });

  it.each(['null', 'not a url', 'http://app.test:8080', 'http://evil.app.test', 'http://app.test.evil.example'])(
    'Origin %j is refused', async (origin) => {
      const res = await call(t.app, 'POST', '/api/users', { cookie: cookies.admin, origin, body: makeUserBody });
      expect(res.status).toBe(403);
    });

  it('the app\'s own origin (http or https, same host) is accepted', async () => {
    expect((await call(t.app, 'POST', '/api/users', { cookie: cookies.admin, origin: 'http://app.test', body: makeUserBody })).status).toBe(201);
    expect((await call(t.app, 'POST', '/api/users', { cookie: cookies.admin, origin: 'https://app.test', body: { ...makeUserBody, username: 't_origin2' } })).status).toBe(201);
  });

  it('login and logout are also checked (login CSRF)', async () => {
    const login = await call(t.app, 'POST', '/api/auth/login', { origin: 'https://evil.example', body: { username: de.username, password: PASSWORD } });
    expect(login.status).toBe(403);
    expect(login.setCookie).toEqual([]);
    const logout = await call(t.app, 'POST', '/api/auth/logout', { cookie: cookies.viewer, origin: 'https://evil.example' });
    expect(logout.status).toBe(403);
    expect((await call(t.app, 'GET', '/api/auth/me', { cookie: cookies.viewer })).status).toBe(200);
  });

  it('GET is not checked: a foreign Origin or none still reads (200)', async () => {
    expect((await call(t.app, 'GET', '/api/auth/me', { cookie: cookies.viewer, origin: 'https://evil.example' })).status).toBe(200);
    expect((await call(t.app, 'GET', '/api/auth/me', { cookie: cookies.viewer, origin: null })).status).toBe(200);
  });

  it('the Origin check comes before authentication: foreign origin and no session is 403', async () => {
    const res = await call(t.app, 'POST', '/api/users', { origin: 'https://evil.example', body: makeUserBody });
    expect(res.status).toBe(403);
  });
});

describe('D-070: unsupported methods are 405, unknown routes 404, no reset route over HTTP', () => {
  it.each([
    ['PATCH', '/api/users/1'],
    ['DELETE', '/api/users/1'],
    ['GET', '/api/auth/login'],
    ['PUT', '/api/auth/login'],
    ['POST', '/api/auth/me'],
    ['PATCH', '/api/auth/me/language'],
    ['PUT', '/api/users'],
    ['GET', '/api/users/1/password'],
  ])('%s %s is 405 with an Allow header', async (method, url) => {
    const res = await call(t.app, method, url, { cookie: cookies.admin });
    expect(res.status).toBe(405);
    expect(res.body.code).toBe('msg.method_not_allowed');
    expect(String(res.headers.allow)).toMatch(/[A-Z]/);
  });

  it('405 is returned even without a session', async () => {
    expect((await call(t.app, 'PATCH', '/api/users/1')).status).toBe(405);
  });

  it.each(['/api/test/reset', '/api/reset', '/api/nothing-here'])('POST %s is 404', async (url) => {
    const res = await call(t.app, 'POST', url, { cookie: cookies.admin });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('msg.route_not_found');
  });
});

describe('errors carry message keys, never raw errors or secrets', () => {
  it('an unexpected server error is 500 msg.server_error without the raw message', async () => {
    const boom = await makeApp();
    await boom.appPool.end(); // every query now fails inside the app
    const res = await call(boom.app, 'GET', '/api/auth/me', { cookie: 'ga_sid=x' });
    expect(res.status).toBe(500);
    expect(res.body.code).toBe('msg.server_error');
    expect(res.raw).not.toMatch(/pool|ECONN|password|stack/i);
    await boom.app.close();
  });
});
