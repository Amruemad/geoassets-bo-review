-- 001_init.sql: the full schema from architecture.md section 5 (TASK-006).
-- Runs as the database owner. Creates the app role geo_app, which can insert into
-- asset_history but never update, delete or truncate it (NFR-009, D-006).

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS citext;

-- Arabic normalisation for unique keys. Same rules as normalizeArabic() in app/shared; keep them in step:
-- Arabic-Indic and Persian digits -> ASCII, Arabic decimal separator -> '.', alef forms -> alef,
-- ta marbuta -> ha, alef maksura -> ya, tatweel and tashkeel removed, surrounding spaces trimmed.
CREATE FUNCTION ga_norm_ar(s text) RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE
AS $$
  SELECT regexp_replace(
           regexp_replace(
             translate(s,
               E'آأإٱةى٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹٫',
               E'ااااهي' || '0123456789' || '0123456789' || '.'),
             E'[\\u0640\\u064B-\\u065F\\u0670]', '', 'g'),
           '^\s+|\s+$', '', 'g')
$$;

-- Users (D-003, D-042). Usernames are case-insensitive (citext; Q-067).
CREATE TABLE app_user (
  id bigserial PRIMARY KEY,
  username citext NOT NULL,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'data_entry', 'viewer')),
  password_hash text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  geofence_on boolean NOT NULL DEFAULT false,
  language text NOT NULL DEFAULT 'ar' CHECK (language IN ('ar', 'en')),
  failed_logins integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  CONSTRAINT app_user_username_uq UNIQUE (username),
  -- D-030: geofencing exists only for Data Entry users.
  CONSTRAINT app_user_geofence_role CHECK (NOT geofence_on OR role = 'data_entry')
);

-- Boundaries copied from the BO's map service by the loader (D-060, D-066).
CREATE TABLE boundary (
  id bigserial PRIMARY KEY,
  layer text NOT NULL CHECK (layer IN ('province', 'municipality', 'sub_municipality', 'district')),
  muni_code text,
  code text NOT NULL,
  name_ar text NOT NULL,
  name_en text,
  parent_code text,
  geom geometry(MultiPolygon, 4326) NOT NULL,
  loaded_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT boundary_key UNIQUE NULLS NOT DISTINCT (layer, muni_code, code)
);
CREATE INDEX boundary_geom_gist ON boundary USING gist (geom);

-- Districts a Data Entry user may work in (D-019).
CREATE TABLE user_district (
  user_id bigint NOT NULL REFERENCES app_user (id),
  boundary_id bigint NOT NULL REFERENCES boundary (id),
  PRIMARY KEY (user_id, boundary_id)
);

-- Asset categories with the nearby distance in whole metres (D-002, D-046).
CREATE TABLE category (
  id bigserial PRIMARY KEY,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  nearby_distance_m integer NOT NULL DEFAULT 10 CHECK (nearby_distance_m BETWEEN 1 AND 100)
);
CREATE UNIQUE INDEX category_name_ar_key ON category (ga_norm_ar(name_ar));
CREATE UNIQUE INDEX category_name_en_key ON category (lower(btrim(name_en)));

-- Asset numbers come from this sequence: GA-000001 (D-007).
CREATE SEQUENCE asset_no_seq;

CREATE TABLE asset (
  id bigserial PRIMARY KEY,
  asset_no text NOT NULL DEFAULT ('GA-' || lpad(nextval('asset_no_seq')::text, 6, '0')),
  name text NOT NULL,
  category_id bigint NOT NULL REFERENCES category (id),
  status text NOT NULL CHECK (status IN ('good', 'maint', 'out')),
  location geometry(Point, 4326) NOT NULL,
  notes text,
  registered_at timestamptz NOT NULL DEFAULT now(),
  created_by bigint NOT NULL REFERENCES app_user (id),
  updated_by bigint REFERENCES app_user (id),
  updated_at timestamptz,
  version integer NOT NULL DEFAULT 1,
  deleted_at timestamptz,
  deleted_by bigint REFERENCES app_user (id),
  CONSTRAINT asset_no_uq UNIQUE (asset_no),
  CONSTRAINT asset_deleted_pair CHECK ((deleted_at IS NULL) = (deleted_by IS NULL))
);
CREATE INDEX asset_location_gist ON asset USING gist (location);
CREATE INDEX asset_active_location_gist ON asset USING gist (location) WHERE deleted_at IS NULL;
CREATE INDEX asset_active_category_idx ON asset (category_id) WHERE deleted_at IS NULL;
CREATE INDEX asset_active_status_idx ON asset (status) WHERE deleted_at IS NULL;

-- Up to three photos per asset (D-037, D-055).
CREATE TABLE asset_photo (
  id bigserial PRIMARY KEY,
  asset_id bigint NOT NULL REFERENCES asset (id),
  file_name text NOT NULL,
  width integer NOT NULL CHECK (width > 0),
  height integer NOT NULL CHECK (height > 0),
  bytes integer NOT NULL CHECK (bytes > 0),
  position smallint NOT NULL CHECK (position BETWEEN 1 AND 3),
  CONSTRAINT asset_photo_position_uq UNIQUE (asset_id, position)
);

-- Insert-only audit history (D-006, D-028, NFR-009).
CREATE TABLE asset_history (
  id bigserial PRIMARY KEY,
  asset_id bigint NOT NULL REFERENCES asset (id),
  user_id bigint NOT NULL REFERENCES app_user (id),
  action text NOT NULL CHECK (action IN ('create', 'edit', 'status', 'delete', 'restore', 'import')),
  changes jsonb NOT NULL DEFAULT '{}'::jsonb,
  nearby_confirmed text[],
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX asset_history_asset_idx ON asset_history (asset_id, at);

-- CSV import jobs (D-008, D-031).
CREATE TABLE import_job (
  id bigserial PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES app_user (id),
  file_name text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  counts jsonb NOT NULL DEFAULT '{}'::jsonb,
  report jsonb
);

-- Server-side sessions (D-056): 8 h absolute, 60 min idle, enforced by the app.
CREATE TABLE session (
  sid text PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES app_user (id),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  data jsonb NOT NULL DEFAULT '{}'::jsonb
);

-- Seed categories (D-046).
INSERT INTO category (name_ar, name_en, nearby_distance_m) VALUES
  ('أعمدة الإنارة', 'Street lights', 10),
  ('الأشجار', 'Trees', 10),
  ('اللوحات الإرشادية', 'Guide signs', 10);

-- The app role (NFR-009). Created once, owned by nobody in particular; it cannot log in
-- until the owner sets a password (see app/README.md).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'geo_app') THEN
    CREATE ROLE geo_app NOLOGIN;
  END IF;
END
$$;
GRANT geo_app TO CURRENT_USER;

GRANT USAGE ON SCHEMA public TO geo_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO geo_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO geo_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO geo_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO geo_app;
REVOKE ALL ON schema_migrations FROM geo_app;

-- The history is insert-only for the app role: no UPDATE, DELETE or TRUNCATE.
REVOKE ALL ON asset_history FROM geo_app;
GRANT SELECT, INSERT ON asset_history TO geo_app;
