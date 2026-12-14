# GeoAssets — User Stories (Revision 6, submitted for Business Owner approval, 2026-12-14)

Only the approved scope of D-103 is listed here. Everything else is in [future-proposals.md](future-proposals.md). Story and AC numbers are kept from revision 5 so that existing test cases still trace; removed criteria leave gaps. `admin1`, `admin2` are System Administrators; `viewer1`, `viewer2` are Viewers.

### US-001 · Log in
Epic: EP-01 · Role: admin, viewer · Priority: Must

**As a** user of any role
**I want** to log in with my username and password
**So that** only people with an account can see and change asset data

**Acceptance criteria**
- AC1 — Given active user `admin1` with password `Field2026`, When they log in, Then they reach the home screen and the menu shows Assets, Map, Add asset, Categories, Dashboard and Users.
- AC2 — Given `admin1`, When they enter password `field2026` (wrong case), Then they stay on login and see `msg.login_failed`.
- AC3 — Given the username `nobody` doesn't exist, When it is submitted, Then `msg.login_failed` appears, the same as AC2.
- AC4 — Given a deactivated user (US-007) enters correct credentials, Then `msg.login_failed` appears and no session is created.
- AC5 — Given I am logged out, When I open `/assets/GA-000001`, Then I see login, and after a successful login I land on that asset's details.
- AC6 — Given the session settings are 8 h total and 60 min idle (the test environment may shorten them, FR-003), When requests are made every 30 min, Then a request at 7 h 59 min after login succeeds and one at 8 h 01 min returns `401` and the UI shows login (D-056).
- AC6b — Given `admin1` is idle for 59 min, Then the next request succeeds; idle for 61 min, Then it returns `401`; if `admin1` had an Add asset form half-filled, Then after logging in again the entered values are still in the form (D-056).
- AC7 — AC-UI for the login screen, including the language switch.
- AC8 — (rev 5, CR-04) Given a desktop window 1024 px wide or wider, When the login page opens, Then the login card is a column on the start side (right in Arabic, left in English) 42% of the page width, and a full-height image panel on the end side 58% wide shows the logo, the app name, the tagline (`login.tagline`: "اعرف أين يقع كل أصل." / "Know where every asset is.") and the credit (`login.credit`: "الصور © Esri" / "Imagery © Esri").
- AC9 — (rev 5, CR-04) Given a window from 768 px to 1023 px wide, When the login page opens, Then the image fills the page and the login card is centred over it. Given a phone below 768 px (for example 375 px wide), Then the form is shown alone with an image band above it, and the fields, buttons and messages are the same as AC1–AC4.
- AC10 — (rev 5, CR-04) Given the login page in light theme, When I switch to dark and back, Then the image stays the same and only the overlay changes. Given I open the login page, Then the only request the page makes to the server is the session check (`/api/auth/me`); no request carries asset data.

### US-002 · Log out
Epic: EP-01 · Role: admin, viewer · Priority: Must

**As a** user of any role
**I want** to log out
**So that** nobody else can use my session on a shared device

**Acceptance criteria**
- AC1 — Given `viewer1` is logged in, When they choose Log out, Then they see the login screen.
- AC2 — Given `viewer1` has logged out, When they press Back or reopen `/assets`, Then they see login, and `GET /api/assets` returns `401`.
- AC3 — AC-UI: Log out is reachable from every screen at 360 px.

### US-003 · Permissions are enforced on the server
Epic: EP-01 · Role: admin, viewer · Priority: Must

**As a** System Administrator
**I want** every action checked against the user's role on the server
**So that** nobody can get around the screens to change or see data they aren't allowed to

**Acceptance criteria**
- AC1 — Given `viewer1` sends `POST /api/assets` with a valid asset, Then `403` and no asset is created.
- AC2 — Given `viewer1` sends the delete request for `GA-000001`, Then `403` and `GA-000001` is still listed.
- AC3 — Given `viewer1`, When they call the user or category-management endpoints, Then `403`.
- AC4 — Given `viewer1` types the URL of Add asset, Edit asset, Categories or Users, Then the no-permission page is shown.
- AC5 — Given no session, When any `/api/*` endpoint except login is called, Then `401`.
- AC6 — Given `viewer1` is logged in, Then no Add, Edit, Delete, Categories or Users action is shown; the Dashboard is shown.
- AC7 — Given `admin1` changes `admin2` to Viewer, When `admin2` sends their next `POST /api/assets`, Then `403`.
- AC8 — Given `viewer1`'s saved language is English, When a request is refused with `403`, Then the message is in English; with Arabic saved, in Arabic.
- AC9 — AC-UI for the no-permission page.

### US-004 · Create a user account
Epic: EP-01 · Role: admin · Priority: Must

**As a** System Administrator
**I want** to create user accounts and give each one a role
**So that** each person gets exactly the access they need

**Acceptance criteria**
- AC1 — Given I am `admin1` on Users, When I create username `sara.k`, full name `Sara K`, role Viewer, and a valid password, Then the user is listed. The only roles offered are System Administrator and Viewer.
- AC2 — Given `sara.k` exists, When I create `SARA.K`, Then `msg.username_taken` and no account is created.
- AC3 — Given username `ab` (2 characters) or `sara k` (space), Then `msg.username_rule`; `abc` (3) and a 30-character name are accepted; 31 characters is refused.
- AC4 — Given password `abcdefg` (7) or `abcdefgh` (no digit), Then `msg.password_rule` and no account is created; `abcdefg1` (8) is accepted.
- AC5 — Given role empty, Then `msg.required` on Role and no account is created.
- AC7 — Given full name `<b>Sara</b>`, Then the Users list shows those literal characters (NFR-007).
- AC9 — AC-UI for the Users list and the Create user form.

### US-005 · Change a user's role
Epic: EP-01 · Role: admin · Priority: Must

**As a** System Administrator
**I want** to change a user's role
**So that** access follows the person's current job

**Acceptance criteria**
- AC1 — Given `admin2` is a System Administrator, When I change the role to Viewer, Then the list shows Viewer and their next write request returns `403`.
- AC5 — AC-UI for the edit-user form.

### US-006 · Reset a user's password
Epic: EP-01 · Role: admin · Priority: Must

**As a** System Administrator
**I want** to set a new password for a user
**So that** a user who forgot their password can work again without email

**Acceptance criteria**
- AC1 — Given `viewer1`'s password is `View2026`, When I set it to `NewPass99`, Then `viewer1` can log in with `NewPass99` and not with `View2026`.
- AC2 — Given `short1` (6 characters), Then `msg.password_rule` and the password doesn't change.
- AC3 — Given `viewer1` is logged in on a phone, When I reset their password, Then their next request on that phone returns `401`.
- AC5 — AC-UI for the reset dialog.

### US-007 · Deactivate and reactivate a user
Epic: EP-01 · Role: admin · Priority: Must (D-065)

**As a** System Administrator
**I want** to deactivate an account instead of deleting it
**So that** a person who leaves loses access while the records still show their name

**Acceptance criteria**
- AC1 — Given `viewer2` is Active, When I deactivate them, Then the list shows Deactivated and they cannot log in.
- AC2 — Given `viewer2` is logged in, When I deactivate them, Then their next request returns `401`.
- AC3 — Given `viewer2` is Deactivated, When I reactivate them, Then they can log in with their last password.
- AC4 — Given `admin1` is the only active System Administrator, Then there is no Deactivate action on `admin1`, and the API refuses it with `msg.last_admin`.
- AC5 — Given a user was deactivated, Then the assets they created are unchanged.
- AC7 — AC-UI for the deactivate/reactivate confirmation.

### US-008 · Lock a username after repeated failed logins
Epic: EP-01 · Role: admin, viewer · Priority: Must (D-065)

**As a** System Administrator
**I want** a username locked for a while after repeated wrong passwords
**So that** passwords can't be guessed by trying many times

**Acceptance criteria**
- AC1 — Given 4 wrong passwords in a row for `admin1`, When the 5th attempt is correct, Then `admin1` logs in and the counter resets.
- AC2 — Given 5 wrong passwords in a row for `admin1`, When the correct password is entered, Then refused with `msg.account_locked`.
- AC3 — Given `admin1` was locked 14 min ago, Then a correct login is still refused; at 15 min 01 s, Then it succeeds.
- AC4 — Given `admin1` is locked, When `admin1` resets `admin1`'s password, Then `admin1` can log in with the new password.
- AC5 — Given 5 wrong attempts for the non-existent `nobody`, When a 6th attempt is made, Then the response is the same `msg.account_locked` as for a locked real user (CG-10).

### US-009 · Add an asset
Epic: EP-02 · Role: admin · Priority: Must

**As a** System Administrator
**I want** to register an asset with its name, category, status and notes
**So that** the organisation has a record of every field asset

**Acceptance criteria**
- AC1 — Given `admin1` enters a name, Street lights, Good condition and a location inside Saudi Arabia, with no photo, When they save with no Street lights asset within 10 m, Then the details show a new asset number `GA-` + 6 digits and today's registration date (Riyadh) as DD/MM/YYYY.
- AC2 — Given two users save an asset in the same second, Then they get two different asset numbers.
- AC3 — Given a create request that sends `asset_no`, `registered_at`, `created_by`, `last_edited_by` or `deleted_at`, Then those values are ignored and the server sets its own.
- AC4 — Given name empty or only spaces, Then refused `msg.required`; 100 characters → saved; 101 → `msg.max_length` (100).
- AC5 — Given category or status not chosen, Then `msg.required` on that field and nothing saved; the status list shows exactly the 3 statuses with none preselected.
- AC6 — Given notes of 1,000 characters → saved; 1,001 → `msg.max_length` (1,000).
- AC7 — Given name `Light Pole 12` in the Arabic UI, Then it is saved exactly as typed and, on the Arabic details, shows as `Light Pole 12` in left-to-right order (isolated with `<bdi>`/`dir="auto"`).
- AC8 — Given name `<img src=x onerror=alert(1)>`, When saved, Then the list, details, map popup and nearby dialog show those literal characters and no script runs (NFR-007).
- AC9 — Given no category exists, When `admin1` opens Add asset, Then `msg.no_categories` appears and Save is not available.
- AC11 — AC-UI for the Add asset form.
- AC12 — (permission) Given `viewer1`, Then there is no Add asset action and `POST /api/assets` returns `403`.

### US-010 · Set the asset location on the map or by coordinates
Epic: EP-02 · Role: admin · Priority: Must

**As a** System Administrator
**I want** to set an asset's location on the map or by typing coordinates
**So that** the asset is recorded at its real place

**Acceptance criteria**
- AC1 — Given the Add asset form, When I set the location to P on the map, Then the latitude/longitude fields show 26.420700 / 50.088800 (Arabic: ٢٦٫٤٢٠٧٠٠ / ٥٠٫٠٨٨٨٠٠).
- AC2 — Given the location is P, When I change it on the map to Al Khobar, Then the fields show Al Khobar's coordinates.
- AC3 — Given I type latitude `٢٦٫٤٢٠٧` and longitude `٥٠٫٠٨٨٨`, Then the map shows P and the saved values are 26.420700 / 50.088800.
- AC4 — Given I type `26.42070049`, Then it is stored as 26.420700; `26.4207005` is stored as 26.420701 (BR-021).
- AC5 — Given latitude `abc` or `95`, Then `msg.latitude_invalid`; longitude `abc` or `181`, Then `msg.longitude_invalid`; nothing saved.
- AC6 — Given no location, or latitude filled and longitude empty, Then `msg.location_required`; nothing saved.
- AC7 — Given the coordinate fields, Then they have `inputmode="decimal"` (numeric keyboard on phones).
- AC8 — AC-UI: the map isn't mirrored in Arabic; its controls sit on the start side.

### US-011 · Reject a location outside Saudi Arabia
Epic: EP-02 · Role: admin · Priority: Must

**As a** System Administrator
**I want** locations outside Saudi Arabia rejected
**So that** wrongly placed assets (e.g. swapped coordinates) don't enter the data

**Acceptance criteria**
- AC1 — Given P (Dammam), Al Khobar, Dhahran, or the Dammam Corniche, Al Khobar Corniche and Tarout Island test points, When saving, Then the asset is saved.
- AC5 — Given `admin1` sends the API request directly with a location outside Saudi Arabia, Then it is refused (server-side check).
- AC8 — Given locations in Riyadh, Jeddah, Abha, Tabuk and Dammam, Then each is accepted.
- AC9 — Given Manama, Doha, Kuwait City or open sea, Then refused "location must be inside Saudi Arabia" on create and on edit, also when the nearby warning was confirmed.
- AC10 — Given a swapped latitude and longitude that falls outside the Kingdom, Then refused.

### US-012 · Attach one optional photo
Epic: EP-02 · Role: admin · Priority: Must

**As a** System Administrator
**I want** to attach one photo of the asset when I have it
**So that** others can see what the asset looks like and its condition

**Acceptance criteria**
- AC5 — Given a `.gif`, a `.heic`, or a `.jpg` whose content is not an image, Then refused `msg.photo_type`; a PNG is accepted.
- AC6 — Given a 10 MB JPG is saved, Then the stored file is smaller than the original and opens in Chrome, Edge and Safari.
- AC10 — AC-UI for the photo area (thumbnails, Remove, messages).
- AC11 — Given no photo, When saving, Then the asset is saved.
- AC12 — Given one photo, Then it is saved and no second photo can be added; a direct request with 2 photos is refused.
- AC13 — Given a file of exactly 5 MB, Then accepted; 1 byte more → refused `msg.photo_size`.
- AC14 — Given a saved photo, When `admin1` removes or replaces it, Then the change is saved.
- AC15 — Camera use is optional: a file can be picked from the device; no GPS or presence at the asset is required.

### US-013 · Warn about a nearby asset of the same category
Epic: EP-02 · Role: admin · Priority: Must

**As a** System Administrator
**I want** to be warned when I place an asset close to an existing asset of the same category
**So that** the same asset isn't registered twice

**Acceptance criteria**
- AC1 — Given a new Street lights asset at N-09, When saving, Then nothing is saved yet and the dialog lists `GA-000010`, "Street light A", "10 m" (9.858 rounded half up) with **Save anyway** and **Cancel** (`msg.nearby_warning`).
- AC2 — Given a new Street lights asset at N-10 (≈ 9.969 m), Then the warning appears; at N-10x (≈ 10.080 m), Then it saves with no warning.
- AC3 — Given a new Street lights asset at N-12, Then it saves with no warning.
- AC4 — Given a new Trees asset at N-01, Then it saves with no warning (different category).
- AC5 — Given `GA-000010` is soft-deleted, When a Street lights asset is saved at its location, Then no warning.
- AC6 — Given the warning, When I choose Cancel, Then nothing is saved and the form keeps every value and photo.
- AC8 — Given 7 Street lights assets within 10 m of the new location, Then the dialog lists the 5 nearest, nearest first.
- AC10 — Given a category at 1 m with an asset at P, Then N-01 warns and N-01x doesn't; given a category at 100 m, Then N-100 warns and N-100x doesn't.
- AC11 — Given a nearby case sent to the API without the Save anyway confirmation, Then the response lists the nearby assets and nothing is saved.
- AC12 — Given a location that fails an earlier check (outside Saudi Arabia), Then that message is shown and no nearby warning.
- AC13 — AC-UI for the warning dialog (distances in Arabic-Indic digits in Arabic; names as literal text).
- AC14 — The nearby distance is 10 m for every category (10 m included) and applies to non-deleted assets of the same category; when editing, the asset itself is excluded.
- AC15 — Given the warning, When `admin1` chooses Save anyway, Then the asset is saved.

### US-014 · Edit an asset
Epic: EP-02 · Role: admin · Priority: Must

**As a** System Administrator
**I want** to edit an asset's data, including its status
**So that** the record stays correct when the asset changes or needs maintenance

**Acceptance criteria**
- AC1 — Given `GA-000010` is Good condition, When `admin1` changes it to Needs maintenance, Then details and list show the new status.
- AC2 — Given the edit form, Then asset number and registration date are read-only and a request that sends them is ignored.
- AC3 — Given `GA-000010` is edited without moving it or changing its category, Then no nearby warning.
- AC4 — Given an asset is moved within 10 m of another of the same category, Then the nearby warning lists it.
- AC5 — Given its category is changed to one with an asset within 10 m, Then the warning appears.
- AC8 — Given two administrators open the same asset, When one saves first, Then the other's save is refused as a conflict.
- AC9 — Given an asset is soft-deleted, When an edit is sent for it, Then `404`.
- AC10 — Given the validation rules of US-009–US-012, Then the same messages appear on edit.
- AC12 — AC-UI for the Edit asset form and the conflict message.

### US-015 · Delete an asset (soft delete)
Epic: EP-02 · Role: admin · Priority: Must

**As a** System Administrator
**I want** to delete an asset that was registered by mistake or no longer exists
**So that** it no longer appears in the data, while its record is kept

**Acceptance criteria**
- AC1 — Given `GA-000010` on its details, When `admin1` chooses Delete, Then a dialog shows `GA-000010` and "Street light A" with Delete and Cancel.
- AC2 — Given the dialog, When Cancel, Then nothing changes.
- AC3 — Given the dialog, When Delete, Then `GA-000010` no longer appears in the list, search, map, dashboard counts or category asset count, and appears in Deleted assets (US-044).
- AC4 — Given `GA-000010` was deleted, Then its record and photo are still stored.
- AC5 — Given `GA-000010` was deleted, Then its details and photo return `404` for every user, including `admin1`.
- AC7 — AC-UI for the delete dialog.
- AC8 — There is no screen or endpoint to view or restore deleted assets in this version.

### US-016 · Use my current location
Epic: EP-02 · Role: admin · Priority: Must

**As a** System Administrator in the field
**I want** to fill the location from my phone's position
**So that** I record where I'm standing without finding the spot on the map

**Acceptance criteria**
- AC1 — Given location permission is allowed and the device reports P, When I tap "Use my current location", Then the map and the fields show 26.420700 / 50.088800.
- AC2 — Given permission is refused, Then `msg.location_denied` appears and the form stays usable.
- AC3 — Given no position within 15 seconds, Then `msg.location_timeout` appears.
- AC4 — Given the device reports Riyadh, When saving, Then refused `msg.outside_province` (US-011).
- AC5 — AC-UI for the button and messages.

### US-017 · Register an asset in the field on a phone
Epic: EP-02 · Role: admin · Priority: Must

**As a** System Administrator standing next to an asset
**I want** to complete the whole registration on my phone
**So that** I record the asset on the spot without a computer

**Acceptance criteria**
- AC1 — Given a phone in portrait at 360 or 375 px, When `admin1` adds an asset, Then every field is usable without sideways scrolling; photo and current location are optional.
- AC2 — Given the nearby warning appears on the phone, Then Save anyway and Cancel are both visible without scrolling.
- AC3 — Given the network drops when Save is tapped, Then `msg.save_failed` appears, every field and photo is kept, and Save can be tapped again and succeeds once the network returns.
- AC4 — Given the phone opens the app over HTTPS, When I tap Add photo, Then I can use the camera or pick a file.
- AC5 — Given Save is tapped twice within 1 second, Then exactly one asset is created.
- AC6 — AC-UI for the whole flow in Arabic at 360 px.

### US-018 · Browse the asset list
Epic: EP-03 · Role: admin, viewer · Priority: Must

**As a** Viewer
**I want** to see a list of all assets
**So that** I can find and review assets without the map

**Acceptance criteria**
- AC1 — Given only 10,000 non-deleted assets exist, When `viewer1` opens the list, Then it shows asset number, name, category, status, registration date, the total 10,000 (Arabic ١٠٬٠٠٠), is paged per the Phase 02 design, and meets NFR-006 (≤ 2 s under the Phase 03 test conditions).
- AC2 — Given 10,001 assets of which 1 is soft-deleted, Then the total is 10,000 and the deleted asset is not listed.
- AC3 — Given no assets match, Then `msg.no_assets`.
- AC4 — Given the Arabic UI, Then category and status show in Arabic; in English, in English.
- AC7 — AC-UI for the list, laid out as in the approved Phase 02 design at 360 px.

### US-019 · Search by asset number or name
Epic: EP-03 · Role: admin, viewer · Priority: Must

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

### US-020 · Filter by category and status
Epic: EP-03 · Role: admin, viewer · Priority: Must

**As a** Viewer
**I want** to filter assets by category and status
**So that** I see, for example, only street lights that need maintenance

**Acceptance criteria**
- AC1 — Given filter Street lights + Needs maintenance, Then exactly 2 assets.
- AC2 — Given categories Street lights and Trees, Then 10 (OR within one filter).
- AC3 — Given Street lights and search `Pole`, Then only Street lights whose number or name matches `Pole` (AND across filters).
- AC4 — Given filters set on the list, When I switch to the map and back, Then the same filters still apply.
- AC5 — Given Clear filters, Then 10.
- AC6 — AC-UI for the filter panel (on a phone it shows the number of active filters).

### US-022 · Filter by registration date
Epic: EP-03 · Role: admin, viewer · Priority: Should (reason: D-026 defines how date filters look, but the brief doesn't require a date filter)

**As a** Viewer
**I want** to filter assets by registration date range
**So that** I see what was registered in a given period

> Open point OP-2: the brief asks for search and filter but does not name a date filter.

**Acceptance criteria**
- AC1 — Given assets registered on 2026-12-01, 2026-12-05 and 2026-12-10 (Riyadh), When I filter 2026-12-05 to 2026-12-10, Then the last two (both ends inclusive).
- AC2 — Given an asset created at 2026-12-10 00:30 Riyadh (2026-12-09 21:30 UTC), Then it shows as 10 December 2026 and is included by the filter 2026-12-10 to 2026-12-10, whatever the browser's or server's time zone.
- AC3 — Given the picker, Then it uses the Gregorian calendar and shows the chosen values as DD/MM/YYYY.
- AC4 — Given "from" later than "to", Then `msg.date_range_invalid` and the filter isn't applied.
- AC5 — AC-UI for the date filter.

### US-023 · View an asset's details
Epic: EP-03 · Role: admin, viewer · Priority: Must

**As a** Viewer
**I want** to open an asset and see all its data
**So that** I know what it is, where it is and its condition

**Acceptance criteria**
- AC1 — Given `GA-000010`, When `viewer1` opens it, Then they see asset number, name, category, status, location, photo (if any), notes and registration date (DD/MM/YYYY).
- AC2 — Given a photo thumbnail, When tapped, Then the photo opens full size and can be closed.
- AC3 — Given `viewer1`, Then no Edit or Delete; `admin1`: both.
- AC4 — Given `GA-000099` is soft-deleted, When any user opens it, Then `msg.not_found`.
- AC5 — AC-UI for the details screen and the not-found page (asset number and coordinates LTR-isolated, Arabic-Indic digits in Arabic).

### US-024 · See all assets on the map by status
Epic: EP-04 · Role: admin, viewer · Priority: Must

**As a** Viewer
**I want** to see all assets on a map, with their status visible
**So that** I understand where assets are and which need attention

**Acceptance criteria**
- AC1 — Given only 10,000 non-deleted assets, When `viewer1` opens the map on desktop, Then the Esri hybrid base map (satellite with labels) shows and all 10,000 assets appear in clusters whose counts total 10,000, within NFR-006 (≤ 3 s under the Phase 03 test conditions).
- AC3 — Given one asset of each status, Then each marker has a different colour **and** icon shape, and a legend lists the 3 statuses in the UI language.
- AC4 — Given a soft-deleted asset, Then it isn't on the map.
- AC5 — Given a network capture while using the map, Then the only external requests are Esri tile/SDK-service requests, none carries asset data, and their `Referer` is the app's origin only (NFR-008).
- AC6 — AC-UI for the map screen: the map isn't mirrored; zoom and layer controls are on the start side; legend translated.
- AC7 — Given the map at a scale smaller than 1:50,000 (zoomed out further than 1:50,000, for example 1:150,000) and 10,000 matching assets in view, Then they are drawn as clusters, each cluster shows its count, and the counts of all clusters add up to the number of matching assets.
- AC8 — Given the map at 1:50,000 or closer (the value 1:50,000 itself included), Then no cluster is drawn and every non-deleted asset in view is its own marker. Given I zoom in from 1:150,000 to 1:50,000, Then the clusters are replaced by single markers.
- AC9 — Given a cluster is pressed at a scale smaller than 1:50,000, or markers stacked on top of each other are pressed, Then a popup lists every asset in it, each with its name, under the title `popup.group_title` ("{n} assets at this place" / "{n} أصل في هذا الموقع"), and pressing a name opens that asset's card (US-025 AC12 and AC13).

### US-025 · See an asset's data by selecting it on the map
Epic: EP-04 · Role: admin, viewer · Priority: Must

**As a** Viewer
**I want** to tap a marker and see that asset's data
**So that** I can identify an asset directly from the map

**Acceptance criteria**
- AC1 — Given marker `GA-000010`, When tapped, Then a popup shows `GA-000010`, "Street light A", Street lights, Good condition and the first photo as a thumbnail.
- AC2 — Given the popup, When "View details", Then `GA-000010`'s details open.
- AC4 — Given an asset named `<img src=x onerror=alert(1)>`, Then the popup shows those literal characters and no script runs.
- AC5 — AC-UI for the popup at 360 px (fits inside the screen).
- AC6 — (rev 5, CR-03) Given the desktop map, When I click a single marker, Then a popup opens anchored on that marker, with a pointer to it. When I then pan or zoom the map, Then the popup stays attached to its marker.
- AC7 — Given a single marker on the map on desktop or on a phone, When I click it, Then its popup opens (on a phone, the bottom sheet opens with the asset). A click on a single marker never leaves the map without a popup.
- AC8 — Given `GA-000010`, When its popup opens, Then it shows the photo if there is one, asset number, name, category, status with icon, registration date (DD/MM/YYYY) and coordinates.
- AC9 — Given a Viewer opens a popup, Then the actions are View details and Zoom to asset; an administrator also sees Edit.
- AC10 — (rev 5, CR-03) Given an open popup, When I press its close button or Esc, Then it closes. Given I press **View details** (AC2), Then the asset details open.
- AC11 — (rev 5, CR-03) Given a phone below 768 px, When I click a marker, Then the same fields and actions open in a bottom sheet, and the map is padded so that the sheet does not hide the marker.
- AC12 — Given a cluster list (US-024 AC9) is open, When I press an asset name, Then that asset's card opens, showing `popup.loading` ("Loading details…") until its details arrive, and then the card of AC8.
- AC13 — Given an asset card opened from a cluster list, When I press `popup.back_to_list` ("Back to the list" / "العودة إلى القائمة"), Then the cluster list opens again with the same assets.
- AC14 — (rev 5, CR-03, CR-06) AC-UI for the popup and the cluster list: Arabic RTL and English LTR at 375 px and 1366 px, light and dark, following the `bilingual-rtl` checklist; no text is hard-coded.
- AC15 — Given an asset without a photo, Then the popup shows that there is no photo.

### US-026 · Search and filter on the map
Epic: EP-04 · Role: admin, viewer · Priority: Must

**As a** Viewer
**I want** the map to show only the assets matching my search and filters
**So that** I can see, for example, where the out-of-service assets are

**Acceptance criteria**
- AC1 — Given only 12 Out of service assets among 50, When I filter Out of service, Then the map shows markers/clusters totalling 12 and the result count shows 12.
- AC2 — Given search `GA-000010` on the map, Then only that asset is shown and the map centres on it.
- AC3 — Given filters set on the map, When I switch to the list, Then the list shows the same 12 assets.
- AC4 — Given no match, Then no markers and `msg.no_assets`.
- AC5 — AC-UI for the map search and the no-results state.
- AC6 — Given I am on the map (any role), When I press the filter button at the end of the search field, Then the **Filters** panel opens on the map, the screen stays on the map (no navigation to the asset list), and the button shows `aria-expanded="true"`.
- AC7 — Given the Filters panel is open, When I press the filter button again, or press Esc, or press the panel's close button, Then the panel closes, the button shows `aria-expanded="false"`, and keyboard focus is on the filter button.
- AC8 — Given I choose a status, a category and a From date, Then the map shows only matching assets.
- AC9 — (rev 5, CR-02) Given the Filters panel is closed, Then no status chips are shown on the map. Given the panel is open, Then the status chips are shown inside it, and each chip shows its status label and its status icon (Q-079). Given I press Good condition and then Out of service, Then both chips are pressed and the map shows assets of both statuses. Given I press **All** (`filter.all`), Then both chips are released and no status filter applies.
- AC10 — Given I change a choice in the panel, Then the map updates at once and the live count of matching assets changes. Given I switch to the asset list, Then it shows the same choices (AC3). Given I press **Clear filters** (`action.clear_filters`), Then every choice is cleared, the button count is 0, and the count shows all non-deleted assets.
- AC11 — Given a desktop window (1366 px), Then the panel sits under the search field with the same width as the search field and scrolls inside when it is taller than the space. Given a phone (375 px), Then the panel is a full-width section above the bottom sheet. Opening the Filters panel closes the layers panel and the legend, and the reverse.
- AC12 — AC-UI for the Filters panel: the title `map.filters` ("Filters" / "عوامل التصفية") and the status heading `map.filters_status` ("Status" / "الحالة"); RTL at 375 px and LTR at 1366 px; light and dark; following the `bilingual-rtl` checklist.
- AC13 — Given a Viewer, Then the Filters panel works the same as for the other roles (filters change no data).

### US-028 · View the categories
Epic: EP-05 · Role: admin · Priority: Must

**As a** System Administrator
**I want** to see all categories with their nearby distance and number of assets
**So that** I know which categories exist and how they are set up

**Acceptance criteria**
- AC1 — Given a new installation, Then the list shows أعمدة الإنارة / Street lights, الأشجار / Trees, اللوحات الإرشادية / Guide signs, each 10 m and 0 assets.
- AC2 — Given 6 Street lights assets of which 1 is soft-deleted, Then Street lights shows 5.
- AC4 — AC-UI for the category list.

### US-029 · Add a category
Epic: EP-05 · Role: admin · Priority: Must

**As a** System Administrator
**I want** to add a category with Arabic and English names and a nearby distance
**So that** new types of assets can be registered

**Acceptance criteria**
- AC1 — Given an Arabic and an English name, When saved, Then the category appears in the list and the asset form.
- AC2 — Given the English or the Arabic name empty, Then `msg.required` on it and nothing saved; 60 characters → saved; 61 → `msg.max_length` (60).
- AC4 — Given Arabic name `الاشجار` (no hamza) or English name `trees`, Then `msg.category_exists` (D-040).
- AC6 — Given English name `<script>x</script>`, Then it shows as literal text wherever category names appear.
- AC8 — AC-UI for the category form.
- AC9 — Uniqueness is per language on the name itself (trimmed; English ignores letter case). Arabic search normalization does not apply to uniqueness.

### US-030 · Edit a category
Epic: EP-05 · Role: admin · Priority: Must

**As a** System Administrator
**I want** to change a category's names or nearby distance
**So that** the nearby warning fits that type of asset

**Acceptance criteria**
- AC3 — Given I rename the English name to `Street lamps`, Then in English the category list, asset form drop-down, filter panel, asset details, map popup, dashboard and the Excel template drop-down show `Street lamps`; existing assets keep their category.
- AC6 — AC-UI for the edit form.

### US-031 · Delete an unused category
Epic: EP-05 · Role: admin · Priority: Should (reason: a wrong category can be renamed instead. Deleting is a convenience, and D-040 sets its rule)

**As a** System Administrator
**I want** to delete a category that was created by mistake
**So that** the category list stays clean

**Acceptance criteria**
- AC1 — Given `Waste bins` has no assets (none deleted either), When I delete it and confirm, Then it disappears from the list and every drop-down.
- AC2 — Given Trees has 4 assets, Then refused `msg.category_in_use` showing 4.
- AC3 — Given `Benches` has only soft-deleted assets, Then deletion is refused.
- AC5 — AC-UI for the delete confirmation and the refusal message.

### US-032 · View the dashboard
Epic: EP-06 · Role: admin, viewer · Priority: Must

**As a** System Administrator
**I want** a simple dashboard with asset totals by category and status
**So that** I see the overall state of the assets at a glance

**Acceptance criteria**
- AC1 — Given only 10 non-deleted assets (6 Street lights, 4 Trees, 0 Guide signs; 5 Good condition, 3 Needs maintenance, 2 Out of service) and 1 soft-deleted asset, When `admin1` opens the dashboard, Then total 10; Street lights 6, Trees 4, Guide signs 0; Good condition 5, Needs maintenance 3, Out of service 2.
- AC2 — Given `admin1` adds a Trees asset and reopens the dashboard, Then total 11 and Trees 5.
- AC3 — Given 0 assets, Then total 0, every category and every status shows 0, and the chart area shows no error.
- AC4 — Given 10,000 assets, Then it meets NFR-006 (≤ 2 s under the Phase 03 conditions).
- AC5 — Given the Arabic UI, Then numbers use Arabic-Indic digits and labels are Arabic; statuses are labelled with text.
- AC7 — AC-UI for the dashboard.
- AC8 — KPI tiles. Given the data of AC1 (5 Good condition, 3 Needs maintenance, 2 Out of service), Then the tiles show Total 10 (`dash.total`); Good condition 5 with 50%; Needs maintenance 3 with 30%; Out of service 2 with 20%; and "Added in the last 30 days" (`dash.added_30d`: "Added in the last {n} days", n = 30) with the number of assets registered in the last 30 Riyadh days, today included. Percentages are whole numbers, rounded half up (as built). In Arabic the numbers use Arabic-Indic digits and the ٪ sign.
- AC9 — Status donut. Given the data of AC1, Then the donut has one slice per status in its status colour, the total 10 in the centre (`dash.total`), and a legend with each status's count and share (`dash.share`: "Share of the total for each status"). Hovering or focusing a slice shows its value. Pressing a slice or a legend row opens the asset list filtered to that status (US-020).
- AC10 — Assets by category. Then the bars are horizontal, sorted from the largest count, each labelled with its count; with the AC1 data, Street lights (6) is first, Trees (4) second and Guide signs (0) last. Pressing a bar opens the asset list filtered to that category.
- AC19 — The dashboard shows only: total assets, assets by category and assets by status (non-deleted assets). Other figures and filters are future proposals.

### US-046 · Switch between Arabic and English
Epic: EP-10 · Role: admin, viewer · Priority: Must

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

### US-047 · Show numbers in the digits of the chosen language
Epic: EP-10 · Role: admin, viewer · Priority: Must

**As a** user reading Arabic
**I want** numbers shown in Arabic-Indic digits, and to type either form of digits
**So that** the Arabic screens read naturally and my keyboard always works

> Open point OP-1: Arabic-Indic digits are kept unless you say otherwise.

**Acceptance criteria**
- AC1 — Given Arabic, Then counts, asset numbers, coordinates, distances and dates show Arabic-Indic digits (e.g. `GA-٠٠٠١٢٣`, `٢٦٫٤٢٠٧٠٠`, `١٠ م`); in English, Western digits.
- AC2 — Given the coordinate fields, nearby-distance field, search box and date filter, When I type `١٥` or `15`, Then both are accepted and stored/searched as `15`.
- AC3 — Given the API, CSV report, Excel template and URLs, Then only Western digits (e.g. `/assets/GA-000123`).
- AC4 — Given an asset number or coordinates inside an Arabic sentence, Then they display left-to-right and aren't reordered.

### US-048 · Show dates in the Gregorian calendar
Epic: EP-10 · Role: admin, viewer · Priority: Must

**As a** user in Saudi Arabia
**I want** dates shown as DD/MM/YYYY in Riyadh time
**So that** I can read them in the calendar I use

**Acceptance criteria**
- AC2 — Given a browser set to UTC, Then the same dates show (Riyadh time is always used).
- AC5 — Every date is shown as DD/MM/YYYY, Gregorian, in Riyadh time, in both languages. No Hijri date is shown.

### US-052 · Choose a light or dark theme
Epic: EP-10 · Role: admin, viewer, and a visitor who is not logged in · Priority: Must (reason: BO request, D-075)

**As a** user of any role, or a visitor on the login screen
**I want** to use the system in a light or a dark theme, following my device by default
**So that** the screens are comfortable to read in bright daylight and at night

> Optional design improvement, not mandatory (your decision 17).

**Acceptance criteria**
