import pg from 'pg';
import { buildApp } from './app';
import { loadConfig } from './config';

const config = loadConfig();
const pool = new pg.Pool({ connectionString: config.databaseUrl });
const app = buildApp({ pool, logger: true });

await app.listen({ port: config.port, host: '0.0.0.0' });
