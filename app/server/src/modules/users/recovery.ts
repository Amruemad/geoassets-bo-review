import type { FastifyBaseLogger } from 'fastify';
import os from 'node:os';
import { randomBytes } from 'node:crypto';
import type pg from 'pg';
import { inTransaction, toId } from '../../core/db';
import { AppError, validationError } from '../../core/errors';
import { hashPassword, isValidPassword } from '../../core/password';
import { logSecurityEvent } from '../../core/securityLog';

const GEN_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';

export function generateRecoveryPassword(length = 20): string {
  const bytes = randomBytes(length);
  let pwd = '';
  for (let i = 0; i < length; i++) {
    pwd += GEN_ALPHABET[bytes[i]! % GEN_ALPHABET.length];
  }
  // Guarantee at least one letter and one digit (passes isValidPassword).
  if (!/[A-Za-z]/.test(pwd) || !/[0-9]/.test(pwd)) return `${pwd.slice(0, -2)}A9`;
  return pwd;
}

export interface RecoveryInput {
  username: string;
  password: string;
  osUser?: string;
}

export interface RecoveryResult {
  userId: number;
  username: string;
  sessionsDeleted: number;
}

// V2-T9 (spec section 7, US-008 AC4): resets an administrator password in one transaction.
// Clears lockout/throttle, deletes all sessions, sets must_change_password = true, emits one security log line.
// Never logs the password, hash, or session id.
export async function resetAdminPassword(
  pool: pg.Pool,
  input: RecoveryInput,
  log?: FastifyBaseLogger,
): Promise<RecoveryResult> {
  const username = input.username.trim().toLowerCase();
  const osUser = input.osUser ?? (() => {
    try {
      return os.userInfo().username;
    } catch {
      return 'unknown';
    }
  })();

  const fail = (reason: string, err: Error): never => {
    if (log) logSecurityEvent(log, 'admin_recovery', { username: username || undefined, osUser, outcome: 'failure', reason });
    throw err;
  };

  if (!username) {
    return fail('missing_username', new AppError(422, 'msg.required', { field: 'username' }));
  }

  if (!isValidPassword(input.password)) {
    return fail('weak_password', validationError([{ field: 'password', code: 'msg.password_rule' }]));
  }

  const result = await inTransaction(pool, async (c) => {
    const { rows } = await c.query<{ id: string; username: string; role: string }>(
      'SELECT id, username::text AS username, role FROM app_user WHERE username = $1 FOR UPDATE',
      [username],
    );
    const user = rows[0];
    if (!user) {
      return { kind: 'missing' } as const;
    }
    if (user.role !== 'admin') {
      return { kind: 'not_admin' } as const;
    }
    const userId = toId(user.id);
    const hash = await hashPassword(input.password);
    await c.query(
      'UPDATE app_user SET password_hash = $2, must_change_password = true, failed_logins = 0, locked_until = NULL WHERE id = $1',
      [userId, hash],
    );
    await c.query('DELETE FROM login_throttle WHERE username = $1', [user.username]);
    const del = await c.query('DELETE FROM session WHERE user_id = $1', [userId]);
    return { kind: 'ok', userId, username: user.username, sessionsDeleted: del.rowCount ?? 0 } as const;
  });

  if (result.kind === 'missing') {
    return fail('user_not_found', new AppError(404, 'msg.user_not_found'));
  }
  if (result.kind === 'not_admin') {
    return fail('not_admin', new AppError(403, 'msg.forbidden'));
  }

  if (log) {
    logSecurityEvent(log, 'admin_recovery', {
      username: result.username,
      targetUserId: result.userId,
      osUser,
      outcome: 'success',
    });
  }
  return { userId: result.userId, username: result.username, sessionsDeleted: result.sessionsDeleted };
}
