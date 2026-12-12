import type { FastifyInstance } from 'fastify';
import type pg from 'pg';
import type { Guards } from '../../core/session';
import { AppError } from '../../core/errors';

interface Deps {
  pool: pg.Pool;
  guards: Guards;
}

const STATUSES = ['good', 'maint', 'out'] as const;

// US-032 (D-014, D-080): the totals the dashboard shows, admin only. Soft-deleted assets are never counted.
// Every category is listed, including those with no assets, from the highest count to the lowest. Read only.
export function registerDashboard(app: FastifyInstance, { pool, guards }: Deps): void {
  app.get('/api/dashboard', { onRequest: guards.requireRole('admin') }, async (req) => {
    // CR-07 (D-096): `?municipality=<id>,<id>…` limits every figure to the assets inside any of those municipality
    // boundaries (the same spatial test as the list filter). The ids are always the first query parameter ($1); without them $1 is null.
    const raw = (req.query as Record<string, unknown>).municipality;
    let muni: number[] | null = null;
    if (raw !== undefined && raw !== '') {
      if (typeof raw !== 'string' || !/^\d{1,15}(,\d{1,15}){0,99}$/.test(raw)) throw new AppError(400, 'msg.bad_request');
      muni = raw.split(',').map(Number);
    }
    const inMuni = (a: string) =>
      `($1::bigint[] IS NULL OR EXISTS (SELECT 1 FROM boundary mb WHERE mb.id = ANY($1::bigint[]) AND mb.layer = 'municipality' AND ST_Covers(mb.geom, ${a}.location)))`;
    const status = await pool.query<{ status: string; n: string }>(
      `SELECT status, count(*) AS n FROM asset a WHERE deleted_at IS NULL AND ${inMuni('a')} GROUP BY status`,
      [muni],
    );
    const by_status = { good: 0, maint: 0, out: 0 };
    for (const r of status.rows) {
      if ((STATUSES as readonly string[]).includes(r.status)) by_status[r.status as (typeof STATUSES)[number]] = Number(r.n);
    }

    const cats = await pool.query<{ id: string; name_ar: string; name_en: string; n: string }>(
      `SELECT c.id, c.name_ar, c.name_en, count(a.id) AS n
         FROM category c LEFT JOIN asset a ON a.category_id = c.id AND a.deleted_at IS NULL AND ${inMuni('a')}
        GROUP BY c.id ORDER BY n DESC, c.id`,
      [muni],
    );
    const categories = cats.rows.map((r) => ({ id: Number(r.id), name_ar: r.name_ar, name_en: r.name_en, count: Number(r.n) }));

    // CR-05 (D-091, D-092). All figures leave out soft-deleted assets and use Riyadh time for months.
    // "Last 30 days" = the last 30 Riyadh days including today, the same days the list's From filter takes.
    const added = await pool.query<{ n: string }>(
      `SELECT count(*) AS n FROM asset a
        WHERE deleted_at IS NULL AND ${inMuni('a')} AND registered_at >= ((now() AT TIME ZONE 'Asia/Riyadh')::date - 29)::timestamp AT TIME ZONE 'Asia/Riyadh'`,
      [muni],
    );

    // Registrations per month, the last 12 months, oldest first, zero-filled.
    const months = await pool.query<{ month: string; n: string }>(
      `WITH m AS (
         SELECT generate_series(date_trunc('month', now() AT TIME ZONE 'Asia/Riyadh') - interval '11 months',
                                date_trunc('month', now() AT TIME ZONE 'Asia/Riyadh'), interval '1 month') AS start)
       SELECT to_char(m.start, 'YYYY-MM') AS month, count(a.id) AS n
         FROM m LEFT JOIN asset a ON a.deleted_at IS NULL AND ${inMuni('a')}
                                 AND date_trunc('month', a.registered_at AT TIME ZONE 'Asia/Riyadh') = m.start
        GROUP BY m.start ORDER BY m.start`,
      [muni],
    );
    const monthly = months.rows.map((r) => ({ month: r.month, count: Number(r.n) }));

    const recentRows = await pool.query<{ id: string; asset_no: string; name: string; status: string; registered_at: Date; cat_id: string; cat_ar: string; cat_en: string }>(
      `SELECT a.id, a.asset_no, a.name, a.status, a.registered_at, c.id AS cat_id, c.name_ar AS cat_ar, c.name_en AS cat_en
         FROM asset a JOIN category c ON c.id = a.category_id
        WHERE a.deleted_at IS NULL AND ${inMuni('a')} ORDER BY a.registered_at DESC, a.id DESC LIMIT 5`,
      [muni],
    );
    const recent = recentRows.rows.map((r) => ({
      id: Number(r.id),
      asset_no: r.asset_no,
      name: r.name,
      category: { id: Number(r.cat_id), name_ar: r.cat_ar, name_en: r.cat_en },
      status: r.status,
      registered_at: r.registered_at,
    }));

    // Top 10 municipalities by number of assets (spatial join, as the list filter does). Without an English name, the Arabic one (D-064).
    const munis = await pool.query<{ id: string; name_ar: string; name_en: string | null; n: string }>(
      `SELECT b.id, b.name_ar, b.name_en, count(*) AS n
         FROM boundary b JOIN asset a ON a.deleted_at IS NULL AND ST_Covers(b.geom, a.location)
        WHERE b.layer = 'municipality' AND ($1::bigint[] IS NULL OR b.id = ANY($1::bigint[]))
        GROUP BY b.id ORDER BY n DESC, b.id LIMIT 10`,
      [muni],
    );
    const by_municipality = munis.rows.map((r) => ({ id: Number(r.id), name_ar: r.name_ar, name_en: r.name_en ?? r.name_ar, count: Number(r.n) }));

    return { total: by_status.good + by_status.maint + by_status.out, by_status, categories, by_municipality, monthly, added_30d: Number(added.rows[0]!.n), recent };
  });
}
