# GeoAssets: technologies and architecture, and why we chose them

Arabic version: [technology-and-architecture-ar.md](technology-and-architecture-ar.md).

| Field | Value |
|---|---|
| Audience | Business Owner (BO), for the technology discussion |
| Author | Technical Lead |
| Date | 2026-12-15 (release 1.1.0) |
| Based on | Approved Phase 03 architecture (`docs/03-engineering/architecture.md`), technical spike (`spike-report.md`), decision log D-001…D-094, test and install results |

## 1. The short answer

GeoAssets is **one web application with one database**, packaged in **Docker** so that it starts with one command on the organisation's own machine.

- **Server:** **Node.js + TypeScript** (Fastify).
- **Database:** **PostgreSQL with PostGIS**.
- **Pages:** **React**, with the **ArcGIS Maps SDK for JavaScript** for the map.
- **HTTPS:** **Caddy** makes the site work on phones with GPS and the camera.

We chose this because it is the **smallest set of proven, free tools that meets every requirement**:

- 10,000 assets and 50 users;
- Arabic and English with right-to-left layout;
- spatial rules (Eastern Province, geofence, nearby assets);
- your ArcGIS map service;
- phones in the field;
- a local install that can later move to a server unchanged.

Nothing in the stack needs a paid licence or an API key.

The results back the choice up:

- the map loads 10,000 assets in about 1.2 s, against a 3 s target;
- the list and the dashboard load in about 0.2 s, against 2 s;
- 992 automated tests pass;
- 0 failed test cases;
- a fresh install from the guide works in about 3 minutes.

## 2. What drove the choices

Every technology decision was made against these requirements and BO decisions, not against fashion.

| Driver | Source | What it forces |
|---|---|---|
| Runs on the organisation's own machine first; production hosting later; simple and portable | D-017 | One self-contained package; no cloud-only services |
| About 50 users and 10,000 assets | Phase 01 | No need for distributed systems; one server is plenty |
| Map with the **ArcGIS Maps SDK for JavaScript** and built-in clustering | D-051 (BO decision) | The pages must be a JavaScript application |
| **No ArcGIS API key** | D-059 | A base map that loads without a key; verified in the spike |
| Boundaries live from **your ArcGIS map service**, a loaded copy only for checks | D-060, D-061 | Read the service from the browser; a loader that copies it into our database |
| Spatial rules: inside the Eastern Province, district geofence, nearby-asset warning | BR rules, D-030, D-053 | A database that does real geometry and distance in metres |
| Arabic default, English option, RTL, Hijri and Gregorian dates, Arabic digits | D-025, D-026, D-050 | Full control of layout direction and date/number formatting |
| Phones in the field: GPS ("use my location") and camera | D-052 | **HTTPS** is mandatory: browsers block GPS and the camera on plain HTTP |
| Speed: list/search/dashboard ≤ 2 s, map ≤ 3 s with 10,000 assets | D-051, NFR-006 | Efficient queries and a light map payload |
| Security: passwords hashed, sessions, permissions on the server, insert-only history | NFR-007, NFR-009 | Server-side rules, a least-privilege database role |
| Data stays inside: only map pictures and boundary lines come from outside | NFR-008 | No external services for data, logins or storage |
| Short delivery time with a small (AI-assisted) team | Plan | Mainstream tools with good documentation; no custom frameworks |

## 3. The architecture

### 3.1 Picture

```
 Phone / PC browser ──HTTPS──► Caddy (HTTPS certificate, port 443)
                                  │
                                  ▼
                       GeoAssets app (Node.js 22 + Fastify)
                       ├─ serves the web pages (React) and the map SDK files
                       ├─ /api/*   the JSON API, protected by a session cookie
                       └─ /photos/ asset photos, permission-checked
                                  │ SQL
                                  ▼
                       PostgreSQL 16 + PostGIS ◄── boundary loader (at install / admin refresh)
                                                         │ read-only query
 Browser ──HTTPS──► Esri base map pictures                ▼
 Browser ──HTTPS──► BO map service (live boundary layers) ◄┘

 Backup service: every night, a database dump plus a copy of the photos, kept for a set number of days.
```

Four Docker containers: `db`, `app`, `caddy`, `backup`. `.\start.ps1` starts them all and `.\drop.ps1` removes them.

### 3.2 The style: a modular monolith, three layers

- **Three layers:** browser (pages and map) → application server (API and rules) → database (data and spatial checks). This is the standard, well-understood shape for a business web application.
- **One deployable application ("monolith")**, split inside into **modules**: auth, users, categories, assets, photos, history, imports, boundaries, dashboard. Each module keeps its routes, its SQL and its tests together.
- **The server is the authority.** Every rule that matters runs on the server: role, geofence, province, photos, nearby assets and duplicates. The screens repeat those rules only to give faster feedback, so a user who bypasses the screen still cannot break a rule.
- **One shared package** holds what must be identical on both sides: the status and role lists, Arabic-text and digit normalisation. That is why CSV import and the form behave the same.

### 3.3 Why this architecture and not another

| Option | Why not, for this project |
|---|---|
| **Microservices** (separate services for assets, users, map…) | Built for large teams and very high traffic. At 50 users they would add network calls, more deployments and more failure points, with no benefit. |
| **Serverless / cloud functions** | Ties the system to one cloud provider and needs internet hosting. That conflicts with D-017 (run on our own machine first) and NFR-008 (data stays inside). |
| **A separate GIS server** (e.g. ArcGIS Enterprise or GeoServer) for our own assets | Expensive licence or another server to run. PostGIS already does every check we need, and your existing map service already publishes the boundaries. |
| **Server-rendered pages only** (no JavaScript application) | The ArcGIS SDK is a JavaScript library and the map is the heart of the app (D-051), so the pages have to be a JavaScript application anyway. |
| **Native mobile apps** (iOS/Android) | Two more code bases and app-store publishing. A responsive web app over HTTPS already gives phones GPS, camera and the full feature set. |

**What we keep for later:** the same design scales up by running the same containers on a bigger server or a hosted environment. If the organisation grows far beyond the current numbers, the modules are already separated, so one could be moved out if ever needed.

## 4. Each technology and why

| Layer | Technology (version) | Why we chose it | Alternatives considered |
|---|---|---|---|
| Language | **TypeScript** on server and pages, **Node.js 22 LTS** | One language end to end: the map SDK is JavaScript, so the pages had to be JavaScript, and using it on the server too means shared rules and one skill set. TypeScript catches mistakes before they run. LTS means long-term security updates. | Python/Django, C#/.NET, Java/Spring: all good, but they would mean two languages and duplicated validation |
| API server | **Fastify 5** | Small and fast, with built-in request validation, file uploads (photos, CSV, ZIP) and cookie sessions. Little code to maintain. | Express (older, fewer built-ins), NestJS (heavier abstractions than this size needs) |
| Database | **PostgreSQL 16 + PostGIS 3.4** | Free and open source, and the reference database for spatial data. It handles "is this point inside the Eastern Province / this district" (`ST_Covers`), distance in real metres for the nearby check (`geography`), repair of invalid polygons from the service (`ST_MakeValid`), and fast spatial indexes. The spike found the province polygon in the service is invalid; PostGIS repairs it. | SQL Server (licence cost, weaker spatial functions), MySQL (weaker spatial support), MongoDB (no proper geometry repair or transactions for our rules) |
| Database access | **node-postgres (`pg`) with plain, parameterised SQL**, SQL migration files | The spatial rules are SQL by nature; an ORM would hide them and make them slower to check. Parameterised queries block SQL injection (NFR-007). | Prisma, TypeORM: convenient for simple tables, awkward for PostGIS |
| Validation | **Our own rule functions** on the server, with **shared** normalisation code (Arabic text, digits, status and role lists) | One rule set for the form and the CSV import (BR-015), in a fixed check order (D-032). The design named the zod library, but the rules turned out small enough to write directly, so we kept one less dependency. | zod / joi libraries |
| Web pages | **React 18 + Vite 7 + React Router 7** | React is the most widely used UI library, with a large pool of developers; it handles 13+ screens with forms and states well. Vite gives fast builds. | Angular (heavier), Vue (smaller ecosystem in the region) |
| Styling and RTL | **Plain CSS with logical properties** and the Phase 02 design tokens; no UI component kit | Logical properties (`inline-start`/`inline-end`) flip the whole layout between Arabic and English automatically. Component kits often break in RTL and impose their own look; we kept full control of the approved design. | Bootstrap, Material UI |
| Languages, dates, digits | **i18next** (`ar.json`, `en.json`) + the browser's built-in **Intl** | Every text in both languages; Hijri (Umm al-Qura) and Gregorian dates and Arabic-Indic digits from the browser itself, with no extra library. | Hand-made date conversion (error-prone) |
| Map | **ArcGIS Maps SDK for JavaScript 4.34** (`@arcgis/core`), served by our own app | **BO decision** (D-051). It speaks natively to your ArcGIS Server map service and has built-in clustering. The hybrid base map loads **without a key** (D-059, verified). We use 4.34 because it was the version tested in the spike; we serve it ourselves rather than from a CDN, so the app does not depend on another site being up (NFR-012). | Leaflet, OpenLayers: free and capable, but weaker with ArcGIS services and no built-in clustering of this quality |
| Logins and security | **argon2id** password hashes, **server-side sessions** stored in PostgreSQL, `HttpOnly` + `Secure` + `SameSite` cookie, origin check on writes, lockout after failed attempts, 8 h / 60 min session limits | argon2id is the current recommended password hash. Server sessions can be ended immediately (logout, disabled user), unlike tokens. With one server there is nothing to gain from JWT tokens. | JWT tokens (harder to revoke), bcrypt (older) |
| Database permissions | The app connects as a **least-privilege role** (`geo_app`); history has no UPDATE/DELETE rights | Makes "history can never be changed" (NFR-009) true even if the code had a bug (D-086). | Single owner account (simpler, less safe) |
| Photos | **sharp**: resized to ≤ 1600 px, JPEG quality 80, rotation fixed; stored on disk, permission-checked | Phone photos of about 10 MB become a few hundred KB: faster popups, smaller backups (D-037). | Storing originals (slow, large) |
| CSV, ZIP, Excel | **csv-parse**, **iconv-lite** (Arabic Windows-1256 files), **yauzl** (ZIP), **exceljs** (Excel 2016 template) | Matches the field workflow: walk, photograph, then bulk-upload (D-052, D-055). Handles Arabic CSVs saved by Excel. | — |
| HTTPS | **Caddy 2** with its own local certificate authority | Phones block GPS and camera without HTTPS. Caddy creates and renews certificates by itself, with a two-line configuration. | nginx (manual certificates), IIS (Windows-only, more setup) |
| Packaging and running | **Docker Compose**: four containers; `.\start.ps1` and `.\drop.ps1` | One command installs the same system on any machine, now locally and later on a server (D-017). Tested from a fresh copy. | Manual installs of Node and PostgreSQL (many steps, easy to get wrong), Kubernetes (far too heavy) |
| Backup | **pg_dump** plus a copy of the photos, nightly, with a set number kept; restore tested | Standard PostgreSQL tools; restore is tested, not assumed (D-054). | — |
| Testing | **Vitest** (unit and API tests against a real PostGIS database), **Playwright** (end-to-end in the browser, Arabic/English, phone/desktop) | Tests use the real database so spatial rules are truly checked. 992 automated tests; 470 written test cases executed. | Mocked databases (would miss spatial bugs) |

## 5. Did the choices work? The evidence

| Requirement | Target | Result |
|---|---|---|
| Map with 10,000 assets | ≤ 3 s | **1.19 s** |
| Asset list / search / dashboard | ≤ 2 s | **0.21 s / 0.35 s / 0.21 s** |
| Automated tests | — | **992 passing** (shared 15, server 545, web 432) |
| Test cases executed | — | 470 cases, **0 failed**; Priority 1: 220 pass, 48 partial (written gaps), 9 need devices or software not available here |
| Defects | — | 5 found, 4 fixed and verified; the fifth (DEF-003) is data in the map service |
| Fresh install from the guide | Simple and portable | First start **about 3 minutes**, later starts **6 s**; backup and restore tested |
| Map service quality issues (invalid polygon, repeated codes, missing English names) | Must not break the app | Handled by the loader rules (D-066); 433 districts loaded, 4 without a code skipped and logged |
| Licences and keys | None needed | **No paid licence, no API key** |

Performance was measured with 10,000 seeded assets on the development PC (Q-058: the official reference machine is still to be named).

## 6. Trade-offs and limits, stated plainly

| Trade-off | What it means | When to revisit |
|---|---|---|
| One server, no clustering of servers | If that machine is off, the system is off. Nightly backups protect the data, not availability. | When the system becomes critical all day: run it on a hosted server with monitoring. |
| Local HTTPS certificate | Each phone and PC must trust the certificate once (steps in the install guide). | When IT provides a company certificate or a public domain; Caddy then uses it with no code change. |
| The map needs the internet | Base map pictures (Esri) and boundary layers (your service) come from outside. Checks keep working on the loaded copy; the list still works. | If an offline mode is ever needed. |
| Whole result set sent to the map | Excellent at 10,000 assets (about 600 KB). | Above roughly 50,000–100,000 assets: switch to server-side clustering or vector tiles. |
| Map SDK 4.34, not 5.x | 4.34 was tested; 5.x changes the API. | In a later release, as a planned upgrade with its own test round. |
| Username/password logins | No single sign-on with the organisation's directory. | If the organisation wants Active Directory or SSO; the session design allows adding it. |

## 7. Questions the BO may ask

**Why not use the organisation's ArcGIS platform for everything, assets included?**
The assets need rules that live in the application: roles, geofencing, the nearby warning, photo limits, insert-only history and Arabic search. Keeping assets in PostgreSQL makes those rules simple and free. We still use ArcGIS where it is strongest: the map SDK, the base map and your boundary service.

**Is PostgreSQL "enterprise enough"?**
Yes. It is used by governments, banks and large companies, it is free, and PostGIS is the reference for spatial databases. Our load (50 users, 10,000 assets) is very small for it.

**Why JavaScript/TypeScript on the server?**
The map SDK forces JavaScript in the browser. Using the same language on the server means one team, one set of rules shared by the form and the import, and fewer bugs from translating rules between languages.

**What does it cost to run?**
Software licences: nothing. It needs one machine (or later one server) with Docker, and an internet connection for the map pictures and boundaries.

**Can it move to the cloud or a data centre later?**
Yes. The same Docker containers run anywhere Docker runs. Point `SITE_ADDRESS` at the new name and restore the latest backup.

**Is it secure?**
Passwords are hashed with argon2id. Every permission is checked on the server. The database role cannot change history. Sessions end after 8 hours (or 60 idle minutes) and accounts lock after repeated failures. Only HTTPS is used, the database port is closed to the network, and no asset or user data leaves the machine.

**What if the map service or the internet is down?**
Saving and checking assets keep working on the last loaded boundaries. The map shows a clear message for the missing layers, and the asset list stays usable.

**How hard is it to maintain or hand over?**
Every technology is mainstream and widely taught. Every decision is in the decision log, and every phase document and test is in the repository, so a new developer can trace why the system is as it is.

## 8. Where to read more

- Architecture: `docs/03-engineering/architecture.md`
- Spike (proof of the map, loader, HTTPS): `docs/03-engineering/spike-report.md`
- Decisions: `docs/decisions/decision-log.md`
- Install and run: `docs/06-release/install-guide.md` (Arabic: `install-guide-ar.md`)
- Results: `docs/06-release/final-report.md`, `docs/05-testing/`
