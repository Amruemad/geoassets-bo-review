# HO-032: Developer to Lead — TASK-034-T7 (Dashboard simplification)

| Field | Value |
|---|---|
| Task | [TASK-034-T7-dashboard.md](../tasks/TASK-034-T7-dashboard.md) |
| Status | SUBMITTED |
| Start | 2026-12-21 11:31:32 |
| End | 2026-12-21 11:34:13 (~2 min 41 s) |
| Branch | `release/2.0.0` |

## Summary
- Opened `GET /api/dashboard` and `/dashboard` to both `admin` and `viewer`.
- Simplified `GET /api/dashboard` response to strictly `{ total, by_status, categories }` (active assets only, categories sorted by count desc, id asc). Removed `added_30d`, `monthly`, and `recent` queries.
- Simplified `Dashboard.tsx`, `charts.tsx`, `chartMath.ts`, and `dashboard.css` to show total + status KPIs, status donut, and category bars only (category panel now spans 7 of 12 columns on desktop, fixing T3 width note). Removed `ColumnChart`, `monthLabels`, `monthRange`, and 6 unused `dash.*` i18n keys.
- Updated `permission-matrix.test.ts`, `permissions.test.ts`, `guard.test.tsx`, `dashboard.test.ts`, `dashboard.test.tsx`, and `chartMath.test.ts`.

## Verification
- `npm run lint` & `npm run build` (`shared`, `server`, `web`) → passed.
- Server targeted tests (2 files: `dashboard`, `permission-matrix`) → 69/69 passed.
- Web targeted tests (5 files: `dashboard`, `chartMath`, `permissions`, `guard`, `i18n`) → 42/42 passed.
