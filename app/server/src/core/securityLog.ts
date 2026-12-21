import type { FastifyBaseLogger } from 'fastify';
import type { Role } from '@geoassets/shared';

export type SecurityEvent =
  | 'login_success'
  | 'login_failure'
  | 'lockout'
  | 'user_created'
  | 'role_changed'
  | 'user_deactivated'
  | 'password_reset'
  | 'unauthorized'
  | 'forbidden'
  | 'admin_recovery';

export interface SecurityEventFields {
  userId?: number | null;
  targetUserId?: number | null;
  username?: string;
  role?: Role | string;
  fromRole?: Role | string;
  toRole?: Role | string;
  path?: string;
  method?: string;
  reason?: string;
  osUser?: string;
  outcome?: 'success' | 'failure';
}

// Emits one structured JSON line per security event (spec section 7).
// Never pass passwords, password hashes, session ids, cookies, or photo bytes.
export function logSecurityEvent(log: FastifyBaseLogger, event: SecurityEvent, fields: SecurityEventFields = {}): void {
  const payload: Record<string, unknown> = { event };
  for (const [k, v] of Object.entries(fields)) {
    if (v !== undefined) payload[k] = v;
  }
  const isWarn =
    event === 'login_failure' ||
    event === 'lockout' ||
    event === 'unauthorized' ||
    event === 'forbidden' ||
    fields.outcome === 'failure';
  if (isWarn) log.warn(payload, event);
  else log.info(payload, event);
}
