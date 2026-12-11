import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { call, cleanupTestData, createUser, makeApp, owner, PASSWORD, type TestApp } from './helpers';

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

const login = (username: string, password: string, lang?: string) =>
  call(t.app, 'POST', '/api/auth/login', { body: { username, password }, ...(lang ? { lang } : {}) });
async function fail(username: string, times: number): Promise<void> {
  for (let i = 0; i < times; i++) expect((await login(username, 'Wrong-Pass-1')).status).toBe(401);
}

describe('US-008 lock a username after repeated failed logins (D-047)', () => {
  it('AC1: 4 wrong passwords then the correct one logs in, and the counter resets', async () => {
    const de = await createUser();
    await fail(de.username, 4);
    expect((await login(de.username, PASSWORD)).status).toBe(200);
    await fail(de.username, 4); // would be 8 in a row without the reset
    expect((await login(de.username, PASSWORD)).status).toBe(200);
  });

  it('AC2: 5 wrong passwords then the correct one is refused with msg.account_locked, in the UI language', async () => {
    const de = await createUser();
    await fail(de.username, 5);
    const ar = await login(de.username, PASSWORD);
    expect(ar.status).toBe(429);
    expect(ar.body.code).toBe('msg.account_locked');
    expect(ar.body.message).toContain('محاولات فاشلة');
    expect(ar.setCookie).toEqual([]);
    const en = await login(de.username, PASSWORD, 'en');
    expect(en.body.message).toBe('Too many failed attempts. Try again in 15 minutes.');
  });

  it('AC3: still locked 14 minutes after locking, works after 15 minutes 01 s', async () => {
    const de = await createUser();
    await fail(de.username, 5);
    await owner.query("UPDATE login_throttle SET locked_until = now() + interval '59 seconds' WHERE username = $1", [de.username]);
    expect((await login(de.username, PASSWORD)).body.code).toBe('msg.account_locked'); // 14 min after locking
    await owner.query("UPDATE login_throttle SET locked_until = now() - interval '1 second' WHERE username = $1", [de.username]);
    expect((await login(de.username, PASSWORD)).status).toBe(200); // 15 min 01 s
  });

  it('the lock is 15 minutes from the 5th failure', async () => {
    const de = await createUser();
    await fail(de.username, 5);
    const { rows } = await owner.query<{ mins: number }>(
      'SELECT (extract(epoch FROM locked_until - now()) / 60)::float8 AS mins FROM login_throttle WHERE username = $1', [de.username]);
    expect(rows[0]!.mins).toBeGreaterThan(14.8);
    expect(rows[0]!.mins).toBeLessThanOrEqual(15);
  });

  it('after the lock ends the counter starts again: 4 more wrong passwords do not lock', async () => {
    const de = await createUser();
    await fail(de.username, 5);
    await owner.query("UPDATE login_throttle SET locked_until = now() - interval '1 second' WHERE username = $1", [de.username]);
    await fail(de.username, 4);
    expect((await login(de.username, PASSWORD)).status).toBe(200);
  });

  it('the threshold and the lock time come from the configuration (Q-057)', async () => {
    const short = await makeApp({ lockoutAttempts: 2, lockoutMinutes: 1.5 });
    const de = await createUser();
    const go = (p: string) => call(short.app, 'POST', '/api/auth/login', { body: { username: de.username, password: p } });
    await go('Wrong-Pass-1');
    await go('Wrong-Pass-1');
    expect((await go(PASSWORD)).body.code).toBe('msg.account_locked');
    const { rows } = await owner.query<{ secs: number }>(
      'SELECT extract(epoch FROM locked_until - now())::float8 AS secs FROM login_throttle WHERE username = $1', [de.username]);
    expect(rows[0]!.secs).toBeGreaterThan(85);
    expect(rows[0]!.secs).toBeLessThanOrEqual(90);
    await short.close();
  });

  it('AC4: an admin password reset clears the lock', async () => {
    const admin = await createUser({ role: 'admin' });
    const de = await createUser();
    await fail(de.username, 5);
    const ac = await call(t.app, 'POST', '/api/auth/login', { body: { username: admin.username, password: PASSWORD } });
    const cookie = ac.setCookie[0]!.split(';')[0]!;
    const reset = await call(t.app, 'POST', `/api/users/${de.id}/password`, { cookie, body: { password: 'NewPass99' } });
    expect(reset.status).toBe(200);
    expect((await login(de.username, 'NewPass99')).status).toBe(200);
  });

  it('AC5: a username that does not exist is locked too, with the same status and body as a real locked user', async () => {
    const de = await createUser();
    await fail(de.username, 5);
    const real = await login(de.username, PASSWORD);
    await fail('nobody_locked', 5);
    const ghost = await login('nobody_locked', PASSWORD);
    expect(ghost.status).toBe(real.status);
    expect(ghost.raw).toBe(real.raw);
    expect(ghost.body.code).toBe('msg.account_locked');
  });

  it('usernames are counted case-insensitively', async () => {
    const de = await createUser();
    for (let i = 0; i < 5; i++) await login(i % 2 ? de.username.toUpperCase() : de.username, 'Wrong-Pass-1');
    expect((await login(de.username, PASSWORD)).body.code).toBe('msg.account_locked');
  });

  it('the 5th wrong attempt itself still says msg.login_failed (the lock starts after it)', async () => {
    const de = await createUser();
    await fail(de.username, 4);
    const fifth = await login(de.username, 'Wrong-Pass-1');
    expect(fifth.body.code).toBe('msg.login_failed');
  });
});
