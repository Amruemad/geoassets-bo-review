# TASK-027: Test cases and test run for release 1.1.0, and Q-074

| Field | Value |
|---|---|
| Phase | 05 |
| Assignee | qa-engineer |
| Depends on | TASK-022 (APPROVED, BO signed off, D-094) |
| Can run in parallel with | TASK-025 (BA), TASK-026 (Designer) |
| Status | APPROVED (Lead, 2026-12-15) |
| Time spent | |

## Goal
Release 1.1.0 was checked by the Developer's smoke tests, the Lead and the BO, but QA never wrote or ran test cases for it. Write the test cases for CR-01…CR-06 and DEF-005, run them on the running build, record results and evidence, and answer Q-074.

## Approved inputs
- D-091, D-092, D-093, D-094 (`docs/decisions/decision-log.md`); `docs/tasks/TASK-022-cr-map-login-dashboard.md`; 1.1.0 section of `docs/06-release/release-notes.md`; `docs/06-release/user-guide-en.md` / `-ar.md` (sections Find an asset, Filters, Open an asset from the map, Dashboard).
- CR list: CR-01 filter button opens a filter panel on the map (status multi-select, category, district, municipality, dates, live count, badge, `aria-expanded`), not the list; CR-02 chips inside the panel, button/close/Esc closes it; CR-03 anchored popup: photo, number, name, status, category, district, municipality, registration date (Hijri + Gregorian), coordinates, last edit; View details, Edit (only when allowed), Zoom to; phone bottom sheet; CR-04 split login ≥1024 px, centred card 768–1023, image band on phone, Esri credit, no asset data on the page; CR-05 dashboard: KPI tiles, status donut, map, by category, top 10 municipalities, monthly, recent; every figure opens the filtered list; admin only; CR-06 no clustering at scale ≤ 1:50,000; a click on a cluster (e.g. ~1:150,000) or on stacked markers opens a list "{n} assets at this place"; a row opens the card with "Back to the list"; Esc/close closes. DEF-005: a click on the marker itself opens the popup.
- Requirement IDs (the BA is writing them in parallel, TASK-025): FR-026, FR-028, FR-035 amended; FR-058 filter panel, FR-059 login layout, FR-060 cluster list. Stories US-001, US-024, US-025, US-026, US-032.
- Existing scripts to reuse: `tools/qa/smoke_010.py`, `smoke_012.py` (already clicks markers and clusters), `smoke_014a.py`; helpers there (login reads `app/.env`).

## Environment
- Running dev build: web http://localhost:5173, API on 3100 (already started by the Lead; **do not stop or restart them**).
- Account: `SMOKE_USERNAME` / `SMOKE_PASSWORD` from the git-ignored `app/.env`. **Never print the password.** For Data Entry and Viewer checks create users with the prefix `qa110_` through the API as the admin.
- Test data you create: names start with `QA110`. Do not delete or edit other data.
- Python: `.venv/Scripts/python.exe`, run with `PYTHONIOENCODING=utf-8`. Smoke runs overwrite committed screenshots under `docs/05-testing/evidence/p04`; after each run restore them with `git checkout -- docs/05-testing/evidence/p04` (and keep your own evidence elsewhere). Do not commit.

## IDs
Use **TC-471 to TC-520** only (fewer is fine). Each case: ID, title, trace (CR, story, FR), priority, preconditions, steps, expected result, variants (AR 375, AR 1366 dark, EN 1366).

## Expected outputs
- `docs/05-testing/test-cases.md`: new section "Release 1.1.0 (CR-01…CR-06, DEF-005)"; update the Counts section.
- `tools/qa/release_110.py`: a Playwright script that runs the automatable cases and prints PASS/FAIL per TC.
- `docs/05-testing/test-results.md`: new section "Release 1.1.0 run (TASK-027)" with a per-TC table (PASS / PARTIAL / FAIL / BLOCKED / NOT RUN and a reason), totals, and the updated overall totals.
- Evidence: `docs/05-testing/evidence/p05/release-110/` (screenshots named `TC-4xx-<lang>-<width>.png`, the script log).
- New defects, if any: rows DEF-006… in `docs/05-testing/defect-log.md` with steps and evidence.
- **Q-074:** walk the user-guide navigation steps (phone "More" list, desktop links, where Deleted assets, Users and Dashboard sit, map control names Zoom in / Zoom out / My location) on the build in AR 375 and EN 1366; record the result in test-results and set Q-074 to ANSWERED in `docs/questions/open-questions.md` with the answer (or log the mismatches for the BA on the team board).
- Handoff `docs/handoffs/HO-027-qa-to-lead.md` (SUBMITTED) and a team-board entry `To: Lead, BA`.

## Acceptance checklist (Lead reviews against this)
- [ ] Every CR-01…CR-06 and DEF-005 has at least one case, traced to CR, story and FR
- [ ] Cases cover AR 375, AR 1366 dark and EN 1366; RTL mirroring of the filter panel and popup checked
- [ ] Permissions: Edit in popup for admin, Data Entry in/out of geofence, not for Viewer; dashboard admin only
- [ ] Mobile: phone bottom sheet shows the same fields and the cluster list
- [ ] Script runs end to end; results table matches the script log; evidence files exist
- [ ] Console errors checked on every page visited
- [ ] Q-074 answered
- [ ] No server restarted, no data outside `QA110`/`qa110_` changed, password never printed, nothing committed

## Review notes
Filled in by the Lead.
