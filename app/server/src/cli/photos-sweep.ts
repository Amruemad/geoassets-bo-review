import { loadConfig } from '../config';
import { createPool } from '../core/db';
import { runPhotoSweep } from '../modules/photos/sweep';

// npm run photos:sweep: deletes unreferenced/temp files older than 1 hour and reports missing DB-referenced files.
const pool = createPool(loadConfig().appDatabaseUrl);
try {
  const report = await runPhotoSweep(pool);
  console.log(
    JSON.stringify({
      deletedOrphans: report.deletedOrphans.length,
      deletedTemps: report.deletedTemps.length,
      missingFiles: report.missingFiles,
      keptRecent: report.keptRecent,
    }),
  );
} finally {
  await pool.end();
}
