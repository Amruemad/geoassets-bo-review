import pg from 'pg';
import { BoundaryServiceError, loadBoundaries } from '../modules/boundaries/loader';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set (copy app/.env.example to app/.env)');
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: url, max: 1 });
try {
  const report = await loadBoundaries(pool);
  for (const l of report.layers) {
    console.log(`${l.layer}: service ${l.service}, loaded ${l.loaded}, merged ${l.merged}, skipped ${l.skipped}`);
  }
  for (const s of report.skipped) console.warn(`skipped ${s.layer} OBJECTID ${String(s.objectId)}: ${s.reason}`);
} catch (err) {
  if (err instanceof BoundaryServiceError) {
    console.error(`${err.message}\nThe boundaries already loaded are unchanged.`);
  } else {
    console.error(`Boundary load failed: ${(err as Error).message}`);
  }
  process.exitCode = 1;
} finally {
  await pool.end();
}
