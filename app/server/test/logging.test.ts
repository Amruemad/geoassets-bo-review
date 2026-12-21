import { Writable } from 'node:stream';
import { afterAll, describe, expect, it } from 'vitest';
import { call, cleanupTestData, createUser, makeApp, owner, sessionCookie } from './helpers';

afterAll(async () => {
  await cleanupTestData();
  await owner.end();
});

function capture() {
  let raw = '';
  const stream = new Writable({
    write(chunk, _enc, done) {
      raw += chunk.toString();
      done();
    },
  });
  const lines = () =>
    raw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => JSON.parse(l) as Record<string, unknown>);
  return { stream, raw: () => raw, lines };
}

describe('structured technical and security logging (V2-T4, spec section 7)', () => {
  it('emits JSON request logs with metadata and all security events without leaking secrets', async () => {
    const cap = capture();
    const t = await makeApp({ lockoutAttempts: 2, lockoutMinutes: 15 }, { level: 'info', stream: cap.stream });
    const admin = await createUser({ role: 'admin', password: 'AdminLogPassword26' });
    const target = await createUser({ role: 'viewer', password: 'ViewerLogPassword26' });

    // 1. unauthorized (401)
    const r401 = await call(t.app, 'GET', '/api/assets');
    expect(r401.status).toBe(401);

    // 2. login_failure -> lockout (limit is 2)
    const fail1 = await call(t.app, 'POST', '/api/auth/login', {
      body: { username: target.username, password: 'WrongPasswordOne26' },
    });
    expect(fail1.status).toBe(401);
    const fail2 = await call(t.app, 'POST', '/api/auth/login', {
      body: { username: target.username, password: 'WrongPasswordTwo26' },
    });
    expect(fail2.status).toBe(401);
    const locked = await call(t.app, 'POST', '/api/auth/login', {
      body: { username: target.username, password: target.password },
    });
    expect(locked.status).toBe(429);

    // 3. login_success (admin)
    const login = await call(t.app, 'POST', '/api/auth/login', {
      body: { username: admin.username, password: admin.password },
    });
    expect(login.status).toBe(200);
    const adminCookie = sessionCookie(login);

    // 4. forbidden (403) using a viewer session
    const viewer = await createUser({ role: 'viewer', password: 'ViewerLogPassword26' });
    const viewerLogin = await call(t.app, 'POST', '/api/auth/login', {
      body: { username: viewer.username, password: viewer.password },
    });
    const viewerCookie = sessionCookie(viewerLogin);
    const r403 = await call(t.app, 'GET', '/api/users', { cookie: viewerCookie });
    expect(r403.status).toBe(403);

    // 5. user_created
    const created = await call(t.app, 'POST', '/api/users', {
      cookie: adminCookie,
      body: { username: 't_sec_new', full_name: 'Sec User', role: 'viewer', password: 'CreatedPassword26' },
    });
    expect(created.status).toBe(201);
    const newId = created.body.user.id as number;

    // 6. role_changed
    const roleChanged = await call(t.app, 'PUT', `/api/users/${newId}`, {
      cookie: adminCookie,
      body: { role: 'admin' },
    });
    expect(roleChanged.status).toBe(200);

    // 7. user_deactivated
    const deactivated = await call(t.app, 'PUT', `/api/users/${newId}`, {
      cookie: adminCookie,
      body: { active: false },
    });
    expect(deactivated.status).toBe(200);

    // 8. password_reset
    const reset = await call(t.app, 'POST', `/api/users/${newId}/password`, {
      cookie: adminCookie,
      body: { password: 'ResetNewPassword26' },
    });
    expect(reset.status).toBe(200);

    await t.close();

    const entries = cap.lines();
    const events = entries.filter((e) => typeof e.event === 'string').map((e) => e.event);

    expect(events).toContain('unauthorized');
    expect(events).toContain('forbidden');
    expect(events).toContain('login_failure');
    expect(events).toContain('lockout');
    expect(events).toContain('login_success');
    expect(events).toContain('user_created');
    expect(events).toContain('role_changed');
    expect(events).toContain('user_deactivated');
    expect(events).toContain('password_reset');

    // Request completion log carries structured fields
    const reqLog = entries.find((e) => e.event === 'http_request' && e.path === '/api/users' && e.status === 403);
    expect(reqLog).toBeDefined();
    expect(reqLog?.method).toBe('GET');
    expect(typeof reqLog?.requestId).toBe('string');
    expect(typeof reqLog?.durationMs).toBe('number');
    expect(reqLog?.userId).toBe(viewer.id);
    expect(reqLog?.role).toBe('viewer');

    // No secrets anywhere in the entire log stream
    const raw = cap.raw();
    const secrets = [
      'AdminLogPassword26',
      'ViewerLogPassword26',
      'WrongPasswordOne26',
      'WrongPasswordTwo26',
      'CreatedPassword26',
      'ResetNewPassword26',
      '$argon2',
      adminCookie.slice('ga_sid='.length),
      viewerCookie.slice('ga_sid='.length),
      'set-cookie',
    ];
    for (const s of secrets) {
      expect(raw.toLowerCase(), s).not.toContain(s.toLowerCase());
    }
  });
});
