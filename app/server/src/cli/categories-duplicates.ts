import pg from 'pg';
import { findCategoryCollisions } from '../modules/categories/duplicates';

// npm run categories:duplicates: read-only report of categories that would collide under the new naming rules.
// Exit 0 = none, 1 = at least one pair (or an error). Runs in a READ ONLY transaction, so it cannot write.
const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set (copy app/.env.example to app/.env)');
  process.exit(1);
}
const pool = new pg.Pool({ connectionString: url, max: 1 });
const client = await pool.connect();
try {
  await client.query('BEGIN READ ONLY');
  const found = await findCategoryCollisions(client);
  await client.query('ROLLBACK');
  if (found.length === 0) {
    console.log('No category name collisions.');
  } else {
    for (const f of found) {
      const show = (c: typeof f.first) => `#${c.id} "${c.name_ar}" / "${c.name_en}"`;
      console.log(`${f.field}: ${show(f.first)}  collides with  ${show(f.second)}`);
    }
    console.log(`${found.length} collision(s). Fix the names before the correction release.`);
    process.exitCode = 1;
  }
} catch (err) {
  console.error(`Report failed: ${(err as Error).message}`);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
