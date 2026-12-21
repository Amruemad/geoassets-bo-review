import { buildApp } from './app';
import { loadConfig } from './config';
import { createPool } from './core/db';
import { runPhotoSweep } from './modules/photos/sweep';

const config = loadConfig();
// The running app connects as geo_app (D-086); the owner connection is for migrations only.
const pool = createPool(config.appDatabaseUrl);
const app = buildApp({ pool, config, logger: true });

// Run recovery sweep at startup and nightly (24 h), without blocking shutdown.
void runPhotoSweep(pool, app.log).catch((err) => app.log.warn({ err }, 'startup photo sweep failed'));
const sweepTimer = setInterval(() => {
  void runPhotoSweep(pool, app.log).catch((err) => app.log.warn({ err }, 'nightly photo sweep failed'));
}, 24 * 60 * 60 * 1000);
sweepTimer.unref();

await app.listen({ port: config.port, host: '0.0.0.0' });
