# HO-022: Developer to Lead, TASK-034 (V2-T0 safety net)

From: Developer   To: Lead   Ref: TASK-034-T0   Type: Handoff   Status: **SUBMITTED** (not approved; awaiting Lead review)

Start 2026-12-20 15:23 EST (Docker was not ready until about 15:27; baseline began 15:28). End 2026-12-20 15:49 EST. Clock is the machine clock (EST); the backup container prints Riyadh time (UTC+3).

## Test counts (lint clean, build clean in both runs)

| Suite | Baseline Node 22.23.5 | Node 24.24.0 | Node 24 + new test |
|---|---|---|---|
| shared | 3 files, 15 tests | 3 / 15 | 3 / 15 |
| server | 32 files, 548 tests | 32 / 548 | 33 / 551 (+3 new) |
| web | 37 files, 448 tests | 37 / 448 | 37 / 448 |

Failed: 0 everywhere. No new failure. The test database was reset once (`db:reset:test`) before the baseline.

## Node 24
`engines` in `app/package.json` (the only one) is `>=24.0.0`; `@types/node` `^24.0.0` (lock file changed for that only); both `node:22-bookworm-slim` in `app/docker/Dockerfile` are `node:24-bookworm-slim`; docs and the Windows installer check updated (list below). `docker build --target app` succeeded and `node --version` in the image printed `v24.24.0`. I did not start the whole stack (it needs the DB and secrets); the container CMD was not run.

## Restore drill outputs (development database, 331 assets, 302 photos)
`npm run backup`: `OK backup geoassets-20261220-164224 (3.6M)`, `db.dump: OK`, `photos.tar: OK`, `BACKUP_FOLDER=geoassets-20261220-164224`.

`npm run restore-drill` (exit 0):
```
Drill: backup geoassets-20261220-164224 -> database geoassets_drill (live database geoassets is not touched)
Row counts (source / restored):
  app_user: 25 / 25   category: 11 / 11   asset: 331 / 331   asset_photo: 302 / 302
  asset_history: 589 / 589   boundary: 481 / 481   session: 0 / 0
Photo files (source / restored): 302 / 302
PASS
```
(one line per table in the real output)

`npm run restore-drill -- --simulate-loss` (exit 1; removes one `asset_history` row from the scratch copy):
```
  asset_history: 589 / 588
Photo files (source / restored): 302 / 302
FAIL:
  - table asset_history: source 589, restored 588
```
The scratch database was dropped after both runs (checked: only `geoassets`, `geoassets_test`, `postgres` and templates remain). The first try of the simulation deleted an `asset` row, was refused by a foreign key and wrongly printed PASS; I fixed it (delete a history row, and fail if the deletion errors) and re-ran. The outputs above are from the fixed version.

## Duplicate-category report
`npm run categories:duplicates` (root script, runs in a `READ ONLY` transaction). Dev database: "No category name collisions.", exit 0. Test `server/test/categories-duplicates.test.ts` (3 tests, written first and seen failing for the missing module): English pair differing by case and spaces, Arabic pair differing by spaces, clean case with a row-count check. The current unique indexes already refuse these names, so the test drops them inside a transaction that is rolled back. The exit code 1 path is in the CLI but was not run against real data (no collision can exist in the dev database).

## npm audit and versions
`docs/03-engineering/v2/version-check.md`. 11 findings (2 critical, 2 high, 7 moderate); none fixable with a patch or minor update, so none changed. High: `exceljs`/`unzipper` (removed in V2-T2). Critical: `vitest`/`tinypool` (test runner only; fix is a major upgrade to vitest 5; recorded, not applied). Esri: no retirement date published for 4.34 (life-cycle page checked 2026-12-20, lists 5.1 retiring 2029-06-26). Node 24's end date was not re-fetched; marked "confirm at release".

## Files changed
New: `app/scripts/safety-net.mjs`, `app/scripts/safety/backup-now.sh`, `app/scripts/safety/restore-drill.sh`, `app/server/src/modules/categories/duplicates.ts`, `app/server/src/cli/categories-duplicates.ts`, `app/server/test/categories-duplicates.test.ts`, `docs/06-release/restore-runbook.md`, `docs/03-engineering/v2/version-check.md`, this handoff.
Edited: `app/package.json` (engines, @types/node, scripts `backup`, `restore-drill`, `categories:duplicates`), `app/package-lock.json`, `app/server/package.json` (script), `app/docker/Dockerfile`, `app/README.md`, `app/scripts/windows/install-services.ps1` (Node 24 check), `docs/03-engineering/architecture.md`, `docs/06-release/deployment-windows-native.md`, `install-guide.md`, `install-guide-ar.md`, `technology-and-architecture.md`, `technology-and-architecture-ar.md` (Node 22 to 24). Not committed. Generated and git-ignored: `app/data/backups/geoassets-20261220-164224/`.

## Problems and open points
1. Root `README.md` line 26 still says "Node.js 22" (outside `app/` and `docs/`, so not edited). Specifications, decision log, approval log and old handoffs still mention Node 22 as history; left as records.
2. The drill compares the backup with the **live** data; anything written between backup and drill shows as a difference (stated in the runbook). Session rows can change while the app runs.
3. The nightly `backup.sh` does not write `SHA256SUMS`; only `npm run backup` does. The brief asked for the checksums in the pre-migration tool only.
4. The spec text mentions `npm run restore -- <folder>`; I provided `node scripts/safety-net.mjs restore <folder> --confirm` (not run, it is destructive) instead of an npm alias. Easy to add if wanted.
5. The drill was run on the development database (`geoassets`, compose project `geoassets`); the brief's "copy of release 1.2.1 data" in the specification was not separately available, and `--project geoassets-stack` was not exercised.
6. I did not touch the other Docker stacks that Docker Desktop restarted (`geoassets-stack`, `geoassets-pkg`); `geoassets-stack-db-1` had exited with code 255 at start-up and was still not running when I last listed containers; I left it.
7. No secret was printed or written. Team board: no open entry addressed to Developer or All; nothing posted.
