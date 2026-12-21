import pg from 'pg';
import { migrate } from '../src/migrate';
import { loadCountry } from '../src/modules/country/country';
import { loadTestEnv } from './test-env';

// Applies pending migrations to geoassets_test before the suite (idempotent).
export default async function setup(): Promise<void> {
  try {
    const env = loadTestEnv();
    await migrate(env.DATABASE_URL, undefined, { appDbPassword: env.APP_DB_PASSWORD });
    const pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 1 });
    try {
      await loadCountry(pool); // once for the whole run; skipped when the stored hash matches
    } finally {
      await pool.end();
    }
  } catch (err) {
    throw new Error(
      `Test database is not ready: ${(err as Error).message}. Run "npm run db:reset:test" from app/ first.`,
    );
  }
}
