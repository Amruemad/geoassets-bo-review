import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import { AppError } from '../../core/errors';
import type { Guards } from '../../core/session';
import { createCategory, deleteCategory, listCategories, updateCategory } from './service';

interface Deps {
  pool: pg.Pool;
  guards: Guards;
}

function categoryId(raw: unknown): number {
  if (typeof raw !== 'string' || !/^\d{1,15}$/.test(raw)) throw new AppError(404, 'msg.category_not_found');
  return Number(raw);
}

// The categories API (US-028…US-031). Everyone logged in reads the list (names for filters);
// only Admin and Data Entry write (D-014).
export function registerCategories(app: FastifyInstance, { pool, guards }: Deps): void {
  const writers = { onRequest: guards.requireRole('admin', 'data_entry') };

  app.get('/api/categories', { onRequest: guards.requireSession }, async () => ({ categories: await listCategories(pool) }));

  app.post('/api/categories', writers, async (req, reply) => {
    const category = await createCategory(pool, req.body);
    return reply.code(201).send({ category });
  });

  app.put<{ Params: { id: string } }>('/api/categories/:id', writers, async (req) => {
    const id = categoryId(req.params.id);
    return { category: await updateCategory(pool, id, req.body) };
  });

  app.delete<{ Params: { id: string } }>('/api/categories/:id', writers, async (req) => {
    const id = categoryId(req.params.id);
    await deleteCategory(pool, id);
    return { ok: true };
  });
}
