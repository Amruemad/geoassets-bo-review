import type pg from 'pg';
import type { Role } from '@geoassets/shared';
import { inTransaction, toId } from '../../core/db';
import { AppError, validationError, type FieldError } from '../../core/errors';
import { hashPassword, isValidPassword } from '../../core/password';
import { asObject, isRole, validateNewUser } from './rules';

// Advisory lock key that serialises user changes (last-admin rule).
export const USER_CHANGE_LOCK = 7001;

export interface UserView {
  id: number;
  username: string;
  full_name: string;
  role: Role;
  active: boolean;
  language: 'ar' | 'en';
}

// Never selects password_hash: no API reply can carry it (NFR-007). Never selects the old geofence column either: it stays until V2-T10.
const USER_SELECT = `
  SELECT u.id, u.username::text AS username, u.full_name, u.role, u.active, u.language
    FROM app_user u`;

type Q = Pick<pg.Pool, 'query'>;

const toView = (row: Record<string, unknown>): UserView => ({ ...(row as unknown as UserView), id: toId(row.id as string) });

export async function listUsers(db: Q): Promise<UserView[]> {
  const { rows } = await db.query(`${USER_SELECT} ORDER BY u.username`);
  return rows.map(toView);
}

export async function getUser(db: Q, id: number): Promise<UserView | null> {
  const { rows } = await db.query(`${USER_SELECT} WHERE u.id = $1`, [id]);
  return rows[0] ? toView(rows[0]) : null;
}

export async function createUser(pool: pg.Pool, input: unknown): Promise<UserView> {
  const body = asObject(input);
  const { errors, value } = validateNewUser(body);
  if (!value) throw validationError(errors);
  return inTransaction(pool, async (c) => {
    const hash = await hashPassword(value.password);
    let id: number;
    try {
      const { rows } = await c.query<{ id: string }>(
        'INSERT INTO app_user (username, full_name, role, password_hash) VALUES ($1, $2, $3, $4) RETURNING id',
        [value.username, value.full_name, value.role, hash],
      );
      id = toId(rows[0]!.id);
    } catch (err) {
      if ((err as { code?: string }).code === '23505') {
        throw validationError([{ field: 'username', code: 'msg.username_taken' }]);
      }
      throw err;
    }
    return (await getUser(c, id))!;
  });
}

// PUT /users/:id: role and active only. username and full_name are read-only (TC-461); other fields are ignored.
export async function updateUser(pool: pg.Pool, id: number, input: unknown): Promise<UserView> {
  const body = asObject(input);
  const errors: FieldError[] = [];
  if ('role' in body && !isRole(body.role)) errors.push({ field: 'role', code: 'msg.required' });
  if ('active' in body && typeof body.active !== 'boolean') errors.push({ field: 'active', code: 'msg.bad_request' });
  if (errors.length > 0) throw validationError(errors);

  return inTransaction(pool, async (c) => {
    // One user change at a time, so two admins cannot each remove the other (the last-admin rule).
    await c.query(`SELECT pg_advisory_xact_lock(${USER_CHANGE_LOCK})`);
    const current = await getUser(c, id);
    if (!current) throw new AppError(404, 'msg.user_not_found');

    const role = (body.role as Role | undefined) ?? current.role;
    const active = (body.active as boolean | undefined) ?? current.active;

    // D-042: the last active System Administrator keeps the role and stays active.
    if (current.role === 'admin' && current.active && (role !== 'admin' || !active)) {
      const { rows } = await c.query<{ n: string }>(
        "SELECT count(*) AS n FROM app_user WHERE role = 'admin' AND active AND id <> $1",
        [id],
      );
      if (Number(rows[0]!.n) === 0) throw new AppError(422, 'msg.last_admin', { field: 'role' });
    }

    await c.query('UPDATE app_user SET role = $2, active = $3 WHERE id = $1', [id, role, active]);
    if (current.active && !active) await c.query('DELETE FROM session WHERE user_id = $1', [id]); // FR-009
    return (await getUser(c, id))!;
  });
}

// US-006, FR-008: a reset ends the user's sessions and clears the failed-login lock (FR-010).
export async function resetPassword(pool: pg.Pool, id: number, input: unknown): Promise<void> {
  const password = asObject(input).password;
  if (!isValidPassword(password)) throw validationError([{ field: 'password', code: 'msg.password_rule' }]);
  const hash = await hashPassword(password);
  await inTransaction(pool, async (c) => {
    const { rows } = await c.query<{ username: string }>(
      'UPDATE app_user SET password_hash = $2 WHERE id = $1 RETURNING username::text AS username',
      [id, hash],
    );
    if (rows.length === 0) throw new AppError(404, 'msg.user_not_found');
    await c.query('DELETE FROM session WHERE user_id = $1', [id]);
    await c.query('DELETE FROM login_throttle WHERE username = $1', [rows[0]!.username]);
  });
}
