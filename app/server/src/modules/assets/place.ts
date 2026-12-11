import type pg from 'pg';
import { AppError } from '../../core/errors';
import type { Lang } from '../../core/messages';
import type { SessionUser } from '../../core/session';
import { boundariesLoaded, isInsideProvince, isInsideUserDistricts } from '../boundaries/checks';

type Db = Pick<pg.Pool, 'query'>;
export interface Point {
  lng: number;
  lat: number;
}

export const isGeofenced = (user: SessionUser) => user.role === 'data_entry' && user.geofence_on;

async function districtNames(db: Db, userId: number, lang: Lang): Promise<string> {
  const { rows } = await db.query<{ name_ar: string; name_en: string | null }>(
    `SELECT b.name_ar, b.name_en FROM user_district ud JOIN boundary b ON b.id = ud.boundary_id
      WHERE ud.user_id = $1 ORDER BY b.id`,
    [userId],
  );
  return rows.map((r) => (lang === 'en' ? (r.name_en ?? r.name_ar) : r.name_ar)).join(lang === 'en' ? ', ' : '، ');
}

// Steps 2 and 3 of the check order (D-032): inside the Eastern Province, then the geofence.
// Used by the form API now and by the CSV import later, so both apply the same rules (BR-015).
// On edit, `current` is the asset's present location: it must be inside the user's districts as well (D-036).
export async function checkPlace(db: Db, user: SessionUser, lang: Lang, target: Point, current?: Point): Promise<void> {
  if (!(await isInsideProvince(db, target.lng, target.lat))) throw new AppError(422, 'msg.outside_province', { field: 'location' });
  if (!isGeofenced(user)) return;
  if (!(await boundariesLoaded(db))) throw new AppError(503, 'msg.boundaries_unavailable');
  for (const p of current ? [current, target] : [target]) {
    if (!(await isInsideUserDistricts(db, user.id, p.lng, p.lat))) {
      throw new AppError(403, 'msg.geofence_blocked', { params: { districts: await districtNames(db, user.id, lang) } });
    }
  }
}
