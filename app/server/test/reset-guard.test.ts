import { describe, expect, it } from 'vitest';
import { assertResetAllowed } from '../src/db-reset';

const TEST_URL = 'postgres://geo:secret@127.0.0.1:5433/geoassets_test';

describe('db:reset:test guard (D-070)', () => {
  it('refuses without NODE_ENV=test', () => {
    expect(() => assertResetAllowed({ DATABASE_URL: TEST_URL })).toThrow(/NODE_ENV=test/);
  });

  it('refuses when NODE_ENV is development', () => {
    expect(() => assertResetAllowed({ NODE_ENV: 'development', DATABASE_URL: TEST_URL })).toThrow(/NODE_ENV=test/);
  });

  it('refuses any database other than geoassets_test', () => {
    const dev = 'postgres://geo:secret@127.0.0.1:5433/geoassets';
    expect(() => assertResetAllowed({ NODE_ENV: 'test', DATABASE_URL: dev })).toThrow(/geoassets_test/);
  });

  it('allows geoassets_test when NODE_ENV=test and returns the maintenance URL', () => {
    const admin = assertResetAllowed({ NODE_ENV: 'test', DATABASE_URL: TEST_URL });
    expect(new URL(admin).pathname).toBe('/postgres');
    expect(new URL(admin).host).toBe('127.0.0.1:5433');
  });
});
