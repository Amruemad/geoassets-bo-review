import type pg from 'pg';
import type { Role } from '@geoassets/shared';
import { inTransaction, toId } from '../../core/db';
import { AppError, validationError, type FieldError } from '../../core/errors';
import { hashPassword, isValidPassword } from '../../core/password';
import { asObject, isRole, validateNewUser } from './rules';

// Advisory lock key that serialises user changes (last-admin rule).
export const USER_CHANGE_LOCK = 7001;

export interface UserDistrict {
  id: number;
  name_ar: string;
  name_en: string | null;
}

export interface UserView {
  id: number;
  username: string;
  full_name: string;
  role: Role;
  active: boolean;
  geofence_on: boolean;
  language: 'ar' | 'en';
  districts: UserDistrict[];
}

// Never selects password_hash: no API reply can carry it (NFR-007).
const USER_SELECT = `
  SELECT u.id, u.username::text AS username, u.full_name, u.role, u.active, u.geofence_on, u.language,
         COALESCE(json_agg(json_build_object('id', b.id, 'name_ar', b.name_ar, 'name_en', b.name_en) ORDER BY b.id)
                  FILTER (WHERE b.id IS NOT NULL), '[]') AS districts
    FROM app_user u
    LEFT JOIN user_district ud ON ud.user_id = u.id
    LEFT JOIN boundary b ON b.id = ud.boundary_id`;

type Q = Pick<pg.Pool, 'query'>;

function toView(row: Record<string, unknown>): UserView {
  const districts = (row.districts as { id: string | number; name_ar: string; name_en: string | null }[]).map((d) => ({
    id: Number(d.id),
    name_ar: d.name_ar,
    name_en: d.name_en,
  }));
  return { ...(row as unknown as UserView), id: toId(row.id as string), districts };
}

export async function listUsers(db: Q): Promise<UserView[]> {
  const { rows } = await db.query(`${USER_SELECT} GROUP BY u.id ORDER BY u.username`);
  return rows.map(toView);
}

export async function getUser(db: Q, id: number): Promise<UserView | null> {
  const { rows } = await db.query(`${USER_SELECT} WHERE u.id = $1 GROUP BY u.id`, [id]);
  return rows[0] ? toView(rows[0]) : null;
}

// Whole numbers only, each at most once.
function parseDistrictIds(value: unknown): number[] | null {
  if (!Array.isArray(value)) return null;
  if (!value.every((v) => Number.isSafeInteger(v) && (v as number) > 0)) return null;
  return [...new Set(value as number[])];
}

async function allAreDistricts(db: Q, ids: number[]): Promise<boolean> {
  const { rows } = await db.query<{ n: string }>(
    "SELECT count(*) AS n FROM boundary WHERE layer = 'district' AND id = ANY($1::bigint[])",
    [ids],
  );
  return Number(rows[0]!.n) === ids.length;
}

// D-030, D-049: geofencing exists only for Data Entry accounts and needs at least one district.
// Decides the final geofence state and districts for a user whose final role is `role`.
async function resolveGeofence(
  db: Q,
  role: Role,
  body: Record<string, unknown>,
  current: { on: boolean; districts: number[] },
): Promise<{ on: boolean; districts: number[] }> {
  const asksForOn = body.geofence_on === true;
  const suppliedDistricts = 'districts' in body ? parseDistrictIds(body.districts) : undefined;
  if ('districts' in body && suppliedDistricts === null) {
    throw validationError([{ field: 'districts', code: 'msg.select_district' }]);
  }
  if ('geofence_on' in body && typeof body.geofence_on !== 'boolean') {
    throw validationError([{ field: 'geofence_on', code: 'msg.bad_request' }]);
  }

  if (role !== 'data_entry') {
    if (asksForOn || (suppliedDistricts && suppliedDistricts.length > 0)) {
      throw validationError([{ field: 'geofence_on', code: 'msg.geofence_role_invalid' }]);
    }
    return { on: false, districts: [] }; // FR-007: leaving Data Entry turns it off and clears the districts
  }

  const on = typeof body.geofence_on === 'boolean' ? body.geofence_on : current.on;
  if (!on) {
    if (suppliedDistricts && suppliedDistricts.length > 0) {
      throw validationError([{ field: 'districts', code: 'msg.bad_request' }]);
    }
    return { on: false, districts: [] };
  }
  const districts = suppliedDistricts ?? current.districts;
  if (districts.length === 0 || !(await allAreDistricts(db, districts))) {
    throw validationError([{ field: 'districts', code: 'msg.select_district' }]);
  }
  return { on: true, districts };
}

async function replaceDistricts(c: pg.PoolClient, userId: number, districts: number[]): Promise<void> {
  await c.query('DELETE FROM user_district WHERE user_id = $1', [userId]);
  if (districts.length > 0) {
    await c.query('INSERT INTO user_district (user_id, boundary_id) SELECT $1, unnest($2::bigint[])', [userId, districts]);
  }
}

export async function createUser(pool: pg.Pool, input: unknown): Promise<UserView> {
  const body = asObject(input);
  const { errors, value } = validateNewUser(body);
  if (!value) {
    // geofence errors only make sense once the role is known; the field errors come first
    throw validationError(errors);
  }
  return inTransaction(pool, async (c) => {
    const geofence = await resolveGeofence(c, value.role, body, { on: false, districts: [] });
    const hash = await hashPassword(value.password);
    let id: number;
    try {
      const { rows } = await c.query<{ id: string }>(
        'INSERT INTO app_user (username, full_name, role, password_hash, geofence_on) VALUES ($1, $2, $3, $4, $5) RETURNING id',
        [value.username, value.full_name, value.role, hash, geofence.on],
      );
      id = toId(rows[0]!.id);
    } catch (err) {
      if ((err as { code?: string }).code === '23505') {
        throw validationError([{ field: 'username', code: 'msg.username_taken' }]);
      }
      throw err;
    }
    await replaceDistricts(c, id, geofence.districts);
    return (await getUser(c, id))!;
  });
}

// PUT /users/:id: role, active, geofence_on, districts. username and full_name are read-only (TC-461).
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
    const geofence = await resolveGeofence(c, role, body, {
      on: current.geofence_on,
      districts: current.districts.map((d) => d.id),
    });

    // D-042: the last active System Administrator keeps the role and stays active.
    if (current.role === 'admin' && current.active && (role !== 'admin' || !active)) {
      const { rows } = await c.query<{ n: string }>(
        "SELECT count(*) AS n FROM app_user WHERE role = 'admin' AND active AND id <> $1",
        [id],
      );
      if (Number(rows[0]!.n) === 0) throw new AppError(422, 'msg.last_admin', { field: 'role' });
    }

    await c.query('UPDATE app_user SET role = $2, active = $3, geofence_on = $4 WHERE id = $1', [id, role, active, geofence.on]);
    await replaceDistricts(c, id, geofence.districts);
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
