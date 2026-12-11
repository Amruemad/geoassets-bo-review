import cookie from '@fastify/cookie';
import Fastify, { type FastifyServerOptions } from 'fastify';
import type pg from 'pg';
import { DEFAULT_LIMITS, type Limits } from './config';
import { installErrorHandling } from './core/errors';
import { installOriginCheck } from './core/origin';
import { createGuards, SessionStore } from './core/session';
import { registerAssets } from './modules/assets/routes';
import { registerAuth } from './modules/auth/routes';
import { registerBoundaries } from './modules/boundaries/routes';
import { registerCategories } from './modules/categories/routes';
import { registerDashboard } from './modules/dashboard/routes';
import { registerHealth } from './modules/health';
import { registerImports } from './modules/imports/routes';
import { registerUsers } from './modules/users/routes';

export interface AppOptions {
  pool: pg.Pool;
  config?: { limits: Limits };
  logger?: FastifyServerOptions['logger'];
}

export function buildApp({ pool, config = { limits: DEFAULT_LIMITS }, logger = false }: AppOptions) {
  // Behind Caddy the browser's protocol arrives in X-Forwarded-Proto (the Secure cookie flag needs it).
  const app = Fastify({ logger, trustProxy: true });
  installErrorHandling(app); // before the routes: the 405 rule learns them through a hook
  app.register(cookie);
  app.decorateRequest('user', null);
  app.decorateRequest('sessionKey', null);
  installOriginCheck(app);

  const sessions = new SessionStore(pool, config.limits);
  const guards = createGuards(sessions);

  registerHealth(app, pool);
  registerAuth(app, { pool, sessions, guards, limits: config.limits });
  registerUsers(app, { pool, guards });
  registerCategories(app, { pool, guards });
  registerBoundaries(app, { pool, guards });
  registerAssets(app, { pool, guards });
  registerDashboard(app, { pool, guards });
  registerImports(app, { pool, guards }); // after registerAssets: that call registers the multipart parser
  return app;
}
