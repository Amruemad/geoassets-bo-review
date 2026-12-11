import pg from 'pg';
import { afterAll, describe, expect, it } from 'vitest';
import { buildApp } from '../src/app';
import { testPool } from './db';

const pool = testPool();
afterAll(() => pool.end());

describe('GET /api/health', () => {
  it('returns ok and db true when the database answers', async () => {
    const app = buildApp({ pool });
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true, db: true });
    await app.close();
  });

  it('returns 503 and db false when the database cannot be reached', async () => {
    const down = new pg.Pool({ connectionString: 'postgres://nobody:none@127.0.0.1:1/none', connectionTimeoutMillis: 1000 });
    const app = buildApp({ pool: down });
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ ok: false, db: false });
    await app.close();
    await down.end();
  });
});
