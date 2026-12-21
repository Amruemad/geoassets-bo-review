import { execFile } from 'node:child_process';
import { Writable } from 'node:stream';
import path from 'node:path';
import { promisify } from 'node:util';
import pino from 'pino';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { resetAdminPassword } from '../src/modules/users/recovery';
import { call, cleanupTestData, createUser, loginAs, makeApp, owner, sessionCookie } from './helpers';

const execFileAsync = promisify(execFile);

beforeEach(async () => {
  await cleanupTestData();
});
afterAll(async () => {
  await cleanupTestData();
  await owner.end();
});

function memoryLogger() {
  let raw = '';
  const stream = new Writable({
    write(chunk, _enc, done) {
      raw += chunk.toString();
      done();
    },
  });
  return { logger: pino({ level: 'info' }, stream), raw: () => raw };
}

describe('administrator recovery command (V2-T9, spec section 7)', () => {
  it('recovers a locked admin, revokes old sessions, forces password change, and emits one secret-free log line', async () => {
    const t = await makeApp({ lockoutAttempts: 2, lockoutMinutes: 15 });
    const admin = await createUser({ role: 'admin', password: 'OldAdminPassword26' });
    const oldCookie = await loginAs(t.app, admin);

    // Lock the admin with 2 failed logins
    await call(t.app, 'POST', '/api/auth/login', { body: { username: admin.username, password: 'Wrong1Password26' } });
    await call(t.app, 'POST', '/api/auth/login', { body: { username: admin.username, password: 'Wrong2Password26' } });
    expect((await call(t.app, 'POST', '/api/auth/login', { body: { username: admin.username, password: admin.password } })).status).toBe(429);

    const log = memoryLogger();
    const res = await resetAdminPassword(t.appPool, { username: admin.username, password: 'RecoveredPassword26', osUser: 'ops-user' }, log.logger);
    expect(res.username).toBe(admin.username);
    expect(res.sessionsDeleted).toBe(1);

    // Log line contains event, username, osUser, outcome, and ZERO secrets
    const line = JSON.parse(log.raw().trim()) as Record<string, unknown>;
    expect(line).toMatchObject({ event: 'admin_recovery', username: admin.username, osUser: 'ops-user', outcome: 'success' });
    expect(log.raw()).not.toContain('RecoveredPassword26');
    expect(log.raw()).not.toContain('$argon2');
    expect(log.raw()).not.toContain(oldCookie.slice('ga_sid='.length));

    // Old session is rejected with 401
    expect((await call(t.app, 'GET', '/api/auth/me', { cookie: oldCookie })).status).toBe(401);

    // Locked admin can log in with the new password and has must_change_password = true
    const login = await call(t.app, 'POST', '/api/auth/login', { body: { username: admin.username, password: 'RecoveredPassword26' } });
    expect(login.status).toBe(200);
    expect(login.body.user.must_change_password).toBe(true);
    const cookie = sessionCookie(login);

    // Non-auth routes are blocked until password is changed
    const blocked = await call(t.app, 'GET', '/api/assets', { cookie });
    expect(blocked.status).toBe(403);
    expect(blocked.body.code).toBe('msg.password_change_required');

    // Auth routes remain reachable
    expect((await call(t.app, 'GET', '/api/auth/me', { cookie })).status).toBe(200);

    // Wrong current password refused
    const badChange = await call(t.app, 'POST', '/api/auth/change-password', {
      cookie,
      body: { current_password: 'WrongCurrentPassword', new_password: 'FinalPassword26' },
    });
    expect(badChange.status).toBe(422);
    expect(badChange.body.code).toBe('msg.wrong_current_password');

    // Valid change clears must_change_password and unlocks routes
    const changed = await call(t.app, 'POST', '/api/auth/change-password', {
      cookie,
      body: { current_password: 'RecoveredPassword26', new_password: 'FinalPassword26' },
    });
    expect(changed.status).toBe(200);
    expect(changed.body.user.must_change_password).toBe(false);
    expect((await call(t.app, 'GET', '/api/assets', { cookie })).status).toBe(200);

    await t.close();
  });

  it('rejects unknown username, non-admin viewer, and weak password with failure log lines', async () => {
    const t = await makeApp();
    const viewer = await createUser({ role: 'viewer' });

    for (const [label, username, password, expectedCode] of [
      ['unknown', 't_nobody_here', 'ValidPass2026', 'msg.user_not_found'],
      ['viewer', viewer.username, 'ValidPass2026', 'msg.forbidden'],
      ['weak', viewer.username, 'short', 'msg.password_rule'],
    ] as const) {
      const log = memoryLogger();
      await expect(resetAdminPassword(t.appPool, { username, password }, log.logger), label).rejects.toMatchObject({ code: expectedCode });
      const line = JSON.parse(log.raw().trim()) as Record<string, unknown>;
      expect(line.event).toBe('admin_recovery');
      expect(line.outcome).toBe('failure');
      expect(log.raw()).not.toContain(password);
    }

    await t.close();
  });

  it('CLI --generate works on an admin and exits 1 on a viewer without leaking the password in logs', async () => {
    const admin = await createUser({ role: 'admin' });
    const viewer = await createUser({ role: 'viewer' });
    const cli = path.resolve(__dirname, '../src/cli/reset-admin.ts');
    const tsx = path.resolve(__dirname, '../../node_modules/tsx/dist/cli.mjs');
    const env = { ...process.env, APP_DATABASE_URL: process.env.TEST_APP_DATABASE_URL ?? process.env.APP_DATABASE_URL };

    const ok = await execFileAsync(process.execPath, [tsx, cli, admin.username, '--generate'], { env });
    expect(ok.stdout).toContain('Temporary password (shown once, not logged):');
    const match = /Temporary password \(shown once, not logged\): (\S+)/.exec(ok.stdout);
    const tempPwd = match?.[1] ?? '';
    expect(tempPwd.length).toBe(20);
    // Verify the JSON log line in stdout does NOT contain the temporary password
    const logLines = ok.stdout.split('\n').filter((l) => l.trim().startsWith('{'));
    expect(logLines.length).toBe(1);
    expect(logLines[0]).toContain('"event":"admin_recovery"');
    expect(logLines[0]).not.toContain(tempPwd);

    await expect(execFileAsync(process.execPath, [tsx, cli, viewer.username, '--generate'], { env })).rejects.toMatchObject({ code: 1 });
  });
});
