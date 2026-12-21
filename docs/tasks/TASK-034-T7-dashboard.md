# TASK-034-T7: Dashboard simplification (V2-T7)

| Field | Value |
|---|---|
| Phase | 04 (correction cycle) |
| Assignee | FDE (Antigravity) |
| Branch | `release/2.0.0` |
| Depends on | V2-T6 (done and committed) |
| Specification | `docs/03-engineering/v2/task-specifications-v2.md` section V2-T7; `project-specification.md` section 4; `feature-design-v2.md` F6 |
| Status | AI REVIEWED – ACCEPTED 2026-12-21 (not an approval) |

## Goal
Simplify `GET /api/dashboard` and the Dashboard page to return and display **only** total, status donut (count & share per status), and category bars (active assets only). Open access to both `admin` and `viewer`. Remove unused monthly chart, recent assets, map panel, 30-day KPI, and unused chart helpers/i18n keys. Fix the category panel width (T3 note).

## Acceptance checklist
- [x] `viewer` gets 200 on `GET /api/dashboard` and `/dashboard`
- [x] Response keys are strictly `['total', 'by_status', 'categories']`
- [x] Web Dashboard renders total, status donut, and category bars only (no monthly chart, recent assets, map panel, 30-day KPI)
- [x] Lint, build, targeted tests (`dashboard`, `chartMath`, `permission-matrix`, `permissions`, `guard`, `i18n`) pass
- [x] Handoff `docs/handoffs/HO-032-developer-to-lead.md`, status SUBMITTED

## Review notes
Lead, 2026-12-21: **AI REVIEWED – ACCEPTED (not an approval).** Lint, build, server (69/69), and web (42/42) clean on first run; viewer gets 200 and strictly three response keys; desktop category panel width fixed (`span 7`). Rework: 0.
