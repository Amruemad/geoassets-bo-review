# HO-013 · Developer to Lead · TASK-013 (CSV import, server part)

From: Developer   To: Lead   Ref: TASK-013
Type: Handoff   Status: SUBMITTED   Date: 2026-12-11
Nothing is committed.

## What changed
| Path | What |
|---|---|
| `app/server/src/modules/imports/` | `csv.ts` (reader), `columns.ts`, `duplicates.ts`, `upload.ts` (multipart, ZIP), `run.ts` (job), `report.ts`, `template.ts`, `routes.ts` |
| `app/server/src/app.ts` | one register line plus import (after `registerAssets`, which registers the multipart parser) |
| `app/server/src/core/messages/ar.json`, `en.json` | 57 new `msg.*` keys (`msg.import_*`, `msg.upload_failed`) |
| `app/server/src/modules/assets/service.ts`, `form.ts` | **outside my file list, see deviation 1** |
| `app/server/package.json`, `app/package-lock.json` | `csv-parse`, `iconv-lite`, `yauzl`, `exceljs`, dev `@types/yauzl` (project only) |
| `app/server/test/imports-*.test.ts` (6 files), `imports-helpers.ts` | 73 tests |
| `docs/04-implementation/TASK-013-import-notes.md` | API contract |
| `docs/team/team-board.md` | TB-034 |

No migration needed (`import_job` already exists).

## How to run
`cd app && npm test && npm run lint && npm run build` (DB on 127.0.0.1:5433).

## Test results
- `npm test`: server **29 files, 523 tests passed**; web 12 files, 186 passed.
- `npm run lint`: 0 errors. `npm run build`: passes.
- **1,000-row import (admin, 3 categories, no photos, full app, test DB): 5.64 s** from POST to a finished report (earlier runs 7.94 s and 5.88 s). About 5.6 ms per row.
- Two mutations checked (ownership check removed, formula prefix removed): the tests failed as they should.

## Checklist
- [x] `npm test`, `npm run lint`, `npm run build` pass.
- [x] Every server AC of US-033, 034, 035, 036, 040, 049, 050 tested (AC-UI items and the manual Excel 2016 steps excluded); permission rows pass (POST, GET report, report.csv, template for admin, Data Entry, other Data Entry, Viewer, logged out).
- [x] Same validation as the form: rows go through `createAsset()` (shared code path, one orchestration); report counts correct.
- [x] No path traversal from ZIP entries (yauzl refuses `../`, `/x`, `C:\x`; files are written under counters, stored photos get UUID names); 500 MB total and 10 MB CSV/photo limits tested at the exact boundary; SQL is parameterized.
- [x] Traceable: test names carry story and AC.

## AC to test
| Story | File, group |
|---|---|
| US-033 AC1 to AC4, AC6 (AC5 automatic part) | `imports-template` |
| US-034 AC1 to AC10 | `imports-rows`, `imports-csv` (reader), whole-file refusals |
| US-034 AC11, US-050 AC4, AC5 | `imports-access` |
| US-035 AC1 to AC11 | `imports-rows` "exact duplicates" |
| US-036 AC1, AC3, AC4 | `imports-access` "download the report" |
| US-040 AC1 to AC3 | `imports-rows` "geofencing" |
| US-049 AC1 to AC8 | `imports-photos` |
| US-050 AC1 to AC3 | `imports-rows`, `imports-access` "progress" |
Speed: `imports-timing`.

## Deviations and decisions for your review
1. **I edited two files I do not own**, minimally and additively, to reuse instead of copy: `assets/service.ts` (`createAsset` gets an optional `ImportMode` argument and an overload; the form path is unchanged and its 160+ tests still pass) and `assets/form.ts` (optional `missing` on `UploadedPhoto`). Reason: history action `import`, no photo required, duplicate skip and "nearby is a flag, not a confirmation" are one-line differences inside the same transaction.
2. **POST answers 202 and the rows run in the background**; the page polls `GET /imports/:id`. This avoids any request time-out (US-050). A job running when the server stops stays `running` (no recovery).
3. **Duplicate check runs before the photos** (after the place checks), so a skipped row never processes photos. D-032 does not place it.
4. **The report CSV has a fifth column, `name`**, after the four in US-036 AC1; AC3 (formula prefix on the name) cannot be met without it.
5. Template: header is English only (as AC1); drop-downs use "warning" style because the import accepts both languages; data sheet and instructions sheet names are localized, the hidden sheet is `Lists`.
6. A ZIP with an entry name that points outside its folder is refused as a whole (`zip_invalid`).
7. Reason codes are `import.*` as in the stories; their message keys are `msg.import_*` (the message test only allows `msg.[a-z_]+`).
8. `IMPORT_MAX_UPLOAD_BYTES` env var exists only so tests can hit the 500 MB boundary.
9. `exceljs` brings transitive packages with `npm audit` findings (unzipper, archiver, uuid). We only write workbooks, never read uploaded ones.
10. A test I wrote first changed the radius of a seeded category and leaked it into other suites; fixed (own `T9` category). Test DB radii were reset to 10.

## Known limitations
No restart recovery for running jobs; the template Excel 2016 round trip (AC5 manual) and AC-UI items are for QA/page task; Node's request timeout for very slow 500 MB uploads is not changed.
