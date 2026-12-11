import pg from 'pg';
import type { FastifyInstance } from 'fastify';
import { buildApp, type AppOptions } from '../src/app';
import { DEFAULT_LIMITS, loadConfig, type Config } from '../src/config';
import { hashPassword } from '../src/core/password';
import { testPool } from './db';
import { loadTestEnv } from './test-env';

export const HOST = 'app.test';
export const APP_ORIGIN = `http://${HOST}`;

export const config: Config = loadConfig(loadTestEnv());
/** Owner connection for fixtures and for looking inside the database. */
export const owner: pg.Pool = testPool();

export interface TestApp {
  app: FastifyInstance;
  appPool: pg.Pool;
  close(): Promise<void>;
}

// The app under test always connects as geo_app (D-086), like production.
// Limits are the production defaults unless a test overrides them, so a shortened .env.test cannot change the results.
export async function makeApp(overrides: Partial<Config['limits']> = {}, logger?: AppOptions['logger']): Promise<TestApp> {
  const appPool = new pg.Pool({ connectionString: config.appDatabaseUrl, max: 4 });
  const app = buildApp({ pool: appPool, config: { limits: { ...DEFAULT_LIMITS, ...overrides } }, logger });
  await app.ready();
  return {
    app,
    appPool,
    close: async () => {
      await app.close();
      await appPool.end();
    },
  };
}

export interface CallOptions {
  cookie?: string;
  body?: unknown;
  /** undefined: the app's own origin; null: send no Origin header. */
  origin?: string | null;
  lang?: string;
  headers?: Record<string, string>;
}

export interface Reply {
  status: number;
  // Replies are JSON of many shapes; tests read fields directly.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any;
  raw: string;
  headers: Record<string, unknown>;
  setCookie: string[];
}

export async function call(app: FastifyInstance, method: string, url: string, opts: CallOptions = {}): Promise<Reply> {
  const headers: Record<string, string> = { host: HOST, ...opts.headers };
  if (opts.origin !== null) headers.origin = opts.origin ?? APP_ORIGIN;
  if (opts.cookie) headers.cookie = opts.cookie;
  if (opts.lang) headers['accept-language'] = opts.lang;
  const res = await app.inject({
    method: method as 'GET',
    url,
    headers,
    ...(opts.body !== undefined ? { payload: opts.body as object } : {}),
  });
  const sc = res.headers['set-cookie'];
  let body: unknown = undefined;
  try {
    body = res.body ? JSON.parse(res.body) : undefined;
  } catch {
    body = undefined;
  }
  return {
    status: res.statusCode,
    body,
    raw: res.body,
    headers: res.headers,
    setCookie: sc === undefined ? [] : Array.isArray(sc) ? sc : [String(sc)],
  };
}

export function sessionCookie(res: Reply): string {
  const line = res.setCookie.find((c) => c.startsWith('ga_sid='));
  if (!line) throw new Error('no session cookie in the reply');
  return line.split(';')[0]!;
}

export interface FixtureUser {
  id: number;
  username: string;
  password: string;
}

let counter = 0;
export const PASSWORD = 'Field2026';

// Test users all start with "t_" so cleanup never touches anyone else's rows.
export async function createUser(
  fields: { role?: 'admin' | 'data_entry' | 'viewer'; active?: boolean; language?: 'ar' | 'en'; password?: string; name?: string } = {},
): Promise<FixtureUser> {
  const username = `t_${Date.now().toString(36)}_${(counter++).toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const password = fields.password ?? PASSWORD;
  const { rows } = await owner.query<{ id: string }>(
    'INSERT INTO app_user (username, full_name, role, password_hash, active, language) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
    [
      username,
      fields.name ?? `Name ${username}`,
      fields.role ?? 'data_entry',
      await hashPassword(password),
      fields.active ?? true,
      fields.language ?? 'ar',
    ],
  );
  return { id: Number(rows[0]!.id), username, password };
}

export async function loginAs(app: FastifyInstance, u: FixtureUser): Promise<string> {
  const res = await call(app, 'POST', '/api/auth/login', { body: { username: u.username, password: u.password } });
  if (res.status !== 200) throw new Error(`login failed in fixture: ${res.status} ${res.raw}`);
  return sessionCookie(res);
}

export async function cleanupTestData(): Promise<void> {
  await owner.query("DELETE FROM session WHERE user_id IN (SELECT id FROM app_user WHERE username LIKE 't\\_%')");
  await owner.query("DELETE FROM user_district WHERE user_id IN (SELECT id FROM app_user WHERE username LIKE 't\\_%')");
  await owner.query("DELETE FROM login_throttle WHERE username LIKE 't\\_%' OR username LIKE 'nobody%'");
  await owner.query("DELETE FROM app_user WHERE username LIKE 't\\_%'");
}

// For the last-administrator rule: only the given admins stay active, so "the only admin" is true.
export async function keepOnlyTheseAdminsActive(ids: number[]): Promise<void> {
  await owner.query("UPDATE app_user SET active = false WHERE role = 'admin' AND id <> ALL($1::bigint[])", [ids]);
}

export async function sessionCount(userId: number): Promise<number> {
  const { rows } = await owner.query<{ n: string }>('SELECT count(*) AS n FROM session WHERE user_id = $1', [userId]);
  return Number(rows[0]!.n);
}

/** Inserts a district boundary and returns its id (the boundary loader is TASK-008a). */
export async function createDistrict(code: string, nameAr: string, nameEn: string | null): Promise<number> {
  const { rows } = await owner.query<{ id: string }>(
    `INSERT INTO boundary (layer, muni_code, code, name_ar, name_en, geom)
     VALUES ('district', 't_muni', $1, $2, $3, ST_Multi(ST_MakeEnvelope(50.0, 26.0, 50.1, 26.1, 4326)))
     ON CONFLICT (layer, muni_code, code) DO UPDATE SET name_ar = EXCLUDED.name_ar
     RETURNING id`,
    [code, nameAr, nameEn],
  );
  return Number(rows[0]!.id);
}

export async function removeTestDistricts(): Promise<void> {
  await owner.query("DELETE FROM user_district WHERE boundary_id IN (SELECT id FROM boundary WHERE muni_code = 't_muni')");
  await owner.query("DELETE FROM boundary WHERE muni_code = 't_muni'");
}
