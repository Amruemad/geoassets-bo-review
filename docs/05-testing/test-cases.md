# GeoAssets — Test Cases (Release 2.0.0)

| Field | Value |
|---|---|
| Phase | 05 Testing & QA (re-mapped for Release 2.0.0, TASK-034-T11) |
| Status | `AI REVIEWED – ACCEPTED (not an approval)` — awaiting BO acceptance |
| Date | 2026-12-21 (original 2026-12-10; revised 2026-12-11, 2026-12-15; re-mapped for 2.0.0 on 2026-12-21) |
| Approved scope | `docs/01-business-analysis/user-stories.md` Revision 6 (34 approved stories) |
| Plan | `test-plan.md` · Traceability: `docs/01-business-analysis/traceability.md` · Check: `npm run traceability` |

## Release 2.0.0 re-mapping counts

| Category | Count | Meaning |
|---|---:|---|
| **RETIRED** | 183 | Feature or rule removed in 2.0.0 (preserved below for audit, not deleted) |
| **REVIEWED/CHANGED** | 262 | Active case updated to match 2.0.0 rules |
| **KEPT** | 30 | Active case still valid unchanged |
| **NEW (TC-519…TC-545)** | 27 | New cases added for 2.0.0 behaviour |
| **Total active (KEPT + CHANGED + NEW)** | **319** | Executable test cases for release 2.0.0 |
| Grand total (incl. RETIRED) | 502 | All test case IDs retained in this file |

## Conventions

| Term | Meaning |
|---|---|
| **Level** | `API` (Developer Vitest; QA re-runs P1 and the matrix) · `DB` (database-level Vitest) · `E2E` (QA Playwright) · `MAN` (manual: device, Excel 2016, host) · `PERF` |
| **Pri** | P1 release-blocking · P2 other Must · P3 Should/Could (`test-plan.md` §3) |
| **AC-UI** (rev D-075) | Run the screen in ENV-1 (AR 360), ENV-2 (AR 375), ENV-3 (AR 1366), ENV-4 (EN 1366), **each in the light and the dark theme** (US-052 AC15); pass RTL checklist RC-01…RC-13 (`test-plan.md` §11.3); one screenshot per view and theme `TC-NNN-<view>-<theme>.png` |
| **REFUSED(code, key)** | Response status = `code`; body `{code, message}` with the glossary text of `key` in the user's saved language; the affected table's row count unchanged; `asset_history` row count unchanged. In the UI the same `key` text is shown. |
| **FORBIDDEN** | REFUSED(403, `msg.forbidden`) |
| **Set location X** (rev D-079) | Location picker = a **fixed centre pin**: the pin never moves, the map is panned under it; a tap on the map recentres on the tapped point; "Use my location" (`use-my-location`, `picker-locate`, `map-locate`) recentres on the GPS position and shows the accuracy; the coordinates are shown under the map (`latitude`, `longitude`) and can be typed. Helper `set_location(page, lat, lng)` types the coordinates (exact) or, for pan and tap TCs, drives the map. Phone: picker opened by `set-on-map` or `preview`, closed by `use-this-location`; desktop: no separate picker. |
| **Points** | P, N-xx, B-xx, Al Khobar, Dhahran, Riyadh… as in `user-stories.md` Shared test data and `test-plan.md` §5 |
| **Seed state** | 3 seed categories (10 m each), users of `test-plan.md` §5.1, no assets, unless the TC says otherwise |
| **Hooks** | Selectors are the `data-test` names in each screen's note (`docs/02-product-design/screens/`). A name marked † is requested from the Designer in HO-019 and does not exist yet. |
| `GA-000010` | Unless stated: "Street light A", Street lights, Good condition, at P, 1 photo, created by `de1` |

Every **refused write** checks the database and history (rule 1 of the plan). Every TC saves evidence under `docs/05-testing/evidence/`.

---

## EP-01 · Authentication and users

### US-001 · Log in (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-001 | AC1 | data_entry | `de1` active, password `Field2026` | Log in as `de1` | Home screen; menu shows Assets, Map, Add asset, Import, Categories; does **not** show Dashboard, Users, Deleted assets (absent from the DOM, not greyed) | E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-002 | AC1 | viewer | `viewer1` | Log in as `viewer1` | Menu shows Assets and Map only | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-003 | AC1 | admin | `admin1` | Log in as `admin1` | Menu shows Assets, Map, Add asset, Import, Categories, Dashboard, Users, Deleted assets | E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-004 | AC2 | admin (formerly data_entry) | `de1` | Log in with `field2026` (wrong case) | Stays on login; `msg.login_failed`; no session cookie set; `POST /api/auth/login` not 2xx | E2E + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-005 | AC3 | — | No user `nobody` | Log in `nobody` / `Field2026` | Same message `msg.login_failed`, same status code and body as TC-004 (byte-compare the JSON) | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-006 | AC4 | admin (formerly data_entry) | `de1` deactivated (US-007) | Log in with correct `Field2026` | `msg.login_failed`; no `Set-Cookie` with a session; `GET /api/auth/me` → 401 | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-007 | AC5 | viewer | Logged out; `GA-000001` exists | Open `/assets/GA-000001`; log in as `viewer1` | Login screen shown first; after login lands on `GA-000001` details | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-008 | AC6 | admin (formerly data_entry) | Test config: absolute session 8 min (plan §6) | Log in; call `GET /api/assets` every 30 s scaled (every 30 min in production); call at 7 min 59 s and at 8 min 01 s after login | 7:59 → 200; 8:01 → 401 and the UI shows login | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-009 | AC6b | admin (formerly data_entry) | Test config: idle 6 min | Log in; stay idle 5 min 54 s → request; log in again; idle 6 min 06 s → request | First → 200; second → 401 | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-010 | AC6b | admin (formerly data_entry) | Test config: idle 6 min | Open Add asset, type name `عمود ١٢`, choose Street lights, set location P; stay idle past the timeout; tap Save; log in again | After re-login the Add asset form still holds the name, category and location; nothing was saved while logged out | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-011 | AC7 | — | Logged out | AC-UI for the login screen; switch language on it in each view | Checklist passes; switch changes `<html lang dir>` and every label; error message `msg.login_failed` translated | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-002 · Log out (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-012 | AC1 | viewer | `viewer1` logged in | Choose Log out | Login screen | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-013 | AC2 | viewer | After TC-012 | Press Back; open `/assets`; replay the old cookie on `GET /api/assets` | Login screen both times; API → 401 (session invalidated on the server, not only the cookie removed) | E2E + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-014 | AC3 | all | Each role logged in, ENV-1 | On every screen the role can open, find Log out | Reachable from every screen at 360 px (≤ 2 taps); AC-UI of the menu | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-003 · Permissions are enforced on the server (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-015 | AC1 | viewer | Valid asset payload (Street lights, P, 1 photo) | `viewer1` sends `POST /api/assets` | FORBIDDEN; asset count unchanged; no history | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-016 | AC2 | admin (formerly data_entry) | `GA-000001` exists | `de1` sends `DELETE /api/assets/{id of GA-000001}` | FORBIDDEN; `GA-000001` still in `GET /api/assets`; `deleted_at` null | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-017 | AC3 | data_entry, viewer | — | `de1` and `viewer1` each call `GET /api/users`, `GET /api/dashboard`, `GET /api/assets/{id}/history`, `GET /api/assets/deleted` | All 8 calls → 403 | API | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-018 | AC4 | viewer | `viewer1` logged in | Type the URLs of Add asset, Edit asset (`GA-000001`), Categories, Import, Users, Dashboard, History (`GA-000001`), Deleted assets | Each shows the no-permission page (`msg.forbidden`), no form, no data; no write API call is made (network log) | E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-019 | AC4 | data_entry | `de1` logged in | Type the URLs of Users, Dashboard, History (`GA-000001`), Deleted assets | Each shows the no-permission page, no data | E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-020 | AC5 | logged out | No cookie | Call every `/api/*` route of `architecture.md` §6 except `POST /api/auth/login` (list in TC-367…TC-402) | Every call → 401 | API [ARCH] | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-021 | AC6 | viewer | `viewer1` on list, details, map | Inspect menu and every screen | No Add, Edit, Delete, Import, Categories, Users, Dashboard, History or Deleted assets button or menu item in the DOM (hidden, not disabled) | E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-022 | AC7 | admin (formerly data_entry) | `de1` logged in in browser A | `admin1` changes `de1` to Viewer; `de1` (same session) sends `POST /api/assets` | 403; nothing saved | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-023 | AC8 | viewer | `viewer1` language English, then Arabic | `viewer1` sends `POST /api/assets` under each saved language | 403 message in English, then in Arabic (`msg.forbidden` text) | API | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-024 | AC9 | viewer | — | AC-UI for the no-permission page | Checklist passes; a way back to Assets is offered | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-004 · Create a user account (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-025 | AC1 | admin | `admin1` on Users | Create `sara.k`, `Sara K`, Data Entry user, `Start2026`; log out; log in as `sara.k` / `Start2026` | Listed: role Data Entry user, Active, geofencing Off; login succeeds | E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-026 | AC2 | admin | `sara.k` exists | Create `SARA.K` | REFUSED(422 [ARCH], `msg.username_taken`); user count unchanged | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-027 | AC3 | admin | — | Create usernames `ab`, `sara k`, `abc`, a 30-char name (`a` × 30), a 31-char name | `ab`, `sara k`, 31 chars → `msg.username_rule`, not created; `abc` and 30 chars → created | API + E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-028 | AC4 | admin | — | Passwords `abcdefg`, `abcdefgh`, `abcdefg1` | First two → `msg.password_rule`, not created; `abcdefg1` → created | API + E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-029 | AC5 | admin | — | Submit with Role empty | `msg.required` on Role; not created | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-030 | AC6 | admin | Create form | Select System Administrator, then Viewer, then Data Entry user | No geofencing option for admin and Viewer; option appears for Data Entry user | E2E | P2 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-031 | AC7 | admin | — | Create user with full name `<b>Sara</b>` | Users list shows the literal text `<b>Sara</b>`; no bold element in the DOM | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-032 | AC8 | admin (formerly data_entry), viewer | — | Check menu as `de1`, `viewer1`; send `POST /api/users` as each and logged out | No Users item; FORBIDDEN for both; logged out 401; user count unchanged | E2E + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-033 | AC9 | admin | — | AC-UI for Users list and Create user form (incl. validation messages) | Checklist passes; usernames LTR-isolated in Arabic | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-005 · Change a user's role (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-034 | AC1 | admin | `de1` Data Entry, logged in elsewhere | `admin1` sets `de1` to Viewer; `de1` sends `PUT /api/assets/{id}` | List shows Viewer; `de1`'s write → 403 | E2E + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-035 | AC2 | admin | `de2` geofencing On, Al Olaya | Change `de2` to System Administrator; check account; change back to Data Entry | After first change: geofencing Off, no districts (`user_district` rows for `de2` = 0); after change back: Off, no districts | API + E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-036 | AC3 | admin | Only `admin1` active admin; then `admin2` active | Try to change `admin1` to Data Entry (as `admin1`); create/activate `admin2`; retry | First: REFUSED(422 [ARCH], `msg.last_admin`), role unchanged; second: role changed | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-037 | AC4 | admin (formerly data_entry), viewer | — | `de1`, `viewer1` send `PUT /api/users/{id of de2}` with `role=admin`; logged out | FORBIDDEN ×2; 401; `de2` role unchanged | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-038 | AC5 | admin | — | AC-UI for the edit-user form | Checklist passes | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-006 · Reset a user's password (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-039 | AC1 | admin | `viewer1` password `View2026` | Reset to `NewPass99`; log in `viewer1` with `View2026`, then `NewPass99` | Old → `msg.login_failed`; new → success | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-040 | AC2 | admin | — | Reset to `short1` | `msg.password_rule`; old password still works | API + E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-041 | AC3 | admin | `viewer1` logged in on ENV-2 (phone emulation) | Reset `viewer1`'s password; `viewer1` makes the next request on the phone context | 401; UI shows login | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-042 | AC4 | admin (formerly data_entry), viewer | — | `de1`, `viewer1` send `POST /api/users/{id of viewer1}/password`; logged out | FORBIDDEN ×2; 401; password unchanged (old one still logs in) | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-043 | AC5 | admin | — | AC-UI for the reset dialog | Checklist passes | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-007 · Deactivate and reactivate a user (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-044 | AC1 | admin | `de1` Active | Deactivate `de1`; `de1` logs in | List shows Deactivated; login → `msg.login_failed` | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-045 | AC2 | admin | `de1` logged in | Deactivate `de1`; `de1` sends next request | 401 | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-046 | AC3 | admin | `de1` Deactivated | Reactivate; `de1` logs in with `Field2026` | Success | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-047 | AC4 | admin | Only `admin1` active admin | Look for Deactivate on `admin1`; send `PUT /api/users/{admin1}` with `active=false` | No Deactivate action shown; API REFUSED(422 [ARCH], `msg.last_admin`); `admin1` still active | E2E + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-048 | AC5 | admin | `de1` edited `GA-000001`, then deactivated | Open `GA-000001` details and history as `admin1` | Last edited by and the history entry show `de1`'s full name | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-049 | AC6 | admin (formerly data_entry), viewer | — | `de1` and `viewer1` send `PUT /api/users/{id}` with `active=false` and `active=true`; logged out | FORBIDDEN for every call; 401 logged out; `active` unchanged | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-050 | AC7 | admin | — | AC-UI for deactivate and reactivate confirmations | Checklist passes | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-008 · Lock a username after repeated failed logins (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-051 | AC1 | admin (formerly data_entry) | `de1`, counter 0 | 4 wrong passwords, then the correct one; then 4 wrong + 1 correct again | Login succeeds both times (counter reset after success) | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-052 | AC2 | admin (formerly data_entry) | `de1`, counter 0 | 5 wrong passwords, then the correct one (in Arabic and in English UI) | Correct login refused `msg.account_locked` in the UI language | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-053 | AC3 | admin (formerly data_entry) | Test config: lock 90 s | Lock `de1`; correct login at 84 s and at 91 s | 84 s → `msg.account_locked`; 91 s → success | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-054 | AC4 | admin | `de1` locked | `admin1` resets `de1`'s password; `de1` logs in with the new password | Success (lock cleared) | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-055 | AC5 | — | `nobody` doesn't exist | 5 wrong attempts for `nobody`, then a 6th; compare with a locked `de1` | Same status and same body (`msg.account_locked`) as the locked real user | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

---

## EP-02 · Asset registration and editing

### US-009 · Add an asset (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-056 | AC1 | data_entry | Seed state; no Street lights within 10 m of P | `de1` adds name `عمود ١٢ - شارع العليا`, Street lights, Good condition, set location P, 1 photo, empty notes; Save | Details: asset number matches `^GA-\d{6,}$` (Arabic shows `GA-` + Arabic-Indic digits); registration date = today in Riyadh, Hijri and Gregorian; Created by = `de1`'s full name; Last edited by/on empty; one "Created" history entry | E2E + API | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-057 | AC2 | admin (formerly data_entry), admin | — | `de1` and `admin1` send `POST /api/assets` in parallel (10 pairs, same second) | 20 distinct asset numbers; no error | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-058 | AC3 | admin (formerly data_entry) | — | `POST /api/assets` with `asset_no=GA-999999`, `registered_at=2020-01-01`, `created_by={admin1 id}`, `last_edited_by={admin1 id}`, `deleted_at=2026-01-01` | 201; server-generated number; `registered_at` = now; Created by = `de1`; Last edited empty; asset listed (not deleted) | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-059 (rev D-081) | AC4 | data_entry | — | Save with name empty; `"   "`; 150 chars; 151 chars | Empty and spaces → REFUSED(422 [ARCH], `msg.required`); 150 → saved; 151 → `msg.max_length` (150); in the form there is no hard `maxlength`: a live counter shows near the limit, the message appears inline at 151 and Save is blocked until fixed (Q-068) | API + E2E | P2 |
| TC-060 | AC5 | admin (formerly data_entry) | — | Open the form; save without category; save without status | Status list has exactly Good condition, Needs maintenance, Out of service, none preselected; each missing field → `msg.required`, nothing saved | E2E + API | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-061 (rev D-081) | AC6 | data_entry | — | Notes of 1,000 and 1,001 chars | 1,000 → saved; 1,001 → `msg.max_length` (1,000); counter and Save block as in TC-059 | API + E2E | P2 |
| TC-062 | AC7 | admin (formerly data_entry) | Arabic UI | Save name `Light Pole 12`; open Arabic details | Stored exactly `Light Pole 12`; displayed LTR inside `<bdi>` or `dir="auto"` | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-063 | AC8 | admin (formerly data_entry) | — | Save name `<img src=x onerror=alert(1)>`; open list, details, map popup, trigger the nearby dialog with a second asset, open history as admin | Literal text in all 5 places; no `img` element created; no dialog/alert fired (Playwright `page.on("dialog")` never called) | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-064 | AC9 | admin (formerly data_entry) | All 3 categories deleted (DB) | Open Add asset | `msg.no_categories` instead of the category list; Save not available | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-065 | AC10 | viewer | — | `viewer1` looks for Add asset; sends `POST /api/assets`; logged out | No Add action; FORBIDDEN; 401 | E2E + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-066 | AC11 | admin (formerly data_entry) | — | AC-UI for the Add asset form, incl. every validation message | Checklist passes | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-010 · Set the asset location on the map or by coordinates (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-067 (rev D-079) | AC1 | data_entry | Add asset form: phone picker (ENV-2) and the desktop map column (ENV-4) | Set location P with `set_location`: phone, open the picker (`set-on-map` or `preview`), pan the map until the fixed centre pin is on P, tap `use-this-location`; desktop, pan the map under the pin | `latitude` / `longitude` show `26.420700` / `50.088800`; in Arabic `٢٦٫٤٢٠٧٠٠` / `٥٠٫٠٨٨٨٠٠`; on the phone the form's location card shows the preview and the same values | E2E | P1 |
| TC-068 (rev D-079) | AC2 | data_entry | Location P set | Tap the map at Al Khobar (a tap recentres on the tapped point), then pan the map 200 px | After the tap the fields show `26.279400` / `50.198000` (± the map's pick precision, recorded); after the pan they show the new centre and the pin has not moved | E2E | P2 |
| TC-069 (rev D-079) | AC3 | data_entry | — | Type latitude `٢٦٫٤٢٠٧` and longitude `٥٠٫٠٨٨٨` in `latitude` / `longitude` (picker and desktop); save | The map pans so the pin is on P (centre within 1 m of P); stored `26.420700`, `50.088800` (API `GET`) | E2E + API | P1 |
| TC-070 | AC4 | admin (formerly data_entry) | — | Save with latitude `26.42070049`; second asset with `26.4207005` | Stored `26.420700` and `26.420701` | API | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-071 | AC5 | admin (formerly data_entry) | — | Latitude `abc`, `95`; longitude `abc`, `181` | `msg.latitude_invalid` ×2; `msg.longitude_invalid` ×2; nothing saved | API + E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-072 | AC6 | admin (formerly data_entry) | — | Save with no location; with latitude only | `msg.location_required`; nothing saved | API + E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-073 (rev D-079) | AC7 | data_entry | — | Inspect `latitude` and `longitude` in the form, the picker and the desktop map column | `inputmode="decimal"` on both; displayed LTR; height ≥ 44 px | E2E | P2 |
| TC-074 (rev D-079) | AC8 | data_entry | Arabic UI | AC-UI for the location card, the phone picker and the desktop map column | Map not mirrored (north up, east right, labels readable); the pin is never mirrored and sits at the centre of the visible map (x ± 1 px; y at the middle between the picker header and the bottom bar ± 2 px); zoom / `picker-locate` controls on the start side (right in Arabic, left in English); coordinates LTR; both themes | E2E | P2 |

### US-011 · Reject a location outside Saudi Arabia (Must) — updated for 2.0.0

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-075 | AC1 | admin (formerly data_entry) | Province polygon (fixture or loaded) | Save one asset each at P, Al Khobar, Dhahran, CO-DMM, CO-KHB, TAR (different categories or ≥ 100 m apart to avoid nearby) | All 6 saved | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-076 | AC2 | admin (formerly data_entry) | — | Save at Riyadh, Jeddah, Manama, Doha, Kuwait City, Gulf water | Each REFUSED(422 [ARCH], `msg.outside_saudi`) | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-077 | AC3 | admin (formerly data_entry) | — | Save at swapped P (lat 50.088800, lng 26.420700) | REFUSED(422, `msg.outside_saudi`) | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-078 | AC4 | admin (formerly data_entry) | Fixture province polygon | Save at B-PRv; at the point 100 m outside it | B-PRv saved; outside → `msg.outside_saudi` | DB + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-079 | AC5 | admin | — | `admin1` `POST /api/assets` at Riyadh directly | REFUSED(422, `msg.outside_saudi`) | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-080 | AC6 | admin | — | `admin1` `POST /api/assets` at Manama with `confirmNearby=true` | REFUSED(422, `msg.outside_saudi`) | API [ARCH] | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-081 | AC7 | admin (formerly data_entry) | Asset at P | `de1` edits it to Manama (UI and `PUT`) | REFUSED(422, `msg.outside_saudi`); stored location still P; no history entry | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-012 · Attach one photo up to 5 MB (Must) — updated for 2.0.0

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-082 | AC1 | admin (formerly data_entry) | Valid asset, 0 photos | Save | REFUSED(422 [ARCH], `msg.photo_required`) | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-083 | AC2 | data_entry | — | Save with 1 photo; another with 3 photos | Both saved; details show 1 and 3 photos | E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-084 (rev D-070) | AC3 | data_entry | 3 photos attached in the form | Look for Add photo; send `POST /api/assets` and `PUT /api/assets/{id}` multipart with 4 images (photos travel inside the request, D-070) | Add photo hidden; API REFUSED(422, `msg.photo_max`), nothing created or changed, no photo file left on disk | E2E + API [ARCH] | P1 |
| TC-085 (rev D-070) | AC4 | data_entry | `photo-10485760.jpg`, `photo-10485761.jpg` | Attach each and save | 10,485,760 bytes → accepted; 10,485,761 → REFUSED(413, `msg.photo_size`) (architecture §6: 413 file too large) | API + E2E | P1 |
| TC-086 | AC5 | admin (formerly data_entry) | `photo.gif`, `photo.heic`, `not-image.jpg`, `photo-ok.png` | Attach each and save | gif, heic, fake jpg → `msg.photo_type`; png accepted | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-087 | AC6 | data_entry | A 10 MB JPG | Save; download the stored photo | Stored file smaller than the original; opens in Chrome, Edge (ENV-5) and Safari (ENV-6) | API + MAN | P2 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-088 | AC7 | admin (formerly data_entry) | 2 photos attached | Remove one before saving; save | 1 thumbnail remains; asset has 1 photo | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-089 | AC8 | admin (formerly data_entry) | ENV-6 iPhone and Android | Tap Add photo | Choice to take a photo with the camera or pick from the gallery, on both phones | MAN | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-090 (rev D-070) | AC9 | viewer | Asset with 1 photo | `viewer1` sends `POST /api/assets` (multipart with 1 image) and `PUT /api/assets/{id}` (multipart changing the photos); logged out `GET /api/photos/{file}`; any role `POST /api/assets/{id}/photos` | Both writes FORBIDDEN, asset and photo counts unchanged; logged-out GET → 401; the separate photo route does not exist (404 or 405, D-070) | API [ARCH] | P1 |
| TC-091 | AC10 | admin (formerly data_entry) | — | AC-UI for the photo area (thumbnails, Remove, every photo message) | Checklist passes | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-013 · Warn about a nearby asset of the same category (Must)

Setup for all: `GA-000010` "Street light A", Street lights at P; Street lights distance 10 m. Distances in `test-plan.md` §5.3.

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-092 | AC1 | admin (formerly data_entry) | — | Add Street lights at N-09 (9.861 m), save | Nothing saved yet (asset count unchanged; API 409 [ARCH] with the list); dialog `msg.nearby_warning` lists `GA-000010`, "Street light A", "10 m"; buttons Save anyway and Cancel | E2E + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-093 | AC2 | admin (formerly data_entry) | — | Add Street lights at N-10 (9.972 m) | Warning shown (inside, last stored point ≤ 10 m) | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-094 | AC2 | admin (formerly data_entry) | — | Add Street lights at N-10x (10.082 m) | Saved, no warning | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-095 | AC3 | admin (formerly data_entry) | — | Add Street lights at N-12 | Saved, no warning | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-096 | AC4 | admin (formerly data_entry) | — | Add Trees at N-01 (0.886 m) | Saved, no warning (different category) | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-097 | AC5 | admin, admin (formerly data_entry) | `GA-000010` soft-deleted | `de1` adds Street lights at N-01 | Saved, no warning | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-098 | AC6 | admin (formerly data_entry) | Warning shown (TC-092 state) with 2 photos, notes | Choose Cancel | Nothing saved; form keeps name, category, status, location, notes and both photos | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-099 | AC7 | admin (formerly data_entry) | Warning shown | Choose Save anyway | Asset saved; its history shows "Nearby warning confirmed: GA-000010" | E2E + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-100 | AC8 | admin (formerly data_entry) | `GA-000010` at P + 6 more Street lights at N-01, N-03, N-04, N-05, N-09, N-10 | Add Street lights at P | Dialog lists exactly 5: `GA-000010` (0 m), N-01, N-03, N-04, N-05 assets in that order | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-101 | AC9 | data_entry | Street lights distance set to 25 m (US-030) | Add at N-20; at N-25; at N-25x | N-20 and N-25 warn; N-25x saves with no warning | API | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-102 | AC10 | admin (formerly data_entry) | Category "Test 1 m" (distance 1) with an asset at P | Add at N-01; at N-01x | N-01 warns; N-01x saved, no warning | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-103 | AC10 | admin (formerly data_entry) | Category "Test 100 m" (distance 100) with an asset at P | Add at N-100; at N-100x | N-100 warns; N-100x saved, no warning | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-104 | AC11 | admin (formerly data_entry) | — | `POST /api/assets` at N-09 without `confirmNearby` | 409 [ARCH] with body listing `GA-000010`, name, distance; asset count unchanged; no history | API [ARCH] | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-105 | AC12 | data_entry, de2 | Three nearby situations: (a) a Street lights asset inserted directly in the DB at Manama, new Street lights ≈ 5 m from it; (b) `de2` geofenced to Al Malaz only, new Street lights at N-09 (P is in Al Olaya); (c) `de1`, new Street lights at N-09 with 0 photos | Save each (UI), and send each via API without and with `confirmNearby=true` | (a) `msg.outside_province`; (b) `msg.geofence_blocked`; (c) `msg.photo_required`; in no case is the nearby dialog shown or a 409 returned | API + E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-106 | AC13 | admin (formerly data_entry) | Warning with a name `<b>x</b>` | AC-UI for the warning dialog | Distances in Arabic-Indic digits in Arabic (`١٠ م`); names literal text; Save anyway and Cancel visible at 360 px | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-107 | AC2 (D-053) | — | DB test: stored asset at N-10, radius = its computed `ST_Distance` from P | Run the nearby query with `:radius_m` = that value exactly | The asset is returned (inclusive) | DB | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-014 · Edit an asset (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-108 | AC1 | admin (formerly data_entry) | `GA-000010` Good condition | `de1` changes status to Needs maintenance | Details and list show Needs maintenance; Last edited by `de1`, Last edited on = now (Riyadh); history "Status: Good condition → Needs maintenance" by `de1` | E2E + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-109 (rev D-070) | AC2 | data_entry | `GA-000010` | Check edit form; send `PUT` with `asset_no`, `registered_at`, `created_by`, `deleted_at`, `deleted=true` (and `PATCH`, which returns 405) | Asset number, registration date and Created by read-only; sent values ignored; asset still listed, `deleted_at` null | API + E2E | P1 |
| TC-110 | AC3 | admin (formerly data_entry) | `GA-000010` only Street lights near P | Edit notes only, save | Saved, no nearby warning | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-111 | AC4 | admin (formerly data_entry) | `GA-000011` Street lights at N-30 | Move it to N-03 | Warning lists `GA-000010` | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-112 | AC5 | admin (formerly data_entry) | `GA-000012` Trees at N-03 | Change category to Street lights (no move); separately change only status | Category change → warning lists `GA-000010`; status-only change → saved, no nearby check (no 409) | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-113 | AC6 | admin (formerly data_entry) | Asset with 1 photo | Remove it, add none, save | `msg.photo_required`; photo still attached | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-114 | AC7 | admin (formerly data_entry) | Imported asset with "No photo" | Change status only and save; then add 1 photo and save | First → `msg.photo_required`; second → saved | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-115 | AC8 | admin (formerly data_entry), admin | Both open `GA-000010` (same `version`) | `admin1` saves a notes change; then `de1` saves a status change | `de1` REFUSED(409 [ARCH], `msg.edit_conflict`); `admin1`'s change stays; no history entry for `de1` | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-116 | AC9 | admin (formerly data_entry), admin | `GA-000099` soft-deleted | `de1` and `admin1` send `PUT` | 404 for both; unchanged | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-117 | AC10 | admin (formerly data_entry) | — | Repeat the validation inputs of TC-059…TC-061, TC-071, TC-072, TC-076, TC-085, TC-086 on the edit form | Same messages as on add | API + E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-118 (rev D-070) | AC11 | viewer | `GA-000010` | `viewer1` opens details; sends `PUT` and `PATCH /api/assets/{id}`; logged out | No Edit action; FORBIDDEN for `PUT`; `PATCH` → 405 (D-070), unchanged; logged out 401 | E2E + API [ARCH] | P1 |
| TC-119 | AC12 | admin (formerly data_entry) | — | AC-UI for Edit asset form and the conflict message | Checklist passes | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-015 · Delete an asset (soft delete) (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-120 | AC1 | admin | `GA-000010` | `admin1` chooses Delete on details | Dialog shows `GA-000010` and "Street light A", Delete and Cancel | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-121 | AC2 | admin | Dialog open | Cancel | Nothing changes (`deleted_at` null) | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-122 | AC3 | admin | Dialog open | Delete | `GA-000010` gone from list, search, map, dashboard counts, category count; present in Deleted assets | E2E + API | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-123 | AC4 | admin | After TC-122 | Check DB and history | Row and photo files still stored; history "Deleted" by `admin1` with time; Last edited by/on unchanged | API + DB | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-124 | AC5 | all | After TC-122 | `viewer1`, `de1`, `admin1` request the photo URLs | `viewer1`, `de1` → 404; `admin1` → 200 | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-125 | AC6 | admin (formerly data_entry), viewer | — | Check details as `de1`, `viewer1`; `DELETE /api/assets/{id}` as each; logged out | No Delete action; FORBIDDEN ×2; 401 | E2E + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-126 | AC7 | admin | — | AC-UI for the delete dialog | Checklist passes; asset number LTR-isolated | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-016 · Use my current location (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-127 (rev D-079) | AC1 | data_entry | Playwright `geolocation` = P, accuracy 8 m, permission granted; ENV-2 and ENV-4 | Tap "Use my current location" (`use-my-location`, then `picker-locate` in the picker and `map-locate` on desktop) | The map recentres on P, the pin is on P, `latitude` / `longitude` show `26.420700` / `50.088800`; `accuracy` shows ±8 m (Arabic `الدقة ±٨ م`) and a translucent accuracy circle is drawn; with accuracy 120 m the circle and the line show 120 m | E2E | P1 |
| TC-128 (rev D-079) | AC2 | data_entry | Permission denied | Tap the button | `msg.location_denied`; the pin and the previous location are unchanged; the map can still be panned or tapped, the location set that way, and the asset saved | E2E | P2 |
| TC-129 (rev D-079) | AC3 | data_entry | Geolocation never answers (stubbed `getCurrentPosition` with no callback) | Tap; wait 16 s | `loc.finding` is shown while waiting, then `msg.location_timeout` at 15 s (± 1 s); the pin and previous location unchanged | E2E | P2 |
| TC-130 (rev D-079) | AC4 | data_entry | Geolocation = Riyadh | Tap (the map recentres on Riyadh and "Use this location" is accepted); fill the rest; save | `msg.outside_province`; nothing saved | E2E | P1 |
| TC-131 (rev D-079) | AC5 | data_entry | — | AC-UI for the button, the accuracy line and the 3 messages (`loc.finding`, `msg.location_denied`, `msg.location_timeout`) | Checklist passes | E2E | P2 |

### US-017 · Register an asset in the field on a phone (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-132 (rev D-079) | AC1 | data_entry | ENV-1 and ENV-2, emulated geolocation P | Add asset: name, category, status, current location (or the picker), 3 photos (file chooser), notes; Save | Every field, the map and Save reachable; `document.documentElement.scrollWidth` ≤ viewport width at every step; asset saved | E2E | P1 |
| TC-133 | AC1 | admin (formerly data_entry) | ENV-6 iPhone and Android over HTTPS | Same flow with 3 **camera** photos and real GPS standing in the office | Saved on both phones; no horizontal page scroll | MAN | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-134 (rev D-079) | AC2 | data_entry | ENV-1, ENV-2; nearby situation (N-09) | Save | `save-anyway` (first on the start side, right in Arabic) and `cancel-nearby` (focused) both inside the viewport without scrolling | E2E | P1 |
| TC-135 | AC3 | data_entry | ENV-2; 3 photos attached | Set the context offline (`context.set_offline(True)`), tap Save; go online; tap Save | `msg.save_failed`; every field and photo kept; second Save → saved once | E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-136 | AC4 | admin (formerly data_entry) | ENV-6 phones at the HTTPS address | Tap Add photo; tap Use my current location | Camera opens; browser asks for location permission | MAN | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-137 | AC5 | admin (formerly data_entry) | ENV-2 | Tap Save twice within 1 s (also: two identical `POST` in parallel without the UI) | Exactly one asset created | E2E + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-138 | AC6 | admin (formerly data_entry) | ENV-1 | AC-UI for the whole add flow in Arabic at 360 px | Checklist passes on every step and dialog | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

---

## EP-03 · Asset list, search, filter and details

### US-018 · Browse the asset list (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-139 | AC1 | viewer | 10,000-asset seed (plan §5.6), ENV-8 | `viewer1` opens the list; time from navigation start to first table row rendered with the total visible (5 runs) | Columns asset number, name, category, status, registration date; total 10,000 (Arabic `١٠٬٠٠٠`); paging per Phase 02 design; median ≤ 2 s | PERF + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-140 | AC2 | viewer | 10,001 assets, 1 soft-deleted | Open list; search the deleted asset's number | Total 10,000; deleted asset not listed | API + E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-141 | AC3 | viewer | No match (e.g. empty DB, or filter with no result) | Open list | `msg.no_assets` empty state | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-142 | AC4 | viewer | Assets of each category and status | View list in Arabic, then English | Category and status labels in the UI language | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-143 | AC5 | viewer | Imported asset without photo | View list | `import.no_photo` shown for that row | E2E | P2 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-144 | AC6 | viewer | — | Inspect list columns | No Created by or Last edited column | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-145 | AC7 | viewer | — | AC-UI for the list at 360 px per the approved Phase 02 layout | Checklist passes; no page-level horizontal scroll | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-019 · Search by asset number or name (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-146 | AC1 | viewer | `GA-000123` exists | Search `GA-000123`, `000123`, `٠٠٠١٢٣`, `GA-٠٠٠١٢٣` | `GA-000123` in results each time | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-147 | AC2 | viewer | Names `أشجار الحديقة`, `إنارة الشارع`, `آبار المياه`, `مدرسة`, `مستشفى`, `اشجار السوق` | Search `اشجار`, `انارة`, `ابار`, `مدرسه`, `مستشفي`, `أشجار` | Each finds its asset; `أشجار` finds `اشجار السوق` | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-148 | AC3 | viewer | `Light Pole 12` | Search `light pole` | Found | API | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-149 | AC4 | viewer | `شَجَرَة` | Search `شجره` | Found | API | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-150 | AC5 | viewer | — | Search `zzz` | `msg.no_assets` | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-151 | AC6 | viewer | `Tree X` soft-deleted | Search `Tree X` | Not found | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-152 | AC7 | viewer | Asset with notes `Olaya`, name without it | Search `Olaya` | Not found | API | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-153 | AC8 | viewer | — | Search `' OR 1=1--` (UI and `GET /api/assets?q=`) | `msg.no_assets`; 200 with 0 results; no 500 | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-154 | AC9 | viewer | ENV-2 | AC-UI for the search box; type `٠٠٠١٢٣` | Checklist passes; accepted | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-020 · Filter by category and status (Must)

Data: only 6 Street lights (4 Good condition, 2 Needs maintenance) and 4 Trees (Good condition).

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-155 | AC1 | viewer | Data above | Filter Street lights + Needs maintenance | Exactly 2 | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-156 | AC2 | viewer | — | Filter categories Street lights and Trees | 10 | API | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-157 | AC3 | viewer | Two Street lights named `Pole 1`, `Pole 2` | Street lights + search `Pole` | Only those 2 | API | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-158 | AC4 | viewer | Filters set on the list | Switch to map and back | Same filters still applied; same counts | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-159 | AC5 | viewer | Filters set | Clear filters | 10 | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-160 | AC6 | viewer | ENV-1 | AC-UI for the filter panel; set 2 filters | Checklist passes; phone shows the active-filter count `٢` / `2` | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-021 · Filter by district or municipality (Must) — **RETIRED in 2.0.0**

Boundary fixture loaded (plan §5.4).

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-161 | AC1 | viewer | 3 assets in Al Olaya (B-OL, P, 1 more), 2 in Al Malaz | Filter Al Olaya on list and map | Exactly 3 on both | API + E2E | P1 | RETIRED — US-021 removed in 2.0.0 (D-103 / TASK-034) |
| TC-162 | AC2 | viewer | Asset at B-OLv | Filter Al Olaya | Included | DB + API | P1 | RETIRED — US-021 removed in 2.0.0 (D-103 / TASK-034) |
| TC-163 | AC3 | viewer | Asset at B-SH | Filter Al Olaya; filter Al Malaz | Included in both | DB + API | P1 | RETIRED — US-021 removed in 2.0.0 (D-103 / TASK-034) |
| TC-164 | AC4 | viewer | Trees and Street lights in Al Olaya | Al Olaya + Trees | Only Trees inside Al Olaya | API | P2 | RETIRED — US-021 removed in 2.0.0 (D-103 / TASK-034) |
| TC-165 | AC5 | viewer | — | Open the picker in Arabic and English | Names in UI language, sorted alphabetically (Arabic collation in Arabic) | E2E | P2 | RETIRED — US-021 removed in 2.0.0 (D-103 / TASK-034) |
| TC-166 | AC5b | viewer | B-NE has empty English name, Arabic `حي الاختبار` | English UI: open picker; filter B-NE | Listed as `حي الاختبار`; filter returns assets inside B-NE | E2E + API | P2 | RETIRED — US-021 removed in 2.0.0 (D-103 / TASK-034) |
| TC-167 | AC6 | viewer | Assets in two fixture municipalities | Choose one municipality | Only assets inside it | API | P2 | RETIRED — US-021 removed in 2.0.0 (D-103 / TASK-034) |
| TC-168 | AC7 | viewer | `boundary` table empty | Open filters | Picker disabled with `msg.boundaries_unavailable`; category/status/search still work | E2E | P2 | RETIRED — US-021 removed in 2.0.0 (D-103 / TASK-034) |
| TC-169 | AC8 | viewer | — | AC-UI for the picker | Checklist passes | E2E | P2 | RETIRED — US-021 removed in 2.0.0 (D-103 / TASK-034) |

### US-022 · Filter by registration date (Should)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-170 | AC1 | viewer | Assets with `registered_at` 2026-12-01, 2026-12-05, 2026-12-10 (Riyadh noon), set in DB | Filter 2026-12-05 → 2026-12-10 | The last two | API + E2E | P3 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-171 | AC2 | viewer | Asset at 2026-12-09T21:30Z; browser in `UTC` and in `America/New_York`; server TZ `UTC` | Filter 2026-12-10 → 2026-12-10; view the date | Shown as 10 December 2026; included in both browser time zones | API + E2E | P3 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-172 | AC3 | viewer | — | Open the date picker; choose 2026-12-10 | Gregorian picker; shows "10 December 2026 — 1 Rajab 1448 AH" next to the value | E2E | P3 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-173 | AC4 | viewer | — | From 2026-12-10, To 2026-12-05 | `msg.date_range_invalid`; filter not applied (counts unchanged) | E2E | P3 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-174 | AC5 | viewer | — | AC-UI for the date filter | Checklist passes | E2E | P3 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-023 · View an asset's details (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-175 | AC1 | viewer | `GA-000010` created by `de1`, last edited by `admin1`, 2 photos, notes | `viewer1` opens details | Asset number, name, category, status (text + icon), coordinates, small map, both photos, notes, registration date (Hijri + Gregorian), Created by `de1` full name, Last edited by `admin1` full name, Last edited on (date + time) | E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-176 | AC2 | viewer | — | Tap a thumbnail; close | Full-size photo opens and closes | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-177 | AC3 | all | — | Open details as `viewer1`, `de1`, `admin1` | `viewer1`: no Edit/Delete/History; `de1`: Edit only; `admin1`: Edit, Delete, History | E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-178 | AC4 | viewer, admin (formerly data_entry) | `GA-000099` soft-deleted | `viewer1`, `de1` open `/assets/GA-000099`; `GET /api/assets/{id}` | `msg.not_found` page; API 404 | E2E + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-179 (rev D-080) | AC4 | admin | `GA-000099` soft-deleted | `admin1` opens `/assets/GA-000099` | Details with "Deleted" label, `restore` visible, no `edit` and no `delete` (A-02); `restore` opens `restore-dialog` with Cancel focused (same dialog as screen 11, TC-458); `de1` and `viewer1` get `not-found` | E2E | P2 |
| TC-180 | AC5 | viewer | — | AC-UI for details and not-found page | Checklist passes; asset number and coordinates LTR-isolated; Arabic-Indic digits in Arabic | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

---

## EP-04 · Interactive map

### US-024 · See all assets on the map by status (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-181 | AC1 | viewer | 10,000-asset seed, ENV-8, desktop | `viewer1` opens the map; time from navigation to the cluster layer drawn (layer view `updating=false`) (5 runs) | Esri hybrid base map (imagery + labels); sum of cluster counts = 10,000; median ≤ 3 s | PERF + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-182 | AC2 | viewer | — | Zoom in to street level over a cluster | Clusters split into single markers | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-183 (rev D-077) | AC3 | viewer | One asset per status | View markers on the map; open the legend with its small button (the `legend` area); in Arabic and English | 3 different colours **and** 3 different filled shapes; the legend card lists the 3 statuses (shape + label) in the UI language, with the marker and cluster explanations; the layers panel does not contain the legend | E2E | P1 |
| TC-184 | AC4 | viewer | 1 soft-deleted asset | Map data `GET /api/assets/map`; view map | Deleted asset absent | API + E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-185 | AC5 | viewer | Boundary layers off (the map-service host is checked in TC-198, TC-407) | HAR capture while panning, zooming, opening a popup, filtering | External hosts only Esri (basemap/SDK services) and none other; **with all four switches off, no request to the BO map service** (rev D-088: the layers are created on the first switch-on); after one switch is turned on, the BO host is requested; no request URL or body contains an asset number, name or coordinates of an asset; `Referer` = app origin only | E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-186 (rev D-077) | AC6 | viewer | — | AC-UI for the map screen (both themes) | Map not mirrored; the tool stack (zoom in, zoom out, my location, layers) on the start side; the legend button and card translated and not overlapping the stack, chips or sheet at 360 px; filter chips show names only | E2E | P2 |

### US-025 · See an asset's data by selecting it on the map (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-187 | AC1 | viewer | `GA-000010` with photo | Select its marker | Popup: `GA-000010`, "Street light A", Street lights, Good condition, first photo thumbnail | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-188 | AC2 | viewer | Popup open | "View details" | `GA-000010` details | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-189 | AC3 | viewer | Imported asset with no photo | Select marker | Popup shows `import.no_photo` | E2E | P2 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-190 | AC4 | viewer | Asset named `<img src=x onerror=alert(1)>` | Select marker | Literal text; no `img` element; no dialog fired | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-191 | AC5 | viewer | ENV-1 | AC-UI for the popup | Popup fully inside 360 px | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-026 · Search and filter on the map (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-192 | AC1 | viewer | 50 assets, 12 Out of service | Filter Out of service on the map | Clusters/markers total 12; result count 12 | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-193 | AC2 | viewer | — | Search `GA-000010` on the map | Only that asset; map centred on it (centre within 50 m of P) | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-194 | AC3 | viewer | After TC-192 | Switch to list | Same 12 assets | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-195 | AC4 | viewer | — | Search `zzz` | No markers; `msg.no_assets` | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-196 | AC5 | viewer | — | AC-UI for map search and no-results state | Checklist passes | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-027 · Show boundary layers on the map (Must) — **RETIRED in 2.0.0**

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-197 (rev D-081) | AC1 | viewer | — | Open the map; open the layers panel (layers button in the tool stack) | The panel holds exactly **four** switches (Provinces, Municipalities, Sub-municipalities, Districts; D-081), all off, and no legend; no boundary outline or label is drawn. (Phase 02 wireframe: two switches, Districts on: see HO-019 finding) | E2E | P2 |
| TC-198 | AC2 | viewer | Internet available | Turn on Districts (HAR capture) | District outlines with names in UI language; requests to `…/MAPVIEWR_PUBLIC/MapServer/2/…`; other layers off | E2E | P1 | RETIRED — US-027 removed in 2.0.0 (D-103 / TASK-034) |
| TC-199 (rev D-077) | AC3 | viewer | — | In the layers panel turn on Districts and Municipalities; turn off Districts; repeat for Sub-municipalities and Provinces | Only the layers left on are drawn | E2E | P2 |
| TC-200 | AC4 | viewer | — | Turn on Provinces; zoom to the Kingdom | 13 provinces outlined, incl. Al-Baha | E2E | P2 | RETIRED — US-027 removed in 2.0.0 (D-103 / TASK-034) |
| TC-201 | AC5 | viewer | English UI; a district with no English name in the service (pick one from the loader log) | Turn on Districts, zoom to it | Label shows its Arabic name | E2E | P2 | RETIRED — US-027 removed in 2.0.0 (D-103 / TASK-034) |
| TC-202 | AC6 | all | — | Look for any boundary edit tool on the map as each role; `POST`/`PUT`/`DELETE` on `/api/boundaries` | No edit tool; no write route except admin `POST /api/boundaries/refresh` (TC-401) | E2E + API | P2 | RETIRED — US-027 removed in 2.0.0 (D-103 / TASK-034) |
| TC-203 | AC7 | viewer | Block the map-service host (`page.route` abort) | Open the map; toggle layers; filter by district; `de2` saves at B-OL | Toggles show `msg.boundaries_unavailable` (rev D-088: the switches stay enabled and the retry happens on the next switch-on); assets, filters and geofence checks keep working | E2E | P1 | RETIRED — US-027 removed in 2.0.0 (D-103 / TASK-034) |
| TC-204 (rev D-077) | AC8 | viewer | — | AC-UI for the layers panel: bottom sheet on a phone, popover from its button on desktop, separate from the legend; both themes | Checklist passes | E2E | P2 |

---

## EP-05 · Categories

### US-028 · View the categories (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-205 | AC1 | admin (formerly data_entry) | New installation | Open Categories | أعمدة الإنارة / Street lights, الأشجار / Trees, اللوحات الإرشادية / Guide signs; each 10 m, 0 assets | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-206 | AC2 | admin (formerly data_entry) | 6 Street lights, 1 soft-deleted | Open Categories | Street lights shows 5 | API + E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-207 | AC3 | viewer | — | `viewer1` menu; `POST`, `PUT`, `DELETE` category endpoints; `GET /api/categories` | No Categories item; FORBIDDEN on writes; `GET` 200 (names for filters) | E2E + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-208 | AC4 | admin (formerly data_entry) | — | AC-UI for the category list | Checklist passes | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-029 · Add a category (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-209 | AC1 | admin (formerly data_entry) | — | Add `حاويات النفايات` / `Waste bins`, keep the prefilled 10 | Listed; appears in the asset form drop-down and the filter panel | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-210 (rev D-081) | AC2 | data_entry | — | English empty; Arabic empty; 60-char names; 61-char name | Empty → `msg.required`, nothing saved; 60 → saved; 61 → `msg.max_length` (60); counter and Save block as in TC-059 | API + E2E | P2 |
| TC-211 | AC3 | admin (formerly data_entry) | — | Distance 1, 100, 0, 101, 2.5 | 1 and 100 saved; 0, 101, 2.5 → `msg.distance_range` | API | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-212 | AC4 | admin (formerly data_entry) | Seed categories | Arabic name `الاشجار`; English name `trees` | Each → `msg.category_exists` | API | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-213 | AC5 | admin (formerly data_entry) | — | Distance typed `١٥` | Saved as 15 | API + E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-214 | AC6 | data_entry | — | English name `<script>x</script>`; view list, asset form, filter, details, popup, dashboard, Excel template list | Literal text everywhere; no script runs | E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-215 | AC7 | viewer | — | `viewer1` `POST /api/categories`; logged out | FORBIDDEN; 401 | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-216 | AC8 | admin (formerly data_entry) | — | AC-UI for the category form | Checklist passes | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-030 · Edit a category (Must) — updated for 2.0.0 (no distance field)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-217 | AC1 | admin (formerly data_entry) | `GA-000010` at P; Street lights 10 m | Change to 25; add Street lights at N-20 | Warning | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-218 | AC2 | admin (formerly data_entry) | 2 Street lights 15 m apart saved under 10 m | Change to 25 | Both unchanged; no history entries written; no re-check | API | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-219 | AC3 | data_entry | Street lights assets exist | Rename English to `Street lamps`; check category list, asset form drop-down, filter panel, details, map popup, dashboard, Excel template drop-down (English) | `Street lamps` in all 7; assets keep their category | E2E + API | P2 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-220 | AC4 | admin (formerly data_entry) | — | Repeat TC-210…TC-213 inputs on edit | Same messages | API | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-221 | AC5 | viewer | — | `viewer1` `PUT /api/categories/{id}`; logged out | FORBIDDEN; 401 | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-222 | AC6 | admin (formerly data_entry) | — | AC-UI for the edit form | Checklist passes | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-031 · Delete an unused category (Should)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-223 | AC1 | admin (formerly data_entry) | `Waste bins` with no assets (none deleted) | Delete and confirm | Gone from list and every drop-down | E2E | P3 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-224 | AC2 | admin (formerly data_entry) | Trees with 4 assets | Delete | `msg.category_in_use` showing 4; not deleted | API + E2E | P3 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-225 | AC3 | data_entry | `Benches`: 0 visible, 1 soft-deleted asset | Delete | `msg.category_in_use` showing 1 | API | P3 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-226 | AC4 | viewer | — | `viewer1` `DELETE /api/categories/{id}`; logged out | FORBIDDEN; 401 | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-227 | AC5 | admin (formerly data_entry) | — | AC-UI for confirmation and refusal | Checklist passes | E2E | P3 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

---

## EP-06 · Dashboard

### US-032 · View the dashboard (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-228 | AC1 | admin | 10 non-deleted (6 Street lights, 4 Trees; 5 Good, 3 Needs maintenance, 2 Out of service) + 1 soft-deleted | Open dashboard | Total 10; Street lights 6, Trees 4, Guide signs 0; Good 5, Needs maintenance 3, Out of service 2 | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-229 | AC2 | admin | After TC-228 | Add a Trees asset; reopen | Total 11; Trees 5 | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-230 | AC3 | admin | 0 assets | Open dashboard | Total 0; every category and status 0; chart area renders with no error (no console error) | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-231 | AC4 | admin | 10,000 seed, ENV-8 | Time navigation → all counts rendered (5 runs) | Median ≤ 2 s | PERF | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-232 | AC5 | admin | Arabic UI | View dashboard | Arabic-Indic digits; Arabic labels; statuses labelled with text | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-233 | AC6 | admin (formerly data_entry), viewer | — | Menu; open dashboard URL; `GET /api/dashboard`; logged out | No item; no-permission page; FORBIDDEN; 401 | E2E + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-234 (rev D-080) | AC7 | admin | — | AC-UI for the dashboard | Checklist passes; no "by municipality" block (D-080); the category rows (`drill-category`) and status bars link to the asset list | E2E | P2 |

---

## EP-07 · CSV import and Excel template

### US-033 · Download the Excel template (Must) — **RETIRED in 2.0.0**

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-235 | AC1 | data_entry | — | Download; inspect with `openpyxl` | `.xlsx`; data-sheet header exactly `name, category, status, latitude, longitude, notes, photo_1, photo_2, photo_3`; 3 sample rows, each `ST_Covers` inside the province; one with `photo_1`, one without | API (script) | P1 | RETIRED — US-033 removed in 2.0.0 (D-103 / TASK-034) |
| TC-236 | AC2 | data_entry | — | Inspect data validations and formulas with `openpyxl` | Category column: list of current category names; status column: list of 3 statuses; no `XLOOKUP`, `FILTER`, `UNIQUE`, `SORT`, `SEQUENCE`, `LET` or other dynamic-array functions | API (script) | P2 | RETIRED — US-033 removed in 2.0.0 (D-103 / TASK-034) |
| TC-237 | AC3 | data_entry | `Waste bins` added today | Download | `Waste bins` in the category list | API (script) | P2 | RETIRED — US-033 removed in 2.0.0 (D-103 / TASK-034) |
| TC-238 | AC4 | data_entry | — | Read the instructions sheet | Arabic and English text covering: required fields, Eastern-Province-only, duplicate and nearby handling, photo columns (file names, JPG/PNG ≤ 10 MB, upload photos or one ZIP, ≤ 500 MB), both save paths "CSV UTF-8 (Comma delimited)" and "CSV (Comma delimited)" | MAN | P2 | RETIRED — US-033 removed in 2.0.0 (D-103 / TASK-034) |
| TC-239 | AC5 | data_entry | ENV-7 Excel 2016 | Open the template; use the drop-downs; save as CSV with the 3 samples; import with the named sample photo | Opens with no warning; drop-downs work; import saves 3 rows | MAN | P1 | RETIRED — US-033 removed in 2.0.0 (D-103 / TASK-034) |
| TC-240 | AC6 | viewer | — | `viewer1` looks for the template; `GET /api/imports/template.xlsx`; logged out | No download action; FORBIDDEN; 401 | E2E + API | P1 | RETIRED — US-033 removed in 2.0.0 (D-103 / TASK-034) |
| TC-241 | AC7 | data_entry | — | AC-UI for the download action | Checklist passes | E2E | P2 | RETIRED — US-033 removed in 2.0.0 (D-103 / TASK-034) |

### US-034 · Import a CSV file and validate its rows (Must) — **RETIRED in 2.0.0**

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-242 | AC1 | data_entry | `csv-5-arabic-bom.csv` (5 valid rows, Arabic names, no photos) | `de1` imports | 5 saved with new asset numbers; registration date = now (Riyadh); Created by `de1`; "No photo" | API + E2E | P1 | RETIRED — US-034 removed in 2.0.0 (D-103 / TASK-034) |
| TC-243 | AC2 | data_entry | `csv-5-arabic-nobom.csv` (reset DB first) | Import | Same 5 rows; names byte-identical to TC-242 | API | P1 | RETIRED — US-034 removed in 2.0.0 (D-103 / TASK-034) |
| TC-244 | AC3 | data_entry | `csv-5-arabic-1256.csv` saved from Excel 2016 as plain "CSV" (ENV-7) | Import | 5 names identical to the source cells, code point by code point | API + MAN | P1 | RETIRED — US-034 removed in 2.0.0 (D-103 / TASK-034) |
| TC-245 | AC4 | data_entry | `csv-8-mixed.csv` rows 2–9 as in the AC | Import | Saved 2 (rows 2, 8); Rejected 6: row 3 `import.name_required`, 4 `import.unknown_category`, 5 `import.unknown_status`, 6 `import.invalid_latitude`, 7 `import.outside_province`, 9 `import.outside_province` | API + E2E | P1 | RETIRED — US-034 removed in 2.0.0 (D-103 / TASK-034) |
| TC-246 | AC5 | data_entry | Row with `٢٦٫٤٢٠٧` / `٥٠٫٠٨٨٨` | Import | Saved at 26.420700, 50.088800 | API | P1 | RETIRED — US-034 removed in 2.0.0 (D-103 / TASK-034) |
| TC-247 | AC6 | data_entry | Rows with statuses `يحتاج إلى صيانة`, `Needs maintenance`, `needs_maintenance`; categories `الأشجار`, `Trees` | Import | All accepted; both categories match Trees | API | P2 | RETIRED — US-034 removed in 2.0.0 (D-103 / TASK-034) |
| TC-248 | AC7 | data_entry | `csv-10000.csv` | Import | Accepted (rows processed; report produced) | API | P1 | RETIRED — US-034 removed in 2.0.0 (D-103 / TASK-034) |
| TC-249 | AC7 | data_entry | `csv-10001.csv`, `csv-10485761-bytes.csv`, `csv-no-latitude.csv`, `csv-header-only.csv`, `csv-semicolon.csv` | Import each | Whole file REFUSED(413 or 422 [ARCH], `msg.import_file_invalid`) with the reason; asset count unchanged | API | P1 | RETIRED — US-034 removed in 2.0.0 (D-103 / TASK-034) |
| TC-250 | AC8 | data_entry | `csv-structure.csv`: columns reordered, extra `remarks`, a blank line, notes `"a, b"` and a quoted line break, values with leading/trailing spaces | Import | Read by header name; extra column and blank line ignored; notes stored with comma and line break; values trimmed | API | P2 | RETIRED — US-034 removed in 2.0.0 (D-103 / TASK-034) |
| TC-251 | AC8 | data_entry | `csv-semicolon.csv` | Import in UI | Refused with a message explaining how to save as CSV (comma) | E2E | P2 | RETIRED — US-034 removed in 2.0.0 (D-103 / TASK-034) |
| TC-252 | AC9 | data_entry | Row named `<img src=x onerror=alert(1)>` | Import; view report, list, history (admin) | Saved; literal text in all 3; no script | E2E | P1 | RETIRED — US-034 removed in 2.0.0 (D-103 / TASK-034) |
| TC-253 | AC10 | data_entry | After TC-242 | Open history of each saved asset (admin) | "Created by import" with `de1` and the time | API | P2 | RETIRED — US-034 removed in 2.0.0 (D-103 / TASK-034) |
| TC-254 | AC11 | viewer | — | `viewer1` menu; `POST /api/imports` with a valid file; logged out | No Import item; FORBIDDEN, no assets created; 401 | E2E + API | P1 | RETIRED — US-034 removed in 2.0.0 (D-103 / TASK-034) |
| TC-255 | AC12 | data_entry | — | AC-UI for the upload screen | Checklist passes | E2E | P2 | RETIRED — US-034 removed in 2.0.0 (D-103 / TASK-034) |

### US-035 · Skip exact duplicates and flag nearby rows in an import (Must) — **RETIRED in 2.0.0**

Setup: `GA-000010` "Street light A", Street lights, at P. One CSV per case (`csv-dup-*.csv`).

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-256 | AC1 | data_entry | Row Street lights, P, `Street light A` | Import | Not saved; `import.duplicate` with `GA-000010` | API | P1 | RETIRED — US-035 removed in 2.0.0 (D-103 / TASK-034) |
| TC-257 | AC2 | data_entry | Same row, name `street light a`, status Out of service, other notes | Import | Duplicate | API | P1 | RETIRED — US-035 removed in 2.0.0 (D-103 / TASK-034) |
| TC-258 | AC3 | data_entry | Existing `أشجار الحديقة` Trees at Al Khobar; row `اشجار الحديقة`, Trees, Al Khobar | Import | Duplicate | API | P1 | RETIRED — US-035 removed in 2.0.0 (D-103 / TASK-034) |
| TC-259 | AC4 | data_entry | Existing `عمود 12` Street lights at Dhahran; row `عمود  ١٢ ` | Import | Duplicate | API | P1 | RETIRED — US-035 removed in 2.0.0 (D-103 / TASK-034) |
| TC-260 | AC5 | data_entry | Rows at latitude `26.4207004` and (new file) `26.4207005`, longitude 50.088800, `Street light A` | Import each | First → Duplicate; second → saved (26.420701), `import.saved_nearby` with `GA-000010` | API | P1 | RETIRED — US-035 removed in 2.0.0 (D-103 / TASK-034) |
| TC-261 | AC6 | data_entry | Row Street lights at N-05, `Street light B` | Import | Saved; `import.saved_nearby` with `GA-000010` | API | P1 | RETIRED — US-035 removed in 2.0.0 (D-103 / TASK-034) |
| TC-262 | AC7 | data_entry | Row Trees at P, `Street light A` | Import | Saved, no flag | API | P1 | RETIRED — US-035 removed in 2.0.0 (D-103 / TASK-034) |
| TC-263 | AC8 | data_entry | `GA-000010` soft-deleted; row Street lights, P, `Street light A` | Import | Saved, no flag | API | P1 | RETIRED — US-035 removed in 2.0.0 (D-103 / TASK-034) |
| TC-264 | AC9 | data_entry | Rows 2 and 3 identical and valid (new place) | Import | Row 2 saved; row 3 Duplicate of row 2's new asset number | API | P1 | RETIRED — US-035 removed in 2.0.0 (D-103 / TASK-034) |
| TC-265 | AC10 | data_entry | Row 2 Trees Dhahran `Tree 1`; row 3 Trees D-04 (3.989 m) `Tree 2`; no other Trees near | Import | Both saved; row 3 `import.saved_nearby` with row 2's asset number | API | P1 | RETIRED — US-035 removed in 2.0.0 (D-103 / TASK-034) |
| TC-266 | AC11 | data_entry | Row Street lights at N-12 | Import | Saved, no flag | API | P1 | RETIRED — US-035 removed in 2.0.0 (D-103 / TASK-034) |

### US-049 · Import photos together with the CSV (Must) — **RETIRED in 2.0.0**

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-267 | AC1 | data_entry | Row `photo_1 = pole12.jpg`, `photo_2 = pole12b.png`; both uploaded as images | Import | Asset saved with 2 photos, compressed like manual uploads (stored size < original for a large JPG) | API + E2E | P1 | RETIRED — US-049 removed in 2.0.0 (D-103 / TASK-034) |
| TC-268 | AC2 | data_entry | Same files in one ZIP under `survey/` | Import | Same result | API | P1 | RETIRED — US-049 removed in 2.0.0 (D-103 / TASK-034) |
| TC-269 | AC3 | data_entry | Row `photo_1 = missing.jpg`, file absent; 2 other valid rows | Import | Row rejected `import.photo_missing`, nothing of it saved; other 2 rows saved | API | P1 | RETIRED — US-049 removed in 2.0.0 (D-103 / TASK-034) |
| TC-270 | AC4 | data_entry | `pic.gif` uploaded; JPG 10,485,761 bytes; JPG 10,485,760 bytes | Import (3 rows) | `import.photo_type`; `import.photo_size`; 10,485,760 accepted | API | P1 | RETIRED — US-049 removed in 2.0.0 (D-103 / TASK-034) |
| TC-271 | AC5 | data_entry | Row with no photo names | Import | Saved, `import.no_photo` | API | P2 | RETIRED — US-049 removed in 2.0.0 (D-103 / TASK-034) |
| TC-272 | AC6 | data_entry | `photo_1 = POLE12.JPG` + uploaded `pole12.jpg`; 2 rows naming the same file; 1 uploaded photo named by no row | Import | Matched case-insensitively; each of the 2 assets has its own stored copy (different file names, deleting one asset's photo leaves the other); report counts 1 unused photo | API | P2 | RETIRED — US-049 removed in 2.0.0 (D-103 / TASK-034) |
| TC-273 | AC7 | data_entry | Upload total exactly 500 MB (524,288,000 bytes); total 524,288,001 bytes | Import each | First accepted; second whole import REFUSED(413 [ARCH], `msg.import_file_invalid`), nothing saved | API | P2 | RETIRED — US-049 removed in 2.0.0 (D-103 / TASK-034) |
| TC-274 | AC8 | data_entry, de2 | `de2` (Al Olaya); rows at Al Khobar and at Riyadh, each naming valid photos | Import | Al Khobar → `import.outside_districts`, Riyadh → `import.outside_province`; no photo files stored for those rows (photo folder file count unchanged) | API | P1 | RETIRED — US-049 removed in 2.0.0 (D-103 / TASK-034) |
| TC-275 | AC9 | data_entry | — | AC-UI for the photo upload part of the import screen | Checklist passes | E2E | P2 | RETIRED — US-049 removed in 2.0.0 (D-103 / TASK-034) |

### US-050 · See import progress and the import report (Must) — **RETIRED in 2.0.0**

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-276 | AC1 | data_entry | File giving Saved 3, Saved – nearby 1, Duplicate 1, Rejected 2 | Import; open report in AR and EN | 4 counts shown; the 4 non-plain rows listed with row number (header = row 1), result and reason in UI language | E2E + API | P1 | RETIRED — US-050 removed in 2.0.0 (D-103 / TASK-034) |
| TC-277 | AC2 | data_entry | `csv-10000.csv` | Import in the UI | Progress state shown until finished, no HTTP or UI timeout; then the report; duration recorded (target per Phase 03) | E2E + PERF | P2 | RETIRED — US-050 removed in 2.0.0 (D-103 / TASK-034) |
| TC-278 | AC3 | data_entry | Large upload; abort the request at ~50 % (`page.route` abort / offline) | Import | Nothing saved; `msg.upload_failed` | E2E | P2 | RETIRED — US-050 removed in 2.0.0 (D-103 / TASK-034) |
| TC-279 | AC4 | data_entry, admin | `de1` ran an import | `de1`, `admin1`, `de2` open its report (UI and `GET /api/imports/{id}`) | `de1` and `admin1` 200; `de2` 403 | API + E2E | P1 | RETIRED — US-050 removed in 2.0.0 (D-103 / TASK-034) |
| TC-280 | AC5 | viewer | — | `viewer1` `GET /api/imports/{id}`; logged out | FORBIDDEN; 401 | API | P1 | RETIRED — US-050 removed in 2.0.0 (D-103 / TASK-034) |
| TC-281 | AC6 | data_entry | ENV-1 | AC-UI for progress and report | Checklist passes; row list stacks on the phone | E2E | P2 | RETIRED — US-050 removed in 2.0.0 (D-103 / TASK-034) |

### US-036 · Download the import report (Should) — **RETIRED in 2.0.0**

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-282 | AC1 | data_entry | Import with 2 rejected rows | Download the report | CSV starting with BOM `EF BB BF`; columns row number, result, reason, asset number; every row listed; saved rows have their asset number | API | P3 | RETIRED — US-036 removed in 2.0.0 (D-103 / TASK-034) |
| TC-283 | AC2 | data_entry | ENV-7 | Double-click the downloaded file in Excel 2016 | Arabic reasons show as Arabic letters | MAN | P3 | RETIRED — US-036 removed in 2.0.0 (D-103 / TASK-034) |
| TC-284 | AC3 | data_entry | Rejected rows named `=HYPERLINK("x")`, `+1`, `-1`, `@SUM(A1)` | Download | Those cells start with `'` | API | P1 | RETIRED — US-036 removed in 2.0.0 (D-103 / TASK-034) |
| TC-285 | AC4 | all | `de1`'s report | `de1`, `admin1`, `de2`, `viewer1` `GET /api/imports/{id}/report.csv`; logged out | `de1`, `admin1` 200; `de2` 403; `viewer1` FORBIDDEN; 401 | API | P1 | RETIRED — US-036 removed in 2.0.0 (D-103 / TASK-034) |
| TC-286 | AC5 | data_entry | — | AC-UI for the download action | Checklist passes | E2E | P3 | RETIRED — US-036 removed in 2.0.0 (D-103 / TASK-034) |

---

## EP-08 · Geofencing

Boundary fixture loaded (plan §5.4); entry check TC-420 passed.

### US-037 · Turn geofencing on for a Data Entry user and assign districts (Must) — **RETIRED in 2.0.0**

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-287 | AC1 | admin | `de2` Data Entry, Off | Turn On with Al Olaya and Al Malaz; save | Users list: geofencing On; account shows both districts; `user_district` has 2 rows | E2E + API | P1 | RETIRED — US-037 removed in 2.0.0 (D-103 / TASK-034) |
| TC-288 | AC2 | admin | — | Turn On with no district; save (UI and `PUT /api/users/{de2}`) | `msg.select_district`; nothing saved (still Off) | API + E2E | P1 | RETIRED — US-037 removed in 2.0.0 (D-103 / TASK-034) |
| TC-289 | AC3 | admin | `de2` On (Al Olaya) | Turn Off; `de2` saves at Al Khobar | Saved | API + E2E | P1 | RETIRED — US-037 removed in 2.0.0 (D-103 / TASK-034) |
| TC-290 (rev D-070) | AC4 | admin | `admin2`, `viewer1` accounts | Open each account; `PUT /api/users/{id}` with `geofence_on=true` + a district on each | No geofencing option; API REFUSED(422, D-070), `user_district` empty, `geofence_on` false | E2E + API | P1 |
| TC-291 | AC5 | admin | Fixture loaded; then `boundary` table emptied | Open the district picker | Lists loaded districts in UI language; when empty: disabled with `msg.boundaries_unavailable` | E2E | P2 | RETIRED — US-037 removed in 2.0.0 (D-103 / TASK-034) |
| TC-292 | AC6 | admin, data_entry | `de2` (Al Olaya) has Add form open at B-OL | `admin1` replaces Al Olaya with Al Malaz; `de2` saves | REFUSED(403 [ARCH], `msg.geofence_blocked`) | E2E + API | P1 | RETIRED — US-037 removed in 2.0.0 (D-103 / TASK-034) |
| TC-293 | AC7 | data_entry, viewer | — | `de1`, `viewer1` send `PUT /api/users/{de2}` with geofence and district changes; logged out | FORBIDDEN ×2; 401; `de2` settings unchanged | API | P1 | RETIRED — US-037 removed in 2.0.0 (D-103 / TASK-034) |
| TC-294 | AC8 | admin | — | AC-UI for the geofencing section (toggle + multi-select) | Checklist passes | E2E | P2 | RETIRED — US-037 removed in 2.0.0 (D-103 / TASK-034) |

### US-038 · Block a geofenced user from adding outside their districts (Must) — **RETIRED in 2.0.0**

Setup: `de2` On, districts Al Olaya and Al Malaz.

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-295 | AC1 | data_entry | — | `de2` adds at B-OL | Saved | API + E2E | P1 | RETIRED — US-038 removed in 2.0.0 (D-103 / TASK-034) |
| TC-296 | AC2 | data_entry | — | `de2` adds at B-OLv | Saved (border counts as inside) | DB + API | P1 | RETIRED — US-038 removed in 2.0.0 (D-103 / TASK-034) |
| TC-297 | AC2 | data_entry | — | `de2` adds at B-SH | Saved | DB + API | P1 | RETIRED — US-038 removed in 2.0.0 (D-103 / TASK-034) |
| TC-298 | AC3 | data_entry | — | `de2` adds at B-MZ | Saved (second district) | API | P1 | RETIRED — US-038 removed in 2.0.0 (D-103 / TASK-034) |
| TC-299 | AC4 | data_entry | — | `de2` adds at Al Khobar (UI, AR and EN) | `msg.geofence_blocked` naming "Al Olaya, Al Malaz" / "العليا، الملز"; no Save anyway option | E2E | P1 | RETIRED — US-038 removed in 2.0.0 (D-103 / TASK-034) |
| TC-300 | AC5 | data_entry | — | `de2` adds at B-OLout | `msg.geofence_blocked` | API | P1 | RETIRED — US-038 removed in 2.0.0 (D-103 / TASK-034) |
| TC-301 | AC6 | data_entry | — | `de2` `POST /api/assets` at Al Khobar | REFUSED(403, `msg.geofence_blocked`) | API | P1 | RETIRED — US-038 removed in 2.0.0 (D-103 / TASK-034) |
| TC-302 | AC7 | data_entry | — | Same with `confirmNearby=true` | REFUSED(403, `msg.geofence_blocked`) | API [ARCH] | P1 | RETIRED — US-038 removed in 2.0.0 (D-103 / TASK-034) |
| TC-303 | AC8 | admin, data_entry | — | `admin1` saves at Al Khobar; `de1` (Off) saves at Al Khobar (different categories) | Both saved | API | P1 | RETIRED — US-038 removed in 2.0.0 (D-103 / TASK-034) |
| TC-304 | AC9 | data_entry | — | `de2` adds at Riyadh | REFUSED(422, `msg.outside_province`) (province checked first, not `msg.geofence_blocked`) | API | P1 | RETIRED — US-038 removed in 2.0.0 (D-103 / TASK-034) |
| TC-305 (rev D-070) | AC10 | all | `boundary` districts emptied | `de2` saves at B-OL; `admin1` and `de1` save at P | `de2` REFUSED(503, `msg.boundaries_unavailable`), nothing saved, no history, also with `confirmNearby=true`; `admin1`, `de1` saved | API | P1 |
| TC-306 | AC11 | data_entry | — | AC-UI for the blocked message | Checklist passes; district names separated with Arabic comma `،` in Arabic | E2E | P2 | RETIRED — US-038 removed in 2.0.0 (D-103 / TASK-034) |

### US-039 · Block a geofenced user from editing or moving outside their districts (Must) — **RETIRED in 2.0.0**

Setup: `de2` On, district Al Olaya only. `GA-000020` at B-OL, `GA-000030` at Al Khobar.

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-307 | AC1 | data_entry | — | `de2` changes `GA-000020` status | Saved | API + E2E | P1 | RETIRED — US-039 removed in 2.0.0 (D-103 / TASK-034) |
| TC-308 | AC2 | data_entry | — | `de2` moves `GA-000020` to B-OLv | Saved | API | P1 | RETIRED — US-039 removed in 2.0.0 (D-103 / TASK-034) |
| TC-309 | AC3 | data_entry | — | `de2` moves `GA-000020` to Al Khobar | REFUSED(403, `msg.geofence_blocked`); still at B-OL | API + E2E | P1 | RETIRED — US-039 removed in 2.0.0 (D-103 / TASK-034) |
| TC-310 | AC4 | data_entry | — | `de2` finds `GA-000030` in list, map, details | Visible in all 3; no Edit action | E2E | P1 | RETIRED — US-039 removed in 2.0.0 (D-103 / TASK-034) |
| TC-311 | AC5 | data_entry | — | `de2` `PUT` status change on `GA-000030` | REFUSED(403, `msg.geofence_blocked`) | API | P1 | RETIRED — US-039 removed in 2.0.0 (D-103 / TASK-034) |
| TC-312 | AC6 | data_entry | — | `de2` `PUT` `GA-000030` with location B-OL | 403; still at Al Khobar | API | P1 | RETIRED — US-039 removed in 2.0.0 (D-103 / TASK-034) |
| TC-313 | AC7 | data_entry | `boundary` districts emptied | `de2` edits `GA-000020` | Refused `msg.boundaries_unavailable` | API | P1 | RETIRED — US-039 removed in 2.0.0 (D-103 / TASK-034) |
| TC-314 | AC8 | data_entry | — | AC-UI for the blocked message on edit | Checklist passes | E2E | P2 | RETIRED — US-039 removed in 2.0.0 (D-103 / TASK-034) |
| TC-315 (rev D-070) | AC5 (D-036, photos) | data_entry | `GA-000030` with 1 photo | `de2` sends `PUT /api/assets/{GA-000030}` as multipart that adds a photo, and one that removes the only other photo from the kept list | Both 403 `msg.geofence_blocked`; photos unchanged (a photo change is an edit, D-036; no separate photo routes, D-070) | API [ARCH] | P1 |

### US-040 · Apply geofencing to CSV import (Must) — **RETIRED in 2.0.0**

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-316 | AC1 | data_entry | `de2` (Al Olaya); `csv-geofence.csv`: B-OL, P, B-OLv, Al Khobar (different names, ≥ 15 m apart or different categories) | `de2` imports | 3 saved; Al Khobar row `import.outside_districts` | API | P1 | RETIRED — US-040 removed in 2.0.0 (D-103 / TASK-034) |
| TC-317 | AC2 | admin | Same file, reset DB | `admin1` imports | 4 saved | API | P1 | RETIRED — US-040 removed in 2.0.0 (D-103 / TASK-034) |
| TC-318 | AC3 | data_entry | Row at Riyadh | `de2` imports | Reason `import.outside_province` | API | P1 | RETIRED — US-040 removed in 2.0.0 (D-103 / TASK-034) |
| TC-319 | AC4 | data_entry | — | AC-UI for the outside-districts reason in the report | Checklist passes | E2E | P2 | RETIRED — US-040 removed in 2.0.0 (D-103 / TASK-034) |

### US-041 · See my assigned districts on the map while adding (Could) — **RETIRED in 2.0.0**

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-320 | AC1 | data_entry | `de2` with Al Olaya and Al Malaz | Open Add asset | Both outlined with names | E2E | P3 | RETIRED — US-041 removed in 2.0.0 (D-103 / TASK-034) |
| TC-321 | AC2 | data_entry, admin | — | `de1` and `admin1` open Add asset | No district outline by default | E2E | P3 | RETIRED — US-041 removed in 2.0.0 (D-103 / TASK-034) |
| TC-322 | AC3 | data_entry | ENV-1 | AC-UI: outlines and names in Arabic at 360 px | Readable | E2E | P3 | RETIRED — US-041 removed in 2.0.0 (D-103 / TASK-034) |

---

## EP-09 · Asset history and deleted assets

### US-042 · Record every change to an asset (Must) — **RETIRED in 2.0.0**

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-323 | AC1 | data_entry | — | `de1` creates `GA-000040` | Exactly 1 entry "Created", `de1`, time, all initial values | API | P1 | RETIRED — US-042 removed in 2.0.0 (D-103 / TASK-034) |
| TC-324 | AC2 | data_entry | `GA-000040` `Tree 1`, Good condition | One save: name → `Tree 01`, status → Out of service | 1 entry listing both fields old → new | API | P1 | RETIRED — US-042 removed in 2.0.0 (D-103 / TASK-034) |
| TC-325 | AC3 | data_entry | `GA-000040` with 2 photos | Add one, remove another, save | Entry records "Photo added" and "Photo removed" | API | P2 | RETIRED — US-042 removed in 2.0.0 (D-103 / TASK-034) |
| TC-326 | AC4 | data_entry | — | Save with no change | No new entry; Last edited by/on unchanged | API | P2 | RETIRED — US-042 removed in 2.0.0 (D-103 / TASK-034) |
| TC-327 | AC5 | data_entry | Nearby warning listing `GA-000010` | Save anyway | Entry includes "Nearby warning confirmed: GA-000010" | API | P1 | RETIRED — US-042 removed in 2.0.0 (D-103 / TASK-034) |
| TC-328 | AC6 | admin | — | `admin1` deletes, later restores `GA-000040` | Entries "Deleted" and "Restored" with `admin1` and times | API | P1 | RETIRED — US-042 removed in 2.0.0 (D-103 / TASK-034) |
| TC-329 | AC7 | all | — | Trigger: 403 (viewer write), outside province, geofence block, validation error, edit conflict | History row count unchanged after each | API | P1 | RETIRED — US-042 removed in 2.0.0 (D-103 / TASK-034) |
| TC-330 | AC8 | all | — | Each role and logged out send `PUT`, `PATCH`, `DELETE` to `/api/assets/{id}/history` (and `/history/{entryId}` if it exists) | None 2xx; history row count unchanged; DB check: app role has no UPDATE/DELETE grant on `asset_history` | API + DB | P1 | RETIRED — US-042 removed in 2.0.0 (D-103 / TASK-034) |

### US-043 · View an asset's change history (Must) — **RETIRED in 2.0.0**

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-331 | AC1 | admin | `GA-000040` with 3 entries | Open History from details | 3 entries newest first; date and time Hijri + Gregorian (Riyadh); full name; action; fields old → new | E2E | P1 | RETIRED — US-043 removed in 2.0.0 (D-103 / TASK-034) |
| TC-332 | AC2 | admin | Status and category changes | View in AR and EN | Old/new shown as labels/names in UI language, not keys | E2E | P2 | RETIRED — US-043 removed in 2.0.0 (D-103 / TASK-034) |
| TC-333 | AC3 | admin | Name changed to `<b>x</b>` | View | Literal text | E2E | P1 | RETIRED — US-043 removed in 2.0.0 (D-103 / TASK-034) |
| TC-334 | AC4 | data_entry, viewer | — | Details as `de1`, `viewer1`; `GET /api/assets/{id}/history`; logged out | No History action; FORBIDDEN; 401 | E2E + API | P1 | RETIRED — US-043 removed in 2.0.0 (D-103 / TASK-034) |
| TC-335 | AC5 | admin | ENV-1 | AC-UI for the history screen | Entries stack on the phone; checklist passes | E2E | P2 | RETIRED — US-043 removed in 2.0.0 (D-103 / TASK-034) |

### US-044 · View deleted assets (Must) — **RETIRED in 2.0.0**

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-336 (rev D-080) | AC1 | admin | `GA-000010`, `GA-000011` deleted | Open Deleted assets | Both with number, name, category, status, deleted by, deleted on (Hijri + Gregorian) and a per-row `restore` action | E2E | P1 |
| TC-337 | AC2 | admin | — | Search `GA-000011` | Only `GA-000011` | E2E | P2 | RETIRED — US-044 removed in 2.0.0 (D-103 / TASK-034) |
| TC-338 | AC3 | admin | None deleted | Open | `msg.no_deleted_assets` | E2E | P2 | RETIRED — US-044 removed in 2.0.0 (D-103 / TASK-034) |
| TC-339 | AC4 | data_entry, viewer | — | Menu; URL; `GET /api/assets/deleted`; logged out | No item; no-permission page; FORBIDDEN; 401 | E2E + API | P1 | RETIRED — US-044 removed in 2.0.0 (D-103 / TASK-034) |
| TC-340 | AC5 | admin | — | AC-UI for Deleted assets | Checklist passes | E2E | P2 | RETIRED — US-044 removed in 2.0.0 (D-103 / TASK-034) |

### US-045 · Restore a deleted asset (Must) — **RETIRED in 2.0.0**

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-341 (rev D-080) | AC1 | admin | `GA-000010` deleted (record values captured before delete) | Restore from the per-row `restore` on screen 11 (and, in a second run, from `restore` on the asset's details, screen 04) and confirm (`confirm-restore` / `confirm`) | Back in list, search, map, dashboard counts and nearby checks (new Street lights at N-09 now warns); same number, registration date, Created by, Last edited by/on, photos, data | E2E + API | P1 |
| TC-342 | AC2 | admin | After TC-341 | Open history | "Restored" by `admin1` after "Deleted" | API | P1 | RETIRED — US-045 removed in 2.0.0 (D-103 / TASK-034) |
| TC-343 (rev D-080) | AC3 | admin | `GA-000010` deleted | Restore → Cancel (Cancel is focused when the dialog opens; Esc also cancels), on screens 04 and 11 | Still deleted | E2E | P2 |
| TC-344 | AC4 | admin | `GA-000010` deleted; new Street lights saved at N-01 | Restore `GA-000010` | No nearby warning (no 409); restored as it was (A-03) | API | P2 | RETIRED — US-045 removed in 2.0.0 (D-103 / TASK-034) |
| TC-345 | AC5 | data_entry, viewer | — | `de1`, `viewer1` `POST /api/assets/{id}/restore`; logged out | FORBIDDEN ×2; 401; still deleted | API | P1 | RETIRED — US-045 removed in 2.0.0 (D-103 / TASK-034) |
| TC-346 (rev D-080) | AC6 | admin | — | AC-UI for the restore dialog on screens 04 and 11 (identical title, body and buttons; Restore first on the start side) | Checklist passes | E2E | P2 |

---

## EP-10 · Language and layout

### US-046 · Switch between Arabic and English (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-347 | AC1 | — | New browser context, no cookies, browser language `en-US` | Open the app | Login in Arabic, `<html lang="ar" dir="rtl">` | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-348 | AC2 | admin (formerly data_entry) | Add form half-filled | Switch to English | Screen redrawn in English, `dir="ltr"`; typed values kept | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-349 | AC3 | viewer | `viewer1` chooses English, logs out | Log in from a new context (another device) | UI in English | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-350 | AC4 | viewer | Categories, asset `Light Pole 12`, asset `عمود ١٢` | View in both languages | Category names follow language; asset names as entered in both | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-351 | AC5 | all | — | Run the key-parity unit test; crawl every screen in both languages and scan visible text for the pattern `^[a-z_]+(\.[a-z_]+)+$` | Test passes; no raw key on any screen | UNIT + E2E | P1 | KEPT |
| TC-352 | AC6 | viewer | — | `viewer1` `PUT /api/auth/me/language` with `en`; then with `{language:"en", role:"admin", user_id:<admin1 id>}` | 200; only `viewer1`'s language changes; role and other users unchanged | API [ARCH] | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-353 (rev D-081) | AC7 | all | — | AC-UI: the language switch is visible and works on every screen of the inventory (plan §12) | Present on every screen, including the phone Add/Edit header and the picker (compact toggle, D-081); switch keeps the current screen and every typed value | E2E | P2 |

### US-047 · Show numbers in the digits of the chosen language (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-354 | AC1 | viewer | — | In Arabic view list total, asset number, coordinates, nearby distance, dates, dashboard; then English | Arabic: only Arabic-Indic digits (regex `[0-9]` finds none in those values); English: Western | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-355 | AC2 | admin (formerly data_entry) | — | Type `١٥` and `15` in coordinate fields, nearby distance, search box, date filter | Both forms accepted; stored/searched as `15` | E2E + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-356 | AC3 | all | — | Inspect API JSON, report CSV, Excel template, URLs (`/assets/GA-000123`) while the UI is Arabic | Only Western digits | API | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-357 | AC4 | viewer | Arabic sentence containing `GA-000123` and coordinates (details, nearby dialog, delete dialog) | View | Displayed LTR, not reordered | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### US-048 · Show dates in the Gregorian calendar (Must) — updated for 2.0.0

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-358 | AC1 | viewer | Asset registered 2026-12-10 12:00 Riyadh | View details in AR and EN | `١ رجب ١٤٤٨ هـ — ١٠ ديسمبر ٢٠٢٦`; `1 Rajab 1448 AH — 10 December 2026` | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-359 | AC2 | viewer | Browser `timezone_id="UTC"` | View the same asset | Same strings as TC-358 | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-360 | AC3 | — | — | `GET /api/assets/{id}`; DB column type | Timestamp with offset in API (ISO 8601 with `Z` or `+03:00`); column `timestamptz` | API + DB | P2 | KEPT |
| TC-361 | AC4 | viewer | Cells marked "short date" in the approved Phase 02 design (pending) | Hover; tap on ENV-2 | Gregorian in the cell; Hijri in tooltip on hover and on tap | E2E | P2 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |

---

## EP-11 · Operations

### US-051 · Back up the data every night (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-362 | AC1 | operator | Backup folder configured (test: a temp folder; production example `D:\GeoAssets-backup`); time "in 2 minutes" | Wait for the time | New dated backup with a DB dump and every photo file (count = files in `data/photos/`) | MAN | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-363 | AC2 | operator | 7 backups present | Trigger an 8th | Oldest removed; 7 remain | MAN | P2 | KEPT |
| TC-364 | AC3 | operator | Backup with 3 assets, 3 photos, users, categories, history | Follow the documented restore on a clean install | 3 assets, photos, users, categories and history back (compare API dumps before/after) | MAN | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-365 | AC4 | operator | Folder removed; then disk full simulated (read-only folder) | Let the backup run; next schedule | Failure written to the application log with time and reason; next run attempted | MAN | P2 | KEPT |
| TC-366 | AC5 | — | Phase 06 guide | Read the restore step | Arabic and English; ≤ 1 page | MAN | P2 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |

---

## Permission matrix through the API (all routes of `architecture.md` §6) **[ARCH]**

Run by QA with `tools/qa/api_permissions.py` (and by the Developer in Vitest, ST-009). One TC per route and method; each cell is one call.
Legend: **OK** = 2xx and the change is made (writes) or data returned (reads) · **403** = FORBIDDEN: 403, `msg.forbidden` (or `msg.geofence_blocked` where stated) in the user's language, table and `asset_history` row counts unchanged · **401** = not logged in, nothing changed · **404** = not found.
Roles: `admin1`, `de1` (Data Entry, geofencing Off), `viewer1`, logged out. Extra `de2` checks in Notes. Source of each expected cell: `role-permissions` matrix and D-004, D-014, D-028, D-029, D-030, D-036, A-01.
Each row is P1. Level: API. Stories: US-003 AC1–AC5 plus the permission AC of the story in Notes.

| TC | Method and route | admin1 | de1 | viewer1 | Logged out | Notes / story | V2 Status |
|---|---|---|---|---|---|---|---|
| TC-367 | `POST /api/auth/login` | OK | OK | OK | OK (public) | Wrong password → `msg.login_failed` (US-001) | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-368 | `POST /api/auth/logout` | OK | OK | OK | 401 | US-002 | KEPT |
| TC-369 | `GET /api/auth/me` | OK | OK | OK | 401 | Response has no password/hash field (TC-404) | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-370 | `PUT /api/auth/me/language` | OK (own) | OK (own) | OK (own) | 401 | Extra fields ignored (TC-352, US-046 AC6) | KEPT |
| TC-371 | `GET /api/users` | OK | 403 | 403 | 401 | US-003 AC3, US-004 | KEPT |
| TC-372 | `POST /api/users` | OK | 403 | 403 | 401 | US-004 AC8 | KEPT |
| TC-373 | `PUT /api/users/:id` (role) | OK | 403 | 403 | 401 | US-005 AC4 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-374 | `PUT /api/users/:id` (active false/true) | OK | 403 | 403 | 401 | US-007 AC6 | KEPT |
| TC-375 (rev D-070) | `PUT /api/users/:id` (geofence, districts) | OK (Data Entry target only) | 403 | 403 | 401 | US-037 AC4, AC7; admin/Viewer target → 422 (D-070, TC-290, TC-464) |
| TC-376 | `POST /api/users/:id/password` | OK | 403 | 403 | 401 | US-006 AC4 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-377 | `GET /api/categories` | OK | OK | OK | 401 | Read allowed for filters (US-028 AC3) | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-378 | `POST /api/categories` | OK | OK | 403 | 401 | US-029 AC7 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-379 | `PUT /api/categories/:id` | OK | OK | 403 | 401 | US-030 AC5 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-380 | `DELETE /api/categories/:id` (unused) | OK | OK | 403 | 401 | US-031 AC4 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-381 | `GET /api/assets` | OK | OK | OK | 401 | Deleted excluded for all (US-018 AC2) | KEPT |
| TC-382 | `GET /api/assets/map` | OK | OK | OK | 401 | Deleted excluded (US-024 AC4) | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-383 | `GET /api/assets/:id` (not deleted / deleted) | OK / OK (marked deleted) | OK / 404 | OK / 404 | 401 | US-023 AC4 | KEPT |
| TC-384 | `POST /api/assets` | OK | OK | 403 | 401 | US-009 AC10; `de2` outside districts → 403 `msg.geofence_blocked` (US-038) | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-385 | `PUT /api/assets/:id` | OK | OK | 403 | 401 | US-014 AC11; `de2` on an outside asset → 403 (US-039) | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-386 (rev D-070) | `PATCH /api/assets/:id` | 405 | 405 | 405 | 401 (record if 405) | D-070: unsupported method; must change nothing; Allow header present (TC-463) |
| TC-387 | `DELETE /api/assets/:id` | OK | 403 | 403 | 401 | US-003 AC2, US-015 AC6 | KEPT |
| TC-388 | `POST /api/assets/:id/restore` | OK | 403 | 403 | 401 | US-045 AC5 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-389 | `GET /api/assets/deleted` | OK | 403 | 403 | 401 | US-044 AC4; must not be matched as `:id` | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-390 | `GET /api/assets/:id/history` | OK | 403 | 403 | 401 | US-043 AC4 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-391 (rev D-070) | `PUT`, `PATCH`, `DELETE /api/assets/:id/history` | 405 | 405 | 405 | 401 (record if 405) | US-042 AC8, NFR-009; D-070 |
| TC-392 (rev D-070) | `POST /api/assets/:id/photos` (route removed) | 404 | 404 | 404 | 404 (401 if a global guard runs first: record) | D-070: photos are part of `POST` / `PUT /assets`; see TC-468, TC-090 |
| TC-393 (rev D-070) | `DELETE /api/assets/:id/photos/:photoId` (route removed) | 404 | 404 | 404 | 404 (401 if a global guard runs first: record) | D-070; asset keeps ≥ 1 photo rule (US-014 AC6) is tested on `PUT /assets/:id` |
| TC-394 | `GET /api/photos/:file` (visible asset) | OK | OK | OK | 401 | US-012 AC9 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-395 | `GET /api/photos/:file` (soft-deleted asset) | OK | 404 | 404 | 401 | US-015 AC5 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-396 | `GET /api/imports/template.xlsx` | OK | OK | 403 | 401 | US-033 AC6 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-397 | `POST /api/imports` | OK | OK | 403 | 401 | US-034 AC11; no asset created on 403 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-398 (rev D-070) | `GET /api/imports/:id` (`de1`'s import) | OK | OK (owner) | 403 | 401 | US-050 AC4–AC5; D-070: another user's import → 403 (`de2` opening `de1`'s import), admin OK; TC-466 |
| TC-399 (rev D-070) | `GET /api/imports/:id/report.csv` (`de1`'s import) | OK | OK (owner) | 403 | 401 | US-036 AC4; another user's report → 403; TC-466 |
| TC-400 | `GET /api/boundaries?layer=district` | OK | OK | OK | 401 | Names for pickers and filters (US-021) | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-401 | `POST /api/boundaries/refresh` | OK | 403 | 403 | 401 | Admin command (architecture §9) | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-402 | `GET /api/dashboard` | OK | 403 | 403 | 401 | US-032 AC6 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

Matrix size: 36 TCs; 144 role cells (4 per row) plus 8 `de2` checks (TC-384, 385, 392, 398, 399, and the geofence/admin-target cases in TC-375).

---

## Cross-cutting cases (NFRs, security, operations)

| TC | Requirement | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-403 (rev D-070) | NFR-007 (cookie) | all | App over HTTPS (Caddy) and over `http://localhost` | Log in; inspect `Set-Cookie` | `HttpOnly`; `SameSite=Lax` exactly (D-070: NFR-007 wins; `Strict` fails); `Secure` over HTTPS | API | P1 |
| TC-404 | NFR-007 (hash) | admin | — | Call every route that returns user data (`/auth/me`, `/users`, create/update user, login) | No field named or containing `password`, `hash`, `salt`; no argon2 string (`$argon2`) anywhere in the body | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-405 | NFR-007 (SQL) | viewer | — | Send `' OR 1=1--`, `1;DROP TABLE asset`, `%27`, very long strings (10,000 chars) in `q`, `category`, `status`, `district`, `municipality`, `from`, `to`, `page` | 200 with 0 results or 400/422; never 500; no SQL error text in the body; asset count unchanged | API | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-406 | NFR-012 | all | HAR over a full session (login, list, details, map with layers, add asset, import, dashboard) | List hosts of all requests | Fonts, scripts, styles and `@arcgis/core` assets come from the app origin; external hosts only Esri basemap services and the BO map service host | E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-407 | NFR-008 | all | Same HAR as TC-406 | Search external request URLs, headers and bodies for asset numbers, asset names, usernames, coordinates of saved assets | None found; `Referer` of external requests = origin only | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-408 | NFR-004 | admin (formerly data_entry) | ENV-5 Chrome and Edge (2 versions each) | Smoke: log in, add asset with 1 photo, open the map, search, switch language | All 5 steps pass on each browser/version | E2E/MAN | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-409 | NFR-004, NFR-003 | admin (formerly data_entry) | ENV-6 iPhone Safari | Same smoke; rotate to landscape once | Pass; landscape doesn't break (D-058) | MAN | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-410 | NFR-004, NFR-003 | admin (formerly data_entry) | ENV-6 Android Chrome | Same as TC-409 | Pass | MAN | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-411 | NFR-006 (search) | viewer | 10,000 seed, ENV-8 | Search `GA-005000` and a common Arabic name; time submit → results rendered (5 runs each) | Median ≤ 2 s | PERF | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-412 | NFR-005 (A-04) | mixed | 10,000 seed; 20 Playwright contexts (12 viewers, 6 data entry, 2 admins) for 10 min: list, search, map, details, save | Measure response times and errors | No 5xx; no failed save; list/search/dashboard ≤ 2 s and map ≤ 3 s at the 90th percentile | PERF | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-413 | NFR-005 (50 users) | admin | Users `u03`…`u50` created | Open Users; log in as 3 of them | 50 accounts listed (paging allowed); logins work | API + E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-414 | NFR-006 (phone map, NM-04) | viewer | ENV-6 Android phone, 10,000 seed | Open the map; time to clusters | **Measured and reported only** (no target defined; Phase 03 left it open) | MAN | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-415 | NFR-014 | viewer | One asset per status | Screenshot list, details, map, dashboard; convert to greyscale | Each status still distinguishable by text or shape | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-416 | NFR-015 | each role | Home screen | Count taps to: add asset, search, open map, import, dashboard | ≤ 2 for each task the role has | E2E | P2 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-417 | NFR-001, RC-10 | all | Server stopped (`page.route` → 500) and network offline; slow network (2 s delay) | Open list, map, details, dashboard, import, users in AR and EN | Error and loading states are translated, no raw keys, no stack traces; empty states translated | E2E | P2 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-418 | `bilingual-rtl` (logical CSS) | — | Built CSS of `web/` | Static scan for `margin-left/right`, `padding-left/right`, `left:`/`right:`, `text-align: left/right`, `float: left/right` in layout rules | None, except documented exceptions inside the map wrapper (the map isn't mirrored) | UNIT (script) | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-419 | NFR-013, D-066 (7) | admin | Fresh install, internet available | Run `npm run boundaries:load`; query `boundary` | Province 12 from the service + Al-Baha (13 shown); municipalities 23; sub-municipalities 13; districts 439 minus features without code/name (count logged = service count − skipped); every geometry `ST_IsValid`; Eastern Province (code 105) covers P | DB | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-420 | D-032 (5), test data | — | Fixture and loaded province polygon | `ST_Covers` for B-OL, B-MZ, B-OLv, B-SH (both districts), B-OLout (none), B-PRv, the 100 m-outside point, CO-DMM, CO-KHB, TAR, P (Al Olaya) | Every point gives the value expected in `test-plan.md` §5; otherwise the point is fixed before the dependent TCs run | DB | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-421 | BR-001, D-043 | admin | Assets up to `GA-000050`; delete `GA-000050` | Create a new asset | New number `GA-000051` or higher; `GA-000050` never reused | API | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

## Added after the Phase 02 designs (HO-019, TASK-004 cross-review)

New cases only; IDs continue from TC-421. Changed older cases are marked "(rev D-0NN)" in place. Selectors are the `data-test` hooks of the approved wireframes (†: requested in HO-019, not yet in the screens). The wireframes' theme keys (`<html data-theme>`, `localStorage` key `ga-theme`) are used in the steps; the build's names are confirmed with the Developer in TASK-006.

### US-052 · Choose a light or dark theme (Must; story DRAFT until the BO approves revision 4, Q-061 open for the Arabic labels)

Traces: FR-057, NFR-016, NFR-014. Playwright sets the device with `color_scheme="light"|"dark"` on the context and `page.emulate_media(...)`.

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-422 | AC1 | visitor | New context, no saved choice, `color_scheme="dark"`; ENV-3 | Open the login screen; repeat with `color_scheme="light"` | Dark: `<html>` theme is dark and the switch shows **System** selected (check + label). Light: light theme, System selected | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-423 | AC2 | visitor | System selected, device light | Type `de1` in the username field; `emulate_media(color_scheme="dark")`; then back to light | Theme follows each change with no navigation or reload; the typed value stays | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-424 | AC3 | all | Login card; then logged in as `admin1`, `de1`, `viewer1` | Find `theme-switch` (login card †, account menu on every other screen); open the account menu on the 12 other screens | Exactly 3 options System, Light, Dark; the selected one has a check mark **and** its label; with the menu closed no theme control is visible on any screen | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-425 | AC3 | all | AR and EN | Read the labels of the group and the three options | AR `المظهر` / `تلقائي` / `فاتح` / `داكن`; EN Theme / System / Light / Dark; text equals the glossary (Q-061 pending: the Arabic is not final) | E2E | P2 | KEPT |
| TC-426 | AC4 | visitor | Device dark | Choose **Light**; then `emulate_media(color_scheme="dark")` | Whole screen light at once; stays light after the device change | E2E | P2 | KEPT |
| TC-427 | AC5 | viewer, admin | Browser profile with no choice | `viewer1` chooses **Dark**; reload; log out; log in; log in as `admin1`; visit 12 screens; choose **System** | Every screen dark throughout; after System the app follows the device again | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-428 | AC6 | viewer | Two browser contexts (device A, device B); HAR on | On A choose Dark; read the HAR and `asset_history` row count; on B log in as `viewer1` | No request is sent when choosing; no history entry; B uses its own saved choice, else its device setting | E2E + API | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-429 | AC7 | visitor | `add_init_script` makes `localStorage` throw; second run with the saved value `purple` and with `""` | Choose Dark; reload | Dark for that visit with no message and no console error; after reload it follows the device; invalid or empty value is treated as System | E2E | P2 | KEPT |
| TC-430 | AC8 | — | Built CSS tokens of `web/`; design-system §4b pair list | Run `tools/qa/contrast_tokens.py` for the light and the dark set | Every text/background pair ≥ 4.5:1; large text, icons, input borders and focus rings ≥ 3:1; status colours incl. `--on-good` on the dark fill ≥ the value in D-078 | UNIT (script) | P2 | KEPT |
| TC-431 | AC8 | all | 13 screens × light/dark × AR 375 / EN 1366; default state, every error, warning, empty and loading state, every dialog and toast | Run `tools/qa/probe_contrast.py` for text on solid surfaces; sample pixels (text colour against the pixel behind it) for text on glass | No text below 4.5:1 (3:1 large); disabled controls are exempt and listed. (Phase 02 wireframes: solid-surface probe found 0 failing texts; glass text still to be sampled on the build) | E2E | P2 | KEPT |
| TC-432 | AC9 | viewer | Map at one fixed view | Capture tile requests in light and in dark; compare a map region with no panels | Same tile URLs, no theme parameter; imagery pixels equal; only panels, chips, controls, lists and forms differ | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-433 | AC10 | viewer | One asset per status | List, details, map markers, legend and dashboard in both themes; greyscale screenshot | Each status has its shape and its label; its colour ≥ 3:1 against its surface (markers: against the outline); still distinguishable in greyscale | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-434 | AC11 | all | Chromium run with reduced transparency (`prefers-reduced-transparency: reduce`, or the OS setting on Safari/Chrome where the emulation is missing) and a run with `backdrop-filter` blocked | Open map chips, tool stack, sheet, a dialog, the login card, the account menu in light and dark | Computed `backdrop-filter` is none and the background is an opaque token; AC8 contrast re-run passes | E2E + MAN | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-435 | AC12 | all | — | Choose Dark, switch AR ↔ EN; choose Light, switch EN ↔ AR | Theme unchanged by the language switch and language unchanged by the theme switch | E2E | P2 | KEPT |
| TC-436 | AC13 | — | Front-end source | Run `tools/qa/lint_colours.py` (hex, `rgb()`, `rgba()`, `hsl()`, named colours in component files) | Zero matches outside the token definitions | UNIT (script) | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-437 | AC14 | visitor, all roles | — | Choose a theme as a visitor and as each role; send `GET`/`PUT /api/theme` and `PUT /api/auth/me/theme` as each identity | The switch works for all; the three requests return 404; `/api/auth/me` has no theme field | E2E + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-438 | AC15 | all | Login card and account menu | AC-UI in light and dark | Passes; three labels translated; switch not clipped or overlapping at 360 px; tap area ≥ 44 px | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-439 | FR-057 (ST-120) | visitor | Device dark, no saved choice | Reload 10 times; at `DOMContentLoaded` read `document.documentElement.dataset.theme` and take the first screenshot | Theme already set before first paint (no light flash) | E2E | P2 | KEPT |

### Map tools (D-077, with D-081 four layers) · US-024, US-026, US-027

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-440 | US-027 AC8, D-077 | viewer | ENV-2, ENV-4 | Open the layers button (†); then the legend button; then the layers button again | Layers panel holds boundary switches only; the legend card holds the legend only; neither contains the other; opening one hides the other | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-441 | US-024 AC3, D-077 | viewer | ENV-2, ENV-4, AR and EN | Click the legend button (`list-bullets`, 28–32 px); click again; open and press Esc | Card opens (`aria-expanded` true) listing 3 statuses (shape + label), the marker and the cluster note; closes on second click and on Esc; focus returns to the button | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-442 | NFR-003, D-077 | viewer | ENV-1, ENV-2 (touch) | For zoom in, zoom out, my location, layers button and legend button measure the visual box and the tap area (box or `::before`; `elementFromPoint` 21 px from the centre) | Tools visually about 36–40 px and the legend button 28–32 px; every tap area ≥ 44 × 44 px. (Phase 02 wireframe: legend hit area 42 px, see HO-019) | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-443 | NFR-014, D-077 | viewer | One asset per status | Read the chip row in AR and EN; press each chip | Chips: All, Good condition, Needs maintenance, Out of service; names only, no icon inside; pressed state by fill and `aria-pressed`; markers, list rows and legend still show shapes | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-444 | RC-12, D-077 | viewer | ENV-1…ENV-4, both themes | AC-UI of the tool stack, legend button and attribution | Stack on the start side (right in Arabic, left in English); no overlap with chips, sheet or the Esri attribution at 360 px; map not mirrored | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-445 | US-027 AC7, D-077 | viewer | Map-service host blocked (`page.route` abort) | Open the layers panel; open the legend | Panel shows `msg.boundaries_unavailable` (rev D-088: the switches stay enabled, a switch-on retries the load once after 2 s, the notice is not a block); the legend still works; assets and chips still work | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### Location picker (D-079) · US-010, US-014, US-016, US-017, US-039

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-446 | US-010 AC1, D-079 | admin (formerly data_entry) | ENV-2 picker, ENV-4 map column | Pan the map 300 px in four directions (mouse drag; touch swipe on ENV-2) | The pin's box centre never moves (± 1 px); `latitude` / `longitude` change to the new centre with 6 decimals; no marker is dragged | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-447 | US-010 AC2, D-079 | admin (formerly data_entry) | Location P set | Tap the map 120 px from the centre; tap again elsewhere | The map recentres so the tapped point is under the pin; the fields equal the tapped coordinates (± pick precision, recorded) | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-448 | US-016 AC1, D-079 | admin (formerly data_entry) | Geolocation P, accuracy 8 m, then 120 m | Press `picker-locate` (phone), `map-locate` (desktop) | Pin and map on P; `accuracy` reads ±8 m (AR `الدقة ±٨ م`), a translucent circle of 8 m; second run 120 m updates both | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-449 | US-010 AC3, AC5, D-079 | admin (formerly data_entry) | Picker open | Type `26.4207` / `50.0888`; then Arabic-Indic `٢٦٫٤٢٠٧` / `٥٠٫٠٨٨٨`; then latitude `95`; then a Riyadh point | The map pans so the pin is on the typed point and the accuracy line is cleared; `95` → `msg.latitude_invalid` and the map does not move; Riyadh moves the map and is refused only at Save (`msg.outside_saudi`) | E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-450 | US-010 AC6, D-079 | admin (formerly data_entry) | New form, no location | Open the picker; then set a location | Before: pin muted (grey head, no dot), fields empty, `use-this-location` disabled, Save → `msg.location_required`. After: enabled | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-451 | US-010, D-079 | admin (formerly data_entry) | Location P in the form | Open the picker, pan, press `picker-close`; open again, pan, press `use-this-location` | Close keeps P; Use this location stores the new centre and the preview map follows | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-452 | US-010, D-079 | admin (formerly data_entry) | ENV-3, ENV-4 | Open Add asset | No separate picker (`picker` absent); the map column has the pin, tool stack, tip and fields; no horizontal scroll | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-453 | US-014, US-039 AC3, D-079 | data_entry | `GA-000030` at B-OL, `de2` districts Al Olaya | `de2` opens Edit and pans the pin to B-OLout, Save; then pans inside Al Olaya, Save | First REFUSED(403, `msg.geofence_blocked`), location unchanged, no history; second saved, history old → new coordinates | E2E + API | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-454 | D-079 | admin (formerly data_entry) | Picker with existing assets as reference markers | Drag a reference marker | The map pans; no asset location changes (API before/after); the pin stays | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-455 | US-017, D-079 | admin (formerly data_entry) | ENV-1, ENV-2 | Open the picker; focus `latitude` so the keyboard opens | Pin at the centre of the visible map (± 2 px); pin, fields and `use-this-location` stay visible and reachable | E2E + MAN | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### Design decisions D-080 · US-032, US-045, US-050, US-004

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-456 | US-032, D-080 | admin | Dashboard sample data | Read the page and `GET /api/dashboard` | No "by municipality" block (AR and EN); the response has no municipality field; total, 3 statuses and categories only | E2E + API | P2 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-457 | US-032, D-080 | admin | 6 Street lights, 5 Good | Click `drill-category` Street lights; click the Good status; open `03-asset-list#category=zzz` | List opens with the category (or status) filter on and a count equal to the dashboard number (6; 5); an unknown id is ignored (full list) | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-458 | US-045 AC6, D-080 | admin | `GA-000010` deleted | Open the restore dialog from screen 04 and from a row on screen 11, in AR and EN | Same title, body, buttons (Restore first on the start side, Cancel focused) and the same toast `msg.asset_restored` | E2E | P2 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-459 | US-045 AC3, D-080 | admin | `GA-000010` deleted | On screen 11: Restore → Esc; Restore → click outside; Restore → double-click confirm | Esc and outside click cancel; the double click restores once and writes one "Restored" entry | E2E | P2 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-460 | US-050, D-080 | admin, data_entry | After one import | Look for a list of imports; `GET /api/imports` | No menu item or screen listing imports; the API list route does not exist (404 or 405); the report opens right after the import and by `GET /api/imports/{id}` | E2E + API | P2 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-461 | US-005, D-080 | admin | `de1` | Open Edit user; `PUT /api/users/{id}` with a changed `username` and `full_name` | Both fields read-only; the request leaves them unchanged (ignored or 422, recorded) | E2E + API | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-462 | NFR-015, D-080 | all | ENV-1…ENV-4 | On each content screen count visible `h1`; check the phone header | Exactly one `h1`, in the content; the phone header holds only mark or Back, language and account; the map keeps its title in the header | E2E | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

### Status codes and server rules (D-070) · US-003, US-012, US-037, US-038, US-050, NFR-007

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | V2 Status |
|---|---|---|---|---|---|---|---|---|
| TC-463 | US-003, D-070 | all | — | As each identity send `PATCH /api/assets/{id}`, `PATCH`/`PUT`/`DELETE` on `/api/assets`, `DELETE /api/auth/me`, `POST /api/dashboard` | 405 with an `Allow` header; nothing changed; logged out 401 (record if 405) | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-464 | US-037 AC4, D-070 | admin | `admin2`, `viewer1`, `de1` | `PUT /api/users/{id}` with `geofence_on=true` + a district on each; the same call as `de1` | admin and Viewer targets REFUSED(422); `user_district` empty; `de1` target accepted; the call by `de1` is 403 (role first) | API | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-465 | US-038 AC10, D-070 | all | `boundary` districts emptied | `de2` creates at B-OL with and without `confirmNearby`; `de2` edits; `de1`, `admin1` create at P; boundaries reloaded | `de2` REFUSED(503, `msg.boundaries_unavailable`) each time, shown in the Location card, nothing saved, no history; `de1` and `admin1` 201; after reload `de2` works | API + E2E | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-466 | US-050 AC4, D-070 | data_entry | `de1` made an import | `de2`, `viewer1`, `de1`, `admin1` call `GET /api/imports/{id}` and `/report.csv`; unknown id | `de2` and `viewer1` 403 `msg.forbidden`; `de1` and `admin1` 200; unknown id 404 | API | P1 | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-467 | NFR-007, D-070 | admin (formerly data_entry) | Valid `de1` cookie | `POST`, `PUT`, `DELETE` with `Origin: https://evil.example`; with the app origin; `GET /api/assets` with the foreign origin; no `Origin` header; a cross-site form POST from another local port | Foreign origin → 403, nothing created or changed, no history; app origin → 2xx; the foreign `GET` → 200; missing header: record the behaviour (Q-069); browser form POST not accepted | API + E2E | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-468 | US-012, D-070 | admin (formerly data_entry) | 1, 2, 3 images; 0 images; 2nd image a GIF | `POST /api/assets` multipart; `PUT` listing photo ids to keep + new files; `POST /api/assets/{id}/photos`; `DELETE …/photos/{id}` | 201 with the photos stored (≤ 1600 px); 0 images 422 `msg.photo_required`; the bad second image refuses the whole request (no asset row, no file left); removing the last photo 422; the two separate routes 404 for every role | API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-469 | Q-057, D-070 | operator | App started with no env vars; with `.env.test` | Read the effective limits | Defaults 8 h, 60 min idle, 15 min lock, 5 attempts, backup schedule; `.env.test` shorter; values recorded in the evidence of the time-based TCs | API | P2 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-470 | Q-057, D-070 | operator, admin | — | `npm run db:reset:test` with `NODE_ENV` unset, `production`, `test`; call `POST /api/test/reset`, `/api/reset` as `admin1` | Refused with a non-zero exit and the DB untouched unless `NODE_ENV=test`; no reset route exists over HTTP (404 or 405) | UNIT (script) + API | P1 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |

---

## Release 1.1.0 (CR-01…CR-06, DEF-005)

Added by QA for TASK-027 (approved behaviour: D-091 to D-094, TASK-022 brief). Cases TC-471…TC-518 (48). Automated by `tools/qa/release_110.py`, which prints PASS / FAIL per case; results in `test-results.md` section 10. Story and FR IDs: US-001, US-024, US-025, US-026, US-032 with FR-026, FR-028, FR-035 (amended) and FR-058 (filter panel), FR-059 (login layout), FR-060 (cluster list) from the BA's revision 5 (DRAFT, TASK-025: the IDs may still change; QA follows the CR text in D-091/D-093 in the meantime).

**Common preconditions.** Dev build on web `http://localhost:5173`, API on `3100`. QA110 data (created by the script, nothing else touched): category "QA110 Lights" (nearby 10 m); users `qa110_geo` (Data Entry, geofenced to district Al Etsalat), `qa110_de` (Data Entry, geofence off), `qa110_viewer` (Viewer); assets "QA110 Lamp Dammam" (Good, 26.4207 / 50.0888, inside Al Etsalat), "QA110 Lamp Khobar" (Maintenance, 26.2794 / 50.2083, outside Al Etsalat), "QA110 Stack 1/2/3" (Out, identical point 26.2 / 49.6), "QA110 Solo" (Good, 26.203 / 49.6, 39 px north of the stack at 1:32,000), "QA110 Tag <b>bold</b>" (name with HTML), "QA110 Deleted" (soft-deleted). Map zoom: the map starts at zoom 6; each press of Zoom in adds one zoom level (zoom 8 = 1:32,000; zoom 12 = about 1:130,000). Admin = `SMOKE_USERNAME` from `app/.env`; the QA110 users use the same password. Variants: AR 375 (phone), AR 1366 dark, EN 1366 (unless the case says otherwise). Evidence: `docs/05-testing/evidence/p05/release-110/TC-4xx-<lang>-<width>[-dark][-tag].png`.

| TC | Case | Trace (CR · story · FR) | Pri | Variants | Steps | Expected | V2 Status |
|---|---|---|---|---|---|---|---|
| TC-471 | Filter button opens a filter panel on the map | CR-01 · US-026 · FR-058 | P1 | AR 375, AR 1366 dark, EN 1366 | Log in as admin, open /map, read the filter button, press it | Button is a BUTTON with aria-expanded=false; after the press the filter-panel shows, aria-expanded=true, URL stays /map (no navigation to the list) | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-472 | Second press, Esc and close button close the panel; focus returns | CR-01 · US-026 · FR-058 | P1 | EN 1366, AR 375 | Open; press the button again; open; press Esc; open; press filter-close | Each closes the panel; after Esc and after close, focus is on filter-button | KEPT |
| TC-473 | Filter button shows the number of active groups | CR-01 · US-026 · FR-058 | P1 | EN 1366, AR 1366 dark | Open; choose Good condition; read the button; press Clear filters | No badge with no filter; badge "1" (AR "١" shown as 1 after normalising) with one status; no badge after Clear | KEPT |
| TC-474 | Live count equals the assets the filters select | CR-01 · US-026 · FR-058 | P1 | EN 1366, AR 375 | Open; choose Good condition; read filter-count; add Out of service; read again | Counts equal `GET /api/assets/map?status=good` and `status=good,out` row counts | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-475 | Status chips only inside the panel | CR-02 · US-026 · FR-058 | P1 | EN 1366, AR 1366 dark | Read chips with the panel closed; open the panel; count chips | No chips outside the panel; inside filter-panel one chips group with 4 buttons (All, Good, Needs maintenance, Out of service) | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-476 | Status is multi-select; All clears | CR-02 · US-026 | P1 | EN 1366 | Open; press Good, then Out of service, then All | Good and Out pressed together with Maintenance not pressed; All clears all three | KEPT |
| TC-477 | Filters are shared between the map and the list | CR-02 · US-026 (shared filters) · FR-058 | P1 | EN 1366 | On the map choose Good; open Assets from the menu; check the chip; press Needs maintenance; back to Map; open panel | List shows Good pressed; after the list press the map shows only Needs maintenance (the list replaces the status choice) | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-478 | Phone: filter panel opens as a section above the bottom sheet | CR-01 (phone rule, D-092) · FR-058 | P1 | AR 375 | Open the panel on a phone | Bottom sheet hidden; panel and Clear filters visible; filter button visible; panel at least 90% of width and fits the screen | KEPT |
| TC-479 | Popup shows all listed fields | CR-03 · US-025 · FR-028 | P1 | EN 1366 | Search "QA110 Lamp Dammam"; press the row | Popup with photo, GA- number, name, "Good condition", QA110 Lights, district and municipality, registration in Hijri 1448 and Gregorian 2026, coordinates 26.4207 / 50.0888, last edit, View details and Zoom to asset | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-480 | Phone: bottom sheet shows the same fields | CR-03 (phone rule, D-092) · FR-028 | P1 | AR 375 | Expand the sheet (the rows sit in it); search and press the row | Same fields as TC-479 in Arabic ("بحالة جيدة", "QA110 أعمدة إنارة", Arabic-Indic digits); card in the lower part of the screen | KEPT |
| TC-481 | Popup fields in Arabic dark | CR-03 · US-048 · FR-028 | P1 | AR 1366 dark | As TC-479 | Same fields; Hijri and Gregorian shown; digits Arabic-Indic | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-482 | Popup actions and closing | CR-03 · US-025 | P2 | EN 1366 | Press View details; back; press Zoom to asset; press the close button; reopen and press Esc | View details opens /assets/<id>; Zoom to keeps the user on /map with no error; close button and Esc close the popup | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-483 | Admin sees Edit in the popup and it opens the form | CR-03 · US-023 · role-permissions | P1 | EN 1366 | Open QA110 Lamp Dammam as admin; press Edit | Edit shown; the edit form opens with the name filled in | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-484 | Data Entry: Edit inside the district only; API blocks outside | CR-03 · US-039 · D-036 | P1 | EN 1366 | As qa110_geo open Lamp Dammam (inside) and Lamp Khobar (outside); PUT Lamp Khobar with its version; as qa110_de open Lamp Khobar | Edit shown inside, hidden outside; PUT returns 403; with geofence off Edit is shown for the outside asset | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-485 | Viewer: no Edit, no add route, API writes 403 | CR-03 · role-permissions (Viewer) · US-025 | P1 | EN 1366 | As qa110_viewer open Lamp Dammam; type /assets/new; PUT and POST via the API | Popup with details, no Edit; /assets/new shows the forbidden page with no form; PUT and POST return 403 | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-486 | Asset name shown as text | CR-03 · NFR-007 | P1 | EN 1366 | Open "QA110 Tag <b>bold</b>" | Name shows the characters "<b>bold</b>"; no bold element nested in the name | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-487 | Popup follows the asset when the map moves | CR-03 (anchored popup) | P2 | EN 1366 | Open Lamp Dammam; press Zoom in once | Popup stays open. Position after a pan is not measured by script (PARTIAL) | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-488 | DEF-005: click on a single marker opens its popup | DEF-005 · D-093 · US-025 | P1 | EN 1366, AR 375 | Zoom to 1:32,000 (zoom 8); click the marker of QA110 Solo (the point 39 px north of the stack) | Popup of QA110 Solo; no group list | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-489 | Cluster at 1:130,000 lists its assets; card and Back; Esc | CR-06 (D-093) · FR-060 · DEF-005 | P1 | EN 1366 | Zoom to zoom 12; click the cluster at the centre; read the list; press "QA110 Stack 2"; Back to the list; Esc | List "N assets at this place" with at least 4 rows including the three Stack assets and Solo; row opens the card; Back returns to the list; Esc closes it | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-490 | Stacked markers at 1:32,000 are listed; rows open the card | CR-06 · FR-060 | P1 | EN 1366 | Zoom to zoom 8; click the stack at the centre; press the first row; Back; Esc | "3 assets at this place" with 3 rows; row opens its card; Back and Esc work | KEPT |
| TC-491 | Phone: stacked list and card in the bottom sheet | CR-06 (D-093) · D-092 (phone sheet) · FR-060 | P1 | AR 375 | Zoom to zoom 8; click the stack; press the second row; Back | "3 أصل في هذا الموقع" with 3 rows in the lower part of the screen; row opens the card with Back to the list; Back returns | KEPT |
| TC-492 | No clustering at 1:50,000 or closer | CR-06 (D-093) · FR-026 (amended) | P1 | EN 1366 | Zoom to zoom 8; click the lone marker of QA110 Solo | Opens its own card. The absence of cluster rings is checked by eye on the screenshots only (PARTIAL) | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-493 | Login at 1024 px and wider: split screen | CR-04 · FR-059 | P1 | AR 1366 dark, EN 1366 | Open /login | Image about 58% of the width; AR: form on the right (start), image on the left; EN: form on the left, image on the right; Imagery credit visible | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-494 | Login 768 to 1023 px: image full page, card centred | CR-04 · FR-059 | P2 | EN 820 | Open /login at 820 px | Image spans the width; card centred within 40 px | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-495 | Login on a phone: image band on top, form below | CR-04 · FR-059 · NFR-002 | P1 | AR 375 | Open /login at 375 px | Band at most 40% of the height at the top; form below it; no horizontal scroll | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-496 | Login page shows no asset data | CR-04 (no asset data) | P1 | EN 1366 | Open /login with request capture; read the page text | Only /api/auth/me requested; no GA- numbers or QA110 names on the page | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-497 | Login still works: wrong password, then correct | CR-04 · US-001 | P1 | EN 1366 | Log in as qa110_viewer with a wrong password; then the right one | login-error shown; then the map opens. (The 401 of the wrong password is the expected answer and is excluded from the console check.) | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-498 | Imagery credit | CR-04 | P2 | AR 375, EN 820 | Open /login | login-credit visible and names Esri | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-499 | Dashboard KPI tiles equal the API totals | CR-05 · US-032 · FR-035 | P1 | AR 1366 dark | Open /dashboard; compare with `GET /api/dashboard` | Total, Good, Needs maintenance, Out of service and Added in 30 days show the API numbers | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-500 | Status donut: three slices, legend adds up | CR-05 (status donut, D-092) | P1 | EN 1366 | Read the donut and the legend | One donut with three slices; legend counts add up to the total (151 at the run) | KEPT |
| TC-501 | Every figure opens the filtered list | CR-05 · D-080 · US-032 | P1 | EN 1366 | Press the Out slice; a category bar; a municipality bar; the Added tile | URL /assets with status=out, category=, municipality=, from= respectively | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-502 | Map panel shows the map and links to it | CR-05 (map panel) | P2 | EN 1366 | Read the map panel; press the open map link | Panel shows the map canvas; the link opens /map | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-503 | Monthly chart: 12 columns, Gregorian and Hijri month names | CR-05 · US-048 | P2 | AR 1366 dark | Read the chart | 12 month-col elements; Gregorian month (يناير) with Hijri month (رجب) names | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-504 | Recent assets: up to five, newest first; row opens the asset | CR-05 · US-025 | P2 | EN 1366 | Count the recent rows; press the first | min(5, API count) rows; first row opens /assets/<id> of the API's newest asset | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-505 | Dashboard admin only | CR-05 · role-permissions (Dashboard) · D-014 | P1 | EN 1366 | As qa110_de: API /api/dashboard, menu, typed /dashboard; as qa110_viewer: API | 403 for both; no Dashboard menu item for Data Entry; forbidden page, no figures | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-506 | Dashboard on a phone: total full width, the other tiles two per row | CR-05 (grid, design 08) | P1 | AR 375 | Open /dashboard at 375 px | Total tile at least 90% of the width; Good and Maintenance in one row, different columns; no horizontal scroll | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-507 | Dashboard API fields and rules | CR-05 (API fields and tests) · FR-035 | P1 | API, admin | Call `GET /api/dashboard` and the map and deleted lists | by_municipality at most 10, sorted; monthly 12 months ending 2026-12, zero-filled; added_30d not above total; recent at most 5, newest first; the soft-deleted QA110 Deleted is not in recent and total equals the map count; it is listed in deleted assets | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-508 | Dashboard empty state (0 assets) | CR-05 · FR-035 (0 assets) | P2 | AR 375, EN 1366 | Needs zero live assets | NOT RUN: the shared dev database holds 144 assets; to be run on a fresh database at sign-off | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-509 | Filter panel mirrored in Arabic | CR-01 · bilingual-rtl | P1 | AR 375, AR 1366 dark, EN 1366 | Open the panel; measure panel and close button | Desktop: AR panel on the right (start) with close at the left (end); EN the reverse; phone: full width | KEPT |
| TC-510 | Popup mirrored in Arabic; coordinates LTR | CR-03 · bilingual-rtl · D-025 | P1 | AR 1366 dark, AR 375, EN 1366 | Open Lamp Dammam; read direction and coordinates | Popup direction rtl in Arabic, ltr in English; coordinates in an LTR isolate; Arabic shows Arabic-Indic digits (Western digits in AR would be a NOTE for the Lead) | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-511 | Viewer: filters and popup, no Edit | role-permissions (Viewer) · US-026 | P2 | EN 1366 | As qa110_viewer choose Good; close the panel; open Lamp Dammam | Count shown; popup with View details; no Edit | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-512 | Phone badge counts groups, not chips | CR-01 · FR-058 | P2 | AR 375 | Choose Good and Out of service; then Clear filters | Badge "1" (one status group); no badge after Clear | KEPT |
| TC-513 | Filter with no match shows 0 | CR-01 (live count) · empty states | P2 | EN 1366 | Search Lamp Dammam; choose Out of service | Count 0; panel usable; empty-state element present (PARTIAL: the text is a note, not a required element) | KEPT |
| TC-514 | Q-074: phone More list and tab bar | Q-074 · user guide section 5 and 7 (BA, TASK-018) | P1 | AR 375 | Log in as admin; open More | Tab bar: Map, Assets, More. More: Import, Categories, Dashboard, Users, Deleted assets (the guide's Arabic names) | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-515 | Q-074: desktop links | Q-074 · user guide sections 5 and 7 | P1 | EN 1366 | Read the desktop navigation; open /dashboard, /users, /deleted | Links: Map, Assets, Import, Categories, Dashboard, Users, Deleted assets, Add asset, language switch; each route opens for the admin | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |
| TC-516 | Q-074: map control names and side | Q-074 · user guide section 3 · bilingual-rtl | P1 | EN 1366, AR 375 | Read the aria-labels of the map controls and the controls' position | EN "Zoom in", "Zoom out", "My location"; AR "تكبير", "تصغير", "موقعي" (as in the guide); controls on the start side | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-517 | Performance with 10,000 assets (new clustering and cluster list) | NFR-006 · CR-06 · Q-058 | P1 | EN 1366 | Seed 10,000 assets (`npm run seed:10k`), time the map and the cluster list | NOT RUN: the seed is outside the QA110 scope of this task; to run before sign-off with `smoke_012.py --perf` | REVIEWED/CHANGED — aligned to 2.0.0 rules (2 roles, KSA, 1 photo/5 MB, 10 m, Gregorian, no history) |
| TC-518 | Monthly columns open the list for that month | CR-05 (monthly links, Q-076, TB-049) · US-032 · FR-035 | P2 | EN 1366, AR 375 | Count links; read the December link; press it. On a phone read the labels | 12 links; December link href and URL carry from=2026-12-01 and to=2026-12-31; on a phone 4 to 5 names are shown, the newest included | RETIRED — feature/rule removed in 2.0.0 (D-103 / TASK-034) |



---

## Release 2.0.0 new test cases (TASK-034, V2-T1…V2-T11)

| TC | Story | AC | Role | Preconditions / data | Steps | Expected | Level | Pri | Automated / Ref | V2 Status |
|---|---|---|---|---|---|---|---|---|---|---|
| TC-519 | US-011 | AC1-AC5 | admin | Bundled KSA boundary loaded | Submit 50 representative points (cities, near-border inside/outside, coast/island, Manama, Amman, open sea, swapped lat/lng) | All inside points return 201; all outside points return 422 `msg.outside_saudi` (no tolerance margin) | DB + API | P1 | `country-boundary.test.ts` | NEW |
| TC-520 | US-011 | AC5 | admin | Country boundary row removed | POST `/api/assets` with valid point in Riyadh | Returns 503 `msg.boundaries_unavailable`; nothing saved | API | P1 | `assets-create.test.ts` | NEW |
| TC-521 | US-013 | AC2 | admin | Asset at P (same category) | Create at 9.97 m north of P, then create at 10.08 m north of P | 9.97 m returns 409 `msg.nearby_warning`; 10.08 m returns 201 | API | P1 | `assets-create.test.ts` | NEW |
| TC-522 | US-013 | AC9 | admin | Custom category created | Create two assets 9.86 m and 11.97 m apart in same custom category | Fixed 10 m radius applies globally (9.86 m → 409; 11.97 m → 201); no per-category radius exists | API | P1 | `assets-create.test.ts` | NEW |
| TC-523 | US-013 | AC11 | admin | Role changed or new neighbour added before confirm | Send `confirm_nearby=true` after role demoted to viewer; separately after another asset appears | Role change → 403 `msg.forbidden`; all checks re-run on confirm | API | P1 | `assets-create.test.ts` | NEW |
| TC-524 | US-009 | AC4 | admin | Valid asset payload | Create/edit with name of 100 chars, then 101 chars | 100 chars → 201/200; 101 chars → 422 `msg.max_length` on `name` | API | P2 | `assets-create.test.ts` | NEW |
| TC-525 | US-012 | AC4 | admin | Valid JPEG payloads | Upload photo of exactly 5,242,880 bytes (5 MB), then 5,242,881 bytes | 5 MB → 201; 5 MB + 1 → 422 `msg.photo_size` | API | P1 | `assets-create.test.ts` | NEW |
| TC-526 | US-012 | AC3 | admin | Valid JPEG payloads | Upload 2 photos on create; attempt SQL insert with `position = 2` | API returns 422 `msg.photo_max`; DB check `asset_photo_position_check` rejects `position > 1` | API + DB | P1 | `assets-create.test.ts, migration-007-contract.test.ts` | NEW |
| TC-527 | US-009 | AC10 | admin | Same `request_id` UUID | Send 5 identical concurrent POST `/api/assets` requests | All return 201 with the exact same `asset_no`; exactly 1 asset row created | API + DB | P1 | `assets-create.test.ts` | NEW |
| TC-528 | US-009 | AC10 | admin | Two users share same `request_id` | Retry create after lost response; repeat same `request_id` under second user | Same user returns existing asset; different user creates a separate asset | API | P1 | `assets-create.test.ts` | NEW |
| TC-529 | US-012 | AC8 | admin | DB trigger fails `asset_photo` insert on edit | Replace photo on existing asset while DB transaction rolls back | Returns 500; new file deleted from disk; old photo row and file remain intact | API + DB | P1 | `photos-sweep.test.ts` | NEW |
| TC-530 | US-051 | AC3 | ops | Mix of old/recent orphans, `.tmp-*`, referenced, soft-deleted, missing files | Run `runPhotoSweep` | Deletes orphans and `.tmp-*` > 1 h; keeps < 1 h and referenced (incl. soft-deleted); reports missing DB rows without deleting them | DB | P1 | `photos-sweep.test.ts` | NEW |
| TC-531 | US-051 | AC3 | ops | `asset_photo` has 0 rows and photo file exists on disk | Run `runPhotoSweep` without `force`, then with `force: true` | Without force: skipped (`skipped: true`, warning `photo_sweep_skipped`), file preserved; with `force: true`: orphan deleted | DB | P1 | `photos-sweep.test.ts` | NEW |
| TC-532 | US-029 | AC4 | admin | Seeded categories | Create Arabic duplicate with outer spaces; create English duplicate `trees` / ` TREES ` | Both rejected with 409; no category auto-renamed | API + DB | P1 | `categories.test.ts` | NEW |
| TC-533 | US-029 | AC9 | ops | Collision introduced in scratch tx | Run `006_category_unique_expand.sql` and `npm run categories:duplicates` | Report lists collision read-only; migration 006 aborts without changing data | DB | P1 | `migration-006-categories.test.ts, categories-duplicates.test.ts` | NEW |
| TC-534 | US-006 | AC1 | ops | Locked admin with active sessions | Run `npm run reset-admin -- --username <admin> --generate`; try on viewer | Admin unlocked, sessions revoked, `must_change_password=true`, password never logged; viewer exits 1 | API + CLI | P1 | `reset-admin.test.ts` | NEW |
| TC-535 | US-003 | AC5 | admin | User has `must_change_password=true` | Call `/api/assets`, then `POST /api/auth/change-password`, then retry `/api/assets` | Before change: 403 `msg.password_change_required`; UI shows ChangePassword; after change: unlocked (200) | API + E2E | P1 | `reset-admin.test.ts, change-password.test.tsx` | NEW |
| TC-536 | US-032 | AC1 | viewer | Viewer signed in | Call `GET /api/dashboard` and open `/dashboard` | Returns 200 with strictly `{ total, by_status, categories }` (no monthly/recent/municipality/30d); viewer sees Dashboard | API + E2E | P1 | `dashboard.test.ts, dashboard.test.tsx` | NEW |
| TC-537 | US-020 | AC2 | viewer | Assets across all 3 statuses | Select multiple Status chips in Asset list and verify URL/API | OR combination returned (`status=good,maint`); URL hash preserves selection | E2E + API | P1 | `assetList.test.tsx, filters.test.ts` | NEW |
| TC-538 | US-026 | AC12 | viewer | Assets across all 3 statuses | Select multiple Status chips in Map filter panel | OR combination shown on map; count updates live; no district/municipality filter exists | E2E | P1 | `map-page.test.tsx` | NEW |
| TC-539 | US-001 | AC2 | all | Logger sink captured | Trigger login ok/fail, lockout, user create, role change, deactivate, password reset, 401, 403 | JSON request logs & all 9 security events emitted; `authorization`, `cookie`, `set-cookie`, passwords redacted | API | P1 | `logging.test.ts, no-secrets-in-logs.test.ts` | NEW |
| TC-540 | US-022 | AC1 | viewer | Assets with distinct dates | Filter with `from` only, then `to` only, then `from` + `to` | Single-bound and bounded ranges work; invalid range refused | API + E2E | P2 | `assets-list.test.ts, assetList.test.tsx` | NEW |
| TC-541 | US-023 | AC1 | viewer | Asset with photo & notes | Open Asset details in AR and EN | Gregorian `DD/MM/YYYY` only (`Asia/Riyadh`), Arabic-Indic digits in AR, no Hijri, no `created_by`/`updated_by` | API + E2E | P1 | `assetDetails.test.tsx, format.test.ts` | NEW |
| TC-542 | US-016 | AC1 | admin | HTTPS phone/mocked geolocation | Tap Use my location on Add asset form | Moves picker pin to GPS position and displays accuracy; handles permission denial cleanly | E2E + MAN | P1 | `geolocation.test.ts` | NEW |
| TC-543 | US-017 | AC1 | admin | Physical iOS/Android phone on office Wi-Fi HTTPS | Complete 9-step checklist (`qa-report-2.0.0.md` §6): trusted padlock, GPS, camera photo ≤ 5 MB, AR/EN, logout | **PENDING — requires physical device** | MAN | P1 | `qa-report-2.0.0.md §6` | NEW |
| TC-544 | US-051 | AC4 | ops | Clean DB and copy of release 1.2.1 DB | Run migrations `003`–`007` + `loadCountry` | Obsolete tables/columns dropped; row counts preserved (`asset`, `app_user`, `category`, first `asset_photo`) | DB | P1 | `migration-007-contract.test.ts` | NEW |
| TC-545 | US-024 | AC1 | viewer | Map loaded after navigation | Navigate away from Map and return; inspect base map & popup buttons | DEF-006 preview `contain`, DEF-007 popup buttons wrap, DEF-008 base map always loads before view | E2E | P1 | `release-121-defects.test.ts, asset-map-basemap.test.tsx` | NEW |
