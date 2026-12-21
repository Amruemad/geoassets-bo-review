import cookie from '@fastify/cookie';
import Fastify, { type FastifyServerOptions } from 'fastify';
import type pg from 'pg';
import { DEFAULT_LIMITS, type Limits } from './config';
import { installErrorHandling } from './core/errors';
import { installOriginCheck } from './core/origin';
import { createGuards, SessionStore } from './core/session';
import { registerAssets } from './modules/assets/routes';
import { registerAuth } from './modules/auth/routes';
import { registerCategories } from './modules/categories/routes';
import { registerDashboard } from './modules/dashboard/routes';
import { registerHealth } from './modules/health';
import { registerUsers } from './modules/users/routes';

export interface AppOptions {
  pool: pg.Pool;
  config?: { limits: Limits };
  logger?: FastifyServerOptions['logger'];
}

const REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["set-cookie"]',
  'res.headers["set-cookie"]',
  'headers.authorization',
  'headers.cookie',
  'headers["set-cookie"]',
];

export function buildLoggerOptions(logger: FastifyServerOptions['logger']): FastifyServerOptions['logger'] {
  if (!logger) return false;
  if (logger === true) return { level: 'info', redact: { paths: REDACT_PATHS, remove: true } };
  if (typeof logger === 'object') {
    const existing = 'redact' in logger ? logger.redact : undefined;
    const redact = existing ?? { paths: REDACT_PATHS, remove: true };
    return { ...logger, redact } as FastifyServerOptions['logger'];
  }
  return logger;
}

export function buildApp({ pool, config = { limits: DEFAULT_LIMITS }, logger = false }: AppOptions) {
  // Behind Caddy the browser's protocol arrives in X-Forwarded-Proto (the Secure cookie flag needs it).
  // Disable Fastify's default noisy request logs so we emit one clean structured line per request with user/role.
  const app = Fastify({ logger: buildLoggerOptions(logger), disableRequestLogging: true, trustProxy: true });
  installErrorHandling(app); // before the routes: the 405 rule learns them through a hook
  app.register(cookie);
  app.decorateRequest('user', null);
  app.decorateRequest('sessionKey', null);
  installOriginCheck(app);

  app.addHook('onResponse', async (req, reply) => {
    const path = req.url.split('?')[0] ?? req.url;
    req.log.info(
      {
        event: 'http_request',
        requestId: req.id,
        method: req.method,
        path,
        status: reply.statusCode,
        durationMs: Math.round(reply.elapsedTime * 100) / 100,
        userId: req.user?.id ?? null,
        role: req.user?.role ?? null,
      },
      'request completed',
    );
  });

  const sessions = new SessionStore(pool, config.limits);
  const guards = createGuards(sessions);

  registerHealth(app, pool);
  registerAuth(app, { pool, sessions, guards, limits: config.limits });
  registerUsers(app, { pool, guards });
  registerCategories(app, { pool, guards });
  registerAssets(app, { pool, guards });
  registerDashboard(app, { pool, guards });
  return app;
}
