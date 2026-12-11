import type pg from 'pg';
import { toId } from '../../core/db';
import { AppError, validationError } from '../../core/errors';
import { asObject } from '../users/rules';
import { DEFAULT_DISTANCE, validateCategory } from './rules';

type Q = Pick<pg.Pool, 'query'>;

export interface CategoryView {
  id: number;
  name_ar: string;
  name_en: string;
  nearby_distance_m: number;
  /** Assets that are not soft-deleted (BR-007). */
  asset_count: number;
}

const SELECT = `
  SELECT c.id, c.name_ar, c.name_en, c.nearby_distance_m,
         (SELECT count(*) FROM asset a WHERE a.category_id = c.id AND a.deleted_at IS NULL) AS asset_count
    FROM category c`;

function toView(row: Record<string, unknown>): CategoryView {
  return {
    id: toId(row.id as string),
    name_ar: row.name_ar as string,
    name_en: row.name_en as string,
    nearby_distance_m: row.nearby_distance_m as number,
    asset_count: Number(row.asset_count),
  };
}

export async function listCategories(db: Q): Promise<CategoryView[]> {
  const { rows } = await db.query(`${SELECT} ORDER BY c.id`);
  return rows.map(toView);
}

async function getCategory(db: Q, id: number): Promise<CategoryView> {
  const { rows } = await db.query(`${SELECT} WHERE c.id = $1`, [id]);
  if (!rows[0]) throw new AppError(404, 'msg.category_not_found');
  return toView(rows[0]);
}

// The unique indexes on ga_norm_ar(name_ar) and lower(btrim(name_en)) decide, so two saves at the
// same moment cannot both win (D-040). Their names tell which field clashed.
function asDuplicate(err: unknown): never {
  const e = err as { code?: string; constraint?: string };
  if (e.code === '23505') {
    const field = e.constraint === 'category_name_en_key' ? 'name_en' : 'name_ar';
    throw validationError([{ field, code: 'msg.category_exists' }]);
  }
  throw err;
}

export async function createCategory(db: Q, body: unknown): Promise<CategoryView> {
  const { errors, value } = validateCategory(asObject(body));
  if (!value) throw validationError(errors);
  try {
    const { rows } = await db.query<{ id: string }>(
      'INSERT INTO category (name_ar, name_en, nearby_distance_m) VALUES ($1, $2, $3) RETURNING id',
      [value.name_ar, value.name_en, value.nearby_distance_m ?? DEFAULT_DISTANCE],
    );
    return await getCategory(db, toId(rows[0]!.id));
  } catch (err) {
    return asDuplicate(err);
  }
}

// Only the category row changes: existing assets are neither touched nor re-checked (US-030 AC2).
export async function updateCategory(db: Q, id: number, body: unknown): Promise<CategoryView> {
  const { errors, value } = validateCategory(asObject(body));
  if (!value) {
    await getCategory(db, id); // an unknown id is 404 before any field message
    throw validationError(errors);
  }
  try {
    const { rowCount } = await db.query(
      'UPDATE category SET name_ar = $2, name_en = $3, nearby_distance_m = COALESCE($4, nearby_distance_m) WHERE id = $1',
      [id, value.name_ar, value.name_en, value.nearby_distance_m ?? null],
    );
    if (!rowCount) throw new AppError(404, 'msg.category_not_found');
  } catch (err) {
    if (err instanceof AppError) throw err;
    return asDuplicate(err);
  }
  return getCategory(db, id);
}

// BR-023: refused while any asset, soft-deleted ones included, uses the category.
export async function deleteCategory(db: Q, id: number): Promise<void> {
  const inUse = async () =>
    Number((await db.query<{ n: string }>('SELECT count(*) AS n FROM asset WHERE category_id = $1', [id])).rows[0]!.n);
  await getCategory(db, id);
  const refuse = (count: number) => new AppError(409, 'msg.category_in_use', { params: { count } });
  const before = await inUse();
  if (before > 0) throw refuse(before);
  try {
    await db.query('DELETE FROM category WHERE id = $1', [id]);
  } catch (err) {
    // An asset was added a moment ago: the foreign key refuses the delete.
    if ((err as { code?: string }).code === '23503') throw refuse(await inUse());
    throw err;
  }
}
