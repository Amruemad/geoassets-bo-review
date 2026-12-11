import { buildApp } from './app';
import { loadConfig } from './config';
import { createPool } from './core/db';

const config = loadConfig();
// The running app connects as geo_app (D-086); the owner connection is for migrations only.
const pool = createPool(config.appDatabaseUrl);
const app = buildApp({ pool, config, logger: true });

await app.listen({ port: config.port, host: '0.0.0.0' });
