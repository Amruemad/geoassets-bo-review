# GeoAssets — Requirements Specification

| Field | Value |
|---|---|
| Phase | 01 Business Analysis |
| Task | TASK-001 |
| Author | Business Analyst |
| Revision | 5 (release 1.1.0: FR-026, FR-028 and FR-035 amended "(rev 5, CR-0x)"; FR-058, FR-059 and FR-060 added; CR-01…CR-06 and DEF-005 described as built. Revision 4 text of all other requirements is unchanged.) |
| Status | Revision 5 DRAFT — behaviour signed off by the BO in D-094. Awaiting Lead review. Revision 4 APPROVED by BO 2026-12-11. |
| Date | Revision 5 follows the BO sign-off of release 1.1.0 (D-094). Revision 4 dated 2026-12-10. |
| Sources | `docs/00-inputs/business-requirements.md` (the brief), `docs/decisions/decision-log.md` D-001…D-095, `docs/questions/open-questions.md`, `docs/05-testing/testability-review.md`; revision 5 also: `docs/tasks/TASK-022-cr-map-login-dashboard.md`, `docs/handoffs/HO-022-dev-to-lead.md` (built behaviour), `docs/06-release/release-notes.md` (1.1.0), `docs/06-release/user-guide-en.md` and `user-guide-ar.md` (sections 3 and 7), `docs/tasks/inputs/TASK-025-i18n-diff-1.0.0-to-1.1.0.diff` (message keys) |

The decision log overrides the brief where they differ (for example, three roles instead of two: D-004).
Everything below traces to the brief or a decision. The few rules that are still open are marked **ASSUMPTION** and listed in section 8, each with its question or Lead default.
Terms follow `glossary.md`; message texts are referenced by their glossary key (e.g. `msg.outside_province`). Stories are in `user-stories.md`; the matrix is in `traceability.md`.
"Defined in Phase 03" means the Technical Lead fixes the value in the engineering plan; this spec deliberately does not invent it.

---

## 1. Purpose and scope

**Purpose (brief, Business Overview).** An organisation that manages public facilities needs a simple web application to register its field assets, record their data and geographic location, and track their condition.

**BO field workflow (D-052, D-055).** A field user walks the city, photographs each asset and records its coordinates (on the phone, using the current location), then either registers each asset on the spot or bulk-uploads a CSV with the photos at once.

**In scope for v1 (deadline Tuesday 2026-12-15, D-022):**

1. Login and user management by the System Administrator (D-003, D-004, D-042, D-047).
2. Registering, editing and soft-deleting assets with the 8 fields of the brief plus "Created by" / "Last edited by / on" (D-044), photos (1–3), location inside the **Eastern Province** (set on the map, by coordinates, or from the phone's location), and a nearby-asset warning (brief, D-002, D-005, D-013, D-037, D-052, D-062).
3. Asset list, search, filters and asset details (brief).
4. Interactive map on an Esri hybrid base map with clustering: all assets, distinguished by status, asset data on selection, search and filters, province, municipality, sub-municipality and district boundary layers shown live from the BO's map service (brief, D-016, D-033, D-051, D-060, D-061).
5. Category management with bilingual names and a per-category nearby distance (brief, D-002, D-015, D-040, D-046).
6. A simple dashboard (brief).
7. CSV import, with optional photos uploaded together, and an Excel reference template (D-008, D-018, D-031, D-048, D-055).
8. Geofencing for Data Entry users by assigned districts (D-010, D-012, D-019, D-030, D-036, D-049).
9. Asset change history and a Deleted assets view with restore, both for the System Administrator only (D-006, D-028, D-029).
10. Arabic and English with RTL, Arabic-Indic digits in Arabic, Hijri and Gregorian dates in Riyadh time, phone and desktop browsers (brief, D-025, D-026, D-032, D-050).
11. A nightly local backup with a documented restore step (D-054, delivered in Phase 06).

**Geographic scope (D-062):** v1 covers the **Eastern Province only** (Province_Boundary code 105 in the BO's map service); this supersedes "anywhere in Saudi Arabia" (D-027).
**Scale (brief):** 50 users and 10,000 assets at the start; designed for up to 20 users working at the same time (D-032 point 8, ASSUMPTION A-04).
**Deployment (D-017, D-039):** the organisation's own machine, reached by phones over HTTPS on the office network; production hosting later.

---

## 2. Roles

One role per user (D-004). Role names are used exactly as in `glossary.md`.

| Key | English | Arabic | Summary | Source |
|---|---|---|---|---|
| `admin` | System Administrator | مدير النظام | Full control: assets, categories, users, geofencing, dashboard, history, deleted assets | brief, D-004 |
| `data_entry` | Data Entry user | مستخدم إدخال البيانات | Adds and edits assets (cannot delete), imports CSV, manages categories; may be geofenced | D-004, D-014 |
| `viewer` | Viewer | مستخدم الاستعراض | Views assets, searches, uses the map; changes no asset data | brief, D-004 |

## 3. Permission matrix

✅ allowed · ❌ denied (UI hides it; API returns `403`) · ¹ subject to geofencing when the admin has turned it on for that Data Entry user (D-010, D-012, D-019, D-030, D-036).

| Action | admin | data_entry | viewer | Source |
|---|:-:|:-:|:-:|---|
| Log in, log out | ✅ | ✅ | ✅ | brief |
| Switch language (saves the user's own preference only) | ✅ | ✅ | ✅ | brief, D-050 |
| View asset list, asset details, asset photos, map, boundary layers | ✅ | ✅ | ✅ | brief, D-016 |
| Search and filter | ✅ | ✅ | ✅ | brief |
| Add asset (incl. photos, location) | ✅ | ✅ ¹ | ❌ | brief, D-004 |
| Edit asset (incl. status, location, photos) | ✅ | ✅ ¹ | ❌ | brief, D-004, D-036 |
| Delete asset (soft delete) | ✅ | ❌ | ❌ | D-004, D-005, D-014 |
| View deleted assets (list, details by URL) and restore them | ✅ | ❌ | ❌ | D-029, D-032 (8) |
| View an asset's change history | ✅ | ❌ | ❌ | D-028 |
| Download Excel template, import CSV (with photos) | ✅ | ✅ ¹ | ❌ | D-008, D-014, D-055 |
| View and download an import report | ✅ all reports | ✅ own reports | ❌ | D-032 (8), ASSUMPTION A-01 |
| View, add, edit categories (incl. nearby distance) | ✅ | ✅ | ❌ | brief, D-002, D-014 |
| Delete an unused category | ✅ | ✅ | ❌ | brief, D-014, D-040 |
| Dashboard | ✅ | ❌ | ❌ | brief, D-014 |
| Manage users: create, change role, reset password, deactivate/reactivate | ✅ | ❌ | ❌ | D-003, D-014, D-042 |
| Turn geofencing on or off for a Data Entry user; assign districts | ✅ | ❌ | ❌ | D-010, D-012, D-019, D-030, D-049 |

Geofencing never limits what any user can view (D-010 limits add and edit only).

---

## 4. Functional requirements (FR)

"The system" means the server enforces it; "the UI" means the browser shows it. Every write is checked on the server for role and, where it applies, geofence (NFR-007). Exact HTTP status codes for validation errors, conflicts and the nearby confirmation are **defined in Phase 03** (API spec); until then an AC says "not 2xx, nothing saved, no history entry".

### 4.1 Authentication and users (EP-01)

| ID | Requirement | Source |
|---|---|---|
| FR-001 | A user logs in with a **username and password**. On wrong credentials, an unknown username, a deactivated account or a locked username, the response gives no hint about which one applies (`msg.login_failed`, or `msg.account_locked` for any username that has had 5 failed attempts in a row, whether it exists or not). There is no self-registration. | brief (permissions), D-003, D-047 |
| FR-002 | A logged-in user can log out from every screen. After logout, the browser Back button or an old URL shows the login screen. | brief (permissions) |
| FR-003 | A request without a valid session gets `401`; the UI shows the login screen and, after login, returns the user to the page they asked for if their role allows it. A session ends **8 hours after login**, or earlier after **60 minutes without activity**; a form being filled keeps its unsaved input across the re-login (D-056). The session length, idle timeout and lock time (FR-010) are server settings, so the test environment can shorten them. | brief (permissions), D-047, D-056 |
| FR-004 | Every API request is checked against section 3 on the server. A denied request returns `403` with a message in the user's saved language (D-050), changes nothing and writes no history. The UI hides menu items, buttons and screens the role can't use; typing the URL of a hidden screen shows the no-permission page (`msg.forbidden`). | brief (permissions), D-004 |
| FR-005 | The System Administrator creates a user account with: username (unique case-insensitively, 3–30 characters: a–z, 0–9, `.`, `_`), full name (1–100 characters), role, and an initial password (BR-025). For a Data Entry account, the geofencing settings of FR-043 are also offered. | D-003, D-004, D-047 |
| FR-006 | The System Administrator sees a Users list with username, full name, role, Active/Deactivated and, for Data Entry users, geofencing On/Off. | D-003 |
| FR-007 | The System Administrator changes a user's role; it applies from that user's next request. The role of the **last active System Administrator** can't be changed (`msg.last_admin`). When the role changes away from Data Entry, geofencing is turned off and the districts are cleared. | D-003, D-042, D-049 |
| FR-008 | The System Administrator sets a new password for any user (reset). Passwords are at least **8 characters with at least one letter and one digit**. A reset ends all of that user's sessions. | D-047 |
| FR-009 | The System Administrator deactivates and reactivates a user account. A deactivated user can't log in, and their open sessions end at their next request. The last active System Administrator can't be deactivated (`msg.last_admin`). Accounts are never deleted, so history keeps the user's name. | D-042 |
| FR-010 | After **5 failed logins in a row** for one username, logins with that username are refused for **15 minutes** (`msg.account_locked`). A successful login resets the counter; an admin password reset clears the lock. | D-047 |
| FR-059 | **(rev 5, CR-04, D-092 (3))** **Login page layout.** The login page has the login card (form, language switch, theme switch and messages, behaviour unchanged) and a hero image. At **1024 px and wider**: a split screen, with the card in a column on the **start side** (**42%** of the page width; right in Arabic, left in English) and a **full-height image panel** on the **end side** (**58%**) showing the logo, the app name, the tagline (`login.tagline`: "اعرف أين يقع كل أصل." / "Know where every asset is.") and the credit (`login.credit`: "الصور © Esri" / "Imagery © Esri"). At **768 to 1023 px**: the image fills the page and the card is centred over it. **Below 768 px**: the form only, with an image band at the top of the page, above the form. The image is a still of the Eastern Province coast (Dammam and Khobar corniche area) from the Esri satellite basemap, shipped with the app (not downloaded at run time). It is the same image in light and dark; only the overlay follows the theme. The public login page shows **no asset data**. | D-091 (CR-04), D-092 (3), D-094 |

### 4.2 Asset registration and editing (EP-02)

| ID | Requirement | Source |
|---|---|---|
| FR-011 | The Add asset form has: asset name (required), category (required, from the category list), status (required, one of the 3 statuses, none preselected), location (required), photos (1–3, required), notes (optional). On save the server sets the **asset number** (BR-001), **registration date** (BR-020) and **Created by** (BR-027); none can be typed or edited. If no category exists, the form shows `msg.no_categories` instead of the category list. After saving, the UI shows the asset details with the new asset number. If the save fails (network or server error), the UI shows `msg.save_failed` and keeps every entered value and photo so the user can retry; tapping Save twice creates exactly one asset. | brief (Asset Management), D-013, D-043, D-044 |
| FR-012 | The user sets the location **on the map** (the interaction, e.g. tap/drag or a fixed centre pin, is decided in the Phase 02 design, D-032 point 6) or by **typing latitude and longitude** in decimal degrees. The map position and the two fields show the same location. Input accepts Western and Arabic-Indic digits and `٫` (BR-018); values are stored with 6 decimals (BR-021). | brief (map: set location), D-025, D-032 |
| FR-013 | A **"Use my current location"** button fills the location from the browser's geolocation. If permission is refused or no position arrives within 15 seconds, the UI shows `msg.location_denied` or `msg.location_timeout` and the user sets the location on the map or by coordinates. | D-052, D-039 (HTTPS) |
| FR-014 | The server rejects any location outside the **Eastern Province** polygon (Province_Boundary code 105, from the local copy loaded from the BO's map service) with `msg.outside_province`. A point on the border is accepted. The same check applies to the form, the API and every CSV row (BR-004). | D-062, D-060, D-061 |
| FR-015 | The user attaches photos from the phone camera or from files: at least **1**, at most **3**, each **JPG/JPEG or PNG**, at most **10 MB** (BR-003). The UI shows a thumbnail per photo with Remove, hides Add photo at 3 photos, and blocks saving with 0 photos. The server enforces the same limits and stores each photo resized/compressed. Photo files are served only to logged-in users; photos of a soft-deleted asset are served only to admins. | brief (photo), D-013, D-037 |
| FR-016 | **Nearby check** (BR-005). On add, and on edit when the location or category changed (D-038), after all other checks pass (BR-026), the server looks for non-deleted assets of the **same category** within the category's nearby distance, inclusive (D-053). If any are found, nothing is saved yet and the UI lists up to the **5 nearest** (asset number, name, distance rounded half up to whole metres) with **Save anyway** and **Cancel**. Save anyway saves the asset and records the confirmation in the history; it skips only the nearby check, never another check (D-032 point 2). Cancel returns to the form with all data kept. | brief (map: nearby assets), D-002, D-032, D-038, D-053 |
| FR-017 | The user edits an asset's name, category, status, location, photos and notes. Asset number, registration date and Created by are read-only; values sent for them, or for deletion fields, are ignored. On save the server sets **Last edited by / on** (BR-027) and applies the checks of FR-011–FR-016 in the order of BR-026. If someone else saved the asset after the user opened it, the save is refused with `msg.edit_conflict` and nothing changes (BR-028). Editing a soft-deleted asset returns `404`. | brief (edit), D-004, D-032, D-044 |
| FR-018 | The System Administrator deletes an asset after confirming a dialog that shows its asset number and name. The asset is soft-deleted (BR-007) and the deletion is recorded in the history. | brief (delete), D-005 |
| FR-019 | Any role opens **asset details**: asset number, name, category (UI language), status, location (coordinates and a small map), photos (full size on tap), notes, registration date, **Created by**, **Last edited by** and **Last edited on** (dates per BR-019). Actions shown depend on the role. A soft-deleted asset opened by URL returns "not found" (`msg.not_found`) for Data Entry users and Viewers; an admin sees it marked Deleted, with Restore and without Edit (ASSUMPTION A-02). | brief (map: show asset data), D-004, D-044, D-032 (8) |

### 4.3 Asset list, search and filter (EP-03)

| ID | Requirement | Source |
|---|---|---|
| FR-020 | All roles see a paged **asset list** of non-deleted assets with columns: asset number, name, category, status, registration date, and the total number of matching assets. Created by / Last edited are **not** list columns: they are shown on the details, to keep the list readable on a phone. Page size and the phone layout follow the approved Phase 02 design. No match → `msg.no_assets`. | brief (view, search), D-044 |
| FR-021 | **Search** by asset number or asset name (D-045), partial match, case-insensitive, after BR-022 normalization (e.g. `GA-٠٠٠١٢٣` finds `GA-000123`; `اشجار` finds `أشجار`). | brief (search), D-045 |
| FR-022 | **Filter** by category (one or more) and by status (one or more). Several values in one filter combine with OR. | brief (filter) |
| FR-023 | **Filter** by one district or one municipality, from the boundary copy the loader takes from the BO's map service. An asset matches when it is inside or on the border of the boundary. Names show in the UI language; when a boundary has no English name, the English UI shows its Arabic name (BR-030). If no boundaries have been loaded, this filter is shown disabled with `msg.boundaries_unavailable`. | D-016, D-060, D-061, D-064 |
| FR-024 | **Filter** by registration date range (from / to, both inclusive, Riyadh calendar days, BR-019); Gregorian date picker with the Hijri date shown next to each selected value. "From" later than "to" → `msg.date_range_invalid`. | D-026, D-032 |
| FR-025 | Search and filters combine with AND. The same search and filter values apply to the list and the map, and are kept when switching between them. "Clear filters" resets them. | brief (map: search and filter) |

### 4.4 Interactive map (EP-04)

| ID | Requirement | Source |
|---|---|---|
| FR-026 | **(rev 5, CR-06, D-093)** The map uses the **ArcGIS Maps SDK for JavaScript** on an **Esri hybrid** base map (World Imagery + labels/roads). It shows **all non-deleted assets** that match the current search and filters. Assets are grouped by the SDK's **built-in point clustering**, with a count on each cluster, **only at scales smaller than 1:50,000** (zoomed out further than 1:50,000). At **1:50,000 or closer** there are no clusters: every asset is its own marker and can be selected (FR-028). Clusters and stacked markers are opened with FR-060. | brief, D-033, D-051, D-093 |
| FR-027 | Each marker shows the asset's **status** by colour **and** by a distinct icon shape; a legend lists the 3 statuses in the UI language. | brief (distinguish by status) |
| FR-028 | **(rev 5, CR-03, DEF-005)** Selecting a single asset (a click on its marker on the map, or an asset name in a list opened by FR-060) opens a **popup** anchored on the asset on a desktop map, and a **bottom sheet** with the same content on a phone (below 768 px). The popup shows, in this order: the first photo as a thumbnail (or "No photo", `import.no_photo`); asset number; name; category; status (icon and label); district; municipality (`—` when the asset lies in no such boundary); registration date (Hijri and Gregorian, FR-054); coordinates; **last edited by and on** (`popup.last_edited`). Actions: **View details** (opens the asset details, FR-019), **Edit** (shown only when the user's role and geofence allow it, the same rule as FR-019 and FR-045), and **Zoom to asset** (`popup.zoom_to`). A close button and Esc close it. The desktop popup stays anchored to its asset when the map is panned or zoomed. A click on a single marker always opens its popup (DEF-005). All user text in the popup is shown as text (NFR-007). | brief (show asset data when selected), D-032 (3), D-092 (2), D-093, D-094 |
| FR-029 | The user switches the **province**, **municipality**, **sub-municipality** and **district** boundary layers on and off independently; all are off by default. They are shown **live from the BO's ArcGIS map service** (layers 14, 0, 1, 2) and are read-only; labels follow BR-030. The province layer also shows Al-Baha, added from a public-domain source for display only (D-063). | D-016, D-020, D-060, D-061, D-063, D-064 |
| FR-058 | **(rev 5, CR-01, CR-02, D-092 (1))** **Map filter panel.** The map's **filter button** (at the end of the search field) opens and closes a **Filters** panel **on the map**; it does not open the asset list. The button is a toggle with `aria-expanded`. It shows how many filter groups are on: status, category, district, municipality, and the date range (From or To, counted as one group). The search text is not counted. The panel holds, in this order: the status chips (multi-select; **All** clears them; each chip shows the status label and icon, Q-079); then category, district, municipality and the registration date range (FR-022 to FR-024); then **Clear filters** (`action.clear_filters`) and a live count of matching assets. The status chips appear **only** inside this panel. The panel shares its values with the asset list (FR-025), and the map updates as each choice changes. The panel closes on a second press of the button, on Esc, and on its close button; focus then returns to the button. Desktop: the panel sits under the search field, has the same width, and scrolls inside when it is taller than the space. Phone (below 768 px): a full-width section above the bottom sheet. Available to every role. | brief (map: search and filter), D-091 (CR-01, CR-02), D-092 (1), D-094 |
| FR-060 | **(rev 5, CR-06, D-093)** **Cluster and stacked-marker list.** A click on a cluster (possible only at scales smaller than 1:50,000, FR-026), or on markers drawn on top of each other, opens a popup that lists every asset in it, each with its name, under the title `popup.group_title` ("{n} assets at this place" / "{n} أصل في هذا الموقع", n = the number listed). Markers count as drawn on top of each other when their centres are within **12 screen pixels** of the clicked marker (the built value, Q-078). A name in the list opens that asset's popup card (FR-028), and **Back to the list** (`popup.back_to_list`: "Back to the list" / "العودة إلى القائمة") returns to the list. At 1:50,000 or closer there are no clusters, so only stacked markers open this list. | BO retest of 1.1.0 (D-093), DEF-005 |

### 4.5 Categories (EP-05)

| ID | Requirement | Source |
|---|---|---|
| FR-030 | Admin and Data Entry users see the category list: Arabic name, English name, nearby distance (m), number of non-deleted assets. | brief, D-014 |
| FR-031 | Admin and Data Entry users add a category with an **Arabic name** and an **English name** (both required, unique per language, BR-017) and a **nearby distance** prefilled with **10** (BR-006). | brief, D-002, D-015, D-040, D-046 |
| FR-032 | Admin and Data Entry users edit a category's names and nearby distance. A new distance applies to every nearby check made after the change; saved assets are not re-checked. | D-002 |
| FR-033 | Admin and Data Entry users delete a category only when **no asset, including soft-deleted assets,** uses it (BR-023); otherwise `msg.category_in_use` shows the number of assets using it. | brief, D-040 |
| FR-034 | A new installation contains: أعمدة الإنارة / Street lights, الأشجار / Trees, اللوحات الإرشادية / Guide signs, each with a 10 m nearby distance. | D-046 |

### 4.6 Dashboard (EP-06)

| ID | Requirement | Source |
|---|---|---|
| FR-035 | The System Administrator sees a dashboard with: **total assets**; **assets per category** (every category, including 0); **assets per status** (all 3, including 0). Soft-deleted assets are not counted. With 0 assets every number shows 0 and no chart area is broken. **(rev 5, CR-05, D-092 (4))** The dashboard is a panel layout with: KPI tiles (total, the 3 statuses with their share of the total, assets added in the last 30 days); a status donut chart; a status-coloured map panel; assets by category; the top 10 municipalities; registrations per month for the last 12 months; and the 5 most recent assets. Each figure can open the asset list with that filter set, as detailed in US-032 AC8…AC16 (each monthly column and month name opens the list filtered to that month, `#from=`/`#to=`; Lead decision Q-076). | brief (Dashboard), D-014, D-091, D-092, D-094 |
| FR-061 | **(rev 5, CR-07, D-096)** **Dashboard municipality filter.** At the top of the dashboard the System Administrator picks **one or more municipalities** ("All" when none is picked; each picked municipality shows as a tag with a remove button, plus Clear filters). Every figure then counts only the non-deleted assets inside **any** of them (the same spatial test as the list filter, FR-025): KPI tiles, status donut, map, by category (every category still listed, with 0), top municipalities, registrations per month, recent assets. Every drill-down link carries the municipalities (`#…&municipality=<id>,<id>`), and the choice is kept in the address (`/dashboard?municipality=<id>,<id>`), not between visits. A malformed id is refused (400); an unknown one gives zeros. | D-096 |

### 4.7 CSV import and Excel template (EP-07)

| ID | Requirement | Source |
|---|---|---|
| FR-036 | Admin and Data Entry users download an **Excel template** (`.xlsx`, Excel 2016, NFR-010) with: a data sheet whose header is `name, category, status, latitude, longitude, notes, photo_1, photo_2, photo_3` and 3 sample rows inside the Eastern Province (one with photo names, one without); drop-down lists for category (current names) and status (3 statuses); an instructions sheet in Arabic and English covering required fields, Eastern-Province-only locations, duplicate and nearby handling, the photo columns (file names, JPG/PNG ≤ 10 MB, upload the photos or one ZIP with the CSV, ≤ 500 MB per import), and how to save as CSV ("CSV UTF-8" or plain "CSV" are both accepted, FR-037). | D-008, D-018, D-048, D-055 |
| FR-037 | Admin and Data Entry users upload **one CSV file** (comma-separated; at most **10,000 data rows** and **10 MB** = 10,485,760 bytes) **plus, optionally, photos** as several JPG/PNG files or one ZIP (total upload ≤ **500 MB**). Encoding: UTF-8 with or without BOM; a file that is not valid UTF-8 is read as **Windows-1256** (D-048). A file that has a missing required column, no data rows, or exceeds a limit is refused as a whole (`msg.import_file_invalid` with the reason) and nothing is saved. Columns are matched by header name in any order, extra columns are ignored, quoting follows RFC 4180, and only comma is accepted: a semicolon file is refused with a message explaining how to save as CSV (D-057). Blank lines and surrounding spaces follow ASSUMPTION A-06. | D-008, D-048, D-055 |
| FR-038 | Each row is validated with the same rules as the form, in the order of BR-026 (BR-015): required fields; name and notes length; category matching an existing Arabic or English name; status matching an Arabic label, English label or key; latitude/longitude numbers (either digit form) inside the Eastern Province; geofence (FR-046); photos (FR-055). Invalid rows are **rejected** with a reason; valid rows are **saved** with an asset number, registration date and Created by like manual ones. Rows are processed in file order. | D-008, D-031, D-048, D-062 |
| FR-039 | A row that is an **exact duplicate** of an existing non-deleted asset, including one saved from an earlier row of the same file (BR-013), is **not saved** and is reported as Duplicate with the existing asset number. | D-031, D-041 |
| FR-040 | A valid row that is not an exact duplicate but lies within its category's nearby distance of a non-deleted asset, including one saved from an earlier row of the same file, is **saved** and reported "Saved – nearby" with the matching asset numbers (up to 5). | D-031, D-041 |
| FR-041 | During an import the UI shows that it is in progress (for files up to 10,000 rows; the time target is **defined in Phase 03**). Afterwards it shows an **import report**: counts of Saved, Saved – nearby, Duplicate, Rejected; and every row that is not plain "Saved" with its row number (header = row 1), result and reason in the UI language. The report is visible to the user who ran the import and to admins (ASSUMPTION A-01). If the connection drops before the server receives the whole upload, nothing is saved and `msg.upload_failed` appears. | D-008, D-031, D-032 (8) |
| FR-042 | The user downloads the import report as CSV (UTF-8 with BOM): row number, result, reason, asset number. Any cell starting with `=`, `+`, `-` or `@` is written prefixed with `'` (D-032 point 3). Same visibility as FR-041. | D-031, D-032 |
| FR-055 | **Import with photos.** The optional columns `photo_1`…`photo_3` hold photo file names. For each named photo the uploaded file must be present, JPG/PNG and ≤ 10 MB; otherwise the **row** is rejected with the reason (`import.photo_missing`, `import.photo_type`, `import.photo_size`) and nothing of that row is saved. A row with no photo names is saved with no photos and marked "No photo" (BR-016). Saved photos are compressed like manual uploads. Photo names are matched ignoring case, and folders inside a ZIP are ignored (D-057); unused or reused files follow ASSUMPTION A-06. Reading coordinates from the photos' GPS data is Future. | D-034, D-055 |

### 4.8 Geofencing (EP-08)

| ID | Requirement | Source |
|---|---|---|
| FR-043 | On a **Data Entry** account only, the System Administrator turns geofencing **On** or **Off** and assigns **one or more districts** from the district boundaries loaded from the map service (names per BR-030). Geofencing can't be turned On with zero districts (`msg.select_district`). No geofencing option appears on admin or Viewer accounts. If no boundaries have been loaded, the district picker is shown disabled with `msg.boundaries_unavailable`. Changes apply from the user's next save. | D-010, D-012, D-019, D-030, D-049, D-061, D-064 |
| FR-044 | A geofenced Data Entry user can **add** an asset only if its location is inside or on the border of **any** of their districts; otherwise the save is blocked (`msg.geofence_blocked`, naming the districts). If district boundaries are unavailable, all their saves are blocked (`msg.boundaries_unavailable`). | D-010, D-012, D-019, D-061 |
| FR-045 | A geofenced Data Entry user can **edit** an asset only if **both** its current location and the location being saved are inside or on the border of any of their districts. Edit is hidden on assets outside their districts and blocked on the server; an outside asset can't be moved in. Without boundaries, edits are blocked as in FR-044. | D-036, D-061 |
| FR-046 | During CSV import by a geofenced Data Entry user, each row outside all their districts is **rejected** (`import.outside_districts`). | D-012, D-036 |
| FR-047 | While adding or editing an asset, a geofenced Data Entry user sees their assigned districts outlined on the map. **(rev 5, D-098)** Built in 1.2.0: the outlines and names are drawn live from the BO map service (D-061), filtered by the user's district codes; a new asset opens on them. | D-012, D-098 |

### 4.9 History and deleted assets (EP-09)

| ID | Requirement | Source |
|---|---|---|
| FR-048 | The server records a **history entry** for every asset create (manual or import), edit (one entry per save, each changed field old → new), status change, photo added/removed, delete and restore, with user, action and timestamp (BR-009). A save confirmed with **Save anyway** is marked "Nearby warning confirmed" with the listed asset numbers. History can't be edited or deleted. | D-006, D-002 |
| FR-049 | The System Administrator opens an asset's **Change history** from its details: entries newest first, each with date and time (BR-019), user's full name, action, and changed fields old → new (labels in the UI language). Other roles don't see it; the API returns `403`. | D-028 |
| FR-050 | The System Administrator opens a **Deleted assets** list: asset number, name, category, status, deleted by, deleted on; searchable as FR-021. Other roles don't see it; the API returns `403`. | D-029 |
| FR-051 | The System Administrator **restores** a deleted asset after confirming. It returns to the list, map, search, dashboard and nearby checks with all data, asset number and registration date unchanged; restore does **not** run the nearby check (ASSUMPTION A-03); the restore is recorded in the history. | D-029, D-032 (8) |

### 4.10 Language and layout (EP-10)

| ID | Requirement | Source |
|---|---|---|
| FR-052 | A language switch (العربية / English) is visible on every screen, including login. Arabic is the default; the choice is saved for the user and used at their next login on any device. This is the only write a Viewer can make, and it changes only their own language. | brief, D-050 |
| FR-053 | The Arabic UI shows every number (counts, dates, asset numbers, coordinates, distances) in Arabic-Indic digits; the English UI in Western digits. Inputs (coordinates, nearby distance, search, date filter, CSV values) accept both forms and `٫`, normalized to Western before validation, search and saving (BR-018). | D-025 |
| FR-054 | Every displayed date shows **Hijri (Umm al-Qura)** and **Gregorian** together, in **Asia/Riyadh** time, e.g. `١ رجب ١٤٤٨ هـ — ١٠ ديسمبر ٢٠٢٦` / `1 Rajab 1448 AH — 10 December 2026` (English uses the `en-GB` locale). Narrow table cells chosen in the Phase 02 design may show the Gregorian date with the Hijri date in a tooltip. | D-026, D-032 |
| FR-057 | **Light and dark theme** (revision 4). The app has a light and a dark theme. By default it follows the device setting (`prefers-color-scheme`). A three-option switch **System / Light / Dark** is on the login card and in the account menu, for every role and for logged-out visitors; the choice overrides the device setting, is saved on the device only (browser storage, no server write, no account setting) and survives reload, logout and login. The base map stays the same Esri hybrid in both themes; only the app's own surfaces change. Every colour comes from a semantic token that has a light and a dark value (no raw colour values in components). Glass surfaces become solid when the browser reports reduced transparency or has no background blur. Status stays icon shape plus text in both themes (NFR-014). Not in scope: a per-user server-side theme, scheduled (time-of-day) switching, or a dark base map. | D-075, D-076 |

### 4.11 Operations (EP-11)

| ID | Requirement | Source |
|---|---|---|
| FR-056 | Every night at a time set during installation (default 02:00 Riyadh time), the system backs up the **database and all photos** to a local folder configured at installation. A documented **restore step** (Phase 06 guide) brings a clean installation back to the state of a chosen backup. How many backups are kept is set at installation (default 7). The backup tool and schedule mechanism are **defined in Phase 03**. | D-054 |

---

## 5. Non-functional requirements (NFR)

| ID | Requirement | Measure / check | Source |
|---|---|---|---|
| NFR-001 | **Bilingual.** Every user-facing text (labels, messages, errors, empty and loading states) exists in Arabic and English; no hard-coded text; category names in both languages (BR-017). | Automated test fails if a key is missing in `ar.json` or `en.json`; no raw key on any screen. | brief, D-015 |
| NFR-002 | **RTL/LTR.** Every screen and dialog passes the `bilingual-rtl` RTL review checklist in Arabic at phone width, Arabic at desktop width and English at desktop width. | Checklist result per screen in the QA report. | brief |
| NFR-003 | **Phone and desktop.** Every screen works in portrait at **360 px and 375 px** wide and on desktop at **1366 px** and wider, with no page-level horizontal scrolling (tables may scroll inside their container). 360 px is the minimum and portrait is required; landscape must not break but isn't separately tested (D-058). Field registration (location, camera, current location) works on a phone that reaches the app over HTTPS (D-039). | Checked at 360 × 640, 375 × 667 and 1366 × 768. | brief, D-039, D-058 |
| NFR-004 | **Browsers.** Latest two major versions, as of the Phase 05 start date, of Chrome and Edge on desktop, Safari on iOS and Chrome on Android. Smoke test on each: log in, add an asset with 1 photo, open the map, search, switch language. | Smoke test per browser; iOS/Android on real devices. | D-051 |
| NFR-005 | **Capacity.** At least **50 user accounts** and **10,000 non-deleted assets** with up to 3 photos each; up to **20 users working at the same time** (ASSUMPTION A-04). | Test data set of 10,000 assets. | brief, D-032 (8) |
| NFR-006 | **Performance** with 10,000 assets: list, search and dashboard ≤ **2 s**; map ≤ **3 s** on desktop. Test conditions (reference machine, timer start/stop, network, phone map target, photo-upload and import times) are **defined in Phase 03**. | Per the Phase 03 test conditions. | D-051 |
| NFR-007 | **Security.** The server checks role and geofence on every write endpoint; `401` not logged in, `403` not allowed; passwords stored only as a salted slow hash (e.g. bcrypt or Argon2), never logged, never in any API response; session cookie `HttpOnly`, `SameSite=Lax`, and `Secure` over HTTPS; uploaded files checked by content and size on the server; parameterized SQL. **Output safety (D-032 point 3):** all user-entered text (asset names, notes, category names, full names, CSV cells) is rendered as text, never as HTML, everywhere it appears (list, details, map popup, nearby dialog, history, import report, Excel lists); downloaded CSV cells starting with `= + - @` are prefixed with `'`. | `role-permissions` checklist via UI and API; script-like name test; injection probe in search. | brief (data protection, permissions), D-032, D-039 |
| NFR-008 | **Data protection.** Asset, photo and user data are stored only on the organisation's machine (D-017). The only outbound traffic is the **Esri base-map requests** (public services, no API key, D-059) and the **boundary-layer requests to the BO's map service** (D-061). Neither carries asset or user data, and their `Referer` holds only the app's origin, never a page path. | Network capture during a full session. | brief, D-017, D-033, D-059, D-061 |
| NFR-009 | **Audit integrity.** History entries can't be changed or deleted through the application by any role. | `PUT`, `PATCH`, `DELETE` on history routes are not 2xx for every role and the history row count is unchanged. | D-006 |
| NFR-010 | **Excel 2016.** The template is a plain `.xlsx` that opens in Excel 2016 with working drop-down lists and no newer functions (no XLOOKUP, no dynamic arrays). Arabic text saved from it, as "CSV UTF-8" or as plain "CSV" (Windows-1256), is imported identical to the source cells. | Structure checked automatically (e.g. `openpyxl`); opening in Excel 2016 checked manually on the BO's build. | D-018, D-048 |
| NFR-011 | **Local deployment.** The application runs on one machine, is installed and started by following one documented procedure, and can be moved to another machine. Step and time limits are set in the Phase 06 plan. | Phase 06 install test on a clean machine. | D-017 |
| NFR-012 | **Self-contained assets.** Fonts, scripts and styles are served by the application (no CDN); the ArcGIS SDK files are served locally too, and only base-map tiles come from the internet (NFR-008). | Network capture. | D-017, D-033 |
| NFR-013 | **Boundaries.** The BO's ArcGIS map service (D-060) is the only source of boundaries. The map shows them **live** from the service. The copy in the app's database (province, municipality, sub-municipality, district), which is used for the Eastern Province check, the filters and geofencing, is loaded **only from the service** by one loader module (D-061), so these checks keep working if the service is down. Al-Baha is added to the province data from a public-domain source, for display only (D-063). Tests use a fixture with known vertices, not the live service (D-032 point 5). If no boundaries have been loaded: filters and the district picker disabled with a reason; geofenced saves blocked. | Tests with the fixture and with the boundary table empty. | D-016, D-020, D-032, D-060, D-061, D-062, D-063 |
| NFR-014 | **Status not by colour alone.** Status is always shown with text or an icon shape as well as colour (map, list, details, dashboard). | Design and RTL review. | brief |
| NFR-015 | **Simple to use.** Every main task (add asset, search, open map, import, dashboard) is reachable in at most **2 taps/clicks** from the home screen. Adding an asset is one task whose steps follow the approved Phase 02 flow (plus the nearby dialog when it appears). | Taps counted in Phase 02 design review and Phase 05. | brief, D-051, D-032 (6) |
| NFR-016 | **Contrast in both themes** (revision 4). In the light and in the dark theme, text has a contrast ratio of at least **4.5:1** against its background (WCAG 2.1 AA), large text (from 24 px, or 18.66 px bold) and icons, input borders and focus rings at least **3:1**; status colours are re-checked on the dark surfaces. Applies to every screen, dialog and message, including error, empty and loading states, and to glass surfaces in their solid fallback. | Contrast of every semantic token pair computed in Phase 02 and re-checked in Phase 05, in both themes. | D-075 |

---

## 6. Business rules (BR)

| ID | Rule | Source |
|---|---|---|
| BR-001 | **Asset number:** generated by the server from a database sequence; unique; never reused, typed or edited. Format `GA-` + at least 6 zero-padded digits (`GA-000001` … `GA-999999`, then `GA-1000000`). Stored with Western digits; shown with Arabic-Indic digits in Arabic. | D-007, D-043, D-025 |
| BR-002 | **Statuses** are exactly three: Good condition (بحالة جيدة), Needs maintenance (يحتاج إلى صيانة), Out of service (خارج الخدمة). Keys: `good`, `needs_maintenance`, `out_of_service`. | brief |
| BR-003 | **Photos:** at least **1**, at most **3** per asset (except BR-016). Each **JPG/JPEG or PNG**, at most **10 MB** (10,485,760 bytes), resized/compressed on upload. | D-013, D-037 |
| BR-004 | **Location** is required and must be inside the **Eastern Province** (Province_Boundary code 105 from the BO's map service); points on the border count as inside. Outside → rejected (form, API, CSV) with `msg.outside_province`. Supersedes "inside Saudi Arabia" (D-027). | D-062 |
| BR-005 | **Nearby check:** only non-deleted assets of the **same category**; distance = PostGIS `ST_Distance` on `geography` between the **stored** 6-decimal coordinates; an asset at a distance **≤** the category's nearby distance is nearby (inclusive). On edit, it runs only when the location or category changed, and the asset itself is excluded. The result is a **warning, never a block**: Save anyway or Cancel. | D-002, D-032 (1), D-038, D-053 |
| BR-006 | **Nearby distance** per category: whole metres from **1 to 100**, default **10**. | D-002, D-046 |
| BR-007 | **Soft delete:** a deleted asset is kept with who deleted it and when, and does not appear in the list, map, search, dashboard, category asset counts, nearby checks or duplicate checks for any role; its photos are served to admins only. Exception: the admin's Deleted assets view and the admin's view of its details. | D-005, D-029 |
| BR-008 | Only the System Administrator deletes assets, views deleted assets and restores them. | D-004, D-014, D-029 |
| BR-009 | **History** records every create (manual or import), edit, status change, photo change, delete and restore: user, timestamp, action, each changed field old → new; plus the nearby confirmation. Never edited or deleted. | D-006 |
| BR-010 | Only the System Administrator can read the history (UI and API). | D-028 |
| BR-011 | Each user has exactly **one** role. Only the System Administrator creates accounts and assigns roles. | D-003, D-004 |
| BR-012 | **Geofencing** applies only to Data Entry users for whom the admin turned it on, with one or more districts. Add: the location must be inside or on the border of any assigned district. Edit: both the current and the saved location must be inside (D-036). Otherwise **blocked** (not a warning) with the district names. Admins are never geofenced; geofencing never limits viewing; without boundaries, geofenced saves are blocked. | D-010, D-012, D-019, D-030, D-036, D-061 |
| BR-013 | **CSV exact duplicate:** same category, same location (latitude and longitude each rounded to 6 decimals, BR-021) and same name after BR-022 normalization as an existing **non-deleted** asset, including one saved from an earlier row of the same file → **not saved**, reported Duplicate. Status, notes and photos are not compared. | D-031, D-041 |
| BR-014 | **CSV nearby:** any valid row that is not an exact duplicate is **saved**, even within the nearby distance (also of an earlier row of the same file), and flagged "Saved – nearby" with the matching asset numbers. Manual entry keeps warn-and-confirm (BR-005). | D-031, D-041 |
| BR-015 | **CSV validation** uses exactly the form's rules and order (BR-026) on every row, plus the photo rules of BR-029; invalid rows are rejected with row number and reason; valid rows are saved (partial import). | D-008, D-031, D-055, D-062 |
| BR-016 | **No photo:** a CSV row with no photo names is saved with no photos and marked "No photo". The next time anyone edits that asset in the form, at least 1 photo must be added before saving. | D-034 |
| BR-017 | **Category names:** Arabic and English names, both required, each unique within its language after BR-022 normalization (case-insensitive). **Asset names** are stored exactly as entered in one field. | D-015, D-040 |
| BR-018 | **Digits:** database, API, CSV/Excel files and URLs use Western digits; the Arabic UI displays Arabic-Indic digits; the English UI Western digits; inputs accept both and `٫`, normalized to Western before validation, search and saving. | D-025 |
| BR-019 | **Dates** are stored as timestamps and displayed, filtered and compared in **Asia/Riyadh** time, as Hijri (Umm al-Qura) and Gregorian together; English uses `en-GB`. Pickers and filters use Gregorian with the Hijri date next to the value. | D-026, D-032 (4) |
| BR-020 | **Registration date** = the date and time the record is created (manual or import), set by the server, not editable. | D-044 |
| BR-021 | **Coordinates:** decimal degrees (WGS84), latitude −90…90, longitude −180…180, stored with 6 decimals, rounded half away from zero on the decimal value (e.g. `26.4207005` → `26.420701`). | D-031, geo-postgis skill |
| BR-022 | **Text normalization** (search, category-name uniqueness, CSV duplicates): أ, إ, آ → ا; ة → ه; ى → ي; tashkeel removed; Arabic-Indic digits → Western; leading/trailing spaces trimmed and inner runs of spaces collapsed to one; Latin letters case-insensitive. Stored values are not changed. | D-031, bilingual-rtl skill |
| BR-023 | A category can be deleted only when no asset, including soft-deleted assets, uses it. | D-040 |
| BR-024 | **Field limits:** asset name required, 1–150 characters after trimming; notes optional, ≤ 1,000 characters; category names 1–60 characters each. | D-045 |
| BR-025 | **Accounts:** username 3–30 characters (a–z, 0–9, `.`, `_`), unique case-insensitively; password ≥ 8 characters with a letter and a digit; lock 15 minutes after 5 failed logins; session 8 hours; an admin reset ends the user's sessions; accounts are deactivated, never deleted; the last active System Administrator can't be demoted or deactivated. Changing one's own password is Future. | D-042, D-047 |
| BR-026 | **Order of checks on save** (form, API, CSV row): field validation → inside the Eastern Province → geofence → photos → nearby warning. The first failing check decides the message. `Save anyway` only skips the nearby warning; it never bypasses another check. | D-032 (2) |
| BR-027 | **Created by / Last edited by / Last edited on:** set by the server. Created by = the user who created the asset (manual or import). Last edited by/on = the user and time of the latest successful edit save; empty until the first edit. Delete and restore don't change them. Read-only, shown on the details. | D-044 |
| BR-028 | **Concurrent edits:** an edit based on an outdated version of the asset (someone saved it after the user opened it) is refused with `msg.edit_conflict`; the user reloads and edits again. | D-032 (7) |
| BR-029 | **Import photos:** each file named in `photo_1`…`photo_3` must be in the upload, JPG/PNG and ≤ 10 MB; otherwise the row is rejected. Total upload ≤ 500 MB per import. | D-055 |
| BR-030 | **Boundary names:** districts, municipalities, sub-municipalities and provinces are named from the map service's Arabic and English names. When the English name is missing, the English UI shows the Arabic name; missing names are fixed in the map service, not in the app. | D-064 |

---

## 7. Out of scope (Won't in v1) and Future

| Item | Decision | Reason / source |
|---|---|---|
| Self-registration, SSO / Active Directory, email or SMS, "forgot password" by email | Won't (v1) | Not in brief; admin creates accounts and resets passwords (D-003, D-047) |
| Users changing their own password | Future | D-047 |
| Bilingual asset names | Won't | D-015 |
| Extra asset fields beyond the brief and D-044 (e.g. installation date, cost, barcode/QR) | Future | Brief, Lead scope guidance |
| Reading coordinates automatically from photo GPS (EXIF) during import | Future | D-055 |
| Export of assets to CSV/Excel, printable reports | Future | Not in brief |
| Dashboard for Data Entry users or Viewers; charts with drill-down | Won't (v1) | Brief, D-014 |
| Hard (permanent) delete of assets or users | Won't | D-005, D-042 |
| Drawing custom geofence polygons; editing boundaries in the app | Won't | D-012, D-020, D-061 |
| Locations outside the Eastern Province | Won't (v1) | D-062 |
| History of category and user changes | Future | D-006 covers assets only |
| Offline use in the field; native mobile apps | Won't (v1) | Brief: web application in the browser |
| Separate testing of phone landscape (it must not break) | Won't (v1) | D-058 |
| Maintenance work orders, notifications | Won't | Not in brief |
| Production hosting, high availability, off-site backups | Future | D-017, D-054 (local folder only) |

---

## 8. Assumptions still open

Answered questions (Q-024…Q-051) are normal requirements citing their decisions (D-033…D-065). Only these remain; the BO approved Phase 01 with them in place:

| # | Assumption used in this spec | Affects | Source |
|---|---|---|---|
| A-01 | An import report is visible to the user who ran the import and to all admins; other Data Entry users and Viewers can't see it (`403`). | Section 3, FR-041, FR-042, US-050, US-036 | Lead default, D-032 (8) |
| A-02 | An admin opening a soft-deleted asset's URL sees its details marked Deleted, with Restore and without Edit. | FR-019, US-023 | Lead default, D-032 (8) |
| A-03 | Restoring an asset doesn't run the nearby check; it comes back exactly as it was. | FR-051, US-045 | Lead default, D-032 (8) |
| A-04 | The system is designed for up to 20 users working at the same time. | NFR-005, section 1 | Lead default, D-032 (8) |
| A-06 | The CSV details D-057 doesn't cover: blank lines are skipped; values are trimmed; one photo file may be named by several rows (each asset gets its own copy); uploaded photos that no row names are ignored and counted in the report. | FR-037, FR-055, US-034, US-049 | Q-047 remainder, Lead to confirm |

Q-046 (session) and Q-048 (phone width) are answered by D-056 and D-058, so A-05 and A-07 are withdrawn. Q-047 is mostly answered by D-057; only the part of A-06 that D-057 doesn't cover remains.
