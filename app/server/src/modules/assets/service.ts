import type pg from 'pg';
import { inTransaction } from '../../core/db';
import { AppError, validationError, type FieldError } from '../../core/errors';
import type { Lang } from '../../core/messages';
import type { SessionUser } from '../../core/session';
import { recordHistory, type Changes } from '../history/write';
import { processPhoto, type ProcessedPhoto } from '../photos/process';
import { removePhotoFiles, savePhotoFile } from '../photos/store';
import type { WriteForm } from './form';
import { findNearby, type NearbyAsset } from './nearby';
import { checkPlace } from './place';
import { parseWrite, type AssetValues, type WriteInput } from './rules';
import { loadAssetView, parseRef, type AssetView } from './view';

type Db = pg.PoolClient;

const MAX_PHOTOS = 3;

// CSV import runs the same create code as the form (BR-015) in "import mode": a row with no photo is allowed (D-034),
// an exact duplicate is skipped, a nearby asset is reported instead of asking for a confirmation, and the history
// action is "import". Everything else (the fields, the province, the geofence, the photos) is the form's code.
export interface ImportMode {
  /** The asset number of an exact duplicate of these values (US-035), or null. Runs after the place checks, before the photos. */
  findDuplicate(db: Db, values: AssetValues): Promise<string | null>;
}

export type ImportOutcome =
  | { kind: 'saved'; assetNo: string; nearby: NearbyAsset[] }
  | { kind: 'duplicate'; assetNo: string };

export type WriteResult =
  | { kind: 'saved'; asset: AssetView; changed: boolean }
  | { kind: 'nearby'; nearby: NearbyAsset[] };

// Step 1 of the check order (D-032): field rules, plus "the category exists". Returns the category's nearby distance.
async function checkFields(db: Db, input: WriteInput, errors: FieldError[], extra: FieldError[] = []): Promise<number> {
  const all = [...errors, ...extra];
  let radius = 10;
  if (input.values.category_id !== null) {
    const c = await db.query<{ nearby_distance_m: number }>('SELECT nearby_distance_m FROM category WHERE id = $1', [input.values.category_id]);
    if (c.rows[0]) radius = c.rows[0].nearby_distance_m;
    else all.push({ field: 'category_id', code: 'msg.required' });
  }
  if (all.length > 0) throw validationError(all);
  return radius;
}

// Step 4: 1 to 3 photos in total (kept + new), each a JPG or PNG of at most 10 MB. Returns the processed new photos.
async function checkPhotos(form: WriteForm, keptCount: number, photoOptional = false): Promise<ProcessedPhoto[]> {
  const total = keptCount + form.photos.length;
  if (form.tooManyPhotos || total > MAX_PHOTOS) throw new AppError(422, 'msg.photo_max', { field: 'photos' });
  if (total === 0 && !photoOptional) throw new AppError(422, 'msg.photo_required', { field: 'photos' });
  const out: ProcessedPhoto[] = [];
  for (const p of form.photos) {
    if (p.missing !== undefined) throw new AppError(422, 'msg.import_photo_missing', { params: { file: p.missing } });
    if (p.tooLarge || !p.data) throw new AppError(422, 'msg.photo_size', { field: 'photos' });
    const done = await processPhoto(p.data);
    if (!done) throw new AppError(422, 'msg.photo_type', { field: 'photos' });
    out.push(done);
  }
  return out;
}

// Writes the new photo files and their rows; returns the stored file names.
async function storePhotos(db: Db, assetId: number, photos: ProcessedPhoto[], taken: number[], written: string[]): Promise<string[]> {
  const free = [1, 2, 3].filter((n) => !taken.includes(n));
  const names: string[] = [];
  for (const [i, p] of photos.entries()) {
    const file = await savePhotoFile(p.data);
    written.push(file);
    names.push(file);
    await db.query(
      'INSERT INTO asset_photo (asset_id, file_name, width, height, bytes, position) VALUES ($1, $2, $3, $4, $5, $6)',
      [assetId, file, p.width, p.height, p.data.length, free[i]],
    );
  }
  return names;
}

const point = (lng: number, lat: number) => ({ lng, lat });

export async function createAsset(pool: pg.Pool, user: SessionUser, lang: Lang, form: WriteForm): Promise<WriteResult>;
export async function createAsset(pool: pg.Pool, user: SessionUser, lang: Lang, form: WriteForm, mode: ImportMode): Promise<ImportOutcome>;
export async function createAsset(
  pool: pg.Pool,
  user: SessionUser,
  lang: Lang,
  form: WriteForm,
  mode?: ImportMode,
): Promise<WriteResult | ImportOutcome> {
  const { input, errors } = parseWrite(form.fields);
  const v = input.values;
  const written: string[] = [];
  const outcome = await inTransaction(pool, async (db) => {
    const radius = await checkFields(db, input, errors);
    await checkPlace(db, user, lang, point(v.lng!, v.lat!));
    if (mode) {
      const duplicateOf = await mode.findDuplicate(db, v);
      if (duplicateOf !== null) return { kind: 'duplicate', assetNo: duplicateOf } as const;
    }
    const photos = await checkPhotos(form, 0, mode !== undefined);
    const nearby = await findNearby(db, { categoryId: v.category_id!, lng: v.lng!, lat: v.lat!, radiusM: radius, excludeId: null });
    if (nearby.length > 0 && !input.confirmNearby && !mode) return { kind: 'nearby', nearby } as const;

    try {
      const ins = await db.query<{ id: string; asset_no: string }>(
        `INSERT INTO asset (name, category_id, status, location, notes, created_by)
         VALUES ($1, $2, $3, ST_SetSRID(ST_MakePoint($4, $5), 4326), $6, $7) RETURNING id, asset_no`,
        [v.name, v.category_id, v.status, v.lng, v.lat, v.notes, user.id],
      );
      const id = Number(ins.rows[0]!.id);
      const assetNo = ins.rows[0]!.asset_no;
      const files = await storePhotos(db, id, photos, [], written);
      await recordHistory(db, {
        assetId: id,
        userId: user.id,
        action: mode ? 'import' : 'create',
        changes: {
          name: { old: null, new: v.name },
          category_id: { old: null, new: v.category_id },
          status: { old: null, new: v.status },
          notes: { old: null, new: v.notes },
          latitude: { old: null, new: v.lat },
          longitude: { old: null, new: v.lng },
          photos_added: files,
        },
        // An import never asks for a confirmation, so its history does not claim one.
        nearbyConfirmed: mode ? null : nearby.map((n) => n.asset_no),
      });
      return { kind: 'done', id, assetNo, nearby } as const;
    } catch (err) {
      await removePhotoFiles(written);
      throw err;
    }
  });
  if (outcome.kind === 'duplicate') return outcome;
  if (outcome.kind === 'nearby') return { kind: 'nearby', nearby: outcome.nearby };
  if (mode) return { kind: 'saved', assetNo: outcome.assetNo, nearby: outcome.nearby };
  return { kind: 'saved', asset: (await loadAssetView(pool, { column: 'a.id', value: outcome.id }, user))!, changed: true };
}

interface Current extends AssetValues {
  id: number;
  version: number;
}

export async function updateAsset(pool: pg.Pool, user: SessionUser, lang: Lang, rawRef: string, form: WriteForm): Promise<WriteResult> {
  const ref = parseRef(rawRef);
  const written: string[] = [];
  let removedFiles: string[] = [];
  const outcome = await inTransaction(pool, async (db) => {
    const found = await db.query(
      `SELECT a.id, a.name, a.category_id, a.status, a.notes, a.version, ST_Y(a.location) AS lat, ST_X(a.location) AS lng
         FROM asset a WHERE ${ref.column} = $1 AND a.deleted_at IS NULL FOR UPDATE`,
      [ref.value],
    );
    const row = found.rows[0];
    if (!row) throw new AppError(404, 'msg.not_found');
    const cur: Current = { ...row, id: Number(row.id), category_id: Number(row.category_id) };

    const { input, errors } = parseWrite(form.fields, cur);
    const radius = await checkFields(db, input, errors, input.version === null ? [{ field: 'version', code: 'msg.required' }] : []);
    if (input.version !== cur.version) throw new AppError(409, 'msg.edit_conflict');
    const v = input.values;
    await checkPlace(db, user, lang, point(v.lng!, v.lat!), point(cur.lng!, cur.lat!));

    const existing = (await db.query<{ id: string; file_name: string; position: number }>(
      'SELECT id, file_name, position FROM asset_photo WHERE asset_id = $1 ORDER BY position', [cur.id])).rows;
    const kept = input.keepPhotos === null ? existing : existing.filter((p) => input.keepPhotos!.includes(Number(p.id)));
    const removed = existing.filter((p) => !kept.includes(p));
    const photos = await checkPhotos(form, kept.length);

    const changes: Changes = {};
    const diff = (field: string, from: unknown, to: unknown) => {
      if (from !== to) changes[field] = { old: from, new: to };
    };
    diff('name', cur.name, v.name);
    diff('category_id', cur.category_id, v.category_id);
    diff('status', cur.status, v.status);
    diff('notes', cur.notes, v.notes);
    diff('latitude', cur.lat, v.lat);
    diff('longitude', cur.lng, v.lng);
    const moved = 'latitude' in changes || 'longitude' in changes;
    const categoryChanged = 'category_id' in changes;

    // Nearby runs only when the place or the category changed (US-014 AC3, AC5), and never counts the asset itself.
    let nearby: NearbyAsset[] = [];
    if (moved || categoryChanged) {
      nearby = await findNearby(db, { categoryId: v.category_id!, lng: v.lng!, lat: v.lat!, radiusM: radius, excludeId: cur.id });
      if (nearby.length > 0 && !input.confirmNearby) return { kind: 'nearby', nearby } as const;
    }

    if (Object.keys(changes).length === 0 && photos.length === 0 && removed.length === 0) return { kind: 'done', id: cur.id, changed: false } as const;

    try {
      const updated = await db.query(
        `UPDATE asset SET name = $2, category_id = $3, status = $4, notes = $5,
                location = ST_SetSRID(ST_MakePoint($6, $7), 4326), updated_by = $8, updated_at = now(), version = version + 1
          WHERE id = $1 AND version = $9 AND deleted_at IS NULL`,
        [cur.id, v.name, v.category_id, v.status, v.notes, v.lng, v.lat, user.id, cur.version],
      );
      if (updated.rowCount !== 1) throw new AppError(409, 'msg.edit_conflict');
      if (removed.length > 0) {
        await db.query('DELETE FROM asset_photo WHERE id = ANY($1::bigint[])', [removed.map((p) => p.id)]);
        changes.photos_removed = removed.map((p) => p.file_name);
      }
      const added = await storePhotos(db, cur.id, photos, kept.map((p) => p.position), written);
      if (added.length > 0) changes.photos_added = added;
      await recordHistory(db, {
        assetId: cur.id,
        userId: user.id,
        action: 'edit',
        changes,
        nearbyConfirmed: nearby.map((n) => n.asset_no),
      });
      removedFiles = removed.map((p) => p.file_name);
      return { kind: 'done', id: cur.id, changed: true } as const;
    } catch (err) {
      await removePhotoFiles(written);
      throw err;
    }
  });
  if (outcome.kind === 'nearby') return { kind: 'nearby', nearby: outcome.nearby };
  await removePhotoFiles(removedFiles);
  return { kind: 'saved', asset: (await loadAssetView(pool, { column: 'a.id', value: outcome.id }, user))!, changed: outcome.changed };
}

// Soft delete (US-015) and restore (US-045): admin only (checked by the route). The record, photos and history stay.
export async function setDeleted(pool: pg.Pool, user: SessionUser, rawRef: string, deleted: boolean): Promise<AssetView> {
  const ref = parseRef(rawRef);
  const id = await inTransaction(pool, async (db) => {
    const found = await db.query<{ id: string }>(
      `SELECT a.id FROM asset a WHERE ${ref.column} = $1 AND (a.deleted_at IS NOT NULL) = $2::boolean FOR UPDATE`,
      [ref.value, !deleted],
    );
    if (!found.rows[0]) throw new AppError(404, 'msg.not_found');
    const assetId = Number(found.rows[0].id);
    await db.query(
      deleted
        ? 'UPDATE asset SET deleted_at = now(), deleted_by = $2 WHERE id = $1'
        : 'UPDATE asset SET deleted_at = NULL, deleted_by = NULL WHERE id = $1',
      deleted ? [assetId, user.id] : [assetId],
    );
    await recordHistory(db, { assetId, userId: user.id, action: deleted ? 'delete' : 'restore' });
    return assetId;
  });
  return (await loadAssetView(pool, { column: 'a.id', value: id }, user))!;
}
