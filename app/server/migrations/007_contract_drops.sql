-- 007_contract_drops.sql: V2-T10, release 2.0.0 (contract step — runs in one transaction).
-- Drops obsolete tables, columns, rows, and widens/tightens constraints after expand migrations 003-006.
-- Keeps ga_norm_ar(text): still used by asset name search (app/server/src/modules/assets/list.ts).
-- Safe to run once via migrate() after pre-T10 backup and reference check (v2-drop-check.md).

-- 1. Enforce at most one photo per asset (position = 1). Log removed file names for post-commit cleanup.
DO $$
DECLARE
  removed_files text;
  removed_count integer;
BEGIN
  SELECT count(*), string_agg(file_name, ', ' ORDER BY id)
    INTO removed_count, removed_files
    FROM asset_photo
   WHERE position > 1;

  DELETE FROM asset_photo WHERE position > 1;

  IF removed_count = 0 THEN
    RAISE NOTICE '007_contract_drops: no extra asset_photo rows (position > 1) to delete';
  ELSE
    RAISE NOTICE '007_contract_drops: deleted % extra asset_photo row(s): %', removed_count, removed_files;
  END IF;
END
$$;

ALTER TABLE asset_photo DROP CONSTRAINT IF EXISTS asset_photo_position_check;
ALTER TABLE asset_photo ADD CONSTRAINT asset_photo_position_check CHECK (position = 1);

-- 2. Drop obsolete tables (asset_history_asset_idx and ACLs drop automatically with asset_history).
DROP TABLE IF EXISTS user_district;
DROP TABLE IF EXISTS asset_history;
DROP TABLE IF EXISTS import_job;

-- 3. Drop obsolete columns and their check constraints.
ALTER TABLE app_user DROP CONSTRAINT IF EXISTS app_user_geofence_role;
ALTER TABLE app_user DROP COLUMN IF EXISTS geofence_on;

ALTER TABLE category DROP COLUMN IF EXISTS nearby_distance_m;

-- 4. Keep only the Kingdom country boundary row and tighten the layer check.
DO $$
DECLARE
  removed_boundaries integer;
BEGIN
  DELETE FROM boundary WHERE layer <> 'country';
  GET DIAGNOSTICS removed_boundaries = ROW_COUNT;
  RAISE NOTICE '007_contract_drops: deleted % non-country boundary row(s)', removed_boundaries;
END
$$;

ALTER TABLE boundary DROP CONSTRAINT IF EXISTS boundary_layer_check;
ALTER TABLE boundary ADD CONSTRAINT boundary_layer_check CHECK (layer = 'country');
