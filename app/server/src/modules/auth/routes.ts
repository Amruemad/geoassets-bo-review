import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import type { Limits } from '../../config';
import { AppError, validationError } from '../../core/errors';
import { burnVerifyTime, verifyPassword } from '../../core/password';
import {
  clearSessionCookie, setSessionCookie, type Guards, type SessionStore,
} from '../../core/session';
import { toId } from '../../core/db';

const MAX_USERNAME_INPUT = 100;
const MAX_PASSWORD_INPUT = 200;

interface Deps {
  pool: pg.Pool;
  sessions: SessionStore;
  guards: Guards;
  limits: Limits;
}

const asObject = (body: unknown): Record<string, unknown> =>
  body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : {};

// US-008: the counter is per lower-case username, kept in login_throttle whether or not the account exists.
async function isLocked(pool: pg.Pool, username: string): Promise<boolean> {
  const { rows } = await pool.query<{ locked: boolean }>(
    'SELECT locked_until > now() AS locked FROM login_throttle WHERE username = $1',
    [username],
  );
  return rows[0]?.locked === true;
}

// A failure after an expired lock starts the count again at 1. The Nth failure sets the lock.
async function recordFailure(pool: pg.Pool, username: string, limits: Limits): Promise<void> {
  await pool.query(
    `INSERT INTO login_throttle AS t (username, failed, locked_until)
     VALUES ($1, 1, CASE WHEN 1 >= $2::int THEN now() + $3::float8 * interval '1 minute' END)
     ON CONFLICT (username) DO UPDATE SET
       failed = CASE WHEN t.locked_until IS NOT NULL AND t.locked_until <= now() THEN 1 ELSE t.failed + 1 END,
       locked_until = CASE
         WHEN t.locked_until IS NOT NULL AND t.locked_until <= now()
           THEN CASE WHEN 1 >= $2::int THEN now() + $3::float8 * interval '1 minute' END
         WHEN t.failed + 1 >= $2::int THEN now() + $3::float8 * interval '1 minute'
         ELSE t.locked_until END,
       updated_at = now()`,
    [username, limits.lockoutAttempts, limits.lockoutMinutes],
  );
}

interface DistrictRef {
  id: number;
  name_ar: string;
  name_en: string | null;
  /** The district's codes in the BO map service, so the asset form map can outline it (US-041, FR-047). */
  code: string;
  muni_code: string | null;
}

// The user's own districts, for the page to name them in the outside-districts note and the geofence message (TASK-014a).
// Only a Data Entry user with geofencing on has any; everyone else gets an empty list.
async function districtsOf(pool: pg.Pool, user: { id: number; role: string; geofence_on: boolean }): Promise<DistrictRef[]> {
  if (user.role !== 'data_entry' || !user.geofence_on) return [];
  const { rows } = await pool.query<{ id: string; name_ar: string; name_en: string | null; code: string; muni_code: string | null }>(
    `SELECT b.id, b.name_ar, b.name_en, b.code, b.muni_code FROM user_district ud JOIN boundary b ON b.id = ud.boundary_id
      WHERE ud.user_id = $1 ORDER BY b.id`,
    [user.id],
  );
  return rows.map((r) => ({ id: toId(r.id), name_ar: r.name_ar, name_en: r.name_en, code: r.code, muni_code: r.muni_code }));
}

export function registerAuth(app: FastifyInstance, { pool, sessions, guards, limits }: Deps): void {
  app.post('/api/auth/login', async (req, reply) => {
    const body = asObject(req.body);
    const rawName = body.username;
    const password = body.password;
    const username = typeof rawName === 'string' ? rawName.trim().toLowerCase() : '';
    if (!username || username.length > MAX_USERNAME_INPUT || typeof password !== 'string' || password.length > MAX_PASSWORD_INPUT) {
      await burnVerifyTime('x');
      throw new AppError(401, 'msg.login_failed');
    }

    if (await isLocked(pool, username)) throw new AppError(429, 'msg.account_locked');

    const { rows } = await pool.query(
      'SELECT id, password_hash, active FROM app_user WHERE username = $1',
      [username],
    );
    const found = rows[0] as { id: string; password_hash: string; active: boolean } | undefined;
    let ok = false;
    if (found) ok = (await verifyPassword(found.password_hash, password)) && found.active;
    else await burnVerifyTime(password);

    if (!ok) {
      await recordFailure(pool, username, limits);
      throw new AppError(401, 'msg.login_failed');
    }

    await pool.query('DELETE FROM login_throttle WHERE username = $1', [username]);
    const userId = toId(found!.id);
    const sid = await sessions.create(userId);
    setSessionCookie(req, reply, sid, limits);
    const { rows: u } = await pool.query(
      'SELECT id, username, full_name, role, geofence_on, language FROM app_user WHERE id = $1',
      [userId],
    );
    return { user: { ...u[0], id: userId, districts: await districtsOf(pool, { ...u[0], id: userId }) } };
  });

  app.post('/api/auth/logout', { onRequest: guards.requireSession }, async (req, reply) => {
    await sessions.destroyKey(req.sessionKey!);
    clearSessionCookie(req, reply);
    return { ok: true };
  });

  app.get('/api/auth/me', { onRequest: guards.requireSession }, async (req) => ({
    user: { ...req.user!, districts: await districtsOf(pool, req.user!) },
  }));

  app.put('/api/auth/me/language', { onRequest: guards.requireSession }, async (req) => {
    const language = asObject(req.body).language;
    if (language !== 'ar' && language !== 'en') {
      throw validationError([{ field: 'language', code: 'msg.required' }]);
    }
    await pool.query('UPDATE app_user SET language = $1 WHERE id = $2', [language, req.user!.id]);
    return { user: { ...req.user!, language } };
  });
}
