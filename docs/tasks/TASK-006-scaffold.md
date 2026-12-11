# TASK-006: Scaffold — monorepo, database, migrations, tests, design tokens

| Field | Value |
|---|---|
| Phase | 04 |
| Assignee | developer (Sonnet, D-085) |
| Depends on | Phase 02 APPROVED, Phase 03 APPROVED (2026-12-11) |
| Can run in parallel with | none (TASK-007 and TASK-008 build on it) |
| Status | APPROVED (Lead, 2026-12-11) |
| Time spent | start 2026-12-11 (Lead brief) |

## Goal
A working skeleton that every later task builds on: `app/shared`, `app/server`, `app/web`, a PostGIS database in Docker with the full schema, a test database, green tests and lint, and the Phase 02 light/dark tokens in the web app.

## Approved inputs
- `docs/03-engineering/architecture.md` §2 stack, §3 runtime, §4 code layout, §5 data model, §10 testing (APPROVED).
- `docs/03-engineering/plan.md` §2 and §4 Definition of done.
- `docs/02-product-design/design-system.md` (tokens, light and dark, D-071, D-075, D-078) and `docs/02-product-design/brand/fonts/` (IBM Plex Sans Arabic, self-hosted, split `unicode-range`).
- Decisions D-020, D-042, D-046, D-056, D-066, D-070, D-075, D-082, D-083, D-085.
- Skills: `test-driven-development`, `geo-postgis`, `bilingual-rtl`.

## Rules
- Docker Desktop is already running. You may run `docker compose` for this project only. Do not change Docker settings or install anything system-wide; npm packages go into the project.
- No secrets in Git: `.env.example` only, `.env` / `.env.test` are git-ignored (already in `.gitignore`).
- Host ports: db 5433 (not 5432), app 3000. The test DB is a second database `geoassets_test` in the same container.
- Keep it simple: no ORM, no extra services, no layers beyond route + module file.

## Expected outputs
- `app/package.json` (npm workspaces: shared, server, web), TypeScript strict, ESLint (rule: no `dangerouslySetInnerHTML`), Prettier optional.
- `app/shared/src/`: `normalizeDigits()` (Arabic-Indic and Persian digits → ASCII), `normalizeArabic()` (for name uniqueness: strip tatweel and diacritics, unify alef forms), enums `STATUS` (`good`/`maint`/`out`) and `ROLE` (`admin`/`data_entry`/`viewer`), with unit tests.
- `app/server/`: Fastify 5 app with `GET /api/health` → `{ ok: true, db: true }` (checks the DB), pg pool, config from env (`DATABASE_URL`, `PORT`, `NODE_ENV`), and a migration runner (`npm run db:migrate`) that applies `migrations/*.sql` in order and records them.
- `app/server/migrations/001_init.sql`: every table in architecture §5 (`app_user`, `user_district`, `category`, `asset`, `asset_photo`, `asset_history`, `boundary`, `import_job`, `session`) with the keys, uniques, GiST and partial indexes listed there; `citext` and `postgis` extensions; the `asset_no` sequence and `GA-000001` format; the 3 seed categories from D-046; an app DB role that has **no UPDATE/DELETE on `asset_history`** (NFR-009).
- `npm run db:reset:test` that refuses to run unless `NODE_ENV=test` (D-070), then drops and re-migrates `geoassets_test`.
- `app/server/test/`: Vitest tests run against `geoassets_test`: health route, migration applied (tables exist), history table refuses UPDATE for the app role, asset number format.
- `app/web/`: Vite + React 18 + react-router, i18next with `ar.json` / `en.json` (Arabic default, `dir="rtl"`), a `tokens.css` holding the light and dark semantic tokens copied from design-system.md with `[data-theme]` and `prefers-color-scheme`, the font-face rules, and one placeholder page showing the app name in both languages.
- `app/docker/compose.yml`: `db` (`postgis/postgis:16-3.4`, volume `pgdata`, healthcheck). Add `app`, `caddy` and `backup` services as commented stubs only; TASK-014 completes them.
- `app/.env.example` and `app/README.md` (how to start: compose up db, migrate, test, dev).
- Handoff `docs/handoffs/HO-006-dev-to-lead.md` (SUBMITTED) with the commands you ran and their output summary.

## Acceptance checklist (Lead reviews against this)
- [ ] `docker compose -f app/docker/compose.yml up -d db` starts a healthy PostGIS.
- [ ] `npm install`, `npm run db:migrate`, `npm test`, `npm run lint`, `npm run build` all pass from `app/`.
- [ ] Every §5 table, index and unique exists; history UPDATE/DELETE refused for the app role (test proves it).
- [ ] `db:reset:test` refuses without `NODE_ENV=test`.
- [ ] Web app builds; the page is Arabic RTL by default, switches to English LTR; light and dark tokens both present; fonts load from local files (no Google Fonts, no CDN).
- [ ] No secrets committed; ports 5433/3000.
- [ ] Bilingual and RTL considered · Mobile considered (viewport meta, fluid layout) · Permissions considered (roles enum, history grants) · Traceable (FR/NFR IDs in handoff).

## Review notes
Filled in by the Lead.
