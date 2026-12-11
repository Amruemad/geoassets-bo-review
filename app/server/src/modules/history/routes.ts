import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import type { Guards } from '../../core/session';
import { AppError } from '../../core/errors';

interface Deps {
  pool: pg.Pool;
  guards: Guards;
}

interface Row {
  id: string;
  at: Date;
  action: string;
  changes: Record<string, unknown>;
  nearby_confirmed: string[] | null;
  user_id: string;
  full_name: string;
}

// Read only, admin only (D-028, US-043). There is no write route: PUT, PATCH and DELETE here are 405.
export function registerHistory(app: FastifyInstance, { pool, guards }: Deps): void {
  app.get<{ Params: { id: string } }>('/api/assets/:id/history', { onRequest: guards.requireRole('admin') }, async (req) => {
    if (!/^\d{1,15}$/.test(req.params.id)) throw new AppError(404, 'msg.not_found');
    const id = Number(req.params.id);
    const asset = await pool.query('SELECT 1 FROM asset WHERE id = $1', [id]);
    if (asset.rowCount === 0) throw new AppError(404, 'msg.not_found');

    const { rows } = await pool.query<Row>(
      `SELECT h.id, h.at, h.action, h.changes, h.nearby_confirmed, u.id AS user_id, u.full_name
         FROM asset_history h JOIN app_user u ON u.id = h.user_id
        WHERE h.asset_id = $1 ORDER BY h.at DESC, h.id DESC`,
      [id],
    );

    // Category changes are stored as ids; the reply carries the names so the page can show them in its language.
    const ids = new Set<number>();
    for (const r of rows) {
      const c = r.changes.category_id as { old?: number | null; new?: number | null } | undefined;
      for (const v of [c?.old, c?.new]) if (typeof v === 'number') ids.add(v);
    }
    const names = new Map<number, { id: number; name_ar: string; name_en: string }>();
    if (ids.size > 0) {
      const cats = await pool.query<{ id: string; name_ar: string; name_en: string }>(
        'SELECT id, name_ar, name_en FROM category WHERE id = ANY($1::bigint[])',
        [[...ids]],
      );
      for (const c of cats.rows) names.set(Number(c.id), { id: Number(c.id), name_ar: c.name_ar, name_en: c.name_en });
    }
    const label = (v: unknown) => (typeof v === 'number' ? (names.get(v) ?? { id: v }) : null);

    return {
      history: rows.map((r) => {
        const changes = { ...r.changes };
        const c = changes.category_id as { old?: number | null; new?: number | null } | undefined;
        if (c) changes.category_id = { old: label(c.old), new: label(c.new) };
        return {
          id: Number(r.id),
          at: r.at,
          action: r.action,
          user: { id: Number(r.user_id), full_name: r.full_name },
          changes,
          nearby_confirmed: r.nearby_confirmed ?? [],
        };
      }),
    };
  });
}
