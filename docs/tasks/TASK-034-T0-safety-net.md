# TASK-034-T0: Safety net, versions and dependencies (V2-T0)

| Field | Value |
|---|---|
| Phase | 04 (correction cycle) |
| Assignee | developer (model: sonnet) |
| Branch | `release/2.0.0` (already checked out; do **not** commit, push or switch branches; the Lead commits) |
| Specification | `docs/03-engineering/v2/task-specifications-v2.md` section V2-T0, `project-specification.md` sections 6 and 11 |
| Status | AI REVIEWED – ACCEPTED 2026-12-20 (Lead). Not an approval. |
| Time | Record your start and end clock times (`date`) in your handoff; the Lead copies them into `docs/06-release/time-log.md` |

## Goal
Make the correction release safe to start: a verified backup and restore, the Node 24 runtime, a dependency and version check, and a read-only report of category-name collisions. **No change of application behaviour.**

## Environment facts
- Project folder `C:\Projects\POC`, app in `app/`. Docker Desktop was just started by the Lead; wait until `docker version` shows a server before using it. Do not change Docker settings, install software system-wide, or run downloaded scripts. Network use allowed: the npm registry (install, audit) and Docker Hub pulls of images already named in `app/docker/`. Nothing else.
- Node versions by path (do **not** run `nvm use`; do not change the user's default): `C:\Users\Lenovo\AppData\Local\nvm\v24.24.0\node.exe`, `...\v22.23.5\node.exe`. Put the chosen folder first on `PATH` inside your own command only.
- Existing backup tools: `app/docker/backup/backup.sh` and `restore.sh` (pg_dump custom format plus `photos.tar`, run in the `backup` image). Dev stack notes are in `HANDOFF.md`; passwords are in `app/.env` and `app/.env.test` (git-ignored). **Never print, copy or commit a secret.**
- Tests: see `app/package.json` scripts; the server tests need the test PostGIS database described in `app/.env.test` and `app/README.md`.

## Steps
1. **Baseline first.** On Node 22.23.5 run `npm run lint`, `npm run build`, `npm test` in `app/` and save the counts (suites, tests passed, failed) in your handoff. If something already fails, report it; do not fix unrelated failures.
2. **Node 24.** Change `engines` to `>=24` in every `package.json` that has it, the `node:22-bookworm-slim` bases in `app/docker/Dockerfile` to `node:24-bookworm-slim` (image already pulled by the Lead), and every doc or script that states Node 22 (grep `Node 22`, `node 22`, `22.9`). Run lint, build and the whole test suite on Node 24.24.0 and compare with the baseline. Build the app image (`docker build` of the app target only) and check it starts with `node --version` = v24. Report any failure with the cause.
3. **Restore drill.** Add a pre-migration safety tool under `app/scripts/` (shell or Node, no new dependencies):
   - `backup` step: use `backup.sh now` logic and also write `SHA256SUMS` for `db.dump` and `photos.tar`.
   - `restore-drill`: restore the latest backup into a scratch database `geoassets_drill` (never the live one) and a scratch folder, then compare per-table row counts (`app_user`, `category`, `asset`, `asset_photo`, `asset_history`, `boundary`, `session`) and the number and checksum list of photo files with the source; print `PASS` or `FAIL` with the differences; drop the scratch database. Exit code 0 only on PASS.
   - Run it once against the development database (it holds seed data) and keep the output.
   - Write `docs/06-release/restore-runbook.md`: how to take the backup, run the drill, roll back (stop the app, restore dump and photos, start the previous release), where backups live, and the reminder to copy them off the machine. Keep it under two pages, in plain English.
4. **Duplicate-category report.** Add `npm run categories:duplicates` (server workspace): read-only; lists every pair of categories that would collide under the new rules (`lower(btrim(name_en))` equal; `btrim(name_ar)` equal), with ids and names; exit 1 if any, 0 if none. Add a test with a seeded collision and a clean case. It must never write.
5. **Versions and dependencies.** Run `npm audit` (Node 24). Fix high or critical findings only if the fix is a patch or minor update that keeps all tests passing; otherwise record the finding and why. Look up Esri's lifecycle date for ArcGIS Maps SDK for JavaScript 4.34 (public Esri page) and record it, or record that none is published. Write `docs/03-engineering/v2/version-check.md`: component, version in use, source and date of the support statement (use the table in project specification section 6 as the starting point), decision.

## Acceptance checklist (the Lead reviews against this)
- [ ] Baseline and Node 24 test counts shown side by side; no new failure
- [ ] `engines`, Dockerfile and docs say Node 24; image runs Node 24
- [ ] Restore drill prints PASS on real data and FAILS (non-zero) when a row is removed from the scratch copy (show both)
- [ ] `restore-runbook.md` exists and matches the scripts
- [ ] `categories:duplicates` is read-only, tested, exit codes correct
- [ ] `version-check.md` has dated sources; audit result recorded
- [ ] No secret printed or committed; nothing outside `app/`, `docs/`, no change to application behaviour; no commit
- [ ] Handoff `docs/handoffs/HO-022-developer-to-lead.md`, status SUBMITTED, with start and end times and a list of files changed

## Review notes
Lead, 2026-12-20, re-ran independently: restore drill PASS (331 assets, 302 photos, all seven table counts and photo files equal); `--simulate-loss` FAIL with exit 1; `categories:duplicates` read-only, clean; lint and build clean on Node 24.24.0; full suite passes (shared 3 files, server 33, web 37). Dockerfile bases are node:24; engines >=24; root README fixed by the Lead (outside the Developer's allowed folders).
Accepted with notes: (1) `npm audit` has 2 critical (vitest, tinypool, test runner only) and 2 high (exceljs, unzipper, removed by V2-T2); vitest 5 is a major upgrade, deferred and listed in version-check.md. (2) Drill ran on development data, not a restored 1.2.1 copy; the V2-T10 drill repeats it before the contract migration. (3) The Developer first wrote a drill that passed when it should fail (a foreign key refused its row delete); it found and fixed this itself. (4) Nightly backup.sh does not write SHA256SUMS; the new backup command does. (5) Container geoassets-stack-db-1 was exited with code 255; not touched.
Rework: 1 internal (drill false pass) fixed by the Developer; 1 doc line fixed by the Lead.
