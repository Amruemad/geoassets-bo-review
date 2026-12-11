import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import type { Guards } from '../../core/session';

interface Deps {
  pool: pg.Pool;
  guards: Guards;
}

const STATUSES = ['good', 'maint', 'out'] as const;

// US-032 (D-014, D-080): the totals the dashboard shows, admin only. Soft-deleted assets are never counted.
// Every category is listed, including those with no assets, from the highest count to the lowest. Read only.
export function registerDashboard(app: FastifyInstance, { pool, guards }: Deps): void {
  app.get('/api/dashboard', { onRequest: guards.requireRole('admin') }, async () => {
    const status = await pool.query<{ status: string; n: string }>(
      'SELECT status, count(*) AS n FROM asset WHERE deleted_at IS NULL GROUP BY status',
    );
    const by_status = { good: 0, maint: 0, out: 0 };
    for (const r of status.rows) {
      if ((STATUSES as readonly string[]).includes(r.status)) by_status[r.status as (typeof STATUSES)[number]] = Number(r.n);
    }

    const cats = await pool.query<{ id: string; name_ar: string; name_en: string; n: string }>(
      `SELECT c.id, c.name_ar, c.name_en, count(a.id) AS n
         FROM category c LEFT JOIN asset a ON a.category_id = c.id AND a.deleted_at IS NULL
        GROUP BY c.id ORDER BY n DESC, c.id`,
    );
    const categories = cats.rows.map((r) => ({ id: Number(r.id), name_ar: r.name_ar, name_en: r.name_en, count: Number(r.n) }));

    return { total: by_status.good + by_status.maint + by_status.out, by_status, categories };
  });
}
