# TASK-014b: Packaging — production build, Docker Compose (app, caddy HTTPS, backup), 10k seed

| Field | Value |
|---|---|
| Phase | 04 |
| Assignee | developer (Sonnet, D-085) |
| Depends on | TASK-006…TASK-013 APPROVED |
| Can run in parallel with | TASK-014a (web and dashboard; different files) |
| Status | APPROVED (Lead, 2026-12-12) |
| Time spent | start 2026-12-12 |

## Goal
One command brings up the whole system on the office machine over HTTPS, with nightly backups, and a script fills 10,000 sample assets for testing.

## Approved inputs
architecture §2 (Caddy `tls internal`), §3 runtime (services db, app, caddy, backup; volumes pgdata, photos, backups, caddy-data); US-051 nightly backup (D-054: `pg_dump` + copy of the photos folder; keep the number of days the story says); D-039 (HTTPS for GPS and camera on phones), D-066 (`@arcgis/core` assets served by the app), D-086 (app runs as `geo_app`), NFR-006 performance, NFR-008 (no data leaves the machine); `app/docker/compose.yml` stubs from TASK-006.

## Files you own
`app/docker/**` (compose, Dockerfile for the app, Caddyfile, backup script), production build/start scripts (server compile to JS or run via a small production entry — your choice, keep it simple), `npm` scripts for build/start/seed (re-read package.json files just before editing; TASK-014a may add a dependency), `tools/seed/seed-10k.*` (or a server CLI), `app/.env.example` (new variables), and `docs/06-release/install-guide.md` (draft: install, first admin, load boundaries, backup and restore, update). Do not touch `app/web/src/**` or server modules.

## Expected outputs
- `docker compose up -d` (from `app/docker`, env from `app/.env`) builds and starts db, app, caddy, backup; migrations run on app start; the app serves the built web pages and the ArcGIS assets; `https://<host>` works with Caddy's internal CA (explain in the guide how to trust it on phones).
- Backup container: nightly `pg_dump` + photos copy into the `backups` volume with retention per US-051; a `restore` procedure tested once (restore into a scratch DB and count rows) — report the result.
- Seed: creates 10,000 assets inside the Eastern Province spread over real districts, mixed categories and statuses, no photos (marked imported), idempotent tag so it can be removed; plus a remove command.
- Run the full stack once: health OK over HTTPS, login works, map loads; report timings (list page ≤ 2 s, map clusters ≤ 3 s) on this machine.
- Handoff `docs/handoffs/HO-014b-dev-to-lead.md` (SUBMITTED) with the commands and results.

## Rules
Docker Desktop is running; use `docker compose` for this project only; do not change Docker settings, install nothing system-wide, do not expose the DB port beyond 127.0.0.1; no secrets in Git; stop only containers/processes you started for testing (leave the dev `db` container running).

## Acceptance checklist
- [ ] Clean `docker compose up -d --build` → all four services healthy; HTTPS health OK.
- [ ] Backup produced; restore tested and reported.
- [ ] Seed adds and removes 10k assets; timings reported within NFR-006.
- [ ] Install guide draft complete and correct for a clean machine.
- [ ] No secrets in Git; DB not exposed publicly.
