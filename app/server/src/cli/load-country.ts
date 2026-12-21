import pg from 'pg';
import { COUNTRY_FILE, loadCountry } from '../modules/country/country';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set (copy app/.env.example to app/.env)');
  process.exit(1);
}

// Loads the bundled Kingdom boundary when it is missing or the file changed. Run as the database owner.
const pool = new pg.Pool({ connectionString: url, max: 1 });
try {
  const r = await loadCountry(pool);
  console.log(r.loaded ? `Country boundary loaded${r.repaired ? ' (repaired with ST_MakeValid)' : ''} from ${COUNTRY_FILE}` : 'Country boundary is up to date');
} catch (err) {
  console.error(`Country boundary load failed: ${(err as Error).message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
