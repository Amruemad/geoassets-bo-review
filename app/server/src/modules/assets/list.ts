import { normalizeArabic } from '@geoassets/shared';
import type pg from 'pg';
import { AppError, validationError } from '../../core/errors';
import { STATUSES } from './rules';

type Db = Pick<pg.Pool, 'query'>;

export const PAGE_SIZE = 25;

export interface Filters {
  q: string | null;
  categories: number[];
  statuses: string[];
  districts: number[];
  municipalities: number[];
  from: string | null;
  to: string | null;
}

const list = (v: unknown): string[] =>
  v === undefined ? [] : (Array.isArray(v) ? v : [v]).flatMap((x) => String(x).split(',')).map((s) => s.trim()).filter((s) => s !== '');

const ids = (v: unknown): number[] =>
  list(v).map((s) => {
    if (!/^\d{1,15}$/.test(s)) throw new AppError(400, 'msg.bad_request');
    return Number(s);
  });

function day(v: unknown, field: string): string | null {
  const s = list(v)[0];
  if (s === undefined) return null;
  const ok = /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().startsWith(s);
  if (!ok) throw validationError([{ field, code: 'msg.date_range_invalid' }]);
  return s;
}

// Filters of the list and the map (US-018…US-022). Several values of one filter are OR; different filters are AND.
export function parseFilters(query: Record<string, unknown>): Filters {
  const statuses = list(query.status);
  if (statuses.some((s) => !(STATUSES as readonly string[]).includes(s))) throw new AppError(400, 'msg.bad_request');
  const from = day(query.from, 'from');
  const to = day(query.to, 'to');
  if (from && to && from > to) throw validationError([{ field: 'from', code: 'msg.date_range_invalid' }]);
  const q = typeof query.q === 'string' && query.q.trim() !== '' ? query.q : null;
  return {
    q,
    categories: ids(query.category),
    statuses,
    districts: ids(query.district),
    municipalities: ids(query.municipality),
    from,
    to,
  };
}

export function parsePage(query: Record<string, unknown>): number {
  const raw = list(query.page)[0];
  if (raw === undefined) return 1;
  if (!/^\d{1,9}$/.test(raw) || Number(raw) < 1) throw new AppError(400, 'msg.bad_request');
  return Number(raw);
}

const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

// WHERE clause on table alias "a". `deleted` picks the deleted-assets view (admin) instead of the live assets.
export function buildWhere(f: Filters, deleted: boolean): { sql: string; params: unknown[] } {
  const params: unknown[] = [];
  const add = (v: unknown) => `$${params.push(v)}`;
  const where = [deleted ? 'a.deleted_at IS NOT NULL' : 'a.deleted_at IS NULL'];
  if (f.q !== null) {
    // Number or name, with Arabic spelling and digits normalised on both sides (US-019, D-045). Notes are not searched.
    const p = add(`%${escapeLike(normalizeArabic(f.q).toLowerCase())}%`);
    where.push(`(lower(a.asset_no) LIKE ${p} ESCAPE '\\' OR lower(ga_norm_ar(a.name)) LIKE ${p} ESCAPE '\\')`);
  }
  if (f.categories.length > 0) where.push(`a.category_id = ANY(${add(f.categories)}::bigint[])`);
  if (f.statuses.length > 0) where.push(`a.status = ANY(${add(f.statuses)}::text[])`);
  for (const [layer, selected] of [['district', f.districts], ['municipality', f.municipalities]] as const) {
    if (selected.length > 0) {
      where.push(`EXISTS (SELECT 1 FROM boundary b WHERE b.id = ANY(${add(selected)}::bigint[]) AND b.layer = '${layer}' AND ST_Covers(b.geom, a.location))`);
    }
  }
  // Riyadh days, both ends inclusive (D-032 point 4).
  if (f.from) where.push(`a.registered_at >= (${add(f.from)}::date)::timestamp AT TIME ZONE 'Asia/Riyadh'`);
  if (f.to) where.push(`a.registered_at < ((${add(f.to)}::date + 1)::timestamp AT TIME ZONE 'Asia/Riyadh')`);
  return { sql: where.join(' AND '), params };
}

const category = (r: { cat_id: string; cat_ar: string; cat_en: string }) => ({ id: Number(r.cat_id), name_ar: r.cat_ar, name_en: r.cat_en });

export async function listAssets(db: Db, f: Filters, page: number) {
  const w = buildWhere(f, false);
  const total = await db.query<{ n: string }>(`SELECT count(*) AS n FROM asset a WHERE ${w.sql}`, w.params);
  const { rows } = await db.query(
    `SELECT a.id, a.asset_no, a.name, a.status, a.registered_at, ST_Y(a.location) AS latitude, ST_X(a.location) AS longitude,
            c.id AS cat_id, c.name_ar AS cat_ar, c.name_en AS cat_en,
            EXISTS (SELECT 1 FROM asset_photo p WHERE p.asset_id = a.id) AS has_photo
       FROM asset a JOIN category c ON c.id = a.category_id
      WHERE ${w.sql}
      ORDER BY a.registered_at DESC, a.id DESC
      LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
    w.params,
  );
  return {
    assets: rows.map((r) => ({
      id: Number(r.id), asset_no: r.asset_no, name: r.name, category: category(r), status: r.status,
      registered_at: r.registered_at, latitude: r.latitude, longitude: r.longitude, has_photo: r.has_photo,
    })),
    total: Number(total.rows[0]!.n),
    page,
    page_size: PAGE_SIZE,
  };
}

// Deleted assets (US-044): search by number or name only.
export async function listDeleted(db: Db, q: string | null, page: number) {
  const w = buildWhere({ q, categories: [], statuses: [], districts: [], municipalities: [], from: null, to: null }, true);
  const total = await db.query<{ n: string }>(`SELECT count(*) AS n FROM asset a WHERE ${w.sql}`, w.params);
  const { rows } = await db.query(
    `SELECT a.id, a.asset_no, a.name, a.status, a.deleted_at,
            c.id AS cat_id, c.name_ar AS cat_ar, c.name_en AS cat_en, u.id AS del_id, u.full_name AS del_name
       FROM asset a JOIN category c ON c.id = a.category_id JOIN app_user u ON u.id = a.deleted_by
      WHERE ${w.sql}
      ORDER BY a.deleted_at DESC, a.id DESC
      LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
    w.params,
  );
  return {
    assets: rows.map((r) => ({
      id: Number(r.id), asset_no: r.asset_no, name: r.name, category: category(r), status: r.status,
      deleted_at: r.deleted_at, deleted_by: { id: Number(r.del_id), full_name: r.del_name },
    })),
    total: Number(total.rows[0]!.n),
    page,
    page_size: PAGE_SIZE,
  };
}

export const MAP_COLUMNS = ['id', 'asset_no', 'name', 'category_id', 'status', 'longitude', 'latitude'] as const;

// Every matching asset for the map, as one compact table: a column list and one array per asset (D-051).
export async function mapAssets(db: Db, f: Filters) {
  const w = buildWhere(f, false);
  const { rows } = await db.query({
    text: `SELECT a.id::int4, a.asset_no, a.name, a.category_id::int4, a.status, ST_X(a.location), ST_Y(a.location)
             FROM asset a WHERE ${w.sql} ORDER BY a.id`,
    values: w.params,
    rowMode: 'array',
  });
  return { columns: MAP_COLUMNS, rows, total: rows.length };
}
