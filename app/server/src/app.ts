import Fastify from 'fastify';
import type pg from 'pg';
import { registerHealth } from './modules/health';

export interface AppOptions {
  pool: pg.Pool;
  logger?: boolean;
}

export function buildApp({ pool, logger = false }: AppOptions) {
  const app = Fastify({ logger });
  registerHealth(app, pool);
  return app;
}
