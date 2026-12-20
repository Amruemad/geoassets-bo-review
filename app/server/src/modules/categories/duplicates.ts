import type pg from 'pg';

type Db = Pick<pg.Pool, 'query'>;

export interface CategoryRef {
  id: number;
  name_ar: string;
  name_en: string;
}
export interface CategoryCollision {
  field: 'name_en' | 'name_ar';
  first: CategoryRef;
  second: CategoryRef;
}

// Read-only report (V2-T0): pairs of categories that would collide under the new naming rules,
// English names compared as lower(btrim(name_en)), Arabic names as btrim(name_ar). One SELECT, never a write.
export async function findCategoryCollisions(db: Db): Promise<CategoryCollision[]> {
  const { rows } = await db.query(
    `SELECT f.field, a.id AS a_id, a.name_ar AS a_ar, a.name_en AS a_en, b.id AS b_id, b.name_ar AS b_ar, b.name_en AS b_en
       FROM category a
       JOIN category b ON a.id < b.id
       CROSS JOIN LATERAL (VALUES ('name_en'), ('name_ar')) AS f(field)
      WHERE (f.field = 'name_en' AND lower(btrim(a.name_en)) = lower(btrim(b.name_en)))
         OR (f.field = 'name_ar' AND btrim(a.name_ar) = btrim(b.name_ar))
      ORDER BY f.field, a.id, b.id`,
  );
  return rows.map((r) => ({
    field: r.field,
    first: { id: Number(r.a_id), name_ar: r.a_ar, name_en: r.a_en },
    second: { id: Number(r.b_id), name_ar: r.b_ar, name_en: r.b_en },
  }));
}
