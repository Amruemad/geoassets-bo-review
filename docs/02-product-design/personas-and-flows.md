# GeoAssets — Personas and key user flows

> **Status: DRAFT.** Stays DRAFT until TASK-001 (requirements spec) is approved. Owner: Product Designer. Ref: TASK-002.
> Inputs: `docs/00-inputs/business-requirements.md`, decision log D-001…D-031 (overrides the brief), skills `role-permissions`, `bilingual-rtl`, `apple-design-interaction`, `geo-postgis`.
> `user-stories.md` did not exist yet when this was written, so flows are tagged with the **epic names the Lead proposed in TASK-001** and will be re-tagged with EP/US IDs once they exist.
> Open points are marked **[DQ-NN]** and listed in `docs/handoffs/HO-002-design-to-lead.md`. Nothing marked DQ has been decided here. Where a flow needs an answer to keep going, it follows the *suggested default*, and that step is labelled.

---

## 1. Personas

The names and personal details below are only there to make the personas easier to remember. The brief says nothing about the organisation's staff. Anything not taken from the brief or a decision is labelled **(assumption)**.

### 1.1 System Administrator (مدير النظام) — "Noura"

| | |
|---|---|
| **Role key** | `admin`. Full control (D-004). |
| **Who** | Runs the asset inventory for the public body and is responsible for the data being correct and complete. Sets up the people who use the system. (Role from the brief; job description is an assumption.) |
| **Goals** | See the overall picture: how many assets, by category and by status (brief: dashboard). Keep the data clean: no duplicates, nothing lost. Give each person the right access and, for field staff, the right districts (D-003, D-010, D-019). Fix mistakes: restore a deleted asset, see who changed what (D-028, D-029). Load existing records in bulk (D-008). |
| **Context** | Mainly an office desktop with a large screen and a stable network. Sometimes a phone, to check an asset or a status. (assumption) |
| **Frequency** | Daily during the initial survey and data load, then a few times a week. (assumption) |
| **Top frustrations** | Duplicate records of the same pole or tree. Not knowing who changed a status, or when. Setting up users one field at a time. Imports that fail without saying which row is wrong. |
| **Must never be able to** | Permanently erase an asset (deletion is always soft, D-005). Type or edit an asset number (D-007). Save an asset outside Saudi Arabia (D-027). Edit or erase the change history (assumption: the history is append-only; see DQ-24). Be geofenced (D-030); admins are never limited by district. |

### 1.2 Data Entry user (مستخدم إدخال البيانات) — "Khalid"

| | |
|---|---|
| **Role key** | `data_entry` (D-004, D-014). |
| **Who** | A field worker who walks or drives the streets and registers assets where they stand, such as light poles, trees and road signs (examples from the brief). They also update an asset's status when they find it damaged or repaired. Some do bulk imports from office spreadsheets (D-014). |
| **Goals** | Register an asset in under a minute, one-handed, standing next to it. Don't create a duplicate of an asset someone already registered (brief + D-002). Change a status on the spot. Know straight away if a location is not allowed, and why. |
| **Context** | **Phone first**, outdoors in Saudi conditions: strong sunlight and glare, heat, one hand often busy. Mobile data that may be weak or drop out between streets. Browser only, no installed app (brief). GPS accuracy varies with buildings and trees. (Conditions are assumptions; "phone through the browser" is from the brief.) May be geofenced to one or more districts (D-010, D-019). |
| **Frequency** | Many registrations a day during a survey campaign; occasional status updates afterwards. (assumption) |
| **Top frustrations** | Losing typed details and photos when the signal drops or the session ends. A map pin that lands in the wrong spot because GPS is imprecise. Long forms with small targets. Being blocked with no explanation of where they *are* allowed to work. Not being sure whether the asset in front of them is already in the system. |
| **Must never be able to** | Delete an asset (D-004, D-005). See the dashboard (D-014). See an asset's change history (D-028). See or restore deleted assets (D-029). Manage users or roles (D-003). Change their own geofence or districts (D-010). Add, move or edit an asset outside their districts when geofencing is on (D-012, D-019). |

### 1.3 Viewer (مستخدم الاستعراض) — "Sami"

| | |
|---|---|
| **Role key** | `viewer`. Read only (brief, D-004). |
| **Who** | Staff who need to know what exists and in what condition, for example to plan maintenance or answer a question about a location. They do not keep the data. (Use cases are an assumption; the role is from the brief.) |
| **Goals** | Find an asset by number or name, or by browsing the map. Filter by category, status or area. Open an asset and see its photo, status and exact location. |
| **Context** | Desktop in the office, and sometimes a phone on site. (assumption) |
| **Frequency** | Occasional: a few times a week. (assumption) |
| **Top frustrations** | A cluttered screen full of buttons they can't use. Searches that miss because of Arabic spelling variants (أ/ا, ة/ه) or because they typed Arabic-Indic digits. Not being able to tell statuses apart on the map. |
| **Must never be able to** | Make any change: add, edit, change status, delete, restore, import, or manage categories or users (D-004). See history (D-028), deleted assets (D-029) or the dashboard (D-014). No write screen should be reachable by typing its URL (`role-permissions`). |

### 1.4 What each persona sees (summary)

The full screen × role table is in `sitemap.md`. In one line each:
- **Noura (admin):** Assets (map and list), Dashboard, Categories, Users, Import, Deleted assets; on an asset: Edit, Delete, History.
- **Khalid (data entry):** Assets (map and list), Categories, Import; on an asset: Edit, but only inside his districts when geofenced. No Delete, History, Dashboard or Users.
- **Sami (viewer):** Assets (map and list) and asset details. No action buttons at all.

---

## 2. Rules every flow follows

These rules come from the skills and decisions. They are repeated once here instead of in every flow.

1. **Arabic first.** The UI opens in Arabic, RTL, Arabic-Indic digits, and dates in Hijri and Gregorian (D-025, D-026). The English toggle is always visible, including on the login screen (Flow 9).
2. **Phone first for field work.** Primary actions sit in the bottom thumb zone, touch targets are at least 44 px, and no flow needs hover.
3. **Hide what the role can't do.** Actions a role can never use are not shown (`role-permissions` rule 3). When an action is unavailable *only for now* (for example, the third photo slot is filled), it is shown disabled with a visible reason.
4. **The server decides.** Every check the UI makes early (inside KSA, geofence, nearby) is made again on save. The UI check is only there to warn the user sooner.
5. **Never lose input.** A failed save, lost signal or language switch keeps every typed value and every selected photo. Leaving a form with unsaved changes asks "Discard changes?" first.
6. **Status is never shown by colour alone.** Each status always has its own icon **and** its label: بحالة جيدة / Good condition, يحتاج إلى صيانة / Needs maintenance, خارج الخدمة / Out of service.
7. **Every list and screen has four states:** loading (skeleton shaped like the content), empty (with a next step), error (says what happened and offers Retry), and success.
8. **Values that are always LTR are isolated.** Asset numbers (`GA-000123`), coordinates and usernames are always shown LTR, even inside Arabic text. Asset names and notes are shown exactly as entered, in a `dir="auto"` isolate.
9. **No access.** A role that opens a URL it may not use sees a "You don't have access to this page" screen with a link back to Assets. It never sees a blank page or a raw error (the server returns 403).

---

## 3. Key flows

Each flow lists the **role(s)** that perform it, the **epic** it belongs to (Lead's proposed epic names), the **main path** as numbered steps, and then **error and edge paths**, numbered to the step they branch from (for example, `3a` branches from step 3).

Proposed UI copy is given in Arabic and English where the exact wording matters for the flow. The BA owns the final wording in `glossary.md`.

---

### Flow 1 — Register an asset on a phone in the field

- **Roles:** System Administrator, Data Entry user (geofenced or not). Not Viewer.
- **Epics:** Asset registration & editing · Interactive map · Geofencing
- **Device:** designed for a phone (375 px) first; the desktop variant is at the end.
- **Decisions:** D-002, D-007, D-012, D-013, D-019, D-027, D-030.

**Structure.** Two steps, so that dragging the map never fights with scrolling the form:
**Step 1, Location** (a full-screen map) → **Step 2, Details** (a scrolling form) → **Save**. Both steps form one task, so they are shown as a full-screen view with an explicit **Cancel** (إلغاء) at the top and no swipe-to-dismiss.

**Main path**

1. On **Assets**, the user taps **Add asset** (إضافة أصل). This button sits in the bottom thumb zone and is shown only to admin and Data Entry users.
2. **Step 1, Location.** A full-screen map opens with a fixed pin in the centre. The browser asks for location permission the first time.
   - The map centres on the device's GPS position and shows an accuracy circle and the text "Accuracy about ١٢ m" (الدقة نحو ١٢ م).
   - The user moves the map under the pin to place it exactly. **Use my location** (موقعي الحالي) re-centres on the GPS position.
   - The coordinates update live below the map, LTR-isolated, in Arabic-Indic digits in Arabic.
   - **Geofenced Data Entry user:** their districts are outlined on the map, and a short banner names them: "You can add assets in: Al Olaya, Al Malaz" (يمكنك إضافة أصول في: حي العليا، حي الملز).
3. The user taps **Confirm location** (تأكيد الموقع). The app checks the point on the server: inside KSA (D-027) and, for a geofenced user, inside one of their districts (D-012, D-019). The check passes and Step 2 opens.
4. **Step 2, Details.** From top to bottom:
   - Location preview: a small static map, the coordinates, and **Change location** (back to Step 1, keeping the pin).
   - **Photos** (required, 1 to 3, D-013): **Add photo** opens the phone's chooser, which offers the camera or the gallery. Each photo starts uploading as soon as it is picked, with its own progress indicator. Each thumbnail has **Remove**. The counter reads "١ of ٣ photos".
   - **Asset name** (اسم الأصل): free text, stored exactly as entered (D-015).
   - **Category** (التصنيف): a picker showing the category names in the current UI language.
   - **Status** (الحالة): three large options, each with an icon and a label. *(Whether one is pre-selected: DQ-09.)*
   - **Notes** (الملاحظات): optional, multi-line.
   - The asset number and registration date are **not** in the form. The system sets both on save (D-007; registration date from the brief).
5. The user taps **Save asset** (حفظ الأصل). This button is pinned to the bottom of the screen.
6. The server re-checks KSA and geofence, then runs the **nearby check**: assets of the *same category*, not deleted, within the category's distance (default 10 m, inclusive, D-002). None is found.
7. **Saved.** A confirmation shows the new number: "Asset saved: GA-000123" (تم حفظ الأصل: GA-000123), with two actions:
   - **View asset**
   - **Add another asset**, which re-opens Step 1 centred where the user is, because field staff usually register several assets on the same street.

**Error and edge paths**

- **1a. Viewer, or a typed URL** (`/assets/new`): the button is not shown. The URL opens the "You don't have access" screen (server returns 403).
- **1b. No categories exist yet:** Step 2's category picker shows "No categories yet. Add a category first." Both admin and Data Entry users can manage categories (D-014), so the message links to **Categories**.
- **2a. Location permission denied or GPS unavailable:** a calm banner says "Location is off. Move the map to place the pin, or turn on location for this site in your browser settings." The map opens on the area last viewed (for a geofenced user, their first district; otherwise all of KSA). The user can always place the pin by hand. GPS never blocks the flow. *Technical note:* browsers only allow GPS on HTTPS (or localhost), so phones reaching the v1 local install (D-017) over plain HTTP would always land here. **DQ-30.**
- **2b. GPS is slow (more than 3 s):** shows "Finding your location…" while the map stays usable. When a fix arrives, the map jumps to it only if the user hasn't moved the map yet.
- **2c. Poor GPS accuracy** (the circle is large compared with the 10 m nearby distance): the accuracy figure is shown, with the hint "Move the map to place the pin exactly." Whether a minimum accuracy is enforced: **DQ-06** (suggested default: no limit, just show the figure).
- **2d. Map tiles fail to load (weak signal):** shows "The map couldn't load. Check your connection and try again." with **Retry**. Confirming a location on a blank map is not allowed (**Confirm location** is disabled with this reason), because a pin on a blank map can't be checked by eye. The base map source itself is open: **DQ-01**.
- **3a. Outside Saudi Arabia → rejected** (D-027). An inline error under the map: "This location is outside Saudi Arabia. Choose a location inside the Kingdom." (الموقع خارج المملكة العربية السعودية. اختر موقعًا داخل المملكة.) The user stays on Step 1.
- **3b. Geofenced Data Entry user, outside all their districts → blocked** (D-012, D-019). An inline error that names the allowed districts: "You can't add an asset here. You can work in: Al Olaya, Al Malaz." (لا يمكنك إضافة أصل في هذا الموقع. يمكنك العمل في: حي العليا، حي الملز.) This is a block, not a warning: there is no "Save anyway". A point exactly on a district border counts as inside (`geo-postgis`, `ST_Covers`).
- **3c. District boundaries unavailable** (map server down or not yet connected, Q-016): for a geofenced user, the check can't run. The suggested default is to block with "District boundaries can't be checked right now. Try again later." because the rule must not be skipped silently. **DQ-03.**
- **4a. Photo too large or wrong type:** an inline error on that photo's slot gives the limits. The limits themselves (size and formats, including iPhone HEIC photos) are not decided: **DQ-05**.
- **4b. Photo upload fails:** that slot shows "Upload failed" with **Retry**. The other slots and all fields are kept.
- **4c. Three photos already added:** **Add photo** is replaced by the text "Maximum ٣ photos". Removing one brings the button back.
- **5a. Required field missing** (no photo, no name, no category, no status): inline messages under each field, and the screen scrolls to the first one. Examples: "Add at least one photo" (أضف صورة واحدة على الأقل), "Choose a category". *(Whether asset name is required, and its maximum length: DQ-10.)*
- **5b. Photos still uploading:** **Save asset** waits and shows "Uploading photos…"; it does not fail.
- **6a. Nearby assets found → warning, never a block** (D-002). A dialog titled "A similar asset is nearby" (يوجد أصل مشابه قريب) lists up to 5 assets of the same category, nearest first. Each row shows a photo thumbnail, name, number, status (icon and label) and distance ("٤ m away"). The text says: "Check that the asset in front of you isn't one of these." There are two equal-weight buttons, and keyboard focus starts on Cancel:
  - **Save anyway** (حفظ على أي حال) → saved. The server records in the history that the user confirmed (`confirm_nearby`). Continue at step 7.
  - **Cancel** (إلغاء) → nothing is saved. The user returns to Step 2 with every field and photo kept, so they can move the pin or give up. *(Meaning of Cancel: DQ-08.)*
- **6b. The server rejects at save time** what passed at step 3 (for example, the admin changed the user's districts in between): the same messages as 3a/3b, then back to Step 1 with the pin kept.
- **7a. Network lost while saving:** "Couldn't save. Your details and photos are kept. Check your connection and try again." with **Retry**. Saving twice must not create two assets; the Lead should cover this in the Phase 03 API design. **DQ-14.**
- **7b. Session expired while filling the form:** the user is asked to log in again, and the form must still be there afterwards. **DQ-15** (technical, for the Lead).
- **Any step: Cancel or the browser's back button with unsaved input:** "Discard this asset? Your details and photos will be lost." with **Discard** (destructive) and **Keep editing** (the prominent, safe option).
- **Any step: switch language:** everything entered is kept (Flow 9).

**Desktop variant.** A single screen: the form takes the start side (right in Arabic) and the map the end side. The user clicks the map to place the pin and can drag it. The checks, messages and nearby dialog are the same as on the phone. There are no separate steps, because there is no scroll conflict on a large screen.

---

### Flow 2 — Find an asset: search and filter, then the map, then the details

- **Roles:** all three. Geofencing never limits viewing (`role-permissions`).
- **Epics:** Asset list, search & filter · Interactive map
- **Decisions:** brief (map, distinguish by status, search and filter, show data on selection), D-016/D-020 (district and municipality layers), D-025, D-026.

**Main path**

1. After login, every role lands on **Assets**, which shows the **Map** view by default. All non-deleted assets are shown, clustered when zoomed out (10,000 assets, `geo-postgis`). Each marker has its status colour **and** a status icon shape. A legend lists the three statuses (collapsible on a phone).
2. The user types in **Search** (بحث): an asset number or a name. The search ignores Arabic spelling variants and tashkeel, and accepts Arabic-Indic digits, so `GA-٠٠٠١٢٣` finds `GA-000123` (`bilingual-rtl`). The result count appears, for example "١٢ assets" (١٢ أصلًا), and the map shows only the matches. *(Which fields search looks in, for example notes: DQ-11.)*
3. The user opens **Filters** (التصفية). On a phone this is a sheet from the bottom; on desktop it is a side panel. The filters are:
   - Category (several can be chosen)
   - Status (several can be chosen; each shown with icon and label)
   - District
   - Municipality
   - Registration date from/to. The picker uses the Gregorian calendar and shows the Hijri date next to the chosen value (D-026).

   The user taps **Show results** (عرض النتائج), which shows the count, for example "Show ٤٥ results". Active filters appear as removable chips above the map, with **Clear all**. *(Final filter list: DQ-11.)*
4. The user switches between **Map** and **List** (on a phone, a two-option switch at the top; on desktop, the list and map are shown side by side). Search and filters apply to both views. Each list row shows:
   - a photo thumbnail
   - the name
   - the number (LTR)
   - the category
   - the status (icon and label)
   - the registration date (Gregorian, with Hijri underneath on a phone and in a tooltip on desktop)

   The list is sorted newest first. More results load with a **Load more** button.
5. The user taps a marker. A **preview card** opens: a bottom sheet on a phone, a popover anchored to the marker on desktop. It shows the photo, name, number, category, status and **View details**.
6. **Asset details** (a new page with its own URL, so back works) shows:
   - the photos (1–3, tap to enlarge)
   - the number and name
   - the category and status
   - the location: a small map, the coordinates and **Show on map**
   - the notes
   - the registration date in Hijri and Gregorian

   Actions depend on role:
   - Admin: **Edit**, **Delete**, **History**.
   - Data Entry: **Edit** only (and see 6a).
   - Viewer: no actions.
7. **Back** returns to Assets exactly as the user left it: the same view, search, filters, map position and list scroll.

**Error and edge paths**

- **1a. Loading:** the map frame appears straight away and markers fill in as they load. The list shows skeleton rows. There is no full-page spinner.
- **1b. No assets at all** (new system): for admin and Data Entry, "No assets yet. Add the first asset or import a CSV file." with both actions. For a Viewer, "No assets have been registered yet." with no action, because a Viewer has nothing to do here.
- **1c. Assets fail to load:** "Assets couldn't load. Check your connection and try again." with **Retry**. Any search and filters the user already set are kept.
- **2a / 3a. No results:** "No assets match your search." with **Clear search** and/or **Clear filters**.
- **3b. Boundary layers unavailable** (Q-016 still open, or the server is down): assets still show. The District and Municipality filters are shown disabled with the reason "District boundaries are unavailable right now." **DQ-03.**
- **3c. District and municipality names may exist only in Arabic** on the map server: **DQ-21.**
- **5a. Many assets at one point** (for example, several assets on one pole): the cluster opens into a short list instead of stacked markers.
- **6a. Geofenced Data Entry user, asset outside their districts:** **Edit** is not shown. A note says "This asset is outside your districts (Al Olaya, Al Malaz). You can view it but not change it." **DQ-04**: may a geofenced user edit an asset outside their districts if they don't move it? `role-permissions` says no; `geo-postgis` checks only edits that move the asset.
- **6b. Asset deleted meanwhile, or a wrong link:** "This asset doesn't exist or was deleted." with a link back to Assets. For an admin it also offers **Open deleted assets**.
- **6c. Photo fails to load:** a placeholder with a "photo unavailable" icon; the rest of the page works.
- **Who registered or last changed the asset** is not shown on details to non-admins, because history is admin only (D-028). Whether even "registered by" is hidden from them: **DQ-12.**

---

### Flow 3 — Edit an asset and change its status

- **Roles:** System Administrator; Data Entry user (subject to geofencing). Not Viewer.
- **Epics:** Asset registration & editing · Geofencing · Asset history & deleted assets (an edit writes history)
- **Decisions:** D-004, D-006, D-012, D-013, D-019, D-027.

**Main path**

1. From **Asset details**, the user taps **Edit** (تعديل).
2. The **Edit asset** form opens with the same layout as Flow 1 Step 2, prefilled. The asset number and registration date are shown read-only.
3. To change the **status**, the user taps one of the three status options (icon and label). The current status is marked "current".
4. Optionally, the user changes other fields: name, category, notes, photos, or **Change location** (opens the Flow 1 Step 1 map at the asset's position).
5. The user taps **Save changes** (حفظ التغييرات). The server checks:
   - inside KSA, if the location changed
   - the geofence, for a geofenced Data Entry user (see 5b)
   - the nearby check, excluding the asset itself, if the location or category changed (see 5c)
6. A toast says "Changes saved" (تم حفظ التغييرات), and the details page shows the new values. The history records each changed field as old → new (D-006).

**Error and edge paths**

- **1a. Viewer:** no Edit button; the URL `/assets/:id/edit` gives the no-access screen.
- **1b. Geofenced Data Entry user, asset outside their districts:** Edit is not shown (see Flow 2, 6a, and **DQ-04**).
- **2a. The asset has no photo** (for example, it came from a CSV import, see Flow 4 and **DQ-02**): the form asks for at least one photo before saving. *(This follows the suggested default in DQ-02.)*
- **3a. Quick status change:** in the field, status is the most common edit. A one-tap status control on the details page would save time, but it is an extra UI path. It is not designed in until the BA/Lead confirm it: **DQ-13.**
- **4a. Removing photos:** with one photo left, its **Remove** is disabled with the reason "An asset needs at least one photo. Add another photo first." (D-013).
- **4b. New location outside KSA:** rejected, with the same message as Flow 1, 3a.
- **5a. Nothing changed:** **Save changes** stays disabled with the helper text "No changes yet."
- **5b. Geofenced Data Entry user moves the asset outside their districts:** blocked, with the same message as Flow 1, 3b, naming the allowed districts.
- **5c. Nearby check on edit:** if the location or category changed and same-category assets lie within the distance, the user gets the same warning dialog as Flow 1, 6a, with Save anyway / Cancel. Whether the warning applies to edits at all is not stated in D-002 (which speaks about registering): **DQ-07** (suggested default: yes, only when location or category changes).
- **5d. Someone else changed or deleted the asset while this user was editing:** suggested default: the save is refused with "This asset was changed by someone else. Reload to see the latest version. Your changes will be lost." or "This asset was deleted." **DQ-16** (technical, for the Lead).
- **5e. Network error:** the same as Flow 1, 7a; input is kept.
- **Leaving with unsaved changes:** "Discard changes?" confirmation.

---

### Flow 4 — CSV import with the Excel template, and the import report

- **Roles:** System Administrator; Data Entry user (subject to geofencing per row). Not Viewer.
- **Epics:** CSV import & Excel template · Geofencing
- **Decisions:** D-008, D-013, D-018, D-019, D-025, D-027, D-031; `bilingual-rtl` (UTF-8 with BOM).

**Main path**

1. From **Assets**, the user opens **Import from CSV** (استيراد من ملف CSV). This is a button on desktop and an item in the screen's "More" menu on a phone. The screen shows three short, real steps:
   1. Download the template.
   2. Fill it in Excel.
   3. Save it as CSV UTF-8 and upload it.
2. The user taps **Download Excel template** (تنزيل قالب Excel). They get a plain `.xlsx` (D-018) with the required columns, drop-down lists for category and status, sample rows, and a short instruction sheet in Arabic and English.
3. The user fills the file in Excel 2016 and saves it as CSV.
4. The user taps **Choose CSV file** and picks the file. The screen shows the file name, its size and the row count found.
5. The user taps **Import** (استيراد). A determinate progress bar shows "Checking and saving rows: ١٢٠ of ٥٠٠".
6. Each row is processed on its own, with the same rules as manual entry:
   - required fields present
   - coordinates parsed, with Arabic-Indic digits accepted
   - inside KSA
   - geofence for a geofenced Data Entry user
   - category exists
   - exact-duplicate check
   - nearby check
7. The **Import report** opens. It starts with a summary:
   - **Saved:** ٤٥٠ (of which **٢٠ flagged "nearby"**)
   - **Not saved, duplicates:** ١٥
   - **Not saved, errors:** ٣٥

   Below the summary is one section per group. Each row in a section shows the row number in the file, the asset name, and the reason or the matching asset numbers. Examples:
   - "Duplicate of GA-000045"
   - "Nearby: GA-000101 (٣ m)"
   - "Outside Saudi Arabia: check that latitude and longitude aren't swapped"
   - "Outside your districts: Al Olaya, Al Malaz"
   - "Category not found: 'Light pole'"
8. The user taps **Go to assets** to see the new assets on the map.

**Error and edge paths**

- **4a. Not a .csv file, or an empty file:** "Choose a CSV file saved from the template." **Import** stays disabled.
- **4b. Missing or renamed columns:** the whole file is refused before anything is saved, with a message naming the column: "The column 'category' is missing. Use the template." *(Whether column headers are Arabic, English or both: DQ-18.)*
- **4c. File too large or too many rows:** a clear limit message. The limits are not decided: **DQ-19.**
- **4d. File saved without a BOM, or with one:** both are accepted (`bilingual-rtl`). If Arabic text arrives garbled (the file was not UTF-8), the report says "Arabic text couldn't be read. Save the file as 'CSV UTF-8' and try again." Whether every Excel 2016 build offers "CSV UTF-8" needs a Developer spike: **DQ-20.**
- **6a. Exact duplicate** (same category, location to 6 decimals and normalized name as an existing, non-deleted asset): **not saved**, listed as a duplicate (D-031).
- **6b. Two identical rows inside the same file:** the second one is reported as a duplicate. **DQ-17** (suggested default: yes).
- **6c. Within the nearby distance but not an exact duplicate:** **saved** and flagged "nearby" with the matching asset numbers (D-031). There is no Save anyway / Cancel step during import.
- **6d. Geofenced Data Entry user, row outside their districts:** rejected and listed with the allowed districts (`role-permissions`).
- **6e. Category or status values:** the template's drop-downs list the category names and the three statuses. Whether the import accepts the Arabic name, the English name or both: **DQ-18** (suggested default: both).
- **6f. Photos:** a CSV row has no photos, but D-013 requires at least one photo per asset. **DQ-02 (blocking)**: are imported assets saved without photos? The suggested default is yes: they are saved, shown with a "No photo" marker in details and list, and the first edit asks for a photo. The BO must confirm this.
- **6g. Registration date and asset number in the file:** the asset number is always generated (D-007). Whether an old registration date or an existing legacy number can be imported: **DQ-18**.
- **6h. All rows fail:** the report shows "No assets were imported", with the error list. No assets are created.
- **5a. Connection lost during the import:** "The import was interrupted. Rows already saved stay saved. Upload the same file again: rows already imported will be skipped as duplicates." D-031 makes a re-upload safe. **DQ-19** also asks whether the import runs on the server after the user leaves the page.
- **7a. Keeping the report:** whether the user can download the report as a CSV file (useful for fixing the failed rows): **DQ-19** (suggested default: yes, UTF-8 with BOM).

---

### Flow 5 — Admin: create a user, assign a role, turn geofencing on and assign districts

- **Role:** System Administrator only.
- **Epics:** Authentication & users · Geofencing
- **Decisions:** D-003, D-004, D-010, D-012, D-019, D-030.

**Main path**

1. The admin opens **Users** (المستخدمون). The list shows, for each user:
   - full name
   - username (LTR)
   - role label
   - for Data Entry users only, a geofencing summary: "On: ٢ districts" or "Off"

   A search box filters by name or username.
2. The admin taps **Add user** (إضافة مستخدم).
3. The admin fills in full name and username, and sets the password. *(How passwords are set and reset is the BA's authentication scope in TASK-001.)*
4. The admin picks the **Role**: three radio options, each with a one-line description:
   - System Administrator: full control.
   - Data Entry user: add and edit assets, import, manage categories.
   - Viewer: view, search and map only.
5. **Only when the role is Data Entry user** (D-030), a **Geofencing** (التقييد الجغرافي) section appears:
   - A toggle: "Limit this user to districts". *(Default off: DQ-22.)*
   - When the toggle is on, a **Districts** picker: a searchable list of district names, where several can be ticked (D-019), with a small map highlighting the chosen districts.
6. The admin taps **Save user** (حفظ المستخدم). A toast says "User created". The admin gives the user their username and password outside the system; there is no email flow (TASK-001 scope).

**Error and edge paths**

- **3a. Username already taken:** inline error "This username is already in use."
- **4a. Role is Admin or Viewer:** the Geofencing section is not shown at all (D-030).
- **4b. Changing an existing Data Entry user to another role:** the Geofencing section disappears. Whether the saved districts are cleared or kept (in case the user is switched back later): **DQ-22.**
- **5a. Geofencing on, no district chosen:** **Save user** is refused with "Choose at least one district, or turn geofencing off."
- **5b. District list can't load** (boundary layer unavailable, Q-016): the toggle is shown disabled with the reason "Districts are unavailable right now, so geofencing can't be turned on." Existing settings are kept. **DQ-03.**
- **6a. The admin removes their own admin role, or the last admin's role:** the suggested default is to block it ("At least one System Administrator is needed"). **DQ-23.**
- **6b. Deactivating or deleting a user:** not in any decision. **DQ-23.**
- **6c. A role or district change while that user is logged in:** the server applies it on the user's next action, because the server is the authority. Whether that user is warned is a technical question: **DQ-15.**
- **Phone:** the Users screen works on a phone, but it is designed desktop first, because user management is office work (assumption).

---

### Flow 6 — Admin: delete an asset, view deleted assets, restore one, view an asset's history

- **Role:** System Administrator only (D-005, D-028, D-029).
- **Epics:** Asset history & deleted assets · Asset registration & editing

**6A. Delete**

1. On **Asset details**, the admin taps **Delete asset** (حذف الأصل). This button sits apart from Edit and uses the destructive style with an icon.
2. A confirmation dialog: "Delete GA-000123 'North gate pole'? It will be hidden from the map, lists, search and the dashboard. You can restore it from Deleted assets." It has two buttons:
   - **Delete asset**: destructive.
   - **Cancel**: prominent and focused.
3. A toast says "Asset deleted", with a link **Deleted assets**. The admin returns to Assets, and the asset is gone from the map, the list, the dashboard counts and future nearby checks (`role-permissions` rule 4).
- *Edge:* asking for a reason for deletion is not in any decision; there is no reason field. **DQ-24.**

**6B. View deleted assets and restore one**

1. On **Assets**, the admin opens **Deleted assets** (الأصول المحذوفة). On a phone this is in the "More" menu; on desktop it is a link in the toolbar.
2. The list shows, for each deleted asset:
   - number
   - name
   - category
   - deleted on (Hijri and Gregorian)
   - deleted by

   Search works by number or name.
3. The admin taps a row to open a **read-only** details page with a "Deleted" label (icon and text) and the **Restore asset** (استعادة الأصل) and **History** actions.
4. The admin taps **Restore asset**. There is no confirmation, because restoring is safe and can be undone by deleting again. A toast says "Asset restored", with **View asset**. The restore is written to the history (D-029).

- *Empty:* "No deleted assets." There is no action, which is correct here.
- *Edge:* since the deletion, someone registered an asset at the same place in the same category. Should restoring run the nearby check? **DQ-25** (suggested default: restore without a check; the record is the original).
- *Edge:* the restored asset's category was deleted meanwhile; this depends on **DQ-26**.

**6C. View an asset's history**

1. On **Asset details** (active or deleted), the admin taps **History** (سجل التغييرات).
2. The history shows a timeline, newest first. Each entry shows:
   - date and time (Hijri and Gregorian)
   - the user's name
   - the action: Created, Edited, Status changed, Deleted, Restored, or Imported
   - the changed fields as old → new, for example "Status: Good condition → Needs maintenance", with icons and labels for both statuses

   Location changes show the old and new coordinates. Photo changes show "Photo added" or "Photo removed" with a thumbnail. A save made after a nearby warning shows "Saved despite a nearby asset: GA-000045".
3. Back returns to details.

- *Non-admin:* History is never shown, and the URL gives the no-access screen (D-028).
- *Loading / error:* skeleton entries; on error, Retry.

---

### Flow 7 — Manage categories (bilingual names, nearby distance)

- **Roles:** System Administrator, Data Entry user (D-014). Not Viewer.
- **Epics:** Categories
- **Decisions:** D-002 (distance per category, default 10 m), D-014, D-015.

**Main path**

1. The user opens **Categories** (التصنيفات). The list shows, for each category, the name in Arabic, the name in English and the nearby distance (for example "١٠ m").
2. The user taps **Add category** (إضافة تصنيف). The form opens as a sheet on a phone and a dialog on desktop, because it is a short, self-contained task. It has three fields:
   - **Name in Arabic** (required)
   - **Name in English** (required, D-015). Each field is set to its own direction, whatever the UI language.
   - **Nearby check distance (metres)**, prefilled with **10** (D-002). Helper text: "When someone registers an asset of this category this close to another one, they are warned."
3. The user taps **Save category**. A toast says "Category saved".
4. To edit, the user taps a row; the same form opens prefilled. Helper text under the distance: "Changes apply to new checks. Assets already saved are not re-checked."

**Error and edge paths**

- **2a. A name is missing:** inline "Enter the name in Arabic" / "Enter the name in English."
- **2b. A name is already used by another category:** suggested default: refused. **DQ-26.**
- **2c. Distance not a positive number:** inline error. Arabic-Indic digits are accepted (D-025). The allowed range (minimum and maximum, and whether 0 means "no check") is not decided: **DQ-27.**
- **4a. Deleting or retiring a category,** especially one that assets use: not in any decision. No delete action is designed until it is answered. **DQ-26.**
- **Empty:** "No categories yet. Add the first category; it's needed before registering assets." with **Add category**.
- **Note for the Lead:** Data Entry users can change the nearby distance, which controls the duplicate warning for everyone. This follows D-014 and the permission matrix, so it is not a question, but the BO may want to know it.

---

### Flow 8 — View the dashboard

- **Role:** System Administrator only (brief; D-014 excludes Data Entry; Viewer per D-004 and the permission matrix).
- **Epics:** Dashboard
- **Decisions:** brief (total, by category, by status), D-005 (deleted assets are not counted).

**Main path**

1. The admin opens **Dashboard** (لوحة المؤشرات). It shows three blocks:
   - **Total assets:** one large number, for example "١٠٬٢٤٥".
   - **By status:** three rows, each with the status icon, label, count and share, for example "يحتاج إلى صيانة ١٬٢٠٣ (١٢٪)". There is a bar for each, but the numbers are always printed, so colour is never the only carrier.
   - **By category:** one row per category, sorted by count from high to low, with a bar and a number. Names are in the current UI language.
2. A line under the title reads "Updated ١٠ Dec ٢٠٢٦, ٤:٣٠ pm", in Hijri and Gregorian, with a **Refresh** button.

**Error and edge paths**

- **1a. Loading:** skeleton blocks in the same shape.
- **1b. No assets:** the total shows "٠" with "No assets yet" and links to **Add asset** and **Import from CSV**.
- **1c. A category with no assets:** shown with ٠, so that the list matches the categories screen.
- **1d. Error:** "The dashboard couldn't load." with **Retry**.
- **1e. Data Entry or Viewer:** Dashboard is not in their navigation; the URL gives the no-access screen.
- **Not designed in, because it is not in the brief:** filtering the dashboard by district or date, and tapping a count to open the matching asset list. **DQ-28** asks whether the second is wanted (it is cheap: a link to Assets with the filter set).
- **Phone:** the blocks stack in one column. **Desktop:** total and by-status sit side by side, with by-category below.

---

### Flow 9 — Switch language (Arabic ⇄ English)

- **Roles:** all, including users who are not logged in (login screen).
- **Epics:** Language & layout (AR/EN)
- **Decisions:** brief (Arabic and English), D-015, D-025, D-026; `bilingual-rtl`.

**Main path**

1. The language switch is always visible in the header of every screen, including Login. It shows the **other** language in its own script: "English" on Arabic screens, "العربية" on English screens. It is a text button (at least 44 px), not a flag.
2. The user taps it. The whole interface changes at once, without a page reload:
   - Direction becomes RTL or LTR; navigation, form labels and table columns mirror; back/next arrows flip.
   - Digits switch between Arabic-Indic and Western (D-025); dates re-format in the new language and still show Hijri and Gregorian (D-026).
   - Category names switch to their other-language name (D-015). **Asset names and notes stay exactly as entered.**
   - The map does **not** mirror. Its controls (zoom, locate, layers) move to the start side.
3. The choice is saved to the user's profile, so the next login opens in that language on any device. Before login, it is remembered in the browser.

**Error and edge paths**

- **2a. Switching in the middle of a form** (Flow 1, 3, 5, 7): all input, picked photos and the map pin are kept. Any validation messages already on screen re-appear in the new language.
- **2b. Switching while a dialog is open** (nearby warning, delete confirmation): the dialog stays open and is re-rendered in the new language.
- **2c. Text that exists in only one language** (for example, district names from the map server): shown as it is, isolated. **DQ-21.**
- **2d. Longer English text:** labels wrap and are never cut off. This is checked on every screen at 375 px (`bilingual-rtl` checklist).
- **First visit:** Arabic, whatever the browser language (`bilingual-rtl`: "Arabic is the default").

---

## 4. Flow × role summary

| Flow | Admin | Data Entry | Viewer |
|---|:-:|:-:|:-:|
| 1 Register asset (phone first) | ✅ | ✅ ¹ | — |
| 2 Find asset (search, filter, map, details) | ✅ | ✅ | ✅ |
| 3 Edit asset, change status | ✅ | ✅ ¹ | — |
| 4 CSV import with template | ✅ | ✅ ¹ | — |
| 5 Users, roles, geofencing | ✅ | — | — |
| 6 Delete, deleted assets, restore, history | ✅ | — | — |
| 7 Manage categories | ✅ | ✅ | — |
| 8 Dashboard | ✅ | — | — |
| 9 Switch language | ✅ | ✅ | ✅ |

¹ Subject to geofencing, when the admin has turned it on for that Data Entry user (D-010, D-012, D-019, D-030).
