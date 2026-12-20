import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { fakeFetch } from './fixtures/boundary-service';
import { owner, type Reply } from './helpers';
import {
  inject, jpeg, multipart, PT, resetWorld, endWorld, seedAsset, sendAsset, startWorld, type World,
} from './assets-helpers';
import { csvText, runImport } from './imports-helpers';

// V2-T1: the permission matrix for every route that exists today, through the API (role-permissions skill).
// Expected: allowed role -> 2xx, a logged-in role that is not allowed -> 403, no session -> 401.
// The role is checked before the request body is read, so refused calls change nothing (checked by counts).
// Routes of features that later tasks remove are tested as they are now; their rows go with them.

let w: World;
let ctx: Awaited<ReturnType<typeof startWorld>>;

beforeAll(async () => {
  ctx = await startWorld();
});
afterAll(async () => {
  await clearBoundaries(); // the boundary refresh row loads the service fixture into the test database
  await owner.query("DELETE FROM import_job WHERE user_id IN (SELECT id FROM app_user WHERE username LIKE 't\\_%')");
  await owner.query("DELETE FROM category WHERE name_en LIKE 'T9 %'");
  await endWorld(ctx.t, ctx.photos);
});
beforeEach(async () => {
  await clearBoundaries();
  await owner.query("DELETE FROM import_job WHERE user_id IN (SELECT id FROM app_user WHERE username LIKE 't\\_%')");
  w = await resetWorld(ctx.t);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

async function clearBoundaries(): Promise<void> {
  await owner.query('DELETE FROM user_district');
  await owner.query('DELETE FROM boundary');
}

type Who = 'admin' | 'viewer' | 'anon';
type Send = (app: FastifyInstance, cookie: string | undefined) => Promise<Reply>;
interface Row {
  route: string;
  /** Roles that may call it; anonymous is allowed only on public routes. */
  allowed: ('admin' | 'viewer')[];
  public?: boolean;
  /** Called once per identity, so a row can create the thing it needs (an asset to delete). */
  make: () => Promise<Send>;
}

const json = (method: string, url: string, body?: object): Send => (app, cookie) =>
  inject(app, method, url, cookie, body, body ? 'application/json' : undefined);

const both: ('admin' | 'viewer')[] = ['admin', 'viewer'];
const adminOnly: ('admin' | 'viewer')[] = ['admin'];

const newAsset = async () => seedAsset(w.admin.id, { category_id: w.lights, point: PT.p, photos: 1 });

const rows: Row[] = [
  { route: 'GET /api/health', allowed: both, public: true, make: async () => json('GET', '/api/health') },
  { route: 'POST /api/auth/login', allowed: both, public: true, make: async () => (app, cookie) => {
      void cookie;
      return inject(app, 'POST', '/api/auth/login', undefined, { username: w.viewer.username, password: w.viewer.password }, 'application/json');
    } },
  { route: 'POST /api/auth/logout', allowed: both, make: async () => json('POST', '/api/auth/logout') },
  { route: 'GET /api/auth/me', allowed: both, make: async () => json('GET', '/api/auth/me') },
  { route: 'PUT /api/auth/me/language', allowed: both, make: async () => json('PUT', '/api/auth/me/language', { language: 'en' }) },

  { route: 'GET /api/users', allowed: adminOnly, make: async () => json('GET', '/api/users') },
  { route: 'POST /api/users', allowed: adminOnly, make: async () => json('POST', '/api/users', { username: 't_matrix.new', full_name: 'New', role: 'viewer', password: 'Start2026' }) },
  { route: 'PUT /api/users/:id', allowed: adminOnly, make: async () => json('PUT', `/api/users/${w.viewer.id}`, { active: true }) },
  { route: 'POST /api/users/:id/password', allowed: adminOnly, make: async () => json('POST', `/api/users/${w.viewer.id}/password`, { password: 'Reset2026' }) },

  { route: 'GET /api/assets', allowed: both, make: async () => json('GET', '/api/assets') },
  { route: 'GET /api/assets/map', allowed: both, make: async () => json('GET', '/api/assets/map') },
  { route: 'GET /api/assets/:id', allowed: both, make: async () => json('GET', `/api/assets/${(await newAsset()).id}`) },
  { route: 'GET /api/assets/deleted', allowed: adminOnly, make: async () => json('GET', '/api/assets/deleted') },
  { route: 'POST /api/assets', allowed: adminOnly, make: async () => async (app, cookie) =>
      sendAsset(app, 'POST', '/api/assets', cookie, { name: 'Matrix asset', category_id: w.lights, status: 'good', point: PT.inB }, [await jpeg()]) },
  { route: 'PUT /api/assets/:id', allowed: adminOnly, make: async () => {
      const a = await newAsset();
      return (app, cookie) => sendAsset(app, 'PUT', `/api/assets/${a.id}`, cookie, { name: 'Renamed', category_id: w.lights, status: 'good', version: 1 });
    } },
  { route: 'DELETE /api/assets/:id', allowed: adminOnly, make: async () => json('DELETE', `/api/assets/${(await newAsset()).id}`) },
  { route: 'POST /api/assets/:id/restore', allowed: adminOnly, make: async () => {
      const a = await seedAsset(w.admin.id, { category_id: w.lights, point: PT.p, deleted: true });
      return json('POST', `/api/assets/${a.id}/restore`);
    } },
  { route: 'GET /api/assets/:id/history', allowed: adminOnly, make: async () => json('GET', `/api/assets/${(await newAsset()).id}/history`) },
  { route: 'GET /api/photos/:file', allowed: both, make: async () => {
      const a = await newAsset();
      const { rows: p } = await owner.query<{ file_name: string }>('SELECT file_name FROM asset_photo WHERE asset_id = $1', [a.id]);
      // the file itself is not on disk (seeded row), so a missing file is 404 for an allowed role: see the special case below
      return json('GET', `/api/photos/${p[0]!.file_name}`);
    } },

  { route: 'GET /api/categories', allowed: both, make: async () => json('GET', '/api/categories') },
  { route: 'POST /api/categories', allowed: adminOnly, make: async () => json('POST', '/api/categories', { name_ar: 'ت_مصفوفة', name_en: 'T9 Matrix new', nearby_distance_m: 10 }) },
  { route: 'PUT /api/categories/:id', allowed: adminOnly, make: async () => {
      const id = await category('T9 Matrix edit');
      return json('PUT', `/api/categories/${id}`, { name_ar: 'ت_مصفوفة_٢', name_en: 'T9 Matrix edit', nearby_distance_m: 12 });
    } },
  { route: 'DELETE /api/categories/:id', allowed: adminOnly, make: async () => json('DELETE', `/api/categories/${await category('T9 Matrix gone')}`) },

  { route: 'GET /api/dashboard', allowed: adminOnly, make: async () => json('GET', '/api/dashboard') },

  { route: 'GET /api/boundaries', allowed: both, make: async () => json('GET', '/api/boundaries?layer=district') },
  { route: 'GET /api/boundaries/status', allowed: both, make: async () => json('GET', '/api/boundaries/status') },

  { route: 'GET /api/imports/template.xlsx', allowed: adminOnly, make: async () => json('GET', '/api/imports/template.xlsx') },
  { route: 'POST /api/imports', allowed: adminOnly, make: async () => async (app, cookie) => {
      const csv = Buffer.from(csvText([{ name: 'Matrix import', category: 'Trees', status: 'good', latitude: '26.4', longitude: '50.1' }]), 'utf8');
      const { payload, contentType } = multipart({}, [{ name: 'a.csv', data: csv, type: 'text/csv', field: 'csv' }]);
      const res = await inject(app, 'POST', '/api/imports', cookie, payload, contentType);
      // an accepted import keeps running after the reply; wait so it cannot touch the next test's data
      if (res.status === 202) {
        for (let i = 0; i < 400; i++) {
          const r = await inject(app, 'GET', `/api/imports/${res.body.import.id}`, cookie, undefined);
          if (r.body.import.status !== 'running') break;
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
      }
      return res;
    } },
  { route: 'GET /api/imports/:id', allowed: adminOnly, make: async () => json('GET', `/api/imports/${await importJob()}`) },
  { route: 'GET /api/imports/:id/report.csv', allowed: adminOnly, make: async () => json('GET', `/api/imports/${await importJob()}/report.csv`) },
  { route: 'POST /api/boundaries/refresh', allowed: adminOnly, make: async () => {
      vi.stubGlobal('fetch', fakeFetch().fetch);
      return json('POST', '/api/boundaries/refresh');
    } },
];

async function category(nameEn: string): Promise<number> {
  const { rows: r } = await owner.query<{ id: string }>(
    "INSERT INTO category (name_ar, name_en, nearby_distance_m) VALUES ($1, $2, 10) RETURNING id", [`ت ${nameEn}`, nameEn]);
  return Number(r[0]!.id);
}

// A finished import owned by the administrator, so the report routes have something to read.
async function importJob(): Promise<number> {
  const csv = csvText([{ name: 'Matrix report', category: 'Trees', status: 'good', latitude: '26.39', longitude: '50.1' }]);
  return (await runImport(ctx.t.app, { cookie: w.c.admin, csv })).id;
}

const counts = async () => {
  const q = async (sql: string) => (await owner.query<{ n: string }>(sql)).rows[0]!.n;
  return JSON.stringify([
    await q('SELECT count(*) n FROM asset'),
    await q("SELECT count(*) n FROM asset WHERE deleted_at IS NOT NULL"),
    await q('SELECT count(*) n FROM category'),
    await q("SELECT count(*) n FROM app_user WHERE username LIKE 't\\_%'"),
    await q("SELECT count(*) n FROM import_job"),
    (await owner.query("SELECT md5(string_agg(password_hash || role || active::text, ',' ORDER BY id)) m FROM app_user WHERE username LIKE 't\\_%'")).rows[0]!.m,
  ]);
};

describe('permission matrix, every route (V2-T1, US-003)', () => {
  it('the table covers every route registered in the code, and nothing else', () => {
    const found = new Set<string>();
    const walk = (dir: string) => {
      for (const f of readdirSync(dir)) {
        const p = path.join(dir, f);
        if (statSync(p).isDirectory()) walk(p);
        else if (p.endsWith('.ts')) {
          const text = readFileSync(p, 'utf8');
          for (const m of text.matchAll(/app\.(get|post|put|patch|delete)(?:<[^>]*(?:<[^>]*>[^>]*)*>)?\(\s*'([^']+)'/g)) {
            found.add(`${m[1]!.toUpperCase()} ${m[2]!.replace(/:\w+/g, (x) => (x === ':file' ? ':file' : ':id'))}`);
          }
        }
      }
    };
    walk(path.resolve(__dirname, '../src/modules'));
    expect([...found].sort()).toEqual(rows.map((r) => r.route).sort());
  });

  for (const row of rows) {
    describe(row.route, () => {
      const app = () => ctx.t.app;
      const cookie = (who: Who) => (who === 'anon' ? undefined : who === 'admin' ? w.c.admin : w.c.viewer);

      for (const who of ['anon', 'viewer', 'admin'] as Who[]) {
        const ok = row.public ? true : who !== 'anon' && row.allowed.includes(who);
        const expected = ok ? '2xx' : who === 'anon' ? '401' : '403';
        it(`${who}: ${expected}`, async () => {
          const send = await row.make();
          const before = ok ? '' : await counts();
          const res = await send(app(), cookie(who));
          if (ok) {
            // a seeded photo row has no file on disk: the guard passed, so 404 is the only other honest answer
            if (row.route === 'GET /api/photos/:file') expect([200, 404], res.raw).toContain(res.status);
            else {
              expect(res.status, res.raw).toBeGreaterThanOrEqual(200);
              expect(res.status, res.raw).toBeLessThan(300);
            }
          } else if (who === 'anon') {
            expect(res.status).toBe(401);
            expect(res.body.code).toBe('msg.unauthorized');
            expect(await counts()).toBe(before);
          } else {
            expect(res.status).toBe(403);
            expect(res.body.code).toBe('msg.forbidden');
            expect(await counts()).toBe(before);
          }
        });
      }
    });
  }
});
