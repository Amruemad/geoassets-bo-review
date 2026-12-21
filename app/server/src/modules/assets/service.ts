import type { FastifyBaseLogger } from 'fastify';
import type pg from 'pg';
import { inTransaction } from '../../core/db';
import { AppError, validationError, type FieldError } from '../../core/errors';
import type { Lang } from '../../core/messages';
import type { SessionUser } from '../../core/session';
import { processPhoto, type ProcessedPhoto } from '../photos/process';
import { removePhotoFiles, savePhotoFile } from '../photos/store';
import type { WriteForm } from './form';
import { findNearby, type NearbyAsset } from './nearby';
import { checkPlace } from './place';
import { parseWrite, type AssetValues, type WriteInput } from './rules';
import { loadAssetView, parseRef, type AssetView } from './view';

type Db = pg.PoolClient;

export const MAX_PHOTOS = 1;
export const FIXED_NEARBY_RADIUS_M = 10;

export type WriteResult =
  | { kind: 'saved'; asset: AssetView; changed: boolean }
  | { kind: 'nearby'; nearby: NearbyAsset[] };

// Step 1 of the check order (D-032): field rules, plus "the category exists".
// V2-T5: nearby radius is fixed at 10 m (never reads category.nearby_distance_m).
async function checkFields(db: Db, input: WriteInput, errors: FieldError[], extra: FieldError[] = []): Promise<void> {
  const all = [...errors, ...extra];
  if (input.values.category_id !== null) {
    const c = await db.query('SELECT 1 FROM category WHERE id = $1', [input.values.category_id]);
    if (c.rowCount === 0) all.push({ field: 'category_id', code: 'msg.required' });
  }
  if (all.length > 0) throw validationError(all);
}

// Step 4: exactly 1 photo in total (kept + new), JPG or PNG of at most 5 MB. Returns the processed new photos.
async function checkPhotos(form: WriteForm, keptCount: number): Promise<ProcessedPhoto[]> {
  const total = keptCount + form.photos.length;
  if (form.tooManyPhotos || total > MAX_PHOTOS) throw new AppError(422, 'msg.photo_max', { field: 'photos' });
  if (total === 0) throw new AppError(422, 'msg.photo_required', { field: 'photos' });
  const out: ProcessedPhoto[] = [];
  for (const p of form.photos) {
    if (p.tooLarge || !p.data) throw new AppError(422, 'msg.photo_size', { field: 'photos' });
    const done = await processPhoto(p.data);
    if (!done) throw new AppError(422, 'msg.photo_type', { field: 'photos' });
    out.push(done);
  }
  return out;
}

// Writes processed photos to disk via atomic temp+rename BEFORE the database transaction (V2-T5, F2).
async function writePhotosBeforeTx(photos: ProcessedPhoto[]): Promise<{ file: string; photo: ProcessedPhoto }[]> {
  const written: { file: string; photo: ProcessedPhoto }[] = [];
  try {
    for (const photo of photos) {
      const file = await savePhotoFile(photo.data);
      written.push({ file, photo });
    }
    return written;
  } catch (err) {
    await removePhotoFiles(written.map((w) => w.file));
    throw err;
  }
}

async function insertPhotoRows(
  db: Db,
  assetId: number,
  written: { file: string; photo: ProcessedPhoto }[],
): Promise<void> {
  for (const w of written) {
    await db.query(
      'INSERT INTO asset_photo (asset_id, file_name, width, height, bytes, position) VALUES ($1, $2, $3, $4, $5, 1)',
      [assetId, w.file, w.photo.width, w.photo.height, w.photo.data.length],
    );
  }
}

async function findByRequestId(pool: pg.Pool, userId: number, requestId: string): Promise<number | null> {
  const { rows } = await pool.query<{ id: string }>(
    'SELECT id FROM asset WHERE created_by = $1 AND request_id = $2',
    [userId, requestId],
  );
  return rows[0] ? Number(rows[0].id) : null;
}

const point = (lng: number, lat: number) => ({ lng, lat });

export async function createAsset(
  pool: pg.Pool,
  user: SessionUser,
  _lang: Lang,
  form: WriteForm,
  log?: Pick<FastifyBaseLogger, 'warn'>,
): Promise<WriteResult> {
  const { input, errors } = parseWrite(form.fields);
  const v = input.values;

  // Idempotent create (correction 4): if this user already saved an asset with this request_id, return it immediately.
  if (input.requestId) {
    const existingId = await findByRequestId(pool, user.id, input.requestId);
    if (existingId !== null) {
      const existing = await loadAssetView(pool, { column: 'a.id', value: existingId }, user);
      if (!existing) throw new AppError(404, 'msg.not_found');
      return { kind: 'saved', asset: existing, changed: false };
    }
  }

  // Validate fields, Kingdom boundary, photos, and nearby BEFORE writing any photo file to disk.
  const precheck = await inTransaction(pool, async (db) => {
    await checkFields(db, input, errors);
    await checkPlace(db, point(v.lng!, v.lat!));
    const photos = await checkPhotos(form, 0);
    const nearby = await findNearby(db, {
      categoryId: v.category_id!,
      lng: v.lng!,
      lat: v.lat!,
      radiusM: FIXED_NEARBY_RADIUS_M,
      excludeId: null,
    });
    if (nearby.length > 0 && !input.confirmNearby) return { kind: 'nearby', nearby } as const;
    return { kind: 'ok', photos } as const;
  });
  if (precheck.kind === 'nearby') {
    if (input.requestId) {
      const winnerId = await findByRequestId(pool, user.id, input.requestId);
      if (winnerId !== null) {
        const winner = await loadAssetView(pool, { column: 'a.id', value: winnerId }, user);
        if (winner) return { kind: 'saved', asset: winner, changed: false };
      }
    }
    return { kind: 'nearby', nearby: precheck.nearby };
  }

  // Write the new unique photo file BEFORE opening the saving transaction (F2 photo consistency).
  const written = await writePhotosBeforeTx(precheck.photos);
  try {
    const outcome = await inTransaction(pool, async (db) => {
      // Re-check idempotency key inside the committing transaction in case another identical request just committed.
      if (input.requestId) {
        const dup = await db.query<{ id: string }>(
          'SELECT id FROM asset WHERE created_by = $1 AND request_id = $2',
          [user.id, input.requestId],
        );
        if (dup.rows[0]) return { kind: 'duplicate', id: Number(dup.rows[0].id) } as const;
      }
      // Re-run nearby inside the committing transaction so a concurrent nearby insert asks again.
      const nearby = await findNearby(db, {
        categoryId: v.category_id!,
        lng: v.lng!,
        lat: v.lat!,
        radiusM: FIXED_NEARBY_RADIUS_M,
        excludeId: null,
      });
      if (nearby.length > 0 && !input.confirmNearby) return { kind: 'nearby', nearby } as const;

      const ins = await db.query<{ id: string }>(
        `INSERT INTO asset (name, category_id, status, location, notes, created_by, request_id)
         VALUES ($1, $2, $3, ST_SetSRID(ST_MakePoint($4, $5), 4326), $6, $7, $8) RETURNING id`,
        [v.name, v.category_id, v.status, v.lng, v.lat, v.notes, user.id, input.requestId],
      );
      const id = Number(ins.rows[0]!.id);
      await insertPhotoRows(db, id, written);
      return { kind: 'done', id } as const;
    });

    if (outcome.kind === 'duplicate') {
      await removePhotoFiles(written.map((w) => w.file), log);
      const winner = await loadAssetView(pool, { column: 'a.id', value: outcome.id }, user);
      return { kind: 'saved', asset: winner!, changed: false };
    }
    if (outcome.kind === 'nearby') {
      await removePhotoFiles(written.map((w) => w.file), log);
      // If an identical request committed concurrently while we ran findNearby, return that winning asset.
      if (input.requestId) {
        const winnerId = await findByRequestId(pool, user.id, input.requestId);
        if (winnerId !== null) {
          const winner = await loadAssetView(pool, { column: 'a.id', value: winnerId }, user);
          if (winner) return { kind: 'saved', asset: winner, changed: false };
        }
      }
      return { kind: 'nearby', nearby: outcome.nearby };
    }
    return { kind: 'saved', asset: (await loadAssetView(pool, { column: 'a.id', value: outcome.id }, user))!, changed: true };
  } catch (err) {
    // Any failure before commit: clean up the newly written file(s).
    await removePhotoFiles(written.map((w) => w.file), log);
    const pgErr = err as { code?: string; constraint?: string };
    // Concurrent duplicate create with the same (created_by, request_id): return the winning asset.
    if (input.requestId && pgErr.code === '23505' && pgErr.constraint === 'asset_created_by_request_id_uq') {
      const winnerId = await findByRequestId(pool, user.id, input.requestId);
      if (winnerId !== null) {
        const winner = await loadAssetView(pool, { column: 'a.id', value: winnerId }, user);
        if (winner) return { kind: 'saved', asset: winner, changed: false };
      }
    }
    throw err;
  }
}

interface Current extends AssetValues {
  id: number;
  version: number;
}

export async function updateAsset(
  pool: pg.Pool,
  user: SessionUser,
  _lang: Lang,
  rawRef: string,
  form: WriteForm,
  log?: Pick<FastifyBaseLogger, 'warn'>,
): Promise<WriteResult> {
  const ref = parseRef(rawRef);

  // Pre-validate fields, version, Kingdom, photos, and nearby BEFORE writing any photo file to disk.
  const precheck = await inTransaction(pool, async (db) => {
    const found = await db.query(
      `SELECT a.id, a.name, a.category_id, a.status, a.notes, a.version, ST_Y(a.location) AS lat, ST_X(a.location) AS lng
         FROM asset a WHERE ${ref.column} = $1 AND a.deleted_at IS NULL`,
      [ref.value],
    );
    const row = found.rows[0];
    if (!row) throw new AppError(404, 'msg.not_found');
    const cur: Current = { ...row, id: Number(row.id), category_id: Number(row.category_id) };

    const { input, errors } = parseWrite(form.fields, cur);
    await checkFields(db, input, errors, input.version === null ? [{ field: 'version', code: 'msg.required' }] : []);
    if (input.version !== cur.version) throw new AppError(409, 'msg.edit_conflict');
    const v = input.values;
    await checkPlace(db, point(v.lng!, v.lat!));

    const existing = (await db.query<{ id: string; file_name: string; position: number }>(
      'SELECT id, file_name, position FROM asset_photo WHERE asset_id = $1 ORDER BY position',
      [cur.id],
    )).rows;
    const kept = input.keepPhotos === null ? existing : existing.filter((p) => input.keepPhotos!.includes(Number(p.id)));
    const photos = await checkPhotos(form, kept.length);
    const moved = cur.lat !== v.lat || cur.lng !== v.lng;
    const categoryChanged = cur.category_id !== v.category_id;
    if (moved || categoryChanged) {
      const nearby = await findNearby(db, {
        categoryId: v.category_id!,
        lng: v.lng!,
        lat: v.lat!,
        radiusM: FIXED_NEARBY_RADIUS_M,
        excludeId: cur.id,
      });
      if (nearby.length > 0 && !input.confirmNearby) return { kind: 'nearby', nearby } as const;
    }
    return { kind: 'ok', photos } as const;
  });
  if (precheck.kind === 'nearby') return { kind: 'nearby', nearby: precheck.nearby };

  // Write the replacement photo file BEFORE opening the committing transaction (old file stays untouched until commit).
  const written = await writePhotosBeforeTx(precheck.photos);
  let removedFiles: string[] = [];
  try {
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
      await checkFields(db, input, errors, input.version === null ? [{ field: 'version', code: 'msg.required' }] : []);
      if (input.version !== cur.version) throw new AppError(409, 'msg.edit_conflict');
      const v = input.values;
      await checkPlace(db, point(v.lng!, v.lat!));

      const existing = (await db.query<{ id: string; file_name: string; position: number }>(
        'SELECT id, file_name, position FROM asset_photo WHERE asset_id = $1 ORDER BY position',
        [cur.id],
      )).rows;
      const kept = input.keepPhotos === null ? existing : existing.filter((p) => input.keepPhotos!.includes(Number(p.id)));
      const removed = existing.filter((p) => !kept.includes(p));
      if (kept.length + written.length > MAX_PHOTOS) throw new AppError(422, 'msg.photo_max', { field: 'photos' });
      if (kept.length + written.length === 0) throw new AppError(422, 'msg.photo_required', { field: 'photos' });

      const changedFields = new Set<string>();
      const diff = (field: string, from: unknown, to: unknown) => {
        if (from !== to) changedFields.add(field);
      };
      diff('name', cur.name, v.name);
      diff('category_id', cur.category_id, v.category_id);
      diff('status', cur.status, v.status);
      diff('notes', cur.notes, v.notes);
      diff('latitude', cur.lat, v.lat);
      diff('longitude', cur.lng, v.lng);
      const moved = changedFields.has('latitude') || changedFields.has('longitude');
      const categoryChanged = changedFields.has('category_id');

      if (moved || categoryChanged) {
        const nearby = await findNearby(db, {
          categoryId: v.category_id!,
          lng: v.lng!,
          lat: v.lat!,
          radiusM: FIXED_NEARBY_RADIUS_M,
          excludeId: cur.id,
        });
        if (nearby.length > 0 && !input.confirmNearby) return { kind: 'nearby', nearby } as const;
      }

      if (changedFields.size === 0 && written.length === 0 && removed.length === 0) {
        return { kind: 'done', id: cur.id, changed: false } as const;
      }

      const updated = await db.query(
        `UPDATE asset SET name = $2, category_id = $3, status = $4, notes = $5,
                location = ST_SetSRID(ST_MakePoint($6, $7), 4326), updated_by = $8, updated_at = now(), version = version + 1
          WHERE id = $1 AND version = $9 AND deleted_at IS NULL`,
        [cur.id, v.name, v.category_id, v.status, v.notes, v.lng, v.lat, user.id, cur.version],
      );
      if (updated.rowCount !== 1) throw new AppError(409, 'msg.edit_conflict');
      if (removed.length > 0) {
        await db.query('DELETE FROM asset_photo WHERE id = ANY($1::bigint[])', [removed.map((p) => p.id)]);
      }
      await insertPhotoRows(db, cur.id, written);
      removedFiles = removed.map((p) => p.file_name);
      return { kind: 'done', id: cur.id, changed: true } as const;
    });

    if (outcome.kind === 'nearby') {
      await removePhotoFiles(written.map((w) => w.file), log);
      return { kind: 'nearby', nearby: outcome.nearby };
    }
    // Commit succeeded: delete old photo file(s) best-effort (failures logged and swept later).
    await removePhotoFiles(removedFiles, log);
    return { kind: 'saved', asset: (await loadAssetView(pool, { column: 'a.id', value: outcome.id }, user))!, changed: outcome.changed };
  } catch (err) {
    // Commit failed: remove newly written file(s); old photo file(s) and rows remain untouched.
    await removePhotoFiles(written.map((w) => w.file), log);
    throw err;
  }
}

// Soft delete (US-015): admin only (checked by the route). The record and photos stay in the database.
export async function deleteAsset(pool: pg.Pool, user: SessionUser, rawRef: string): Promise<AssetView> {
  const ref = parseRef(rawRef);
  const id = await inTransaction(pool, async (db) => {
    const found = await db.query<{ id: string }>(
      `SELECT a.id FROM asset a WHERE ${ref.column} = $1 AND a.deleted_at IS NULL FOR UPDATE`,
      [ref.value],
    );
    if (!found.rows[0]) throw new AppError(404, 'msg.not_found');
    const assetId = Number(found.rows[0].id);
    await db.query('UPDATE asset SET deleted_at = now(), deleted_by = $2 WHERE id = $1', [assetId, user.id]);
    return assetId;
  });
  return (await loadAssetView(pool, { column: 'a.id', value: id }, user))!;
}
