# HO-006 · Developer to Lead · TASK-006 (scaffold)

From: Developer   To: Lead   Ref: TASK-006
Type: Handoff   Status: SUBMITTED   Date: 2026-12-11
Time: about 2 h (start about 19:00, submit 21:15 local)

## What changed (nothing committed)

| Path | What |
|---|---|
| `app/package.json`, `app/package-lock.json` | npm workspaces `shared`, `server`, `web`; root scripts `build`, `test`, `lint`, `dev:server`, `dev:web`, `db:migrate`, `db:reset:test`. Tooling in root devDependencies. |
| `app/tsconfig.base.json`, `app/eslint.config.js` | TypeScript strict. ESLint 9 flat config with `react/no-danger` set to error. |
| `app/shared/src/` | `normalizeDigits()` (Arabic-Indic, Persian, and `٫`), `normalizeArabic()`, `STATUS`, `ROLE`, and the `Status` and `Role` types. |
| `app/shared/test/` | 15 unit tests (digits, Arabic, enums). |
| `app/server/src/` | `config.ts` (env only), `app.ts` (Fastify 5 factory), `modules/health.ts`, `migrate.ts`, `db-reset.ts`, `cli/migrate.ts`, `cli/reset-test-db.ts`, `server.ts`. |
| `app/server/migrations/001_init.sql` | Every table, index and unique key from architecture section 5, `postgis` and `citext`, `asset_no_seq` (`GA-000001` format), `ga_norm_ar()`, 3 seed categories (D-046), role `geo_app`, grants. |
| `app/server/test/` | 38 API, DB and unit tests against `geoassets_test` (health, migration objects, history grants, asset number, SQL and TS normalizer parity, config, reset guard). |
| `app/web/src/` | Vite and React 18 page with react-router and i18next. `styles/tokens.css` (light, dark, `prefers-color-scheme`, six `@font-face` rules), `styles/app.css` (logical properties only), `i18n/ar.json`, `en.json`, `index.ts`. |
| `app/web/test/` | 70 tests: token names in both themes, dark block identical in `[data-theme]` and in the media rule, D-078 Good colours, font files exist, no external URLs, translation keys identical in `ar.json` and `en.json`, Arabic default, rtl/ltr. |
| `app/web/public/fonts/` | The six IBM Plex Sans Arabic WOFF2 files and the OFL licence (copied from `docs/02-product-design/brand/fonts/`). `favicon.svg`. |
| `app/docker/compose.yml` | `db` (`postgis/postgis:16-3.4`, volume `pgdata`, healthcheck, host `127.0.0.1:5433`). `app`, `caddy`, `backup` as commented stubs. |
| `app/.env.example` | Template. `app/.env` and `app/.env.test` exist on this machine only and are git-ignored. |
| `app/README.md` | Setup, run and test steps. |
| `.gitignore` | Added `!.env.example` so the template can be committed (see deviation 1). |
| `docs/04-implementation/TASK-006-scaffold-notes.md` | Implementation decisions. |
| `docs/team/team-board.md` | ACK lines for TB-001, 007, 008, 010, 013, 015, 018, 019, 020. |

## How to run (summary; full steps in `app/README.md`)

```
docker compose -f app/docker/compose.yml up -d db
cd app && npm install
npm run db:migrate
npx cross-env NODE_ENV=test npm run db:reset:test
npm test && npm run lint && npm run build
npm run dev:server     # API :3000, GET /api/health
npm run dev:web        # pages :5173, proxies /api
```

## Acceptance checklist (TASK-006)

| # | Line | Result | Evidence |
|---|---|---|---|
| 1 | `docker compose -f app/docker/compose.yml up -d db` starts a healthy PostGIS | **PASS** | `geoassets-db-1  postgis/postgis:16-3.4  db Up (healthy)  127.0.0.1:5433->5432/tcp`. `SELECT postgis_version()` returns `3.4 USE_GEOS=1 USE_PROJ=1 USE_STATS=1`. |
| 2a | `npm install` from `app/` | **PASS** | npm added 407 packages (411 audited). Audit notes in "Known limits". |
| 2b | `npm run db:migrate` | **PASS** | First run: `Applied: 001_init.sql`. Second run: `Database is up to date`. |
| 2c | `npm test` | **PASS** | shared 15/15, server 38/38 (7 files), web 70/70 (2 files). Exit 0. |
| 2d | `npm run lint` | **PASS** | `eslint .` exit 0. The `no-danger` rule was proven to fire on a temporary `dangerouslySetInnerHTML` file, which was then deleted. |
| 2e | `npm run build` | **PASS** | Three `tsc --noEmit` checks, then `vite build` (71 modules, JS 240 kB, 79 kB gzip). |
| 3 | Every section 5 table, index and unique exists | **PASS** | `migrations.test.ts`: 10 tables (incl. `schema_migrations`), 12 named indexes and unique keys, partial `WHERE (deleted_at IS NULL)` on the three active-asset indexes, GiST on `asset.location` and `boundary.geom`, extensions, sequence, seeds, action list. |
| 3b | History UPDATE and DELETE refused for the app role | **PASS** | `history-role.test.ts`: as `geo_app` (`SET LOCAL ROLE`), INSERT allowed; UPDATE, DELETE and TRUNCATE rejected with `permission denied`. Rolled back. |
| 4 | `db:reset:test` refuses without `NODE_ENV=test` | **PASS** | Without it: `db:reset:test refuses to run unless NODE_ENV=test`, exit 1. With `npx cross-env NODE_ENV=test`: `geoassets_test reset. Applied: 001_init.sql`. A guard test also refuses any database other than `geoassets_test`. |
| 5a | Web builds | **PASS** | See 2e. |
| 5b | Arabic RTL by default, English LTR on switch | **PASS** | Playwright (Chromium, 375 px and 1366 px), probe in scratchpad: default `lang="ar" dir="rtl"`, title and H1 in Arabic. Switch: `lang="en" dir="ltr"`, `GeoAssets`. Choice stored in `localStorage` (`ga-lang`). |
| 5c | Light and dark tokens both present | **PASS** | Light body `rgb(230,230,230)` (`#E6E6E6`). With the device set to dark: body `rgb(21,27,20)` (`#151B14`), text `#E6E6E6`, accents `#BAC8B1`. Token tests check both blocks have the same names. |
| 5d | Fonts load from local files; no Google Fonts, no CDN | **PASS** | All six faces report `loaded`, served from `/fonts/*.woff2` (HTTP 200). Probe recorded zero requests to any other host. `tokens.test.ts` checks the stylesheet has no `http(s)://` URL. |
| 6a | No secrets committed | **PASS** | `app/.env` and `app/.env.test` are ignored (`git check-ignore`). Scan of every file Git would track for the generated password: no match. Only `.env.example` (placeholders) is tracked. |
| 6b | Ports 5433 and 3000 | **PASS** | Database on host 5433 (bound to 127.0.0.1). API on 3000: `GET /api/health` returned `{"ok":true,"db":true}` HTTP 200; unknown route returned JSON 404. |
| 7 | Bilingual and RTL, mobile, permissions, traceable | **PASS, with notes** | See the section below. |

Servers started for the checks were stopped afterwards. The database container is still running (healthy).

## Bilingual, RTL, mobile, permissions, traceability

- **Bilingual and RTL:** all text is in `ar.json` and `en.json` with identical keys (test). The layout uses logical properties only. Arabic is the default and the switch works in both directions. `dangerouslySetInnerHTML` is banned by lint.
- **Mobile:** viewport meta is set and layout is fluid (`max-width`, `clamp()`). The placeholder was rendered at 375 px and 1366 px by the probe, and the Arabic 375 px screenshot was checked by eye. The full 360 px and RTL review belongs to the page tasks.
- **Permissions:** `ROLE` enum matches the three roles. The history table has no UPDATE, DELETE or TRUNCATE for the app role. No route exists yet, so no route-level permission checks are in this task.
- **Traceability:** FR-052 (language switch, placeholder only), FR-057 and NFR-016 (theme tokens, the tokens are built; the switch is TASK-010), NFR-009 (history insert-only, DB), NFR-012 (fonts and styles self-hosted), NFR-014 (status tokens defined), BR-018 (digits, `normalizeDigits`), D-007 (asset number), D-025, D-046 (seeds), D-075 and D-078 (tokens and Good colours).

## Deviations from the brief (please review)

1. **`.gitignore`:** the root file ignores `.env.*`, which also matches `.env.example`, so the brief's committed template could not be committed. I added `!.env.example`. Nothing else in the file changed.
2. **Vitest 3.2.7, not 4.x:** `npm install` with Vitest 4.1.12 failed inside npm's peer resolution (`Cannot read properties of null (reading 'edgesOut')`). Pinned `^3.2.4`.
3. **Reset guard without a forced `NODE_ENV`:** I did not put `cross-env NODE_ENV=test` in the npm script, because that would make the guard always pass. The shell must set `NODE_ENV=test`. `.env.test` does not contain it. The README uses `npx cross-env NODE_ENV=test npm run db:reset:test`.
4. **Compose reads secrets from `app/.env` with `env_file: ../.env`:** Compose interpolation would only read `app/docker/.env`. This keeps the password out of the compose file and lets the brief's command run from the repository root.
5. **Server "build" is a typecheck, and it runs from source through `tsx`.** A compiled production build needs TASK-014 (compose `app` service). `npm start` runs `src/server.ts` through `tsx`.
6. **`shared/tsconfig.json` was missing from my first pass.** Added.
7. **Schema additions beyond the literal section 5 text (all from the approved docs):** `asset_history.action` CHECK with `create, edit, status, delete, restore, import` (requirements list); `app_user` CHECK that geofencing is only on for `data_entry` (D-030); `asset_no_uq` and `asset_deleted_pair` constraints; `category` unique keys on `ga_norm_ar(name_ar)` and `lower(btrim(name_en))`, which implement "unique after normalization" without a separate column; `asset_photo` unique `(asset_id, position)`.
8. **Not added:** the `asset.name_norm` column that architecture section 7 mentions. Left to TASK-009, which owns name search and duplicates.
9. **Versions:** React 18.3.1 as the brief says. `react-router` 7.18 (supports React 18), `i18next` 27 and `react-i18next` 16 (latest that accept TypeScript 5). `@geoassets/shared` is a dependency of `web` but is not imported yet.
10. **Model:** this run of the Developer agent executed on Haiku 5.5, per the environment. D-085 says the Developer runs on Sonnet. Flagging so you can re-run on the right model if the review needs it.

## Decision needed: how the app connects as `geo_app` (before TASK-007)

The brief's requirement is "an app DB role with no UPDATE/DELETE on `asset_history`". Role `geo_app` exists and the tests prove its grants with `SET ROLE`. But the running app connects as the owner `geo` (a superuser in the Docker image), and owner rights bypass the grants. So the rule is not yet enforced for the running app. Options:

- **A (recommended):** the migration runner, when `APP_DB_PASSWORD` is set, runs `ALTER ROLE geo_app LOGIN PASSWORD …` (escaped with the pg client). The app's `DATABASE_URL` then uses `geo_app`. Owner is used only for migrations. Small change in `migrate.ts` plus one env variable.
- **B:** a separate migration role and an app role in the compose file. More moving parts.

I have not implemented either. Please decide. I will do A in TASK-007 unless you say otherwise.

## Known limits and open points

- **npm audit** (dev-only): 1 critical (`tinypool`, via `vitest` 3.2.7) and 1 moderate (`@vitest/mocker`). `npm audit --omit=dev` reports 0. `npm audit fix` would move to Vitest 5, a breaking change. Not changed; your call.
- **Database tests were not seen failing first:** the pure tests (shared, config, reset guard, web tokens and i18n) were run red before implementation. The database tests were written before the migration but I did not capture a separate red run against an empty database.
- **Test database:** `.env.test` contains only `DATABASE_URL` for `geoassets_test`. Session and lockout test settings (Q-057, D-070) come with TASK-007.
- **Lock file:** `app/package-lock.json` is new and should be committed with this task.
- **Placeholder page only:** no login, theme switch, or account menu yet (TASK-010).
- **Visual check:** screenshots were taken and checked for the Arabic mobile layout. The English desktop and dark-theme screenshots were checked by numbers, not by eye.

## Team board

ACK by Developer (2026-12-11, TASK-006) added to TB-001, TB-007, TB-008, TB-010, TB-013, TB-015, TB-018, TB-019 and TB-020. Re-read before submit: no new entries addressed to Developer or All. TB-031 posted to All about the `.gitignore` exception and the test database command.
