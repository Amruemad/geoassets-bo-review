// NFR-006 test data: seeds 10,000 assets straight into the development database (names PERF12-n, the points of
// spikes/map/points.json, all inside the Eastern Province), or removes them again. They never go through the API, so
// they have no history and no photos; the smoke test removes them as soon as it has measured the map.
//   node tools/qa/seed_perf_12.mjs seed | remove      (run from app/ so that the database driver is found)
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(path.join(root, 'app', 'package.json'));
const { Client } = require('pg');

const env = Object.fromEntries(
  readFileSync(path.join(root, 'app/.env'), 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);
const client = new Client({ connectionString: env.DATABASE_URL });
await client.connect();
try {
  if (process.argv[2] === 'remove') {
    const r = await client.query("DELETE FROM asset WHERE name LIKE 'PERF12-%'");
    console.log(`removed ${r.rowCount} assets`);
  } else if (process.argv[2] === 'seed') {
    await client.query("DELETE FROM asset WHERE name LIKE 'PERF12-%'");
    const points = JSON.parse(readFileSync(path.join(root, 'spikes/map/points.json'), 'utf8')).slice(0, 10000);
    const cat = (await client.query("SELECT id FROM category WHERE name_en = 'Smoke 012 lights'")).rows[0].id;
    const admin = (await client.query("SELECT id FROM app_user WHERE role = 'admin' ORDER BY id LIMIT 1")).rows[0].id;
    const status = ['good', 'maint', 'out'];
    const rows = points.map(([lng, lat], i) => [`PERF12-${i + 1}`, status[i % 10 === 0 ? 2 : i % 4 === 0 ? 1 : 0], lng, lat]);
    for (let i = 0; i < rows.length; i += 2000) {
      const part = rows.slice(i, i + 2000);
      await client.query(
        `INSERT INTO asset (name, category_id, status, location, created_by)
         SELECT n, $1, s, ST_SetSRID(ST_MakePoint(x, y), 4326), $2
           FROM unnest($3::text[], $4::text[], $5::float8[], $6::float8[]) AS t(n, s, x, y)`,
        [cat, admin, part.map((r) => r[0]), part.map((r) => r[1]), part.map((r) => r[2]), part.map((r) => r[3])],
      );
    }
    console.log(`seeded ${rows.length} assets`);
  } else {
    throw new Error('usage: seed | remove');
  }
} finally {
  await client.end();
}
