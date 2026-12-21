# Session Handoff: START HERE (updated 2026-12-21, for any AI tool)

You can resume this project with no earlier knowledge. Older notes further down are history; this top section wins.

## 1. Project and goal
GeoAssets is a bilingual (Arabic RTL default, English) web app to register field assets on a map for a Saudi public-utilities body (Node 24, Fastify, React, PostgreSQL + PostGIS, ArcGIS Maps SDK, Caddy, Docker). It is a graded assignment covering six phases (analysis, design, planning, build, test, release). We are doing the **correction release 2.0.0**: remove features the Business Owner (BO) did not approve and apply new rules. You act as Technical Lead; the user is the project submitter (Amr); the BO decides business questions.

## 2. Exact state
- Branch `release/2.0.0`. Last code commit: `p04: V2-T3 Kingdom boundary (TASK-034)`. Working tree clean after the handoff commit.
- **Done and committed:** T0 (backup and restore drill, Node 24), T1 (roles admin and viewer, migration 003), T2 (CSV import removed), T3 (country boundary check, migration 004 `country_layer_expand`, file `app/data/boundary/saudi-arabia-adm0.geojson`, `docs/03-engineering/v2/boundary-selection.md`).
- Tests at T3 (run by the Developer): server 540, web 395, shared 15 (last run at T2), lint clean.
- **NOT done:** T4 history removal and logging, T5 asset rules, T6 categories, T7 dashboard, T8 pages, T9 recovery command `reset-admin`, T10 contract migration (drops), T11 verification and release. Specs: `docs/03-engineering/v2/task-specifications-v2.md` (per task), `project-specification.md` (sections 3 to 12), `feature-design-v2.md`. Briefs already written and ready: `docs/tasks/TASK-034-T4-history-logging.md` (handoff to write: `docs/handoffs/HO-029-developer-to-lead.md`) and `TASK-034-T5-asset-rules.md` (HO-030). For T6 to T11 copy the format of `TASK-034-T3-country-boundary.md`.
- **Order and dependencies (code first, schema last):** T4, then T5 (T5 removes the last use of the category distance), then T6 (needs T5), T7, T8, T9, then run the full suite, then T10 (drops; use migration number 005 or later, 004 is taken), then T11. Drops happen only in T10, after a search shows no use.
- Notes left by T3 for later: install guide and `docs/06-release/deployment-windows-native.md` still name `db:load-boundaries` (change to `db:load-country`, T11); map still opens on the Eastern Province view (T8); dashboard category panel width (T7/T8); the matrix test `app/server/test/permission-matrix.test.ts` has a completeness check, so delete rows of removed routes.

## 3. How to run things (no Claude-specific tools needed)
- Node 24 is at `C:\Users\Lenovo\AppData\Local\nvm\v24.24.0`: put it first on PATH inside each command. Never run `nvm use`.
- Docker Desktop must be running (start `C:\Program Files\Docker\Docker\Docker Desktop.exe`; it may need two tries). The stack uses PostgreSQL containers: dev database in project `geoassets-stack` (host port 5434), plus test and packaging databases. Passwords and URLs are in the git-ignored files `app/.env` and `app/.env.test`. Never print or commit them.
- From `app/`: `npm run lint`, `npm run build`, `npm test` (all workspaces); one workspace: `npm test -w @geoassets/server` or `-w @geoassets/web`; one file: `npx vitest run test/<file>` inside `server/` or `web/`.
- Safety net (V2-T0): `npm run backup` (labelled dump plus photo copy with checksums in `backups/`), `npm run restore-drill` (restores to a scratch database and compares counts). Run both before any migration that converts or drops data.
- Migrations: `npm run db:migrate` (also loads the country boundary); `npm run db:load-country`.
- Whole stack: `.\start.ps1` (https://localhost), `.\drop.ps1`.

## 4. Working method
- One task at a time (tasks share the test database; never run two at once).
- Write the failing test first; run lint, build, the permission-matrix test and the tests of files you changed. The **full suite runs exactly twice**: before T10 and for the release (T11). Never delete a test except tests of removed features.
- Commit after each task: `p04: <what> (TASK-034)`. Use `git -c core.safecrlf=false` to keep output short.
- Log measured start and end times, tokens if known, and rework in `docs/06-release/time-log.md` (one row per task). Write the review in the task brief's "Review notes" and mark it "AI REVIEWED – ACCEPTED (not an approval)". Never record an approval; only the BO approves.
- Keep it simple; reject extras beyond the requirements. Check Arabic and English, RTL, mobile and permissions in every change.

## 5. Rules set by the BO
- Scope is the approved stories only (`docs/01-business-analysis/user-stories.md`); good ideas go to `future-proposals.md`.
- Only two roles: admin and viewer. Boundary check is the whole Kingdom, no tolerance margin, error key `msg.outside_saudi`. Nearby warning radius is fixed at 10 m, same category.
- Create is idempotent with a client `request_id` (unique per user; a repeat returns the same asset; the nearby confirmation re-runs every check).
- Photo: one per asset, up to 5 MB; written under a unique name before the commit; the old file is deleted only after the commit; a sweep removes unused files older than one hour and reports missing ones.
- Category duplicates are reported to a person, never renamed automatically; the unique indexes are added only if the report is empty.
- Drops (columns, tables) only in T10. Recovery command `reset-admin` per project specification section 7 (hidden password prompt, sessions deleted, must-change-password, one log line).
- T8: status chips in list and map are multi-select (Q-083); screens are in `docs/02-product-design/screens/`.

## 6. What only people can do (never mark these as done)
- The submitter's visual design review of the screens.
- The real-phone check in T11 (phone on the same network, HTTPS, GPS, photo, cookie HttpOnly and Secure): describe the steps and mark PENDING.
- The BO's written acceptance of release 2.0.0. At the end say "ready for the BO's acceptance", nothing more.

## 7. T11 must contain
Full suite, retest of defects, regression of changed areas, migration on a clean database and on a restored copy of release 1.2.1 data (tool `app/scripts/safety-net.mjs`), performance run under documented conditions (10,000 assets; 50,000 as information), traceability check by script, user guides (Arabic, English), install guides, restore runbook, release notes and glossary for 2.0.0, version 2.0.0, QA report with evidence, short summary for the BO, real dates and times.

## 8. Hard rules
- Never push to the organisation repo `asyadko/mapassets-a-elmahdi`. The public review repo `Amruemad/geoassets-bo-review` only on the submitter's request.
- Never print or commit a secret. Downloads need the user's yes (public Kingdom boundary sources were already approved, D-106; T3 is done).
- Never write that anything is approved by the BO unless the BO said so in writing.

---
# Older history (kept for reference; sections below may be outdated)


This file lets Claude Code resume the work started in a claude.ai chat on **2026-12-10**.
You are the **Technical Lead** (see `CLAUDE.md`). Read, in order:

1. This file
2. `CLAUDE.md` — your role, the team, workflow, approval gates, communication protocol
3. `docs/00-inputs/assignment.md` — what the organizers will grade
4. `docs/00-inputs/business-requirements.md` — the Business Owner's (BO's) original brief
5. `docs/decisions/decision-log.md` — every decision so far (**overrides the brief where they differ**)
6. `docs/questions/open-questions.md` — what is still open

Then follow **"Next steps"** below. Report to the user (the BO) in English.

---

## 0. Latest status (2026-12-15, release 1.2.0 built, BO retest pending) — this section wins over older sections below

- **TASK-031 (D-100), release 1.2.1, BO retest pending:** BO found three defects in 1.2.0, fixed by the Lead with regression tests: DEF-006 photo preview cropped (now contain), DEF-007 map popup buttons squeezed / sideways scroll (now wrap), DEF-008 map blank after moving between pages (root cause: the view was made before the base map was on the map; now made after it loads). The Docker stack holds 2,000 KSA-wide test assets (`npm run seed:ksa`, remove with `npm run seed:10k:remove`); outside the Eastern Province they are view-only (D-062). Not yet tagged or pushed: needs the BO's go-ahead.
- **Release 1.2.0 (TASK-028, D-096):** CR-07 dashboard filtered by one or more municipalities (`/dashboard?municipality=<id>,<id>`), plus review fixes D-097 (monthly columns link to their month, phone month labels, Zoom to label, Status legend in the map filter panel). Tag `v1.2.0`, `dist/geoassets-1.2.0.zip`, GitHub release. **Next: BO retest and sign-off of 1.2.0**; QA test cases for CR-07 at that retest.
- **1.1.0 documents brought up to date:** requirements revision 5 (TASK-025, FR-058…061), design records rev 6 (TASK-026), QA TC-471…518 run (TASK-027: PASS 43, PARTIAL 3, NOT RUN 2, FAIL 0; overall 518 cases). Q-074 and Q-076…Q-079 answered.
- **TASK-029 (D-098), in 1.2.0:** US-041 restored and built (own districts outlined on the asset form map); list status chips take several statuses; Designer findings 1 and 11 fixed; blocked cases run (test-results §11). `start.ps1`/`drop.ps1` survive redirected output.
- **Open, not for now:** Q-058 (reference machine), DEF-003 (BO map service names), test cases that need real phones, iPhone Safari, Chrome or Al-Baha data (test-results §11), BO sign-off of 1.2.0.


| Phase / item | Status | Evidence |
|---|---|---|
| 01–03 | BO APPROVED | approval log 2026-12-11 |
| 04 Build | DONE, Lead-approved | approval log |
| 05 Testing | DONE, Lead-approved (TASK-017, TASK-019): 470 TCs PASS 266 / PARTIAL 103 / FAIL 0 / BLOCKED 15 / NOT RUN 86; DEF-001/002/004 closed or verified, DEF-003 is BO data | `docs/05-testing/`, HO-017 |
| 06 Release | DONE, Lead-approved: user guides AR/EN, install guides AR/EN (clean clone tested), release notes, final report, `dist/geoassets-1.0.0.zip` | `docs/06-release/`, TASK-018/020/021 |

- **Release 1.1.0 SIGNED OFF by the BO (D-094):** CR-01…05 (TASK-022), DEF-005 (marker click opens the popup), D-093 (no clustering from 1:50,000; a cluster click lists its assets). Tag `v1.1.0` on the sign-off commit (local only), `dist/geoassets-1.1.0.zip`, `main` pushed.
- **GitHub fully linked (D-095):** epics → stories as sub-issues; Links section on every issue; milestone Release 1.1.0 (TASK-022…024, CR-01…06, DEF-005) and Backlog (US-041, DEF-003); Releases v1.0.0 and v1.1.0 with zips. Rerunnable linker: logic described in D-095.
- **One-command Docker:** `.\start.ps1` starts the whole stack (project `geoassets-stack`, DB port 5434, https://localhost), `.\drop.ps1` removes it (types DROP or `-Force`). Tested 2026-12-15.
- **Decisions:** BO delegated the open items to the Lead (D-089): US-041 cut, glossary revision 5 = `glossary-additions.md`.
- **BO signed off Phases 05 and 06 and approved the push (D-090).** Code is on `origin/main` (private repo); GitHub issues, milestones and board closed out (only US-041 backlog and DEF-003 open). Still open: DEF-003 in the map service; Q-058 reference machine.
- **Cleanup the BO may run:** `docker compose -p geoassets-pkg --env-file ../.env down -v` (in `app/docker`) and `docker rm pkg-sched-test`. The dev DB holds smoke test assets.
- **Rebuild the zip after any new commit:** `git archive --format=zip --prefix=geoassets-1.1.0/ -o dist/geoassets-1.1.0.zip HEAD`.

## 1. Context in one paragraph

The user is doing an assignment: build **GeoAssets**, a bilingual (Arabic/English) web app for a Saudi public-utilities body to register field assets, locate them on an interactive map, track their status, and see a simple dashboard. The grade covers **all six lifecycle phases**, not only the app: Business Analysis → Product Design → Engineering Planning → Implementation → Testing & QA → Release. The user must deliver the runnable app, a GitHub repo, every phase's outputs, all AI skills/instructions/workflows, and a short report (experience, time spent, challenges, results). The user plays the **Business Owner**; Claude Opus 5.5 is the **Technical Lead** directing four specialist subagents.

## 2. What has been done

| Item | Status |
|---|---|
| Assignment and business brief analysed; gaps listed as questions | Done |
| Team designed: Lead + Business Analyst, Product Designer, Developer, QA Engineer | Done |
| `CLAUDE.md` (Lead instructions) | Done |
| Agent definitions in `ai-team/agents/*.md` | Done — copied to `.claude/agents/` |
| Folder skeleton `docs/00-inputs` … `docs/06-release`, tasks, handoffs, approvals, decisions, questions | Done |
| Task template `docs/tasks/_TEMPLATE.md` | Done |
| BO answered all questions except Q-016 (deferred) → decisions D-002 … D-031 | Done |
| `.gitignore` | Done |
| `.mcp.json` (GitHub MCP) | Done — needs a Claude Code restart to load |
| Local Git repo + first commit | Done — **local only, never push** (D-021) |
| Skills for each agent (`.claude/skills/` + copy in `ai-team/skills/`) | Done (D-024) — 9 skills wired in through agent frontmatter; see `ai-team/skills/README.md`. Needs a session restart to load. Playwright installed in `.venv` (Chromium); smoke test `tools/qa/smoke_playwright.py` passes (Arabic RTL, Arabic-Indic digits, Hijri) |
| Private GitHub repo `asyadko/mapassets-a-elmahdi` + labels, milestones, board (#35) | Done (D-023) — **no push, no remote** |
| GitHub CLI | Installed; use `GH_TOKEN` = user env `GITHUB_PAT` |
| Issues for Epics/Stories | Not started — created after Phase 01 approval |
| Phase 01 work | **Ready to start** after the restart (skills in place) |

## 3. Key decisions (summary — full list in the decision log)

- **Roles (3):** System Administrator (everything: assets incl. delete, categories, users, geofencing, dashboard) · Data Entry user (add/edit assets, CSV import, manage categories; **no** delete, dashboard or user management) · Viewer (view, search, map only).
- **Nearby-asset check:** warn only, same category, 10 m default, adjustable per category; user must confirm or cancel.
- **Deletion:** soft delete. **History:** full audit of changes (who/what/when).
- **Asset number:** system-generated, unique.
- **Photos:** 1 required, max 3 per asset.
- **Import:** CSV bulk import + an Excel reference template, prefilled with sample rows, compatible with **Excel 2016**.
- **Bilingual:** interface and category names in Arabic + English; asset names stored as entered. Arabic RTL first-class.
- **Geofencing (extra feature):** Admin toggles it per user; when on, the user can only add/edit assets inside their assigned **district**.
- **Boundaries:** districts, municipalities etc. come from the BO's **enterprise map server** — map layers, filters and geofence boundaries.
- **Hosting:** runs on the BO's own machine first; hosted later → simple, portable deployment.
- **Method:** every phase is broken down into **Epics → User Stories → Subtasks** with acceptance criteria, tracked in GitHub.

## 4. Still open (ask the BO)

- **Q-011** Submission deadline (affects the plan; time management is graded).
- **Q-016** DEFERRED by the BO. Map server product/protocol and URL unknown; layers known: districts + municipalities only (D-020). Plan with a stub/sample boundary layer.
- **Deadline: Tuesday 2026-12-15** (D-022) — confirmed by the BO. Draft schedule: Thu 10 skills review + P01 · Fri 11 P01 gate, P02 · Sat 12 P02 + P03 gates, build starts · Sun 13 – Mon 14 build (QA writes tests in parallel) · Mon 14 P05 testing + fixes · Tue 15 P06 release, user guide, final report.

Latest BO answers (D-025 … D-031): Arabic-Indic digits in the Arabic UI; Hijri + Gregorian dates; reject points outside KSA (polygon); history and deleted/restore are admin-only; geofencing applies to Data Entry only; CSV exact duplicates skipped, other rows saved and flagged. Exact duplicate = same category + location + name (BO confirmed).

Earlier answers: several districts per user (D-019); assets live in PostgreSQL/PostGIS, map server is read-only for boundaries (D-020); local repo, no push (D-021).

## 5. One-time setup on the user's laptop (check each; help if missing)

1. `GITHUB_PAT` environment variable — user says it is set (`setx GITHUB_PAT ...`). Verify the GitHub MCP tools are available.
2. `.mcp.json` in the project root with the GitHub MCP server (http, `https://api.githubcopilot.com/mcp/`, `Authorization: Bearer ${GITHUB_PAT}`). Create it if missing — it holds no secret.
3. Copy agents: `ai-team/agents/*.md` → `.claude/agents/`. Keep `ai-team/` too (it is a deliverable).
4. `git init`, first commit, push to a new repo in the user's GitHub organization (ask the org and repo name).

## 6. Next steps (in order)

1. Do the setup above; confirm with the user.
2. **GitHub structure:** labels (`phase:01`…`phase:06`, `type:epic|story|subtask`, `role:admin|data-entry|viewer`, `priority:must|should|could`), one **milestone per phase**, a **GitHub Project** board (Backlog → In progress → In review → Approved → Done). Record this as a TECHNICAL decision.
3. **Phase 01 — Business Analysis**, in parallel (write task briefs first, from `_TEMPLATE.md`):
   - TASK-001 · business-analyst — requirements spec, user stories with acceptance criteria, glossary (AR/EN), traceability; organised as Epics → Stories → Subtasks.
   - TASK-002 · product-designer — personas (3 roles) and key user flows draft (stays DRAFT until TASK-001 approved).
   - TASK-003 · qa-engineer — testability review of TASK-001 stories (after first draft).
   Lead reviews → creates the approved Epics/Stories/Subtasks as GitHub issues → BO approves Phase 01 gate.
4. Continue phase by phase with the same pattern.

## 7. Working notes

- Keep it simple; avoid over-engineering (the grade rewards it). Scale: 50 users, 10,000 assets.
- Likely technical direction to evaluate in Phase 03 (not decided): one web app + PostgreSQL/PostGIS, map with clustering, server-side permission checks, i18n with RTL.
- Log time per task — needed for the final report. Time so far: ~3 h of setup, analysis and skill review on 2026-12-10.
- Commit messages: `<phase>: <what> (TASK-NNN)`.


## Status 2026-12-16 (correction cycle for the Business Owner)
- Branch `correction/phase-01`. The original implementation stays on `implementation` (organisation repo untouched, not pushed).
- Approved: Business Analysis rev 6 (D-105, 2026-12-15); Product Design functional direction and Engineering direction (D-106, 2026-12-16).
- Done: specifications revision 2 in `docs/03-engineering/v2/` with the BO's eight corrections; version check (Node 22 ends 2027-04-30, so V2-T0 upgrades to Node 24); skills (`role-permissions`, `geo-postgis`, `bilingual-rtl`, `user-stories-ac`) and agents carry the v2 rules; TASK-033 and TASK-034 briefs.
- **Waiting:** (1) the project submitter's human engineering review of the specifications, to be recorded in TASK-033; (2) a person's visual review of the design. **No code before (1).**
- Then: run TASK-034, V2-T0 first (backup and restore drill, Node 24). Parallel agents only for T2, T4, T7, T9 after T1.
- Public review repo: `Amruemad/geoassets-bo-review` (main = review pack, `implementation` = original). Use `-c http.postBuffer=1048576 -c pack.threads=1` for git there.

### Update 2026-12-16 (later)
- BO approved the specifications revision 2 (D-107) and asked four changes, applied in revision 3: photo crash safety (unique name before commit, sweep), category duplicates shown not renamed, simplified boundary (one source, about 40 points), method consistency (CLAUDE.md step 4 no longer records task approvals).
- **Do not start code until the submitter says "start"** and the human engineering review is recorded in TASK-033. Then begin with V2-T0.


## Status 2026-12-20 (release 2.0.0 in progress) - READ THIS FIRST
- Branch `release/2.0.0` (from `correction/phase-01`). Original build: branch `implementation` and the organisation repo (never push there). Public review repo: `Amruemad/geoassets-bo-review` (main = review pack; push with the token in URL for one command: `git -c http.postBuffer=1048576 -c pack.threads=1 push https://x-access-token:$TOKEN@github.com/...`, token from user env `GITHUB_PAT`, never write it to a file). Local clone of it is in the scratchpad and may be gone: re-clone.
- Approvals so far (BO, written): BA revision 6 (D-105), specs revision 3 and plan (D-107, 2026-12-16). Human engineering review: Amr Emad, 2026-12-20. Start of code: 2026-12-20. BO says no approval needed per task. Visual design review: still pending, recorded separately.
- Done and committed: V2-T0 (backup+restore drill, Node 24, duplicate-category report, version check), V2-T1 (roles admin/viewer, migration 003). V2-T2 (remove CSV import): done and committed 2026-12-20 (AI reviewed).
- Next: T3 country boundary, T4 history removal + logging, T5 asset rules (idempotent create, one photo, 10 m fixed, photo consistency), T6 categories, T7 dashboard, T8 pages (multi-select status chips, Q-083), T9 recovery command, T10 contract migration (drops), T11 verification (incl. real-phone check, all tests, user guides, release notes, 2.0.0). Specs: `docs/03-engineering/v2/`.
- Method per task: write a brief `docs/tasks/TASK-034-Tn-*.md`, launch the developer agent (sonnet, background), review its handoff `HO-0xx`, check with grep + targeted tests, commit, log time in `docs/06-release/time-log.md`. Run tasks one at a time (they share the test database). Use `git -c core.safecrlf=false ... 2>&1 | grep -v warning` to keep output small.
- Tools: Node 24 at `C:\Users\Lenovo\AppData\Local\nvm\v24.24.0` (put first on PATH in the command, never `nvm use`); Docker Desktop must be running (start `C:\Program Files\Docker\Docker\Docker Desktop.exe`, may need two tries). Dev DB has 331 assets, one admin, 24 viewers (converted smoke accounts).
- Tokens: keep outputs short, do not re-run full suites after every task, one fresh session after T2 (context was 77% full).
- Pending questions for the BO: none open. Known: Esri 4.34 no retirement date; `vitest` major upgrade deferred; drop-migration drill on 1.2.1 data to repeat in T10.

- **GO given by the submitter on 2026-12-21: finish T3 to T11 in a fresh session.** Test counts at T2: shared 15, server 533, web 409.

### Efficiency rules from the submitter (2026-12-21): "reduce tests to finish work faster"
- During T3 to T9: each Developer task runs lint plus only the tests of the files it changed (plus the permission-matrix test). No full suite per task.
- Full suite exactly twice: once before T10 (the drop migration) and once for the release in T11. Never delete a test except tests of removed features. Do not skip the BO-required release checks: all mandatory tests, retest of fixed defects, regression of changed areas, migration run on clean and restored data, real-phone check (needs the user's phone), traceability check, user guides and release notes updated.
- The Lead reviews each task by diff list, grep and the targeted tests only. Keep outputs short; commit with `git -c core.safecrlf=false ... 2>&1 | grep -v warning`.
- The user said "go ahead and finish": run T3 to T11 without waiting between tasks; stop only for a real blocker or a decision that is the BO's. Visual design review by a person stays pending and recorded separately. At the end, do not claim BO acceptance: report that it is ready for the BO's acceptance.
