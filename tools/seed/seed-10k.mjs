// Test data for NFR-006: 10,000 sample assets inside the Eastern Province, spread over the real districts in the
// boundary table, with mixed categories and statuses, and no photos. Each asset gets one "import" history entry
// (so the history page shows it as imported). Every seeded asset is named SEED10K-<n>, which is the tag that
// "remove" uses, and "seed" removes the earlier seed first, so it can be run again (idempotent).
//
//   node tools/seed/seed-10k.mjs seed      add 10,000 assets (replaces an earlier seed)
//   node tools/seed/seed-10k.mjs remove    delete every SEED10K-* asset and its history
//   node tools/seed/seed-10k.mjs count     how many SEED10K-* assets exist
//
// Needs: the migrations applied, the boundaries loaded (npm run db:load-boundaries) and one administrator.
// The connection is the owner connection: DATABASE_URL from the environment, else from app/.env.
// For the production stack the database is published on 127.0.0.1 only, so run this on that machine.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(path.join(root, 'app', 'package.json'));
const { Client } = require('pg');

const TAG = 'SEED10K';
const COUNT = 10000;

function connectionString() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  const lines = readFileSync(path.join(root, 'app/.env'), 'utf8').split(/\r?\n/);
  const line = lines.find((l) => l.startsWith('DATABASE_URL='));
  if (!line) throw new Error('DATABASE_URL is not set (environment or app/.env)');
  return line.slice('DATABASE_URL='.length).trim();
}

async function remove(client) {
  // The history rows go first (they reference the assets). The owner may delete them; the app role may not.
  await client.query(`DELETE FROM asset_history WHERE asset_id IN (SELECT id FROM asset WHERE name LIKE '${TAG}-%')`);
  const r = await client.query(`DELETE FROM asset WHERE name LIKE '${TAG}-%'`);
  return r.rowCount;
}

async function seed(client) {
  const admin = (await client.query("SELECT id FROM app_user WHERE role = 'admin' AND active ORDER BY id LIMIT 1")).rows[0];
  if (!admin) throw new Error('No active administrator found. Create one first (npm run user:create-admin).');
  const districts = Number((await client.query("SELECT count(*) FROM boundary WHERE layer = 'district'")).rows[0].count);
  if (districts === 0) throw new Error('No districts in the boundary table. Load them first (npm run db:load-boundaries).');
  const categories = Number((await client.query('SELECT count(*) FROM category')).rows[0].count);
  if (categories === 0) throw new Error('No categories found.');

  await client.query('BEGIN');
  try {
    const removed = await remove(client);
    // One random district per asset, then one random point inside that district, rounded to 6 decimals (about 0.1 m).
    const res = await client.query(
      `WITH cats AS (SELECT array_agg(id ORDER BY id) AS ids FROM category),
            -- Only districts that lie wholly inside the Eastern Province (D-062); the district layer covers other provinces too.
            dist AS (SELECT array_agg(d.id ORDER BY d.id) AS ids
                       FROM boundary d JOIN boundary p ON p.layer = 'province' AND p.code = '105'
                      WHERE d.layer = 'district' AND ST_Covers(p.geom, d.geom)),
            gen AS (
              -- random() is evaluated once per row here (a scalar sub-select would be evaluated only once).
              SELECT g AS n,
                     dist.ids[1 + floor(random() * cardinality(dist.ids))::int] AS bid,
                     cats.ids[1 + floor(random() * cardinality(cats.ids))::int] AS cat,
                     random() AS r
                FROM generate_series(1, ($1::int * 12 / 10)) AS g CROSS JOIN dist CROSS JOIN cats
            ),
            pts AS (
              SELECT gen.*, (SELECT ST_SnapToGrid((ST_Dump(ST_GeneratePoints(b.geom, 1))).geom, 0.000001)
                               FROM boundary b WHERE b.id = gen.bid) AS pt
                FROM gen
            ),
            -- ST_GeneratePoints gives up (NULL) on a few thin polygons, so 20% extra are drawn and the first $1 kept.
            ok AS (
              SELECT *, row_number() OVER (ORDER BY n) AS k FROM pts WHERE pt IS NOT NULL
            ),
            ins AS (
              INSERT INTO asset (name, category_id, status, location, created_by)
              SELECT $2 || '-' || lpad(k::text, 5, '0'), cat,
                     CASE WHEN r < 0.70 THEN 'good' WHEN r < 0.90 THEN 'maint' ELSE 'out' END,
                     ST_SetSRID(pt, 4326), $3
                FROM ok WHERE k <= $1::int
              RETURNING id, name, category_id, status, location
            )
       INSERT INTO asset_history (asset_id, user_id, action, changes)
       SELECT id, $3, 'import',
              jsonb_build_object(
                'name', jsonb_build_object('old', NULL, 'new', name),
                'category_id', jsonb_build_object('old', NULL, 'new', category_id),
                'status', jsonb_build_object('old', NULL, 'new', status),
                'latitude', jsonb_build_object('old', NULL, 'new', ST_Y(location)),
                'longitude', jsonb_build_object('old', NULL, 'new', ST_X(location)),
                'seed', 'seed-10k')
         FROM ins`,
      [COUNT, TAG, admin.id],
    );
    if (res.rowCount !== COUNT) throw new Error(`Only ${res.rowCount} points could be generated`);
    await client.query('COMMIT');
    return { added: res.rowCount, removed };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
}

const command = process.argv[2];
if (!['seed', 'remove', 'count'].includes(command)) {
  console.error('usage: node tools/seed/seed-10k.mjs seed | remove | count');
  process.exit(2);
}
const client = new Client({ connectionString: connectionString() });
await client.connect();
try {
  if (command === 'seed') {
    const t0 = Date.now();
    const r = await seed(client);
    console.log(`Seeded ${r.added} assets (replaced ${r.removed} earlier seed assets) in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    const inside = await client.query(
      `SELECT count(*) AS n FROM asset a, boundary p
        WHERE a.name LIKE '${TAG}-%' AND p.layer = 'province' AND p.code = '105' AND ST_Covers(p.geom, a.location)`,
    );
    const spread = await client.query(
      `SELECT count(DISTINCT b.id) AS n FROM asset a JOIN boundary b ON b.layer = 'district' AND ST_Covers(b.geom, a.location)
        WHERE a.name LIKE '${TAG}-%'`,
    );
    console.log(`Inside the Eastern Province: ${inside.rows[0].n} of ${r.added}; districts used: ${spread.rows[0].n}`);
  } else if (command === 'remove') {
    await client.query('BEGIN');
    const n = await remove(client);
    await client.query('COMMIT');
    console.log(`Removed ${n} seed assets`);
  } else {
    const n = (await client.query(`SELECT count(*) AS n FROM asset WHERE name LIKE '${TAG}-%'`)).rows[0].n;
    console.log(`${n} seed assets`);
  }
} finally {
  await client.end();
}
