# Feature-level solution design, version 2.0.0

**Revision 3 · 2026-12-16 · BO approved revision 2 (D-107); his four points applied; corrections 1–8 applied.** Written before any code change. Changes against the as-built design in `feature-design.md` (branch `implementation`). Where a feature is not listed, it keeps its current design. Review: AI review by the Lead; human engineering review pending.

## F1 Authentication and users (R-01, R-02)
- **Roles:** `admin`, `viewer`. The `requireRole` guards drop `data_entry`; user create and update validate the role against the two values (422 otherwise).
- **Unchanged:** argon2id, sessions in PostgreSQL, lockout, last-administrator rule, deactivation ends sessions.
- **Added:** the recovery command with hidden password input, session revocation, must-change-password and a security log line (project specification, section 7), and the security log events.
- **API:** `POST/PUT /api/users` without `geofence_on` or `districts`; `GET /api/auth/me` without `districts`.
- **Exceptions:** unknown role 422; last administrator 422; locked account 429.
- **Pages:** Users and User form show two roles and no geofence controls.

## F2 Asset registration and editing (R-03…R-07, R-11)
- **Check order:** fields → inside the Kingdom → photo → nearby → save, in one transaction.
- **Rules:** name 1–100 characters; notes ≤1,000; status three values; location required, six decimals.
- **Photo:** zero or one; JPG or PNG; ≤5 MB; checked by content (magic bytes), not by name; re-encoded to JPEG, longest side 1600 px; file name is a random id.
- **Photo consistency (correction 3, refined by the BO's point 1):** every photo gets a **new unique file name** (random id), so a new file never overwrites an old one. Order: *process the image → write it as `data/photos/<id>.jpg` (written under a temporary name and renamed inside the same folder, so a half-written file is never in use) → database transaction (asset row, photo row pointing at that name) → commit → best-effort delete of the old file*.
  - Failure before commit: the transaction rolls back and the new file is deleted (or swept); the old photo is untouched.
  - The application stops or crashes between the file write and the commit: the database still points at the old photo, which is intact; the new file is unused and the sweep removes it.
  - Failure after commit: nothing needs moving (the file is already in its final place). If deleting the old file fails, it is logged and swept later; the asset is correct either way.
  - **Recovery sweep** (at start-up and nightly): deletes files in `data/photos/` that no photo row references and that are older than one hour (so an upload in progress is protected), deletes leftover temporary names, and **reports** (never deletes) photo rows whose file is missing. Soft-deleted assets keep their photo.
- **No duplicates on retry (correction 4):** create requests carry `request_id` (project specification, section 7); a repeated request returns the same asset. The nearby-confirmation request re-runs session, role, validation, photo and the nearby check, so a changed situation (permission removed, a new asset created next to it) is handled correctly: a new nearby result asks for confirmation again.
- **Nearby:** active assets of the same category within 10 m (inclusive), excluding the edited asset; evaluated on create and, on edit, only when the location or category changes; the first request returns 409 with up to 5 assets and a second request with `confirm_nearby=true` saves.
- **Concurrency:** `version` required on edit; mismatch 409. A repeated edit with the same data and an old `version` returns 409 with the current record, never a second change.
- **Generated:** `GA-` + 6 digits from a sequence; registration date set by the server; neither can be sent by the client.
- **Pages:** form with one photo slot, GPS button, map picker (centre pin), nearby dialog, conflict dialog.

## F3 List, search, filters, details (R-09)
- **List:** 25 per page (GiST, trigram and sort indexes per the growth rules), newest first; search over asset number and normalized name (Arabic letter variants, digits); filters category, status, registration date (inclusive, Riyadh day, either bound alone, `from` after `to` is 422).
- **Details:** number, name, category, status, location, one photo, notes, registration date. Edit and Delete for administrator.
- **Removed:** district and municipality filters, Created by and Last edited by display, history link.

## F4 Interactive map (R-10)
- **Data:** `GET /api/assets/map` in compact form for all matching assets (unchanged); one bounding-box-ready query, ordered, with a defined maximum, so a viewport version can replace it later (project specification, section 10).
- **View:** Esri Hybrid base map, one marker per asset by status (colour and shape), clustering only below 1:50,000, popup with View details and Zoom to asset, Edit for administrator, filter panel sharing the list filters.
- **Removed:** the four boundary layers, their switches, the retry loader for them, district and municipality lines in the popup. The base-map retry stays.
- **Failure behaviour:** base map unreachable → notice, map and markers still usable.

## F5 Categories (R-12)
- **Fields:** Arabic name, English name (each required, ≤60).
- **Uniqueness:** Arabic: trimmed name as typed; English: trimmed, case-insensitive; enforced by unique indexes and reported as `msg.category_exists`.
- **Delete:** refused (409, count) if any asset, deleted ones included, uses the category.
- **Removed:** nearby distance field, column and API property.

## F6 Dashboard (R-13)
- **Contents:** total, count and share per status, count per category, for non-deleted assets.
- **Access:** administrator and viewer.
- **Query:** one aggregate query per figure, no cache; target ≤3 s page load.
- **Removed:** municipality selector, top municipalities, monthly chart, recent assets, map panel, 30-day figure.

## F7 Language, digits and dates (R-14, R-15)
- Arabic default, English switch, saved per user and device; RTL and LTR layouts; Arabic-Indic digits in the Arabic interface with Western digits accepted on input and in search; dates DD/MM/YYYY (Gregorian) in Riyadh time; light, dark and system themes (optional).
- **Removed:** Hijri display.

## F8 Operations (decision 18)
- Docker Compose, HTTPS, nightly backup and the native Windows path stay as documented recommendations; release notes state they are not requirements. No change to code.

## Removed features (not designed)
Data Entry role, geofencing, CSV and Excel import, change history, deleted-assets view and restore, district and municipality boundaries, per-category distance, Hijri dates, extra dashboard figures. They remain in `future-proposals.md` and on branch `implementation`.
