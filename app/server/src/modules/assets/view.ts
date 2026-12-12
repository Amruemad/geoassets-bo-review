import type pg from 'pg';
import { AppError } from '../../core/errors';
import type { SessionUser } from '../../core/session';
import { boundariesLoaded, isInsideUserDistricts } from '../boundaries/checks';
import { isGeofenced } from './place';

type Db = Pick<pg.Pool, 'query'>;

export type AssetRef = { column: 'a.id'; value: number } | { column: 'a.asset_no'; value: string };

// The details URL can use the numeric id or the asset number (US-023 AC4).
export function parseRef(raw: string): AssetRef {
  if (/^\d{1,15}$/.test(raw)) return { column: 'a.id', value: Number(raw) };
  if (/^GA-\d{6,}$/i.test(raw)) return { column: 'a.asset_no', value: raw.toUpperCase() };
  throw new AppError(404, 'msg.not_found');
}

export interface PlaceName {
  name_ar: string;
  name_en: string;
}

export interface AssetView {
  id: number;
  asset_no: string;
  name: string;
  category: { id: number; name_ar: string; name_en: string };
  status: string;
  latitude: number;
  longitude: number;
  notes: string | null;
  registered_at: Date;
  created_by: { id: number; full_name: string };
  updated_by: { id: number; full_name: string } | null;
  updated_at: Date | null;
  version: number;
  /** The district and municipality that cover the location (CR-03). Null when no boundary does. */
  district: PlaceName | null;
  municipality: PlaceName | null;
  photos: { id: number; position: number; width: number; height: number; url: string }[];
  deleted: boolean;
  deleted_at?: Date;
  deleted_by?: { id: number; full_name: string };
  can_edit: boolean;
}

// The boundary of a layer that covers the point (a point on a border counts as inside), by id when two touch.
async function placeAt(db: Db, layer: 'district' | 'municipality', assetId: number | string): Promise<PlaceName | null> {
  const { rows } = await db.query<{ name_ar: string; name_en: string | null }>(
    `SELECT b.name_ar, b.name_en FROM boundary b JOIN asset a ON a.id = $1
      WHERE b.layer = $2 AND ST_Covers(b.geom, a.location) ORDER BY b.id LIMIT 1`,
    [assetId, layer],
  );
  const r = rows[0];
  return r ? { name_ar: r.name_ar, name_en: r.name_en ?? r.name_ar } : null; // no English name: the Arabic one (D-064)
}

const person = (id: string | null, full_name: string | null) => (id === null ? null : { id: Number(id), full_name: full_name! });

// One asset in the shape the details page and the edit form need. Returns null when it does not exist.
// A deleted asset is returned too; the caller decides who may see it.
export async function loadAssetView(db: Db, ref: AssetRef, user: SessionUser): Promise<AssetView | null> {
  const { rows } = await db.query(
    `SELECT a.id, a.asset_no, a.name, a.status, a.notes, a.registered_at, a.updated_at, a.version, a.deleted_at,
            ST_Y(a.location) AS latitude, ST_X(a.location) AS longitude,
            c.id AS cat_id, c.name_ar AS cat_ar, c.name_en AS cat_en,
            cb.id AS cb_id, cb.full_name AS cb_name, ub.id AS ub_id, ub.full_name AS ub_name,
            db.id AS db_id, db.full_name AS db_name
       FROM asset a
       JOIN category c ON c.id = a.category_id
       JOIN app_user cb ON cb.id = a.created_by
       LEFT JOIN app_user ub ON ub.id = a.updated_by
       LEFT JOIN app_user db ON db.id = a.deleted_by
      WHERE ${ref.column} = $1`,
    [ref.value],
  );
  const r = rows[0];
  if (!r) return null;
  const photos = await db.query<{ id: string; position: number; width: number; height: number; file_name: string }>(
    'SELECT id, position, width, height, file_name FROM asset_photo WHERE asset_id = $1 ORDER BY position',
    [r.id],
  );
  const deleted = r.deleted_at !== null;

  // Edit is offered only where the server would accept it: role, not deleted, and inside the geofence (US-039 AC4).
  let canEdit = !deleted && (user.role === 'admin' || user.role === 'data_entry');
  if (canEdit && isGeofenced(user)) {
    canEdit = (await boundariesLoaded(db)) && (await isInsideUserDistricts(db, user.id, r.longitude, r.latitude));
  }

  const view: AssetView = {
    id: Number(r.id),
    asset_no: r.asset_no,
    name: r.name,
    category: { id: Number(r.cat_id), name_ar: r.cat_ar, name_en: r.cat_en },
    status: r.status,
    latitude: r.latitude,
    longitude: r.longitude,
    notes: r.notes,
    registered_at: r.registered_at,
    created_by: person(r.cb_id, r.cb_name)!,
    updated_by: person(r.ub_id, r.ub_name),
    updated_at: r.updated_at,
    version: r.version,
    district: await placeAt(db, 'district', r.id),
    municipality: await placeAt(db, 'municipality', r.id),
    photos: photos.rows.map((p) => ({ id: Number(p.id), position: p.position, width: p.width, height: p.height, url: `/api/photos/${p.file_name}` })),
    deleted,
    can_edit: canEdit,
  };
  if (deleted && user.role === 'admin') {
    view.deleted_at = r.deleted_at;
    view.deleted_by = person(r.db_id, r.db_name)!;
  }
  return view;
}
