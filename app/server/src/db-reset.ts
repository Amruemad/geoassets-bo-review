import pg from 'pg';
import { migrate } from './migrate';
import { loadCountry } from './modules/country/country';

export const TEST_DB_NAME = 'geoassets_test';

// D-070: the test database is reset from the command line only, and only when NODE_ENV=test.
// Returns the maintenance URL (database "postgres") used to drop and create the test database.
export function assertResetAllowed(env: NodeJS.ProcessEnv): string {
  if (env.NODE_ENV !== 'test') {
    throw new Error('db:reset:test refuses to run unless NODE_ENV=test');
  }
  if (!env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  const url = new URL(env.DATABASE_URL);
  if (url.pathname !== `/${TEST_DB_NAME}`) {
    throw new Error(`db:reset:test only resets the ${TEST_DB_NAME} database, not "${url.pathname.slice(1)}"`);
  }
  url.pathname = '/postgres';
  return url.toString();
}

export async function resetTestDatabase(env: NodeJS.ProcessEnv): Promise<string[]> {
  const adminUrl = assertResetAllowed(env);
  const admin = new pg.Client({ connectionString: adminUrl });
  await admin.connect();
  try {
    await admin.query(`DROP DATABASE IF EXISTS ${TEST_DB_NAME} WITH (FORCE)`);
    await admin.query(`CREATE DATABASE ${TEST_DB_NAME}`);
  } finally {
    await admin.end();
  }
  const applied = await migrate(env.DATABASE_URL!, undefined, { appDbPassword: env.APP_DB_PASSWORD });
  const pool = new pg.Pool({ connectionString: env.DATABASE_URL, max: 1 });
  try {
    await loadCountry(pool);
  } finally {
    await pool.end();
  }
  return applied;
}
