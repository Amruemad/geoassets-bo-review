# GeoAssets app

Monorepo (npm workspaces): `shared/` (rules used by server and web), `server/` (Fastify 5 API, PostgreSQL 16 + PostGIS 3.4), `web/` (React 18, Vite, Arabic and English, RTL).
Architecture: `docs/03-engineering/architecture.md`. Database: `docker compose` only, host port **5433**. App: host port **3000**.

## Prerequisites

- Docker Desktop (running).
- Node.js 24 LTS or later (`node -v`).

Nothing is installed system-wide: npm packages stay in `app/node_modules`.

## 1. Secrets (git-ignored)

From the `app/` folder:

```bash
cp .env.example .env
cp .env.example .env.test
```

Set one long random password in both files, the same value in `POSTGRES_PASSWORD` and `DATABASE_URL` (`openssl rand -hex 24` makes one).

- `app/.env`: the development database, `DATABASE_URL=postgres://geo:<password>@127.0.0.1:5433/geoassets`.
- `app/.env.test`: the **test** database only. Change the database name to `geoassets_test`, and keep only `DATABASE_URL` and the password in it. Tests refuse to run against any other database.

Both files also need `APP_DB_PASSWORD` (another long random value, the same in both files). It is the password of the database role `geo_app`, the role the running app connects as (D-086). `npm run db:migrate` and `db:reset:test` set it on the role.

Never commit `.env`, `.env.test` or any real password. `.env.example` is the only env file in Git.

## 2. Database

From the repository root:

```bash
docker compose -f app/docker/compose.yml up -d db
docker compose -f app/docker/compose.yml ps    # wait for "healthy"
```

## 3. Install, migrate, test

From `app/`:

```bash
npm install
npm run db:migrate                                 # development database: applies migrations/*.sql in order, then loads the Kingdom boundary (data/boundary) when missing or changed
npm run db:load-country                            # only the boundary step, if you need it alone
npx cross-env NODE_ENV=test npm run db:reset:test  # test database: drop, create, migrate (needs NODE_ENV=test, D-070)
npm test                                           # shared, server (against geoassets_test), web
npm run lint
npm run build                                      # typecheck all packages and build the web app
```

`npm run db:reset:test` refuses to run unless `NODE_ENV=test` is set in the shell, and it only ever resets `geoassets_test`. The test suite applies pending migrations itself, so after a reset it needs no extra step.

## 3b. First administrator

After `npm run db:migrate`, create the first admin (the password is never stored in a file in Git):

```bash
ADMIN_USERNAME=admin ADMIN_PASSWORD='<8+ characters, a letter and a digit>' npm run user:create-admin
# or: npm run user:create-admin -- --username admin --password '...' --full-name 'System Administrator'
```

## 4. Run the app (development)

Two terminals, from `app/`:

```bash
npm run dev:server   # API on http://localhost:3000, health at /api/health
npm run dev:web      # pages on http://localhost:5173 (proxies /api to port 3000)
```

Check the API: `curl http://localhost:3000/api/health` returns `{"ok":true,"db":true}` when the database is up, and `503` with `{"ok":false,"db":false}` when it is not.

The placeholder page opens in Arabic (RTL) by default. The **English** button switches to English (LTR) and the choice is remembered on the device.

## What is in the schema (migrations/001_init.sql)

- All tables from architecture section 5: `app_user`, `user_district`, `category`, `asset`, `asset_photo`, `asset_history`, `boundary`, `import_job`, `session`, plus `schema_migrations`.
- Extensions `postgis` and `citext`; the asset number sequence `asset_no_seq` (`GA-000001`).
- The three seed categories with a 10 m nearby distance (D-046).
- SQL `ga_norm_ar()`, the same Arabic normalization as `normalizeArabic()` in `shared/`, used by the unique keys on category names.
- The role `geo_app`: `asset_history` is insert-only for it (no UPDATE, DELETE or TRUNCATE, NFR-009).

## Known limits in this scaffold

- The app currently connects as the database owner (`geo`). Owner rights bypass the `geo_app` grants, so the history rule is proven by the tests (which use `SET ROLE geo_app`) but not yet enforced for the running app. Connecting the app as `geo_app` needs a login password set by the migration runner; this is decided before TASK-007 (see the handoff).
- Production start (`npm start`) runs the TypeScript source with `tsx`. A compiled build and the `app` and `caddy` services come with TASK-014.
