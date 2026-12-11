import { ROLE, type Role } from '@geoassets/shared';
import type { FieldError } from '../../core/errors';
import { isValidPassword } from '../../core/password';

export const ROLES: readonly Role[] = Object.values(ROLE);
export const MAX_FULL_NAME = 100;

// D-047, D-082: 3 to 30 characters, a-z, 0-9, "." and "_"; any case is accepted and stored in lower case.
export const USERNAME_RE = /^[a-z0-9._]{3,30}$/;

export const isRole = (value: unknown): value is Role => typeof value === 'string' && (ROLES as readonly string[]).includes(value);

export const asObject = (body: unknown): Record<string, unknown> =>
  body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : {};

export interface NewUser {
  username: string;
  full_name: string;
  role: Role;
  password: string;
}

// FR-005 field rules. Returns every field error, in form order.
export function validateNewUser(body: Record<string, unknown>): { errors: FieldError[]; value?: NewUser } {
  const errors: FieldError[] = [];
  const username = typeof body.username === 'string' ? body.username.toLowerCase() : '';
  if (!USERNAME_RE.test(username)) errors.push({ field: 'username', code: 'msg.username_rule' });

  const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
  if (!fullName) errors.push({ field: 'full_name', code: 'msg.required' });
  else if ([...fullName].length > MAX_FULL_NAME) {
    errors.push({ field: 'full_name', code: 'msg.max_length', params: { n: MAX_FULL_NAME } });
  }

  if (!isRole(body.role)) errors.push({ field: 'role', code: 'msg.required' });
  if (!isValidPassword(body.password)) errors.push({ field: 'password', code: 'msg.password_rule' });

  if (errors.length > 0) return { errors };
  return { errors, value: { username, full_name: fullName, role: body.role as Role, password: body.password as string } };
}
