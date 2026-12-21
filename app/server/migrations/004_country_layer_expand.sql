-- 004_country_layer_expand.sql: V2-T3, release 2.0.0 (expand step; nothing is dropped, no row is changed).
-- The Kingdom boundary is stored in the boundary table as one row with layer = 'country'.
-- The old layer check did not allow that value, so it is widened (the old values stay allowed until the contract step, V2-T10).
-- source_hash holds the SHA-256 of the bundled file, so the server reloads the boundary only when the file changes.
-- The runner wraps this file in one transaction.

ALTER TABLE boundary DROP CONSTRAINT boundary_layer_check;
ALTER TABLE boundary ADD CONSTRAINT boundary_layer_check
  CHECK (layer IN ('province', 'municipality', 'sub_municipality', 'district', 'country'));
ALTER TABLE boundary ADD COLUMN source_hash text;
