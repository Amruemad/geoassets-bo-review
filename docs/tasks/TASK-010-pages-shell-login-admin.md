# TASK-010: Pages 1 — app shell, AR/EN, theme, login, users admin, categories, no-permission

| Field | Value |
|---|---|
| Phase | 04 |
| Assignee | developer (Sonnet, D-085) |
| Depends on | TASK-007, TASK-008b APPROVED |
| Can run in parallel with | TASK-013 (server import; different folders) |
| Status | APPROVED (Lead, 2026-12-11) |
| Time spent | start 2026-12-11 |

## Goal
The React app shell and the first screens, built to the BO-approved Phase 02 designs, talking to the real API.

## Approved inputs
- Designs (approved, the source of truth for look and behaviour): `docs/02-product-design/screens/01-login.html`, `02-home-navigation.html`, `07-categories.html`, `10-users.html`, `13-no-permission.html`; `design-system.md` (tokens, §11 patterns, §12 text keys); `screens/README.md`; brand icons `docs/02-product-design/brand/icons/sprite.svg` (Phosphor, MIT), fonts already in `app/web/public/fonts`.
- Stories US-001…US-008, US-028…US-031, US-037, US-046…US-048, US-052; D-067 (glass rules), D-071, D-075 (theme), D-076 (primary on start side), D-078, D-080, D-081 (no hard maxlength: counter + `msg.max_length`), D-082 (theme labels, saved per device), D-084 (`state-loading/empty/error` hooks).
- API: `app/server/src/modules/{auth,users,categories,boundaries}` routes and `docs/04-implementation/TASK-007-auth-notes.md`. Server messages: `app/server/src/core/messages/{ar,en}.json` — copy the `msg.*` keys into `app/web/src/i18n`.
- Skills: `bilingual-rtl`, `role-permissions`, `frontend-design`.

## Files you own
`app/web/**` only (plus a Vite dev proxy `/api` → `http://127.0.0.1:3000`). Do not edit `app/server/**`.

## Expected outputs
- Shell: phone glass tab bar (Map, Assets, More) and desktop Forest glass top bar exactly as 02; routes for every screen (placeholders for TASK-011/012/013/014 screens); account menu with theme switch (المظهر: تلقائي/فاتح/داكن, localStorage, follows OS in System), language switch (always visible, FR-052), Log out; route guards by role (Viewer/Data Entry/Admin per the permission matrix); 401 → login; 403 → page 13.
- i18n: Arabic default (`dir=rtl`), English LTR; Arabic-Indic digits and Hijri + Gregorian dates via `Intl` in Arabic (US-047/US-048).
- Pages: Login (01, lockout and error messages), Users admin (10, incl. geofence switch + district picker for Data Entry, reset password, deactivate, last-admin lock), Categories (07), No permission (13).
- The same `data-test` hooks the designs use.
- Vitest component tests for guards, theme persistence, i18n/digits/dates, and form validation; a Playwright (Python, `.venv`) smoke script `tools/qa/smoke_010.py` that logs in against the running dev server and screenshots login, users and categories at AR 375 and EN 1366, light and dark, into `docs/05-testing/evidence/p04/task-010/`.
- Handoff `docs/handoffs/HO-010-dev-to-lead.md` (SUBMITTED).

## Acceptance checklist
- [ ] `npm test`, `npm run lint`, `npm run build` pass in `app/`.
- [ ] Screens match the approved designs (layout, tokens, glass only on chrome, primary on start side) in AR 375 and EN 1366, light and dark — screenshots attached.
- [ ] Role guards match the permission matrix; Viewer never sees admin menu items.
- [ ] Theme switch per D-082; language switch on every screen.
- [ ] No `dangerouslySetInnerHTML`; user text always rendered as text.
- [ ] Bilingual/RTL · Mobile · Permissions · Traceable.
