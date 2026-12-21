import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { parseAdminInput } from '../src/modules/users/bootstrap';
import { cleanupTestData, owner } from './helpers';
import { loadTestEnv } from './test-env';

const TSX_CLI = path.resolve(__dirname, '../../node_modules/tsx/dist/cli.mjs');
const CREATE_ADMIN_CLI = path.resolve(__dirname, '../src/cli/create-admin.ts');

afterAll(async () => {
  await cleanupTestData();
  await owner.end();
});
beforeEach(cleanupTestData);

describe('parseAdminInput (first-admin bootstrap)', () => {
  it('reads username, password and full name from arguments', () => {
    expect(parseAdminInput(['--username', 't_boss', '--password', 'Start2026', '--full-name', 'The Boss'], {})).toEqual({
      username: 't_boss', password: 'Start2026', full_name: 'The Boss',
    });
  });

  it('reads them from the environment, and arguments win', () => {
    const env = { ADMIN_USERNAME: 't_env', ADMIN_PASSWORD: 'Env2026pw', ADMIN_FULL_NAME: 'From Env' };
    expect(parseAdminInput([], env)).toEqual({ username: 't_env', password: 'Env2026pw', full_name: 'From Env' });
    expect(parseAdminInput(['--username', 't_arg'], env).username).toBe('t_arg');
  });

  it('defaults the full name', () => {
    expect(parseAdminInput([], { ADMIN_USERNAME: 't_x', ADMIN_PASSWORD: 'Env2026pw' }).full_name).toBe('System Administrator');
  });

  it('has no built-in username or password: missing values are an error', () => {
    expect(() => parseAdminInput([], {})).toThrow(/username/i);
    expect(() => parseAdminInput([], { ADMIN_USERNAME: 't_x' })).toThrow(/password/i);
  });
});

describe('npm run user:create-admin', () => {
  // Invoke tsx directly via process.execPath instead of `npx` + shell to avoid cmd/npx startup overhead and DEP0190.
  const run = (args: string[], extraEnv: Record<string, string> = {}) =>
    spawnSync(process.execPath, [TSX_CLI, CREATE_ADMIN_CLI, ...args], {
      cwd: path.resolve(__dirname, '..'),
      env: { ...process.env, ...loadTestEnv(), ...extraEnv },
      encoding: 'utf8',
    });

  // Per-test timeout: spawns a Node+tsx child process with Argon2id hashing under full-suite CPU load.
  it('creates an active administrator who can be found in the database, and never prints the password', () => {
    const res = run(['--username', 't_first.admin', '--full-name', 'First Admin'], { ADMIN_PASSWORD: 'Boot2026pw' });
    expect(res.status, res.stderr).toBe(0);
    expect(res.stdout).toContain('t_first.admin');
    expect(res.stdout + res.stderr).not.toContain('Boot2026pw');
    return owner.query("SELECT role, active, password_hash FROM app_user WHERE username = 't_first.admin'").then(({ rows }) => {
      expect(rows[0]).toMatchObject({ role: 'admin', active: true });
      expect(rows[0].password_hash).toMatch(/^\$argon2id\$/);
    });
  }, 15_000);

  // Per-test timeout: invokes the CLI three times with Argon2id hashing.
  it('refuses a weak password and a taken username with a non-zero exit', () => {
    const weak = run(['--username', 't_weak'], { ADMIN_PASSWORD: 'short' });
    expect(weak.status).toBe(1);
    expect(weak.stderr).toMatch(/password/i);
    expect(run(['--username', 't_dup'], { ADMIN_PASSWORD: 'Boot2026pw' }).status).toBe(0);
    const dup = run(['--username', 'T_DUP'], { ADMIN_PASSWORD: 'Boot2026pw' });
    expect(dup.status).toBe(1);
    expect(dup.stderr).toMatch(/already used|taken/i);
  }, 15_000);
});
