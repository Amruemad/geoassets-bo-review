import type pg from 'pg';
import { AppError } from '../../core/errors';
import type { SessionUser } from '../../core/session';

type Db = Pick<pg.Pool, 'query'>;

export type AssetRef = { column: 'a.id'; value: number } | { column: 'a.asset_no'; value: string };

// The details URL can use the numeric id or the asset number (US-023 AC4).
export function parseRef(raw: string): AssetRef {
  if (/^\d{1,15}$/.test(raw)) return { column: 'a.id', value: Number(raw) };
  if (/^GA-\d{6,}$/i.test(raw)) return { column: 'a.asset_no', value: raw.toUpperCase() };
  throw new AppError(404, 'msg.not_found');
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
  updated_at: Date | null;
  version: number;
  photos: { id: number; position: number; width: number; height: number; url: string }[];
  deleted: boolean;
  can_edit: boolean;
}

// One asset in the shape the details page and the edit form need. Returns null when it does not exist.
// V2-T5: created_by / updated_by / deleted_by are kept in DB for integrity only and never returned to the browser.
// Legacy assets with extra photos return only the first photo (position 1).
export async function loadAssetView(db: Db, ref: AssetRef, user: SessionUser): Promise<AssetView | null> {
  const { rows } = await db.query(
    `SELECT a.id, a.asset_no, a.name, a.status, a.notes, a.registered_at, a.updated_at, a.version, a.deleted_at,
            ST_Y(a.location) AS latitude, ST_X(a.location) AS longitude,
            c.id AS cat_id, c.name_ar AS cat_ar, c.name_en AS cat_en
       FROM asset a
       JOIN category c ON c.id = a.category_id
      WHERE ${ref.column} = $1`,
    [ref.value],
  );
  const r = rows[0];
  if (!r) return null;
  const photos = await db.query<{ id: string; position: number; width: number; height: number; file_name: string }>(
    'SELECT id, position, width, height, file_name FROM asset_photo WHERE asset_id = $1 ORDER BY position LIMIT 1',
    [r.id],
  );
  const deleted = r.deleted_at !== null;

  // Edit is offered only where the server would accept it: the administrator, and the asset is not deleted.
  const canEdit = !deleted && user.role === 'admin';

  return {
    id: Number(r.id),
    asset_no: r.asset_no,
    name: r.name,
    category: { id: Number(r.cat_id), name_ar: r.cat_ar, name_en: r.cat_en },
    status: r.status,
    latitude: r.latitude,
    longitude: r.longitude,
    notes: r.notes,
    registered_at: r.registered_at,
    updated_at: r.updated_at,
    version: r.version,
    photos: photos.rows.map((p) => ({ id: Number(p.id), position: p.position, width: p.width, height: p.height, url: `/api/photos/${p.file_name}` })),
    deleted,
    can_edit: canEdit,
  };
}
