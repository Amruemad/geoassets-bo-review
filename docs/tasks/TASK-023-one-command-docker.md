# TASK-023: One command to start and one to remove the Docker stack

| Field | Value |
|---|---|
| Phase | 06 |
| Assignee | Technical Lead (done directly; small and tested in the same session) |
| Depends on | TASK-021 (APPROVED) |
| Can run in parallel with | none |
| Status | APPROVED (BO request 2026-12-15; Lead tested) |
| Time spent | ~0.5 h |

## Goal
The BO asked for one command that starts the whole system in Docker and one that removes everything, tested on this PC.

## Approved inputs
- `app/docker/compose.yml`, `docs/06-release/install-guide.md`, D-017, D-054.

## Expected outputs
- `start.ps1`, `drop.ps1` (repository root); quick-start section in `README.md`, `install-guide.md`, `install-guide-ar.md`.

## Acceptance checklist (Lead reviews against this)
- [x] `.\start.ps1` builds and starts db, app, caddy, backup and waits until healthy; makes `app\.env` with random passwords if missing; creates the first admin only when none exists; loads boundaries only when none are loaded
- [x] Repeat start is safe and keeps data
- [x] `.\drop.ps1` removes containers, network, built images and volumes after typing DROP (`-Force` skips); keeps `app\.env` and a `BACKUP_DIR` folder
- [x] Own project name `geoassets-stack` (DB port 5434), never touching the development database (project `geoassets`)
- [x] Secrets never printed or put on a command line
- [x] Documented in English and Arabic

## Review notes
Tested 2026-12-15: first start 202 s, 4 services healthy, admin created, 433 districts loaded; HTTPS health, HTTP→HTTPS redirect, login, map and dashboard with no page errors; second start 6 s; drop left no container, volume or image; development DB and dev servers unaffected; `.env` generation checked separately (no BOM, no placeholders, distinct passwords). Commit `1319c45`.
