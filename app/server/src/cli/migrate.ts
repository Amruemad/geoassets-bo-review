import { migrate } from '../migrate';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL is not set (copy app/.env.example to app/.env)');
  process.exit(1);
}

const applied = await migrate(url, undefined, { appDbPassword: process.env.APP_DB_PASSWORD, onNotice: (m) => console.log(m) });
console.log(applied.length ? `Applied: ${applied.join(', ')}` : 'Database is up to date');
