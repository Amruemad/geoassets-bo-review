# TASK-018: User guide (Arabic and English)

| Field | Value |
|---|---|
| Phase | 05/06 |
| Assignee | business-analyst (Haiku, D-082) |
| Depends on | Phase 04 complete |
| Can run in parallel with | TASK-017 |
| Status | APPROVED (Lead, 2026-12-13) |
| Time spent | start 2026-12-12; Lead review ~0.4 h on 2026-12-13 |

## Goal
A short task-based user guide for the three roles, in Arabic (primary) and English, using the built app's real wording.

## Inputs
Approved stories and glossary (`docs/01-business-analysis/`); screens README and flows (`docs/02-product-design/`); the built app's text files `app/web/src/i18n/ar.json`, `en.json` (use these exact labels); screenshots in `docs/05-testing/evidence/p04/` (reuse, do not create new ones); `docs/06-release/install-guide.md` (link to it, do not repeat it).

## Outputs
- `docs/06-release/user-guide-ar.md` and `docs/06-release/user-guide-en.md`, same structure:
  1. What GeoAssets does; roles and what each can do (table).
  2. Sign in, language, theme, sign out.
  3. Map: find assets, filters, layers, legend.
  4. Add and edit an asset (location pin, my location, photos, nearby warning, outside province / district messages).
  5. Asset list, search, details, delete/restore (admin), change history (admin).
  6. CSV import (template, photos/ZIP, report).
  7. Admin: users, districts (geofencing), categories, dashboard, deleted assets.
  8. Common messages and what to do (table from the glossary `msg.*`).
- Also record in `docs/06-release/glossary-additions.md` the message keys the developers added that are missing from the glossary (compare `app/server/src/core/messages/*.json` with the glossary) — proposal only, do not edit the approved glossary.
- Handoff `docs/handoffs/HO-018b-ba-to-lead.md` (SUBMITTED).

## Acceptance checklist
- [x] Both languages complete and consistent; labels match the app exactly.
- [x] Every role's tasks covered; permissions stated correctly.
- [x] Screenshots referenced exist.
- [x] Short and task-based (no requirement IDs in the guide body).
