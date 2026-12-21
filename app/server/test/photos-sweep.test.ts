import { randomUUID } from 'node:crypto';
import { existsSync, readdirSync, utimesSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { runPhotoSweep, SWEEP_MIN_AGE_MS } from '../src/modules/photos/sweep';
import { owner } from './helpers';
import { cleanupAll, endWorld, jpeg, photoDirForTests, PT, resetWorld, seedAsset, sendAsset, startWorld, type World } from './assets-helpers';

let w: World;
let ctx: Awaited<ReturnType<typeof startWorld>>;

beforeAll(async () => {
  ctx = await startWorld();
});
afterAll(() => endWorld(ctx.t, ctx.photos));
beforeEach(async () => {
  w = await resetWorld(ctx.t);
});

const touch = (filePath: string, ageMs: number) => {
  const t = new Date(Date.now() - ageMs);
  utimesSync(filePath, t, t);
};

describe('photo recovery sweep (V2-T5, feature F2)', () => {
  it('deletes unreferenced and temp files older than 1 hour, preserves recent and referenced files (including soft-deleted), and reports missing DB rows', async () => {
    const tmp = photoDirForTests();
    try {
      const liveAsset = await seedAsset(w.admin.id, { category_id: w.lights, point: PT.p, photos: 1 });
      const deletedAsset = await seedAsset(w.admin.id, { category_id: w.lights, point: PT.inB, photos: 1, deleted: true });
      const missingAsset = await seedAsset(w.admin.id, { category_id: w.lights, point: PT.khobar, photos: 1 });

      const liveFile = (await owner.query<{ file_name: string }>('SELECT file_name FROM asset_photo WHERE asset_id = $1', [liveAsset.id])).rows[0]!.file_name;
      const deletedFile = (await owner.query<{ file_name: string }>('SELECT file_name FROM asset_photo WHERE asset_id = $1', [deletedAsset.id])).rows[0]!.file_name;
      const missingFile = (await owner.query<{ file_name: string }>('SELECT file_name FROM asset_photo WHERE asset_id = $1', [missingAsset.id])).rows[0]!.file_name;

      // Referenced files on disk (even if older than 1 hour) MUST stay.
      for (const f of [liveFile, deletedFile]) {
        const p = path.join(tmp.dir, f);
        writeFileSync(p, 'jpg');
        touch(p, SWEEP_MIN_AGE_MS + 10_000);
      }

      // Old orphan photo file -> deleted
      const oldOrphan = `${randomUUID()}.jpg`;
      const oldOrphanPath = path.join(tmp.dir, oldOrphan);
      writeFileSync(oldOrphanPath, 'orphan');
      touch(oldOrphanPath, SWEEP_MIN_AGE_MS + 10_000);

      // Recent orphan photo file (< 1 hour) -> kept
      const recentOrphan = `${randomUUID()}.jpg`;
      const recentOrphanPath = path.join(tmp.dir, recentOrphan);
      writeFileSync(recentOrphanPath, 'recent');
      touch(recentOrphanPath, 5 * 60 * 1000);

      // Old temp file -> deleted
      const oldTemp = `.tmp-${randomUUID()}`;
      const oldTempPath = path.join(tmp.dir, oldTemp);
      writeFileSync(oldTempPath, 'tmp');
      touch(oldTempPath, SWEEP_MIN_AGE_MS + 10_000);

      // Recent temp file (< 1 hour) -> kept
      const recentTemp = `.tmp-${randomUUID()}`;
      const recentTempPath = path.join(tmp.dir, recentTemp);
      writeFileSync(recentTempPath, 'tmp-new');
      touch(recentTempPath, 5 * 60 * 1000);

      const report = await runPhotoSweep(owner, undefined, { dir: tmp.dir });

      expect(report.deletedOrphans).toEqual([oldOrphan]);
      expect(report.deletedTemps).toEqual([oldTemp]);
      expect(report.missingFiles).toContain(missingFile);
      expect(report.keptRecent).toBe(2);

      expect(existsSync(path.join(tmp.dir, liveFile))).toBe(true);
      expect(existsSync(path.join(tmp.dir, deletedFile))).toBe(true);
      expect(existsSync(oldOrphanPath)).toBe(false);
      expect(existsSync(recentOrphanPath)).toBe(true);
      expect(existsSync(oldTempPath)).toBe(false);
      expect(existsSync(recentTempPath)).toBe(true);

      // Missing row is reported, NEVER deleted.
      const stillInDb = await owner.query('SELECT 1 FROM asset_photo WHERE file_name = $1', [missingFile]);
      expect(stillInDb.rowCount).toBe(1);
    } finally {
      tmp.remove();
      await cleanupAll();
    }
  });

  it('guards against wiping a populated photo folder when asset_photo is empty, unless force=true is passed', async () => {
    const tmp = photoDirForTests();
    const warnings: Record<string, unknown>[] = [];
    const fakeLog = {
      info: () => undefined,
      warn: (obj: Record<string, unknown>) => { warnings.push(obj); },
    };
    const emptyPool = {
      query: async () => ({ rows: [] }),
    };
    try {
      const oldPhoto = `${randomUUID()}.jpg`;
      const oldPhotoPath = path.join(tmp.dir, oldPhoto);
      writeFileSync(oldPhotoPath, 'precious-photo');
      touch(oldPhotoPath, SWEEP_MIN_AGE_MS + 10_000);

      const skipped = await runPhotoSweep(emptyPool as never, fakeLog as never, { dir: tmp.dir });
      expect(skipped.skipped).toBe(true);
      expect(skipped.deletedOrphans).toEqual([]);
      expect(skipped.deletedTemps).toEqual([]);
      expect(existsSync(oldPhotoPath)).toBe(true);
      expect(warnings.some((w) => w.event === 'photo_sweep_skipped' && w.dbRows === 0 && w.photoFiles === 1)).toBe(true);

      const forced = await runPhotoSweep(emptyPool as never, fakeLog as never, { dir: tmp.dir, force: true });
      expect(forced.skipped).toBe(false);
      expect(forced.deletedOrphans).toEqual([oldPhoto]);
      expect(existsSync(oldPhotoPath)).toBe(false);
    } finally {
      tmp.remove();
    }
  });

  it('failure inside transaction during replacement leaves no new file on disk and keeps the old photo intact', async () => {
    const created = await sendAsset(w.t.app, 'POST', '/api/assets', w.c.admin, { name: 'Tx Fail Asset', category_id: w.lights, point: PT.p }, [await jpeg()]);
    expect(created.status).toBe(201);
    const asset = created.body.asset;
    const oldFile = asset.photos[0].url.split('/').pop()!;
    const beforeFiles = readdirSync(process.env.PHOTO_DIR!).sort();

    // Force a real PostgreSQL failure inside the committing transaction right before photo row insert.
    await owner.query(`
      CREATE OR REPLACE FUNCTION fail_test_photo_insert() RETURNS trigger AS $$
      BEGIN
        RAISE EXCEPTION 'simulated crash before commit';
      END;
      $$ LANGUAGE plpgsql;
      CREATE TRIGGER trg_fail_test_photo_insert
        BEFORE INSERT ON asset_photo
        FOR EACH ROW EXECUTE FUNCTION fail_test_photo_insert();
    `);
    try {
      const res = await sendAsset(w.t.app, 'PUT', `/api/assets/${asset.id}`, w.c.admin, {
        name: asset.name,
        category_id: asset.category.id,
        status: asset.status,
        version: asset.version,
        keep_photos: '',
      }, [await jpeg()]);
      expect(res.status).toBe(500);
    } finally {
      await owner.query('DROP TRIGGER IF EXISTS trg_fail_test_photo_insert ON asset_photo; DROP FUNCTION IF EXISTS fail_test_photo_insert();');
    }

    // Old photo row and file are untouched; newly written file was deleted on rollback.
    expect(existsSync(path.join(process.env.PHOTO_DIR!, oldFile))).toBe(true);
    expect(readdirSync(process.env.PHOTO_DIR!).sort()).toEqual(beforeFiles);
    const row = await owner.query('SELECT file_name FROM asset_photo WHERE asset_id = $1', [asset.id]);
    expect(row.rows[0].file_name).toBe(oldFile);
  });
});
