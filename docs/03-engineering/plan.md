# GeoAssets — Delivery Plan (Phase 03)

| Field | Value |
|---|---|
| Owner | Technical Lead |
| Status | APPROVED by BO 2026-12-11 (Phase 03 gate) |
| Deadline | **Tuesday 2026-12-15** (D-022) |
| Scope | 51 approved stories: 47 Must, 3 Should (US-022, US-031, US-036), 1 Could (US-041) |

## 1. Schedule

| Day | Phase | Work | Gate / output |
|---|---|---|---|
| **Thu 10 Dec** (evening) | 02, 03 | Designer finishes the screens (TASK-004). Lead submits the architecture and this plan. PostGIS spike run once Docker is running. | **BO: Phase 03 approval** |
| **Fri 11 Dec** | 02 → 04 | Morning: Lead reviews screens → **BO: Phase 02 approval**. Build sprint 1: **backend foundation** (scaffold, compose, migrations, auth and sessions, users, categories, boundary loader, assets API with every server rule). QA: test cases for EP-01, EP-02, EP-05, EP-08. | Server rules green in tests |
| **Sat 12 Dec** | 04 | Build sprint 2: **pages** (app shell, AR/EN, login, list, search and filters, asset details, add/edit with location picker, photos, nearby dialog, map with clusters and service layers), geofencing UI, users admin, history, deleted assets. QA: test cases for EP-03, EP-04, EP-07, EP-09, EP-10; Designer reviews built screens. | Core flows usable end to end |
| **Sun 13 Dec** | 04 | Build sprint 3: **CSV import with photos**, Excel template, import report, dashboard, nightly backup, HTTPS (Caddy), seed data of 10,000 assets. **Feature freeze 20:00.** | All Musts built |
| **Mon 14 Dec** | 05 | QA runs all test cases (AR 375 px / AR desktop / EN desktop), the permission matrix through the API, and performance with 10k assets. Developer fixes defects (`systematic-debugging`). BA writes the user guide. | **BO: Phase 05 acceptance** |
| **Tue 15 Dec** | 06 | Release package (compose, `.env.example`, install and backup/restore guide), clean-machine install test, user guide AR/EN, final report (time, challenges, results). | **BO: sign-off, submission** |

## 2. Phase 04 task breakdown

Each task is about one sitting of the Developer agent, reviewed by the Lead (code review and tests) before the next task that depends on it.

| Task | Content | Stories | Depends on |
|---|---|---|---|
| TASK-006 | Scaffold (incl. light/dark semantic colour tokens, D-075): monorepo (`shared/`, `server/`, `web/`), compose (db, app, caddy, backup), migrations 001, Vitest with a test DB, lint (no `dangerouslySetInnerHTML`), `.env.example` | — (foundation) | Phase 03 approval, Docker |
| TASK-007 | Auth, sessions, users admin API, lockout, deactivation, last-admin rule | US-001…US-008 | 006 |
| TASK-008 | Boundary loader + boundaries API; categories API; Eastern Province check | US-027 (data), US-028…US-031 | 006 |
| TASK-009 | Assets API: create/edit/delete/restore, check order, nearby, geofence, photos, optimistic lock, history | US-009…US-015, US-037…US-040, US-042…US-045 | 007, 008 |
| TASK-010 | Pages 1: shell, AR/EN, digits and dates, login, users admin, categories | US-001…US-008, US-028…US-031, US-037, US-046…US-048, US-052 | 007, 008, Phase 02 approval |
| TASK-011 | Pages 2: asset list, search, filters, details, history, deleted assets | US-018…US-023, US-043…US-045 | 009, 010 |
| TASK-012 | Pages 3: map (clusters, service layers, popup, filters) and add/edit with location picker, GPS, photos, nearby dialog, geofence feedback | US-009…US-017, US-024…US-027, US-038, US-039, US-041 | 009, 010 |
| TASK-013 | CSV import with photos, Excel template, import report | US-033…US-036, US-040, US-049, US-050 | 009 |
| TASK-014 | Dashboard, backup service, HTTPS, 10k seed data, performance pass | US-032, US-051 | 009, 012 |

**Parallel work:** TASK-007 ‖ TASK-008. TASK-011 ‖ TASK-013 (different folders). QA writes test cases for each epic before its pages are built (Phase 04 parallel plan in `CLAUDE.md`).

## 3. Cut line (if a day slips)

Cut in this order, each with BO agreement:
1. **US-041** (Could): show assigned districts while adding.
2. **US-022, US-031, US-036** (Should): date filter, delete an unused category, report download.
3. Map polish: boundary labels and the municipality and sub-municipality layers. District stays, because geofencing needs it.

Never cut: permissions, the Eastern Province and geofence checks, the nearby warning, photos, history, AR/EN with RTL, CSV import.

## 4. Definition of done (every Phase 04 task)

- The story's acceptance criteria pass in automated tests (server rules) or in a Playwright check (pages).
- Tests and lint are green; the permission tests for the touched routes pass.
- AR 375 px, AR desktop and EN desktop are checked against the `bilingual-rtl` checklist.
- Handoff note written; Lead code review APPROVED; committed as `p04: <what> (TASK-NNN)`; the GitHub issue is moved to Done.

## 5. Time tracking

Each brief records start, submit and review times; they feed the final report. Time so far (2026-12-10): setup and analysis ≈ 3 h, Phase 01 ≈ 1.5 h, Phase 02 draft and spike in parallel ≈ 1 h.
