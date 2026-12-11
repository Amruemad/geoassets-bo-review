# TASK-009: Assets API — create, edit, delete, restore, nearby, geofence, photos, history

| Field | Value |
|---|---|
| Phase | 04 |
| Assignee | developer (Sonnet, D-085) |
| Depends on | TASK-007, TASK-008a APPROVED |
| Can run in parallel with | TASK-008b (different modules) |
| Status | APPROVED (Lead, 2026-12-11) |
| Time spent | start 2026-12-11 |

## Goal
The core asset rules on the server: US-009…US-015, US-018…US-020 list/search/filter data, US-037…US-040 geofence, US-042…US-045 history and soft delete/restore. This is the largest task; keep the code plain.

## Approved inputs
Those stories and their BRs/FRs; architecture §5 (`asset`, `asset_photo`, `asset_history`), §6 API (photos sent inside the `POST /assets` / `PUT /assets/:id` multipart request), §7 check order; D-032 (check order, optimistic lock), D-037 (sharp: ≤1600 px, JPEG q80, EXIF orientation), D-042, D-051 (`GET /assets/map` compact payload for 10k), D-070, D-079, D-080 (restore on details and deleted list), D-083, D-086; TASK-008a functions `isInsideProvince`, `districtAt`, `isInsideUserDistricts`, `boundariesLoaded`; test cases and the permission matrix.

## Files you own
`app/server/src/modules/assets/*`, `modules/photos/*`, `modules/history/*`, migration `003_*.sql` if needed, their tests, and **one** `register(...)` line each in `src/app.ts` (re-read before editing; TASK-008b also adds a line). Do not touch categories, boundaries or auth modules.

## Expected outputs
- Create/edit with the approved check order: fields → province → geofence (503 `msg.boundaries_unavailable` when a geofenced user saves with no boundaries) → photos (1–3, type, size) → nearby (409 with the list unless confirmed; history records `nearby_confirmed`). `version` optimistic lock (409 `msg.edit_conflict`). Asset numbers `GA-000001` from the sequence. Digits normalized with `normalizeDigits`.
- Photos stored under `data/photos/` (path from env), served by a permission-checked route.
- Delete = soft delete (admin per matrix); restore (admin); non-admins get 404 for deleted assets.
- List with paging (25), search by number or name (Arabic-Indic digits accepted), filters (category, status, district, municipality, date range), totals; `GET /assets/map` for all matching assets.
- History: insert-only entries for created, edited (field old/new), photo added/removed, deleted, restored; read route admin only.
- Tests first for every server AC; permission-matrix rows; a test that 10,000 seeded rows return `GET /assets/map` under 1 s on the dev DB (report the time).
- Handoff `docs/handoffs/HO-009-dev-to-lead.md` (SUBMITTED).

## Acceptance checklist
- [ ] `npm test`, `npm run lint`, `npm run build` pass.
- [ ] All server ACs of the listed stories tested (AC → test table in handoff); permission rows pass.
- [ ] Check order exactly as D-032; nearby confirm works; optimistic lock works.
- [ ] History cannot be changed (runtime role); soft delete hides from non-admins.
- [ ] Parameterized SQL only; message keys in responses; no file path traversal in the photo route.
- [ ] Traceable.
