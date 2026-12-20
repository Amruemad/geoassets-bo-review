import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { APP_DB_ROLE } from './config';

export const MIGRATIONS_DIR = fileURLToPath(new URL('../migrations/', import.meta.url));

export interface MigrateOptions {
  /** When set, the app role geo_app gets LOGIN and this password (D-086). Never logged. */
  appDbPassword?: string;
  /** Receives each NOTICE a migration raises (for example the users it converted), so the command can print it. */
  onNotice?: (message: string) => void;
}

// Applies every migrations/NNN_*.sql file that is not yet recorded, in file-name order.
// Each file runs in its own transaction. Returns the names applied in this run.
// Runs as the database owner. Then, if appDbPassword is given, lets geo_app log in with it.
export async function migrate(
  connectionString: string,
  dir: string = MIGRATIONS_DIR,
  options: MigrateOptions = {},
): Promise<string[]> {
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await client.query(
      'CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())',
    );
    // Only the migration files' own notices are forwarded, not the "already exists, skipping" of the line above.
    if (options.onNotice) client.on('notice', (n) => options.onNotice!(n.message ?? ''));
    const files = (await readdir(dir)).filter((f) => /^\d{3}_.+\.sql$/.test(f)).sort();
    const applied: string[] = [];
    for (const file of files) {
      const done = await client.query('SELECT 1 FROM schema_migrations WHERE name = $1', [file]);
      if (done.rowCount) continue;
      const sql = await readFile(`${dir}${file}`, 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        throw new Error(`Migration ${file} failed: ${(err as Error).message}`);
      }
      applied.push(file);
    }
    if (options.appDbPassword) {
      // ALTER ROLE cannot take a bind parameter, so the server quotes the literal (%L).
      const { rows } = await client.query<{ stmt: string }>(
        "SELECT format('ALTER ROLE %I LOGIN PASSWORD %L', $1::text, $2::text) AS stmt",
        [APP_DB_ROLE, options.appDbPassword],
      );
      await client.query(rows[0]!.stmt);
    }
    return applied;
  } finally {
    await client.end();
  }
}
