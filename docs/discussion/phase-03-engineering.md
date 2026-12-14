# Phase 03 — Engineering Planning & Solution Design: discussion pack

> For the BO review session. **Status: awaiting your approval.** "D-085" records an approval given in the working chat, not by you.
> **Implementation was already carried out before your approval.** This pack was written after the build, so it also mentions later work.
> No feature-level or task-level specifications existed before implementation. [Feature designs](../03-engineering/feature-design.md) and [task specifications](../03-engineering/task-specifications.md) were written on 2026-12-14 from the implemented solution.
> Sources: [architecture](../03-engineering/architecture.md), [plan](../03-engineering/plan.md), [spike report](../03-engineering/spike-report.md), [decision log](../decisions/decision-log.md).

## 1. What we understood from the BO

### Hosting and access
- v1 runs on **your own machine** first. Production hosting comes later, so installation must be simple and portable (D-017).
- Field phones reach it over **HTTPS on the office network** with a local certificate. Browsers allow GPS and the camera only over HTTPS (D-039).
- **One command** starts the whole system with Docker (`start.ps1`) and one removes it (`drop.ps1`) (TASK-023).
- A **Windows Server without Docker** gets a second, native installation path: PostgreSQL, Node.js and Caddy as Windows services (D-099, approved). IIS is used only if your IT requires it.
- A **nightly backup** of the database and photos goes to a local folder, with a documented restore step (D-054).

### Data and the map
- Assets are stored in **our own PostgreSQL + PostGIS** database. Your **ArcGIS map service** is read only, used for boundaries (D-020).
- Boundary layers on the map are drawn **live from your service**. The copy the app keeps for its checks (inside the province, geofence, filters) is taken only from that service (D-060, D-061).
- **Base map:** Esri satellite with labels ("hybrid"), with **no API key** (D-033, D-059). It needs internet access. Only map tiles are requested from outside; no asset data leaves the machine.
- **Map engine:** ArcGIS Maps SDK for JavaScript 4.34, served by the app itself, with its built-in clustering (D-051, D-066).

### Technology (what we built with)
TypeScript everywhere · Node.js 22 + Fastify 5 (API) · React 18 + Vite (pages) · PostgreSQL 16 + PostGIS 3.4 · Caddy (HTTPS) · argon2id passwords, sessions stored in the database · sharp (photo compression to ≤ 1600 px) · Vitest + Playwright (tests).

### Security choices
- The app connects to the database with a **least-privilege account**. The change history can only be added to, never edited (D-086).
- A change request sent from another website is refused (403) (D-083).
- Passwords are stored hashed. After 5 failed logins the account is locked for 15 minutes. A session lasts at most 8 h, with a 60-minute idle timeout (D-047, D-056).

### How the team works
- The Technical Lead (Claude Opus) plans, reviews and approves. The BA, Designer and QA agents run on Claude Haiku and the Developer on Claude Sonnet, to keep the cost low (D-082, D-085).
- Work is split into Epics → Stories → Subtasks and tracked in the private GitHub repo with full linking (D-011, D-095).
- The plan has a **cut line** for when a day slips (`plan.md` §3): US-041 first, then date filter, category delete and report download, then map polish. Never cut: permissions, the province and geofence checks, the nearby warning, photos, history, Arabic and English, CSV import.

## 2. Decisions the Lead made for you: please confirm or change

| Decision | What the Lead chose |
|---|---|
| D-056 | A 60-minute idle timeout on top of the 8-hour session (protects shared office PCs). |
| D-058 | Phones from 360 px wide, portrait. Landscape must not break but is not tested separately. |
| D-066 | ArcGIS SDK **4.34** (the last 4.x). Version 5.x is not adopted in this release. |
| D-086 | The app's database account cannot change or delete history rows. |
| D-088 | The map does not contact your map service until a user turns a boundary layer on. Failed loads retry once, then show a notice. |
| D-099 | The Docker path is used when Docker runs Linux containers, otherwise the native Windows path. |

## 3. Still open

| Item | Question for you | Our suggestion |
|---|---|---|
| **Q-058** reference machine | Which machine is the "normal office PC" for the performance targets (map ≤ 3 s with 10,000 assets)? | Your install machine. Otherwise the dev machine, with its specification written down. |
| Production hosting | Where will v1 live after your own machine: a server in your data centre, the cloud, or a Windows Server? | Decide before go-live. The native Windows plan has a go-live checklist (`deployment-windows-native.md` §12), not yet run on a real server. |
| Internet dependency | The satellite base map and your map service need internet access. Is that allowed on the target network? | If not: an internal base map service, which would be a change request. |
| Phone certificate | Every phone must trust the local HTTPS certificate once. Does your IT have a company certificate authority? | A company certificate removes that per-phone step. |
| Backups | Backups go to a local folder only. Do you need off-site copies? | Copy the backup folder to a network share (listed as Future). |

## 4. Points to discuss tonight

1. **Target server:** Docker or Windows Server native? Who in IT will run the go-live checklist?
2. Is **internet access** for the base map acceptable in production?
3. Do you want the **ArcGIS SDK 5.x** upgrade in a later release?
4. Backup retention (7 nightly copies today) and off-site copies.
