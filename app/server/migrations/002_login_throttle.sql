-- 002_login_throttle.sql: failed-login counter per username (US-008, FR-010, D-047).
-- One row per lower-case username, whether or not the account exists, so that a username that
-- does not exist is locked the same way as a real one (US-008 AC5, CG-10). The counter on
-- app_user (failed_logins, locked_until) is not used.
CREATE TABLE login_throttle (
  username text PRIMARY KEY,
  failed integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
