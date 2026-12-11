# TASK-008b: Categories API and boundaries API

| Field | Value |
|---|---|
| Phase | 04 |
| Assignee | developer (Sonnet, D-085) |
| Depends on | TASK-007, TASK-008a APPROVED |
| Can run in parallel with | TASK-009 (different modules) |
| Status | APPROVED (Lead, 2026-12-11) |
| Time spent | start 2026-12-11 |

## Goal
Server routes for categories (US-028…US-031) and for reading boundaries (district list for filters and user districts; boundary status), using TASK-007's guard and TASK-008a's functions.

## Approved inputs
US-028…US-031, US-021 (district and municipality filters need lists), US-027 (layers are drawn live from the map service in the browser, so no geometry API is needed), US-037 (admin picks districts for a user); architecture §6 API and §7; D-046, D-064 (English name falls back to Arabic), D-070, D-083, D-087; test cases for these stories and the permission matrix.

## Files you own
`app/server/src/modules/categories/*`, `app/server/src/modules/boundaries/routes.ts` (new; do not change TASK-008a's loader or checks except to export), their tests, and **one** `register(...)` line each in `src/app.ts` (re-read the file just before editing; TASK-009 also adds a line). Do not touch `modules/assets`, `photos`, `history`.

## Expected outputs
- Categories: list (all roles), create, edit (name AR/EN, unique after `normalizeArabic`, `nearby_distance_m` 1–100), delete only when unused (US-031 Should; in use → 409 with the key from the stories). Admin only for writes, Data Entry per the permission matrix.
- Boundaries: `GET` district list and municipality list (id, code, names in both languages, parent), `GET` boundary status (`loaded`, counts, `loaded_at`) used for `msg.boundaries_unavailable`; admin "refresh boundaries" endpoint that runs the loader (admin only).
- Tests first: every server AC of US-028…US-031, list endpoints, permission-matrix rows for these routes.
- Handoff `docs/handoffs/HO-008b-dev-to-lead.md` (SUBMITTED).

## Acceptance checklist
- [ ] `npm test`, `npm run lint`, `npm run build` pass in `app/`.
- [ ] All server ACs of US-028…US-031 tested; permission rows pass.
- [ ] Names unique after Arabic normalization; distance 1–100 enforced; error responses use message keys.
- [ ] Traceable.
