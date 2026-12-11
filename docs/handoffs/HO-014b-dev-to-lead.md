# HO-014b: Packaging, HTTPS, backup, seed (TASK-014b)

From: Developer   To: Lead   Ref: TASK-014b
Type: Handoff   Status: SUBMITTED   Date: 2026-12-12

## What changed

| File | What |
|---|---|
| `app/docker/compose.yml` | Real stack: `db`, `app`, `caddy`, `backup`; volumes `pgdata`, `photos`, `backups` (or `BACKUP_DIR` folder), `caddy-data`. DB published on `127.0.0.1:${DB_HOST_PORT:-5433}` only; app has no published port. Ports and backup settings come from variables with defaults. |
| `app/docker/Dockerfile` (+ `Dockerfile.dockerignore`, `app-start.sh`) | One multi-stage file: `build` (npm ci, web build incl. ArcGIS assets), target `app` (Node 22, runs migrations then the server as non-root, from TypeScript with tsx), target `caddy` (Caddy 2 with the built web pages in `/srv`). No `.env` is copied into an image. |
| `app/docker/Caddyfile` | `tls internal`; `/api/*` goes to `app:3000`; everything else is the built web app with `index.html` fallback; long cache for hashed assets and `/arcgis-assets`. |
| `app/docker/backup/` (`Dockerfile`, `backup.sh`, `restore.sh`) | Nightly `pg_dump -Fc` plus `photos.tar` into `/backups/geoassets-YYYYMMDD-HHMMSS/`, written to a temp folder and renamed on success, retention `BACKUP_KEEP` (7), failures logged with time and reason, retry next night. `backup.sh now` makes one at once. `restore.sh <name> [scratch-db]`. |
| `app/package.json` | New scripts `start`, `seed:10k`, `seed:10k:remove` (re-read just before editing; nothing else touched, no dependency added). |
| `app/.env.example` | New commented variables: `SITE_ADDRESS`, `HTTP_PORT`, `HTTPS_PORT`, `DB_HOST_PORT`, `BACKUP_TIME`, `BACKUP_KEEP`, `BACKUP_DIR`. |
| `tools/seed/seed-10k.mjs` | `seed` / `remove` / `count`. 10,000 assets, only in districts wholly inside the Eastern Province (394 distinct districts used), random category and status (70 / 20 / 10 %), no photos, one `import` history entry each, name tag `SEED10K-nnnnn`. `seed` removes an earlier seed first (idempotent). |
| `docs/06-release/install-guide.md` | DRAFT: settings, start, first admin, boundaries, trust the CA on phones, backup, restore, update, seed, troubleshooting. |

No file in `app/web/src` or the server modules was touched.

## How to run

From `app/docker`: `docker compose --env-file ../.env up -d --build` (the `--env-file` is needed because compose reads `${POSTGRES_PASSWORD}` for the app's database URL; `.env` in `app/` is not the compose project folder). Then the first admin and boundaries (install guide section 4). Seed from `app`: `npm run seed:10k`, `npm run seed:10k:remove` (needs `DATABASE_URL` in `app/.env` or the environment).

## Test environment (deviation, see below)

The dev `db` container (`geoassets-db-1`, port 5433) was left untouched and running. The full stack was run as a separate compose project: `-p geoassets-pkg`, with `HTTP_PORT=8080 HTTPS_PORT=8443 DB_HOST_PORT=5434` set in the shell. It used the same `app/.env` values (no new secret) and its own fresh volumes. The `pkgadmin` password was generated at random, kept in a scratch file outside the repo.

## Acceptance results

| # | Step | Command / how | Result |
|---|---|---|---|
| 1 | Clean build and start, fresh volumes | `docker compose -p geoassets-pkg --env-file ../.env up -d --build` | PASS. 2 min 52 s (cold, includes image pulls and the web build). `ps`: app, backup, caddy, db all `healthy`. |
| 2 | HTTPS health | `curl -k https://localhost:8443/api/health` | PASS: `{"ok":true,"db":true}`, HTTP 200, 15 ms. |
| 3 | Web pages and ArcGIS assets from the stack | `/map` (SPA fallback), `/arcgis-assets/esri/themes/light/main.css` | PASS: both 200. HTTP port 80 answers 308 to https. |
| 4 | Migrations on start, first admin, boundaries | `exec app npm run user:create-admin`, `exec app npm run db:load-boundaries` | PASS. Admin created. Boundaries: 12 provinces, 23 municipalities, 13 sub-municipalities, 433 districts (4 skipped for no code, the loader's known rule), 10 s. |
| 5 | Login and writes over HTTPS | Login via UI (Playwright) and via curl (secure cookie, Origin check behind Caddy); created an asset with a photo | PASS. |
| 6 | Seed 10,000 | `node tools/seed/seed-10k.mjs seed` | PASS. 0.9 s. 10,000 of 10,000 inside the Eastern Province (`ST_Covers` on province 105), 394 districts, 3 categories x 3 statuses all populated, 10,000 `import` history rows, 0 photos. Seeding again replaced the earlier seed (idempotent). |
| 7 | Remove seed | `... remove` | PASS. 0.9 s. 0 seed assets left, history rows of the seed gone, the other asset untouched. |
| 8 | Timings (headless Chromium, software WebGL, 1366x900, Arabic, over HTTPS, 10,000 assets, 3 runs) | scratch Playwright script (not committed) | List first row: 181 / 95 / 96 ms, median **96 ms** (limit 2 s) PASS. Map clusters drawn (10,000 assets): **5,031 / 2,181 / 1,813 ms from map start**, median **2,181 ms** (limit 3 s) PASS on the median. The first run (cold browser cache, nothing cached, Caddy compressing on the fly) was 5.0 s, over 3 s. No page errors. Screenshot checked: map, Eastern Province clusters, Esri base map. |
| 9 | Backup | `exec backup backup.sh now` | PASS. 0.9 s, 3.6 MB with 10,001 assets; `db.dump` + `photos.tar` (contains the uploaded photo). Time zone is Riyadh (+03). |
| 10 | Retention | 9 manual backups in a row | PASS. After the 8th and 9th the oldest was removed; 7 remained. |
| 11 | Scheduled nightly trigger | A second backup container with `BACKUP_TIME` two minutes ahead | PASS. It fired at 01:57:15 and created the backup. |
| 12 | Restore test (scratch DB) | `exec backup restore.sh <name> geoassets_restore`, then row counts live vs restored | PASS. Live and restored are identical: assets 10001, photos 1, users 1, categories 3, history 10001, boundaries 481; asset `GA-040407` present; `geo_app` still has no UPDATE on `asset_history`. 1.4 s. |
| 13 | Restore test (full, "clean machine") | Stopped `app` and `caddy`; added an asset with a photo after the backup (2 photo files on disk); `exec backup restore.sh <name>`; started again | PASS. Database replaced (10,001 assets, 10,001 history rows; the asset made after the backup is 404), photos restored to exactly 1 file, the old photo is served (200, `image/jpeg`), login works with the same password (the app start re-sets the `geo_app` password). |
| 14 | DB not exposed, no secrets | `docker ps` shows `127.0.0.1:5434->5432` (dev: `127.0.0.1:5433`); grep of the repo for the test password finds nothing; `git status` shows no `.env` file; images are built without `.env` | PASS |
| 15 | Lint and tests | `npm run lint`, `npm test` in `app` | PASS. Lint clean. shared 15, server 534, web 376 tests all pass (the web count includes TASK-014a's work in the tree at that moment). |

## Deviations from the brief

1. **The web pages and the ArcGIS files are served by Caddy, not by the Node app.** The brief says "the app serves the built web pages and the ArcGIS assets". The server has no static-file code and I may not touch server modules, so the `caddy` image carries the built `dist` and the app container only serves `/api/*` (including photos). From the browser's point of view it is one site. This matches the spike (`spikes/https/README.md`: Caddy serves the front end and proxies `/api`). If you want the app to serve them, that is a server change.
2. **Separate compose project and ports for the test** (the dev DB owns 5433), as allowed. Defaults in the compose file stay 80 / 443 / 5433.
3. **`--env-file ../.env` is required** on every `docker compose` command (see "How to run").
4. **The app runs from TypeScript with `tsx`** (production dependency in the image), not compiled JavaScript. The workspace package `@geoassets/shared` is exported as `.ts`, so compiling would need a build step for it. Simple and it works; start-up is a few seconds slower.
5. The scheduled test left one stopped container, `pkg-sched-test`. I stopped it, but my attempt to delete it was blocked by the safety check, so it still exists (stopped). Also stopped (not removed): the four `geoassets-pkg-*` containers. Their volumes (`geoassets-pkg_*`) hold the test data. To clean up: `docker compose -p geoassets-pkg --env-file app/.env down -v` from `app/docker` and `docker rm pkg-sched-test`. I did not run these.

## Known limitations

- **US-051 AC4 (backup folder missing or full)** is implemented (checks the folder, logs time and reason, retries next night) but I did not run a failure case.
- The Arabic version and the one-page restore sheet (US-051 AC5) are not written; the guide is English only and the restore section is about a page.
- The first map load on a cold browser took 5.0 s in my run (median of 3 is 2.2 s). Caddy compresses large files on the fly; pre-compressed files would help a first visit. Not done (keeping it simple).
- With non-default ports the HTTP-to-HTTPS redirect points to port 443 (Caddy does not know the host port). Only matters in tests.
- The app logs every request, including the container health check every 10 s (the server's logger setting). Not changed (server file).
- Stopping the app container ends with exit code 1 (no graceful shutdown handler in the server). No data effect seen.
- `npm`/node prints "../.env not found. Continuing without it." in the container (the scripts use `--env-file-if-exists`). Harmless.
- Windows `BACKUP_DIR` must use forward slashes and exist; a bind mount to a Windows drive was not tested (named volume `backups` was).

## Revision 1: cold map load (Lead review)

Changes (all in my files):
1. `app/docker/precompress.mjs` (new): a build step with Node's zlib that writes `.br` and `.gz` next to every JS, CSS, JSON, HTML, SVG, WASM and PBF file of `web/dist` (1,870 files, 46.5 MB to 13.0 MB brotli). The Dockerfile runs it after the web build; `Caddyfile` uses `file_server { precompressed br gzip }`. The main script went from 425,638 bytes to 112,350 bytes on the wire (`Content-Encoding: br`).
2. Cache headers were already in the Caddyfile and are confirmed: `/assets/*`, `/arcgis-assets/*`, `/fonts/*` return `Cache-Control: public, max-age=31536000, immutable`; every other path (including `index.html`) returns `no-cache`.
3. The image now builds the web pages with `vite build` only (the `tsc --noEmit` type check stays in `npm run build` / the test pipeline). Reason: the first rebuild failed because TASK-014a's unfinished `web/test/import.test.tsx` had a type error, and a work-in-progress test file should not block an image build. Say if you want the type check back in the Dockerfile.

Measurements (stack rebuilt, 10,000 seed assets, headless Chromium with software WebGL, 1366x900, Arabic, HTTPS; the machine was idle at 23 % CPU). Cold = a new browser context each time (empty cache), including login; warm = same context, page reloaded. Time from the map page start to clusters drawn:

| Run | Cold | Warm |
|---|---|---|
| 1 | 1,837 ms | 1,666 ms |
| 2 | 1,855 ms | 2,423 ms |
| 3 | 1,971 ms | 1,576 ms |
| Median | **1,855 ms** | **1,666 ms** |

All six are under 3 s. From navigation start the cold runs were 2,231 / 2,052 / 2,177 ms.

Honest caveat: I cannot prove how much of the earlier 5.0 s was the missing compression. A first measurement of this rebuilt stack gave 5.2 to 9.9 s (cold and warm alike) while another process was running about four headless browsers (CPU 86 %); I discarded it and waited for an idle machine. The earlier 5.0 s run may have had the same kind of contention. The API is not the cause: `/api/assets/map` is 708 KB in about 60 ms. Software WebGL makes the figures sensitive to other CPU load, so QA should measure on an idle machine. The largest wire files now are `index-*.js` (112 KB brotli) and the ArcGIS worker chunk (96 KB brotli, loaded by each of the workers, served from cache after the first).
