-- 003_roles_expand.sql: V2-T1, release 2.0.0 (expand step; nothing is dropped).
-- Two roles only, admin and viewer. Every Data Entry user becomes a Viewer and is listed in the output below.
-- app_user.geofence_on and the table user_district stay until the contract migration (V2-T10); no code reads them any more.
-- Touches no table except app_user. The runner wraps this file in one transaction.

DO $$
DECLARE
  converted text;
BEGIN
  SELECT string_agg(username::text, ', ' ORDER BY id) INTO converted FROM app_user WHERE role = 'data_entry';

  -- The old check "geofence_on only for data_entry" would refuse a converted user, so the flag is cleared with the role.
  UPDATE app_user SET role = 'viewer', geofence_on = false WHERE role = 'data_entry';

  IF converted IS NULL THEN
    RAISE NOTICE '003_roles_expand: no Data Entry users to convert';
  ELSE
    RAISE NOTICE '003_roles_expand: converted to viewer: %', converted;
  END IF;
END
$$;

ALTER TABLE app_user DROP CONSTRAINT app_user_role_check;
ALTER TABLE app_user ADD CONSTRAINT app_user_role_check CHECK (role IN ('admin', 'viewer'));

-- Set by an administrator reset (used by a later task); false for everyone now.
ALTER TABLE app_user ADD COLUMN must_change_password boolean NOT NULL DEFAULT false;
