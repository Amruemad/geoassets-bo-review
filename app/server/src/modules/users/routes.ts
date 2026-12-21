import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import { AppError } from '../../core/errors';
import type { Guards } from '../../core/session';
import { createUser, listUsers, resetPassword, updateUser } from './service';

interface Deps {
  pool: pg.Pool;
  guards: Guards;
}

function userId(raw: unknown): number {
  if (typeof raw !== 'string' || !/^\d{1,15}$/.test(raw)) throw new AppError(404, 'msg.user_not_found');
  return Number(raw);
}

// The admin users API (US-004…US-007, US-037). Every route is admin only. There is no DELETE (D-042).
export function registerUsers(app: FastifyInstance, { pool, guards }: Deps): void {
  const adminOnly = { onRequest: guards.requireRole('admin') };

  app.get('/api/users', adminOnly, async () => ({ users: await listUsers(pool) }));

  app.post('/api/users', adminOnly, async (req, reply) => {
    const user = await createUser(pool, req.body, req.log, req.user!.id);
    return reply.code(201).send({ user });
  });

  app.put<{ Params: { id: string } }>('/api/users/:id', adminOnly, async (req) => {
    const id = userId(req.params.id);
    return { user: await updateUser(pool, id, req.body, req.log, req.user!.id) };
  });

  app.post<{ Params: { id: string } }>('/api/users/:id/password', adminOnly, async (req) => {
    const id = userId(req.params.id);
    await resetPassword(pool, id, req.body, req.log, req.user!.id);
    return { ok: true };
  });

}
