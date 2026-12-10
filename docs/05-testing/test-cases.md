# GeoAssets — Test Cases

| Field | Value |
|---|---|
| Phase | 05 Testing & QA (written early, TASK-015) |
| Author | QA Engineer |
| Status | SUBMITTED for Lead review |
| Date | 2026-12-10 |
| Source | `docs/01-business-analysis/user-stories.md` revision 3 (APPROVED); `docs/03-engineering/architecture.md` §6–§7 (SUBMITTED, cases marked **[ARCH]**) |
| Plan | `test-plan.md` (environments, data, priorities, run order) |

## Conventions

| Term | Meaning |
|---|---|
| **Level** | `API` (Developer Vitest; QA re-runs P1 and the matrix) · `DB` (database-level Vitest) · `E2E` (QA Playwright) · `MAN` (manual: device, Excel 2016, host) · `PERF` |
| **Pri** | P1 release-blocking · P2 other Must · P3 Should/Could (`test-plan.md` §3) |
| **AC-UI** | Run the screen in ENV-1 (AR 360), ENV-2 (AR 375), ENV-3 (AR 1366), ENV-4 (EN 1366); pass RTL checklist RC-01…RC-13 (`test-plan.md` §11.3); one screenshot per view `TC-NNN-<view>.png` |
| **REFUSED(code, key)** | Response status = `code`; body `{code, message}` with the glossary text of `key` in the user's saved language; the affected table's row count unchanged; `asset_history` row count unchanged. In the UI the same `key` text is shown. |
| **FORBIDDEN** | REFUSED(403, `msg.forbidden`) |
| **Set location X** | Set the asset location to point X on the map, by the interaction of the approved Phase 02 design (helper `set_location`). Where exact coordinates matter, X is typed in the coordinate fields. |
| **Points** | P, N-xx, B-xx, Al Khobar, Dhahran, Riyadh… as in `user-stories.md` Shared test data and `test-plan.md` §5 |
| **Seed state** | 3 seed categories (10 m each), users of `test-plan.md` §5.1, no assets, unless the TC says otherwise |
| `GA-000010` | Unless stated: "Street light A", Street lights, Good condition, at P, 1 photo, created by `de1` |

Every **refused write** checks the database and history (rule 1 of the plan). Every TC saves evidence under `docs/05-testing/evidence/`.

---

## EP-01 · Authentication and users

### US-001 · Log in (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-001 | AC1 | data_entry | `de1` active, password `Field2026` | Log in as `de1` | Home screen; menu shows Assets, Map, Add asset, Import, Categories; does **not** show Dashboard, Users, Deleted assets (absent from the DOM, not greyed) | E2E | P1 |
| TC-002 | AC1 | viewer | `viewer1` | Log in as `viewer1` | Menu shows Assets and Map only | E2E | P1 |
| TC-003 | AC1 | admin | `admin1` | Log in as `admin1` | Menu shows Assets, Map, Add asset, Import, Categories, Dashboard, Users, Deleted assets | E2E | P1 |
| TC-004 | AC2 | data_entry | `de1` | Log in with `field2026` (wrong case) | Stays on login; `msg.login_failed`; no session cookie set; `POST /api/auth/login` not 2xx | E2E + API | P1 |
| TC-005 | AC3 | — | No user `nobody` | Log in `nobody` / `Field2026` | Same message `msg.login_failed`, same status code and body as TC-004 (byte-compare the JSON) | API + E2E | P1 |
| TC-006 | AC4 | data_entry | `de1` deactivated (US-007) | Log in with correct `Field2026` | `msg.login_failed`; no `Set-Cookie` with a session; `GET /api/auth/me` → 401 | API + E2E | P1 |
| TC-007 | AC5 | viewer | Logged out; `GA-000001` exists | Open `/assets/GA-000001`; log in as `viewer1` | Login screen shown first; after login lands on `GA-000001` details | E2E | P2 |
| TC-008 | AC6 | data_entry | Test config: absolute session 8 min (plan §6) | Log in; call `GET /api/assets` every 30 s scaled (every 30 min in production); call at 7 min 59 s and at 8 min 01 s after login | 7:59 → 200; 8:01 → 401 and the UI shows login | API + E2E | P1 |
| TC-009 | AC6b | data_entry | Test config: idle 6 min | Log in; stay idle 5 min 54 s → request; log in again; idle 6 min 06 s → request | First → 200; second → 401 | API | P1 |
| TC-010 | AC6b | data_entry | Test config: idle 6 min | Open Add asset, type name `عمود ١٢`, choose Street lights, set location P; stay idle past the timeout; tap Save; log in again | After re-login the Add asset form still holds the name, category and location; nothing was saved while logged out | E2E | P2 |
| TC-011 | AC7 | — | Logged out | AC-UI for the login screen; switch language on it in each view | Checklist passes; switch changes `<html lang dir>` and every label; error message `msg.login_failed` translated | E2E | P2 |

### US-002 · Log out (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-012 | AC1 | viewer | `viewer1` logged in | Choose Log out | Login screen | E2E | P1 |
| TC-013 | AC2 | viewer | After TC-012 | Press Back; open `/assets`; replay the old cookie on `GET /api/assets` | Login screen both times; API → 401 (session invalidated on the server, not only the cookie removed) | E2E + API | P1 |
| TC-014 | AC3 | all | Each role logged in, ENV-1 | On every screen the role can open, find Log out | Reachable from every screen at 360 px (≤ 2 taps); AC-UI of the menu | E2E | P2 |

### US-003 · Permissions are enforced on the server (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-015 | AC1 | viewer | Valid asset payload (Street lights, P, 1 photo) | `viewer1` sends `POST /api/assets` | FORBIDDEN; asset count unchanged; no history | API | P1 |
| TC-016 | AC2 | data_entry | `GA-000001` exists | `de1` sends `DELETE /api/assets/{id of GA-000001}` | FORBIDDEN; `GA-000001` still in `GET /api/assets`; `deleted_at` null | API | P1 |
| TC-017 | AC3 | data_entry, viewer | — | `de1` and `viewer1` each call `GET /api/users`, `GET /api/dashboard`, `GET /api/assets/{id}/history`, `GET /api/assets/deleted` | All 8 calls → 403 | API | P1 |
| TC-018 | AC4 | viewer | `viewer1` logged in | Type the URLs of Add asset, Edit asset (`GA-000001`), Categories, Import, Users, Dashboard, History (`GA-000001`), Deleted assets | Each shows the no-permission page (`msg.forbidden`), no form, no data; no write API call is made (network log) | E2E | P1 |
| TC-019 | AC4 | data_entry | `de1` logged in | Type the URLs of Users, Dashboard, History (`GA-000001`), Deleted assets | Each shows the no-permission page, no data | E2E | P1 |
| TC-020 | AC5 | logged out | No cookie | Call every `/api/*` route of `architecture.md` §6 except `POST /api/auth/login` (list in TC-367…TC-402) | Every call → 401 | API [ARCH] | P1 |
| TC-021 | AC6 | viewer | `viewer1` on list, details, map | Inspect menu and every screen | No Add, Edit, Delete, Import, Categories, Users, Dashboard, History or Deleted assets button or menu item in the DOM (hidden, not disabled) | E2E | P1 |
| TC-022 | AC7 | data_entry | `de1` logged in in browser A | `admin1` changes `de1` to Viewer; `de1` (same session) sends `POST /api/assets` | 403; nothing saved | API | P1 |
| TC-023 | AC8 | viewer | `viewer1` language English, then Arabic | `viewer1` sends `POST /api/assets` under each saved language | 403 message in English, then in Arabic (`msg.forbidden` text) | API | P2 |
| TC-024 | AC9 | viewer | — | AC-UI for the no-permission page | Checklist passes; a way back to Assets is offered | E2E | P2 |

### US-004 · Create a user account (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-025 | AC1 | admin | `admin1` on Users | Create `sara.k`, `Sara K`, Data Entry user, `Start2026`; log out; log in as `sara.k` / `Start2026` | Listed: role Data Entry user, Active, geofencing Off; login succeeds | E2E | P1 |
| TC-026 | AC2 | admin | `sara.k` exists | Create `SARA.K` | REFUSED(422 [ARCH], `msg.username_taken`); user count unchanged | API + E2E | P1 |
| TC-027 | AC3 | admin | — | Create usernames `ab`, `sara k`, `abc`, a 30-char name (`a` × 30), a 31-char name | `ab`, `sara k`, 31 chars → `msg.username_rule`, not created; `abc` and 30 chars → created | API + E2E | P2 |
| TC-028 | AC4 | admin | — | Passwords `abcdefg`, `abcdefgh`, `abcdefg1` | First two → `msg.password_rule`, not created; `abcdefg1` → created | API + E2E | P2 |
| TC-029 | AC5 | admin | — | Submit with Role empty | `msg.required` on Role; not created | E2E | P2 |
| TC-030 | AC6 | admin | Create form | Select System Administrator, then Viewer, then Data Entry user | No geofencing option for admin and Viewer; option appears for Data Entry user | E2E | P2 |
| TC-031 | AC7 | admin | — | Create user with full name `<b>Sara</b>` | Users list shows the literal text `<b>Sara</b>`; no bold element in the DOM | E2E | P1 |
| TC-032 | AC8 | data_entry, viewer | — | Check menu as `de1`, `viewer1`; send `POST /api/users` as each and logged out | No Users item; FORBIDDEN for both; logged out 401; user count unchanged | E2E + API | P1 |
| TC-033 | AC9 | admin | — | AC-UI for Users list and Create user form (incl. validation messages) | Checklist passes; usernames LTR-isolated in Arabic | E2E | P2 |

### US-005 · Change a user's role (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-034 | AC1 | admin | `de1` Data Entry, logged in elsewhere | `admin1` sets `de1` to Viewer; `de1` sends `PUT /api/assets/{id}` | List shows Viewer; `de1`'s write → 403 | E2E + API | P1 |
| TC-035 | AC2 | admin | `de2` geofencing On, Al Olaya | Change `de2` to System Administrator; check account; change back to Data Entry | After first change: geofencing Off, no districts (`user_district` rows for `de2` = 0); after change back: Off, no districts | API + E2E | P1 |
| TC-036 | AC3 | admin | Only `admin1` active admin; then `admin2` active | Try to change `admin1` to Data Entry (as `admin1`); create/activate `admin2`; retry | First: REFUSED(422 [ARCH], `msg.last_admin`), role unchanged; second: role changed | API + E2E | P1 |
| TC-037 | AC4 | data_entry, viewer | — | `de1`, `viewer1` send `PUT /api/users/{id of de2}` with `role=admin`; logged out | FORBIDDEN ×2; 401; `de2` role unchanged | API | P1 |
| TC-038 | AC5 | admin | — | AC-UI for the edit-user form | Checklist passes | E2E | P2 |

### US-006 · Reset a user's password (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-039 | AC1 | admin | `viewer1` password `View2026` | Reset to `NewPass99`; log in `viewer1` with `View2026`, then `NewPass99` | Old → `msg.login_failed`; new → success | E2E | P1 |
| TC-040 | AC2 | admin | — | Reset to `short1` | `msg.password_rule`; old password still works | API + E2E | P2 |
| TC-041 | AC3 | admin | `viewer1` logged in on ENV-2 (phone emulation) | Reset `viewer1`'s password; `viewer1` makes the next request on the phone context | 401; UI shows login | API + E2E | P1 |
| TC-042 | AC4 | data_entry, viewer | — | `de1`, `viewer1` send `POST /api/users/{id of viewer1}/password`; logged out | FORBIDDEN ×2; 401; password unchanged (old one still logs in) | API | P1 |
| TC-043 | AC5 | admin | — | AC-UI for the reset dialog | Checklist passes | E2E | P2 |

### US-007 · Deactivate and reactivate a user (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-044 | AC1 | admin | `de1` Active | Deactivate `de1`; `de1` logs in | List shows Deactivated; login → `msg.login_failed` | E2E | P1 |
| TC-045 | AC2 | admin | `de1` logged in | Deactivate `de1`; `de1` sends next request | 401 | API | P1 |
| TC-046 | AC3 | admin | `de1` Deactivated | Reactivate; `de1` logs in with `Field2026` | Success | E2E | P1 |
| TC-047 | AC4 | admin | Only `admin1` active admin | Look for Deactivate on `admin1`; send `PUT /api/users/{admin1}` with `active=false` | No Deactivate action shown; API REFUSED(422 [ARCH], `msg.last_admin`); `admin1` still active | E2E + API | P1 |
| TC-048 | AC5 | admin | `de1` edited `GA-000001`, then deactivated | Open `GA-000001` details and history as `admin1` | Last edited by and the history entry show `de1`'s full name | E2E | P2 |
| TC-049 | AC6 | data_entry, viewer | — | `de1` and `viewer1` send `PUT /api/users/{id}` with `active=false` and `active=true`; logged out | FORBIDDEN for every call; 401 logged out; `active` unchanged | API | P1 |
| TC-050 | AC7 | admin | — | AC-UI for deactivate and reactivate confirmations | Checklist passes | E2E | P2 |

### US-008 · Lock a username after repeated failed logins (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-051 | AC1 | data_entry | `de1`, counter 0 | 4 wrong passwords, then the correct one; then 4 wrong + 1 correct again | Login succeeds both times (counter reset after success) | API | P1 |
| TC-052 | AC2 | data_entry | `de1`, counter 0 | 5 wrong passwords, then the correct one (in Arabic and in English UI) | Correct login refused `msg.account_locked` in the UI language | API + E2E | P1 |
| TC-053 | AC3 | data_entry | Test config: lock 90 s | Lock `de1`; correct login at 84 s and at 91 s | 84 s → `msg.account_locked`; 91 s → success | API | P1 |
| TC-054 | AC4 | admin | `de1` locked | `admin1` resets `de1`'s password; `de1` logs in with the new password | Success (lock cleared) | API + E2E | P1 |
| TC-055 | AC5 | — | `nobody` doesn't exist | 5 wrong attempts for `nobody`, then a 6th; compare with a locked `de1` | Same status and same body (`msg.account_locked`) as the locked real user | API | P1 |

---

## EP-02 · Asset registration and editing

### US-009 · Add an asset (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-056 | AC1 | data_entry | Seed state; no Street lights within 10 m of P | `de1` adds name `عمود ١٢ - شارع العليا`, Street lights, Good condition, set location P, 1 photo, empty notes; Save | Details: asset number matches `^GA-\d{6,}$` (Arabic shows `GA-` + Arabic-Indic digits); registration date = today in Riyadh, Hijri and Gregorian; Created by = `de1`'s full name; Last edited by/on empty; one "Created" history entry | E2E + API | P1 |
| TC-057 | AC2 | data_entry, admin | — | `de1` and `admin1` send `POST /api/assets` in parallel (10 pairs, same second) | 20 distinct asset numbers; no error | API | P1 |
| TC-058 | AC3 | data_entry | — | `POST /api/assets` with `asset_no=GA-999999`, `registered_at=2020-01-01`, `created_by={admin1 id}`, `last_edited_by={admin1 id}`, `deleted_at=2026-01-01` | 201; server-generated number; `registered_at` = now; Created by = `de1`; Last edited empty; asset listed (not deleted) | API | P1 |
| TC-059 | AC4 | data_entry | — | Save with name empty; `"   "`; 150 chars; 151 chars | Empty and spaces → REFUSED(422 [ARCH], `msg.required`); 150 → saved; 151 → `msg.max_length` (150) | API + E2E | P2 |
| TC-060 | AC5 | data_entry | — | Open the form; save without category; save without status | Status list has exactly Good condition, Needs maintenance, Out of service, none preselected; each missing field → `msg.required`, nothing saved | E2E + API | P2 |
| TC-061 | AC6 | data_entry | — | Notes of 1,000 and 1,001 chars | 1,000 → saved; 1,001 → `msg.max_length` (1,000) | API + E2E | P2 |
| TC-062 | AC7 | data_entry | Arabic UI | Save name `Light Pole 12`; open Arabic details | Stored exactly `Light Pole 12`; displayed LTR inside `<bdi>` or `dir="auto"` | E2E | P2 |
| TC-063 | AC8 | data_entry | — | Save name `<img src=x onerror=alert(1)>`; open list, details, map popup, trigger the nearby dialog with a second asset, open history as admin | Literal text in all 5 places; no `img` element created; no dialog/alert fired (Playwright `page.on("dialog")` never called) | E2E | P1 |
| TC-064 | AC9 | data_entry | All 3 categories deleted (DB) | Open Add asset | `msg.no_categories` instead of the category list; Save not available | E2E | P2 |
| TC-065 | AC10 | viewer | — | `viewer1` looks for Add asset; sends `POST /api/assets`; logged out | No Add action; FORBIDDEN; 401 | E2E + API | P1 |
| TC-066 | AC11 | data_entry | — | AC-UI for the Add asset form, incl. every validation message | Checklist passes | E2E | P2 |

### US-010 · Set the asset location on the map or by coordinates (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-067 | AC1 | data_entry | Add asset form | Set location P on the map | Fields show `26.420700` / `50.088800`; in Arabic `٢٦٫٤٢٠٧٠٠` / `٥٠٫٠٨٨٨٠٠` | E2E | P1 |
| TC-068 | AC2 | data_entry | Location P set | Change location on the map to Al Khobar | Fields show `26.279400` / `50.198000` (± the map's pick precision, recorded) | E2E | P2 |
| TC-069 | AC3 | data_entry | — | Type latitude `٢٦٫٤٢٠٧`, longitude `٥٠٫٠٨٨٨`; save | Map shows P; stored `26.420700`, `50.088800` (API `GET`) | E2E + API | P1 |
| TC-070 | AC4 | data_entry | — | Save with latitude `26.42070049`; second asset with `26.4207005` | Stored `26.420700` and `26.420701` | API | P2 |
| TC-071 | AC5 | data_entry | — | Latitude `abc`, `95`; longitude `abc`, `181` | `msg.latitude_invalid` ×2; `msg.longitude_invalid` ×2; nothing saved | API + E2E | P2 |
| TC-072 | AC6 | data_entry | — | Save with no location; with latitude only | `msg.location_required`; nothing saved | API + E2E | P2 |
| TC-073 | AC7 | data_entry | — | Inspect the coordinate inputs | `inputmode="decimal"` on both | E2E | P2 |
| TC-074 | AC8 | data_entry | Arabic UI | AC-UI for the location map in the form | Map not mirrored (north up, east right, labels readable); zoom/locate controls on the start side (right in Arabic, left in English) | E2E | P2 |

### US-011 · Reject a location outside the Eastern Province (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-075 | AC1 | data_entry | Province polygon (fixture or loaded) | Save one asset each at P, Al Khobar, Dhahran, CO-DMM, CO-KHB, TAR (different categories or ≥ 100 m apart to avoid nearby) | All 6 saved | API + E2E | P1 |
| TC-076 | AC2 | data_entry | — | Save at Riyadh, Jeddah, Manama, Doha, Kuwait City, Gulf water | Each REFUSED(422 [ARCH], `msg.outside_province`) | API | P1 |
| TC-077 | AC3 | data_entry | — | Save at swapped P (lat 50.088800, lng 26.420700) | REFUSED(422, `msg.outside_province`) | API + E2E | P1 |
| TC-078 | AC4 | data_entry | Fixture province polygon | Save at B-PRv; at the point 100 m outside it | B-PRv saved; outside → `msg.outside_province` | DB + API | P1 |
| TC-079 | AC5 | admin | — | `admin1` `POST /api/assets` at Riyadh directly | REFUSED(422, `msg.outside_province`) | API | P1 |
| TC-080 | AC6 | admin | — | `admin1` `POST /api/assets` at Manama with `confirmNearby=true` | REFUSED(422, `msg.outside_province`) | API [ARCH] | P1 |
| TC-081 | AC7 | data_entry | Asset at P | `de1` edits it to Manama (UI and `PUT`) | REFUSED(422, `msg.outside_province`); stored location still P; no history entry | API + E2E | P1 |

### US-012 · Attach 1 to 3 photos (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-082 | AC1 | data_entry | Valid asset, 0 photos | Save | REFUSED(422 [ARCH], `msg.photo_required`) | API + E2E | P1 |
| TC-083 | AC2 | data_entry | — | Save with 1 photo; another with 3 photos | Both saved; details show 1 and 3 photos | E2E | P1 |
| TC-084 | AC3 | data_entry | 3 photos attached in the form | Look for Add photo; send a create request with 4 photos (Q-055) | Add photo hidden; API REFUSED(422, `msg.photo_max`) | E2E + API [ARCH] | P1 |
| TC-085 | AC4 | data_entry | `photo-10485760.jpg`, `photo-10485761.jpg` | Attach each and save | 10,485,760 bytes → accepted; 10,485,761 → `msg.photo_size` (413 or 422 [ARCH]) | API + E2E | P1 |
| TC-086 | AC5 | data_entry | `photo.gif`, `photo.heic`, `not-image.jpg`, `photo-ok.png` | Attach each and save | gif, heic, fake jpg → `msg.photo_type`; png accepted | API | P1 |
| TC-087 | AC6 | data_entry | A 10 MB JPG | Save; download the stored photo | Stored file smaller than the original; opens in Chrome, Edge (ENV-5) and Safari (ENV-6) | API + MAN | P2 |
| TC-088 | AC7 | data_entry | 2 photos attached | Remove one before saving; save | 1 thumbnail remains; asset has 1 photo | E2E | P2 |
| TC-089 | AC8 | data_entry | ENV-6 iPhone and Android | Tap Add photo | Choice to take a photo with the camera or pick from the gallery, on both phones | MAN | P1 |
| TC-090 | AC9 | viewer | Asset with 1 photo | `viewer1` `POST /api/assets/{id}/photos` and `DELETE /api/assets/{id}/photos/{photoId}`; logged out `GET /api/photos/{file}` | FORBIDDEN ×2, photo count unchanged; logged-out GET → 401 | API [ARCH] | P1 |
| TC-091 | AC10 | data_entry | — | AC-UI for the photo area (thumbnails, Remove, every photo message) | Checklist passes | E2E | P2 |

### US-013 · Warn about a nearby asset of the same category (Must)

Setup for all: `GA-000010` "Street light A", Street lights at P; Street lights distance 10 m. Distances in `test-plan.md` §5.3.

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-092 | AC1 | data_entry | — | Add Street lights at N-09 (9.861 m), save | Nothing saved yet (asset count unchanged; API 409 [ARCH] with the list); dialog `msg.nearby_warning` lists `GA-000010`, "Street light A", "10 m"; buttons Save anyway and Cancel | E2E + API | P1 |
| TC-093 | AC2 | data_entry | — | Add Street lights at N-10 (9.972 m) | Warning shown (inside, last stored point ≤ 10 m) | API + E2E | P1 |
| TC-094 | AC2 | data_entry | — | Add Street lights at N-10x (10.082 m) | Saved, no warning | API + E2E | P1 |
| TC-095 | AC3 | data_entry | — | Add Street lights at N-12 | Saved, no warning | API | P1 |
| TC-096 | AC4 | data_entry | — | Add Trees at N-01 (0.886 m) | Saved, no warning (different category) | API | P1 |
| TC-097 | AC5 | admin, data_entry | `GA-000010` soft-deleted | `de1` adds Street lights at N-01 | Saved, no warning | API | P1 |
| TC-098 | AC6 | data_entry | Warning shown (TC-092 state) with 2 photos, notes | Choose Cancel | Nothing saved; form keeps name, category, status, location, notes and both photos | E2E | P1 |
| TC-099 | AC7 | data_entry | Warning shown | Choose Save anyway | Asset saved; its history shows "Nearby warning confirmed: GA-000010" | E2E + API | P1 |
| TC-100 | AC8 | data_entry | `GA-000010` at P + 6 more Street lights at N-01, N-03, N-04, N-05, N-09, N-10 | Add Street lights at P | Dialog lists exactly 5: `GA-000010` (0 m), N-01, N-03, N-04, N-05 assets in that order | API + E2E | P1 |
| TC-101 | AC9 | data_entry | Street lights distance set to 25 m (US-030) | Add at N-20; at N-25; at N-25x | N-20 and N-25 warn; N-25x saves with no warning | API | P1 |
| TC-102 | AC10 | data_entry | Category "Test 1 m" (distance 1) with an asset at P | Add at N-01; at N-01x | N-01 warns; N-01x saved, no warning | API | P1 |
| TC-103 | AC10 | data_entry | Category "Test 100 m" (distance 100) with an asset at P | Add at N-100; at N-100x | N-100 warns; N-100x saved, no warning | API | P1 |
| TC-104 | AC11 | data_entry | — | `POST /api/assets` at N-09 without `confirmNearby` | 409 [ARCH] with body listing `GA-000010`, name, distance; asset count unchanged; no history | API [ARCH] | P1 |
| TC-105 | AC12 | data_entry, de2 | Three nearby situations: (a) a Street lights asset inserted directly in the DB at Manama, new Street lights ≈ 5 m from it; (b) `de2` geofenced to Al Malaz only, new Street lights at N-09 (P is in Al Olaya); (c) `de1`, new Street lights at N-09 with 0 photos | Save each (UI), and send each via API without and with `confirmNearby=true` | (a) `msg.outside_province`; (b) `msg.geofence_blocked`; (c) `msg.photo_required`; in no case is the nearby dialog shown or a 409 returned | API + E2E | P1 |
| TC-106 | AC13 | data_entry | Warning with a name `<b>x</b>` | AC-UI for the warning dialog | Distances in Arabic-Indic digits in Arabic (`١٠ م`); names literal text; Save anyway and Cancel visible at 360 px | E2E | P2 |
| TC-107 | AC2 (D-053) | — | DB test: stored asset at N-10, radius = its computed `ST_Distance` from P | Run the nearby query with `:radius_m` = that value exactly | The asset is returned (inclusive) | DB | P1 |

### US-014 · Edit an asset (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-108 | AC1 | data_entry | `GA-000010` Good condition | `de1` changes status to Needs maintenance | Details and list show Needs maintenance; Last edited by `de1`, Last edited on = now (Riyadh); history "Status: Good condition → Needs maintenance" by `de1` | E2E + API | P1 |
| TC-109 | AC2 | data_entry | `GA-000010` | Check edit form; send `PUT` with `asset_no`, `registered_at`, `created_by`, `deleted_at`, `deleted=true` (and same with `PATCH`) | Asset number, registration date and Created by read-only; sent values ignored; asset still listed, `deleted_at` null | API + E2E | P1 |
| TC-110 | AC3 | data_entry | `GA-000010` only Street lights near P | Edit notes only, save | Saved, no nearby warning | API | P1 |
| TC-111 | AC4 | data_entry | `GA-000011` Street lights at N-30 | Move it to N-03 | Warning lists `GA-000010` | API + E2E | P1 |
| TC-112 | AC5 | data_entry | `GA-000012` Trees at N-03 | Change category to Street lights (no move); separately change only status | Category change → warning lists `GA-000010`; status-only change → saved, no nearby check (no 409) | API | P1 |
| TC-113 | AC6 | data_entry | Asset with 1 photo | Remove it, add none, save | `msg.photo_required`; photo still attached | API + E2E | P1 |
| TC-114 | AC7 | data_entry | Imported asset with "No photo" | Change status only and save; then add 1 photo and save | First → `msg.photo_required`; second → saved | API + E2E | P1 |
| TC-115 | AC8 | data_entry, admin | Both open `GA-000010` (same `version`) | `admin1` saves a notes change; then `de1` saves a status change | `de1` REFUSED(409 [ARCH], `msg.edit_conflict`); `admin1`'s change stays; no history entry for `de1` | API + E2E | P1 |
| TC-116 | AC9 | data_entry, admin | `GA-000099` soft-deleted | `de1` and `admin1` send `PUT` | 404 for both; unchanged | API | P1 |
| TC-117 | AC10 | data_entry | — | Repeat the validation inputs of TC-059…TC-061, TC-071, TC-072, TC-076, TC-085, TC-086 on the edit form | Same messages as on add | API + E2E | P2 |
| TC-118 | AC11 | viewer | `GA-000010` | `viewer1` opens details; sends `PUT` and `PATCH /api/assets/{id}`; logged out | No Edit action; FORBIDDEN for `PUT`; `PATCH` not 2xx (403, 404 or 405 per Q-056), unchanged; logged out 401 | E2E + API [ARCH] | P1 |
| TC-119 | AC12 | data_entry | — | AC-UI for Edit asset form and the conflict message | Checklist passes | E2E | P2 |

### US-015 · Delete an asset (soft delete) (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-120 | AC1 | admin | `GA-000010` | `admin1` chooses Delete on details | Dialog shows `GA-000010` and "Street light A", Delete and Cancel | E2E | P2 |
| TC-121 | AC2 | admin | Dialog open | Cancel | Nothing changes (`deleted_at` null) | E2E | P2 |
| TC-122 | AC3 | admin | Dialog open | Delete | `GA-000010` gone from list, search, map, dashboard counts, category count; present in Deleted assets | E2E + API | P1 |
| TC-123 | AC4 | admin | After TC-122 | Check DB and history | Row and photo files still stored; history "Deleted" by `admin1` with time; Last edited by/on unchanged | API + DB | P1 |
| TC-124 | AC5 | all | After TC-122 | `viewer1`, `de1`, `admin1` request the photo URLs | `viewer1`, `de1` → 404; `admin1` → 200 | API | P1 |
| TC-125 | AC6 | data_entry, viewer | — | Check details as `de1`, `viewer1`; `DELETE /api/assets/{id}` as each; logged out | No Delete action; FORBIDDEN ×2; 401 | E2E + API | P1 |
| TC-126 | AC7 | admin | — | AC-UI for the delete dialog | Checklist passes; asset number LTR-isolated | E2E | P2 |

### US-016 · Use my current location (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-127 | AC1 | data_entry | Playwright `geolocation` = P, permission granted; ENV-2 | Tap "Use my current location" | Map and fields show `26.420700` / `50.088800` | E2E | P1 |
| TC-128 | AC2 | data_entry | Permission denied | Tap the button | `msg.location_denied`; form still usable (location can be set on the map and saved) | E2E | P2 |
| TC-129 | AC3 | data_entry | Geolocation never answers (stubbed `getCurrentPosition` with no callback) | Tap; wait 16 s | `msg.location_timeout` at 15 s (± 1 s) | E2E | P2 |
| TC-130 | AC4 | data_entry | Geolocation = Riyadh | Tap; fill the rest; save | `msg.outside_province`; nothing saved | E2E | P1 |
| TC-131 | AC5 | data_entry | — | AC-UI for the button and the 3 messages | Checklist passes | E2E | P2 |

### US-017 · Register an asset in the field on a phone (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-132 | AC1 | data_entry | ENV-1 and ENV-2, emulated geolocation P | Add asset: name, category, status, current location, 3 photos (file chooser), notes; Save | Every field, the map and Save reachable; `document.documentElement.scrollWidth` ≤ viewport width at every step; asset saved | E2E | P1 |
| TC-133 | AC1 | data_entry | ENV-6 iPhone and Android over HTTPS | Same flow with 3 **camera** photos and real GPS standing in the office | Saved on both phones; no horizontal page scroll | MAN | P1 |
| TC-134 | AC2 | data_entry | ENV-1, ENV-2; nearby situation (N-09) | Save | Save anyway and Cancel both inside the viewport without scrolling | E2E | P1 |
| TC-135 | AC3 | data_entry | ENV-2; 3 photos attached | Set the context offline (`context.set_offline(True)`), tap Save; go online; tap Save | `msg.save_failed`; every field and photo kept; second Save → saved once | E2E | P1 |
| TC-136 | AC4 | data_entry | ENV-6 phones at the HTTPS address | Tap Add photo; tap Use my current location | Camera opens; browser asks for location permission | MAN | P1 |
| TC-137 | AC5 | data_entry | ENV-2 | Tap Save twice within 1 s (also: two identical `POST` in parallel without the UI) | Exactly one asset created | E2E + API | P1 |
| TC-138 | AC6 | data_entry | ENV-1 | AC-UI for the whole add flow in Arabic at 360 px | Checklist passes on every step and dialog | E2E | P2 |

---

## EP-03 · Asset list, search, filter and details

### US-018 · Browse the asset list (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-139 | AC1 | viewer | 10,000-asset seed (plan §5.6), ENV-8 | `viewer1` opens the list; time from navigation start to first table row rendered with the total visible (5 runs) | Columns asset number, name, category, status, registration date; total 10,000 (Arabic `١٠٬٠٠٠`); paging per Phase 02 design; median ≤ 2 s | PERF + E2E | P1 |
| TC-140 | AC2 | viewer | 10,001 assets, 1 soft-deleted | Open list; search the deleted asset's number | Total 10,000; deleted asset not listed | API + E2E | P1 |
| TC-141 | AC3 | viewer | No match (e.g. empty DB, or filter with no result) | Open list | `msg.no_assets` empty state | E2E | P2 |
| TC-142 | AC4 | viewer | Assets of each category and status | View list in Arabic, then English | Category and status labels in the UI language | E2E | P2 |
| TC-143 | AC5 | viewer | Imported asset without photo | View list | `import.no_photo` shown for that row | E2E | P2 |
| TC-144 | AC6 | viewer | — | Inspect list columns | No Created by or Last edited column | E2E | P2 |
| TC-145 | AC7 | viewer | — | AC-UI for the list at 360 px per the approved Phase 02 layout | Checklist passes; no page-level horizontal scroll | E2E | P2 |

### US-019 · Search by asset number or name (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-146 | AC1 | viewer | `GA-000123` exists | Search `GA-000123`, `000123`, `٠٠٠١٢٣`, `GA-٠٠٠١٢٣` | `GA-000123` in results each time | API + E2E | P1 |
| TC-147 | AC2 | viewer | Names `أشجار الحديقة`, `إنارة الشارع`, `آبار المياه`, `مدرسة`, `مستشفى`, `اشجار السوق` | Search `اشجار`, `انارة`, `ابار`, `مدرسه`, `مستشفي`, `أشجار` | Each finds its asset; `أشجار` finds `اشجار السوق` | API | P1 |
| TC-148 | AC3 | viewer | `Light Pole 12` | Search `light pole` | Found | API | P2 |
| TC-149 | AC4 | viewer | `شَجَرَة` | Search `شجره` | Found | API | P2 |
| TC-150 | AC5 | viewer | — | Search `zzz` | `msg.no_assets` | E2E | P2 |
| TC-151 | AC6 | viewer | `Tree X` soft-deleted | Search `Tree X` | Not found | API | P1 |
| TC-152 | AC7 | viewer | Asset with notes `Olaya`, name without it | Search `Olaya` | Not found | API | P2 |
| TC-153 | AC8 | viewer | — | Search `' OR 1=1--` (UI and `GET /api/assets?q=`) | `msg.no_assets`; 200 with 0 results; no 500 | API + E2E | P1 |
| TC-154 | AC9 | viewer | ENV-2 | AC-UI for the search box; type `٠٠٠١٢٣` | Checklist passes; accepted | E2E | P2 |

### US-020 · Filter by category and status (Must)

Data: only 6 Street lights (4 Good condition, 2 Needs maintenance) and 4 Trees (Good condition).

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-155 | AC1 | viewer | Data above | Filter Street lights + Needs maintenance | Exactly 2 | API + E2E | P1 |
| TC-156 | AC2 | viewer | — | Filter categories Street lights and Trees | 10 | API | P2 |
| TC-157 | AC3 | viewer | Two Street lights named `Pole 1`, `Pole 2` | Street lights + search `Pole` | Only those 2 | API | P2 |
| TC-158 | AC4 | viewer | Filters set on the list | Switch to map and back | Same filters still applied; same counts | E2E | P2 |
| TC-159 | AC5 | viewer | Filters set | Clear filters | 10 | E2E | P2 |
| TC-160 | AC6 | viewer | ENV-1 | AC-UI for the filter panel; set 2 filters | Checklist passes; phone shows the active-filter count `٢` / `2` | E2E | P2 |

### US-021 · Filter by district or municipality (Must)

Boundary fixture loaded (plan §5.4).

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-161 | AC1 | viewer | 3 assets in Al Olaya (B-OL, P, 1 more), 2 in Al Malaz | Filter Al Olaya on list and map | Exactly 3 on both | API + E2E | P1 |
| TC-162 | AC2 | viewer | Asset at B-OLv | Filter Al Olaya | Included | DB + API | P1 |
| TC-163 | AC3 | viewer | Asset at B-SH | Filter Al Olaya; filter Al Malaz | Included in both | DB + API | P1 |
| TC-164 | AC4 | viewer | Trees and Street lights in Al Olaya | Al Olaya + Trees | Only Trees inside Al Olaya | API | P2 |
| TC-165 | AC5 | viewer | — | Open the picker in Arabic and English | Names in UI language, sorted alphabetically (Arabic collation in Arabic) | E2E | P2 |
| TC-166 | AC5b | viewer | B-NE has empty English name, Arabic `حي الاختبار` | English UI: open picker; filter B-NE | Listed as `حي الاختبار`; filter returns assets inside B-NE | E2E + API | P2 |
| TC-167 | AC6 | viewer | Assets in two fixture municipalities | Choose one municipality | Only assets inside it | API | P2 |
| TC-168 | AC7 | viewer | `boundary` table empty | Open filters | Picker disabled with `msg.boundaries_unavailable`; category/status/search still work | E2E | P2 |
| TC-169 | AC8 | viewer | — | AC-UI for the picker | Checklist passes | E2E | P2 |

### US-022 · Filter by registration date (Should)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-170 | AC1 | viewer | Assets with `registered_at` 2026-12-01, 2026-12-05, 2026-12-10 (Riyadh noon), set in DB | Filter 2026-12-05 → 2026-12-10 | The last two | API + E2E | P3 |
| TC-171 | AC2 | viewer | Asset at 2026-12-09T21:30Z; browser in `UTC` and in `America/New_York`; server TZ `UTC` | Filter 2026-12-10 → 2026-12-10; view the date | Shown as 10 December 2026; included in both browser time zones | API + E2E | P3 |
| TC-172 | AC3 | viewer | — | Open the date picker; choose 2026-12-10 | Gregorian picker; shows "10 December 2026 — 1 Rajab 1448 AH" next to the value | E2E | P3 |
| TC-173 | AC4 | viewer | — | From 2026-12-10, To 2026-12-05 | `msg.date_range_invalid`; filter not applied (counts unchanged) | E2E | P3 |
| TC-174 | AC5 | viewer | — | AC-UI for the date filter | Checklist passes | E2E | P3 |

### US-023 · View an asset's details (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-175 | AC1 | viewer | `GA-000010` created by `de1`, last edited by `admin1`, 2 photos, notes | `viewer1` opens details | Asset number, name, category, status (text + icon), coordinates, small map, both photos, notes, registration date (Hijri + Gregorian), Created by `de1` full name, Last edited by `admin1` full name, Last edited on (date + time) | E2E | P1 |
| TC-176 | AC2 | viewer | — | Tap a thumbnail; close | Full-size photo opens and closes | E2E | P2 |
| TC-177 | AC3 | all | — | Open details as `viewer1`, `de1`, `admin1` | `viewer1`: no Edit/Delete/History; `de1`: Edit only; `admin1`: Edit, Delete, History | E2E | P1 |
| TC-178 | AC4 | viewer, data_entry | `GA-000099` soft-deleted | `viewer1`, `de1` open `/assets/GA-000099`; `GET /api/assets/{id}` | `msg.not_found` page; API 404 | E2E + API | P1 |
| TC-179 | AC4 | admin | `GA-000099` soft-deleted | `admin1` opens `/assets/GA-000099` | Details with "Deleted" label, Restore, no Edit (A-02) | E2E | P2 |
| TC-180 | AC5 | viewer | — | AC-UI for details and not-found page | Checklist passes; asset number and coordinates LTR-isolated; Arabic-Indic digits in Arabic | E2E | P2 |

---

## EP-04 · Interactive map

### US-024 · See all assets on the map by status (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-181 | AC1 | viewer | 10,000-asset seed, ENV-8, desktop | `viewer1` opens the map; time from navigation to the cluster layer drawn (layer view `updating=false`) (5 runs) | Esri hybrid base map (imagery + labels); sum of cluster counts = 10,000; median ≤ 3 s | PERF + E2E | P1 |
| TC-182 | AC2 | viewer | — | Zoom in to street level over a cluster | Clusters split into single markers | E2E | P2 |
| TC-183 | AC3 | viewer | One asset per status | View markers and legend in Arabic and English | 3 different colours **and** 3 different filled shapes; legend lists 3 statuses in UI language | E2E | P1 |
| TC-184 | AC4 | viewer | 1 soft-deleted asset | Map data `GET /api/assets/map`; view map | Deleted asset absent | API + E2E | P1 |
| TC-185 | AC5 | viewer | Boundary layers off (the map-service host is checked in TC-198, TC-407) | HAR capture while panning, zooming, opening a popup, filtering | External hosts only Esri (basemap/SDK services) and none other; no request URL or body contains an asset number, name or coordinates of an asset; `Referer` = app origin only | E2E | P1 |
| TC-186 | AC6 | viewer | — | AC-UI for the map screen | Map not mirrored; zoom and layer controls on the start side; legend translated | E2E | P2 |

### US-025 · See an asset's data by selecting it on the map (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-187 | AC1 | viewer | `GA-000010` with photo | Select its marker | Popup: `GA-000010`, "Street light A", Street lights, Good condition, first photo thumbnail | E2E | P1 |
| TC-188 | AC2 | viewer | Popup open | "View details" | `GA-000010` details | E2E | P2 |
| TC-189 | AC3 | viewer | Imported asset with no photo | Select marker | Popup shows `import.no_photo` | E2E | P2 |
| TC-190 | AC4 | viewer | Asset named `<img src=x onerror=alert(1)>` | Select marker | Literal text; no `img` element; no dialog fired | E2E | P1 |
| TC-191 | AC5 | viewer | ENV-1 | AC-UI for the popup | Popup fully inside 360 px | E2E | P2 |

### US-026 · Search and filter on the map (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-192 | AC1 | viewer | 50 assets, 12 Out of service | Filter Out of service on the map | Clusters/markers total 12; result count 12 | E2E | P1 |
| TC-193 | AC2 | viewer | — | Search `GA-000010` on the map | Only that asset; map centred on it (centre within 50 m of P) | E2E | P2 |
| TC-194 | AC3 | viewer | After TC-192 | Switch to list | Same 12 assets | E2E | P2 |
| TC-195 | AC4 | viewer | — | Search `zzz` | No markers; `msg.no_assets` | E2E | P2 |
| TC-196 | AC5 | viewer | — | AC-UI for map search and no-results state | Checklist passes | E2E | P2 |

### US-027 · Show boundary layers on the map (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-197 | AC1 | viewer | — | Open the map | All four boundary layers off | E2E | P2 |
| TC-198 | AC2 | viewer | Internet available | Turn on Districts (HAR capture) | District outlines with names in UI language; requests to `…/MAPVIEWR_PUBLIC/MapServer/2/…`; other layers off | E2E | P1 |
| TC-199 | AC3 | viewer | — | Turn on Districts and Municipalities; turn off Districts; repeat for Sub-municipalities and Provinces | Only the layers left on are drawn | E2E | P2 |
| TC-200 | AC4 | viewer | — | Turn on Provinces; zoom to the Kingdom | 13 provinces outlined, incl. Al-Baha | E2E | P2 |
| TC-201 | AC5 | viewer | English UI; a district with no English name in the service (pick one from the loader log) | Turn on Districts, zoom to it | Label shows its Arabic name | E2E | P2 |
| TC-202 | AC6 | all | — | Look for any boundary edit tool on the map as each role; `POST`/`PUT`/`DELETE` on `/api/boundaries` | No edit tool; no write route except admin `POST /api/boundaries/refresh` (TC-401) | E2E + API | P2 |
| TC-203 | AC7 | viewer | Block the map-service host (`page.route` abort) | Open the map; toggle layers; filter by district; `de2` saves at B-OL | Toggles show `msg.boundaries_unavailable`; assets, filters and geofence checks keep working | E2E | P1 |
| TC-204 | AC8 | viewer | — | AC-UI for the layer control | Checklist passes | E2E | P2 |

---

## EP-05 · Categories

### US-028 · View the categories (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-205 | AC1 | data_entry | New installation | Open Categories | أعمدة الإنارة / Street lights, الأشجار / Trees, اللوحات الإرشادية / Guide signs; each 10 m, 0 assets | E2E | P1 |
| TC-206 | AC2 | data_entry | 6 Street lights, 1 soft-deleted | Open Categories | Street lights shows 5 | API + E2E | P2 |
| TC-207 | AC3 | viewer | — | `viewer1` menu; `POST`, `PUT`, `DELETE` category endpoints; `GET /api/categories` | No Categories item; FORBIDDEN on writes; `GET` 200 (names for filters) | E2E + API | P1 |
| TC-208 | AC4 | data_entry | — | AC-UI for the category list | Checklist passes | E2E | P2 |

### US-029 · Add a category (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-209 | AC1 | data_entry | — | Add `حاويات النفايات` / `Waste bins`, keep the prefilled 10 | Listed; appears in the asset form drop-down and the filter panel | E2E | P1 |
| TC-210 | AC2 | data_entry | — | English empty; Arabic empty; 60-char names; 61-char name | Empty → `msg.required`, nothing saved; 60 → saved; 61 → `msg.max_length` (60) | API + E2E | P2 |
| TC-211 | AC3 | data_entry | — | Distance 1, 100, 0, 101, 2.5 | 1 and 100 saved; 0, 101, 2.5 → `msg.distance_range` | API | P2 |
| TC-212 | AC4 | data_entry | Seed categories | Arabic name `الاشجار`; English name `trees` | Each → `msg.category_exists` | API | P2 |
| TC-213 | AC5 | data_entry | — | Distance typed `١٥` | Saved as 15 | API + E2E | P2 |
| TC-214 | AC6 | data_entry | — | English name `<script>x</script>`; view list, asset form, filter, details, popup, dashboard, Excel template list | Literal text everywhere; no script runs | E2E | P1 |
| TC-215 | AC7 | viewer | — | `viewer1` `POST /api/categories`; logged out | FORBIDDEN; 401 | API | P1 |
| TC-216 | AC8 | data_entry | — | AC-UI for the category form | Checklist passes | E2E | P2 |

### US-030 · Edit a category and its nearby distance (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-217 | AC1 | data_entry | `GA-000010` at P; Street lights 10 m | Change to 25; add Street lights at N-20 | Warning | API + E2E | P1 |
| TC-218 | AC2 | data_entry | 2 Street lights 15 m apart saved under 10 m | Change to 25 | Both unchanged; no history entries written; no re-check | API | P2 |
| TC-219 | AC3 | data_entry | Street lights assets exist | Rename English to `Street lamps`; check category list, asset form drop-down, filter panel, details, map popup, dashboard, Excel template drop-down (English) | `Street lamps` in all 7; assets keep their category | E2E + API | P2 |
| TC-220 | AC4 | data_entry | — | Repeat TC-210…TC-213 inputs on edit | Same messages | API | P2 |
| TC-221 | AC5 | viewer | — | `viewer1` `PUT /api/categories/{id}`; logged out | FORBIDDEN; 401 | API | P1 |
| TC-222 | AC6 | data_entry | — | AC-UI for the edit form | Checklist passes | E2E | P2 |

### US-031 · Delete an unused category (Should)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-223 | AC1 | data_entry | `Waste bins` with no assets (none deleted) | Delete and confirm | Gone from list and every drop-down | E2E | P3 |
| TC-224 | AC2 | data_entry | Trees with 4 assets | Delete | `msg.category_in_use` showing 4; not deleted | API + E2E | P3 |
| TC-225 | AC3 | data_entry | `Benches`: 0 visible, 1 soft-deleted asset | Delete | `msg.category_in_use` showing 1 | API | P3 |
| TC-226 | AC4 | viewer | — | `viewer1` `DELETE /api/categories/{id}`; logged out | FORBIDDEN; 401 | API | P1 |
| TC-227 | AC5 | data_entry | — | AC-UI for confirmation and refusal | Checklist passes | E2E | P3 |

---

## EP-06 · Dashboard

### US-032 · View the dashboard (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-228 | AC1 | admin | 10 non-deleted (6 Street lights, 4 Trees; 5 Good, 3 Needs maintenance, 2 Out of service) + 1 soft-deleted | Open dashboard | Total 10; Street lights 6, Trees 4, Guide signs 0; Good 5, Needs maintenance 3, Out of service 2 | API + E2E | P1 |
| TC-229 | AC2 | admin | After TC-228 | Add a Trees asset; reopen | Total 11; Trees 5 | E2E | P2 |
| TC-230 | AC3 | admin | 0 assets | Open dashboard | Total 0; every category and status 0; chart area renders with no error (no console error) | E2E | P2 |
| TC-231 | AC4 | admin | 10,000 seed, ENV-8 | Time navigation → all counts rendered (5 runs) | Median ≤ 2 s | PERF | P1 |
| TC-232 | AC5 | admin | Arabic UI | View dashboard | Arabic-Indic digits; Arabic labels; statuses labelled with text | E2E | P2 |
| TC-233 | AC6 | data_entry, viewer | — | Menu; open dashboard URL; `GET /api/dashboard`; logged out | No item; no-permission page; FORBIDDEN; 401 | E2E + API | P1 |
| TC-234 | AC7 | admin | — | AC-UI for the dashboard | Checklist passes | E2E | P2 |

---

## EP-07 · CSV import and Excel template

### US-033 · Download the Excel template (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-235 | AC1 | data_entry | — | Download; inspect with `openpyxl` | `.xlsx`; data-sheet header exactly `name, category, status, latitude, longitude, notes, photo_1, photo_2, photo_3`; 3 sample rows, each `ST_Covers` inside the province; one with `photo_1`, one without | API (script) | P1 |
| TC-236 | AC2 | data_entry | — | Inspect data validations and formulas with `openpyxl` | Category column: list of current category names; status column: list of 3 statuses; no `XLOOKUP`, `FILTER`, `UNIQUE`, `SORT`, `SEQUENCE`, `LET` or other dynamic-array functions | API (script) | P2 |
| TC-237 | AC3 | data_entry | `Waste bins` added today | Download | `Waste bins` in the category list | API (script) | P2 |
| TC-238 | AC4 | data_entry | — | Read the instructions sheet | Arabic and English text covering: required fields, Eastern-Province-only, duplicate and nearby handling, photo columns (file names, JPG/PNG ≤ 10 MB, upload photos or one ZIP, ≤ 500 MB), both save paths "CSV UTF-8 (Comma delimited)" and "CSV (Comma delimited)" | MAN | P2 |
| TC-239 | AC5 | data_entry | ENV-7 Excel 2016 | Open the template; use the drop-downs; save as CSV with the 3 samples; import with the named sample photo | Opens with no warning; drop-downs work; import saves 3 rows | MAN | P1 |
| TC-240 | AC6 | viewer | — | `viewer1` looks for the template; `GET /api/imports/template.xlsx`; logged out | No download action; FORBIDDEN; 401 | E2E + API | P1 |
| TC-241 | AC7 | data_entry | — | AC-UI for the download action | Checklist passes | E2E | P2 |

### US-034 · Import a CSV file and validate its rows (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-242 | AC1 | data_entry | `csv-5-arabic-bom.csv` (5 valid rows, Arabic names, no photos) | `de1` imports | 5 saved with new asset numbers; registration date = now (Riyadh); Created by `de1`; "No photo" | API + E2E | P1 |
| TC-243 | AC2 | data_entry | `csv-5-arabic-nobom.csv` (reset DB first) | Import | Same 5 rows; names byte-identical to TC-242 | API | P1 |
| TC-244 | AC3 | data_entry | `csv-5-arabic-1256.csv` saved from Excel 2016 as plain "CSV" (ENV-7) | Import | 5 names identical to the source cells, code point by code point | API + MAN | P1 |
| TC-245 | AC4 | data_entry | `csv-8-mixed.csv` rows 2–9 as in the AC | Import | Saved 2 (rows 2, 8); Rejected 6: row 3 `import.name_required`, 4 `import.unknown_category`, 5 `import.unknown_status`, 6 `import.invalid_latitude`, 7 `import.outside_province`, 9 `import.outside_province` | API + E2E | P1 |
| TC-246 | AC5 | data_entry | Row with `٢٦٫٤٢٠٧` / `٥٠٫٠٨٨٨` | Import | Saved at 26.420700, 50.088800 | API | P1 |
| TC-247 | AC6 | data_entry | Rows with statuses `يحتاج إلى صيانة`, `Needs maintenance`, `needs_maintenance`; categories `الأشجار`, `Trees` | Import | All accepted; both categories match Trees | API | P2 |
| TC-248 | AC7 | data_entry | `csv-10000.csv` | Import | Accepted (rows processed; report produced) | API | P1 |
| TC-249 | AC7 | data_entry | `csv-10001.csv`, `csv-10485761-bytes.csv`, `csv-no-latitude.csv`, `csv-header-only.csv`, `csv-semicolon.csv` | Import each | Whole file REFUSED(413 or 422 [ARCH], `msg.import_file_invalid`) with the reason; asset count unchanged | API | P1 |
| TC-250 | AC8 | data_entry | `csv-structure.csv`: columns reordered, extra `remarks`, a blank line, notes `"a, b"` and a quoted line break, values with leading/trailing spaces | Import | Read by header name; extra column and blank line ignored; notes stored with comma and line break; values trimmed | API | P2 |
| TC-251 | AC8 | data_entry | `csv-semicolon.csv` | Import in UI | Refused with a message explaining how to save as CSV (comma) | E2E | P2 |
| TC-252 | AC9 | data_entry | Row named `<img src=x onerror=alert(1)>` | Import; view report, list, history (admin) | Saved; literal text in all 3; no script | E2E | P1 |
| TC-253 | AC10 | data_entry | After TC-242 | Open history of each saved asset (admin) | "Created by import" with `de1` and the time | API | P2 |
| TC-254 | AC11 | viewer | — | `viewer1` menu; `POST /api/imports` with a valid file; logged out | No Import item; FORBIDDEN, no assets created; 401 | E2E + API | P1 |
| TC-255 | AC12 | data_entry | — | AC-UI for the upload screen | Checklist passes | E2E | P2 |

### US-035 · Skip exact duplicates and flag nearby rows in an import (Must)

Setup: `GA-000010` "Street light A", Street lights, at P. One CSV per case (`csv-dup-*.csv`).

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-256 | AC1 | data_entry | Row Street lights, P, `Street light A` | Import | Not saved; `import.duplicate` with `GA-000010` | API | P1 |
| TC-257 | AC2 | data_entry | Same row, name `street light a`, status Out of service, other notes | Import | Duplicate | API | P1 |
| TC-258 | AC3 | data_entry | Existing `أشجار الحديقة` Trees at Al Khobar; row `اشجار الحديقة`, Trees, Al Khobar | Import | Duplicate | API | P1 |
| TC-259 | AC4 | data_entry | Existing `عمود 12` Street lights at Dhahran; row `عمود  ١٢ ` | Import | Duplicate | API | P1 |
| TC-260 | AC5 | data_entry | Rows at latitude `26.4207004` and (new file) `26.4207005`, longitude 50.088800, `Street light A` | Import each | First → Duplicate; second → saved (26.420701), `import.saved_nearby` with `GA-000010` | API | P1 |
| TC-261 | AC6 | data_entry | Row Street lights at N-05, `Street light B` | Import | Saved; `import.saved_nearby` with `GA-000010` | API | P1 |
| TC-262 | AC7 | data_entry | Row Trees at P, `Street light A` | Import | Saved, no flag | API | P1 |
| TC-263 | AC8 | data_entry | `GA-000010` soft-deleted; row Street lights, P, `Street light A` | Import | Saved, no flag | API | P1 |
| TC-264 | AC9 | data_entry | Rows 2 and 3 identical and valid (new place) | Import | Row 2 saved; row 3 Duplicate of row 2's new asset number | API | P1 |
| TC-265 | AC10 | data_entry | Row 2 Trees Dhahran `Tree 1`; row 3 Trees D-04 (3.989 m) `Tree 2`; no other Trees near | Import | Both saved; row 3 `import.saved_nearby` with row 2's asset number | API | P1 |
| TC-266 | AC11 | data_entry | Row Street lights at N-12 | Import | Saved, no flag | API | P1 |

### US-049 · Import photos together with the CSV (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-267 | AC1 | data_entry | Row `photo_1 = pole12.jpg`, `photo_2 = pole12b.png`; both uploaded as images | Import | Asset saved with 2 photos, compressed like manual uploads (stored size < original for a large JPG) | API + E2E | P1 |
| TC-268 | AC2 | data_entry | Same files in one ZIP under `survey/` | Import | Same result | API | P1 |
| TC-269 | AC3 | data_entry | Row `photo_1 = missing.jpg`, file absent; 2 other valid rows | Import | Row rejected `import.photo_missing`, nothing of it saved; other 2 rows saved | API | P1 |
| TC-270 | AC4 | data_entry | `pic.gif` uploaded; JPG 10,485,761 bytes; JPG 10,485,760 bytes | Import (3 rows) | `import.photo_type`; `import.photo_size`; 10,485,760 accepted | API | P1 |
| TC-271 | AC5 | data_entry | Row with no photo names | Import | Saved, `import.no_photo` | API | P2 |
| TC-272 | AC6 | data_entry | `photo_1 = POLE12.JPG` + uploaded `pole12.jpg`; 2 rows naming the same file; 1 uploaded photo named by no row | Import | Matched case-insensitively; each of the 2 assets has its own stored copy (different file names, deleting one asset's photo leaves the other); report counts 1 unused photo | API | P2 |
| TC-273 | AC7 | data_entry | Upload total exactly 500 MB (524,288,000 bytes); total 524,288,001 bytes | Import each | First accepted; second whole import REFUSED(413 [ARCH], `msg.import_file_invalid`), nothing saved | API | P2 |
| TC-274 | AC8 | data_entry, de2 | `de2` (Al Olaya); rows at Al Khobar and at Riyadh, each naming valid photos | Import | Al Khobar → `import.outside_districts`, Riyadh → `import.outside_province`; no photo files stored for those rows (photo folder file count unchanged) | API | P1 |
| TC-275 | AC9 | data_entry | — | AC-UI for the photo upload part of the import screen | Checklist passes | E2E | P2 |

### US-050 · See import progress and the import report (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-276 | AC1 | data_entry | File giving Saved 3, Saved – nearby 1, Duplicate 1, Rejected 2 | Import; open report in AR and EN | 4 counts shown; the 4 non-plain rows listed with row number (header = row 1), result and reason in UI language | E2E + API | P1 |
| TC-277 | AC2 | data_entry | `csv-10000.csv` | Import in the UI | Progress state shown until finished, no HTTP or UI timeout; then the report; duration recorded (target per Phase 03) | E2E + PERF | P2 |
| TC-278 | AC3 | data_entry | Large upload; abort the request at ~50 % (`page.route` abort / offline) | Import | Nothing saved; `msg.upload_failed` | E2E | P2 |
| TC-279 | AC4 | data_entry, admin | `de1` ran an import | `de1`, `admin1`, `de2` open its report (UI and `GET /api/imports/{id}`) | `de1` and `admin1` 200; `de2` 403 | API + E2E | P1 |
| TC-280 | AC5 | viewer | — | `viewer1` `GET /api/imports/{id}`; logged out | FORBIDDEN; 401 | API | P1 |
| TC-281 | AC6 | data_entry | ENV-1 | AC-UI for progress and report | Checklist passes; row list stacks on the phone | E2E | P2 |

### US-036 · Download the import report (Should)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-282 | AC1 | data_entry | Import with 2 rejected rows | Download the report | CSV starting with BOM `EF BB BF`; columns row number, result, reason, asset number; every row listed; saved rows have their asset number | API | P3 |
| TC-283 | AC2 | data_entry | ENV-7 | Double-click the downloaded file in Excel 2016 | Arabic reasons show as Arabic letters | MAN | P3 |
| TC-284 | AC3 | data_entry | Rejected rows named `=HYPERLINK("x")`, `+1`, `-1`, `@SUM(A1)` | Download | Those cells start with `'` | API | P1 |
| TC-285 | AC4 | all | `de1`'s report | `de1`, `admin1`, `de2`, `viewer1` `GET /api/imports/{id}/report.csv`; logged out | `de1`, `admin1` 200; `de2` 403; `viewer1` FORBIDDEN; 401 | API | P1 |
| TC-286 | AC5 | data_entry | — | AC-UI for the download action | Checklist passes | E2E | P3 |

---

## EP-08 · Geofencing

Boundary fixture loaded (plan §5.4); entry check TC-420 passed.

### US-037 · Turn geofencing on for a Data Entry user and assign districts (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-287 | AC1 | admin | `de2` Data Entry, Off | Turn On with Al Olaya and Al Malaz; save | Users list: geofencing On; account shows both districts; `user_district` has 2 rows | E2E + API | P1 |
| TC-288 | AC2 | admin | — | Turn On with no district; save (UI and `PUT /api/users/{de2}`) | `msg.select_district`; nothing saved (still Off) | API + E2E | P1 |
| TC-289 | AC3 | admin | `de2` On (Al Olaya) | Turn Off; `de2` saves at Al Khobar | Saved | API + E2E | P1 |
| TC-290 | AC4 | admin | `admin2`, `viewer1` accounts | Open each account; `PUT /api/users/{id}` with `geofence_on=true` + a district on each | No geofencing option; API refused (not 2xx; code per Q-056), `user_district` empty, `geofence_on` false | E2E + API | P1 |
| TC-291 | AC5 | admin | Fixture loaded; then `boundary` table emptied | Open the district picker | Lists loaded districts in UI language; when empty: disabled with `msg.boundaries_unavailable` | E2E | P2 |
| TC-292 | AC6 | admin, data_entry | `de2` (Al Olaya) has Add form open at B-OL | `admin1` replaces Al Olaya with Al Malaz; `de2` saves | REFUSED(403 [ARCH], `msg.geofence_blocked`) | E2E + API | P1 |
| TC-293 | AC7 | data_entry, viewer | — | `de1`, `viewer1` send `PUT /api/users/{de2}` with geofence and district changes; logged out | FORBIDDEN ×2; 401; `de2` settings unchanged | API | P1 |
| TC-294 | AC8 | admin | — | AC-UI for the geofencing section (toggle + multi-select) | Checklist passes | E2E | P2 |

### US-038 · Block a geofenced user from adding outside their districts (Must)

Setup: `de2` On, districts Al Olaya and Al Malaz.

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-295 | AC1 | data_entry | — | `de2` adds at B-OL | Saved | API + E2E | P1 |
| TC-296 | AC2 | data_entry | — | `de2` adds at B-OLv | Saved (border counts as inside) | DB + API | P1 |
| TC-297 | AC2 | data_entry | — | `de2` adds at B-SH | Saved | DB + API | P1 |
| TC-298 | AC3 | data_entry | — | `de2` adds at B-MZ | Saved (second district) | API | P1 |
| TC-299 | AC4 | data_entry | — | `de2` adds at Al Khobar (UI, AR and EN) | `msg.geofence_blocked` naming "Al Olaya, Al Malaz" / "العليا، الملز"; no Save anyway option | E2E | P1 |
| TC-300 | AC5 | data_entry | — | `de2` adds at B-OLout | `msg.geofence_blocked` | API | P1 |
| TC-301 | AC6 | data_entry | — | `de2` `POST /api/assets` at Al Khobar | REFUSED(403, `msg.geofence_blocked`) | API | P1 |
| TC-302 | AC7 | data_entry | — | Same with `confirmNearby=true` | REFUSED(403, `msg.geofence_blocked`) | API [ARCH] | P1 |
| TC-303 | AC8 | admin, data_entry | — | `admin1` saves at Al Khobar; `de1` (Off) saves at Al Khobar (different categories) | Both saved | API | P1 |
| TC-304 | AC9 | data_entry | — | `de2` adds at Riyadh | REFUSED(422, `msg.outside_province`) (province checked first, not `msg.geofence_blocked`) | API | P1 |
| TC-305 | AC10 | all | `boundary` districts emptied | `de2` saves at B-OL; `admin1` and `de1` save at P | `de2` refused `msg.boundaries_unavailable` (code per Q-056); `admin1`, `de1` saved | API | P1 |
| TC-306 | AC11 | data_entry | — | AC-UI for the blocked message | Checklist passes; district names separated with Arabic comma `،` in Arabic | E2E | P2 |

### US-039 · Block a geofenced user from editing or moving outside their districts (Must)

Setup: `de2` On, district Al Olaya only. `GA-000020` at B-OL, `GA-000030` at Al Khobar.

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-307 | AC1 | data_entry | — | `de2` changes `GA-000020` status | Saved | API + E2E | P1 |
| TC-308 | AC2 | data_entry | — | `de2` moves `GA-000020` to B-OLv | Saved | API | P1 |
| TC-309 | AC3 | data_entry | — | `de2` moves `GA-000020` to Al Khobar | REFUSED(403, `msg.geofence_blocked`); still at B-OL | API + E2E | P1 |
| TC-310 | AC4 | data_entry | — | `de2` finds `GA-000030` in list, map, details | Visible in all 3; no Edit action | E2E | P1 |
| TC-311 | AC5 | data_entry | — | `de2` `PUT` status change on `GA-000030` | REFUSED(403, `msg.geofence_blocked`) | API | P1 |
| TC-312 | AC6 | data_entry | — | `de2` `PUT` `GA-000030` with location B-OL | 403; still at Al Khobar | API | P1 |
| TC-313 | AC7 | data_entry | `boundary` districts emptied | `de2` edits `GA-000020` | Refused `msg.boundaries_unavailable` | API | P1 |
| TC-314 | AC8 | data_entry | — | AC-UI for the blocked message on edit | Checklist passes | E2E | P2 |
| TC-315 | AC5 (D-036, photos) | data_entry | `GA-000030` with 1 photo | `de2` `POST /api/assets/{GA-000030}/photos` and `DELETE …/photos/{id}` | Both 403 `msg.geofence_blocked`; photos unchanged (a photo change is an edit, D-036) | API [ARCH] | P1 |

### US-040 · Apply geofencing to CSV import (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-316 | AC1 | data_entry | `de2` (Al Olaya); `csv-geofence.csv`: B-OL, P, B-OLv, Al Khobar (different names, ≥ 15 m apart or different categories) | `de2` imports | 3 saved; Al Khobar row `import.outside_districts` | API | P1 |
| TC-317 | AC2 | admin | Same file, reset DB | `admin1` imports | 4 saved | API | P1 |
| TC-318 | AC3 | data_entry | Row at Riyadh | `de2` imports | Reason `import.outside_province` | API | P1 |
| TC-319 | AC4 | data_entry | — | AC-UI for the outside-districts reason in the report | Checklist passes | E2E | P2 |

### US-041 · See my assigned districts on the map while adding (Could)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-320 | AC1 | data_entry | `de2` with Al Olaya and Al Malaz | Open Add asset | Both outlined with names | E2E | P3 |
| TC-321 | AC2 | data_entry, admin | — | `de1` and `admin1` open Add asset | No district outline by default | E2E | P3 |
| TC-322 | AC3 | data_entry | ENV-1 | AC-UI: outlines and names in Arabic at 360 px | Readable | E2E | P3 |

---

## EP-09 · Asset history and deleted assets

### US-042 · Record every change to an asset (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-323 | AC1 | data_entry | — | `de1` creates `GA-000040` | Exactly 1 entry "Created", `de1`, time, all initial values | API | P1 |
| TC-324 | AC2 | data_entry | `GA-000040` `Tree 1`, Good condition | One save: name → `Tree 01`, status → Out of service | 1 entry listing both fields old → new | API | P1 |
| TC-325 | AC3 | data_entry | `GA-000040` with 2 photos | Add one, remove another, save | Entry records "Photo added" and "Photo removed" | API | P2 |
| TC-326 | AC4 | data_entry | — | Save with no change | No new entry; Last edited by/on unchanged | API | P2 |
| TC-327 | AC5 | data_entry | Nearby warning listing `GA-000010` | Save anyway | Entry includes "Nearby warning confirmed: GA-000010" | API | P1 |
| TC-328 | AC6 | admin | — | `admin1` deletes, later restores `GA-000040` | Entries "Deleted" and "Restored" with `admin1` and times | API | P1 |
| TC-329 | AC7 | all | — | Trigger: 403 (viewer write), outside province, geofence block, validation error, edit conflict | History row count unchanged after each | API | P1 |
| TC-330 | AC8 | all | — | Each role and logged out send `PUT`, `PATCH`, `DELETE` to `/api/assets/{id}/history` (and `/history/{entryId}` if it exists) | None 2xx; history row count unchanged; DB check: app role has no UPDATE/DELETE grant on `asset_history` | API + DB | P1 |

### US-043 · View an asset's change history (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-331 | AC1 | admin | `GA-000040` with 3 entries | Open History from details | 3 entries newest first; date and time Hijri + Gregorian (Riyadh); full name; action; fields old → new | E2E | P1 |
| TC-332 | AC2 | admin | Status and category changes | View in AR and EN | Old/new shown as labels/names in UI language, not keys | E2E | P2 |
| TC-333 | AC3 | admin | Name changed to `<b>x</b>` | View | Literal text | E2E | P1 |
| TC-334 | AC4 | data_entry, viewer | — | Details as `de1`, `viewer1`; `GET /api/assets/{id}/history`; logged out | No History action; FORBIDDEN; 401 | E2E + API | P1 |
| TC-335 | AC5 | admin | ENV-1 | AC-UI for the history screen | Entries stack on the phone; checklist passes | E2E | P2 |

### US-044 · View deleted assets (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-336 | AC1 | admin | `GA-000010`, `GA-000011` deleted | Open Deleted assets | Both with number, name, category, status, deleted by, deleted on (Hijri + Gregorian) | E2E | P1 |
| TC-337 | AC2 | admin | — | Search `GA-000011` | Only `GA-000011` | E2E | P2 |
| TC-338 | AC3 | admin | None deleted | Open | `msg.no_deleted_assets` | E2E | P2 |
| TC-339 | AC4 | data_entry, viewer | — | Menu; URL; `GET /api/assets/deleted`; logged out | No item; no-permission page; FORBIDDEN; 401 | E2E + API | P1 |
| TC-340 | AC5 | admin | — | AC-UI for Deleted assets | Checklist passes | E2E | P2 |

### US-045 · Restore a deleted asset (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-341 | AC1 | admin | `GA-000010` deleted (record values captured before delete) | Restore and confirm | Back in list, search, map, dashboard counts and nearby checks (new Street lights at N-09 now warns); same number, registration date, Created by, Last edited by/on, photos, data | E2E + API | P1 |
| TC-342 | AC2 | admin | After TC-341 | Open history | "Restored" by `admin1` after "Deleted" | API | P1 |
| TC-343 | AC3 | admin | `GA-000010` deleted | Restore → Cancel | Still deleted | E2E | P2 |
| TC-344 | AC4 | admin | `GA-000010` deleted; new Street lights saved at N-01 | Restore `GA-000010` | No nearby warning (no 409); restored as it was (A-03) | API | P2 |
| TC-345 | AC5 | data_entry, viewer | — | `de1`, `viewer1` `POST /api/assets/{id}/restore`; logged out | FORBIDDEN ×2; 401; still deleted | API | P1 |
| TC-346 | AC6 | admin | — | AC-UI for the restore dialog | Checklist passes | E2E | P2 |

---

## EP-10 · Language and layout

### US-046 · Switch between Arabic and English (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-347 | AC1 | — | New browser context, no cookies, browser language `en-US` | Open the app | Login in Arabic, `<html lang="ar" dir="rtl">` | E2E | P1 |
| TC-348 | AC2 | data_entry | Add form half-filled | Switch to English | Screen redrawn in English, `dir="ltr"`; typed values kept | E2E | P2 |
| TC-349 | AC3 | viewer | `viewer1` chooses English, logs out | Log in from a new context (another device) | UI in English | E2E | P2 |
| TC-350 | AC4 | viewer | Categories, asset `Light Pole 12`, asset `عمود ١٢` | View in both languages | Category names follow language; asset names as entered in both | E2E | P2 |
| TC-351 | AC5 | all | — | Run the key-parity unit test; crawl every screen in both languages and scan visible text for the pattern `^[a-z_]+(\.[a-z_]+)+$` | Test passes; no raw key on any screen | UNIT + E2E | P1 |
| TC-352 | AC6 | viewer | — | `viewer1` `PUT /api/auth/me/language` with `en`; then with `{language:"en", role:"admin", user_id:<admin1 id>}` | 200; only `viewer1`'s language changes; role and other users unchanged | API [ARCH] | P1 |
| TC-353 | AC7 | all | — | AC-UI: the language switch is visible and works on every screen of the inventory (plan §12) | Present on every screen; switch keeps the current screen | E2E | P2 |

### US-047 · Show numbers in the digits of the chosen language (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-354 | AC1 | viewer | — | In Arabic view list total, asset number, coordinates, nearby distance, dates, dashboard; then English | Arabic: only Arabic-Indic digits (regex `[0-9]` finds none in those values); English: Western | E2E | P1 |
| TC-355 | AC2 | data_entry | — | Type `١٥` and `15` in coordinate fields, nearby distance, search box, date filter | Both forms accepted; stored/searched as `15` | E2E + API | P1 |
| TC-356 | AC3 | all | — | Inspect API JSON, report CSV, Excel template, URLs (`/assets/GA-000123`) while the UI is Arabic | Only Western digits | API | P1 |
| TC-357 | AC4 | viewer | Arabic sentence containing `GA-000123` and coordinates (details, nearby dialog, delete dialog) | View | Displayed LTR, not reordered | E2E | P2 |

### US-048 · Show dates in Hijri and Gregorian (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-358 | AC1 | viewer | Asset registered 2026-12-10 12:00 Riyadh | View details in AR and EN | `١ رجب ١٤٤٨ هـ — ١٠ ديسمبر ٢٠٢٦`; `1 Rajab 1448 AH — 10 December 2026` | E2E | P1 |
| TC-359 | AC2 | viewer | Browser `timezone_id="UTC"` | View the same asset | Same strings as TC-358 | E2E | P1 |
| TC-360 | AC3 | — | — | `GET /api/assets/{id}`; DB column type | Timestamp with offset in API (ISO 8601 with `Z` or `+03:00`); column `timestamptz` | API + DB | P2 |
| TC-361 | AC4 | viewer | Cells marked "short date" in the approved Phase 02 design (pending) | Hover; tap on ENV-2 | Gregorian in the cell; Hijri in tooltip on hover and on tap | E2E | P2 |

---

## EP-11 · Operations

### US-051 · Back up the data every night (Must)

| TC | AC | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-362 | AC1 | operator | Backup folder configured (test: a temp folder; production example `D:\GeoAssets-backup`); time "in 2 minutes" | Wait for the time | New dated backup with a DB dump and every photo file (count = files in `data/photos/`) | MAN | P1 |
| TC-363 | AC2 | operator | 7 backups present | Trigger an 8th | Oldest removed; 7 remain | MAN | P2 |
| TC-364 | AC3 | operator | Backup with 3 assets, 3 photos, users, categories, history | Follow the documented restore on a clean install | 3 assets, photos, users, categories and history back (compare API dumps before/after) | MAN | P1 |
| TC-365 | AC4 | operator | Folder removed; then disk full simulated (read-only folder) | Let the backup run; next schedule | Failure written to the application log with time and reason; next run attempted | MAN | P2 |
| TC-366 | AC5 | — | Phase 06 guide | Read the restore step | Arabic and English; ≤ 1 page | MAN | P2 |

---

## Permission matrix through the API (all routes of `architecture.md` §6) **[ARCH]**

Run by QA with `tools/qa/api_permissions.py` (and by the Developer in Vitest, ST-009). One TC per route and method; each cell is one call.
Legend: **OK** = 2xx and the change is made (writes) or data returned (reads) · **403** = FORBIDDEN: 403, `msg.forbidden` (or `msg.geofence_blocked` where stated) in the user's language, table and `asset_history` row counts unchanged · **401** = not logged in, nothing changed · **404** = not found.
Roles: `admin1`, `de1` (Data Entry, geofencing Off), `viewer1`, logged out. Extra `de2` checks in Notes. Source of each expected cell: `role-permissions` matrix and D-004, D-014, D-028, D-029, D-030, D-036, A-01.
Each row is P1. Level: API. Stories: US-003 AC1–AC5 plus the permission AC of the story in Notes.

| TC | Method and route | admin1 | de1 | viewer1 | Logged out | Notes / story |
|---|---|---|---|---|---|---|
| TC-367 | `POST /api/auth/login` | OK | OK | OK | OK (public) | Wrong password → `msg.login_failed` (US-001) |
| TC-368 | `POST /api/auth/logout` | OK | OK | OK | 401 | US-002 |
| TC-369 | `GET /api/auth/me` | OK | OK | OK | 401 | Response has no password/hash field (TC-404) |
| TC-370 | `PUT /api/auth/me/language` | OK (own) | OK (own) | OK (own) | 401 | Extra fields ignored (TC-352, US-046 AC6) |
| TC-371 | `GET /api/users` | OK | 403 | 403 | 401 | US-003 AC3, US-004 |
| TC-372 | `POST /api/users` | OK | 403 | 403 | 401 | US-004 AC8 |
| TC-373 | `PUT /api/users/:id` (role) | OK | 403 | 403 | 401 | US-005 AC4 |
| TC-374 | `PUT /api/users/:id` (active false/true) | OK | 403 | 403 | 401 | US-007 AC6 |
| TC-375 | `PUT /api/users/:id` (geofence, districts) | OK (Data Entry target only) | 403 | 403 | 401 | US-037 AC4, AC7; admin/Viewer target refused (TC-290) |
| TC-376 | `POST /api/users/:id/password` | OK | 403 | 403 | 401 | US-006 AC4 |
| TC-377 | `GET /api/categories` | OK | OK | OK | 401 | Read allowed for filters (US-028 AC3) |
| TC-378 | `POST /api/categories` | OK | OK | 403 | 401 | US-029 AC7 |
| TC-379 | `PUT /api/categories/:id` | OK | OK | 403 | 401 | US-030 AC5 |
| TC-380 | `DELETE /api/categories/:id` (unused) | OK | OK | 403 | 401 | US-031 AC4 |
| TC-381 | `GET /api/assets` | OK | OK | OK | 401 | Deleted excluded for all (US-018 AC2) |
| TC-382 | `GET /api/assets/map` | OK | OK | OK | 401 | Deleted excluded (US-024 AC4) |
| TC-383 | `GET /api/assets/:id` (not deleted / deleted) | OK / OK (marked deleted) | OK / 404 | OK / 404 | 401 | US-023 AC4 |
| TC-384 | `POST /api/assets` | OK | OK | 403 | 401 | US-009 AC10; `de2` outside districts → 403 `msg.geofence_blocked` (US-038) |
| TC-385 | `PUT /api/assets/:id` | OK | OK | 403 | 401 | US-014 AC11; `de2` on an outside asset → 403 (US-039) |
| TC-386 | `PATCH /api/assets/:id` | not 2xx | not 2xx | not 2xx | 401 | Route not in §6; must change nothing (Q-056) |
| TC-387 | `DELETE /api/assets/:id` | OK | 403 | 403 | 401 | US-003 AC2, US-015 AC6 |
| TC-388 | `POST /api/assets/:id/restore` | OK | 403 | 403 | 401 | US-045 AC5 |
| TC-389 | `GET /api/assets/deleted` | OK | 403 | 403 | 401 | US-044 AC4; must not be matched as `:id` |
| TC-390 | `GET /api/assets/:id/history` | OK | 403 | 403 | 401 | US-043 AC4 |
| TC-391 | `PUT`, `PATCH`, `DELETE /api/assets/:id/history` | not 2xx | not 2xx | not 2xx | 401 | US-042 AC8, NFR-009 |
| TC-392 | `POST /api/assets/:id/photos` | OK | OK | 403 | 401 | US-012 AC9; `de2` on outside asset → 403 (TC-315) |
| TC-393 | `DELETE /api/assets/:id/photos/:photoId` | OK | OK | 403 | 401 | US-012 AC9; asset keeps ≥ 1 photo rule (US-014 AC6) |
| TC-394 | `GET /api/photos/:file` (visible asset) | OK | OK | OK | 401 | US-012 AC9 |
| TC-395 | `GET /api/photos/:file` (soft-deleted asset) | OK | 404 | 404 | 401 | US-015 AC5 |
| TC-396 | `GET /api/imports/template.xlsx` | OK | OK | 403 | 401 | US-033 AC6 |
| TC-397 | `POST /api/imports` | OK | OK | 403 | 401 | US-034 AC11; no asset created on 403 |
| TC-398 | `GET /api/imports/:id` (`de1`'s import) | OK | OK (owner) | 403 | 401 | US-050 AC4–AC5; `de2` → 403 (A-01) |
| TC-399 | `GET /api/imports/:id/report.csv` (`de1`'s import) | OK | OK (owner) | 403 | 401 | US-036 AC4; `de2` → 403 |
| TC-400 | `GET /api/boundaries?layer=district` | OK | OK | OK | 401 | Names for pickers and filters (US-021) |
| TC-401 | `POST /api/boundaries/refresh` | OK | 403 | 403 | 401 | Admin command (architecture §9) |
| TC-402 | `GET /api/dashboard` | OK | 403 | 403 | 401 | US-032 AC6 |

Matrix size: 36 TCs; 144 role cells (4 per row) plus 8 `de2` checks (TC-384, 385, 392, 398, 399, and the geofence/admin-target cases in TC-375).

---

## Cross-cutting cases (NFRs, security, operations)

| TC | Requirement | Role | Preconditions / data | Steps | Expected | Level | Pri |
|---|---|---|---|---|---|---|---|
| TC-403 | NFR-007 (cookie) | all | App over HTTPS (Caddy) and over `http://localhost` | Log in; inspect `Set-Cookie` | `HttpOnly`; `SameSite=Lax` or `Strict` (NFR-007 says Lax, architecture says Strict: either passes); `Secure` over HTTPS | API | P1 |
| TC-404 | NFR-007 (hash) | admin | — | Call every route that returns user data (`/auth/me`, `/users`, create/update user, login) | No field named or containing `password`, `hash`, `salt`; no argon2 string (`$argon2`) anywhere in the body | API | P1 |
| TC-405 | NFR-007 (SQL) | viewer | — | Send `' OR 1=1--`, `1;DROP TABLE asset`, `%27`, very long strings (10,000 chars) in `q`, `category`, `status`, `district`, `municipality`, `from`, `to`, `page` | 200 with 0 results or 400/422; never 500; no SQL error text in the body; asset count unchanged | API | P1 |
| TC-406 | NFR-012 | all | HAR over a full session (login, list, details, map with layers, add asset, import, dashboard) | List hosts of all requests | Fonts, scripts, styles and `@arcgis/core` assets come from the app origin; external hosts only Esri basemap services and the BO map service host | E2E | P1 |
| TC-407 | NFR-008 | all | Same HAR as TC-406 | Search external request URLs, headers and bodies for asset numbers, asset names, usernames, coordinates of saved assets | None found; `Referer` of external requests = origin only | E2E | P1 |
| TC-408 | NFR-004 | data_entry | ENV-5 Chrome and Edge (2 versions each) | Smoke: log in, add asset with 1 photo, open the map, search, switch language | All 5 steps pass on each browser/version | E2E/MAN | P1 |
| TC-409 | NFR-004, NFR-003 | data_entry | ENV-6 iPhone Safari | Same smoke; rotate to landscape once | Pass; landscape doesn't break (D-058) | MAN | P1 |
| TC-410 | NFR-004, NFR-003 | data_entry | ENV-6 Android Chrome | Same as TC-409 | Pass | MAN | P1 |
| TC-411 | NFR-006 (search) | viewer | 10,000 seed, ENV-8 | Search `GA-005000` and a common Arabic name; time submit → results rendered (5 runs each) | Median ≤ 2 s | PERF | P1 |
| TC-412 | NFR-005 (A-04) | mixed | 10,000 seed; 20 Playwright contexts (12 viewers, 6 data entry, 2 admins) for 10 min: list, search, map, details, save | Measure response times and errors | No 5xx; no failed save; list/search/dashboard ≤ 2 s and map ≤ 3 s at the 90th percentile | PERF | P2 |
| TC-413 | NFR-005 (50 users) | admin | Users `u03`…`u50` created | Open Users; log in as 3 of them | 50 accounts listed (paging allowed); logins work | API + E2E | P2 |
| TC-414 | NFR-006 (phone map, NM-04) | viewer | ENV-6 Android phone, 10,000 seed | Open the map; time to clusters | **Measured and reported only** (no target defined; Phase 03 left it open) | MAN | P2 |
| TC-415 | NFR-014 | viewer | One asset per status | Screenshot list, details, map, dashboard; convert to greyscale | Each status still distinguishable by text or shape | E2E | P2 |
| TC-416 | NFR-015 | each role | Home screen | Count taps to: add asset, search, open map, import, dashboard | ≤ 2 for each task the role has | E2E | P2 |
| TC-417 | NFR-001, RC-10 | all | Server stopped (`page.route` → 500) and network offline; slow network (2 s delay) | Open list, map, details, dashboard, import, users in AR and EN | Error and loading states are translated, no raw keys, no stack traces; empty states translated | E2E | P2 |
| TC-418 | `bilingual-rtl` (logical CSS) | — | Built CSS of `web/` | Static scan for `margin-left/right`, `padding-left/right`, `left:`/`right:`, `text-align: left/right`, `float: left/right` in layout rules | None, except documented exceptions inside the map wrapper (the map isn't mirrored) | UNIT (script) | P2 |
| TC-419 | NFR-013, D-066 (7) | admin | Fresh install, internet available | Run `npm run boundaries:load`; query `boundary` | Province 12 from the service + Al-Baha (13 shown); municipalities 23; sub-municipalities 13; districts 439 minus features without code/name (count logged = service count − skipped); every geometry `ST_IsValid`; Eastern Province (code 105) covers P | DB | P1 |
| TC-420 | D-032 (5), test data | — | Fixture and loaded province polygon | `ST_Covers` for B-OL, B-MZ, B-OLv, B-SH (both districts), B-OLout (none), B-PRv, the 100 m-outside point, CO-DMM, CO-KHB, TAR, P (Al Olaya) | Every point gives the value expected in `test-plan.md` §5; otherwise the point is fixed before the dependent TCs run | DB | P1 |
| TC-421 | BR-001, D-043 | admin | Assets up to `GA-000050`; delete `GA-000050` | Create a new asset | New number `GA-000051` or higher; `GA-000050` never reused | API | P2 |

---

## Counts

| Epic | Stories | ACs | TCs | TC range |
|---|---|---|---|---|
| EP-01 Authentication and users | 8 | 51 | 55 | TC-001…TC-055 |
| EP-02 Asset registration and editing | 9 | 79 | 83 | TC-056…TC-138 |
| EP-03 List, search, filter, details | 6 | 41 | 42 | TC-139…TC-180 |
| EP-04 Interactive map | 4 | 24 | 24 | TC-181…TC-204 |
| EP-05 Categories | 4 | 23 | 23 | TC-205…TC-227 |
| EP-06 Dashboard | 1 | 7 | 7 | TC-228…TC-234 |
| EP-07 CSV import and Excel template | 6 | 50 | 52 | TC-235…TC-286 |
| EP-08 Geofencing | 5 | 34 | 36 | TC-287…TC-322 |
| EP-09 History and deleted assets | 4 | 24 | 24 | TC-323…TC-346 |
| EP-10 Language and layout | 3 | 15 | 15 | TC-347…TC-361 |
| EP-11 Operations | 1 | 5 | 5 | TC-362…TC-366 |
| Permission matrix (API) | all | — | 36 | TC-367…TC-402 |
| Cross-cutting | — | — | 19 | TC-403…TC-421 |
| **Total** | **51** | **353** | **421** | |
