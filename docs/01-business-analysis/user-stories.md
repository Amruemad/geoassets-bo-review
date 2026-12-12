# GeoAssets — Epics, User Stories and Acceptance Criteria

| Field | Value |
|---|---|
| Phase | 01 Business Analysis |
| Task | TASK-001 |
| Author | Business Analyst |
| Revision | 5 (release 1.1.0: amended US-001, US-024, US-025, US-026, US-032 with ACs added after the existing ones, each marked "(rev 5, CR-0x)" or "(rev 5, DEF-005)"; no new stories. Revision 4 ACs keep their wording unless marked as superseded.) |
| Status | Revision 5 DRAFT — behaviour signed off by the BO in D-094. Awaiting Lead review. Revision 4 APPROVED by BO 2026-12-11. |
| Sources | Revision 5: `docs/decisions/decision-log.md` D-091…D-095, `docs/tasks/TASK-022-cr-map-login-dashboard.md`, `docs/handoffs/HO-022-dev-to-lead.md`, `docs/06-release/user-guide-en.md`, `docs/tasks/inputs/TASK-025-i18n-diff-1.0.0-to-1.1.0.diff` |
| Date | 2026-12-10 |

Requirements (FR/NFR/BR) are in `requirements-spec.md`; terms and message texts in `glossary.md` (ACs cite message **keys**, and the glossary text is the expected result); the matrix in `traceability.md`.
Roles: `admin` = System Administrator, `data_entry` = Data Entry user, `viewer` = Viewer.
Priority (MoSCoW): Must = brief or BO decision that requires the feature; Should/Could carry a one-line reason. Deadline 2026-12-15 (D-022).

## Shared test data and conventions

Every count-based AC assumes **only the assets named in the AC exist** (plus the 3 seed categories), unless it says otherwise.

| Name | Value |
|---|---|
| Users | `admin1` (System Administrator), `admin2` (second admin, only where stated), `de1` (Data Entry, geofencing Off), `de2` (Data Entry, geofencing On, districts stated in the AC), `viewer1` (Viewer) |
| Point P (Dammam) | latitude 26.420700, longitude 50.088800 |
| Other Eastern Province points (inside) | Al Khobar 26.279400, 50.198000 · Dhahran 26.288600, 50.114000 |
| Coastal / island points (inside) | A point ≤ 100 m inland on the Dammam Corniche and on the Al Khobar Corniche, and one on Tarout Island. QA fixes their coordinates in the test-data file and checks them against imagery (D-032 point 5). |
| Points outside the Eastern Province | Riyadh 24.713600, 46.675300 · Jeddah 21.485800, 39.192500 · Manama 26.228500, 50.586000 · Doha 25.285400, 51.531000 · Kuwait City 29.375900, 47.977400 · Gulf water 27.000000, 51.000000 · swapped P (latitude 50.088800, longitude 26.420700) |
| Categories | أعمدة الإنارة / Street lights, الأشجار / Trees, اللوحات الإرشادية / Guide signs (10 m each, D-046) |
| **Distance** | PostGIS `ST_Distance(a::geography, b::geography)` (WGS84 spheroid) between **stored** 6-decimal coordinates (D-032 point 1) |
| **AC-UI** | "Given this screen or dialog in Arabic at 360 px and 375 px, Arabic at 1366 px and English at 1366 px, Then it passes the `bilingual-rtl` RTL review checklist (NFR-002, NFR-003)." |
| **AC-API** | "Given the forbidden role calls the endpoint directly (all HTTP methods it exposes), Then the response is `403`, nothing changes in the database and no history entry is written; logged out, the response is `401`." |
| **Refused** | "The response is not 2xx, nothing is saved, no history entry is written, and the message shown is the cited key." Exact status codes: Phase 03 API spec (TR-04). |

### Nearby test points (TR-01)

All points are due north of P (longitude 50.088800). Distances are computed as Δlatitude × 110,794.6 m/° (WGS84 meridian at 26.42° N); QA records the exact `ST_Distance` value in each TC. Every point is at least 2.8 cm from its limit, so the expected results don't depend on rounding.

| Point | Latitude | Distance from P | Used for |
|---|---|---|---|
| N-01 | 26.420708 | ≈ 0.886 m | 1 m category inside; "different category 1 m" |
| N-01x | 26.420710 | ≈ 1.108 m | 1 m category outside |
| N-03 | 26.420727 | ≈ 2.991 m | edits (US-014) |
| N-04 | 26.420736 | ≈ 3.989 m | in-file nearby (US-035) |
| N-05 | 26.420745 | ≈ 4.986 m | CSV nearby (US-035) |
| N-09 | 26.420789 | ≈ 9.861 m | "9.9 m" case |
| N-10 | 26.420790 | ≈ 9.972 m | last stored point **inside** 10 m |
| N-10x | 26.420791 | ≈ 10.082 m | first stored point **outside** 10 m |
| N-12 | 26.420808 | ≈ 11.966 m | outside 10 m |
| N-20 | 26.420880 | ≈ 19.943 m | inside 25 m |
| N-25 | 26.420925 | ≈ 24.929 m | inside 25 m |
| N-25x | 26.420926 | ≈ 25.040 m | outside 25 m |
| N-30 | 26.420971 | ≈ 30.025 m | outside 25 m; edits |
| N-100 | 26.421602 | ≈ 99.937 m | inside 100 m |
| N-100x | 26.421603 | ≈ 100.048 m | outside 100 m |

"Exactly at the distance" (inclusive, D-053) is tested at database level: a radius equal to the computed `ST_Distance` of a stored point includes that point (ST-033).

### Boundary test points (TR-02)

The sample district file is a project fixture built in Phase 04 (D-032 point 5) with these properties, so the ACs below are fixed. Its file name, version and the exact coordinates go in the test-data file.

| Point | Requirement on the fixture |
|---|---|
| B-OL | An interior point of العليا / Al Olaya. **P is inside Al Olaya.** |
| B-MZ | An interior point of الملز / Al Malaz. |
| B-OLv | A vertex of Al Olaya with ≤ 6 decimals (so it stays exactly on the border after storage). |
| B-SH | A vertex shared by Al Olaya and Al Malaz (on both borders). |
| B-OLout | A point 10 m outside the Al Olaya border, not in any district. |
| Al Khobar, Dhahran | Outside every sample district (but inside the Eastern Province). |
| B-PRv | A vertex of the fixture Eastern Province polygon with ≤ 6 decimals; a point 100 m outside it. |

The district names العليا / Al Olaya and الملز / Al Malaz are **fixture names** from the test fixture, not geometry from the map service. The fixture also contains one district with an empty English name (B-NE, Arabic name `حي الاختبار`) for the D-064 fallback test.

## Epics

| Epic | Name | Stories |
|---|---|---|
| EP-01 | Authentication and users | US-001 – US-008 |
| EP-02 | Asset registration and editing | US-009 – US-017 |
| EP-03 | Asset list, search, filter and details | US-018 – US-023 |
| EP-04 | Interactive map | US-024 – US-027 |
| EP-05 | Categories | US-028 – US-031 |
| EP-06 | Dashboard | US-032 |
| EP-07 | CSV import and Excel template | US-033 – US-036, US-049, US-050 |
| EP-08 | Geofencing | US-037 – US-041 |
| EP-09 | Asset history and deleted assets | US-042 – US-045 |
| EP-10 | Language and layout | US-046 – US-048, US-052 |
| EP-11 | Operations | US-051 |

---

## EP-01 · Authentication and users

### US-001 · Log in
Epic: EP-01 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-001, FR-003, FR-059, BR-011, BR-025 · Decision: D-003, D-004, D-047, D-056, D-091, D-092 (3)

**As a** user of any role
**I want** to log in with my username and password
**So that** only people with an account can see and change asset data

**Acceptance criteria**
- AC1 — Given active user `de1` with password `Field2026`, When they log in, Then they reach the home screen and the menu shows Assets, Map, Add asset, Import, Categories, and does not show Dashboard, Users or Deleted assets. `viewer1` sees Assets and Map only. `admin1` sees all of them, plus Dashboard, Users and Deleted assets.
- AC2 — Given `de1`, When they enter password `field2026` (wrong case), Then they stay on login and see `msg.login_failed`.
- AC3 — Given the username `nobody` doesn't exist, When it is submitted, Then `msg.login_failed` appears, the same as AC2.
- AC4 — Given a deactivated user (US-007) enters correct credentials, Then `msg.login_failed` appears and no session is created.
- AC5 — Given I am logged out, When I open `/assets/GA-000001`, Then I see login, and after a successful login I land on that asset's details.
- AC6 — Given the session settings are 8 h total and 60 min idle (the test environment may shorten them, FR-003), When requests are made every 30 min, Then a request at 7 h 59 min after login succeeds and one at 8 h 01 min returns `401` and the UI shows login (D-056).
- AC6b — Given `de1` is idle for 59 min, Then the next request succeeds; idle for 61 min, Then it returns `401`; if `de1` had an Add asset form half-filled, Then after logging in again the entered values are still in the form (D-056).
- AC7 — AC-UI for the login screen, including the language switch.
- AC8 — (rev 5, CR-04) Given a desktop window 1024 px wide or wider, When the login page opens, Then the login card is a column on the start side (right in Arabic, left in English) 42% of the page width, and a full-height image panel on the end side 58% wide shows the logo, the app name, the tagline (`login.tagline`: "اعرف أين يقع كل أصل." / "Know where every asset is.") and the credit (`login.credit`: "الصور © Esri" / "Imagery © Esri").
- AC9 — (rev 5, CR-04) Given a window from 768 px to 1023 px wide, When the login page opens, Then the image fills the page and the login card is centred over it. Given a phone below 768 px (for example 375 px wide), Then the form is shown alone with an image band above it, and the fields, buttons and messages are the same as AC1–AC4.
- AC10 — (rev 5, CR-04) Given the login page in light theme, When I switch to dark and back, Then the image stays the same and only the overlay changes. Given I open the login page, Then the only request the page makes to the server is the session check (`/api/auth/me`); no request carries asset data.

**Subtasks**: ST-001 login API, password hash check, session cookie · ST-002 login screen AR/EN · ST-003 redirect-after-login and session expiry setting

### US-002 · Log out
Epic: EP-01 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-002

**As a** user of any role
**I want** to log out
**So that** nobody else can use my session on a shared device

**Acceptance criteria**
- AC1 — Given `viewer1` is logged in, When they choose Log out, Then they see the login screen.
- AC2 — Given `viewer1` has logged out, When they press Back or reopen `/assets`, Then they see login, and `GET /api/assets` returns `401`.
- AC3 — AC-UI: Log out is reachable from every screen at 360 px.

**Subtasks**: ST-004 logout API (session invalidated) · ST-005 logout entry in the menu

### US-003 · Permissions are enforced on the server
Epic: EP-01 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-003, FR-004, NFR-007 · Decision: D-004, D-014, D-028, D-029, D-050

**As a** System Administrator
**I want** every action checked against the user's role on the server
**So that** nobody can get around the screens to change or see data they aren't allowed to

**Acceptance criteria**
- AC1 — Given `viewer1` sends `POST /api/assets` with a valid asset, Then `403`, no asset created, no history entry.
- AC2 — Given `de1` sends the delete request for `GA-000001`, Then `403` and `GA-000001` is still listed.
- AC3 — Given `de1` and `viewer1`, When each calls the users, dashboard, history and deleted-assets endpoints, Then each returns `403`.
- AC4 — Given `viewer1` types the URL of Add asset, Edit asset, Categories, Import, Users, Dashboard, History or Deleted assets, and `de1` types the URL of Users, Dashboard, History or Deleted assets, Then each shows the no-permission page (`msg.forbidden`) and no form or data.
- AC5 — Given no session, When any `/api/*` endpoint except login is called, Then `401`.
- AC6 — Given `viewer1` is logged in, Then no Add, Edit, Delete, Import, Categories, Users, Dashboard, History or Deleted assets button or menu item is shown (hidden, not greyed out).
- AC7 — Given `admin1` changes `de1` to Viewer (US-005), When `de1` sends their next `POST /api/assets`, Then `403`.
- AC8 — Given `viewer1`'s saved language is English, When a request is refused with `403`, Then the message is in English; with Arabic saved, in Arabic.
- AC9 — AC-UI for the no-permission page.

**Subtasks**: ST-006 role-check middleware from the permission matrix · ST-007 translated 401/403 in the user's language · ST-008 UI route guards and menu by role · ST-009 automated permission tests for every endpoint × role

### US-004 · Create a user account
Epic: EP-01 · Role: admin · Priority: Must
Traces to: FR-005, FR-006, BR-011, BR-025 · Decision: D-003, D-004, D-047

**As a** System Administrator
**I want** to create user accounts and give each one a role
**So that** each person gets exactly the access they need

**Acceptance criteria**
- AC1 — Given I am `admin1` on Users, When I create username `sara.k`, full name `Sara K`, role Data Entry user, password `Start2026`, Then `sara.k` appears with role Data Entry user, Active, geofencing Off, and can log in with `Start2026`.
- AC2 — Given `sara.k` exists, When I create `SARA.K`, Then `msg.username_taken` and no account is created.
- AC3 — Given username `ab` (2 characters) or `sara k` (space), Then `msg.username_rule`; `abc` (3) and a 30-character name are accepted; 31 characters is refused.
- AC4 — Given password `abcdefg` (7) or `abcdefgh` (no digit), Then `msg.password_rule` and no account is created; `abcdefg1` (8) is accepted.
- AC5 — Given role empty, Then `msg.required` on Role and no account is created.
- AC6 — Given role System Administrator or Viewer, Then no geofencing option appears; with Data Entry user it appears (US-037).
- AC7 — Given full name `<b>Sara</b>`, Then the Users list shows those literal characters (NFR-007).
- AC8 (permission) — Given `de1` or `viewer1`, Then Users is not in the menu; AC-API for `POST /api/users`.
- AC9 — AC-UI for the Users list and the Create user form.

**Subtasks**: ST-010 users table, create API with validation · ST-011 Users list screen · ST-012 Create user form AR/EN

### US-005 · Change a user's role
Epic: EP-01 · Role: admin · Priority: Must
Traces to: FR-007, BR-011, BR-025 · Decision: D-003, D-042, D-049

**As a** System Administrator
**I want** to change a user's role
**So that** access follows the person's current job

**Acceptance criteria**
- AC1 — Given `de1` is Data Entry, When I change the role to Viewer, Then the list shows Viewer and `de1`'s next write request returns `403`.
- AC2 — Given `de2` has geofencing On with Al Olaya, When I change the role to System Administrator, Then geofencing is Off and the districts are cleared; if changed back to Data Entry, geofencing is Off with no districts (D-049).
- AC3 — Given `admin1` is the only active System Administrator, When anyone tries to change `admin1`'s role, Then refused with `msg.last_admin` and the role stays; given `admin2` is also active, Then `admin1`'s role can be changed (D-042).
- AC4 (permission) — AC-API for the change-role endpoint (`de1`, `viewer1`).
- AC5 — AC-UI for the edit-user form.

**Subtasks**: ST-013 update-role API with last-admin protection and district clearing · ST-014 edit user form

### US-006 · Reset a user's password
Epic: EP-01 · Role: admin · Priority: Must
Traces to: FR-008, BR-025 · Decision: D-047

**As a** System Administrator
**I want** to set a new password for a user
**So that** a user who forgot their password can work again without email

**Acceptance criteria**
- AC1 — Given `viewer1`'s password is `View2026`, When I set it to `NewPass99`, Then `viewer1` can log in with `NewPass99` and not with `View2026`.
- AC2 — Given `short1` (6 characters), Then `msg.password_rule` and the password doesn't change.
- AC3 — Given `viewer1` is logged in on a phone, When I reset their password, Then their next request on that phone returns `401`.
- AC4 (permission) — AC-API for the reset endpoint (`de1`, `viewer1`).
- AC5 — AC-UI for the reset dialog.

**Subtasks**: ST-015 reset-password API (ends sessions, clears lock) · ST-016 reset dialog AR/EN

### US-007 · Deactivate and reactivate a user
Epic: EP-01 · Role: admin · Priority: Must (D-065)
Traces to: FR-009, BR-025 · Decision: D-042

**As a** System Administrator
**I want** to deactivate an account instead of deleting it
**So that** a person who leaves loses access while the history still shows their name

**Acceptance criteria**
- AC1 — Given `de1` is Active, When I deactivate them, Then the list shows Deactivated and `de1` can't log in (US-001 AC4).
- AC2 — Given `de1` is logged in, When I deactivate them, Then their next request returns `401`.
- AC3 — Given `de1` is Deactivated, When I reactivate them, Then they can log in with their last password.
- AC4 — Given `admin1` is the only active System Administrator, Then there is no Deactivate action on `admin1`, and the API refuses it with `msg.last_admin`.
- AC5 — Given `de1` edited `GA-000001` before being deactivated, Then `GA-000001`'s history and its Last edited by still show `de1`'s full name.
- AC6 (permission) — AC-API for deactivate/reactivate (`de1`, `viewer1`).
- AC7 — AC-UI for the deactivate/reactivate confirmation.

**Subtasks**: ST-017 active flag, login check, session end · ST-018 deactivate/reactivate actions in Users list

### US-008 · Lock a username after repeated failed logins
Epic: EP-01 · Role: admin, data_entry, viewer · Priority: Must (D-065)
Traces to: FR-010, FR-001, NFR-007 · Decision: D-047

**As a** System Administrator
**I want** a username locked for a while after repeated wrong passwords
**So that** passwords can't be guessed by trying many times

**Acceptance criteria** (lock time may be shortened in the test environment)
- AC1 — Given 4 wrong passwords in a row for `de1`, When the 5th attempt is correct, Then `de1` logs in and the counter resets.
- AC2 — Given 5 wrong passwords in a row for `de1`, When the correct password is entered, Then refused with `msg.account_locked`.
- AC3 — Given `de1` was locked 14 min ago, Then a correct login is still refused; at 15 min 01 s, Then it succeeds.
- AC4 — Given `de1` is locked, When `admin1` resets `de1`'s password, Then `de1` can log in with the new password.
- AC5 — Given 5 wrong attempts for the non-existent `nobody`, When a 6th attempt is made, Then the response is the same `msg.account_locked` as for a locked real user (CG-10).

**Subtasks**: ST-019 failed-attempt counter per username (existing or not) and lock time · ST-020 locked message AR/EN

---

## EP-02 · Asset registration and editing

### US-009 · Add an asset
Epic: EP-02 · Role: admin, data_entry · Priority: Must
Traces to: FR-011, BR-001, BR-002, BR-020, BR-024, BR-026, BR-027, NFR-007 · Decision: D-004, D-043, D-044, D-045

**As a** Data Entry user
**I want** to register an asset with its name, category, status and notes
**So that** the organisation has a record of every field asset

**Acceptance criteria**
- AC1 — Given `de1` fills name `عمود ١٢ - شارع العليا`, Street lights, Good condition, location P, 1 photo, empty notes, and no Street lights asset exists within 10 m, When they save, Then the details show a new asset number `GA-` + 6 digits (e.g. `GA-000124`; Arabic `GA-٠٠٠١٢٤`), registration date = today (Riyadh) in Hijri and Gregorian, Created by = `de1`'s full name, and Last edited by/on empty.
- AC2 — Given two users save an asset in the same second, Then they get two different asset numbers.
- AC3 — Given a create request that sends `asset_no`, `registered_at`, `created_by`, `last_edited_by` or `deleted_at`, Then those values are ignored and the server sets its own.
- AC4 — Given name empty or only spaces, Then refused `msg.required`; 150 characters → saved; 151 → `msg.max_length` (150).
- AC5 — Given category or status not chosen, Then `msg.required` on that field and nothing saved; the status list shows exactly the 3 statuses with none preselected.
- AC6 — Given notes of 1,000 characters → saved; 1,001 → `msg.max_length` (1,000).
- AC7 — Given name `Light Pole 12` in the Arabic UI, Then it is saved exactly as typed and, on the Arabic details, shows as `Light Pole 12` in left-to-right order (isolated with `<bdi>`/`dir="auto"`).
- AC8 — Given name `<img src=x onerror=alert(1)>`, When saved, Then the list, details, map popup, nearby dialog and history show those literal characters and no script runs (NFR-007).
- AC9 — Given all 3 categories have been deleted, When `de1` opens Add asset, Then `msg.no_categories` appears instead of the category list and Save isn't available.
- AC10 (permission) — Given `viewer1`, Then there is no Add asset action; AC-API for `POST /api/assets`.
- AC11 — AC-UI for the Add asset form.

**Subtasks**: ST-021 asset table (incl. created_by, last_edited_by/at, version), sequence for asset number, create API with validation in BR-026 order · ST-022 Add asset form (fields, messages AR/EN) · ST-023 history entry on create (with US-042)

### US-010 · Set the asset location on the map or by coordinates
Epic: EP-02 · Role: admin, data_entry · Priority: Must
Traces to: FR-012, BR-018, BR-021 · Decision: D-025, D-032 (6)

**As a** Data Entry user
**I want** to set an asset's location on the map or by typing coordinates
**So that** the asset is recorded at its real place

**Acceptance criteria** (the map interaction itself is the Phase 02 design's choice; these ACs check outcomes)
- AC1 — Given the Add asset form, When I set the location to P on the map, Then the latitude/longitude fields show 26.420700 / 50.088800 (Arabic: ٢٦٫٤٢٠٧٠٠ / ٥٠٫٠٨٨٨٠٠).
- AC2 — Given the location is P, When I change it on the map to Al Khobar, Then the fields show Al Khobar's coordinates.
- AC3 — Given I type latitude `٢٦٫٤٢٠٧` and longitude `٥٠٫٠٨٨٨`, Then the map shows P and the saved values are 26.420700 / 50.088800.
- AC4 — Given I type `26.42070049`, Then it is stored as 26.420700; `26.4207005` is stored as 26.420701 (BR-021).
- AC5 — Given latitude `abc` or `95`, Then `msg.latitude_invalid`; longitude `abc` or `181`, Then `msg.longitude_invalid`; nothing saved.
- AC6 — Given no location, or latitude filled and longitude empty, Then `msg.location_required`; nothing saved.
- AC7 — Given the coordinate fields, Then they have `inputmode="decimal"` (numeric keyboard on phones).
- AC8 — AC-UI: the map isn't mirrored in Arabic; its controls sit on the start side.

**Subtasks**: ST-024 map location picker (per Phase 02 design) · ST-025 coordinate fields with `normalizeDigits()` and sync · ST-026 server coordinate parsing and decimal rounding

### US-011 · Reject a location outside the Eastern Province
Epic: EP-02 · Role: admin, data_entry · Priority: Must
Traces to: FR-014, BR-004, BR-026, NFR-013 · Decision: D-062, D-032

**As a** System Administrator
**I want** locations outside the Eastern Province rejected
**So that** wrongly placed assets (e.g. swapped coordinates) don't enter the data

**Acceptance criteria**
- AC1 — Given P (Dammam), Al Khobar, Dhahran, or the Dammam Corniche, Al Khobar Corniche and Tarout Island test points, When saving, Then the asset is saved.
- AC2 — Given Riyadh or Jeddah (inside Saudi Arabia, outside the province), Manama, Doha, Kuwait City or Gulf water, Then refused `msg.outside_province`.
- AC3 — Given swapped P, Then refused `msg.outside_province`.
- AC4 — Given B-PRv (a vertex of the fixture province polygon), Then saved; the point 100 m outside it, Then refused.
- AC5 — Given `admin1` sends the API request directly with Riyadh, Then refused `msg.outside_province` (server-side check).
- AC6 — Given `admin1` sends Manama **with** the nearby confirmation (`Save anyway`) set, Then still refused `msg.outside_province` (BR-026).
- AC7 — Given an asset at P, When `de1` moves it to Manama, Then refused and it stays at P.

**Subtasks**: ST-027 load the Eastern Province polygon (code 105) from the map service into `boundary` (type `province`) via the loader · ST-028 `ST_Covers` check in the create/update service · ST-029 message AR/EN and tests with every listed point

### US-012 · Attach 1 to 3 photos
Epic: EP-02 · Role: admin, data_entry · Priority: Must
Traces to: FR-015, BR-003 · Decision: D-013, D-037

**As a** Data Entry user
**I want** to attach between 1 and 3 photos of the asset
**So that** others can see what the asset looks like and its condition

**Acceptance criteria**
- AC1 — Given 0 photos, When saving, Then refused `msg.photo_required`.
- AC2 — Given 1 photo → saved; given 3 photos → saved.
- AC3 — Given 3 photos attached, Then Add photo is hidden; a direct API request with 4 photos is refused `msg.photo_max`.
- AC4 — Given a JPG of exactly 10,485,760 bytes → accepted; 10,485,761 bytes → refused `msg.photo_size`.
- AC5 — Given a `.gif`, a `.heic`, or a `.jpg` whose content is not an image, Then refused `msg.photo_type`; a PNG is accepted.
- AC6 — Given a 10 MB JPG is saved, Then the stored file is smaller than the original and opens in Chrome, Edge and Safari.
- AC7 — Given 2 photos attached, When I remove one before saving, Then 1 thumbnail remains and the asset saves with 1 photo.
- AC8 — Given a phone, When I tap Add photo, Then I can take a photo with the camera or pick one from the gallery (manual test on real iOS and Android devices).
- AC9 (permission) — AC-API for the photo upload and photo remove endpoints (`viewer1`); logged out, `GET` of a photo URL returns `401`.
- AC10 — AC-UI for the photo area (thumbnails, Remove, messages).

**Subtasks**: ST-030 photo upload API (count, type by content, size, compression, storage, auth on photo URLs) · ST-031 photo picker with thumbnails and Remove · ST-032 photo display (thumbnail and full size)

### US-013 · Warn about a nearby asset of the same category
Epic: EP-02 · Role: admin, data_entry · Priority: Must
Traces to: FR-016, BR-005, BR-006, BR-009, BR-026 · Decision: D-002, D-032, D-053

**As a** Data Entry user
**I want** to be warned when I place an asset close to an existing asset of the same category
**So that** the same asset isn't registered twice

**Acceptance criteria** (existing `GA-000010` "Street light A", Street lights, at P; Street lights distance 10 m; points from the Nearby test points table)
- AC1 — Given a new Street lights asset at N-09, When saving, Then nothing is saved yet and the dialog lists `GA-000010`, "Street light A", "10 m" (9.858 rounded half up) with **Save anyway** and **Cancel** (`msg.nearby_warning`).
- AC2 — Given a new Street lights asset at N-10 (≈ 9.969 m), Then the warning appears; at N-10x (≈ 10.080 m), Then it saves with no warning.
- AC3 — Given a new Street lights asset at N-12, Then it saves with no warning.
- AC4 — Given a new Trees asset at N-01, Then it saves with no warning (different category).
- AC5 — Given `GA-000010` is soft-deleted, When a Street lights asset is saved at N-01, Then no warning.
- AC6 — Given the warning, When I choose Cancel, Then nothing is saved and the form keeps every value and photo.
- AC7 — Given the warning, When I choose Save anyway, Then the asset is saved and its history shows "Nearby warning confirmed: GA-000010".
- AC8 — Given 7 Street lights assets within 10 m of the new location, Then the dialog lists the 5 nearest, nearest first.
- AC9 — Given Street lights distance changed to 25 m (US-030), Then a new Street lights asset at N-20 or N-25 warns; at N-25x, no warning.
- AC10 — Given a category at 1 m with an asset at P, Then N-01 warns and N-01x doesn't; given a category at 100 m, Then N-100 warns and N-100x doesn't.
- AC11 — Given a nearby case sent to the API without the Save anyway confirmation, Then the response lists the nearby assets and nothing is saved.
- AC12 — Given a location that would fail an earlier check (outside the Eastern Province, geofence, no photo), Then that check's message appears and the nearby dialog is not shown (BR-026).
- AC13 — AC-UI for the warning dialog (distances in Arabic-Indic digits in Arabic; names as literal text).

**Subtasks**: ST-033 nearby query (`ST_DWithin` on geography, same category, not deleted, exclude self, limit 5) + database tests incl. radius = stored distance · ST-034 confirm flag (skips only nearby) and history marker · ST-035 warning dialog AR/EN

### US-014 · Edit an asset
Epic: EP-02 · Role: admin, data_entry · Priority: Must
Traces to: FR-017, FR-016, BR-005, BR-016, BR-026, BR-027, BR-028 · Decision: D-004, D-006, D-032 (7), D-034, D-038, D-044

**As a** Data Entry user
**I want** to edit an asset's data, including its status
**So that** the record stays correct when the asset changes or needs maintenance

**Acceptance criteria**
- AC1 — Given `GA-000010` is Good condition, When `de1` changes it to Needs maintenance, Then details and list show Needs maintenance, Last edited by = `de1`, Last edited on = now (Riyadh), and the history shows "Status: Good condition → Needs maintenance" by `de1`.
- AC2 — Given the edit form, Then asset number, registration date and Created by are read-only; a `PUT` or `PATCH` that sends `asset_no`, `registered_at`, `created_by`, `deleted_at` or `deleted=true` has those values ignored and the asset is still listed.
- AC3 — Given `GA-000010` is the only Street lights asset near P, When `de1` edits its notes without moving it, Then no nearby warning (it doesn't warn about itself).
- AC4 — Given `GA-000011` (Street lights) at N-30, When `de1` moves it to N-03, Then the nearby warning lists `GA-000010` (D-038).
- AC5 — Given `GA-000012` (Trees) at N-03, When `de1` changes its category to Street lights without moving it, Then the nearby warning lists `GA-000010` (D-038); When `de1` changes only its status, Then no nearby check runs.
- AC6 — Given an asset with 1 photo, When `de1` removes it and adds none, Then refused `msg.photo_required`.
- AC7 — Given an imported asset with no photo, When `de1` changes only its status and saves, Then refused `msg.photo_required`; with 1 photo added, it saves (D-034).
- AC8 — Given `de1` and `admin1` both open `GA-000010`, When `admin1` saves first and then `de1` saves, Then `de1` is refused with `msg.edit_conflict` and `admin1`'s change stays (D-032 point 7).
- AC9 — Given `GA-000099` is soft-deleted, When `de1` or `admin1` sends `PUT` for it, Then `404`.
- AC10 — Given the validation rules of US-009–US-012, Then the same messages appear on edit.
- AC11 (permission) — Given `viewer1`, Then no Edit action on details; AC-API for `PUT` and `PATCH /api/assets/{id}`.
- AC12 — AC-UI for the Edit asset form and the conflict message.

**Subtasks**: ST-036 update API (diff for history, version check, nearby on location/category change, ignored fields) · ST-037 Edit form reusing the Add form · ST-038 photo add/remove on edit

### US-015 · Delete an asset (soft delete)
Epic: EP-02 · Role: admin · Priority: Must
Traces to: FR-018, BR-007, BR-008 · Decision: D-004, D-005, D-014

**As a** System Administrator
**I want** to delete an asset that was registered by mistake or no longer exists
**So that** it no longer appears in the data, while its record is kept

**Acceptance criteria**
- AC1 — Given `GA-000010` on its details, When `admin1` chooses Delete, Then a dialog shows `GA-000010` and "Street light A" with Delete and Cancel.
- AC2 — Given the dialog, When Cancel, Then nothing changes.
- AC3 — Given the dialog, When Delete, Then `GA-000010` no longer appears in the list, search, map, dashboard counts or category asset count, and appears in Deleted assets (US-044).
- AC4 — Given `GA-000010` was deleted, Then its record and photos are still stored and its history shows "Deleted" by `admin1` with the time; Last edited by/on are unchanged.
- AC5 — Given `GA-000010` was deleted, When `viewer1` or `de1` request its photo URLs, Then `404`; `admin1` still gets them.
- AC6 (permission) — Given `de1` or `viewer1`, Then no Delete action; AC-API for `DELETE /api/assets/{id}`.
- AC7 — AC-UI for the delete dialog.

**Subtasks**: ST-039 soft-delete API (`deleted_at`, `deleted_by`) and exclusion in all queries and photo serving · ST-040 delete dialog AR/EN

### US-016 · Use my current location
Epic: EP-02 · Role: admin, data_entry · Priority: Must
Traces to: FR-013 · Decision: D-052, D-039

**As a** Data Entry user in the field
**I want** to fill the location from my phone's position
**So that** I record where I'm standing without finding the spot on the map

**Acceptance criteria** (automatable with emulated geolocation; also checked once on real phones over HTTPS)
- AC1 — Given location permission is allowed and the device reports P, When I tap "Use my current location", Then the map and the fields show 26.420700 / 50.088800.
- AC2 — Given permission is refused, Then `msg.location_denied` appears and the form stays usable.
- AC3 — Given no position within 15 seconds, Then `msg.location_timeout` appears.
- AC4 — Given the device reports Riyadh, When saving, Then refused `msg.outside_province` (US-011).
- AC5 — AC-UI for the button and messages.

**Subtasks**: ST-041 geolocation button with 15 s timeout and messages

### US-017 · Register an asset in the field on a phone
Epic: EP-02 · Role: data_entry, admin · Priority: Must
Traces to: FR-011, FR-012, FR-013, FR-015, NFR-003, NFR-004 · Decision: brief (phones), D-039, D-052

**As a** Data Entry user standing next to an asset
**I want** to complete the whole registration on my phone
**So that** I record the asset on the spot without a computer

**Acceptance criteria** (AC1, AC4 manual on one current iPhone/Safari and one current Android/Chrome at the HTTPS address)
- AC1 — Given a phone in portrait at 360 or 375 px, When `de1` adds an asset with name, category, status, current location, 3 camera photos and notes, Then every field, the map and Save are reachable without page-level horizontal scrolling, and the asset is saved.
- AC2 — Given the nearby warning appears on the phone, Then Save anyway and Cancel are both visible without scrolling.
- AC3 — Given the network drops when Save is tapped, Then `msg.save_failed` appears, every field and photo is kept, and Save can be tapped again and succeeds once the network returns.
- AC4 — Given the phone opens the app at its HTTPS address, When I tap Add photo, Then the camera opens; When I tap Use my current location, Then the browser asks for location permission.
- AC5 — Given Save is tapped twice within 1 second, Then exactly one asset is created.
- AC6 — AC-UI for the whole flow in Arabic at 360 px.

**Subtasks**: ST-042 phone layout of the Add asset flow · ST-043 double-submit guard and retry keeping data · ST-044 end-to-end phone test (Playwright mobile viewport) + manual device checklist

---

## EP-03 · Asset list, search, filter and details

### US-018 · Browse the asset list
Epic: EP-03 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-020, BR-007, NFR-005, NFR-006 · Decision: brief, D-051

**As a** Viewer
**I want** to see a list of all assets
**So that** I can find and review assets without the map

**Acceptance criteria**
- AC1 — Given only 10,000 non-deleted assets exist, When `viewer1` opens the list, Then it shows asset number, name, category, status, registration date, the total 10,000 (Arabic ١٠٬٠٠٠), is paged per the Phase 02 design, and meets NFR-006 (≤ 2 s under the Phase 03 test conditions).
- AC2 — Given 10,001 assets of which 1 is soft-deleted, Then the total is 10,000 and the deleted asset is not listed.
- AC3 — Given no assets match, Then `msg.no_assets`.
- AC4 — Given the Arabic UI, Then category and status show in Arabic; in English, in English.
- AC5 — Given an imported asset without a photo, Then the list shows `import.no_photo` for it.
- AC6 — Given the list, Then Created by and Last edited are not columns (they are on the details, FR-020).
- AC7 — AC-UI for the list, laid out as in the approved Phase 02 design at 360 px.

**Subtasks**: ST-045 list API with paging, total count, deleted excluded · ST-046 list screen (desktop and phone layouts)

### US-019 · Search by asset number or name
Epic: EP-03 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-021, BR-022 · Decision: brief, D-025, D-045

**As a** Viewer
**I want** to search assets by number or name
**So that** I find a specific asset quickly

**Acceptance criteria**
- AC1 — Given `GA-000123` exists, When I search `GA-000123`, `000123`, `٠٠٠١٢٣` or `GA-٠٠٠١٢٣`, Then `GA-000123` is in the results.
- AC2 — Given stored names `أشجار الحديقة`, `إنارة الشارع`, `آبار المياه`, `مدرسة`, `مستشفى`, When I search `اشجار`, `انارة`, `ابار`, `مدرسه`, `مستشفي` respectively, Then each is found; given stored `اشجار السوق`, When I search `أشجار`, Then it is found.
- AC3 — Given `Light Pole 12`, When I search `light pole`, Then found.
- AC4 — Given `شَجَرَة` (with tashkeel), When I search `شجره`, Then found.
- AC5 — Given `zzz`, Then `msg.no_assets`.
- AC6 — Given a soft-deleted asset named `Tree X`, When I search `Tree X`, Then not found.
- AC7 — Given notes containing `Olaya` and a name without it, When I search `Olaya`, Then that asset is not found (search covers number and name only, D-045).
- AC8 — Given search `' OR 1=1--`, Then `msg.no_assets` and no error.
- AC9 — AC-UI for the search box (accepts Arabic-Indic digits from an Arabic keyboard).

**Subtasks**: ST-047 shared `normalizeArabic()` (used by search, categories and CSV) + unit tests · ST-048 search on normalized columns · ST-049 search box

### US-020 · Filter by category and status
Epic: EP-03 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-022, FR-025 · Decision: brief

**As a** Viewer
**I want** to filter assets by category and status
**So that** I see, for example, only street lights that need maintenance

**Acceptance criteria** (only these assets exist: 6 Street lights — 4 Good condition, 2 Needs maintenance; 4 Trees — Good condition)
- AC1 — Given filter Street lights + Needs maintenance, Then exactly 2 assets.
- AC2 — Given categories Street lights and Trees, Then 10 (OR within one filter).
- AC3 — Given Street lights and search `Pole`, Then only Street lights whose number or name matches `Pole` (AND across filters).
- AC4 — Given filters set on the list, When I switch to the map and back, Then the same filters still apply.
- AC5 — Given Clear filters, Then 10.
- AC6 — AC-UI for the filter panel (on a phone it shows the number of active filters).

**Subtasks**: ST-050 filter parameters in list/map API · ST-051 filter panel shared by list and map

### US-021 · Filter by district or municipality
Epic: EP-03 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-023, NFR-013, BR-030 · Decision: D-016, D-061, D-064

**As a** Viewer
**I want** to filter assets by district or municipality
**So that** I see the assets of one area

**Acceptance criteria** (sample district fixture; only these assets exist)
- AC1 — Given 3 assets at interior points of Al Olaya (B-OL, P and one more from the fixture) and 2 at interior points of Al Malaz, When I filter Al Olaya, Then exactly 3 (list and map).
- AC2 — Given an asset at B-OLv (on the Al Olaya border), When I filter Al Olaya, Then it is included.
- AC3 — Given an asset at B-SH (shared vertex), Then it is included when filtering Al Olaya and also when filtering Al Malaz.
- AC4 — Given Al Olaya and category Trees, Then only Trees inside Al Olaya.
- AC5 — Given the picker, Then district names show in the UI language, sorted alphabetically.
- AC5b — Given district B-NE has no English name in the boundary data, When the UI is in English, Then the picker lists it as `حي الاختبار` (its Arabic name) and filtering by it works (D-064).
- AC6 — Given a municipality is chosen, Then only assets inside that municipality.
- AC7 — Given no district or municipality boundaries are loaded, Then the picker is disabled with `msg.boundaries_unavailable` and the other filters still work.
- AC8 — AC-UI for the district/municipality picker.

**Subtasks**: ST-052 boundary loader module (from the BO's map service only; test fixture for tests) · ST-053 `ST_Covers` filter · ST-054 district/municipality picker

### US-022 · Filter by registration date
Epic: EP-03 · Role: admin, data_entry, viewer · Priority: Should (reason: D-026 defines how date filters look, but the brief doesn't require a date filter)
Traces to: FR-024, BR-019 · Decision: D-026, D-032 (4)

**As a** Viewer
**I want** to filter assets by registration date range
**So that** I see what was registered in a given period

**Acceptance criteria** (registration dates are seeded directly in the test database)
- AC1 — Given assets registered on 2026-12-01, 2026-12-05 and 2026-12-10 (Riyadh), When I filter 2026-12-05 to 2026-12-10, Then the last two (both ends inclusive).
- AC2 — Given an asset created at 2026-12-10 00:30 Riyadh (2026-12-09 21:30 UTC), Then it shows as 10 December 2026 and is included by the filter 2026-12-10 to 2026-12-10, whatever the browser's or server's time zone.
- AC3 — Given the picker, Then it uses the Gregorian calendar and shows the Hijri date next to each chosen value (e.g. 10 December 2026 — 1 Rajab 1448 AH).
- AC4 — Given "from" later than "to", Then `msg.date_range_invalid` and the filter isn't applied.
- AC5 — AC-UI for the date filter.

**Subtasks**: ST-055 date range parameter in Riyadh days · ST-056 date filter with Hijri display

### US-023 · View an asset's details
Epic: EP-03 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-019, BR-019, BR-027 · Decision: brief, D-026, D-044, D-032 (8)

**As a** Viewer
**I want** to open an asset and see all its data
**So that** I know what it is, where it is and its condition

**Acceptance criteria**
- AC1 — Given `GA-000010` created by `de1` and last edited by `admin1`, When `viewer1` opens it, Then they see asset number, name, category, status (text + icon), coordinates, a small map, all photos, notes, registration date (Hijri and Gregorian), Created by `de1`'s full name, Last edited by `admin1`'s full name and Last edited on (date and time).
- AC2 — Given a photo thumbnail, When tapped, Then the photo opens full size and can be closed.
- AC3 — Given `viewer1`, Then no Edit, Delete or History; `de1`: Edit only; `admin1`: Edit, Delete and History.
- AC4 — Given `GA-000099` is soft-deleted, When `viewer1` or `de1` open `/assets/GA-000099`, Then `msg.not_found` (`404`); When `admin1` opens it, Then the details show a "Deleted" label, Restore, and no Edit (ASSUMPTION A-02).
- AC5 — AC-UI for the details screen and the not-found page (asset number and coordinates LTR-isolated, Arabic-Indic digits in Arabic).

**Subtasks**: ST-057 asset details API · ST-058 details screen with mini map and photo viewer

---

## EP-04 · Interactive map

### US-024 · See all assets on the map by status
Epic: EP-04 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-026, FR-027, FR-060, NFR-005, NFR-006, NFR-008, NFR-014 · Decision: brief, D-033, D-051, D-093, D-094

**As a** Viewer
**I want** to see all assets on a map, with their status visible
**So that** I understand where assets are and which need attention

**Acceptance criteria**
- AC1 — Given only 10,000 non-deleted assets, When `viewer1` opens the map on desktop, Then the Esri hybrid base map (satellite with labels) shows and all 10,000 assets appear in clusters whose counts total 10,000, within NFR-006 (≤ 3 s under the Phase 03 test conditions).
- AC2 — (rev 5, CR-06: replaced by AC8.) Was: given zooming in to street level, clusters split into single markers.
- AC3 — Given one asset of each status, Then each marker has a different colour **and** icon shape, and a legend lists the 3 statuses in the UI language.
- AC4 — Given a soft-deleted asset, Then it isn't on the map.
- AC5 — Given a network capture while using the map, Then the only external requests are Esri tile/SDK-service requests, none carries asset data, and their `Referer` is the app's origin only (NFR-008).
- AC6 — AC-UI for the map screen: the map isn't mirrored; zoom and layer controls are on the start side; legend translated.
- AC7 — (rev 5, CR-06) Given the map at a scale smaller than 1:50,000 (zoomed out further than 1:50,000, for example 1:150,000) and 10,000 matching assets in view, Then they are drawn as clusters, each cluster shows its count, and the counts of all clusters add up to the number of matching assets.
- AC8 — (rev 5, CR-06) Given the map at 1:50,000 or closer (the value 1:50,000 itself included), Then no cluster is drawn and every non-deleted asset in view is its own marker. Given I zoom in from 1:150,000 to 1:50,000, Then the clusters are replaced by single markers.
- AC9 — (rev 5, CR-06, D-093) Given a cluster is pressed at a scale smaller than 1:50,000, or markers stacked on top of each other are pressed, Then a popup lists every asset in it, each with its name, under the title `popup.group_title` ("{n} assets at this place" / "{n} أصل في هذا الموقع"), and pressing a name opens that asset's card (US-025 AC12 and AC13).

**Subtasks**: ST-059 map data API (filters applied) · ST-060 ArcGIS map with Esri hybrid base map (no API key, D-059), built-in clustering · ST-061 status symbols and legend

### US-025 · See an asset's data by selecting it on the map
Epic: EP-04 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-028, FR-060, NFR-007 · Decision: brief, D-032 (3), D-091, D-092 (2), D-093, D-094

**As a** Viewer
**I want** to tap a marker and see that asset's data
**So that** I can identify an asset directly from the map

**Acceptance criteria**
- AC1 — Given marker `GA-000010`, When tapped, Then a popup shows `GA-000010`, "Street light A", Street lights, Good condition and the first photo as a thumbnail.
- AC2 — Given the popup, When "View details", Then `GA-000010`'s details open.
- AC3 — Given an imported asset without a photo, Then the popup shows `import.no_photo`.
- AC4 — Given an asset named `<img src=x onerror=alert(1)>`, Then the popup shows those literal characters and no script runs.
- AC5 — AC-UI for the popup at 360 px (fits inside the screen).
- AC6 — (rev 5, CR-03) Given the desktop map, When I click a single marker, Then a popup opens anchored on that marker, with a pointer to it. When I then pan or zoom the map, Then the popup stays attached to its marker.
- AC7 — (rev 5, DEF-005) Given a single marker on the map on desktop or on a phone, When I click it, Then its popup opens (on a phone, the bottom sheet opens with the asset). A click on a single marker never leaves the map without a popup.
- AC8 — (rev 5, CR-03) Given `GA-000010` ("Street light A", category Street lights, Good condition, registered and last edited by `de1`), When its popup opens, Then it shows in this order: the photo thumbnail; `GA-000010`; "Street light A"; "Street lights"; the status icon and "Good condition"; the district and the municipality (`—` when the asset lies in no such boundary); the registration date in Hijri and Gregorian; the coordinates; and `popup.last_edited` ("Last edited") with `de1` and the date and time of the last edit.
- AC9 — (rev 5, CR-03) Given a Viewer opens a popup, Then the actions are **View details** and **Zoom to asset** (`popup.zoom_to`) only. Given the System Administrator opens a popup, Then **Edit** is shown. Given a Data Entry user who is not geofenced, Then **Edit** is shown. Given a geofenced Data Entry user whose districts do not include the asset, Then **Edit** is not shown (FR-045). Given **Zoom to asset** is pressed, Then the map centres on the asset.
- AC10 — (rev 5, CR-03) Given an open popup, When I press its close button or Esc, Then it closes. Given I press **View details** (AC2), Then the asset details open.
- AC11 — (rev 5, CR-03) Given a phone below 768 px, When I click a marker, Then the same fields and actions open in a bottom sheet, and the map is padded so that the sheet does not hide the marker.
- AC12 — (rev 5, CR-06) Given a cluster list (US-024 AC9) is open, When I press an asset name, Then that asset's card opens, showing `popup.loading` ("Loading details…") until its details arrive, and then the card of AC8.
- AC13 — (rev 5, CR-06) Given an asset card opened from a cluster list, When I press `popup.back_to_list` ("Back to the list" / "العودة إلى القائمة"), Then the cluster list opens again with the same assets.
- AC14 — (rev 5, CR-03, CR-06) AC-UI for the popup and the cluster list: Arabic RTL and English LTR at 375 px and 1366 px, light and dark, following the `bilingual-rtl` checklist; no text is hard-coded.

**Subtasks**: ST-062 marker popup built from text nodes (no HTML strings)

### US-026 · Search and filter on the map
Epic: EP-04 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-022, FR-023, FR-024, FR-025, FR-026, FR-058 · Decision: brief, D-091, D-092 (1), D-094

**As a** Viewer
**I want** the map to show only the assets matching my search and filters
**So that** I can see, for example, where the out-of-service assets are

**Acceptance criteria**
- AC1 — Given only 12 Out of service assets among 50, When I filter Out of service, Then the map shows markers/clusters totalling 12 and the result count shows 12.
- AC2 — Given search `GA-000010` on the map, Then only that asset is shown and the map centres on it.
- AC3 — Given filters set on the map, When I switch to the list, Then the list shows the same 12 assets.
- AC4 — Given no match, Then no markers and `msg.no_assets`.
- AC5 — AC-UI for the map search and the no-results state.
- AC6 — (rev 5, CR-01) Given I am on the map (any role), When I press the filter button at the end of the search field, Then the **Filters** panel opens on the map, the screen stays on the map (no navigation to the asset list), and the button shows `aria-expanded="true"`.
- AC7 — (rev 5, CR-01) Given the Filters panel is open, When I press the filter button again, or press Esc, or press the panel's close button, Then the panel closes, the button shows `aria-expanded="false"`, and keyboard focus is on the filter button.
- AC8 — (rev 5, CR-01) Given I choose the status Out of service, the category Trees and a From date, Then the filter button shows the count 3. Given only the search text `GA-000010` is typed, Then the count is 0, because the search text is not counted.
- AC9 — (rev 5, CR-02) Given the Filters panel is closed, Then no status chips are shown on the map. Given the panel is open, Then the status chips are shown inside it, and each chip shows its status label and its status icon (Q-079). Given I press Good condition and then Out of service, Then both chips are pressed and the map shows assets of both statuses. Given I press **All** (`filter.all`), Then both chips are released and no status filter applies.
- AC10 — (rev 5, CR-01, CR-02) Given I change a choice in the panel, Then the map updates at once and the live count of matching assets changes. Given I switch to the asset list, Then it shows the same choices (AC3). Given I press **Clear filters** (`action.clear_filters`), Then every choice is cleared, the button count is 0, and the count shows all non-deleted assets.
- AC11 — (rev 5, CR-01) Given a desktop window (1366 px), Then the panel sits under the search field with the same width as the search field and scrolls inside when it is taller than the space. Given a phone (375 px), Then the panel is a full-width section above the bottom sheet. Opening the Filters panel closes the layers panel and the legend, and the reverse.
- AC12 — (rev 5, CR-01, CR-02) AC-UI for the Filters panel: the title `map.filters` ("Filters" / "عوامل التصفية") and the status heading `map.filters_status` ("Status" / "الحالة"); RTL at 375 px and LTR at 1366 px; light and dark; following the `bilingual-rtl` checklist.
- AC13 — (rev 5, CR-01) Given a Viewer, Then the Filters panel works the same as for the other roles (filters change no data).

**Subtasks**: ST-063 shared filter state on the map layer · ST-064 centre-on-result behaviour

### US-027 · Show boundary layers on the map
Epic: EP-04 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-029, NFR-013, BR-030 · Decision: D-016, D-020, D-060, D-061, D-063, D-064

**As a** Viewer
**I want** to switch the province, municipality, sub-municipality and district boundaries on and off
**So that** I can see which area an asset belongs to

**Acceptance criteria**
- AC1 — Given the map opens, Then all four boundary layers are off.
- AC2 — Given I turn on Districts, Then district outlines with names in the UI language appear, loaded live from the BO's map service (network capture shows requests to its MapServer layer 2); the other layers stay off.
- AC3 — Given Districts and Municipalities on, When I turn off Districts, Then only municipality outlines remain; Sub-municipalities and Provinces toggle the same way.
- AC4 — Given Provinces on, Then 13 provinces are outlined, including Al-Baha (D-063).
- AC5 — Given a district with no English name in the service, When the UI is in English, Then its label shows the Arabic name (D-064).
- AC6 — Given any role, Then there is no way to edit a boundary.
- AC7 — Given the map service can't be reached, Then the layer toggles show `msg.boundaries_unavailable`, and the asset map, filters and checks keep working from the loaded copy.
- AC8 — AC-UI for the layer control.

**Subtasks**: ST-065 live map-service layers (14, 0, 1, 2) + Al-Baha display layer · ST-066 layer toggle control

---

## EP-05 · Categories

### US-028 · View the categories
Epic: EP-05 · Role: admin, data_entry · Priority: Must
Traces to: FR-030, FR-034, BR-007 · Decision: brief, D-014, D-046

**As a** Data Entry user
**I want** to see all categories with their nearby distance and number of assets
**So that** I know which categories exist and how they are set up

**Acceptance criteria**
- AC1 — Given a new installation, Then the list shows أعمدة الإنارة / Street lights, الأشجار / Trees, اللوحات الإرشادية / Guide signs, each 10 m and 0 assets.
- AC2 — Given 6 Street lights assets of which 1 is soft-deleted, Then Street lights shows 5.
- AC3 (permission) — Given `viewer1`, Then Categories is not in the menu; AC-API for the category-management endpoints. (Reading category names for filters stays allowed for all roles.)
- AC4 — AC-UI for the category list.

**Subtasks**: ST-067 category table, seed data, list API with counts · ST-068 categories screen

### US-029 · Add a category
Epic: EP-05 · Role: admin, data_entry · Priority: Must
Traces to: FR-031, BR-006, BR-017, BR-024 · Decision: D-002, D-014, D-015, D-040, D-045, D-046

**As a** Data Entry user
**I want** to add a category with Arabic and English names and a nearby distance
**So that** new types of assets can be registered

**Acceptance criteria**
- AC1 — Given `حاويات النفايات` / `Waste bins` with the prefilled distance 10, Then it appears in the list and in the category drop-downs of the asset form and filters.
- AC2 — Given the English or the Arabic name empty, Then `msg.required` on it and nothing saved; 60 characters → saved; 61 → `msg.max_length` (60).
- AC3 — Given distance 1 → saved; 100 → saved; 0, 101 or 2.5 → `msg.distance_range`.
- AC4 — Given Arabic name `الاشجار` (no hamza) or English name `trees`, Then `msg.category_exists` (D-040).
- AC5 — Given distance typed `١٥`, Then it saves as 15.
- AC6 — Given English name `<script>x</script>`, Then it shows as literal text wherever category names appear.
- AC7 (permission) — AC-API for `POST /api/categories` (`viewer1`).
- AC8 — AC-UI for the category form.

**Subtasks**: ST-069 create category API with validation · ST-070 category form AR/EN

### US-030 · Edit a category and its nearby distance
Epic: EP-05 · Role: admin, data_entry · Priority: Must
Traces to: FR-032, BR-006 · Decision: D-002, D-014, D-046

**As a** Data Entry user
**I want** to change a category's names or nearby distance
**So that** the nearby warning fits that type of asset

**Acceptance criteria**
- AC1 — Given Street lights at 10 m, When I change it to 25, Then the next Street lights asset saved at N-20 shows the nearby warning (US-013 AC9).
- AC2 — Given the change, Then existing assets are not changed or re-checked.
- AC3 — Given I rename the English name to `Street lamps`, Then in English the category list, asset form drop-down, filter panel, asset details, map popup, dashboard and the Excel template drop-down show `Street lamps`; existing assets keep their category.
- AC4 — Given US-029's validation rules, Then the same messages on edit.
- AC5 (permission) — AC-API for `PUT /api/categories/{id}` (`viewer1`).
- AC6 — AC-UI for the edit form.

**Subtasks**: ST-071 update category API · ST-072 edit mode of the category form

### US-031 · Delete an unused category
Epic: EP-05 · Role: admin, data_entry · Priority: Should (reason: a wrong category can be renamed instead. Deleting is a convenience, and D-040 sets its rule)
Traces to: FR-033, BR-023 · Decision: D-040

**As a** Data Entry user
**I want** to delete a category that was created by mistake
**So that** the category list stays clean

**Acceptance criteria**
- AC1 — Given `Waste bins` has no assets (none deleted either), When I delete it and confirm, Then it disappears from the list and every drop-down.
- AC2 — Given Trees has 4 assets, Then refused `msg.category_in_use` showing 4.
- AC3 — Given `Benches` has 0 visible assets and 1 soft-deleted asset, Then refused `msg.category_in_use` showing 1.
- AC4 (permission) — AC-API for `DELETE /api/categories/{id}` (`viewer1`).
- AC5 — AC-UI for the delete confirmation and the refusal message.

**Subtasks**: ST-073 delete category API with usage check · ST-074 delete action and messages

---

## EP-06 · Dashboard

### US-032 · View the dashboard
Epic: EP-06 · Role: admin · Priority: Must
Traces to: FR-035, BR-007, NFR-006, NFR-014 · Decision: brief, D-014, D-051, D-091, D-092 (4), D-094

**As a** System Administrator
**I want** a simple dashboard with asset totals by category and status
**So that** I see the overall state of the assets at a glance

**Acceptance criteria**
- AC1 — Given only 10 non-deleted assets (6 Street lights, 4 Trees, 0 Guide signs; 5 Good condition, 3 Needs maintenance, 2 Out of service) and 1 soft-deleted asset, When `admin1` opens the dashboard, Then total 10; Street lights 6, Trees 4, Guide signs 0; Good condition 5, Needs maintenance 3, Out of service 2.
- AC2 — Given `admin1` adds a Trees asset and reopens the dashboard, Then total 11 and Trees 5.
- AC3 — Given 0 assets, Then total 0, every category and every status shows 0, and the chart area shows no error.
- AC4 — Given 10,000 assets, Then it meets NFR-006 (≤ 2 s under the Phase 03 conditions).
- AC5 — Given the Arabic UI, Then numbers use Arabic-Indic digits and labels are Arabic; statuses are labelled with text.
- AC6 (permission) — Given `de1` or `viewer1`, Then no Dashboard menu item and its URL shows the no-permission page; AC-API for `GET /api/dashboard`.
- AC7 — AC-UI for the dashboard.
- AC8 — (rev 5, CR-05) KPI tiles. Given the data of AC1 (5 Good condition, 3 Needs maintenance, 2 Out of service), Then the tiles show Total 10 (`dash.total`); Good condition 5 with 50%; Needs maintenance 3 with 30%; Out of service 2 with 20%; and "Added in the last 30 days" (`dash.added_30d`: "Added in the last {n} days", n = 30) with the number of assets registered in the last 30 Riyadh days, today included. Percentages are whole numbers, rounded half up (as built). In Arabic the numbers use Arabic-Indic digits and the ٪ sign.
- AC9 — (rev 5, CR-05) Status donut. Given the data of AC1, Then the donut has one slice per status in its status colour, the total 10 in the centre (`dash.total`), and a legend with each status's count and share (`dash.share`: "Share of the total for each status"). Hovering or focusing a slice shows its value. Pressing a slice or a legend row opens the asset list filtered to that status (US-020).
- AC10 — (rev 5, CR-05) Assets by category. Then the bars are horizontal, sorted from the largest count, each labelled with its count; with the AC1 data, Street lights (6) is first, Trees (4) second and Guide signs (0) last. Pressing a bar opens the asset list filtered to that category.
- AC11 — (rev 5, CR-05) Top municipalities. Then at most 10 horizontal bars, sorted from the largest count, under the title `dash.top_municipalities` ("Top {n} municipalities" / "أعلى {n} بلديات", n = 10), each with its name in the UI language (AC5 of US-027 applies to missing English names) and its count. Pressing a bar opens the asset list filtered to that municipality. Given no asset lies inside a municipality boundary, Then `dash.no_municipalities` is shown.
- AC12 — (rev 5, CR-05) Registrations per month. Then 12 columns for the last 12 calendar months in Riyadh time, the current month last. A month with no registrations is a column with the value 0. The label is the Gregorian month name; in Arabic the Hijri month name is shown under it. A click on a month's column or name opens the asset list filtered to that month (`#from=YYYY-MM-01&to=YYYY-MM-<last day>`); on a phone every third month name is shown, the newest always, and every column stays a link (Lead decision Q-076, TASK-026 findings 9 and 10).
- AC13 — (rev 5, CR-05) Map panel. Then the panel titled `dash.map` ("Assets on the map") shows every non-deleted asset as a marker coloured by status, with clustering on. Pressing the **Open map** link (`dash.map_open`) opens the Map page (US-024).
- AC14 — (rev 5, CR-05) Recent assets. Then the 5 most recently registered non-deleted assets, newest first, each row with its status icon, asset number, name and registration date (Hijri and Gregorian). Pressing a row opens its details (US-023). With no asset, `dash.no_recent` ("No assets registered yet.") is shown.
- AC15 — (rev 5, CR-05) Only non-deleted assets are counted: a soft-deleted asset in Good condition is in no figure, bar, month, recent row or map marker. AC-API: `GET /api/dashboard` (admin only, AC6) returns `by_municipality` (at most 10 items, sorted by count), `monthly` (12 items, zero-filled), `added_30d` (a whole number) and `recent` (at most 5 items, newest first); a Data Entry or Viewer request returns `403`.
- AC16 — (rev 5, CR-05) AC-UI for the dashboard panels: at 1366 px the panels sit on a 12-column grid with the five KPI tiles in one row; from 768 px to 1023 px, two columns; below 768 px, one column. In Arabic the bars grow from the start side (right), the donut legend and the rows read from the right, and every number uses Arabic-Indic digits; in English the same panels read left to right with Western digits. Light and dark themes: every panel stays readable (`bilingual-rtl` checklist).
- AC17 — (rev 5, CR-07) Given the dashboard with all municipalities, When the admin adds Khobar and then Dammam from **Municipality**, Then two tags show, every figure, the map and the recent assets count only assets inside Khobar or Dammam, the address reads `?municipality=<khobar>,<dammam>`, and the Good condition tile opens `/assets#status=good&municipality=<khobar>,<dammam>`.
- AC18 — (rev 5, CR-07) Given two municipalities picked, When the admin removes one tag, Then the figures follow the other one only; When **Clear filters**, Then all assets are counted again. Opening `/dashboard?municipality=<id>` shows the dashboard already limited.

**Subtasks**: ST-075 dashboard counts API · ST-076 dashboard screen (counts and simple bar charts)

---

## EP-07 · CSV import and Excel template

### US-033 · Download the Excel template
Epic: EP-07 · Role: admin, data_entry · Priority: Must
Traces to: FR-036, NFR-010 · Decision: D-008, D-018, D-048, D-055

**As a** Data Entry user
**I want** an Excel template with the required columns, photo columns and examples
**So that** I can prepare my survey data in the format the import accepts

**Acceptance criteria**
- AC1 — Given I download the template, Then it is an `.xlsx` with a data sheet whose header is `name, category, status, latitude, longitude, notes, photo_1, photo_2, photo_3` and 3 sample rows inside the Eastern Province, one with a photo file name in `photo_1` and one without (checked automatically, e.g. with `openpyxl`).
- AC2 — Given the data sheet, Then category cells have a validation list of the current category names, status cells a list of the 3 statuses, and the workbook uses no XLOOKUP or dynamic-array functions (checked automatically).
- AC3 — Given `Waste bins` was added today, When I download the template, Then `Waste bins` is in the category list.
- AC4 — Given the instructions sheet, Then it explains in Arabic and English: required fields, Eastern-Province-only locations, duplicate and nearby handling, the photo columns (file names; JPG/PNG ≤ 10 MB; upload the photos or one ZIP with the CSV; ≤ 500 MB per import), and both save paths: "CSV UTF-8 (Comma delimited)" and plain "CSV (Comma delimited)".
- AC5 — Given the template opened in Excel 2016 on the BO's build (manual), Then it opens with no warning and the drop-downs work; saved as CSV with the 3 sample rows and the named sample photo uploaded, When imported, Then the 3 rows are saved.
- AC6 (permission) — Given `viewer1`, Then no template download; AC-API for the template endpoint.
- AC7 — AC-UI for the template download action.

**Subtasks**: ST-077 template generator (.xlsx, validation lists, photo columns) · ST-078 instructions text AR/EN · ST-079 structural test + Excel 2016 manual round-trip checklist

### US-034 · Import a CSV file and validate its rows
Epic: EP-07 · Role: admin, data_entry · Priority: Must
Traces to: FR-037, FR-038, BR-015, BR-020, BR-026, BR-027, NFR-010 · Decision: D-008, D-048, D-057, D-062

**As a** Data Entry user
**I want** to upload a CSV of assets and have every row checked like a form entry
**So that** I can load many assets at once without bad data getting in

**Acceptance criteria** (no photo columns filled unless stated; photos are US-049)
- AC1 — Given a UTF-8 CSV with BOM of 5 valid rows with Arabic names, When `de1` imports it, Then 5 assets are saved with new asset numbers, registration date = now (Riyadh), Created by = `de1`, "No photo".
- AC2 — Given the same file without BOM, Then the same result, with identical names.
- AC3 — Given the same 5 rows saved from Excel 2016 as plain "CSV" (Windows-1256), Then the 5 Arabic names are saved character-for-character identical to the source cells (D-048, CG-17).
- AC4 — Given an 8-row file (rows 2–9): row 2 valid; row 3 empty name; row 4 category `Bridges`; row 5 status `Broken`; row 6 latitude `abc`; row 7 Riyadh; row 8 valid; row 9 swapped P, Then Saved 2 (rows 2, 8) and Rejected 6 with `import.name_required`, `import.unknown_category`, `import.unknown_status`, `import.invalid_latitude`, `import.outside_province`, `import.outside_province`.
- AC5 — Given latitude `٢٦٫٤٢٠٧` and longitude `٥٠٫٠٨٨٨`, Then the row is saved at 26.420700, 50.088800.
- AC6 — Given status `يحتاج إلى صيانة`, `Needs maintenance` or `needs_maintenance`, Then each is accepted; category `الأشجار` or `Trees` both match Trees.
- AC7 — Given 10,000 data rows, Then the file is accepted; 10,001 rows, or 10,485,761 bytes, or no `latitude` column, or a header only, or a semicolon-separated file, Then the whole file is refused `msg.import_file_invalid` with the reason, and nothing is saved.
- AC8 — Given columns in another order, an extra column `remarks`, a blank line, a notes value `"a, b"` with a comma and a quoted line break, and values with leading/trailing spaces, Then the rows are read correctly by header name, the extra column and blank line are ignored, and values are trimmed (D-057; blank lines and trimming ASSUMPTION A-06). Given a semicolon-separated file, Then it is refused with a message explaining how to save as CSV (D-057).
- AC9 — Given a row named `<img src=x onerror=alert(1)>`, Then it is saved and shown as literal text in the report, list and history.
- AC10 — Given each saved row, Then its history shows "Created by import" with the user and time.
- AC11 (permission) — Given `viewer1`, Then no Import in the menu; AC-API for `POST /api/imports`.
- AC12 — AC-UI for the upload screen.

**Subtasks**: ST-080 CSV reader (BOM, UTF-8 / Windows-1256, header by name, limits, RFC 4180) · ST-081 row validation reusing the asset validation service in BR-026 order · ST-082 history entries for imported rows

### US-035 · Skip exact duplicates and flag nearby rows in an import
Epic: EP-07 · Role: admin, data_entry · Priority: Must
Traces to: FR-039, FR-040, BR-013, BR-014, BR-021, BR-022 · Decision: D-031, D-041

**As a** Data Entry user
**I want** exact duplicates skipped and near matches flagged during import
**So that** re-importing a file doesn't create copies, and I can review near matches

**Acceptance criteria** (existing `GA-000010` "Street light A", Street lights, at P)
- AC1 — Given a row Street lights, P, `Street light A`, Then not saved, reported `import.duplicate` with GA-000010.
- AC2 — Given the same row with name `street light a`, status Out of service and different notes, Then still Duplicate (status and notes not compared; case ignored).
- AC3 — Given existing `أشجار الحديقة` (Trees, Al Khobar) and a row `اشجار الحديقة`, Trees, Al Khobar, Then Duplicate.
- AC4 — Given existing `عمود 12` (Street lights, Dhahran) and a row `عمود  ١٢ ` (double space, Arabic-Indic digits, trailing space), Street lights, Dhahran, Then Duplicate.
- AC5 — Given a row Street lights, latitude 26.4207004 (stored 26.420700), longitude 50.088800, `Street light A`, Then Duplicate; with latitude 26.4207005 (stored 26.420701), Then not a duplicate and reported `import.saved_nearby` with GA-000010.
- AC6 — Given a row Street lights at N-05, `Street light B`, Then saved and reported `import.saved_nearby` with GA-000010.
- AC7 — Given a row Trees at P, `Street light A`, Then saved with no flag (different category).
- AC8 — Given `GA-000010` is soft-deleted and the row Street lights, P, `Street light A`, Then saved with no flag.
- AC9 — Given rows 2 and 3 identical and valid, Then row 2 saved and row 3 Duplicate of the asset created from row 2 (D-041).
- AC10 — Given row 2 Trees at Dhahran `Tree 1` and row 3 Trees ≈ 4 m from it `Tree 2`, with no other Trees near Dhahran, Then both saved and row 3 `import.saved_nearby` with row 2's asset number (D-041).
- AC11 — Given a row Street lights at N-12, Then saved with no flag.

**Subtasks**: ST-083 exact-duplicate check (category + stored location + normalized name, not deleted, incl. earlier rows) · ST-084 nearby flag using the US-013 query · ST-085 tests from the geo-postgis CSV table

### US-049 · Import photos together with the CSV
Epic: EP-07 · Role: admin, data_entry · Priority: Must
Traces to: FR-055, BR-016, BR-029, BR-003 · Decision: D-034, D-037, D-052, D-055

**As a** Data Entry user who photographed assets during a survey
**I want** to upload the photos together with the CSV
**So that** each imported asset gets its photos without editing it afterwards

**Acceptance criteria**
- AC1 — Given a CSV row with `photo_1 = pole12.jpg`, `photo_2 = pole12b.png`, and both files uploaded as separate images, Then the asset is saved with those 2 photos (compressed like manual uploads).
- AC2 — Given the same files uploaded inside one ZIP (in a folder `survey/`), Then the same result.
- AC3 — Given `photo_1 = missing.jpg` and no such file in the upload, Then the row is rejected `import.photo_missing` and nothing of that row is saved; the other rows are processed.
- AC4 — Given `photo_1 = pic.gif` (uploaded), Then rejected `import.photo_type`; given a JPG of 10,485,761 bytes, Then rejected `import.photo_size`; one of 10,485,760 bytes is accepted.
- AC5 — Given a row with no photo names, Then saved and marked `import.no_photo` (D-034).
- AC6 — Given `photo_1 = POLE12.JPG` and an uploaded `pole12.jpg`, Then matched (case-insensitive, D-057); given 2 rows naming the same file, Then each asset gets its own copy; given an uploaded photo no row names, Then it is ignored and counted as "unused photos" in the report (these two: ASSUMPTION A-06).
- AC7 — Given a total upload (CSV + photos) of 500 MB, Then accepted; over 500 MB, Then the whole import is refused `msg.import_file_invalid` and nothing saved.
- AC8 — Given a geofenced or outside-the-province row that names valid photos, Then the row is rejected for location (BR-026 order) and its photos aren't stored.
- AC9 — AC-UI for the photo upload part of the import screen.

**Subtasks**: ST-086 multi-file / ZIP upload with 500 MB limit · ST-087 photo-name matching and per-row photo checks · ST-088 tests incl. ZIP folders and the size boundary

### US-050 · See import progress and the import report
Epic: EP-07 · Role: admin, data_entry · Priority: Must
Traces to: FR-041, NFR-007 · Decision: D-008, D-031, D-032 (8)

**As a** Data Entry user
**I want** to see that a large import is running and then which rows were saved, flagged or rejected
**So that** I know the result and can fix the rejected rows

**Acceptance criteria**
- AC1 — Given an import with Saved 3, Saved – nearby 1, Duplicate 1, Rejected 2, Then the report shows those 4 counts and lists the 4 non-plain rows with row number (header = row 1), result and reason in the UI language.
- AC2 — Given a 10,000-row file, Then the UI shows the import is in progress until it finishes, without a timeout (time target per Phase 03), and then the report.
- AC3 — Given the connection drops before the upload is complete, Then nothing is saved and `msg.upload_failed` appears.
- AC4 — Given `de1` ran an import, Then `de1` and `admin1` can open its report; `de2` gets `403` for it (ASSUMPTION A-01).
- AC5 (permission) — AC-API for the report endpoint (`viewer1`).
- AC6 — AC-UI for the progress state and the report (row list stacks on a phone).

**Subtasks**: ST-089 import job with progress state · ST-090 import report screen and report API with ownership check

### US-036 · Download the import report
Epic: EP-07 · Role: admin, data_entry · Priority: Should (reason: the on-screen report is enough to act on; a file helps when fixing large imports)
Traces to: FR-042, NFR-007 · Decision: D-031, D-032 (3), D-032 (8)

**As a** Data Entry user
**I want** to download the import report
**So that** I can fix rejected rows in Excel and import them again

**Acceptance criteria**
- AC1 — Given an import with 2 Rejected rows, When I download the report, Then I get a CSV (UTF-8 with BOM) with columns row number, result, reason, asset number, listing every row; saved rows have their asset number.
- AC2 — Given the report opened in Excel 2016 by double-click (manual), Then Arabic reasons show as Arabic letters (not `Ø§…`).
- AC3 — Given a rejected row whose name was `=HYPERLINK("x")`, `+1`, `-1` or `@SUM(A1)`, Then that cell in the file starts with `'`.
- AC4 — Given `de1`'s report, Then `de1` and `admin1` can download it; `de2` gets `403`; AC-API for the download (`viewer1`).
- AC5 — AC-UI for the download action.

**Subtasks**: ST-091 report CSV export with formula-cell prefix

---

## EP-08 · Geofencing

### US-037 · Turn geofencing on for a Data Entry user and assign districts
Epic: EP-08 · Role: admin · Priority: Must
Traces to: FR-043, BR-012, BR-030 · Decision: D-010, D-012, D-019, D-030, D-049, D-061, D-064

**As a** System Administrator
**I want** to limit a Data Entry user to one or more districts
**So that** each field team only registers and edits assets in its own area

**Acceptance criteria**
- AC1 — Given `de2` is Data Entry, When I turn geofencing On with Al Olaya and Al Malaz, Then the Users list shows geofencing On and the account shows both districts.
- AC2 — Given On with no district selected, Then `msg.select_district` and nothing saved (D-049).
- AC3 — Given `de2` has geofencing On, When I turn it Off, Then `de2` can save an asset at Al Khobar.
- AC4 — Given an admin or Viewer account, Then no geofencing option, and an API request to set it on such an account is refused.
- AC5 — Given the picker, Then it lists the loaded districts in the UI language; with no boundaries loaded it is disabled with `msg.boundaries_unavailable`.
- AC6 — Given `de2` (Al Olaya) has the Add form open at B-OL, When `admin1` replaces Al Olaya with Al Malaz, Then `de2`'s next save at B-OL is refused `msg.geofence_blocked`.
- AC7 (permission) — AC-API for the geofence settings endpoint (`de1`, `viewer1`).
- AC8 — AC-UI for the geofencing section.

**Subtasks**: ST-092 `user_district` table and settings API · ST-093 geofencing section (toggle + district multi-select) on Data Entry accounts

### US-038 · Block a geofenced user from adding an asset outside their districts
Epic: EP-08 · Role: data_entry · Priority: Must
Traces to: FR-044, BR-012, BR-026 · Decision: D-010, D-012, D-019, D-030, D-032 (2), D-061

**As a** System Administrator
**I want** a geofenced Data Entry user blocked from adding assets outside their districts
**So that** teams can't register assets in areas they aren't responsible for

**Acceptance criteria** (`de2` geofencing On, districts Al Olaya and Al Malaz)
- AC1 — Given B-OL, Then saved.
- AC2 — Given B-OLv (Al Olaya border) or B-SH (shared vertex), Then saved.
- AC3 — Given B-MZ (second district), Then saved.
- AC4 — Given Al Khobar (inside the province, outside both districts), Then refused `msg.geofence_blocked` naming "Al Olaya, Al Malaz" (Arabic: "العليا، الملز"); there is no Save anyway option.
- AC5 — Given B-OLout, Then refused `msg.geofence_blocked`.
- AC6 — Given `de2` sends the API request directly with Al Khobar, Then `403` with `msg.geofence_blocked`.
- AC7 — Given `de2` sends Al Khobar **with** the nearby confirmation set, Then still `403` `msg.geofence_blocked` (BR-026).
- AC8 — Given `admin1` saves at Al Khobar → saved (admins are never geofenced); `de1` (Off) at Al Khobar → saved.
- AC9 — Given Riyadh (outside the province and the districts), Then `msg.outside_province` (the province is checked first).
- AC10 — Given no district boundaries are loaded, When `de2` saves anywhere, Then refused `msg.boundaries_unavailable`; `admin1` and `de1` can still save.
- AC11 — AC-UI for the blocked message.

**Subtasks**: ST-094 geofence check (`ST_Covers`) in the create service · ST-095 blocked message AR/EN with district names · ST-096 tests: inside / vertex / shared vertex / outside / second district / Off / admin / no boundaries

### US-039 · Block a geofenced user from editing or moving an asset outside their districts
Epic: EP-08 · Role: data_entry · Priority: Must
Traces to: FR-045, BR-012 · Decision: D-036, D-061

**As a** System Administrator
**I want** a geofenced Data Entry user blocked from editing assets outside their districts
**So that** teams only change assets in their own area

**Acceptance criteria** (`de2` geofencing On, district Al Olaya only)
- AC1 — Given `GA-000020` at B-OL, When `de2` changes its status, Then saved.
- AC2 — Given `GA-000020`, When `de2` moves it to B-OLv, Then saved.
- AC3 — Given `GA-000020`, When `de2` moves it to Al Khobar, Then refused `msg.geofence_blocked` and it stays at B-OL.
- AC4 — Given `GA-000030` at Al Khobar, Then `de2` can view it in the list, map and details, but Edit is hidden.
- AC5 — Given `GA-000030`, When `de2` sends a status change through the API, Then `403` `msg.geofence_blocked` (D-036).
- AC6 — Given `GA-000030`, When `de2` tries to move it to B-OL through the API, Then `403` (D-036: an outside asset can't be moved in).
- AC7 — Given no district boundaries are loaded, When `de2` edits `GA-000020`, Then refused `msg.boundaries_unavailable`.
- AC8 — AC-UI for the blocked message on edit.

**Subtasks**: ST-097 geofence check on update (current and new location) · ST-098 hide Edit for out-of-district assets · ST-099 tests

### US-040 · Apply geofencing to CSV import
Epic: EP-08 · Role: data_entry · Priority: Must
Traces to: FR-046, BR-012, BR-015 · Decision: D-012, D-031, D-036

**As a** System Administrator
**I want** import rows outside a geofenced user's districts rejected
**So that** the import can't be used to get around geofencing

**Acceptance criteria** (`de2` geofencing On, district Al Olaya)
- AC1 — Given rows at B-OL, P, B-OLv and Al Khobar, When `de2` imports, Then 3 saved and the Al Khobar row rejected `import.outside_districts`.
- AC2 — Given `admin1` imports the same file, Then 4 saved.
- AC3 — Given a row at Riyadh, Then the reason is `import.outside_province` (the province is checked first).
- AC4 — AC-UI for the outside-districts reason in the report.

**Subtasks**: ST-100 geofence check in the import row validator · ST-101 tests

### US-041 · See my assigned districts on the map while adding
Epic: EP-08 · Role: data_entry · Priority: Could (reason: helps the user avoid a blocked save, but the block message already names the districts)
**Status (rev 5, D-098):** restored and built in release 1.2.0 (TASK-029); the cut in D-089 is reversed. Outlines come live from the BO map service (D-061); a new asset opens on the districts.
Traces to: FR-047 · Decision: D-012

**As a** geofenced Data Entry user
**I want** my districts outlined on the map when I add or edit an asset
**So that** I place the asset inside my area the first time

**Acceptance criteria**
- AC1 — Given `de2` with Al Olaya and Al Malaz opens Add asset, Then both are outlined on the map with their names.
- AC2 — Given `de1` (Off) or `admin1`, Then no district outline by default.
- AC3 — AC-UI: outlines and names readable in Arabic at 360 px.

**Subtasks**: ST-102 own-districts layer on the asset form map

---

## EP-09 · Asset history and deleted assets

### US-042 · Record every change to an asset
Epic: EP-09 · Role: admin, data_entry (actors) · Priority: Must
Traces to: FR-048, BR-009, BR-027, NFR-009 · Decision: D-006, D-002, D-044

**As a** System Administrator
**I want** every change to an asset recorded with who, what and when
**So that** I can trace mistakes and changes of status

**Acceptance criteria**
- AC1 — Given `de1` creates `GA-000040`, Then one entry "Created" with `de1`, the time and all initial values.
- AC2 — Given `de1` changes name `Tree 1` → `Tree 01` and status Good condition → Out of service in one save, Then one entry lists both fields old → new.
- AC3 — Given `de1` adds one photo and removes another, Then the entry records "Photo added" and "Photo removed".
- AC4 — Given `de1` saves with no change, Then no entry is written and Last edited by/on don't change.
- AC5 — Given Save anyway after a warning listing `GA-000010`, Then the entry includes "Nearby warning confirmed: GA-000010".
- AC6 — Given `admin1` deletes and later restores `GA-000040`, Then entries "Deleted" and "Restored" with `admin1` and the times.
- AC7 — Given a refused request (403, outside the province, geofence, validation, edit conflict), Then no entry.
- AC8 — Given any role sends `PUT`, `PATCH` or `DELETE` to any history route, Then the response is not 2xx and the number of history rows is unchanged.

**Subtasks**: ST-103 history table and write helper used by every asset write · ST-104 field diff (old → new) · ST-105 tests per action

### US-043 · View an asset's change history
Epic: EP-09 · Role: admin · Priority: Must
Traces to: FR-049, BR-010, BR-019 · Decision: D-028, D-026

**As a** System Administrator
**I want** to see an asset's change history
**So that** I know who changed what and when

**Acceptance criteria**
- AC1 — Given `GA-000040` with 3 entries, When `admin1` opens History from its details, Then the 3 show newest first with date and time (Hijri and Gregorian, Riyadh), the user's full name, the action and changed fields old → new.
- AC2 — Given a status or category change, Then old and new values show as labels/names in the UI language (not keys).
- AC3 — Given a changed name `<b>x</b>`, Then it shows as literal text.
- AC4 (permission) — Given `de1` or `viewer1`, Then no History action; AC-API for `GET /api/assets/{id}/history`.
- AC5 — AC-UI for the history screen (entries stack on a phone).

**Subtasks**: ST-106 history API (admin only) · ST-107 history screen

### US-044 · View deleted assets
Epic: EP-09 · Role: admin · Priority: Must
Traces to: FR-050, BR-007, BR-008 · Decision: D-029

**As a** System Administrator
**I want** a list of deleted assets
**So that** I can review deletions and find one to restore

**Acceptance criteria**
- AC1 — Given `GA-000010` and `GA-000011` were deleted, When `admin1` opens Deleted assets, Then both show with asset number, name, category, status, deleted by and deleted on (Hijri and Gregorian).
- AC2 — Given search `GA-000011`, Then only `GA-000011`.
- AC3 — Given no deleted assets, Then `msg.no_deleted_assets`.
- AC4 (permission) — Given `de1` or `viewer1`, Then no menu item and the URL shows the no-permission page; AC-API for `GET /api/assets/deleted`.
- AC5 — AC-UI for the Deleted assets screen.

**Subtasks**: ST-108 deleted-assets API · ST-109 Deleted assets screen

### US-045 · Restore a deleted asset
Epic: EP-09 · Role: admin · Priority: Must
Traces to: FR-051, BR-008, BR-009 · Decision: D-029, D-032 (8)

**As a** System Administrator
**I want** to restore an asset that was deleted by mistake
**So that** it comes back with all its data and history

**Acceptance criteria**
- AC1 — Given `GA-000010` is deleted, When `admin1` restores it and confirms, Then it returns to the list, search, map, dashboard counts and nearby checks with the same asset number, registration date, Created by, Last edited by/on, photos and data.
- AC2 — Given the restore, Then the history shows "Restored" by `admin1` after the earlier "Deleted".
- AC3 — Given Cancel in the confirm dialog, Then it stays deleted.
- AC4 — Given a new Street lights asset was saved at N-01 while `GA-000010` was deleted, When `GA-000010` is restored, Then no nearby warning appears and it is restored as it was (ASSUMPTION A-03).
- AC5 (permission) — AC-API for `POST /api/assets/{id}/restore` (`de1`, `viewer1`).
- AC6 — AC-UI for the restore dialog.

**Subtasks**: ST-110 restore API · ST-111 restore action and confirm dialog

---

## EP-10 · Language and layout

### US-046 · Switch between Arabic and English
Epic: EP-10 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-052, NFR-001, NFR-002, BR-017 · Decision: brief, D-015, D-050

**As a** user of any role
**I want** to use the system in Arabic or English
**So that** I work in the language I read best

**Acceptance criteria**
- AC1 — Given a first visit, Then the login screen is in Arabic, right-to-left (D-050).
- AC2 — Given I switch to English on any screen, Then that screen is redrawn in English, left-to-right, keeping what I typed in a form.
- AC3 — Given `viewer1` chose English and logs out, When they log in on another device, Then the UI is in English.
- AC4 — Given English, Then category names show their English name; in Arabic, their Arabic name; asset names as entered in both.
- AC5 — Given every screen in both languages, Then no raw translation key (e.g. `asset.save`) appears and the automated key-parity test passes.
- AC6 — Given `viewer1` saves English, Then it succeeds; a request to the same endpoint that also sends `role=admin` or another user's ID changes nothing but `viewer1`'s language.
- AC7 — AC-UI for the language switch on every screen.

**Subtasks**: ST-112 i18n set-up, `ar.json`/`en.json` with key-parity test · ST-113 language switch and per-user preference endpoint (own language only) · ST-114 `dir`/`lang` on root, logical-CSS lint

### US-047 · Show numbers in the digits of the chosen language
Epic: EP-10 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-053, BR-018 · Decision: D-025

**As a** user reading Arabic
**I want** numbers shown in Arabic-Indic digits, and to type either form of digits
**So that** the Arabic screens read naturally and my keyboard always works

**Acceptance criteria**
- AC1 — Given Arabic, Then counts, asset numbers, coordinates, distances and dates show Arabic-Indic digits (e.g. `GA-٠٠٠١٢٣`, `٢٦٫٤٢٠٧٠٠`, `١٠ م`); in English, Western digits.
- AC2 — Given the coordinate fields, nearby-distance field, search box and date filter, When I type `١٥` or `15`, Then both are accepted and stored/searched as `15`.
- AC3 — Given the API, CSV report, Excel template and URLs, Then only Western digits (e.g. `/assets/GA-000123`).
- AC4 — Given an asset number or coordinates inside an Arabic sentence, Then they display left-to-right and aren't reordered.

**Subtasks**: ST-115 shared `normalizeDigits()` + tests · ST-116 number/asset-number formatter with `Intl`

### US-048 · Show dates in Hijri and Gregorian
Epic: EP-10 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-054, BR-019 · Decision: D-026, D-032 (4)

**As a** user in Saudi Arabia
**I want** dates shown in both Hijri and Gregorian
**So that** I can read them in the calendar I use

**Acceptance criteria**
- AC1 — Given an asset registered on 2026-12-10 12:00 Riyadh, Then the Arabic details show `١ رجب ١٤٤٨ هـ — ١٠ ديسمبر ٢٠٢٦` and the English details `1 Rajab 1448 AH — 10 December 2026` (`en-GB`, Umm al-Qura, `Asia/Riyadh`).
- AC2 — Given a browser set to UTC, Then the same dates show (Riyadh time is always used).
- AC3 — Given the API, Then the stored value is a timestamp with time zone.
- AC4 — Given a table cell the approved Phase 02 design marks as "short date", Then it shows the Gregorian date and the Hijri date in a tooltip (and on tap on a phone).

**Subtasks**: ST-117 date formatter with `Intl` (Umm al-Qura + Gregorian, `Asia/Riyadh`, `en-GB`) + tests

### US-052 · Choose a light or dark theme
Epic: EP-10 · Role: admin, data_entry, viewer, and a visitor who is not logged in · Priority: Must (reason: BO request, D-075)
Traces to: FR-057, NFR-016 (and NFR-014, unchanged) · Decision: D-075, D-076

**As a** user of any role, or a visitor on the login screen
**I want** to use the system in a light or a dark theme, following my device by default
**So that** the screens are comfortable to read in bright daylight and at night

Terms (`glossary.md` section 6): Theme / المظهر · System / تلقائي · Light / فاتح · Dark / داكن. Test data: a browser whose device setting can be set to light or dark (`prefers-color-scheme`).

**Acceptance criteria**
- AC1 (default) — Given a browser with no saved theme choice and the device set to dark, When I open the login screen, Then the screen uses the dark theme and the switch shows **System** selected; with the device set to light, Then it uses the light theme.
- AC2 (follows the device) — Given **System** is selected and the app is open in light, When the device setting changes to dark, Then the app switches to dark without a reload and without losing anything I typed.
- AC3 (where the switch is) — Given the login screen, and given I am logged in as `admin1`, `de1` or `viewer1`, Then a switch with exactly three options, **System**, **Light**, **Dark** (Arabic: تلقائي، فاتح، داكن), is on the login card and in the account menu; the selected option is marked with a check and the label (not by colour alone); on every other screen no extra theme control is shown.
- AC4 (explicit choice) — Given the device is set to dark, When I select **Light**, Then the whole screen switches to light at once, and it stays light when the device setting changes.
- AC5 (kept on the device) — Given I selected **Dark** while logged in as `viewer1`, When I reload the page, log out and log in again, and then log in as `admin1` in the same browser, Then every screen is still dark. Selecting **System** again returns to following the device.
- AC6 (device only, no server write) — Given `viewer1` selects **Dark** on device A, Then no request is sent to the server and no history entry is written; When `viewer1` logs in on device B, Then device B uses its own saved choice, or its device setting if none. (The theme is not a user account setting, unlike the language in US-046.)
- AC7 (storage unavailable or invalid) — Given the browser blocks local storage, When I select **Dark**, Then the screen is dark for that visit and no error is shown; on the next visit it follows the device. Given the saved value is not `system`, `light` or `dark`, Then it is treated as **System**.
- AC8 (readable in both themes) — Given the login, asset list, asset details, add/edit form, nearby dialog, map panels and popup, dashboard, categories, users, import and its report, history and deleted-assets screens, and every dialog, toast and message (including error, warning, empty and loading states), in light and in dark, Then body and label text have a contrast ratio of at least **4.5:1** against their background (large text, from 24 px or from 18.66 px bold, and icons, input borders and focus rings at least **3:1**), as measured by the Phase 05 contrast check on the semantic tokens (NFR-016).
- AC9 (the map stays the same) — Given the map in light and in dark, Then the base map is the same Esri hybrid imagery in both (the tile requests are identical and carry no theme parameter); only the panels, chips, controls, lists and forms change theme.
- AC10 (status not by colour alone) — Given the three statuses in the list, details, map markers and legend, and dashboard, in light and in dark, Then each shows its icon shape and its text label as well as its colour (NFR-014), and its colour has at least 3:1 contrast against the surface it sits on (on map markers: against the marker's outline).
- AC11 (reduced transparency) — Given the browser reports reduced transparency (`prefers-reduced-transparency: reduce`) or does not support background blur, When I view any glass panel (map chips, control stack, sheet, dialogs, login card) in light and in dark, Then it is drawn as a solid surface with no blur, and AC8 still holds.
- AC12 (with language) — Given I choose **Dark**, When I switch between Arabic and English (US-046), Then the theme does not change; and when I choose a theme, the language does not change.
- AC13 (no raw colours) — Given the front-end source, Then the automated lint finds zero raw colour values (hex, `rgb()`, `hsl()`) in component files; colours come only from the semantic tokens that have a light and a dark value (D-075 point 2).
- AC14 (permission) — Given a visitor who is not logged in and each of the three roles, Then the switch works for all of them, and there is no API endpoint for the theme (a request to a theme URL returns 404).
- AC15 (AC-UI) — Given the theme switch, in light and in dark, Then it passes AC-UI (Arabic at 360 px and 375 px, Arabic at 1366 px, English at 1366 px), its three labels are translated, and the switch is not clipped or overlapping at 360 px.

**Subtasks**: ST-120 semantic colour tokens with light and dark values, early-applied theme class on the root element · ST-121 System/Light/Dark switch in login card and account menu, `localStorage` handling · ST-122 contrast check of token pairs in both themes, and no-raw-colour lint

---

## EP-11 · Operations

### US-051 · Back up the data every night
Epic: EP-11 · Role: admin (operator of the machine) · Priority: Must (reason: the BO agreed in D-054, and all the data lives on one local machine, so without a backup a disk failure loses every asset and photo)
Traces to: FR-056 · Decision: D-054, D-017

**As a** System Administrator
**I want** the database and photos backed up every night to a local folder, with a documented way to restore them
**So that** a machine or disk failure doesn't lose the asset register

**Acceptance criteria** (backup time may be set to "in 2 minutes" for the test)
- AC1 — Given the backup time is 02:00 and the folder `D:\GeoAssets-backup` is configured at installation, When 02:00 Riyadh passes, Then a new dated backup appears in that folder containing the database and every photo file.
- AC2 — Given 7 backups are kept and an 8th is made, Then the oldest is removed and 7 remain.
- AC3 — Given a backup taken when 3 assets with 3 photos existed, When the documented restore step is followed on a clean installation, Then the 3 assets, their photos, users, categories and history are back.
- AC4 — Given the backup folder is missing or full, Then the failure is written to the application log with the time and reason, and the next night's backup is attempted again.
- AC5 — Given the restore step in the Phase 06 guide, Then it is written in Arabic and English and is no more than one page.

**Subtasks**: ST-118 backup job (database dump + photo copy, retention) and schedule (mechanism per Phase 03) · ST-119 restore procedure document and restore test

---

## Priority summary

| Priority | Count | Stories |
|---|---|---|
| Must | 48 | US-001–021, US-023–030, US-032–035, US-037–040, US-042–052 |
| Should | 3 | US-022, US-031, US-036 |
| Could | 1 | US-041 |
| Won't (v1) | — | See `requirements-spec.md` section 7 |

Changes: revision 2 made US-016 Must (D-052) and added US-049, US-050 and US-051 as Musts; revision 3 made US-007 and US-008 Must (D-065); revision 4 added US-052 as Must (D-075).
Timeline note (D-022): if the Phase 03 plan shows the Musts don't fit by 2026-12-15, the Should and Could stories (US-022, US-031, US-036, US-041) go first, then the progress display in US-050 AC2 (needed only for very large files).
