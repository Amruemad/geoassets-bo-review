# GeoAssets — Requirements Specification

| Field | Value |
|---|---|
| Phase | 01 Business Analysis |
| Task | TASK-001 |
| Author | Business Analyst |
| Status | DRAFT (SUBMITTED for Lead review, then BO approval) |
| Date | 2026-12-10 |
| Sources | `docs/00-inputs/business-requirements.md` (the brief), `docs/decisions/decision-log.md` D-001…D-031, `docs/questions/open-questions.md` |

The decision log overrides the brief where they differ (for example, three roles instead of two: D-004).
Anything that is not in the brief or the decision log is marked **ASSUMPTION** and has a row in `docs/questions/open-questions.md` with a suggested default: either a Designer question already raised in TASK-002 (Q-024…Q-033) or a BA question (Q-034…Q-045). Until answered, the spec uses the suggested default. Assumptions are listed in section 8.
Terms follow `glossary.md`. Stories are in `user-stories.md`; the requirement → story matrix is in `traceability.md`.

---

## 1. Purpose and scope

**Purpose (brief, Business Overview).** An organisation that manages public facilities needs a simple web application to register its field assets, record their data and geographic location, and track their condition.

**In scope for v1 (deadline Tuesday 2026-12-15, D-022):**

1. Login and user management by the System Administrator (D-003, D-004).
2. Registering, editing and soft-deleting assets with the 8 fields of the brief, photos (1–3), map location inside Saudi Arabia, and a nearby-asset warning (brief, D-002, D-005, D-007, D-013, D-027).
3. Asset list, search, filters and asset details (brief).
4. Interactive map: all assets, distinguished by status, asset data on selection, search and filters, district and municipality boundary layers (brief, D-016).
5. Category management with bilingual names and a per-category nearby distance (brief, D-002, D-015).
6. A simple dashboard (brief).
7. CSV import with an Excel reference template (D-008, D-018, D-031).
8. Geofencing for Data Entry users by assigned districts (D-010, D-012, D-019, D-030).
9. Asset change history and a Deleted assets view with restore, both for the System Administrator only (D-006, D-028, D-029).
10. Arabic and English with RTL, Arabic-Indic digits in Arabic, Hijri and Gregorian dates, phone and desktop browsers (brief, D-025, D-026).

**Scale (brief):** 50 users and 10,000 assets at the start.
**Deployment (D-017):** the organisation's own machine; production hosting later.

---

## 2. Roles

One role per user (D-004). Role names are used exactly as in `glossary.md`.

| Key | English | Arabic | Summary | Source |
|---|---|---|---|---|
| `admin` | System Administrator | مدير النظام | Full control: assets, categories, users, geofencing, dashboard, history, deleted assets | brief, D-004 |
| `data_entry` | Data Entry user | مستخدم إدخال البيانات | Adds and edits assets (cannot delete), imports CSV, manages categories; may be geofenced | D-004, D-014 |
| `viewer` | Viewer | مستخدم الاستعراض | Views assets, searches, uses the map; makes no changes | brief, D-004 |

## 3. Permission matrix

✅ allowed · ❌ denied (UI hides it; API returns `403`) · ¹ subject to geofencing when the admin has turned it on for that Data Entry user (D-010, D-012, D-019, D-030).

| Action | admin | data_entry | viewer | Source |
|---|:-:|:-:|:-:|---|
| Log in, log out, switch language | ✅ | ✅ | ✅ | brief |
| View asset list, asset details, map, boundary layers | ✅ | ✅ | ✅ | brief, D-016 |
| Search and filter | ✅ | ✅ | ✅ | brief |
| Add asset (incl. photos, location) | ✅ | ✅ ¹ | ❌ | brief, D-004 |
| Edit asset (incl. status, location, photos) | ✅ | ✅ ¹ | ❌ | brief, D-004 |
| Delete asset (soft delete) | ✅ | ❌ | ❌ | D-004, D-005, D-014 |
| View deleted assets and restore them | ✅ | ❌ | ❌ | D-029 |
| View an asset's change history | ✅ | ❌ | ❌ | D-028 |
| Download Excel template, import CSV | ✅ | ✅ ¹ | ❌ | D-008, D-014 |
| View, add, edit categories (incl. nearby distance) | ✅ | ✅ | ❌ | brief, D-002, D-014 |
| Delete an unused category | ✅ | ✅ | ❌ | brief ("manage categories"), D-014; rule is ASSUMPTION Q-031 |
| Dashboard | ✅ | ❌ | ❌ | brief, D-014 |
| Manage users: create, change role, reset password, deactivate | ✅ | ❌ | ❌ | D-003, D-014; deactivate is ASSUMPTION Q-033 |
| Turn geofencing on or off for a Data Entry user; assign districts | ✅ | ❌ | ❌ | D-010, D-012, D-019, D-030 |

Geofencing never limits what any user can view (D-010 limits add and edit only).

---

## 4. Functional requirements (FR)

"The system" means the server enforces it; "the UI" means the browser shows it. Every write action is checked on the server for role and, where it applies, geofence (NFR-007).

### 4.1 Authentication and users (EP-01)

| ID | Requirement | Source |
|---|---|---|
| FR-001 | A user logs in with a **username and password**. On wrong credentials, or a deactivated account, the UI shows one generic message ("Incorrect username or password") without saying which part was wrong. There is no self-registration. | brief (permissions), D-003 |
| FR-002 | A logged-in user can log out from every screen. After logout, using the browser Back button or an old URL shows the login screen. | brief (permissions) |
| FR-003 | A request without a valid session gets `401` from the API; the UI sends the user to the login screen and, after login, back to the page they asked for if their role allows it. A session expires after **8 hours** (ASSUMPTION Q-038). | brief (permissions), role-permissions skill |
| FR-004 | Every API request is checked against the permission matrix (section 3) on the server. A denied request returns `403` with a translated message, changes nothing and writes nothing to the history. The UI hides menu items, buttons and screens the role cannot use; typing the URL of a hidden screen shows a "You don't have permission" page. | brief (permissions), D-004 |
| FR-005 | The System Administrator creates a user account with: username (unique, 3–30 characters: letters a–z, digits, `.`, `_`), full name (1–100 characters), role (one of the three), and an initial password. For a Data Entry account the geofencing settings of FR-043 are also offered. | D-003, D-004; field limits ASSUMPTION Q-038 |
| FR-006 | The System Administrator sees a Users list with username, full name, role, Active/Deactivated, and (for Data Entry users) geofencing On/Off. | D-003 |
| FR-007 | The System Administrator changes a user's role. The change applies from that user's next request. The role of the **last active System Administrator** cannot be changed (ASSUMPTION Q-033). | D-003 |
| FR-008 | The System Administrator sets a new password for any user (reset). Passwords are at least **8 characters with at least one letter and one digit** (ASSUMPTION Q-038). | Lead scope guidance, brief (permissions) |
| FR-009 | The System Administrator deactivates and reactivates a user account. A deactivated user cannot log in and their open session ends at its next request. The last active System Administrator cannot be deactivated. Accounts are never deleted, so the history keeps the user's name. (ASSUMPTION Q-033) | D-003, brief (permissions) |
| FR-010 | After **5 failed logins in a row** for one username, that username is locked for **15 minutes**, with a translated message. (ASSUMPTION Q-038) | brief (data protection) |

### 4.2 Asset registration and editing (EP-02)

| ID | Requirement | Source |
|---|---|---|
| FR-011 | The Add asset form has: asset name (required), category (required, from the category list), status (required, one of the 3 statuses, no preselected value), location (required), photos (1–3, required), notes (optional). On save the server assigns the **asset number** (BR-001) and the **registration date** (BR-020); neither can be typed or edited. After saving, the UI shows the asset details with the new asset number. | brief (Asset Management), D-007, D-013 |
| FR-012 | The user sets the location by **tapping or clicking the map** (a marker appears and can be dragged) or by **typing latitude and longitude** in decimal degrees. The map marker and the two fields stay in sync. Input accepts Western and Arabic-Indic digits and the Arabic decimal separator `٫` (BR-018). Values are stored with 6 decimal places (BR-021). | brief (Interactive Map: set location when registering), D-025 |
| FR-013 | On a device that allows it, a **"Use my current location"** button fills the location from the browser's geolocation. If permission is refused or no fix is returned within 15 seconds, the UI shows a translated message and the user sets the location manually. Browsers allow geolocation only over HTTPS or on localhost (Q-030, Lead). (ASSUMPTION Q-043) | brief (phones), Lead checklist (field registration) |
| FR-014 | The server rejects any location outside the Saudi Arabia boundary polygon with the message in `glossary.md` → Messages → `msg.outside_ksa`. A point exactly on the boundary line is accepted. The same check applies to the form, the API and every CSV row. (BR-004) | D-027 |
| FR-015 | The user attaches photos from the phone camera or from files: at least **1**, at most **3** per asset, each a JPG/JPEG, PNG or HEIC of at most **10 MB** (BR-003). The UI shows a thumbnail per photo with a Remove action, hides "Add photo" once 3 photos are attached, and blocks saving with 0 photos. The server enforces the same limits, and stores each photo resized/compressed so that every supported browser can display it. | brief (asset photo), D-013; size, types and compression ASSUMPTION Q-028 |
| FR-016 | **Nearby check.** When an asset is saved (add; and edit when its location or category changed, ASSUMPTION Q-029), the server looks for non-deleted assets of the **same category** within that category's nearby distance (BR-005). If any are found, nothing is saved yet and the UI lists up to the **5 nearest** (asset number, name, distance in whole metres) with **Save anyway** and **Cancel**. Save anyway saves the asset and records the confirmation in the history; Cancel returns to the form with all entered data kept. | brief (Interactive Map: nearby assets), D-002, geo-postgis skill |
| FR-017 | The user edits an asset's name, category, status, location, photos and notes. Asset number and registration date are read-only. The same validations as FR-011–FR-016 apply on save. | brief (edit), D-004 |
| FR-018 | The System Administrator deletes an asset after confirming a dialog that shows the asset number and name. The asset is soft-deleted (BR-007) and the deletion is recorded in the history. | brief (delete), D-005 |
| FR-019 | Any role opens an **asset details** view showing all 8 fields: asset number, name, category (in the UI language), status, location (coordinates and a small map), photos (full size on tap), notes, registration date (Hijri and Gregorian, BR-019). Actions shown depend on the role (section 3). | brief (map: show asset data), D-004 |

### 4.3 Asset list, search and filter (EP-03)

| ID | Requirement | Source |
|---|---|---|
| FR-020 | All roles see an **asset list** of non-deleted assets with columns: asset number, name, category, status, registration date. The list is paged; it shows the total number of matching assets. An empty result shows a translated "No assets found" message. | brief (view, search) |
| FR-021 | **Search** by asset number or asset name, partial match, case-insensitive, after the normalization in BR-022 (so `GA-٠٠٠١٢٣` finds `GA-000123` and `اشجار` finds `أشجار`). (Fields searched: ASSUMPTION Q-036) | brief (search), bilingual-rtl skill |
| FR-022 | **Filter** by category (one or more) and by status (one or more). | brief (filter, distinguish by status) |
| FR-023 | **Filter** by one district or one municipality from the boundary layers. An asset matches when its location is inside or on the border of the chosen boundary. | D-016, D-020 |
| FR-024 | **Filter** by registration date range (from / to, inclusive, Gregorian date picker with the Hijri date shown next to each selected value). | D-026 |
| FR-025 | Search and all filters combine with AND, and the same search and filter values apply to both the list and the map; switching between list and map keeps them. A "Clear filters" action resets them. | brief (map: search and filter) |

### 4.4 Interactive map (EP-04)

| ID | Requirement | Source |
|---|---|---|
| FR-026 | The map shows **all non-deleted assets** that match the current search and filters, grouped into clusters with a count when markers overlap, and split into single markers when zoomed in. | brief (show all assets on the map), NFR-005 |
| FR-027 | Each marker shows the asset's **status** by colour **and** by a distinct icon shape; a legend lists the 3 statuses in the UI language. | brief (distinguish assets by status), geo-postgis skill |
| FR-028 | Selecting a marker shows a popup with asset number, name, category, status, the first photo as a thumbnail, and a link to the asset details (FR-019). | brief (show asset data when selected) |
| FR-029 | The user can switch the **district** and **municipality** boundary layers on and off independently; both are off by default. Boundaries are read-only (D-020). | D-016, D-020 |

### 4.5 Categories (EP-05)

| ID | Requirement | Source |
|---|---|---|
| FR-030 | Admin and Data Entry users see the category list: Arabic name, English name, nearby distance (m), number of non-deleted assets. | brief (manage categories), D-014 |
| FR-031 | Admin and Data Entry users add a category with an **Arabic name** and an **English name** (both required, BR-017) and a **nearby distance** in metres prefilled with **10** (BR-006). | brief, D-002, D-015 |
| FR-032 | Admin and Data Entry users edit a category's names and nearby distance. A new distance applies to every nearby check made after the change; already-saved assets are not re-checked. | D-002 |
| FR-033 | Admin and Data Entry users delete a category only when **no asset, including soft-deleted assets,** uses it (BR-023). Otherwise the UI explains why and shows the number of assets using it. (ASSUMPTION Q-031) | brief (manage categories) |
| FR-034 | The first installation contains three categories from the brief: أعمدة الإنارة / Street lights, الأشجار / Trees, اللوحات الإرشادية / Guide signs, each with a 10 m nearby distance. (ASSUMPTION Q-037) | brief (examples), D-002 |

### 4.6 Dashboard (EP-06)

| ID | Requirement | Source |
|---|---|---|
| FR-035 | The System Administrator sees a dashboard with: **total number of assets**; **number of assets per category** (every category listed, including those with 0); **number of assets per status** (all 3 statuses, including those with 0). Soft-deleted assets are not counted. Numbers reflect the data at the time the page loads. | brief (Dashboard), D-014 |

### 4.7 CSV import and Excel template (EP-07)

| ID | Requirement | Source |
|---|---|---|
| FR-036 | Admin and Data Entry users download an **Excel reference template** (`.xlsx`, opens in Excel 2016, NFR-010) with: one data sheet with the header row `name, category, status, latitude, longitude, notes` and 3 filled sample rows; drop-down data-validation lists for category (current category names) and status (the 3 statuses); and an instructions sheet in Arabic and English that lists the required fields, the rules (KSA only, nearby/duplicate handling) and how to save the sheet as CSV. (Column details: ASSUMPTION Q-039) | D-008, D-018 |
| FR-037 | Admin and Data Entry users upload a **CSV file** (comma-separated, UTF-8 with or without BOM, at most **10,000 data rows** and **10 MB**; ASSUMPTION Q-039). A file that cannot be read, has missing header columns, or exceeds the limits is rejected as a whole with a translated message, and nothing is saved. | D-008, bilingual-rtl skill (BOM) |
| FR-038 | Each row is validated with the same rules as the form (BR-015): required fields, name length, category matches an existing category's Arabic or English name, status matches one of the 3 statuses (Arabic label, English label or key), latitude and longitude are numbers (Western or Arabic-Indic digits) inside Saudi Arabia, and geofence (FR-046). Invalid rows are **rejected**; valid rows are **saved**. Imported assets get an asset number and registration date like manual ones. | D-008, D-027, D-031 |
| FR-039 | A row that is an **exact duplicate** of an existing non-deleted asset (BR-013) is **not saved** and is reported as "Duplicate" with the existing asset number. | D-031 |
| FR-040 | A valid row that is not an exact duplicate but lies within its category's nearby distance of a non-deleted asset, including one saved from an earlier row of the same file (ASSUMPTION Q-032), is **saved** and reported as "Saved – nearby" with the matching asset numbers (up to 5). | D-031 |
| FR-041 | After the import, the UI shows an **import report**: counts of Saved, Saved – nearby, Duplicate, Rejected; and a list of every non-plain row with its row number (as in the file, header = row 1), result and reason in the UI language. | D-008, D-031 |
| FR-042 | The user downloads the import report as a CSV file (UTF-8 with BOM) with the columns: row number, result, reason, asset number. | D-031 |

### 4.8 Geofencing (EP-08)

| ID | Requirement | Source |
|---|---|---|
| FR-043 | On a **Data Entry** account only, the System Administrator turns geofencing **On** or **Off** and assigns **one or more districts** from the district boundary layer. Geofencing cannot be turned On with zero districts (ASSUMPTION Q-040). No geofencing option appears on admin or Viewer accounts. | D-010, D-012, D-019, D-030 |
| FR-044 | A geofenced Data Entry user can **add** an asset only if its location is inside or on the border of **any** of their districts. Otherwise the server blocks the save with `msg.geofence_blocked`, which names the assigned districts. If district boundaries are unavailable, a geofenced user's saves are blocked with `msg.boundaries_unavailable` (ASSUMPTION Q-026). | D-010, D-012, D-019 |
| FR-045 | A geofenced Data Entry user can **edit** an asset only if **both** the asset's current location and the location being saved are inside or on the border of any of their districts; otherwise the save is blocked with `msg.geofence_blocked`. The UI hides Edit on assets outside their districts. (Rule for assets already outside: ASSUMPTION Q-027) | D-010, D-012 |
| FR-046 | During CSV import by a geofenced Data Entry user, each row whose location is outside all their districts is **rejected** with the reason "Outside your assigned districts". | D-012, role-permissions skill |
| FR-047 | While adding or editing an asset, a geofenced Data Entry user sees their assigned districts outlined on the map. | D-012 (UX support) |

### 4.9 History and deleted assets (EP-09)

| ID | Requirement | Source |
|---|---|---|
| FR-048 | The server records a **history entry** for every asset create, edit (one entry per save, listing each changed field with old value → new value), status change, photo added or removed, delete, restore, and CSV-import create, with the user, the action and the timestamp. A save confirmed with **Save anyway** is marked "Nearby warning confirmed" with the asset numbers that were listed. (BR-009) | D-006, D-002 |
| FR-049 | The System Administrator opens an asset's **Change history** from its details: entries newest first, each with date and time (Hijri and Gregorian), user's full name, action, and changed fields old → new. Data Entry users and Viewers do not see the link, and the API returns `403` to them. | D-028 |
| FR-050 | The System Administrator opens a **Deleted assets** list: asset number, name, category, status, deleted by, deleted on. It supports the search of FR-021. Other roles do not see it; the API returns `403`. | D-029 |
| FR-051 | The System Administrator **restores** a deleted asset after confirming. It returns to the list, map, search, dashboard and nearby checks with all its data, asset number and registration date unchanged, and the restore is recorded in the history. | D-029 |

### 4.10 Language and layout (EP-10)

| ID | Requirement | Source |
|---|---|---|
| FR-052 | A language switch (العربية / English) is visible on every screen, including login. Arabic is the default for a first visit; the choice is saved for the user and used at their next login (ASSUMPTION Q-041). Arabic shows right-to-left, English left-to-right. | brief (Arabic and English) |
| FR-053 | In the Arabic UI every number (counts, dates, asset numbers, coordinates, distances) is shown with Arabic-Indic digits (٠–٩); in the English UI with Western digits. Every input field accepts both forms and `٫`, and the value is normalized to Western digits before validation, search and saving (BR-018). | D-025 |
| FR-054 | Every displayed date shows the **Hijri (Umm al-Qura)** and the **Gregorian** date together, e.g. `١ رجب ١٤٤٨ هـ — ١٠ ديسمبر ٢٠٢٦` / `1 Rajab 1448 AH — 10 December 2026`. In narrow table cells the Gregorian date may be shown with the Hijri date in a tooltip (Designer decides which cells). | D-026 |

---

## 5. Non-functional requirements (NFR)

| ID | Requirement | Measure / check | Source |
|---|---|---|---|
| NFR-001 | **Bilingual.** Every user-facing text (labels, messages, errors, empty and loading states) exists in Arabic and English; no hard-coded text; category names in both languages (BR-017). | Automated test fails if a key is missing in `ar.json` or `en.json`; no raw key visible on any screen. | brief, D-015 |
| NFR-002 | **RTL/LTR.** Every screen passes the `bilingual-rtl` RTL review checklist in Arabic at 375 px, Arabic at desktop width and English at desktop width. | Checklist result per screen in QA report. | brief |
| NFR-003 | **Phone and desktop.** Every screen works in a phone browser at **375 px** width and on desktop at **1366 px** and wider, with no horizontal scrolling of the page (tables may scroll inside their own container). Field registration (add asset with map, GPS and camera) is fully usable on a phone; this requires phones to reach the app over HTTPS (Q-030, Lead decides in Phase 03). | Checked at 375 × 667 and 1366 × 768. | brief |
| NFR-004 | **Browsers.** Latest two major versions of Chrome and Edge on desktop, Safari on iOS, Chrome on Android. (ASSUMPTION Q-042) | Smoke test on each. | brief |
| NFR-005 | **Capacity.** At least **50 user accounts** and **10,000 non-deleted assets** with up to 3 photos each. | Test data set of 10,000 assets. | brief |
| NFR-006 | **Performance** on the BO's machine with 10,000 assets (ASSUMPTION Q-042): list, search and filter results in ≤ **2 s**; map shows all matching markers in ≤ **3 s** on desktop; dashboard in ≤ **2 s**; saving an asset with 3 photos of 10 MB each in ≤ **10 s** on the local network; CSV import of **1,000 rows** in ≤ **60 s**. | Timed with 10,000-asset data set, 95th percentile of 20 runs. | brief (50 users, 10,000 assets) |
| NFR-007 | **Security and permissions.** The server checks role and geofence on every write endpoint (the UI is never trusted); `401` when not logged in, `403` when not allowed; passwords stored only as a salted slow hash (e.g. bcrypt or Argon2), never logged or shown; session cookie `HttpOnly` and `SameSite`; uploaded files checked by content type and size on the server; all SQL parameterized. | QA permission checklist (`role-permissions`) through UI and direct API for every action in section 3. | brief (data protection, permissions) |
| NFR-008 | **Data protection.** Asset data, photos and user data are stored only on the organisation's machine (D-017). No asset or user data is sent to a third-party service. (Basemap tile requests: the suggested OpenStreetMap-based base map needs internet and sends only map-tile coordinates, no asset data; Q-024) | Network check: no outbound request carries asset or user data. | brief, D-017 |
| NFR-009 | **Audit integrity.** History entries cannot be edited or deleted through the application, by any role. | No API endpoint updates or deletes history. | D-006 |
| NFR-010 | **Excel 2016.** The template is a plain `.xlsx` that opens in Excel 2016 with working drop-down lists and no newer functions (no XLOOKUP, no dynamic arrays). Arabic text in the template and in CSV files saved from it is imported character-for-character identical to the source cells. | Open in Excel 2016; round-trip a file containing Arabic names. | D-018, D-008 |
| NFR-011 | **Local deployment.** The application runs on a single machine and is installed and started by following one short documented procedure; it can be moved to another machine (portable). | Phase 06 install test on a clean machine. | D-017 |
| NFR-012 | **Self-contained assets.** Fonts, scripts and styles are served by the application itself (no external CDN). | Network check. | D-017, bilingual-rtl skill |
| NFR-013 | **Boundary source.** District, municipality and KSA boundaries are read-only data loaded by one replaceable module; until Q-016 is answered, sample district/municipality polygons and a simplified public-domain KSA boundary are used. When district/municipality boundaries are unavailable, the district/municipality filters and the admin's district picker are shown disabled with a reason, and geofenced saves are blocked (ASSUMPTION Q-026). | Code review (Phase 04); test with the boundary table empty. | D-016, D-020, D-027 |
| NFR-014 | **Status not by colour alone.** Status is always shown with text or an icon shape as well as colour (map, list, details). | RTL/UX review. | brief (distinguish by status), geo-postgis skill |
| NFR-015 | **Simple to use.** Every main task (add asset, search, open map, import, dashboard) is reachable in at most **2 taps/clicks** from the home screen, and adding an asset is done on **one** screen (plus the nearby dialog when it appears). (ASSUMPTION Q-042) | Design review (Phase 02). | brief ("simple and easy") |

---

## 6. Business rules (BR)

| ID | Rule | Source |
|---|---|---|
| BR-001 | **Asset number** is generated by the server from a database sequence, unique, never reused, never typed or edited. Format `GA-` followed by at least 6 digits, zero-padded (`GA-000001`, …, `GA-999999`, then `GA-1000000`). Always stored with Western digits; shown with Arabic-Indic digits in the Arabic UI. (Format: ASSUMPTION Q-034) | D-007, D-025 |
| BR-002 | **Statuses** are exactly three: Good condition (بحالة جيدة), Needs maintenance (يحتاج إلى صيانة), Out of service (خارج الخدمة). Keys: `good`, `needs_maintenance`, `out_of_service`. | brief |
| BR-003 | **Photos:** at least **1**, at most **3** per asset. Each file JPG/JPEG, PNG or HEIC, at most **10 MB** (10,485,760 bytes); resized/compressed on upload. (Size, types and compression: ASSUMPTION Q-028) | D-013 |
| BR-004 | **Location** is required and must be inside the Saudi Arabia boundary polygon; points on the boundary line count as inside. Points outside are rejected (form, API, CSV). | D-027 |
| BR-005 | **Nearby check:** compares only with non-deleted assets of the **same category**; distance is measured in metres; an asset at a distance **less than or equal to** the category's nearby distance counts as nearby (inclusive). When editing, the asset itself is excluded. The result is a **warning, never a block**: the user must choose Save anyway or Cancel. (Inclusive boundary: ASSUMPTION Q-044; edit trigger: ASSUMPTION Q-029) | D-002, geo-postgis skill |
| BR-006 | **Nearby distance** is set per category, default **10 m**, a whole number of metres from **1 to 100** inclusive. (Range: ASSUMPTION Q-037) | D-002 |
| BR-007 | **Soft delete:** a deleted asset is kept in the database with who deleted it and when, and does not appear in the list, map, search, dashboard, category asset counts, nearby checks or duplicate checks for any role, except the admin's Deleted assets view. | D-005, D-029 |
| BR-008 | Only the System Administrator deletes assets, views deleted assets and restores them. | D-004, D-014, D-029 |
| BR-009 | **History** records every create, edit, status change, photo change, delete, restore and CSV-import create: user, timestamp, action, and each changed field old → new; plus the nearby confirmation (BR-005). History is never edited or deleted. | D-006 |
| BR-010 | Only the System Administrator can read the history (UI and API). | D-028 |
| BR-011 | Each user has exactly **one** role: System Administrator, Data Entry user or Viewer. Only the System Administrator creates accounts and assigns roles. | D-003, D-004 |
| BR-012 | **Geofencing** applies only to Data Entry users for whom the admin has turned it on. Such a user can add, move or edit an asset only when the locations in FR-044/FR-045 are inside or on the border of **any** of their assigned districts (one or more). Otherwise the action is **blocked** (not a warning) with a message naming the allowed districts. Admins are never geofenced. Geofencing never limits viewing. | D-010, D-012, D-019, D-030 |
| BR-013 | **CSV exact duplicate:** a row whose category, location (latitude and longitude each rounded to 6 decimals) and name (after BR-022 normalization) are all equal to those of an existing **non-deleted** asset is **not saved** and is reported as a duplicate. Status and notes are not compared. A row matching an earlier row of the same file that was saved counts as a duplicate too, because rows are processed in file order (ASSUMPTION Q-032). | D-031 |
| BR-014 | **CSV nearby:** any valid row that is not an exact duplicate is **saved**, even when it is within the category's nearby distance; it is then flagged "Saved – nearby" with the matching asset numbers. This includes assets saved from earlier rows of the same file (ASSUMPTION Q-032). Manual entry keeps the warn-and-confirm rule (BR-005). | D-031 |
| BR-015 | **CSV validation** uses exactly the same rules as the form (BR-002, BR-004, BR-012, BR-018, field rules of BR-021/BR-024) on every row; invalid rows are rejected and listed with row number and reason; valid rows are saved (partial import). | D-008, D-027, D-031 |
| BR-016 | **CSV photos:** imported assets are saved **without photos** (CSV cannot carry them) and show "No photo" in the list and details. The next time anyone edits such an asset in the form, at least 1 photo must be added before saving (BR-003). (ASSUMPTION Q-025) | D-008 vs D-013 |
| BR-017 | **Category names** are bilingual: an Arabic name and an English name, both required; each must be unique among categories (compared after BR-022 normalization, case-insensitive). **Asset names** are stored exactly as entered in one field, in any language. (Uniqueness: ASSUMPTION Q-031) | D-015 |
| BR-018 | **Digits:** the database, API, CSV/Excel files and URLs use Western digits; the Arabic UI displays Arabic-Indic digits; the English UI displays Western digits; inputs accept both forms and `٫` and normalize to Western before validation, search and saving. | D-025 |
| BR-019 | **Dates** are stored as Gregorian timestamps and displayed as Hijri (Umm al-Qura) and Gregorian together. Date pickers and filters use the Gregorian calendar with the Hijri date shown next to the value. | D-026 |
| BR-020 | **Registration date** is set by the server to the date and time the asset record is created (manual or CSV import) and cannot be edited. (ASSUMPTION Q-035) | brief (registration date) |
| BR-021 | **Coordinates** are decimal degrees (WGS84), stored with 6 decimal places; latitude −90…90, longitude −180…180 before the KSA check. | D-031 (6 decimals), geo-postgis skill |
| BR-022 | **Text normalization** for search, category-name uniqueness and CSV duplicate checks: أ, إ, آ → ا; ة → ه; ى → ي; tashkeel removed; Arabic-Indic digits → Western; leading/trailing spaces trimmed and repeated spaces collapsed; Latin letters compared case-insensitively. Stored values are not changed. | D-031, bilingual-rtl skill |
| BR-023 | A category can be deleted only when no asset, including soft-deleted assets, uses it (so a restored asset always has a category). (ASSUMPTION Q-031) | brief (manage categories), D-029 |
| BR-024 | **Field limits:** asset name required, 1–150 characters after trimming; notes optional, at most 1,000 characters; category names 1–60 characters each. (ASSUMPTION Q-036) | brief (fields) |
| BR-025 | **Accounts:** usernames unique (case-insensitive); accounts are deactivated, never deleted; the last active System Administrator cannot be demoted or deactivated, so at least one active admin always remains. (ASSUMPTION Q-033; username rules Q-038) | D-003 |

---

## 7. Out of scope (Won't in v1) and Future

| Item | Decision | Reason / source |
|---|---|---|
| Self-registration, SSO / Active Directory, email or SMS, "forgot password" by email | Won't (v1) | Not in brief; admin creates accounts and resets passwords (D-003, Lead scope guidance) |
| Users changing their own password | Future | Not in brief; raised in Q-038 |
| Bilingual asset names (separate Arabic and English name) | Won't | D-015 |
| Extra asset fields (e.g. installation date, cost, owner, barcode/QR) | Future | Brief lists 8 fields; Lead scope guidance |
| Export of assets to CSV/Excel, printable reports | Future | Not in brief |
| Dashboard for Data Entry users or Viewers; charts with drill-down or date filters | Won't (v1) | Brief and D-014 |
| Hard (permanent) delete | Won't | D-005 |
| Drawing custom geofence polygons; editing district or municipality boundaries in the app | Won't | D-012 (predefined districts), D-020 (read-only) |
| Storing assets on the enterprise map server | Won't (v1) | D-020 |
| Naming / integrating a specific map server product | Deferred | Q-016 |
| History of category and user changes | Future | D-006 covers assets only |
| Offline use in the field; native mobile apps | Won't (v1) | Brief: web application in the browser |
| Maintenance work orders, notifications, scheduling | Won't | Not in brief |
| Production hosting, high availability | Future | D-017 |
| Automated backups | Future (ASSUMPTION Q-045) | Not in brief; local deployment |
| Import of photos in bulk | Future | Linked to Q-025 |

---

## 8. Assumptions (awaiting BO / Lead answers)

Each assumption is used in this spec until it is answered; if the answer differs, the listed requirements change.

| # | Assumption (suggested default) | Affects | Question |
|---|---|---|---|
Q-024…Q-033 were raised by the Designer (TASK-002); this spec uses their suggested defaults. Q-034…Q-045 are raised by the BA.

| # | Assumption (suggested default used in this spec) | Affects | Question |
|---|---|---|---|
| A-01 | Base map: OpenStreetMap-based street map for v1 (needs internet) | NFR-008, EP-04 | Q-024 (Designer, Lead → BO) |
| A-02 | CSV-imported assets are saved without photos, marked "No photo"; a photo is required at their next edit | BR-016, FR-038, US-014, US-034 | Q-025 (Designer) |
| A-03 | Without district boundaries: geofenced saves blocked with a message; district/municipality filters and the district picker disabled with a reason; sample GeoJSON for the demo | FR-044, NFR-013, US-021, US-037, US-038 | Q-026 (Designer) |
| A-04 | Geofenced edit: Edit hidden and blocked on assets outside the user's districts; an outside asset can't be moved in (both current and saved location must be inside) | FR-045, BR-012, US-039 | Q-027 (Designer) |
| A-05 | Photos: JPG/JPEG, PNG or HEIC, at most 10 MB each, resized/compressed on upload | FR-015, BR-003, NFR-006, US-012 | Q-028 (Designer) |
| A-06 | Nearby check on edit runs only when location or category changes | FR-016, BR-005, US-014 | Q-029 (Designer) |
| A-07 | Phones reach the app over HTTPS (needed for GPS and camera) | NFR-003, US-016, US-017 | Q-030 (Designer → Lead) |
| A-08 | Category names unique per language; a category in use (incl. soft-deleted assets) can't be deleted; an unused one can | BR-017, BR-023, FR-033, US-029, US-031 | Q-031 (Designer) |
| A-09 | CSV: a row identical to an earlier saved row of the same file is a duplicate; rows near earlier rows of the same file are flagged nearby | BR-013, BR-014, FR-040, US-035 | Q-032 (Designer) |
| A-10 | Last active admin can't be demoted or deactivated; accounts can be deactivated, never deleted | FR-007, FR-009, BR-025, US-005, US-007 | Q-033 (Designer) |
| A-11 | Asset number format `GA-000001` (prefix `GA-`, at least 6 digits) | BR-001, US-009 | Q-034 |
| A-12 | Registration date = creation time, set by the server, not editable (also for imports) | BR-020 | Q-035 |
| A-13 | Asset name required, 1–150 chars; notes ≤ 1,000 chars; category names ≤ 60 chars; search covers asset number and name | BR-024, FR-021, US-009, US-019 | Q-036 |
| A-14 | Nearby distance a whole number 1–100 m; 3 seed categories from the brief examples | BR-006, FR-034, US-028, US-029 | Q-037 |
| A-15 | Username 3–30 chars (a–z, 0–9, `.`, `_`); password ≥ 8 with a letter and a digit; lockout 5 tries / 15 min; session 8 h; reset ends sessions; own-password change is Future | FR-003, FR-005, FR-008, FR-010, US-001, US-004, US-006, US-008 | Q-038 |
| A-16 | CSV format: fixed English column keys, comma, UTF-8 ± BOM, ≤ 10,000 rows and ≤ 10 MB, category/status matched by Arabic or English name | FR-036–FR-038, US-033, US-034 | Q-039 |
| A-17 | Geofencing can't be On with zero districts; when a geofenced user's role changes, their districts are cleared | FR-043, US-005, US-037 | Q-040 |
| A-18 | Arabic is the default language; choice saved per user | FR-052, US-046 | Q-041 |
| A-19 | Performance, browser and usability targets of NFR-004, NFR-006, NFR-015 | NFR-004, NFR-006, NFR-015 | Q-042 |
| A-20 | "Use my current location" button (Should) | FR-013, US-016 | Q-043 |
| A-21 | Nearby distance is inclusive: an asset exactly at the distance counts as nearby | BR-005, US-013 | Q-044 |
| A-22 | Backups are out of scope for v1 | Section 7 | Q-045 |
