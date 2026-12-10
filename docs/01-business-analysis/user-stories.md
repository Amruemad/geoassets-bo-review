# GeoAssets — Epics, User Stories and Acceptance Criteria

| Field | Value |
|---|---|
| Phase | 01 Business Analysis |
| Task | TASK-001 |
| Author | Business Analyst |
| Status | DRAFT (SUBMITTED for Lead review, then BO approval) |
| Date | 2026-12-10 |

Requirements (FR/NFR/BR) are in `requirements-spec.md`; terms in `glossary.md`; the matrix in `traceability.md`.
Roles: `admin` = System Administrator, `data_entry` = Data Entry user, `viewer` = Viewer.
Priority (MoSCoW): Must = brief or BO decision; Should/Could carry a one-line reason. Deadline 2026-12-15 (D-022).

## Shared test data and conventions (used in every AC)

| Name | Value |
|---|---|
| Users | `admin1` (System Administrator), `de1` (Data Entry user, geofencing Off unless stated), `de2` (Data Entry user, geofencing On, districts stated in the AC), `viewer1` (Viewer) |
| Point P (Riyadh) | latitude 24.713600, longitude 46.675300 |
| Other KSA points | Jeddah 21.485800, 39.192500 · Dammam 26.420700, 50.088800 |
| Points outside KSA | Manama, Bahrain 26.228500, 50.586000 · Doha, Qatar 25.285400, 51.531000 · Gulf water 27.000000, 51.000000 · swapped P (latitude 46.675300, longitude 24.713600) |
| Sample districts | العليا / Al Olaya and الملز / Al Malaz (from the sample boundary file, NFR-013) |
| Categories | أعمدة الإنارة / Street lights (10 m), الأشجار / Trees (10 m), اللوحات الإرشادية / Guide signs (10 m) |
| "X m from P" | a point whose geodesic distance from P is X metres, computed by QA |
| **AC-UI** | Shorthand for: "Given this screen in Arabic at 375 px, Arabic at 1366 px and English at 1366 px, Then it passes the `bilingual-rtl` RTL review checklist (NFR-002, NFR-003)." |
| **AC-API** | Shorthand for: "Given the forbidden role calls the endpoint directly, Then the response is `403`, nothing changes in the database and no history entry is written; logged out, the response is `401`." |

## Epics

| Epic | Name | Stories |
|---|---|---|
| EP-01 | Authentication and users | US-001 – US-008 |
| EP-02 | Asset registration and editing | US-009 – US-017 |
| EP-03 | Asset list, search, filter and details | US-018 – US-023 |
| EP-04 | Interactive map | US-024 – US-027 |
| EP-05 | Categories | US-028 – US-031 |
| EP-06 | Dashboard | US-032 |
| EP-07 | CSV import and Excel template | US-033 – US-036 |
| EP-08 | Geofencing | US-037 – US-041 |
| EP-09 | Asset history and deleted assets | US-042 – US-045 |
| EP-10 | Language and layout | US-046 – US-048 |

---

## EP-01 · Authentication and users

### US-001 · Log in
Epic: EP-01 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-001, FR-003, BR-011 · Decision: D-003, D-004

**As a** user of any role
**I want** to log in with my username and password
**So that** only people with an account can see and change asset data

**Acceptance criteria**
- AC1 — Given active user `de1` with password `Field2026`, When they enter `de1` / `Field2026` and submit, Then they reach the home screen and see the menu items of the Data Entry role only (section 3 of the spec).
- AC2 — Given `de1`, When they enter password `field2026` (wrong case), Then they stay on the login screen and see "Incorrect username or password" / "اسم المستخدم أو كلمة المرور غير صحيحة".
- AC3 — Given the username `nobody` does not exist, When it is submitted with any password, Then the same message as AC2 appears (no hint that the user doesn't exist).
- AC4 — Given a deactivated user (US-007), When they enter correct credentials, Then the same message as AC2 appears and no session is created.
- AC5 — Given I am logged out, When I open `/assets/GA-000001` directly, Then I see the login screen, and after a successful login I land on that asset's details.
- AC6 — Given I logged in 8 hours ago, When I make any request, Then the session has expired and I see the login screen (ASSUMPTION Q-038).
- AC7 — AC-UI for the login screen, including the language switch.

**Subtasks**: ST-001 login API, password hash check, session cookie · ST-002 login screen AR/EN · ST-003 redirect-after-login and session expiry

### US-002 · Log out
Epic: EP-01 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-002

**As a** user of any role
**I want** to log out
**So that** nobody else can use my session on a shared device

**Acceptance criteria**
- AC1 — Given `viewer1` is logged in, When they choose Log out, Then they see the login screen.
- AC2 — Given `viewer1` has logged out, When they press the browser Back button or reopen `/assets`, Then they see the login screen and the API returns `401` for `/api/assets`.
- AC3 — AC-UI: Log out is reachable from every screen at 375 px.

**Subtasks**: ST-004 logout API (session invalidated) · ST-005 logout entry in the menu

### US-003 · Permissions are enforced on the server
Epic: EP-01 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-003, FR-004, NFR-007 · Decision: D-004, D-014, D-028, D-029

**As a** System Administrator
**I want** every action checked against the user's role on the server
**So that** nobody can bypass the screens to change or see data they are not allowed to

**Acceptance criteria**
- AC1 — Given `viewer1`, When they send `POST /api/assets` with a valid asset, Then the response is `403` with a translated message, no asset is created and no history entry is written.
- AC2 — Given `de1`, When they send the delete-asset request for `GA-000001`, Then the response is `403` and `GA-000001` is still visible in the list.
- AC3 — Given `de1` and `viewer1`, When each calls the users, dashboard, history and deleted-assets endpoints, Then each response is `403`.
- AC4 — Given `viewer1`, When they type the URL of the Add asset, Edit asset, Categories, Import, Users or Dashboard screen, Then they see the "You don't have permission" page (ليست لديك صلاحية لتنفيذ هذا الإجراء) and no form.
- AC5 — Given no session, When any `/api/*` endpoint except login is called, Then the response is `401`.
- AC6 — Given `viewer1` is logged in, Then no Add, Edit, Delete, Import, Categories, Users, Dashboard, History or Deleted assets button or menu item is shown (hidden, not greyed out).
- AC7 — Given `admin1` changes `de1` to Viewer (US-005), When `de1` sends their next `POST /api/assets`, Then it returns `403`.

**Subtasks**: ST-006 role-check middleware with the permission matrix · ST-007 403/401 translated responses · ST-008 UI route guards and menu by role · ST-009 automated permission tests for every endpoint × role

### US-004 · Create a user account
Epic: EP-01 · Role: admin · Priority: Must
Traces to: FR-005, FR-006, BR-011, BR-025 · Decision: D-003, D-004

**As a** System Administrator
**I want** to create user accounts and give each one a role
**So that** each person gets exactly the access they need

**Acceptance criteria**
- AC1 — Given I am `admin1` on Users, When I create username `sara.k`, full name `Sara K`, role Data Entry user, password `Start2026`, Then `sara.k` appears in the Users list with role Data Entry user, status Active, geofencing Off, and `sara.k` can log in with `Start2026`.
- AC2 — Given `sara.k` exists, When I create another user `SARA.K`, Then the form shows "This username is already used" and no account is created.
- AC3 — Given I enter password `abcdefg` (7 characters), Then the form shows the password rule (at least 8 characters, a letter and a digit) and no account is created; with `abcdefg1` (8) it is accepted (ASSUMPTION Q-038).
- AC4 — Given I leave role empty, Then the form shows "Role is required" and no account is created.
- AC5 — Given I choose role System Administrator or Viewer, Then no geofencing option appears on the form; with Data Entry user it appears (US-037).
- AC6 (permission) — Given `de1` or `viewer1`, Then the Users screen is not in their menu; AC-API for `POST /api/users`.
- AC7 — AC-UI for the Users list and the Create user form.

**Subtasks**: ST-010 users table, create API with validation · ST-011 Users list screen · ST-012 Create user form AR/EN

### US-005 · Change a user's role
Epic: EP-01 · Role: admin · Priority: Must
Traces to: FR-007, BR-011, BR-025 · Decision: D-003

**As a** System Administrator
**I want** to change a user's role
**So that** access follows the person's current job

**Acceptance criteria**
- AC1 — Given `de1` is a Data Entry user, When I change their role to Viewer and save, Then the list shows Viewer and `de1`'s next write request returns `403`.
- AC2 — Given `de2` has geofencing On with district Al Olaya, When I change their role to System Administrator, Then geofencing no longer applies to them and the geofencing fields are hidden (D-030); if they become Data Entry again, geofencing is Off with no districts (ASSUMPTION Q-040).
- AC3 — Given `admin1` is the only active System Administrator, When anyone tries to change `admin1`'s role, Then "The last active System Administrator can't change role" appears and the role stays; given a second active admin `admin2` exists, Then `admin1`'s role can be changed (ASSUMPTION Q-033).
- AC4 (permission) — AC-API for the change-role endpoint, called by `de1` and `viewer1`.

**Subtasks**: ST-013 update-role API with self-protection · ST-014 edit user form

### US-006 · Reset a user's password
Epic: EP-01 · Role: admin · Priority: Must
Traces to: FR-008 · Decision: D-003

**As a** System Administrator
**I want** to set a new password for a user
**So that** a user who forgot their password can work again without email

**Acceptance criteria**
- AC1 — Given `viewer1`'s password is `View2026`, When I set it to `NewPass99`, Then `viewer1` can log in with `NewPass99` and not with `View2026`.
- AC2 — Given I enter `short1` (6 characters), Then the rule message appears and the password does not change.
- AC3 — Given `viewer1` is logged in on a phone, When I reset their password, Then their next request on that phone returns `401` (ASSUMPTION Q-038).
- AC4 (permission) — AC-API for the reset endpoint, called by `de1` and `viewer1`.

**Subtasks**: ST-015 reset-password API (ends existing sessions) · ST-016 reset dialog AR/EN

### US-007 · Deactivate and reactivate a user
Epic: EP-01 · Role: admin · Priority: Should (reason: removes access for someone who leaves without deleting history; ASSUMPTION Q-033)
Traces to: FR-009, BR-025

**As a** System Administrator
**I want** to deactivate an account instead of deleting it
**So that** a person who leaves loses access while the history still shows their name

**Acceptance criteria**
- AC1 — Given `de1` is Active, When I deactivate them, Then the list shows Deactivated and `de1` cannot log in (US-001 AC4).
- AC2 — Given `de1` is logged in, When I deactivate them, Then their next request returns `401`.
- AC3 — Given `de1` is Deactivated, When I reactivate them, Then they can log in with their last password.
- AC4 — Given `admin1` is the only active System Administrator, Then there is no Deactivate action on `admin1` and the API refuses the request with "The last active System Administrator can't be deactivated" (ASSUMPTION Q-033).
- AC5 — Given `de1` edited `GA-000001` before being deactivated, Then the history of `GA-000001` still shows `de1`'s full name.
- AC6 (permission) — AC-API for deactivate/reactivate, called by `de1` and `viewer1`.

**Subtasks**: ST-017 active flag, login check, session end · ST-018 deactivate/reactivate actions in Users list

### US-008 · Lock an account after repeated failed logins
Epic: EP-01 · Role: admin, data_entry, viewer · Priority: Should (reason: protects against password guessing; v1 works without it on a local machine; ASSUMPTION Q-038)
Traces to: FR-010, NFR-007

**As a** System Administrator
**I want** a username locked for a while after repeated wrong passwords
**So that** passwords can't be guessed by trying many times

**Acceptance criteria**
- AC1 — Given 4 wrong passwords in a row for `de1`, When the correct password is entered as the 5th attempt, Then `de1` logs in and the counter resets.
- AC2 — Given 5 wrong passwords in a row for `de1`, When the correct password is entered, Then login is refused with "This account is locked for 15 minutes" / "تم إيقاف الحساب مؤقتًا. حاول بعد ١٥ دقيقة".
- AC3 — Given `de1` was locked 15 minutes ago, When the correct password is entered, Then `de1` logs in.
- AC4 — Given `de1` is locked, When `admin1` resets `de1`'s password, Then the lock is cleared.

**Subtasks**: ST-019 failed-attempt counter and lock time · ST-020 locked message AR/EN

---

## EP-02 · Asset registration and editing

### US-009 · Add an asset
Epic: EP-02 · Role: admin, data_entry · Priority: Must
Traces to: FR-011, BR-001, BR-002, BR-020, BR-024 · Decision: D-004, D-007

**As a** Data Entry user
**I want** to register an asset with its name, category, status and notes
**So that** the organisation has a record of every field asset

**Acceptance criteria**
- AC1 — Given `de1` fills name `عمود ١٢ - شارع العليا`, category Street lights, status Good condition, location P, 1 photo, notes empty, When they save (no nearby asset exists), Then the asset is saved, the details screen shows a new asset number in the format `GA-` + 6 digits (e.g. `GA-000124`, in Arabic `GA-٠٠٠١٢٤`) and a registration date equal to today in Hijri and Gregorian.
- AC2 — Given two users save an asset at the same second, Then the two assets get two different asset numbers.
- AC3 — Given the form, Then the asset number and registration date fields cannot be typed in; a request that sends `asset_no` or `registered_at` has those values ignored.
- AC4 — Given name empty or only spaces, When saving, Then "Asset name is required" appears and nothing is saved; with a 150-character name it saves; with 151 characters "Maximum 150 characters" appears (ASSUMPTION Q-036).
- AC5 — Given category or status not chosen, When saving, Then the missing field is marked required and nothing is saved. The status list shows exactly the 3 statuses of BR-002 with none preselected.
- AC6 — Given notes of 1,000 characters, Then it saves; with 1,001 characters "Maximum 1,000 characters" appears (ASSUMPTION Q-036).
- AC7 — Given an asset name typed in English inside the Arabic UI (`Light Pole 12`), Then it is saved exactly as typed and, on the Arabic details screen, displays as `Light Pole 12` with its characters in left-to-right order (isolated with `<bdi>`/`dir="auto"`).
- AC8 (permission) — Given `viewer1`, Then there is no Add asset action; AC-API for `POST /api/assets`.
- AC9 — AC-UI for the Add asset form.

**Subtasks**: ST-021 asset table, sequence for asset number, create API with validation · ST-022 Add asset form (fields, validation messages AR/EN) · ST-023 history entry on create (with US-042)

### US-010 · Set the asset location on the map or by coordinates
Epic: EP-02 · Role: admin, data_entry · Priority: Must
Traces to: FR-012, BR-018, BR-021 · Decision: D-025

**As a** Data Entry user
**I want** to set an asset's location by tapping the map or typing coordinates
**So that** the asset is recorded at its real place

**Acceptance criteria**
- AC1 — Given the Add asset form, When I tap the map at P, Then a marker appears at P and the latitude/longitude fields show 24.713600 / 46.675300 (Arabic UI: ٢٤٫٧١٣٦٠٠ / ٤٦٫٦٧٥٣٠٠).
- AC2 — Given a marker at P, When I drag it to Jeddah, Then the fields update to the new coordinates.
- AC3 — Given I type latitude `٢٤٫٧١٣٦` and longitude `٤٦٫٦٧٥٣` (Arabic-Indic digits and `٫`), Then the marker moves to P and the saved values are 24.713600 / 46.675300.
- AC4 — Given I type `24.71360049`, Then it is stored as 24.713600 (6 decimals).
- AC5 — Given latitude `abc` or latitude `95`, When saving, Then "Enter a valid latitude between -90 and 90" appears and nothing is saved.
- AC6 — Given no location set, When saving, Then "Location is required" appears and nothing is saved.
- AC7 — AC-UI: the map is not mirrored in Arabic; its controls sit on the start side.

**Subtasks**: ST-024 map picker component (tap, drag) · ST-025 coordinate fields with `normalizeDigits()` and sync · ST-026 server coordinate parsing and rounding

### US-011 · Reject a location outside Saudi Arabia
Epic: EP-02 · Role: admin, data_entry · Priority: Must
Traces to: FR-014, BR-004 · Decision: D-027

**As a** System Administrator
**I want** locations outside Saudi Arabia rejected
**So that** wrongly placed assets (e.g. swapped coordinates) don't enter the data

**Acceptance criteria**
- AC1 — Given location P (Riyadh), Jeddah or Dammam, When saving, Then the asset is saved.
- AC2 — Given location Manama (Bahrain), Doha (Qatar) or Gulf water 27.000000, 51.000000, When saving, Then the save is refused with `msg.outside_ksa` ("This location is outside Saudi Arabia…") and nothing is saved.
- AC3 — Given swapped P (latitude 46.675300, longitude 24.713600), When saving, Then the save is refused with `msg.outside_ksa`.
- AC4 — Given a point 100 m inside the KSA boundary polygon, Then it is saved; given a point 100 m outside the polygon, Then it is refused; given a point exactly on a vertex of the polygon, Then it is saved.
- AC5 — Given `admin1` sends the API request directly with the Manama point, Then the response is a validation error and nothing is saved (the server checks, not only the UI).
- AC6 — Given an existing asset at P, When `de1` edits it and moves it to Manama, Then the save is refused and the asset stays at P.

**Subtasks**: ST-027 load KSA boundary into `boundary` table (type `country`) · ST-028 `ST_Covers` check in create/update service · ST-029 message AR/EN and tests with the listed points

### US-012 · Attach 1 to 3 photos
Epic: EP-02 · Role: admin, data_entry · Priority: Must
Traces to: FR-015, BR-003 · Decision: D-013

**As a** Data Entry user
**I want** to attach between 1 and 3 photos of the asset
**So that** others can see what the asset looks like and its condition

**Acceptance criteria**
- AC1 — Given 0 photos, When saving, Then "Add at least one photo" / "أضف صورة واحدة على الأقل" appears and nothing is saved.
- AC2 — Given 1 photo, Then it saves; given 3 photos, Then it saves.
- AC3 — Given 3 photos attached, Then the Add photo action is hidden; a direct API request with 4 photos is refused with "You can add up to 3 photos" and nothing is saved.
- AC4 — Given a JPG of exactly 10 MB (10,485,760 bytes), Then it is accepted; given one of 10,485,761 bytes, Then it is refused with "Each photo must be 10 MB or less" (ASSUMPTION Q-028).
- AC5 — Given a `.gif` file, or a `.jpg` file whose content is not an image, Then it is refused with "Only JPG, PNG or HEIC photos"; given a HEIC photo from an iPhone, Then it is accepted and its thumbnail displays in Chrome on desktop (ASSUMPTION Q-028).
- AC6 — Given 2 attached photos, When I remove one before saving, Then 1 thumbnail remains and the asset saves with 1 photo.
- AC7 — Given a phone, When I choose Add photo, Then I can take a photo with the camera or pick one from the gallery.
- AC8 — AC-UI for the photo area (thumbnails, Remove, messages).

**Subtasks**: ST-030 photo upload API with size/type/count checks and file storage · ST-031 photo picker with thumbnails and Remove · ST-032 photo display (thumbnail and full size)

### US-013 · Warn about a nearby asset of the same category
Epic: EP-02 · Role: admin, data_entry · Priority: Must
Traces to: FR-016, BR-005, BR-006, BR-009 · Decision: D-002

**As a** Data Entry user
**I want** to be warned when I place an asset close to an existing asset of the same category
**So that** the same asset isn't registered twice

**Acceptance criteria** (existing asset `GA-000010` "Street light A", category Street lights, at P; Street lights distance 10 m)
- AC1 — Given a new Street lights asset 9.9 m from P, When saving, Then nothing is saved yet and a dialog lists `GA-000010`, "Street light A", "10 m" (rounded whole metres) with **Save anyway** and **Cancel**.
- AC2 — Given a new Street lights asset exactly 10.0 m from P, When saving, Then the warning appears (the limit is inclusive; ASSUMPTION Q-044).
- AC3 — Given a new Street lights asset 10.1 m from P, When saving, Then it saves with no warning.
- AC4 — Given a new Trees asset 1 m from P, When saving, Then it saves with no warning (different category).
- AC5 — Given `GA-000010` is soft-deleted, When a Street lights asset is saved 1 m from P, Then no warning appears.
- AC6 — Given the warning, When I choose Cancel, Then nothing is saved and the form still holds every value and photo I entered.
- AC7 — Given the warning, When I choose Save anyway, Then the asset is saved and its history shows "Nearby warning confirmed: GA-000010".
- AC8 — Given 7 Street lights assets within 10 m, Then the dialog lists the 5 nearest, nearest first.
- AC9 — Given the Street lights distance is changed to 25 m (US-030), When a Street lights asset is saved 20 m from P, Then the warning appears.
- AC10 — Given an API request without the Save anyway confirmation for a nearby case, Then the server returns the nearby list and saves nothing.
- AC11 (permission) — Covered by US-009 AC8 (Viewer cannot add).
- AC12 — AC-UI for the warning dialog; distances in Arabic-Indic digits in Arabic.

**Subtasks**: ST-033 nearby query (`ST_DWithin` on geography, same category, not deleted, exclude self, limit 5) + tests from the geo-postgis table · ST-034 confirm flag and history marker · ST-035 warning dialog AR/EN

### US-014 · Edit an asset
Epic: EP-02 · Role: admin, data_entry · Priority: Must
Traces to: FR-017, FR-016, BR-005, BR-016 · Decision: D-004, D-006

**As a** Data Entry user
**I want** to edit an asset's data, including its status
**So that** the record stays correct when the asset changes or needs maintenance

**Acceptance criteria**
- AC1 — Given `GA-000010` has status Good condition, When `de1` changes it to Needs maintenance and saves, Then details and list show Needs maintenance and the history shows "Status: Good condition → Needs maintenance" by `de1`.
- AC2 — Given the edit form, Then asset number and registration date are shown read-only.
- AC3 — Given `GA-000010` is the only Street lights asset near P, When `de1` edits its notes without moving it, Then no nearby warning appears (it does not warn about itself).
- AC4 — Given `GA-000011` (Street lights) is 30 m from `GA-000010`, When `de1` moves `GA-000011` to 5 m from `GA-000010`, Then the nearby warning lists `GA-000010` (US-013 rules apply).
- AC5 — Given `GA-000012` is a Trees asset 3 m from `GA-000010`, When `de1` changes its category to Street lights without moving it, Then the nearby warning lists `GA-000010` (ASSUMPTION Q-029).
- AC6 — Given an asset with 1 photo, When `de1` removes it and adds none, Then the save is refused with "Add at least one photo".
- AC7 — Given an imported asset with no photo (BR-016), When `de1` edits its status and saves without adding a photo, Then the save is refused with "Add at least one photo"; with 1 photo added, it saves (ASSUMPTION Q-025).
- AC8 — Given validation rules of US-009–US-012, Then the same messages appear on edit.
- AC9 (permission) — Given `viewer1`, Then no Edit action appears on details; AC-API for `PUT /api/assets/{id}`.
- AC10 — AC-UI for the Edit asset form.

**Subtasks**: ST-036 update API (diff old → new for history, nearby on location/category change) · ST-037 Edit form reusing the Add form · ST-038 photo add/remove on edit

### US-015 · Delete an asset (soft delete)
Epic: EP-02 · Role: admin · Priority: Must
Traces to: FR-018, BR-007, BR-008 · Decision: D-004, D-005, D-014

**As a** System Administrator
**I want** to delete an asset that was registered by mistake or no longer exists
**So that** it no longer appears in the data, while its record is kept

**Acceptance criteria**
- AC1 — Given `GA-000010` on its details, When `admin1` chooses Delete, Then a dialog shows "Delete GA-000010 – Street light A?" with Delete and Cancel.
- AC2 — Given the dialog, When `admin1` chooses Cancel, Then nothing changes.
- AC3 — Given the dialog, When `admin1` chooses Delete, Then `GA-000010` no longer appears in the list, search, map, dashboard counts or category asset count, and appears in Deleted assets (US-044).
- AC4 — Given `GA-000010` was deleted, Then its record and photos are still in the database and its history shows "Deleted" by `admin1` with the time.
- AC5 (permission) — Given `de1` or `viewer1`, Then no Delete action appears; AC-API for `DELETE /api/assets/{id}`.
- AC6 — AC-UI for the delete dialog.

**Subtasks**: ST-039 soft-delete API (`deleted_at`, `deleted_by`) and exclusion in all queries · ST-040 delete dialog AR/EN

### US-016 · Use my current location
Epic: EP-02 · Role: admin, data_entry · Priority: Should (reason: speeds up field registration on a phone; tapping the map already works; ASSUMPTION Q-043; needs HTTPS, Q-030)
Traces to: FR-013

**As a** Data Entry user in the field
**I want** to fill the location from my phone's GPS
**So that** I don't have to find the spot on the map by hand

**Acceptance criteria**
- AC1 — Given location permission is allowed and the device reports P, When I tap "Use my current location", Then the marker and the fields show P.
- AC2 — Given permission is refused, When I tap it, Then the message "Location access is off. Tap the map to set the location." appears and the form stays usable.
- AC3 — Given no position within 15 seconds, Then the message "Couldn't get your location. Tap the map to set the location." appears.
- AC4 — Given the GPS returns a point outside KSA, When saving, Then US-011 rules apply.
- AC5 — AC-UI for the button and messages.

**Subtasks**: ST-041 geolocation button with timeout and messages

### US-017 · Register an asset in the field on a phone
Epic: EP-02 · Role: data_entry, admin · Priority: Must
Traces to: FR-011, FR-012, FR-015, NFR-003, NFR-006 · Decision: brief (phones)

**As a** Data Entry user standing next to an asset
**I want** to complete the whole registration on my phone
**So that** I record the asset on the spot without a computer

**Acceptance criteria**
- AC1 — Given a phone browser at 375 × 667 px (Safari iOS and Chrome Android), When `de1` adds an asset with name, category, status, location by tapping the map, 3 camera photos and notes, Then every field, the map and the Save button are reachable without horizontal scrolling, and the asset is saved.
- AC2 — Given the on-screen keyboard is open on the coordinate fields, Then a numeric keyboard is offered and the fields stay visible.
- AC3 — Given the nearby warning appears on the phone, Then Save anyway and Cancel are both visible without scrolling the page.
- AC4 — Given 3 photos of 10 MB each, When saving on the local network, Then the save completes within 10 s (NFR-006, ASSUMPTION Q-042).
- AC5 — Given the phone opens the app over HTTPS (Q-030), Then the camera and the location permission prompts work.
- AC6 — AC-UI for the whole flow in Arabic at 375 px.

**Subtasks**: ST-042 phone layout of the Add asset form and map picker · ST-043 end-to-end phone test (Playwright mobile viewport)

---

## EP-03 · Asset list, search, filter and details

### US-018 · Browse the asset list
Epic: EP-03 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-020, BR-007 · Decision: brief

**As a** Viewer
**I want** to see a list of all assets
**So that** I can find and review assets without the map

**Acceptance criteria**
- AC1 — Given 10,000 non-deleted assets, When `viewer1` opens the list, Then it shows asset number, name, category, status and registration date, a total of 10,000 (Arabic: ١٠٬٠٠٠), and is paged; the first page loads within 2 s (NFR-006).
- AC2 — Given 1 soft-deleted asset among 10,001, Then the total shows 10,000 and the deleted asset is not listed.
- AC3 — Given no assets match, Then "No assets found" / "لا توجد أصول" appears.
- AC4 — Given the Arabic UI, Then category names show in Arabic and status labels in Arabic; in English, both in English.
- AC5 — Given an imported asset without a photo, Then the list shows "No photo" for it.
- AC6 — AC-UI for the list (at 375 px the list may become cards; no page-level horizontal scroll).

**Subtasks**: ST-044 list API with paging, total count, deleted excluded · ST-045 list screen (table on desktop, cards on phone)

### US-019 · Search by asset number or name
Epic: EP-03 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-021, BR-022 · Decision: brief, D-025

**As a** Viewer
**I want** to search assets by number or name
**So that** I find a specific asset quickly

**Acceptance criteria**
- AC1 — Given `GA-000123` exists, When I search `GA-000123`, `000123`, `٠٠٠١٢٣` or `GA-٠٠٠١٢٣`, Then `GA-000123` is in the results.
- AC2 — Given an asset named `أشجار الحديقة`, When I search `اشجار`, Then it is found; given `مدرسة` stored, When I search `مدرسه`, Then it is found; given `مستشفى`, When I search `مستشفي`, Then it is found.
- AC3 — Given an asset named `Light Pole 12`, When I search `light pole`, Then it is found.
- AC4 — Given a name stored with tashkeel `شَجَرَة`, When I search `شجره`, Then it is found.
- AC5 — Given a search with no match `zzz`, Then "No assets found" appears.
- AC6 — Given a soft-deleted asset named `Tree X`, When I search `Tree X`, Then it is not found.
- AC7 — AC-UI for the search box (accepts Arabic-Indic digits from an Arabic keyboard).

**Subtasks**: ST-046 shared `normalizeArabic()` (also used by CSV import) + unit tests · ST-047 search on normalized columns · ST-048 search box

### US-020 · Filter by category and status
Epic: EP-03 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-022, FR-025 · Decision: brief

**As a** Viewer
**I want** to filter assets by category and status
**So that** I see, for example, only street lights that need maintenance

**Acceptance criteria**
- AC1 — Given 6 Street lights (4 Good condition, 2 Needs maintenance) and 4 Trees, When I filter category Street lights and status Needs maintenance, Then exactly 2 assets show.
- AC2 — Given I select categories Street lights and Trees, Then all 10 show (OR within one filter).
- AC3 — Given filter Street lights and search `Pole`, Then only Street lights whose number or name matches `Pole` show (AND between filters).
- AC4 — Given filters set on the list, When I switch to the map and back, Then the same filters are still applied.
- AC5 — Given Clear filters, Then all 10 show.
- AC6 — AC-UI for the filter panel (on phone, opens as a panel and shows the number of active filters).

**Subtasks**: ST-049 filter parameters in list/map API · ST-050 filter panel shared by list and map

### US-021 · Filter by district or municipality
Epic: EP-03 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-023, NFR-013 · Decision: D-016, D-020

**As a** Viewer
**I want** to filter assets by district or municipality
**So that** I see the assets of one area

**Acceptance criteria**
- AC1 — Given 3 assets inside Al Olaya and 2 inside Al Malaz, When I filter district Al Olaya, Then exactly 3 show (list and map).
- AC2 — Given an asset exactly on the Al Olaya border, When I filter Al Olaya, Then it is included.
- AC3 — Given the filter Al Olaya and category Trees, Then only Trees inside Al Olaya show.
- AC4 — Given the district list, Then names show in the UI language (Arabic/English), sorted alphabetically.
- AC5 — Given a municipality is chosen, Then only assets inside that municipality show.
- AC6 — Given no district or municipality boundaries are loaded, Then the picker is shown disabled with "Boundaries are not available" and the other filters still work (ASSUMPTION Q-026).
- AC7 — AC-UI for the district/municipality picker.

**Subtasks**: ST-051 load sample district and municipality boundaries (one module) · ST-052 `ST_Covers` filter · ST-053 district/municipality picker

### US-022 · Filter by registration date
Epic: EP-03 · Role: admin, data_entry, viewer · Priority: Should (reason: D-026 defines how date filters look, but the brief does not require a date filter)
Traces to: FR-024, BR-019 · Decision: D-026

**As a** Viewer
**I want** to filter assets by registration date range
**So that** I see what was registered in a given period

**Acceptance criteria**
- AC1 — Given assets registered on 2026-12-01, 2026-12-05 and 2026-12-10, When I filter from 2026-12-05 to 2026-12-10, Then the last two show (both ends inclusive).
- AC2 — Given the date picker, Then it uses the Gregorian calendar and shows the Hijri date next to each chosen value (e.g. 10 December 2026 — 1 Rajab 1448 AH).
- AC3 — Given "from" later than "to", Then "The start date must be before the end date" appears and the filter is not applied.
- AC4 — AC-UI for the date filter.

**Subtasks**: ST-054 date range parameter · ST-055 date filter with Hijri display

### US-023 · View an asset's details
Epic: EP-03 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-019, BR-019 · Decision: brief, D-026

**As a** Viewer
**I want** to open an asset and see all its data
**So that** I know what it is, where it is and its condition

**Acceptance criteria**
- AC1 — Given `GA-000010`, When `viewer1` opens it, Then they see asset number, name, category, status (text + icon), coordinates, a small map with the marker, all photos, notes and registration date in Hijri and Gregorian.
- AC2 — Given a photo thumbnail, When tapped, Then the photo opens full size and can be closed.
- AC3 — Given `viewer1`, Then no Edit, Delete or History action appears; given `de1`, Then Edit appears but not Delete or History; given `admin1`, Then Edit, Delete and History appear.
- AC4 — Given `/assets/GA-000099` is soft-deleted, When `viewer1` or `de1` open it by URL, Then "Asset not found" appears (`404`).
- AC5 — AC-UI for the details screen (coordinates and asset number LTR-isolated, Arabic-Indic digits in Arabic).

**Subtasks**: ST-056 asset details API · ST-057 details screen with mini map and photo viewer

---

## EP-04 · Interactive map

### US-024 · See all assets on the map by status
Epic: EP-04 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-026, FR-027, NFR-005, NFR-006, NFR-014 · Decision: brief

**As a** Viewer
**I want** to see all assets on a map, with their status visible
**So that** I understand where assets are and which need attention

**Acceptance criteria**
- AC1 — Given 10,000 non-deleted assets, When `viewer1` opens the map on desktop, Then all are shown (clustered with counts where they overlap) within 3 s (NFR-006).
- AC2 — Given zooming in to street level, Then clusters split into single markers.
- AC3 — Given one asset of each status, Then each marker has a different colour **and** a different icon shape, and a legend lists Good condition, Needs maintenance, Out of service in the UI language.
- AC4 — Given a soft-deleted asset, Then it does not appear on the map.
- AC5 — AC-UI for the map screen: the map is not mirrored; zoom and layer controls are on the start side; legend translated.

**Subtasks**: ST-058 map data API (GeoJSON, filters applied) · ST-059 map screen with client clustering · ST-060 status markers and legend

### US-025 · See an asset's data by selecting it on the map
Epic: EP-04 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-028 · Decision: brief

**As a** Viewer
**I want** to tap a marker and see that asset's data
**So that** I can identify an asset directly from the map

**Acceptance criteria**
- AC1 — Given marker `GA-000010`, When tapped, Then a popup shows `GA-000010`, "Street light A", Street lights, Good condition and the first photo as a thumbnail.
- AC2 — Given the popup, When I choose "View details", Then the details of `GA-000010` open (US-023).
- AC3 — Given an imported asset without a photo, Then the popup shows "No photo" instead of a thumbnail.
- AC4 — AC-UI for the popup at 375 px (fits inside the screen).

**Subtasks**: ST-061 marker popup

### US-026 · Search and filter on the map
Epic: EP-04 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-025, FR-026 · Decision: brief

**As a** Viewer
**I want** the map to show only the assets matching my search and filters
**So that** I can see, for example, where the out-of-service assets are

**Acceptance criteria**
- AC1 — Given status filter Out of service matching 12 assets, Then the map shows exactly 12 markers (counting cluster totals) and the result count shows 12.
- AC2 — Given search `GA-000010` on the map, Then the map shows only that asset and centres on it.
- AC3 — Given filters set on the map, When I switch to the list, Then the list shows the same 12 assets.
- AC4 — Given no match, Then the map shows no markers and "No assets found" appears.

**Subtasks**: ST-062 connect shared filter state to map · ST-063 centre-on-result behaviour

### US-027 · Show district and municipality boundaries on the map
Epic: EP-04 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-029, NFR-013 · Decision: D-016, D-020

**As a** Viewer
**I want** to switch district and municipality boundaries on and off
**So that** I can see which area an asset belongs to

**Acceptance criteria**
- AC1 — Given the map opens, Then both boundary layers are off.
- AC2 — Given I turn on Districts, Then district outlines with their names in the UI language appear; Municipalities stay off.
- AC3 — Given both are on, When I turn off Districts, Then only municipality outlines remain.
- AC4 — Given any role, Then there is no action to edit a boundary.
- AC5 — AC-UI for the layer control.

**Subtasks**: ST-064 boundaries API (read-only, from the boundary module) · ST-065 layer toggle control

---

## EP-05 · Categories

### US-028 · View the categories
Epic: EP-05 · Role: admin, data_entry · Priority: Must
Traces to: FR-030, FR-034, BR-007 · Decision: brief, D-014

**As a** Data Entry user
**I want** to see all categories with their nearby distance and number of assets
**So that** I know which categories exist and how they are set up

**Acceptance criteria**
- AC1 — Given a new installation, Then the list shows أعمدة الإنارة / Street lights, الأشجار / Trees, اللوحات الإرشادية / Guide signs, each 10 m and 0 assets (ASSUMPTION Q-037).
- AC2 — Given 6 Street lights assets of which 1 is soft-deleted, Then Street lights shows 5 assets.
- AC3 (permission) — Given `viewer1`, Then Categories is not in the menu; AC-API for the category-management endpoints. (Reading category names for filters stays allowed for all roles.)
- AC4 — AC-UI for the category list.

**Subtasks**: ST-066 category table, seed data, list API with counts · ST-067 categories screen

### US-029 · Add a category
Epic: EP-05 · Role: admin, data_entry · Priority: Must
Traces to: FR-031, BR-006, BR-017 · Decision: D-002, D-014, D-015

**As a** Data Entry user
**I want** to add a new category with Arabic and English names and a nearby distance
**So that** new types of assets can be registered

**Acceptance criteria**
- AC1 — Given I add `حاويات النفايات` / `Waste bins` with the prefilled distance 10, Then it appears in the list and in the category drop-downs of the asset form and filters.
- AC2 — Given the English name is empty, Then "English name is required" appears and nothing is saved; same for the Arabic name.
- AC3 — Given the distance 1, Then it saves; 100, Then it saves; 0 or 101 or 2.5, Then "Enter a whole number from 1 to 100" appears (ASSUMPTION Q-037).
- AC4 — Given `الاشجار` (without hamza) as Arabic name or `trees` as English name, Then "A category with this name already exists" appears (ASSUMPTION Q-031).
- AC5 — Given the distance typed as `١٥`, Then it saves as 15.
- AC6 (permission) — Given `viewer1`, AC-API for `POST /api/categories`.
- AC7 — AC-UI for the category form.

**Subtasks**: ST-068 create category API with validation · ST-069 category form AR/EN

### US-030 · Edit a category and its nearby distance
Epic: EP-05 · Role: admin, data_entry · Priority: Must
Traces to: FR-032, BR-006 · Decision: D-002, D-014

**As a** Data Entry user
**I want** to change a category's names or nearby distance
**So that** the nearby warning fits that type of asset

**Acceptance criteria**
- AC1 — Given Street lights at 10 m, When I change it to 25 and save, Then the next Street lights asset saved 20 m from an existing one shows the nearby warning (US-013 AC9).
- AC2 — Given the change to 25 m, Then existing assets are not changed or re-checked.
- AC3 — Given I rename the English name to `Street lamps`, Then every screen in English shows `Street lamps`; existing assets keep their category.
- AC4 — Given the validation rules of US-029, Then the same messages appear on edit.
- AC5 (permission) — Given `viewer1`, AC-API for `PUT /api/categories/{id}`.

**Subtasks**: ST-070 update category API · ST-071 edit mode of the category form

### US-031 · Delete an unused category
Epic: EP-05 · Role: admin, data_entry · Priority: Should (reason: a wrong category can be renamed instead; deleting is a convenience; ASSUMPTION Q-031)
Traces to: FR-033, BR-023 · Decision: brief

**As a** Data Entry user
**I want** to delete a category that was created by mistake
**So that** the category list stays clean

**Acceptance criteria**
- AC1 — Given `Waste bins` has 0 assets (none deleted either), When I delete it and confirm, Then it disappears from the list and from all drop-downs.
- AC2 — Given Trees has 4 assets, Then delete is refused with "This category is used by 4 assets and can't be deleted".
- AC3 — Given `Benches` has 0 visible assets but 1 soft-deleted asset, Then delete is refused with the same message showing 1.
- AC4 (permission) — Given `viewer1`, AC-API for `DELETE /api/categories/{id}`.

**Subtasks**: ST-072 delete category API with usage check · ST-073 delete action and message

---

## EP-06 · Dashboard

### US-032 · View the dashboard
Epic: EP-06 · Role: admin · Priority: Must
Traces to: FR-035, BR-007, NFR-006 · Decision: brief, D-014

**As a** System Administrator
**I want** a simple dashboard with asset totals by category and status
**So that** I see the overall state of the assets at a glance

**Acceptance criteria**
- AC1 — Given 10 non-deleted assets (6 Street lights, 4 Trees, 0 Guide signs; statuses 5 Good condition, 3 Needs maintenance, 2 Out of service) and 1 soft-deleted asset, When `admin1` opens the dashboard, Then it shows total 10; Street lights 6, Trees 4, Guide signs 0; Good condition 5, Needs maintenance 3, Out of service 2.
- AC2 — Given `admin1` adds a Trees asset and reopens the dashboard, Then total 11 and Trees 5.
- AC3 — Given 10,000 assets, Then the dashboard loads within 2 s (NFR-006).
- AC4 — Given the Arabic UI, Then all numbers use Arabic-Indic digits (e.g. ١٠) and labels are Arabic; status is shown with text, not colour alone.
- AC5 (permission) — Given `de1` or `viewer1`, Then Dashboard is not in the menu and its URL shows the "You don't have permission" page; AC-API for `GET /api/dashboard`.
- AC6 — AC-UI for the dashboard.

**Subtasks**: ST-074 dashboard counts API · ST-075 dashboard screen (counts and simple bar charts)

---

## EP-07 · CSV import and Excel template

### US-033 · Download the Excel template
Epic: EP-07 · Role: admin, data_entry · Priority: Must
Traces to: FR-036, NFR-010 · Decision: D-008, D-018

**As a** Data Entry user
**I want** an Excel template with the required columns and examples
**So that** I can prepare existing records correctly for import

**Acceptance criteria**
- AC1 — Given I download the template, Then it is an `.xlsx` that opens in Excel 2016 without warnings, with a data sheet whose header is `name, category, status, latitude, longitude, notes` and 3 filled sample rows inside KSA.
- AC2 — Given the data sheet in Excel 2016, Then the category cells offer a drop-down with the current category names and the status cells a drop-down with the 3 statuses.
- AC3 — Given a category `Waste bins` was added today, When I download the template, Then `Waste bins` is in the drop-down.
- AC4 — Given the instructions sheet, Then it explains in Arabic and English: required fields, KSA-only locations, duplicate and nearby handling, and how to save as "CSV UTF-8 (Comma delimited)".
- AC5 — Given the template is saved from Excel 2016 as CSV with the 3 sample rows unchanged, When imported, Then the 3 rows are saved (round trip, NFR-010).
- AC6 (permission) — Given `viewer1`, Then no template download appears; AC-API for the template endpoint.

**Subtasks**: ST-076 template generator (.xlsx, validation lists, no newer functions) · ST-077 instructions text AR/EN · ST-078 Excel 2016 round-trip test

### US-034 · Import assets from a CSV file
Epic: EP-07 · Role: admin, data_entry · Priority: Must
Traces to: FR-037, FR-038, FR-041, BR-015, BR-016, BR-020 · Decision: D-008, D-027

**As a** Data Entry user
**I want** to upload a CSV of existing assets and see which rows were saved or rejected
**So that** I don't have to type existing records one by one

**Acceptance criteria**
- AC1 — Given a CSV of 5 valid rows (UTF-8 with BOM, Arabic names), When imported, Then 5 assets are saved with new asset numbers, today's registration date, no photos, and the report shows Saved 5.
- AC2 — Given the same file without BOM, Then the result is the same and the Arabic names are identical.
- AC3 — Given row 3 has an empty name, row 4 category `Bridges` (not existing), row 5 status `Broken`, row 6 latitude `abc`, row 7 the Manama point, Then those 5 rows are Rejected with the reasons "Asset name is required", "Unknown category", "Unknown status", "Invalid latitude", "Outside Saudi Arabia", and every other valid row is saved.
- AC4 — Given a row with swapped P (latitude 46.675300, longitude 24.713600), Then it is Rejected "Outside Saudi Arabia".
- AC5 — Given latitude `٢٤٫٧١٣٦` and longitude `٤٦٫٦٧٥٣`, Then the row is saved at 24.713600, 46.675300.
- AC6 — Given status `يحتاج إلى صيانة`, `Needs maintenance` or `needs_maintenance`, Then each is accepted as Needs maintenance; category `الأشجار` or `Trees` both match Trees.
- AC7 — Given a file with 10,000 data rows, Then it is processed; with 10,001 rows, or larger than 10 MB, or without the `latitude` column, Then the whole file is refused with a message and nothing is saved (ASSUMPTION Q-039).
- AC8 — Given the report, Then it shows counts of Saved, Saved – nearby, Duplicate, Rejected, and each non-plain row with row number (header = row 1), result and reason in the UI language.
- AC9 — Given each saved row, Then the asset history shows "Created by import" with the user and time.
- AC10 (permission) — Given `viewer1`, Then Import is not in the menu; AC-API for `POST /api/imports`.
- AC11 — AC-UI for the upload screen and the report.

**Subtasks**: ST-079 CSV reader (BOM, encoding, header check, limits) · ST-080 row validation reusing the asset validation service · ST-081 import report screen · ST-082 history entries for imported rows

### US-035 · Skip exact duplicates and flag nearby rows in an import
Epic: EP-07 · Role: admin, data_entry · Priority: Must
Traces to: FR-039, FR-040, BR-013, BR-014, BR-022 · Decision: D-031

**As a** Data Entry user
**I want** exact duplicates skipped and near matches flagged during import
**So that** re-importing a file doesn't create copies, and I can review near matches

**Acceptance criteria** (existing `GA-000010` "Street light A", Street lights, at P)
- AC1 — Given a row Street lights, P, name `Street light A`, Then it is not saved and is reported "Duplicate of GA-000010".
- AC2 — Given the same row with name `street light a` and status Out of service and different notes, Then it is still a Duplicate (status and notes not compared; case ignored).
- AC3 — Given an existing asset named `أشجار الحديقة` (Trees, at Jeddah) and a row `اشجار الحديقة`, Trees, Jeddah, Then it is a Duplicate (Arabic normalization).
- AC4 — Given a row Street lights at P with latitude 24.7136004 (rounds to 24.713600) and name `Street light A`, Then it is a Duplicate; with latitude 24.713601, Then it is not a duplicate and is "Saved – nearby: GA-000010".
- AC5 — Given a row Street lights 5 m from P with name `Street light B`, Then it is saved and reported "Saved – nearby: GA-000010".
- AC6 — Given a row Trees at P with name `Street light A`, Then it is saved with no flag (different category).
- AC7 — Given `GA-000010` is soft-deleted, and the row Street lights, P, `Street light A`, Then the row is saved (no duplicate, no nearby flag).
- AC8 — Given rows 2 and 3 of the same file are identical and valid, Then row 2 is saved and row 3 is a Duplicate of the asset created from row 2 (ASSUMPTION Q-032).
- AC10 — Given row 2 (Trees, Jeddah, `Tree 1`) and row 3 (Trees, 4 m from Jeddah, `Tree 2`) in the same file and no existing Trees near Jeddah, Then both are saved and row 3 is reported "Saved – nearby" with the asset number created from row 2 (ASSUMPTION Q-032).
- AC9 — Given 12 m from P in Street lights (10 m distance), Then the row is saved without a nearby flag.

**Subtasks**: ST-083 exact-duplicate check (category + rounded location + normalized name, not deleted) · ST-084 nearby flag using the US-013 query · ST-085 tests from the geo-postgis CSV table

### US-036 · Download the import report
Epic: EP-07 · Role: admin, data_entry · Priority: Should (reason: the on-screen report is enough to act; a file helps fix large imports)
Traces to: FR-042 · Decision: D-031

**As a** Data Entry user
**I want** to download the import report
**So that** I can fix rejected rows in Excel and import them again

**Acceptance criteria**
- AC1 — Given an import with 2 Rejected rows, When I download the report, Then I get a CSV (UTF-8 with BOM) with columns row number, result, reason, asset number, which, opened in Excel 2016 by double-click, shows the Arabic reasons as Arabic letters (not `Ø§...` characters).
- AC2 — Given the report file, Then it lists every row of the import with its result, and saved rows have their asset number.

**Subtasks**: ST-086 report CSV export

---

## EP-08 · Geofencing

### US-037 · Turn geofencing on for a Data Entry user and assign districts
Epic: EP-08 · Role: admin · Priority: Must
Traces to: FR-043, BR-012 · Decision: D-010, D-012, D-019, D-030

**As a** System Administrator
**I want** to limit a Data Entry user to one or more districts
**So that** each field team only registers and edits assets in its own area

**Acceptance criteria**
- AC1 — Given `de2` is a Data Entry user, When I turn geofencing On and select Al Olaya and Al Malaz and save, Then the Users list shows geofencing On for `de2` and the account shows both districts.
- AC2 — Given I turn geofencing On with no district selected, Then "Select at least one district" appears and the setting is not saved (ASSUMPTION Q-040).
- AC8 — Given no district boundaries are loaded, Then the district picker is shown disabled with "District boundaries are not available" (ASSUMPTION Q-026).
- AC3 — Given `de2` has geofencing On, When I turn it Off, Then `de2` can add assets anywhere in KSA.
- AC4 — Given an admin or Viewer account, Then no geofencing option appears, and an API request to set geofencing on such an account is refused.
- AC5 — Given the district picker, Then it lists the districts from the district boundary layer in the UI language.
- AC6 (permission) — Given `de1` or `viewer1`, AC-API for the geofence settings endpoint.
- AC7 — AC-UI for the geofencing section.

**Subtasks**: ST-087 `user_district` table and settings API · ST-088 geofencing section (toggle + multi-select districts) on the Data Entry account

### US-038 · Block a geofenced user from adding an asset outside their districts
Epic: EP-08 · Role: data_entry · Priority: Must
Traces to: FR-044, BR-012 · Decision: D-010, D-012, D-019, D-030

**As a** System Administrator
**I want** a geofenced Data Entry user blocked from adding assets outside their districts
**So that** teams can't register assets in areas they are not responsible for

**Acceptance criteria** (`de2` geofencing On, districts Al Olaya and Al Malaz)
- AC1 — Given a location inside Al Olaya, When `de2` saves, Then the asset is saved.
- AC2 — Given a location exactly on the Al Olaya border, Then it is saved.
- AC3 — Given a location inside Al Malaz (the second district), Then it is saved.
- AC4 — Given Jeddah (outside both districts, inside KSA), Then the save is blocked with "You can only save assets inside your assigned districts: Al Olaya, Al Malaz" / "لا يمكنك حفظ أصل خارج الأحياء المسندة إليك: العليا، الملز" and nothing is saved; there is no Save anyway option.
- AC5 — Given a location 10 m outside the Al Olaya border, Then the save is blocked.
- AC6 — Given `de2` sends the API request directly with Jeddah, Then the response is `403` with the same message and nothing is saved.
- AC7 — Given `admin1` saves at Jeddah, Then it is saved (admins are never geofenced); given `de1` (geofencing Off) at Jeddah, Then it is saved.
- AC8 — Given a location both outside KSA and outside the districts, Then the KSA message (`msg.outside_ksa`) is shown.
- AC9 — Given no district boundaries are loaded, When `de2` saves at any location, Then the save is blocked with "District boundaries are not available. You can't save assets until they are restored." (`msg.boundaries_unavailable`); `admin1` and `de1` can still save (ASSUMPTION Q-026).

**Subtasks**: ST-089 geofence check (`ST_Covers`) in the create service · ST-090 blocked message AR/EN with district names · ST-091 tests: inside / border / outside / second district / off / admin

### US-039 · Block a geofenced user from editing or moving an asset outside their districts
Epic: EP-08 · Role: data_entry · Priority: Must
Traces to: FR-045, BR-012 · Decision: D-010, D-012

**As a** System Administrator
**I want** a geofenced Data Entry user blocked from editing assets outside their districts
**So that** teams only change assets in their own area

**Acceptance criteria** (`de2` geofencing On, district Al Olaya only)
- AC1 — Given `GA-000020` inside Al Olaya, When `de2` changes its status, Then it is saved.
- AC2 — Given `GA-000020`, When `de2` moves it to another point inside Al Olaya, Then it is saved.
- AC3 — Given `GA-000020`, When `de2` moves it to Jeddah, Then the save is blocked with `msg.geofence_blocked` and the asset stays at its old location.
- AC4 — Given `GA-000030` at Jeddah (outside Al Olaya), When `de2` changes only its status through the API, Then the save is blocked with `403` (ASSUMPTION Q-027).
- AC5 — Given `GA-000030` at Jeddah, When `de2` tries to move it into Al Olaya through the API, Then the save is blocked (ASSUMPTION Q-027: both the current and the new location must be inside).
- AC6 — Given `de2` can view `GA-000030` in list, map and details (geofencing never limits viewing), Then the Edit action is hidden for it, and a direct API request returns `403`.

**Subtasks**: ST-092 geofence check on update (current and new location) · ST-093 hide Edit for out-of-district assets · ST-094 tests

### US-040 · Apply geofencing to CSV import
Epic: EP-08 · Role: data_entry · Priority: Must
Traces to: FR-046, BR-012, BR-015 · Decision: D-012, D-031

**As a** System Administrator
**I want** import rows outside a geofenced user's districts rejected
**So that** the import can't be used to get around geofencing

**Acceptance criteria** (`de2` geofencing On, district Al Olaya)
- AC1 — Given a file with 2 rows inside Al Olaya, 1 row on the Al Olaya border and 1 row at Jeddah, When `de2` imports it, Then 3 rows are saved and the Jeddah row is Rejected "Outside your assigned districts".
- AC2 — Given `admin1` imports the same file, Then all 4 rows are saved.
- AC3 — Given a row outside KSA, Then the reason is "Outside Saudi Arabia" (the KSA check comes first).

**Subtasks**: ST-095 geofence check in the import row validator · ST-096 tests

### US-041 · See my assigned districts on the map while adding
Epic: EP-08 · Role: data_entry · Priority: Could (reason: helps the user avoid a blocked save, but the block message already names the districts)
Traces to: FR-047 · Decision: D-012

**As a** geofenced Data Entry user
**I want** my districts outlined on the map when I add or edit an asset
**So that** I place the asset inside my area the first time

**Acceptance criteria**
- AC1 — Given `de2` with districts Al Olaya and Al Malaz opens Add asset, Then both districts are outlined on the map with their names.
- AC2 — Given `de1` (geofencing Off) or `admin1`, Then no district outline is shown by default.
- AC3 — AC-UI: outlines and names readable in Arabic at 375 px.

**Subtasks**: ST-097 own-districts layer on the asset form map

---

## EP-09 · Asset history and deleted assets

### US-042 · Record every change to an asset
Epic: EP-09 · Role: admin, data_entry (actors) · Priority: Must
Traces to: FR-048, BR-009, NFR-009 · Decision: D-006, D-002

**As a** System Administrator
**I want** every change to an asset recorded with who, what and when
**So that** I can trace mistakes and changes of status

**Acceptance criteria**
- AC1 — Given `de1` creates `GA-000040`, Then one history entry "Created" with `de1`, the time and all initial values exists.
- AC2 — Given `de1` changes name `Tree 1` → `Tree 01` and status Good condition → Out of service in one save, Then one entry lists both fields with old → new values.
- AC3 — Given `de1` adds a photo and removes another, Then the entry records "Photo added" and "Photo removed".
- AC4 — Given `de1` saves with no change, Then no entry is written.
- AC5 — Given Save anyway after a nearby warning listing `GA-000010`, Then the entry includes "Nearby warning confirmed: GA-000010".
- AC6 — Given `admin1` deletes and later restores `GA-000040`, Then entries "Deleted" and "Restored" exist with `admin1` and the times.
- AC7 — Given a denied request (403) or a refused save (outside KSA, geofence, validation), Then no entry is written.
- AC8 — Given any role, Then there is no API to edit or delete history entries.

**Subtasks**: ST-098 history table and write helper used by every asset write · ST-099 field diff (old → new) · ST-100 tests per action

### US-043 · View an asset's change history
Epic: EP-09 · Role: admin · Priority: Must
Traces to: FR-049, BR-010, BR-019 · Decision: D-028, D-026

**As a** System Administrator
**I want** to see an asset's change history
**So that** I know who changed what and when

**Acceptance criteria**
- AC1 — Given `GA-000040` with 3 entries, When `admin1` opens History from its details, Then the 3 entries show newest first, each with date and time in Hijri and Gregorian, the user's full name, the action, and changed fields old → new.
- AC2 — Given a status change, Then the old and new status show as labels in the UI language (not keys); given a category change, the category names in the UI language.
- AC3 (permission) — Given `de1` or `viewer1` on the details of `GA-000040`, Then no History action appears; AC-API for `GET /api/assets/{id}/history`.
- AC4 — AC-UI for the history screen (on a phone, entries stack vertically).

**Subtasks**: ST-101 history API (admin only) · ST-102 history screen

### US-044 · View deleted assets
Epic: EP-09 · Role: admin · Priority: Must
Traces to: FR-050, BR-007, BR-008 · Decision: D-029

**As a** System Administrator
**I want** a list of deleted assets
**So that** I can review deletions and find one to restore

**Acceptance criteria**
- AC1 — Given `GA-000010` and `GA-000011` were deleted, When `admin1` opens Deleted assets, Then both show with asset number, name, category, status, deleted by and deleted on (Hijri and Gregorian).
- AC2 — Given a search `GA-000011` in Deleted assets, Then only `GA-000011` shows.
- AC3 — Given no deleted assets, Then "No deleted assets" / "لا توجد أصول محذوفة" appears.
- AC4 (permission) — Given `de1` or `viewer1`, Then Deleted assets is not in the menu and its URL shows the "You don't have permission" page; AC-API for `GET /api/assets/deleted`.
- AC5 — AC-UI for the Deleted assets screen.

**Subtasks**: ST-103 deleted-assets API · ST-104 Deleted assets screen

### US-045 · Restore a deleted asset
Epic: EP-09 · Role: admin · Priority: Must
Traces to: FR-051, BR-008, BR-009 · Decision: D-029

**As a** System Administrator
**I want** to restore an asset that was deleted by mistake
**So that** it comes back with all its data and history

**Acceptance criteria**
- AC1 — Given `GA-000010` is deleted, When `admin1` chooses Restore and confirms, Then `GA-000010` returns to the list, search, map, dashboard counts and nearby checks with the same asset number, registration date, photos and data.
- AC2 — Given the restore, Then the history shows "Restored" by `admin1` with the time, after the earlier "Deleted" entry.
- AC3 — Given the confirm dialog, When `admin1` chooses Cancel, Then the asset stays deleted.
- AC4 (permission) — Given `de1` or `viewer1`, AC-API for `POST /api/assets/{id}/restore`.

**Subtasks**: ST-105 restore API · ST-106 restore action and confirm dialog

---

## EP-10 · Language and layout

### US-046 · Switch between Arabic and English
Epic: EP-10 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-052, NFR-001, NFR-002, BR-017 · Decision: brief, D-015

**As a** user of any role
**I want** to use the system in Arabic or English
**So that** I work in the language I read best

**Acceptance criteria**
- AC1 — Given a first visit, Then the login screen is in Arabic, right-to-left (ASSUMPTION Q-041).
- AC2 — Given I switch to English on any screen, Then that screen is redrawn in English, left-to-right, without losing what I typed in a form.
- AC3 — Given `viewer1` chose English and logs out, When they log in on another device, Then the UI is in English.
- AC4 — Given the English UI, Then category names show their English name; in Arabic, their Arabic name; asset names show as entered in both.
- AC5 — Given every screen in both languages, Then no raw translation key (e.g. `asset.save`) appears and the automated key-parity test passes.
- AC6 — AC-UI for the language switch on every screen.

**Subtasks**: ST-107 i18n setup, `ar.json`/`en.json` with key-parity test · ST-108 language switch and per-user preference · ST-109 `dir`/`lang` on root, logical CSS check

### US-047 · Show numbers in the digits of the chosen language
Epic: EP-10 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-053, BR-018 · Decision: D-025

**As a** user reading Arabic
**I want** numbers shown in Arabic-Indic digits, and to type either form of digits
**So that** the Arabic screens read naturally and my keyboard always works

**Acceptance criteria**
- AC1 — Given the Arabic UI, Then counts, asset numbers, coordinates, distances and dates show Arabic-Indic digits (e.g. `GA-٠٠٠١٢٣`, `٢٤٫٧١٣٦٠٠`, `١٠ م`); in English the same values show Western digits.
- AC2 — Given any numeric or search input, When I type `١٥` or `15`, Then both are accepted and stored as `15`.
- AC3 — Given the API, CSV report, Excel template and URLs, Then they contain only Western digits (e.g. `/assets/GA-000123`).
- AC4 — Given an asset number or coordinates inside an Arabic sentence, Then they display left-to-right and are not reordered.

**Subtasks**: ST-110 shared `normalizeDigits()` + tests · ST-111 number/asset-number formatter with `Intl`

### US-048 · Show dates in Hijri and Gregorian
Epic: EP-10 · Role: admin, data_entry, viewer · Priority: Must
Traces to: FR-054, BR-019 · Decision: D-026

**As a** user in Saudi Arabia
**I want** dates shown in both Hijri and Gregorian
**So that** I can read them in the calendar I use

**Acceptance criteria**
- AC1 — Given an asset registered on 2026-12-10, Then the Arabic details show `١ رجب ١٤٤٨ هـ — ١٠ ديسمبر ٢٠٢٦` and the English details `1 Rajab 1448 AH — 10 December 2026` (Hijri computed with Umm al-Qura).
- AC2 — Given the database and API, Then the stored value is a Gregorian timestamp.
- AC3 — Given a table cell chosen by the Designer for the short form, Then it shows the Gregorian date and the Hijri date appears in a tooltip (and on tap on a phone).

**Subtasks**: ST-112 date formatter with `Intl` (Umm al-Qura + Gregorian) + tests

---

## Priority summary

| Priority | Count | Stories |
|---|---|---|
| Must | 41 | US-001–006, US-009–015, US-017–021, US-023–030, US-032–035, US-037–040, US-042–048 |
| Should | 6 | US-007, US-008, US-016, US-022, US-031, US-036 |
| Could | 1 | US-041 |
| Won't (v1) | — | See `requirements-spec.md` section 7 |

Note for the Lead (timeline, D-022): the Musts are what the brief and D-002…D-031 require; most are small (≤ 1 day) and several share code (asset form, validation service, filter state). If the Phase 03 plan shows they don't fit by 2026-12-15, the first candidates to move to Should, with BO agreement, are US-021 and US-027 (they depend on boundary data that is still sample data, Q-016) and US-017 (covered in part by AC-UI on US-009–US-013).
