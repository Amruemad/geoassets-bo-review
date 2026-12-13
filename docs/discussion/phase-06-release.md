# Phase 06 — Release & Delivery: discussion pack

> For the BO review session. **Status:** signed off by the BO for 1.0.0 (D-090) and 1.1.0 (D-094). 1.2.0 and 1.2.1 are waiting for your retest.
> Sources: `docs/06-release/` (guides, release notes, final report, deployment plans), `dist/`, GitHub Releases.

## 1. What has been delivered

| Deliverable | Where |
|---|---|
| Runnable app with HTTPS and nightly backup | `app/`, `start.ps1` / `drop.ps1` |
| Install guides, Arabic and English (tested on a clean clone) | `docs/06-release/install-guide.md`, `install-guide-ar.md` |
| Native Windows Server path (no Docker) | `docs/06-release/deployment-windows-native.md`, `app/scripts/windows/` (D-099) |
| User guides, Arabic and English | `docs/06-release/user-guide-ar.md`, `user-guide-en.md` |
| Technology and architecture explanation, Arabic and English | `docs/06-release/technology-and-architecture.md` (+ `-ar`) |
| Release notes and final report (experience, time, challenges, results) | `docs/06-release/release-notes.md`, `final-report.md` |
| Packages | `dist/geoassets-1.0.0.zip`, `1.1.0.zip`, `1.2.0.zip`, also on GitHub Releases |
| AI team: instructions, agents, skills, workflows | `CLAUDE.md`, `ai-team/agents/`, `ai-team/skills/`, `docs/tasks/_TEMPLATE.md`, team board |
| Full history of decisions, questions and approvals | `docs/decisions/`, `docs/questions/`, `docs/approvals/` |
| Tracking | Private GitHub repo `asyadko/mapassets-a-elmahdi`: epics → stories, tasks → change requests and defects, milestones per release, every issue linked (D-095) |

## 2. What we understood from the BO

- The code lives in your **private GitHub repo**. Pushing commits, tags and releases there is approved (D-090, D-095).
- Every release gets a **tag, a zip package and a GitHub Release**, after your sign-off (D-094, D-095).
- The user guides and install guides are in **both languages** (CLAUDE.md, Phase 06 gate).
- The final report must cover the experience, the time spent, the challenges and the results (the assignment).

## 3. Still open

| Item | Question for you | Our suggestion |
|---|---|---|
| **1.2.0 / 1.2.1 sign-off** | After your retest, sign off and we tag `v1.2.1`, build `dist/geoassets-1.2.1.zip` and publish the GitHub Release. | Combine both in one sign-off as 1.2.1. |
| Release notes and guides for 1.2.x | They describe 1.2.0. After sign-off, the BA adds the 1.2.1 fixes. | Short addendum, Arabic and English. |
| Final report | Brought up to date with TASK-030/031 and the total time spent. | Done at final sign-off. |
| Native Windows install | The scripts have only passed a syntax check; they have not run on a real Windows Server. | Your IT runs the go-live checklist once (`deployment-windows-native.md` §12). |
| Cleanup on the build machine | Test containers (`geoassets-pkg`, `pkg-sched-test`) and test data (QA-BK…, QA110…, SEED10K-KSA-…). | Remove them before handing over the machine (commands in `HANDOFF.md`). |

## 4. Points to discuss tonight

1. **Final submission:** is anything missing from the delivery list above for the organizers?
2. Who **receives** the system (IT contact), and on which server?
3. Do you want a **short demo script** (5 minutes, Arabic) for the submission?
4. After submission: do we keep a **Backlog** milestone for the Future items, or close the project?
