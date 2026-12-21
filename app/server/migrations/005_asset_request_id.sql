-- 005_asset_request_id.sql: V2-T5, release 2.0.0 (expand step; additive, re-runnable).
-- Adds client-supplied idempotency key for duplicate-safe asset creation, unique per creating user.
-- The runner wraps this file in one transaction.

ALTER TABLE asset ADD COLUMN IF NOT EXISTS request_id uuid;
CREATE UNIQUE INDEX IF NOT EXISTS asset_created_by_request_id_uq
  ON asset (created_by, request_id)
  WHERE request_id IS NOT NULL;
