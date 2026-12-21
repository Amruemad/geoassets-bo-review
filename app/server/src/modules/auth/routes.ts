import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import type { Limits } from '../../config';
import { AppError, validationError } from '../../core/errors';
import { burnVerifyTime, hashPassword, isValidPassword, verifyPassword } from '../../core/password';
import { logSecurityEvent } from '../../core/securityLog';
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
async function recordFailure(pool: pg.Pool, username: string, limits: Limits): Promise<boolean> {
  const { rows } = await pool.query<{ locked: boolean }>(
    `INSERT INTO login_throttle AS t (username, failed, locked_until)
     VALUES ($1, 1, CASE WHEN 1 >= $2::int THEN now() + $3::float8 * interval '1 minute' END)
     ON CONFLICT (username) DO UPDATE SET
       failed = CASE WHEN t.locked_until IS NOT NULL AND t.locked_until <= now() THEN 1 ELSE t.failed + 1 END,
       locked_until = CASE
         WHEN t.locked_until IS NOT NULL AND t.locked_until <= now()
           THEN CASE WHEN 1 >= $2::int THEN now() + $3::float8 * interval '1 minute' END
         WHEN t.failed + 1 >= $2::int THEN now() + $3::float8 * interval '1 minute'
         ELSE t.locked_until END,
       updated_at = now()
     RETURNING (locked_until IS NOT NULL AND locked_until > now()) AS locked`,
    [username, limits.lockoutAttempts, limits.lockoutMinutes],
  );
  return rows[0]?.locked === true;
}

export function registerAuth(app: FastifyInstance, { pool, sessions, guards, limits }: Deps): void {
  app.post('/api/auth/login', async (req, reply) => {
    const body = asObject(req.body);
    const rawName = body.username;
    const password = body.password;
    const username = typeof rawName === 'string' ? rawName.trim().toLowerCase() : '';
    if (!username || username.length > MAX_USERNAME_INPUT || typeof password !== 'string' || password.length > MAX_PASSWORD_INPUT) {
      await burnVerifyTime('x');
      logSecurityEvent(req.log, 'login_failure', { username: username || undefined, reason: 'invalid_input' });
      throw new AppError(401, 'msg.login_failed');
    }

    if (await isLocked(pool, username)) {
      logSecurityEvent(req.log, 'lockout', { username, reason: 'already_locked' });
      throw new AppError(429, 'msg.account_locked');
    }

    const { rows } = await pool.query(
      'SELECT id, password_hash, active FROM app_user WHERE username = $1',
      [username],
    );
    const found = rows[0] as { id: string; password_hash: string; active: boolean } | undefined;
    let ok = false;
    if (found) ok = (await verifyPassword(found.password_hash, password)) && found.active;
    else await burnVerifyTime(password);

    if (!ok) {
      const nowLocked = await recordFailure(pool, username, limits);
      logSecurityEvent(req.log, 'login_failure', {
        username,
        userId: found ? toId(found.id) : null,
      });
      if (nowLocked) logSecurityEvent(req.log, 'lockout', { username, userId: found ? toId(found.id) : null });
      throw new AppError(401, 'msg.login_failed');
    }

    await pool.query('DELETE FROM login_throttle WHERE username = $1', [username]);
    const userId = toId(found!.id);
    const sid = await sessions.create(userId);
    setSessionCookie(req, reply, sid, limits);
    const { rows: u } = await pool.query(
      'SELECT id, username, full_name, role, language, must_change_password FROM app_user WHERE id = $1',
      [userId],
    );
    logSecurityEvent(req.log, 'login_success', { userId, username, role: u[0]!.role });
    return { user: { ...u[0], id: userId } };
  });

  app.post('/api/auth/change-password', { onRequest: guards.requireSession }, async (req) => {
    const body = asObject(req.body);
    const current = body.current_password;
    const next = body.new_password;
    if (typeof current !== 'string' || current.length === 0) {
      throw validationError([{ field: 'current_password', code: 'msg.required' }]);
    }
    if (!isValidPassword(next)) {
      throw validationError([{ field: 'new_password', code: 'msg.password_rule' }]);
    }
    const { rows } = await pool.query<{ password_hash: string }>(
      'SELECT password_hash FROM app_user WHERE id = $1',
      [req.user!.id],
    );
    if (!rows[0] || !(await verifyPassword(rows[0].password_hash, current))) {
      throw validationError([{ field: 'current_password', code: 'msg.wrong_current_password' }]);
    }
    const newHash = await hashPassword(next);
    await pool.query('UPDATE app_user SET password_hash = $2, must_change_password = false WHERE id = $1', [req.user!.id, newHash]);
    // Revoke any other sessions for this user, keeping the current session alive.
    await pool.query('DELETE FROM session WHERE user_id = $1 AND sid <> $2', [req.user!.id, req.sessionKey!]);
    logSecurityEvent(req.log, 'password_reset', { userId: req.user!.id, targetUserId: req.user!.id, username: req.user!.username });
    return { user: { ...req.user!, must_change_password: false } };
  });

  app.post('/api/auth/logout', { onRequest: guards.requireSession }, async (req, reply) => {
    await sessions.destroyKey(req.sessionKey!);
    clearSessionCookie(req, reply);
    return { ok: true };
  });

  app.get('/api/auth/me', { onRequest: guards.requireSession }, async (req) => ({
    user: req.user!,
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
