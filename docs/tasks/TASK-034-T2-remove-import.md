# TASK-034-T2: Remove CSV import (V2-T2)

| Field | Value |
|---|---|
| Phase | 04 (correction cycle) |
| Assignee | developer (model: sonnet) |
| Branch | `release/2.0.0` (checked out; do **not** commit, push or switch branches; the Lead commits) |
| Depends on | V2-T1 (done and committed) |
| Specification | `docs/03-engineering/v2/task-specifications-v2.md` section V2-T2; `project-specification.md` sections 2 and 4; skills `role-permissions`, `test-driven-development` |
| Status | NOT STARTED: stopped by the submitter 2026-12-20; partial agent work stashed, unreviewed |
| Time | Record start and end clock times (`date`) in your handoff |

## Goal
Remove the CSV, Excel-template and ZIP-photo import completely from code, tests and dependencies. It is out of scope (future proposal). **No schema change now:** the table `import_job` stays until V2-T10; no code may read or write it after this task.

## Do
1. Server: delete `app/server/src/modules/imports/` and its registration; remove the import endpoints (`/api/imports*`, template download) so they return 404; remove `ImportMode`/import-only options from the asset service and anything only the import used. **Before deleting any helper, search for other users** (for example the Arabic name normalisation, photo processing, the nearby check): keep everything the asset create/edit/list/search still uses, move it if it lives inside `imports/`.
2. Web: delete `app/web/src/pages/import/`, its route, the navigation item, links and the Import entry in `permissions.ts`; remove `msg.import_*`, `import.*` and related keys from `ar.json`, `en.json` (server and web) while keeping key parity.
3. Dependencies: remove `csv-parse`, `iconv-lite`, `yauzl`, `@types/yauzl`, `exceljs` (and anything only they needed) from `app/server/package.json`; update `package-lock.json` with `npm install` (registry only, no other change); `npm ls` must show none of them. Run `npm audit` and record the new counts (the two high findings from V2-T0 should disappear).
4. Tests: delete every `imports-*` test (server and web); delete the import rows from `permission-matrix.test.ts` (its completeness test must still pass); add a test that `/api/imports` and the template route return 404 for admin, viewer and anonymous-with-session, and that no navigation entry exists.
5. Nothing else changes: do not touch history, deleted-assets, boundaries, dashboard, categories or assets behaviour. Do not edit docs other than your handoff, except to note in the handoff which user guides mention import (the Lead updates the guides in V2-T11).

## Acceptance checklist (the Lead reviews against this)
- [ ] `grep -rniE "import(s)?/|ImportMode|csv|exceljs|yauzl|iconv|import_job" app/server/src app/web/src app/shared/src` shows nothing except the migration history and a comment naming the dropped table, if any (list what remains)
- [ ] The five dependencies are gone from `npm ls`; audit counts reported
- [ ] 404 tests present for the import routes; matrix completeness test passes
- [ ] Lint, build and the whole suite pass on Node 24 (`C:\Users\Lenovo\AppData\Local\nvm\v24.24.0` first on PATH; do not run `nvm use`); give counts before and after (before: shared 15, server 610, web 427) and say how many tests were deleted
- [ ] No secret printed or committed; no commit
- [ ] Handoff `docs/handoffs/HO-024-developer-to-lead.md`, status SUBMITTED, with times, files deleted/changed, helpers moved or kept and why

## Review notes
Filled in by the Lead.
