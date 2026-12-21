import { readdir, stat, unlink } from 'node:fs/promises';
import path from 'node:path';
import type pg from 'pg';
import type { FastifyBaseLogger } from 'fastify';
import { photoDir, PHOTO_FILE_RE, TEMP_FILE_RE } from './store';

export const SWEEP_MIN_AGE_MS = 60 * 60 * 1000; // 1 hour

export interface SweepReport {
  skipped: boolean;
  reason?: 'empty_db_with_files';
  deletedOrphans: string[];
  deletedTemps: string[];
  missingFiles: string[];
  keptRecent: number;
}

// V2-T5 (feature F2): recovery sweep for data/photos/.
// - Guard: if asset_photo is empty and photo files exist on disk, skip deletion unless force=true.
// - Deletes unreferenced photo files older than maxAgeMs (soft-deleted assets keep their photos).
// - Deletes leftover temporary files (.tmp-<uuid>) older than maxAgeMs.
// - Reports (never deletes) asset_photo rows whose file is missing on disk.
export async function runPhotoSweep(
  pool: Pick<pg.Pool, 'query'>,
  log?: Pick<FastifyBaseLogger, 'info' | 'warn'>,
  opts: { dir?: string; now?: number; maxAgeMs?: number; force?: boolean } = {},
): Promise<SweepReport> {
  const dir = opts.dir ?? photoDir();
  const now = opts.now ?? Date.now();
  const maxAgeMs = opts.maxAgeMs ?? SWEEP_MIN_AGE_MS;

  const { rows } = await pool.query<{ file_name: string }>('SELECT file_name FROM asset_photo');
  const referenced = new Set(rows.map((r) => r.file_name));

  let entries: string[] = [];
  try {
    entries = await readdir(dir);
  } catch (err) {
    if ((err as { code?: string }).code !== 'ENOENT') throw err;
  }

  const photoFileCount = entries.filter((name) => PHOTO_FILE_RE.test(name)).length;
  if (referenced.size === 0 && photoFileCount > 0 && !opts.force) {
    log?.warn(
      { event: 'photo_sweep_skipped', reason: 'empty_db_with_files', dbRows: 0, photoFiles: photoFileCount },
      'photo sweep skipped: asset_photo is empty while photo files exist on disk',
    );
    return { skipped: true, reason: 'empty_db_with_files', deletedOrphans: [], deletedTemps: [], missingFiles: [], keptRecent: 0 };
  }

  const onDisk = new Set(entries);
  const deletedOrphans: string[] = [];
  const deletedTemps: string[] = [];
  let keptRecent = 0;

  for (const name of entries) {
    const isPhoto = PHOTO_FILE_RE.test(name);
    const isTemp = TEMP_FILE_RE.test(name);
    if (!isPhoto && !isTemp) continue;
    if (isPhoto && referenced.has(name)) continue;

    const fullPath = path.join(dir, name);
    let mtimeMs: number;
    try {
      mtimeMs = (await stat(fullPath)).mtimeMs;
    } catch {
      continue;
    }
    if (now - mtimeMs < maxAgeMs) {
      keptRecent++;
      continue;
    }
    try {
      await unlink(fullPath);
      if (isTemp) deletedTemps.push(name);
      else deletedOrphans.push(name);
    } catch (err) {
      if ((err as { code?: string }).code !== 'ENOENT') {
        log?.warn({ event: 'photo_sweep_delete_failed', file: name }, 'sweep failed to delete file');
      }
    }
  }

  const missingFiles = [...referenced].filter((name) => !onDisk.has(name));

  const summary = {
    event: 'photo_sweep',
    deletedOrphans: deletedOrphans.length,
    deletedTemps: deletedTemps.length,
    missingFiles: missingFiles.length,
    keptRecent,
  };
  if (missingFiles.length > 0) log?.warn({ ...summary, missing: missingFiles }, 'photo sweep found missing files');
  else log?.info(summary, 'photo sweep completed');

  return { skipped: false, deletedOrphans, deletedTemps, missingFiles, keptRecent };
}
