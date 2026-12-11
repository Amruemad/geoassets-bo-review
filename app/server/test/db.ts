import pg from 'pg';
import { loadTestEnv } from './test-env';

export function testPool(): pg.Pool {
  return new pg.Pool({ connectionString: loadTestEnv().DATABASE_URL, max: 2 });
}
