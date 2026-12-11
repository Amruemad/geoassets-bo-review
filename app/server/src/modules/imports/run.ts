import { readFile } from 'node:fs/promises';
import type { FastifyBaseLogger } from 'fastify';
import type pg from 'pg';
import { AppError, type FieldError } from '../../core/errors';
import type { Lang } from '../../core/messages';
import type { SessionUser } from '../../core/session';
import type { UploadedPhoto } from '../assets/form';
import { createAsset } from '../assets/service';
import { MAX_PHOTO_BYTES } from '../photos/process';
import type { CsvRow } from './csv';
import { importMode } from './duplicates';
import { loadLookups } from './columns';
import { photoKey, removeUpload, type StoredPhoto, type Upload } from './upload';

export type RowResultKind = 'saved' | 'saved_nearby' | 'duplicate' | 'rejected';

// One row of the report as it is stored. `reason` is a code such as "import.name_required"; the text is written
// when the report is read, in the language of the reader (US-050 AC1).
export interface StoredRow {
  row: number;
  result: RowResultKind;
  reason: string;
  params?: Record<string, string | number>;
  asset_no: string | null;
  nearby_asset_nos: string[];
  no_photo: boolean;
  name: string;
}

export interface Counts {
  saved: number;
  saved_nearby: number;
  duplicate: number;
  rejected: number;
  no_photo: number;
  unused_photos: number;
  total: number;
  processed: number;
}

const rejected = (row: CsvRow, reason: string, params?: Record<string, string | number>): StoredRow => ({
  row: row.row, result: 'rejected', reason, ...(params ? { params } : {}), asset_no: null, nearby_asset_nos: [], no_photo: false, name: row.cells.name,
});

// parseWrite names a problem by field; the import names it by the column the user filled in.
function fieldReason(errors: FieldError[], row: CsvRow): StoredRow {
  const first = errors[0]!;
  const c = row.cells;
  const byField: Record<string, string> = {
    name: first.code === 'msg.max_length' ? 'import.name_too_long' : 'import.name_required',
    notes: 'import.notes_too_long',
    category_id: c.category === '' ? 'import.category_required' : 'import.unknown_category',
    status: c.status === '' ? 'import.status_required' : 'import.unknown_status',
    latitude: 'import.invalid_latitude',
    longitude: 'import.invalid_longitude',
    location: 'import.location_required',
  };
  return rejected(row, byField[first.field] ?? 'import.row_error', first.params);
}

function errorReason(err: unknown, row: CsvRow, log: FastifyBaseLogger): StoredRow {
  if (err instanceof AppError) {
    if (err.extra.errors) return fieldReason(err.extra.errors, row);
    switch (err.code) {
      case 'msg.outside_province': return rejected(row, 'import.outside_province');
      case 'msg.geofence_blocked': return rejected(row, 'import.outside_districts', err.extra.params);
      case 'msg.import_photo_missing': return rejected(row, 'import.photo_missing', err.extra.params);
      case 'msg.photo_type': return rejected(row, 'import.photo_type');
      case 'msg.photo_size': return rejected(row, 'import.photo_size');
    }
  }
  log.error({ err: { name: (err as Error).name, message: (err as Error).message }, row: row.row }, 'import row failed');
  return rejected(row, 'import.row_error');
}

// The photos this row names, read from the upload. A name that was not uploaded becomes a "missing" marker, so that the
// form's own check order decides when it is reported (the place first, then the photos; US-049 AC8).
async function rowPhotos(row: CsvRow, index: Map<string, StoredPhoto>, named: Set<string>): Promise<UploadedPhoto[]> {
  const out: UploadedPhoto[] = [];
  for (const raw of [row.cells.photo_1, row.cells.photo_2, row.cells.photo_3]) {
    if (raw === '') continue;
    const key = photoKey(raw);
    named.add(key);
    const found = index.get(key);
    if (!found) out.push({ data: null, tooLarge: false, missing: raw });
    else if (found.size > MAX_PHOTO_BYTES || found.path === null) out.push({ data: null, tooLarge: true });
    else out.push({ data: await readFile(found.path), tooLarge: false });
  }
  return out;
}

export interface RunDeps {
  pool: pg.Pool;
  user: SessionUser;
  lang: Lang;
  jobId: number;
  rows: CsvRow[];
  upload: Upload;
  log: FastifyBaseLogger;
}

// Processes the rows one at a time, in file order, each in its own transaction through the form's create code
// (BR-015): a rejected row saves nothing, a saved row stays saved. Progress is written to the job every few rows
// so that the page can show it (US-050 AC2). Runs after the response, so no request time-out can cut it short.
export async function runImport(d: RunDeps): Promise<void> {
  const counts: Counts = { saved: 0, saved_nearby: 0, duplicate: 0, rejected: 0, no_photo: 0, unused_photos: 0, total: d.rows.length, processed: 0 };
  const results: StoredRow[] = [];
  const named = new Set<string>();
  const save = (finished: boolean, report: unknown) =>
    d.pool.query('UPDATE import_job SET counts = $2, report = $3, finished_at = CASE WHEN $4 THEN now() END WHERE id = $1', [
      d.jobId, JSON.stringify(counts), report === null ? null : JSON.stringify(report), finished,
    ]);
  try {
    const lookups = await loadLookups(d.pool);
    for (const row of d.rows) {
      const c = row.cells;
      const categoryId = lookups.category(c.category);
      const status = lookups.status(c.status);
      let result: StoredRow;
      try {
        const photos = await rowPhotos(row, d.upload.photos, named);
        const outcome = await createAsset(
          d.pool, d.user, d.lang,
          {
            fields: {
              name: c.name, category_id: categoryId === null ? '' : categoryId, status: status ?? '', notes: c.notes,
              latitude: c.latitude, longitude: c.longitude,
            },
            photos,
            tooManyPhotos: false,
          },
          importMode,
        );
        const base = { row: row.row, name: c.name, no_photo: photos.length === 0 };
        if (outcome.kind === 'duplicate') {
          result = { ...base, result: 'duplicate', reason: 'import.duplicate', asset_no: outcome.assetNo, nearby_asset_nos: [], no_photo: false };
        } else if (outcome.nearby.length > 0) {
          result = { ...base, result: 'saved_nearby', reason: 'import.saved_nearby', asset_no: outcome.assetNo, nearby_asset_nos: outcome.nearby.map((n) => n.asset_no) };
        } else {
          result = { ...base, result: 'saved', reason: base.no_photo ? 'import.no_photo' : 'import.saved', asset_no: outcome.assetNo, nearby_asset_nos: [] };
        }
      } catch (err) {
        result = errorReason(err, row, d.log);
      }
      results.push(result);
      counts[result.result]++;
      if (result.no_photo) counts.no_photo++;
      counts.processed++;
      if (counts.processed % 25 === 0) await save(false, null);
    }
    counts.unused_photos = [...d.upload.photos.keys()].filter((k) => !named.has(k)).length;
    await save(true, { rows: results });
  } catch (err) {
    d.log.error({ err: { name: (err as Error).name, message: (err as Error).message } }, 'import stopped');
    await save(true, { failed: true, rows: results }).catch(() => undefined);
  } finally {
    await removeUpload(d.upload.dir);
  }
}
