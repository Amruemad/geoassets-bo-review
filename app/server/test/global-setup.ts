import { migrate } from '../src/migrate';
import { loadTestEnv } from './test-env';

// Applies pending migrations to geoassets_test before the suite (idempotent).
export default async function setup(): Promise<void> {
  try {
    const env = loadTestEnv();
    await migrate(env.DATABASE_URL, undefined, { appDbPassword: env.APP_DB_PASSWORD });
  } catch (err) {
    throw new Error(
      `Test database is not ready: ${(err as Error).message}. Run "npm run db:reset:test" from app/ first.`,
    );
  }
}
