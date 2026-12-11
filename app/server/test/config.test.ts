import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config';

const URL_OK = 'postgres://geo:secret@127.0.0.1:5433/geoassets';
const BASE = { DATABASE_URL: URL_OK, APP_DB_PASSWORD: 'app-secret' };

describe('loadConfig', () => {
  it('fails without DATABASE_URL', () => {
    expect(() => loadConfig({ APP_DB_PASSWORD: 'x' })).toThrow(/DATABASE_URL/);
  });

  it('fails without APP_DB_PASSWORD (D-086)', () => {
    expect(() => loadConfig({ DATABASE_URL: URL_OK })).toThrow(/APP_DB_PASSWORD/);
  });

  it('defaults to port 3000, development and the production limits (Q-057)', () => {
    expect(loadConfig(BASE)).toMatchObject({
      databaseUrl: URL_OK,
      port: 3000,
      nodeEnv: 'development',
      limits: { sessionMaxMinutes: 480, sessionIdleMinutes: 60, lockoutMinutes: 15, lockoutAttempts: 5 },
    });
  });

  it('connects the app as geo_app with the app password, on the same host and database (D-086)', () => {
    const cfg = loadConfig({ ...BASE, APP_DB_PASSWORD: 'p@ss/word' });
    const url = new URL(cfg.appDatabaseUrl);
    expect(url.username).toBe('geo_app');
    expect(decodeURIComponent(url.password)).toBe('p@ss/word');
    expect(url.host).toBe('127.0.0.1:5433');
    expect(url.pathname).toBe('/geoassets');
    expect(cfg.databaseUrl).toBe(URL_OK);
  });

  it('reads the time limits from the environment', () => {
    const cfg = loadConfig({
      ...BASE,
      SESSION_MAX_HOURS: '0.1',
      SESSION_IDLE_MINUTES: '2',
      LOCKOUT_MINUTES: '1.5',
      LOCKOUT_ATTEMPTS: '3',
    });
    expect(cfg.limits).toEqual({ sessionMaxMinutes: 6, sessionIdleMinutes: 2, lockoutMinutes: 1.5, lockoutAttempts: 3 });
  });

  it.each([
    ['SESSION_MAX_HOURS', '0'],
    ['SESSION_IDLE_MINUTES', 'abc'],
    ['LOCKOUT_MINUTES', '-1'],
    ['LOCKOUT_ATTEMPTS', '2.5'],
  ])('rejects %s=%s', (name, value) => {
    expect(() => loadConfig({ ...BASE, [name]: value })).toThrow(new RegExp(name));
  });

  it('reads PORT and NODE_ENV', () => {
    const cfg = loadConfig({ ...BASE, PORT: '3100', NODE_ENV: 'test' });
    expect(cfg.port).toBe(3100);
    expect(cfg.nodeEnv).toBe('test');
  });

  it.each(['abc', '0', '70000', '3000.5'])('rejects PORT %s', (port) => {
    expect(() => loadConfig({ ...BASE, PORT: port })).toThrow(/PORT/);
  });

  it('rejects an unknown NODE_ENV', () => {
    expect(() => loadConfig({ ...BASE, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });
});
