# TASK-021: Release package and clean-machine install test

| Field | Value |
|---|---|
| Phase | 06 |
| Assignee | developer (Sonnet, D-085) |
| Depends on | Phase 04 complete; TASK-014b packaging (approved) |
| Can run in parallel with | TASK-019 (QA retest on the dev servers), TASK-020 |
| Status | APPROVED (Lead, 2026-12-13) |
| Time spent | agent ~7 min; Lead review ~10 min |

## Goal
Prove the app installs from the repository on a "clean" setup by following only `docs/06-release/install-guide.md`, fix the guide where it is wrong, and produce the release package and release notes.

## Isolation (QA is testing on the dev servers at the same time)
- Do **not** touch: container `geoassets-db-1` (dev DB, 127.0.0.1:5433), ports 3100 and 5173, the stopped `geoassets-pkg-*` containers, `pkg-sched-test`, or any non-GeoAssets container.
- Make a fresh clone into a scratch folder outside the repo: `git clone C:/Projects/POC <scratch>/geoassets-clean` (committed state, HEAD).
- Use compose project name `geoassets-clean` (`-p geoassets-clean`) and in the clone's `app/.env` set `DB_HOST_PORT=5434`, `HTTP_PORT=8080`, `HTTPS_PORT=8443`. Generate new random secrets for the clone's `.env`; never copy the dev `.env` and never print secrets in any file you commit.

## Steps
1. In the clone, follow the install guide **literally**, section by section (1 settings, 3 start, 4 first admin + boundaries, 5 certificate, 6 backup now, 7 restore test to a scratch DB). Time each section.
2. Verify in a browser (Playwright, `.venv` of the main repo) at `https://localhost:8443`: login as the created admin, map loads, turn on Districts, add one asset with a photo, dashboard shows it. Save 2–3 screenshots to `docs/06-release/evidence/clean-install/`.
3. Every place where the guide was wrong, unclear or missing a step: fix `docs/06-release/install-guide.md` in the **main repo** (you own it). Keep it short. Note each fix.
4. Tear down only your stack: `docker compose -p geoassets-clean --env-file ../.env down -v` in the clone's `app/docker`, then delete the clone. If a command is blocked by permissions, stop and list it in the handoff for the BO.
5. Release notes `docs/06-release/release-notes.md` (English, one page): version 1.0.0, what is included (features by epic, roles), known limitations (US-041 cut per D-089; DEF-003 BO map-service English province name; Al-Baha per D-087; Q-058 performance measured on a dev PC only), requirements (Docker Desktop, ports), links to install and user guides.
6. Package: `git archive --format=zip --prefix=geoassets-1.0.0/ -o dist/geoassets-1.0.0.zip HEAD` (dist/ is git-ignored) after your doc changes are in the working tree — so tell the Lead the exact command; the Lead builds the final zip after committing. Check the zip has no `.env`, no `node_modules`, no `app/data/`.

## Outputs
- Corrected `docs/06-release/install-guide.md` (status line: "Tested on a clean clone 2026-12-13").
- `docs/06-release/release-notes.md`.
- `docs/06-release/evidence/clean-install/` screenshots + `install-test.md` (section timings, issues found, fixes).
- Handoff `docs/handoffs/HO-021-dev-to-lead.md` (SUBMITTED).

## Rules
No app code changes unless the install is broken; if so, describe the defect in the handoff first and keep the fix minimal with a test. Commit nothing. Stop only processes and containers you started.

## Acceptance checklist
- [ ] Clean clone installed by following the guide only; all four services healthy.
- [ ] Admin login, map + districts layer, add asset with photo, dashboard verified with screenshots.
- [ ] Backup and restore-to-scratch tested.
- [ ] Guide fixes listed; release notes written; your stack and clone removed.
