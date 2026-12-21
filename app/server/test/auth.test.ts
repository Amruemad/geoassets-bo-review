import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  call, cleanupTestData, createUser, loginAs, makeApp, owner, sessionCookie, sessionCount, PASSWORD,
  type TestApp,
} from './helpers';

let t: TestApp;
beforeAll(async () => {
  t = await makeApp();
});
afterAll(async () => {
  await cleanupTestData();
  await t.close();
  await owner.end();
});
beforeEach(cleanupTestData);

const login = (username: string, password: string, extra: object = {}) =>
  call(t.app, 'POST', '/api/auth/login', { body: { username, password }, ...extra });

describe('US-001 log in', () => {
  it('AC1: an active user logs in and receives their role, no secrets', async () => {
    const de = await createUser({ role: 'viewer' });
    const res = await login(de.username, PASSWORD);
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ id: de.id, username: de.username, role: 'viewer', language: 'ar' });
    expect(res.body.user).not.toHaveProperty('geofence_on');
    expect(res.body.user).not.toHaveProperty('districts');
    expect(res.body.user).not.toHaveProperty('password_hash');
    expect(res.raw).not.toMatch(/password_hash|hash|salt|argon2/i);
    expect(sessionCookie(res)).toMatch(/^ga_sid=.{30,}/);
  });

  it('AC1: the role comes back for admin and viewer too', async () => {
    const admin = await createUser({ role: 'admin' });
    const viewer = await createUser({ role: 'viewer' });
    expect((await login(admin.username, PASSWORD)).body.user.role).toBe('admin');
    expect((await login(viewer.username, PASSWORD)).body.user.role).toBe('viewer');
  });

  it('AC2: a wrong password (wrong case) gives msg.login_failed and no session cookie', async () => {
    const de = await createUser();
    const res = await login(de.username, 'field2026');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('msg.login_failed');
    expect(res.setCookie).toEqual([]);
    expect(await sessionCount(de.id)).toBe(0);
  });

  it('AC3: an unknown username gets the same status and body as a wrong password', async () => {
    const de = await createUser();
    const wrong = await login(de.username, 'Wrong2026x');
    const unknown = await login('nobody_t_1', 'Wrong2026x');
    expect(unknown.status).toBe(wrong.status);
    expect(unknown.raw).toBe(wrong.raw);
  });

  it('AC4: a deactivated user with the correct password gets msg.login_failed and no session', async () => {
    const de = await createUser({ active: false });
    const res = await login(de.username, PASSWORD);
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('msg.login_failed');
    expect(res.setCookie).toEqual([]);
    expect(await sessionCount(de.id)).toBe(0);
    const me = await call(t.app, 'GET', '/api/auth/me');
    expect(me.status).toBe(401);
  });

  it('D-082: any case is accepted in the username on login', async () => {
    const de = await createUser();
    const res = await login(` ${de.username.toUpperCase()} `, PASSWORD);
    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe(de.username);
  });

  it('refuses a missing or non-text username or password with 401 msg.login_failed (no crash)', async () => {
    for (const body of [{}, { username: 'x' }, { username: 5, password: 'a' }, { username: 'x'.repeat(500), password: 'a' }]) {
      const res = await call(t.app, 'POST', '/api/auth/login', { body });
      expect(res.status).toBe(401);
      expect(res.body.code).toBe('msg.login_failed');
    }
  });

  it('the failure message follows Accept-Language (default Arabic)', async () => {
    const ar = await login('nobody_t_2', 'x');
    const en = await login('nobody_t_2', 'x', { lang: 'en-GB,en;q=0.9' });
    expect(ar.body.message).toBe('اسم المستخدم أو كلمة المرور غير صحيحة.');
    expect(en.body.message).toBe('Incorrect username or password.');
  });

  it('NFR-007: the cookie is HttpOnly, SameSite=Lax, and Secure only over HTTPS', async () => {
    const de = await createUser();
    const http = await login(de.username, PASSWORD);
    const cookie = http.setCookie.find((c) => c.startsWith('ga_sid='))!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/);
    expect(cookie).not.toMatch(/Secure/i);
    expect(cookie).toMatch(/Path=\//);
    const https = await login(de.username, PASSWORD, { headers: { 'x-forwarded-proto': 'https' } });
    expect(https.setCookie.find((c) => c.startsWith('ga_sid='))!).toMatch(/Secure/i);
  });

  it('keeps the session in PostgreSQL, stored as a hash, never the cookie value', async () => {
    const de = await createUser();
    const cookie = sessionCookie(await login(de.username, PASSWORD));
    const sid = cookie.slice('ga_sid='.length);
    const { rows } = await owner.query<{ sid: string }>('SELECT sid FROM session WHERE user_id = $1', [de.id]);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.sid).not.toBe(sid);
    expect(rows[0]!.sid).not.toContain(sid);
  });

  it('a new login gives a new session id', async () => {
    const de = await createUser();
    const a = sessionCookie(await login(de.username, PASSWORD));
    const b = sessionCookie(await login(de.username, PASSWORD));
    expect(a).not.toBe(b);
  });
});

describe('US-001 AC6 / AC6b and D-056: session time limits', () => {
  it('AC6: a request just inside the absolute limit succeeds and one just past it is 401', async () => {
    const de = await createUser();
    const cookie = await loginAs(t.app, de);
    // 7 h 59 min after login, last seen a moment ago
    await owner.query("UPDATE session SET created_at = now() - interval '479 minutes' WHERE user_id = $1", [de.id]);
    expect((await call(t.app, 'GET', '/api/auth/me', { cookie })).status).toBe(200);
    // 8 h 01 min after login, even though the user was active a second ago
    await owner.query("UPDATE session SET created_at = now() - interval '481 minutes', last_seen_at = now() WHERE user_id = $1", [de.id]);
    const late = await call(t.app, 'GET', '/api/auth/me', { cookie });
    expect(late.status).toBe(401);
    expect(late.body.code).toBe('msg.unauthorized');
    expect(await sessionCount(de.id)).toBe(0);
  });

  it('AC6b: idle 59 minutes succeeds, idle 61 minutes is 401', async () => {
    const de = await createUser();
    const cookie = await loginAs(t.app, de);
    await owner.query("UPDATE session SET last_seen_at = now() - interval '59 minutes' WHERE user_id = $1", [de.id]);
    expect((await call(t.app, 'GET', '/api/auth/me', { cookie })).status).toBe(200);
    await owner.query("UPDATE session SET last_seen_at = now() - interval '61 minutes' WHERE user_id = $1", [de.id]);
    expect((await call(t.app, 'GET', '/api/auth/me', { cookie })).status).toBe(401);
  });

  it('each request moves the idle clock forward', async () => {
    const de = await createUser();
    const cookie = await loginAs(t.app, de);
    await owner.query("UPDATE session SET last_seen_at = now() - interval '50 minutes' WHERE user_id = $1", [de.id]);
    await call(t.app, 'GET', '/api/auth/me', { cookie });
    const { rows } = await owner.query<{ idle: number }>(
      'SELECT extract(epoch FROM now() - last_seen_at)::float8 AS idle FROM session WHERE user_id = $1', [de.id]);
    expect(rows[0]!.idle).toBeLessThan(5);
  });

  it('the limits come from the configuration (Q-057): a 2-minute idle limit', async () => {
    const short = await makeApp({ sessionIdleMinutes: 2 });
    const de = await createUser();
    const cookie = sessionCookie(
      await call(short.app, 'POST', '/api/auth/login', { body: { username: de.username, password: PASSWORD } }),
    );
    await owner.query("UPDATE session SET last_seen_at = now() - interval '3 minutes' WHERE user_id = $1", [de.id]);
    expect((await call(short.app, 'GET', '/api/auth/me', { cookie })).status).toBe(401);
    await short.close();
  });

  it('a cookie that was never issued is 401', async () => {
    expect((await call(t.app, 'GET', '/api/auth/me', { cookie: 'ga_sid=not-a-real-session' })).status).toBe(401);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the logged-in user and no password or hash field (TC-404)', async () => {
    const de = await createUser({ role: 'viewer', language: 'en' });
    const cookie = await loginAs(t.app, de);
    const res = await call(t.app, 'GET', '/api/auth/me', { cookie });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ username: de.username, role: 'viewer', language: 'en' });
    expect(res.body.user).not.toHaveProperty('password_hash');
    expect(res.raw).not.toMatch(/password_hash|hash|salt|\$argon2/i);
  });

  it('V2-T1: me carries no geofence_on or districts for any role, even when old columns hold values', async () => {
    for (const role of ['admin', 'viewer'] as const) {
      const u = await createUser({ role });
      await owner.query('UPDATE app_user SET geofence_on = false WHERE id = $1', [u.id]);
      const res = await call(t.app, 'GET', '/api/auth/me', { cookie: await loginAs(t.app, u) });
      expect(res.body.user).toEqual({ id: u.id, username: u.username, full_name: expect.any(String), role, language: 'ar', must_change_password: false });
    }
  });

  it('is 401 without a session', async () => {
    const res = await call(t.app, 'GET', '/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('msg.unauthorized');
  });
});

describe('US-002 log out', () => {
  it('AC1/AC2: logout ends the session on the server, the old cookie no longer works', async () => {
    const viewer = await createUser({ role: 'viewer' });
    const cookie = await loginAs(t.app, viewer);
    const out = await call(t.app, 'POST', '/api/auth/logout', { cookie });
    expect(out.status).toBe(200);
    expect(out.setCookie.find((c) => c.startsWith('ga_sid='))).toMatch(/Max-Age=0|Expires=Thu, 01 Jan 1970/);
    expect(await sessionCount(viewer.id)).toBe(0);
    // replaying the old cookie
    expect((await call(t.app, 'GET', '/api/auth/me', { cookie })).status).toBe(401);
  });

  it('logout without a session is 401', async () => {
    expect((await call(t.app, 'POST', '/api/auth/logout')).status).toBe(401);
  });
});

describe('PUT /api/auth/me/language (FR-052)', () => {
  it('saves the language for the user and later refusals use it (US-003 AC8)', async () => {
    const viewer = await createUser({ role: 'viewer', language: 'ar' });
    const cookie = await loginAs(t.app, viewer);
    const res = await call(t.app, 'PUT', '/api/auth/me/language', { cookie, body: { language: 'en', role: 'admin' } });
    expect(res.status).toBe(200);
    const { rows } = await owner.query('SELECT language, role FROM app_user WHERE id = $1', [viewer.id]);
    expect(rows[0]).toEqual({ language: 'en', role: 'viewer' }); // extra fields ignored
    const refused = await call(t.app, 'GET', '/api/users', { cookie });
    expect(refused.status).toBe(403);
    expect(refused.body.message).toBe("You don't have permission to do this.");
    await call(t.app, 'PUT', '/api/auth/me/language', { cookie, body: { language: 'ar' } });
    const refusedAr = await call(t.app, 'GET', '/api/users', { cookie });
    expect(refusedAr.body.message).toBe('ليست لديك صلاحية لتنفيذ هذا الإجراء.');
  });

  it('rejects an unsupported language with 422', async () => {
    const viewer = await createUser({ role: 'viewer' });
    const cookie = await loginAs(t.app, viewer);
    const res = await call(t.app, 'PUT', '/api/auth/me/language', { cookie, body: { language: 'fr' } });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('msg.required');
  });
});
