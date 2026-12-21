import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { endWorld, inject, resetWorld, startWorld, type World } from './assets-helpers';

// V2-T3: the boundary-layer endpoints (districts, municipalities, refresh from a map service) are gone and answer 404 for everyone.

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
  ['GET', '/api/boundaries?layer=district'],
  ['GET', '/api/boundaries/status'],
  ['POST', '/api/boundaries/refresh'],
];

describe('the boundary endpoints are gone (V2-T3)', () => {
  for (const [method, url] of ROUTES) {
    for (const who of ['admin', 'viewer', 'anon'] as const) {
      it(`${method} ${url} returns 404 for ${who}`, async () => {
        const cookie = who === 'anon' ? undefined : who === 'admin' ? w.c.admin : w.c.viewer;
        const res = await inject(ctx.t.app, method, url, cookie, undefined);
        expect(res.status, res.raw).toBe(404);
      });
    }
  }
});
