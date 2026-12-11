# Session Handoff — read this first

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

## 0. Latest status (2026-12-10, evening) — this section wins over older sections below

| Item | Status | GitHub issue |
|---|---|---|
| Phase 01 (TASK-001…003) | BO APPROVED (rev. 3) | #63–#65 closed; 11 epics + 51 stories open on board #35 |
| TASK-005 spike | APPROVED (PostGIS check waits for Docker Desktop) | #67 closed |
| Phase 03 `architecture.md`, `plan.md` | SUBMITTED, waiting for BO | — |
| TASK-004 Phase 02 | Step A rejected by BO → **revision 2** in progress (Jade palette, D-071) | #66 open |
| TASK-015 test plan + 421 TCs | APPROVED (D-070 answers) | #68 closed |
| TASK-006…014 build tasks | Planned; start after Phase 02 + 03 gates | #69–#77 open |

- Models: Lead on Opus, BA, Designer and QA on **Haiku** (D-082), Developer on **Sonnet** (D-085).
- Team communication: `docs/team/team-board.md` + cross-review duties in `CLAUDE.md`.
- GitHub: issues and board are synced with `tools/github/create_issues.py` (idempotent; re-run after adding tasks). Code is **not pushed** (no remote) unless the BO says otherwise.
- Waiting for the BO: identity revision 2 review, Q-053/Q-054, Phase 03 approval, Docker Desktop, Q-058 (devices for Mon 14).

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
