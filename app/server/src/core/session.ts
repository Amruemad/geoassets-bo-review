import { createHash, randomBytes } from 'node:crypto';
import type { FastifyReply, FastifyRequest, onRequestAsyncHookHandler } from 'fastify';
import type pg from 'pg';
import type { Role } from '@geoassets/shared';
import type { Lang } from './messages';
import type { Limits } from '../config';
import { toId } from './db';
import { AppError } from './errors';
import { logSecurityEvent } from './securityLog';

export const COOKIE_NAME = 'ga_sid';

export interface SessionUser {
  id: number;
  username: string;
  full_name: string;
  role: Role;
  language: Lang;
  must_change_password: boolean;
}

declare module 'fastify' {
  interface FastifyRequest {
    user: SessionUser | null;
    /** Hash of the session cookie value, set by requireSession. */
    sessionKey: string | null;
  }
}

// The cookie carries a random id; the database stores only its SHA-256, so a leaked table is useless.
const keyOf = (sid: string) => createHash('sha256').update(sid).digest('hex');

export class SessionStore {
  constructor(
    private readonly pool: pg.Pool,
    private readonly limits: Limits,
  ) {}

  async create(userId: number): Promise<string> {
    // Housekeeping: expired sessions are removed whenever someone logs in.
    await this.pool.query(
      `DELETE FROM session WHERE created_at + $1::float8 * interval '1 minute' <= now()
                              OR last_seen_at + $2::float8 * interval '1 minute' <= now()`,
      [this.limits.sessionMaxMinutes, this.limits.sessionIdleMinutes],
    );
    const sid = randomBytes(32).toString('base64url');
    await this.pool.query('INSERT INTO session (sid, user_id) VALUES ($1, $2)', [keyOf(sid), userId]);
    return sid;
  }

  // Returns the user when the session is within both limits (D-056) and the account is active.
  // Moves the idle clock forward. Otherwise removes the session and returns null.
  async touch(sid: string): Promise<{ user: SessionUser; key: string } | null> {
    const key = keyOf(sid);
    const { rows } = await this.pool.query(
      `UPDATE session s SET last_seen_at = now()
         FROM app_user u
        WHERE s.sid = $1 AND u.id = s.user_id AND u.active
          AND s.created_at + $2::float8 * interval '1 minute' > now()
          AND s.last_seen_at + $3::float8 * interval '1 minute' > now()
        RETURNING u.id, u.username, u.full_name, u.role, u.language, u.must_change_password`,
      [key, this.limits.sessionMaxMinutes, this.limits.sessionIdleMinutes],
    );
    if (rows.length === 0) {
      await this.pool.query('DELETE FROM session WHERE sid = $1', [key]);
      return null;
    }
    const r = rows[0];
    return { user: { ...r, id: toId(r.id) } as SessionUser, key };
  }

  async destroyKey(key: string): Promise<void> {
    await this.pool.query('DELETE FROM session WHERE sid = $1', [key]);
  }
}

export function setSessionCookie(req: FastifyRequest, reply: FastifyReply, sid: string, limits: Limits): void {
  reply.setCookie(COOKIE_NAME, sid, {
    httpOnly: true,
    sameSite: 'lax',
    secure: req.protocol === 'https',
    path: '/',
    maxAge: Math.round(limits.sessionMaxMinutes * 60),
  });
}

export function clearSessionCookie(req: FastifyRequest, reply: FastifyReply): void {
  reply.clearCookie(COOKIE_NAME, { path: '/', httpOnly: true, sameSite: 'lax', secure: req.protocol === 'https' });
}

export interface Guards {
  requireSession: onRequestAsyncHookHandler;
  requireRole: (...roles: Role[]) => onRequestAsyncHookHandler;
}

const ALLOWED_WHEN_CHANGE_REQUIRED = new Set([
  '/api/auth/me',
  '/api/auth/me/language',
  '/api/auth/logout',
  '/api/auth/change-password',
]);

// The permission guard every route uses (role-permissions, US-003).
// requireSession: no valid session is 401; must_change_password blocks non-auth routes with 403.
// requireRole: a logged-in user with another role is 403.
// Both run as onRequest hooks, so they decide before the request body is read.
export function createGuards(sessions: SessionStore): Guards {
  const requireSession: onRequestAsyncHookHandler = async (req, reply) => {
    const sid = req.cookies[COOKIE_NAME];
    const found = sid ? await sessions.touch(sid) : null;
    if (!found) {
      if (sid) clearSessionCookie(req, reply);
      logSecurityEvent(req.log, 'unauthorized', {
        method: req.method,
        path: req.url.split('?')[0] ?? req.url,
      });
      throw new AppError(401, 'msg.unauthorized');
    }
    req.user = found.user;
    req.sessionKey = found.key;
    const cleanPath = req.url.split('?')[0] ?? req.url;
    if (found.user.must_change_password && !ALLOWED_WHEN_CHANGE_REQUIRED.has(cleanPath)) {
      logSecurityEvent(req.log, 'forbidden', {
        method: req.method,
        path: cleanPath,
        userId: found.user.id,
        role: found.user.role,
        reason: 'must_change_password',
      });
      throw new AppError(403, 'msg.password_change_required');
    }
  };
  const requireRole = (...roles: Role[]): onRequestAsyncHookHandler =>
    async function (this: unknown, req, reply) {
      await requireSession.call(this as never, req, reply);
      if (!roles.includes(req.user!.role)) {
        logSecurityEvent(req.log, 'forbidden', {
          method: req.method,
          path: req.url.split('?')[0] ?? req.url,
          userId: req.user!.id,
          role: req.user!.role,
        });
        throw new AppError(403, 'msg.forbidden');
      }
    };
  return { requireSession, requireRole };
}
