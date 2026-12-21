import pg from 'pg';
import { migrate } from '../migrate';
import { loadCountry } from '../modules/country/country';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set (copy app/.env.example to app/.env)');
  process.exit(1);
}

const applied = await migrate(url, undefined, { appDbPassword: process.env.APP_DB_PASSWORD, onNotice: (m) => console.log(m) });
console.log(applied.length ? `Applied: ${applied.join(', ')}` : 'Database is up to date');

// The Kingdom boundary is bundled with the app: load it when it is missing or the file changed (same owner connection).
const pool = new pg.Pool({ connectionString: url, max: 1 });
try {
  const r = await loadCountry(pool);
  console.log(r.loaded ? 'Country boundary loaded' : 'Country boundary is up to date');
} finally {
  await pool.end();
}
