# TASK-034-T5: Asset rules (V2-T5)

| Field | Value |
|---|---|
| Phase | 04 (correction cycle) |
| Assignee | developer (model: sonnet) |
| Branch | `release/2.0.0` (checked out; do **not** commit, push or switch branches; the Lead commits) |
| Depends on | V2-T4 (done and committed) |
| Specification | `docs/03-engineering/v2/task-specifications-v2.md` section V2-T5; `project-specification.md` sections 3, 4, 7 (duplicate-safe saving, photo and file consistency, dates); `feature-design-v2.md` F2, F3, F7; skills `role-permissions`, `bilingual-rtl`, `test-driven-development` |
| Status | AI REVIEWED – ACCEPTED 2026-12-21 (not an approval) |
| Time | Record start and end clock times (`date`) in your handoff |

## Goal
Apply the asset rules of Business Analysis revision 6, make creation safe against retries, and make photo handling safe against failures. Read the spec sections above before coding; they are the source of truth.

## Rules to implement
1. Name 1-100 characters (`NAME_MAX` 100, server and web). Notes unchanged (<= 1000).
2. **One photo, 5 MB:** `MAX_PHOTO_BYTES` 5 MB, `PHOTO_MAX` 1 (server and web), `checkPhotos`, multipart upload limits, one photo slot in the form (`PhotoSlots`). JPG or PNG by content (magic bytes), re-encoded to JPEG longest side 1600 px, random file name. 5 MB accepted, 5 MB + 1 byte rejected (422, existing message key adapted, both languages). Old assets with extra photos still show the first photo only (do not delete rows or files; V2-T10 does).
3. **Nearby radius fixed 10 m**, constant, no category lookup (stop reading `category.nearby_distance_m` anywhere in server code; the column stays until T10). Inclusive at 10.00 m, not at 10.01 m; edit excludes the edited asset; on edit evaluate only when location or category changes. Same category only, active assets only. 409 with up to 5 assets, confirmation with `confirm_nearby=true`.
4. **Dates:** display DD/MM/YYYY Gregorian in Riyadh time; Arabic-Indic digits in Arabic UI; **no Hijri** anywhere (`format.ts` and users of it; remove Hijri keys and code); list/map date filter accepts either bound alone, `from` after `to` is 422, inclusive Riyadh day.
5. **Display:** remove "Created by" and "Last edited by" from list, details and any other view (columns stay in the database and API only if needed internally; do not return them to the browser if no page uses them).
6. **Duplicate-safe create (correction 4):** `request_id` (uuid) accepted on `POST /api/assets` (required by the new web form, optional for old clients), stored on `asset.request_id`, unique per creating user (`created_by`, `request_id`). Same `request_id` again from the same user returns the asset already created (same status 201 and same body) and creates nothing; this must also hold when two identical requests arrive at the same time (rely on the unique index; on conflict read and return the existing row). The nearby-confirmation request carries the same `request_id` and runs **every check again** (session, role, field rules, Kingdom, photo, nearby); if a new nearby asset appeared since, ask again (409). A repeat of a request whose first attempt already saved the asset returns that asset, even if `confirm_nearby` differs. Web: the form generates the uuid when it opens, keeps it for retries and re-uses it for the confirmation request, double click on Save sends once (disable while pending) and a retry after a network error re-sends the same id.
7. **Migration `server/migrations/005_asset_request_id.sql`** (check the numbering of existing migrations; spec calls it part of 003 but 003 is already applied, so use the next number and say so in your handoff): add `asset.request_id uuid` nullable + unique index on (`created_by`, `request_id`) where `request_id IS NOT NULL`. Additive, one transaction, re-runnable. Update the migration list tests if they count files.
8. **Photo consistency (correction 3, feature F2):** every new or replaced photo is processed, written under a temporary name in `data/photos/` and renamed to `<random id>.jpg` **before** the database transaction; the transaction stores the asset row and the photo row pointing at the new name; **after commit** the old file is deleted best-effort (failure is logged as a warning with the file name, and swept later). Any failure before commit: roll back and delete the new file; the old photo and its row are untouched. A process stop between the file write and the commit leaves the old photo valid and an unused new file. **Recovery sweep** function (`photos/sweep.ts`): deletes files in `data/photos/` not referenced by any `asset_photo` row (soft-deleted assets keep theirs) and older than one hour, deletes leftover temporary names older than one hour, **reports** (never deletes) photo rows whose file is missing; run at server start and from a nightly timer (simple `setInterval` with `unref`, 24 h), logging counts. Also expose it as `npm run photos:sweep` (cli) for the T11 evidence.
9. Test database data directory: tests must use a temporary photos directory so the sweep and failure tests never touch real files.

## Tests (write first; rewrite what the rules change)
Rewrite `assets-create`, `assets-edit`, `asset-form-rules`, `assetDates`, `format`, `asset-form` (and any others that fail). New cases: name 100 ok / 101 rejected; photo 5 MB ok / 5 MB + 1 rejected; nearby at 10.00 m (asks) and 10.01 m (does not ask); edit excludes itself; date range with one bound only; **the same create sent five times creates exactly one asset**; response lost then retried (same id) returns the same asset; confirmation after the user's permission was removed gives 403; confirmation after another asset appeared asks again; photo: a failure inside the transaction leaves no new file and the old photo intact; replacement keeps the old file until commit; a failed delete of the old file is logged and swept; a stop between file write and commit (simulate by throwing before commit) leaves the old photo valid and the unused file is swept; the sweep never removes a file younger than one hour or one a row references and reports missing files; list/details/map responses carry no created-by / updated-by names; no Hijri in output.

## Rules for the work
- Data stays: no column or table dropped; extra photos (position > 1) stay.
- Do not run the whole suite. Run: lint, build, `permission-matrix`, and all tests of the files you changed or added (server and web), plus the categories tests (they use the distance column; they must still pass unchanged). Give counts.
- Node 24: put `C:\Users\Lenovo\AppData\Local\nvm\v24.24.0` first on PATH inside each command; never `nvm use`. Docker Desktop is running with the test database.
- Never print or commit a secret. No unrelated behaviour change.

## Acceptance checklist (the Lead reviews against this)
- [x] `grep -rn "nearby_distance_m" app/server/src` shows only category code (service, rules, routes) that T6 removes, nothing in assets/nearby/place
- [x] No Hijri code or keys; no created-by display; `NAME_MAX` 100; `PHOTO_MAX` 1; 5 MB
- [x] Five identical creates -> one asset (test); confirmation re-checks (tests)
- [x] Photo failure cases and sweep tests pass as listed
- [x] Migration file present, additive, test passes
- [x] Web form: one photo slot, request id, double click safe; key parity passes
- [x] Lint, build, targeted tests pass; counts given
- [x] Handoff `docs/handoffs/HO-030-developer-to-lead.md`, status SUBMITTED, with times, files changed, deleted tests, open questions

## Review notes
Lead, 2026-12-21: **AI REVIEWED – ACCEPTED (not an approval).** Lint and full build clean; migration `005_asset_request_id.sql` applied to test and dev DBs; acceptance grep clean (`nearby_distance_m` only in `modules/categories/`); server targeted tests 221/221 (caught and fixed a real concurrent `request_id` race condition before returning `409 nearby`); web targeted tests 134/134. Category tests (26/26) passed unchanged. Rework: fixed concurrent `request_id` race, adjusted oversized random-noise fixture in AC6 to fit under 5 MB, updated 2 date-format assertions in `map-page.test.tsx`.
