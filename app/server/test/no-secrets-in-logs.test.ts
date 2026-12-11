import { Writable } from 'node:stream';
import { afterAll, describe, expect, it } from 'vitest';
import { call, cleanupTestData, createUser, makeApp, owner, sessionCookie } from './helpers';

afterAll(async () => {
  await cleanupTestData();
  await owner.end();
});

describe('NFR-007: no password, hash or session id in the logs', () => {
  it('logs requests and errors without any secret', async () => {
    let log = '';
    const stream = new Writable({
      write(chunk, _enc, done) {
        log += chunk.toString();
        done();
      },
    });
    const t = await makeApp({}, { level: 'trace', stream });
    const admin = await createUser({ role: 'admin', password: 'LogSecret2026' });
    const login = await call(t.app, 'POST', '/api/auth/login', { body: { username: admin.username, password: 'LogSecret2026' } });
    const cookie = sessionCookie(login);
    await call(t.app, 'POST', '/api/auth/login', { body: { username: admin.username, password: 'WrongSecret2026' } });
    await call(t.app, 'POST', '/api/users', { cookie, body: { username: 't_log', full_name: 'L', role: 'viewer', password: 'NewSecret2026' } });
    await call(t.app, 'POST', `/api/users/${admin.id}/password`, { cookie, body: { password: 'ResetSecret2026' } });
    await t.appPool.end();
    await call(t.app, 'GET', '/api/auth/me', { cookie: 'ga_sid=abc' }); // forces a 500
    await t.app.close();

    expect(log.length).toBeGreaterThan(0);
    for (const secret of ['LogSecret2026', 'WrongSecret2026', 'NewSecret2026', 'ResetSecret2026', '$argon2', cookie.slice('ga_sid='.length)]) {
      expect(log, secret).not.toContain(secret);
    }
  });
});
