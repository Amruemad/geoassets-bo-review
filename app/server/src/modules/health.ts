import type { FastifyInstance } from 'fastify';
import type pg from 'pg';

// GET /api/health: the app is up and the database answers (TASK-006 acceptance).
export function registerHealth(app: FastifyInstance, pool: pg.Pool): void {
  app.get('/api/health', async (_req, reply) => {
    try {
      await pool.query('SELECT 1');
      return { ok: true, db: true };
    } catch {
      return reply.code(503).send({ ok: false, db: false });
    }
  });
}
