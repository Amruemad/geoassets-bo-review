import { loadConfig } from '../config';
import { createPool } from '../core/db';
import { runPhotoSweep } from '../modules/photos/sweep';

// npm run photos:sweep [-- --force]: deletes unreferenced/temp files older than 1 hour and reports missing DB-referenced files.
// --force overrides the empty-DB safety guard (when asset_photo has 0 rows and photo files exist on disk).
const force = process.argv.includes('--force');
const pool = createPool(loadConfig().appDatabaseUrl);
try {
  const report = await runPhotoSweep(pool, undefined, { force });
  console.log(
    JSON.stringify({
      skipped: report.skipped,
      ...(report.reason ? { reason: report.reason } : {}),
      deletedOrphans: report.deletedOrphans.length,
      deletedTemps: report.deletedTemps.length,
      missingFiles: report.missingFiles,
      keptRecent: report.keptRecent,
    }),
  );
} finally {
  await pool.end();
}
