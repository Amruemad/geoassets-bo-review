# HO-010: TASK-010 pages 1 (Developer to Lead)

From: Developer   To: Lead   Ref: TASK-010   Type: Handoff   Status: SUBMITTED

## What changed (`app/web/**` only, plus `tools/qa/smoke_010.py`)
- Shell (design 02): phone glass header + tab bar (Map, Assets, More panel), desktop Forest glass bar, account menu (name, username, role, theme System/Light/Dark with check, language, Log out), language switch on every screen.
- Auth: `/api/auth/me`, login, logout, language saved per user; 401 goes to login with `msg.session_ended` and returns to the asked page; 403 shows the no-permission page. Route rules in `src/permissions.ts` (single source, matches the permission matrix); unknown address shows not-found.
- Pages: Login (01), Users list + form (10: geofence switch, district picker with search and chips, last-admin lock, reset password, deactivate/reactivate), Categories (07: list, add/edit dialog with D-081 counters, delete), No permission (13). Placeholders for map, assets, import, dashboard, deleted assets.
- i18n: flat keys, `{name}` placeholders, server `msg.*` copied; server errors are shown from our own files by code. Arabic-Indic digits and Hijri + Gregorian via `Intl` (`src/format.ts`, Riyadh time). Theme in `src/theme.ts` (localStorage `ga-theme`, follows OS).
- Styles: `src/styles/app.css` from the approved screens; tokens added to `tokens.css` (all three blocks kept identical). Icons `public/icons.svg`, marks `public/marks.svg`.
- Vite proxy: `changeOrigin: false` (needed for the Origin check, D-083).
- New devDependencies in `app/web`: jsdom, @testing-library/react, @testing-library/dom.

## How to run
From `app/`: `npm run dev:server`, `npm run dev:web`, open http://localhost:5173. Smoke: `.venv/Scripts/python.exe tools/qa/smoke_010.py` (reads SMOKE_USERNAME / SMOKE_PASSWORD from git-ignored `app/.env`).

## Results
- `npm test`: shared, web 12 files / 186 tests pass; server 522 pass, 1 failed on the full run (`create-admin.test.ts` weak password / taken username, 5.8 s under load); it passes alone (6/6). Not mine; flaky under parallel load.
- `npm run lint`: clean. `npm run build`: passes.
- Smoke: 136 passed, 0 failed (AR 375 and EN 1366, light and dark; roles Viewer and Data Entry; real create/edit/reset/deactivate of a user and add/edit/delete of a category).
- Screenshots: `docs/05-testing/evidence/p04/task-010/` (01-login, 02-account-menu, 07-categories, 07-category-dialog, 10-users, 10-user-form-geofence, 13-no-permission).

## Deviations and limits
- Login theme switch stretched to card width (design shows it shrink-wrapped).
- Districts whose name repeats (43 of 433) show their municipality; not in the design.
- Phone has no Add asset button outside the map sheet (TASK-011).
- Page title: phone header has mark only, title in content (as 07/10).
- No server-side GET for one user: the form reads the users list.
- Smoke leaves `smoke_*` users and the dev DB (no delete API). Test admin credentials are only in `app/.env`.
- Web test `i18n.test.ts` fails when the server adds a `msg.*` key not copied (excludes `msg.import_*`, `msg.upload_failed`).
- Not browser-checked: reduced-transparency fallback, real phone devices.
