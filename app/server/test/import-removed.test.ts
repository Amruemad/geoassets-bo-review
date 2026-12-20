import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { endWorld, inject, multipart, resetWorld, startWorld, type World } from './assets-helpers';

// V2-T2: CSV import is out of scope. Every former import route answers 404 for everyone, and nothing is created.

let ctx: Awaited<ReturnType<typeof startWorld>>;
let w: World;

beforeAll(async () => {
  ctx = await startWorld();
});
afterAll(async () => {
  await endWorld(ctx.t, ctx.photos);
});
beforeEach(async () => {
  w = await resetWorld(ctx.t);
});

const ROUTES: [string, string][] = [
  ['GET', '/api/imports/template.xlsx'],
  ['POST', '/api/imports/template.xlsx'],
  ['POST', '/api/imports'],
  ['GET', '/api/imports/1'],
  ['GET', '/api/imports/1/report.csv'],
];

describe('the import endpoints are gone (V2-T2)', () => {
  for (const [method, url] of ROUTES) {
    for (const who of ['admin', 'viewer', 'anon'] as const) {
      it(`${method} ${url} returns 404 for ${who}`, async () => {
        const cookie = who === 'anon' ? undefined : who === 'admin' ? w.c.admin : w.c.viewer;
        const body = method === 'POST' ? multipart({}, [{ name: 'a.csv', data: Buffer.from('name\n'), type: 'text/csv', field: 'csv' }]) : undefined;
        const res = await inject(ctx.t.app, method, url, cookie, body?.payload, body?.contentType);
        expect(res.status, res.raw).toBe(404);
      });
    }
  }
});
