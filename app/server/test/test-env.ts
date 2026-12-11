import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { fileURLToPath } from 'node:url';

export const TEST_ENV_FILE = fileURLToPath(new URL('../../.env.test', import.meta.url));

// Tests only ever run against geoassets_test (D-070). Refuses anything else, so the
// development database can never be touched by the test suite.
export function loadTestEnv(): Record<string, string> & { DATABASE_URL: string } {
  if (!existsSync(TEST_ENV_FILE)) {
    throw new Error(
      `Missing ${TEST_ENV_FILE}. Copy app/.env.example and set DATABASE_URL to the geoassets_test database (see app/README.md).`,
    );
  }
  const env = parseEnv(readFileSync(TEST_ENV_FILE, 'utf8'));
  const databaseUrl = env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL is missing from .env.test');
  if (new URL(databaseUrl).pathname !== '/geoassets_test') {
    throw new Error('.env.test DATABASE_URL must point to the geoassets_test database');
  }
  return { ...env, DATABASE_URL: databaseUrl, NODE_ENV: 'test' };
}
