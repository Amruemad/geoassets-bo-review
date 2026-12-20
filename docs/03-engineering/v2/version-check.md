# Version and dependency check (V2-T0)

Status: SUBMITTED (Developer, 2026-12-20). Checked on 2026-12-20 on Node 24.24.0. Starting table: project specification section 6 (checked 2026-12-16).

## Components

| Component | In use | Support statement (source, date) | Decision |
|---|---|---|---|
| Node.js | **24.24.0 LTS** (was 22.23.5); `engines` `>=24`, Docker `node:24-bookworm-slim` | Specification section 6, 2026-12-16: Node 22 is maintenance only and ends 2027-04-30. Node 24 is the current LTS line; its end date (April 2028 per the nodejs.org release schedule) was **not re-fetched** in this task: confirm at release. | Upgraded. Lint, build and all tests give the same counts as on Node 22 (handoff HO-022). Image runs v24.24.0 |
| PostgreSQL | 16 (image `postgis/postgis:16-3.4`) | Specification section 6, 2026-12-16: supported until 2028-11-09. Not re-checked. | Keep |
| PostGIS | 3.4 | Same image. | Keep |
| Fastify | 5 | Specification section 6, 2026-12-16: current major; v4 retired 2025-06-30. | Keep |
| React | 18 | Specification section 6, 2026-12-16: security fixes only; 19 is current. | Keep for 2.0.0 |
| ArcGIS Maps SDK for JavaScript | **4.34.8** (`@arcgis/core`) | Esri life-cycle page (https://support.esri.com/en-us/products/arcgis-maps-sdk-for-javascript/life-cycle), checked 2026-12-20: **no retirement date is published for 4.34**. The page lists 5.1 (general availability 2026-06-25, retirement 2029-06-26). Esri moved to semantic versioning with 5.x. | Keep. Upgrade to 5.x is a future item; re-read the page at release |
| Caddy | image `caddy:2` | Image tag only; not re-checked. | Keep |
| sharp, argon2, zod | as in `package-lock.json` | No `npm audit` finding for them (below). | Keep |

`@types/node` was raised from `^22.19.0` to `^24.0.0` to match the runtime; the lock file changed only for that.

## npm audit (2026-12-20, Node 24, whole workspace)

11 findings: 2 critical, 2 high, 7 moderate. None can be fixed by a patch or minor update, so nothing was changed (rule of the brief).

| Package | Severity | Where it comes from | Why not fixed now | Decision |
|---|---|---|---|---|
| `exceljs` (direct), `unzipper` | high | CSV/Excel import (server) | Fix is `exceljs@1.7.0`, a **major** (downgrade) change. The import code is deleted in **V2-T2**, which removes `exceljs`, `csv-parse`, `iconv-lite` and `yauzl` | Resolved by removal in V2-T2; re-run the audit then |
| `archiver`, `archiver-utils`, `glob`, `rimraf`, `uuid`, `zip-stream` | moderate | Dependencies of `exceljs` | Same | Removed with `exceljs` |
| `vitest` (direct), `tinypool` | **critical** | Test runner only (dev dependency, not in the Docker image, never reachable from the network) | Fix is `vitest@5.1.2`, a **major** upgrade of the test runner. It would touch every test config in the correction release | Recorded, not fixed. Accepted risk: tests run only on the developer machine against the developer's own code. Upgrade is proposed as a separate maintenance item after 2.0.0 |
| `@vitest/mocker` | moderate | Part of vitest | Same | Same |

Re-run `npm audit` at V2-T2 (expect the exceljs group to disappear) and at release (V2-T11).
