// Test data for NFR-006: 10,000 sample assets inside the Eastern Province, spread over the real districts in the
// boundary table, with mixed categories and statuses, and no photos. Each asset gets one "import" history entry
// (so the history page shows it as imported). Every seeded asset is named SEED10K-<n>, which is the tag that
// "remove" uses, and "seed" removes the earlier seed first, so it can be run again (idempotent).
//
//   node tools/seed/seed-10k.mjs seed      add 10,000 assets (replaces an earlier seed)
//   node tools/seed/seed-10k.mjs seed-ksa  add about 2,000 assets in real cities all over Saudi Arabia (TASK-031),
//                                          named SEED10K-KSA-<city>-<n>; replaces an earlier KSA seed only
//   node tools/seed/seed-10k.mjs remove    delete every SEED10K-* asset (both seeds) and its history
//   node tools/seed/seed-10k.mjs count     how many SEED10K-* assets exist
//
// The KSA seed is display test data only: outside the Eastern Province an asset is shown, but saving an edit to it is
// refused by the province rule (D-062), as it must be.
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
// KSA seed: city, centre (longitude, latitude), radius in km, number of assets (2,000 in all). The points are drawn
// inside the circle and inside the province boundaries (land: the boundaries follow the coast). Al-Baha has no
// province polygon in the service (D-063); it lies 80 km from the sea, so its circle is used as it is.
const KSA_CITIES = [
  ['Riyadh', 46.6753, 24.7136, 18, 280],
  ['Jeddah', 39.2192, 21.5433, 12, 220],
  ['Makkah', 39.8579, 21.3891, 8, 170],
  ['Madinah', 39.5692, 24.5247, 9, 160],
  ['Dammam', 50.0600, 26.4000, 8, 140],
  ['Khobar', 50.1800, 26.2700, 6, 100],
  ['Dhahran', 50.0900, 26.2900, 5, 40],
  ['Al-Ahsa', 49.5860, 25.3830, 8, 80],
  ['Jubail', 49.6200, 27.0000, 6, 60],
  ['Qatif', 49.9800, 26.5300, 4, 40],
  ['Taif', 40.4158, 21.2703, 8, 80],
  ['Abha', 42.5053, 18.2164, 6, 70],
  ['Khamis-Mushait', 42.7290, 18.3060, 6, 60],
  ['Tabuk', 36.5662, 28.3835, 7, 70],
  ['Hail', 41.7208, 27.5114, 6, 60],
  ['Buraydah', 43.9818, 26.3592, 7, 70],
  ['Unaizah', 43.9935, 26.0843, 5, 40],
  ['Jazan', 42.5900, 16.9000, 4, 50],
  ['Najran', 44.1322, 17.4917, 6, 50],
  ['Al-Baha', 41.4677, 20.0129, 5, 40],
  ['Sakaka', 40.2064, 29.9697, 5, 40],
  ['Arar', 41.0381, 30.9753, 5, 40],
  ['Yanbu', 38.1000, 24.1000, 5, 40],
];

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

async function seedKsa(client) {
  const admin = (await client.query("SELECT id FROM app_user WHERE role = 'admin' AND active ORDER BY id LIMIT 1")).rows[0];
  if (!admin) throw new Error('No active administrator found. Create one first (npm run user:create-admin).');
  const provinces = Number((await client.query("SELECT count(*) FROM boundary WHERE layer = 'province'")).rows[0].count);
  if (provinces === 0) throw new Error('No provinces in the boundary table. Load them first (npm run db:load-boundaries).');
  await client.query('BEGIN');
  try {
    await client.query(`DELETE FROM asset_history WHERE asset_id IN (SELECT id FROM asset WHERE name LIKE '${TAG}-KSA-%')`);
    const removed = (await client.query(`DELETE FROM asset WHERE name LIKE '${TAG}-KSA-%'`)).rowCount;
    let added = 0;
    for (const [city, lng, lat, km, n] of KSA_CITIES) {
      const r = await client.query(
        `WITH circle AS (SELECT ST_Buffer(ST_SetSRID(ST_MakePoint($1::float8, $2::float8), 4326)::geography, $3::float8 * 1000)::geometry AS g),
              land AS (SELECT ST_CollectionExtract(ST_Union(ST_Intersection(b.geom, circle.g)), 3) AS g FROM boundary b, circle
                        WHERE b.layer = 'province' AND ST_Intersects(b.geom, circle.g)),
              area AS (SELECT CASE WHEN $7::boolean THEN (SELECT g FROM circle) ELSE (SELECT g FROM land) END AS g),
              pts AS (SELECT row_number() OVER () AS k, ST_SnapToGrid(d.geom, 0.000001) AS pt, random() AS r,
                             (SELECT array_agg(id ORDER BY id) FROM category) AS cats, random() AS rc
                        FROM area, ST_Dump(ST_GeneratePoints(area.g, $4::int + 10)) AS d),
              ins AS (
                INSERT INTO asset (name, category_id, status, location, created_by)
                SELECT $5::text || '-' || lpad(k::text, 4, '0'), cats[1 + floor(rc * cardinality(cats))::int],
                       CASE WHEN r < 0.70 THEN 'good' WHEN r < 0.90 THEN 'maint' ELSE 'out' END, pt, $6::bigint
                  FROM pts WHERE k <= $4::int  -- ST_GeneratePoints can return one point short on a ragged coast: 10 extra drawn
                RETURNING id, name, category_id, status, location)
         INSERT INTO asset_history (asset_id, user_id, action, changes)
         SELECT id, $6::bigint, 'import',
                jsonb_build_object(
                  'name', jsonb_build_object('old', NULL, 'new', name),
                  'category_id', jsonb_build_object('old', NULL, 'new', category_id),
                  'status', jsonb_build_object('old', NULL, 'new', status),
                  'latitude', jsonb_build_object('old', NULL, 'new', ST_Y(location)),
                  'longitude', jsonb_build_object('old', NULL, 'new', ST_X(location)),
                  'seed', 'seed-ksa')
           FROM ins`,
        [lng, lat, km, n, `${TAG}-KSA-${city}`, admin.id, city === 'Al-Baha'],
      );
      if (r.rowCount !== n) throw new Error(`${city}: only ${r.rowCount} of ${n} points could be generated`);
      added += r.rowCount;
    }
    await client.query('COMMIT');
    return { added, removed };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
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
    await client.query(`DELETE FROM asset_history WHERE asset_id IN (SELECT id FROM asset WHERE name LIKE '${TAG}-%' AND name NOT LIKE '${TAG}-KSA-%')`);
    const removed = (await client.query(`DELETE FROM asset WHERE name LIKE '${TAG}-%' AND name NOT LIKE '${TAG}-KSA-%'`)).rowCount;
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
if (!['seed', 'seed-ksa', 'remove', 'count'].includes(command)) {
  console.error('usage: node tools/seed/seed-10k.mjs seed | seed-ksa | remove | count');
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
  } else if (command === 'seed-ksa') {
    const t0 = Date.now();
    const r = await seedKsa(client);
    console.log(`Seeded ${r.added} KSA assets (replaced ${r.removed} earlier KSA seed assets) in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    const by = await client.query(
      `SELECT regexp_replace(name, '^${TAG}-KSA-(.*)-[0-9]+$', '\\1') AS city, count(*) AS n,
              count(*) FILTER (WHERE status = 'good') AS good, count(*) FILTER (WHERE status = 'maint') AS maint,
              count(*) FILTER (WHERE status = 'out') AS out, count(DISTINCT category_id) AS cats
         FROM asset WHERE name LIKE '${TAG}-KSA-%' GROUP BY 1 ORDER BY 2 DESC`,
    );
    for (const x of by.rows) console.log(`  ${x.city.padEnd(15)} ${String(x.n).padStart(4)}  good ${x.good}, maintenance ${x.maint}, out ${x.out}; categories ${x.cats}`);
    const land = await client.query(
      `SELECT count(*) FILTER (WHERE EXISTS (SELECT 1 FROM boundary p WHERE p.layer = 'province' AND ST_Covers(p.geom, a.location))) AS inside,
              count(*) AS n
         FROM asset a WHERE a.name LIKE '${TAG}-KSA-%'`,
    );
    console.log(`Inside a province polygon: ${land.rows[0].inside} of ${land.rows[0].n} (the rest are Al-Baha, which has none)`);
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
