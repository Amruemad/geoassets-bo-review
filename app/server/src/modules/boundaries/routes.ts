import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import { toId } from '../../core/db';
import { AppError } from '../../core/errors';
import type { Guards } from '../../core/session';
import { boundariesLoaded } from './checks';
import { BoundaryServiceError, loadBoundaries } from './loader';
import { LAYERS, type Layer } from './normalize';

interface Deps {
  pool: pg.Pool;
  guards: Guards;
}

const LAYER_NAMES: readonly string[] = LAYERS.map((l) => l.layer);

// Boundary lists and status (US-021, US-037, FR-029). Names only: geometry is never sent, because the
// map draws the layers live from the BO's map service (D-061). There is no write route except the
// admin refresh, which runs the loader.
export function registerBoundaries(app: FastifyInstance, { pool, guards }: Deps): void {
  const session = { onRequest: guards.requireSession };

  app.get<{ Querystring: { layer?: unknown } }>('/api/boundaries', session, async (req) => {
    const layer = req.query.layer;
    if (typeof layer !== 'string' || !LAYER_NAMES.includes(layer)) throw new AppError(400, 'msg.bad_request');
    const { rows } = await pool.query(
      `SELECT id, layer, code, muni_code, name_ar, COALESCE(name_en, name_ar) AS name_en, parent_code
         FROM boundary WHERE layer = $1 ORDER BY name_ar, muni_code NULLS FIRST, code`,
      [layer as Layer],
    );
    return { boundaries: rows.map((r) => ({ ...r, id: toId(r.id) })) };
  });

  app.get('/api/boundaries/status', session, async () => {
    const { rows } = await pool.query<{ layer: string; n: string; loaded_at: Date }>(
      'SELECT layer, count(*) AS n, max(loaded_at) AS loaded_at FROM boundary GROUP BY layer',
    );
    const counts = Object.fromEntries(LAYER_NAMES.map((l) => [l, 0]));
    let latest: Date | null = null;
    for (const r of rows) {
      counts[r.layer] = Number(r.n);
      if (!latest || r.loaded_at > latest) latest = r.loaded_at;
    }
    return { loaded: await boundariesLoaded(pool), counts, loaded_at: latest };
  });

  // Fetches first and writes in one transaction, so a failure leaves the loaded copy as it was.
  app.post('/api/boundaries/refresh', { onRequest: guards.requireRole('admin') }, async () => {
    try {
      return await loadBoundaries(pool);
    } catch (err) {
      if (err instanceof BoundaryServiceError) throw new AppError(503, 'msg.boundaries_unavailable');
      throw err;
    }
  });
}
