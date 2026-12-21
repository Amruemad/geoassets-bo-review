-- 006_category_unique_expand.sql: V2-T6, release 2.0.0 (expand step; nothing is dropped).
-- Replaces category unique indexes with btrim(name_ar) (Arabic trimmed as typed) and
-- lower(btrim(name_en)) (English trimmed, case-insensitive). Aborts without changing anything
-- if any collision exists (categories are never renamed automatically).
-- Column category.nearby_distance_m stays until V2-T10 (contract migration).

DO $$
DECLARE
  conflicts integer;
BEGIN
  SELECT count(*) INTO conflicts
    FROM category a
    JOIN category b ON a.id < b.id
   WHERE lower(btrim(a.name_en)) = lower(btrim(b.name_en))
      OR btrim(a.name_ar) = btrim(b.name_ar);

  IF conflicts > 0 THEN
    RAISE EXCEPTION '006_category_unique_expand aborted: % colliding category pair(s) found; resolve manually before migrating', conflicts;
  END IF;
END
$$;

DROP INDEX IF EXISTS category_name_ar_key;
CREATE UNIQUE INDEX category_name_ar_key ON category (btrim(name_ar));

DROP INDEX IF EXISTS category_name_en_key;
CREATE UNIQUE INDEX category_name_en_key ON category (lower(btrim(name_en)));
