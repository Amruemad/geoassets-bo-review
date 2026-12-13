# GeoAssets: Personas and key user flows

Status: SUBMITTED with TASK-004 (Phase 02), for Lead review. Owner: Product Designer.
Inputs: approved Phase 01 (`docs/01-business-analysis/user-stories.md`, requirements), decisions D-001 to D-080, the 13 wireframes in `screens/`. Where this file and a decision differ, the decision log wins.
Every flow below is tagged with its epic (EP) and stories (US). The screen files are named in each flow. The screen-by-screen story coverage is in `screens/README.md`.

---

## 1. Personas

The names are only there to make the personas easy to remember (they match the demo users in the wireframes). Anything not taken from the brief or a decision is marked (assumption).

### 1.1 System Administrator (مدير النظام): "Noura", `admin`
| | |
|---|---|
| **Who** | Runs the asset inventory for the public body and is responsible for correct, complete data. Sets up the people who use the system (D-004). |
| **Goals** | See the overall picture (dashboard, US-032). Keep the data clean. Give each person the right access and, for field staff, the right districts (US-004 to US-007, US-037). Fix mistakes: delete, restore, see who changed what (US-015, US-043 to US-045). Load existing records in bulk (US-034). |
| **Context** | Office desktop, stable network; sometimes a phone (assumption). |
| **Top frustrations** | Duplicate records. Not knowing who changed a status. Imports that fail without naming the row. |
| **Never able to** | Erase an asset for good (soft delete, D-005). Type an asset number (D-007). Save outside the Eastern Province (US-011, D-062). Edit the history. Be geofenced (D-030). Deactivate or demote the last active administrator (US-005, US-007). |

### 1.2 Data Entry user (مستخدم إدخال البيانات): "Khalid", `data_entry`
| | |
|---|---|
| **Who** | A field worker who registers assets where they stand (light poles, trees, signs) and updates their status; some do bulk imports (D-014). |
| **Goals** | Register an asset in under a minute, one-handed, next to it (US-017). Not create a duplicate (US-013). Change a status on the spot (US-014). Know at once why a location is not allowed (US-011, US-038). |
| **Context** | **Phone first**, outdoors: glare, heat, one hand busy, weak data (brief; conditions are an assumption). Browser only. May be geofenced to districts (D-010, D-019). |
| **Top frustrations** | Losing typed details when the signal drops. A pin in the wrong place because GPS is imprecise. Small targets. Being blocked without being told where work is allowed. |
| **Never able to** | Delete (D-004, D-005). See the dashboard, history, deleted assets or users (D-014, D-028, D-029). Change their own districts (D-010). Add or move an asset outside their districts when geofencing is on (US-038, US-039). |

### 1.3 Viewer (مستخدم الاستعراض): "Sami", `viewer`
| | |
|---|---|
| **Who** | Staff who need to know what exists and in what condition. Read only (D-004). |
| **Goals** | Find an asset by number or name or on the map; filter; open it and see photos, status and location (US-018 to US-026). |
| **Context** | Desktop in the office, sometimes a phone (assumption). |
| **Top frustrations** | A screen full of buttons they cannot use. Searches that miss because of Arabic spelling variants or Arabic-Indic digits. Statuses that look alike on the map. |
| **Never able to** | Change anything. Reach any write page by typing its URL (US-003; screen 13). |

### 1.4 What each persona sees
Full table in `sitemap.md`.
- **Noura (admin):** Map, Assets, Import, Categories, Dashboard, Users, Deleted assets; on an asset Edit, History, Delete.
- **Khalid (data entry):** Map, Assets, Import, Categories; on an asset Edit (only inside his districts when geofenced). Add asset.
- **Sami (viewer):** Map, Assets, asset details. No action buttons.

---

## 2. Rules every flow follows

1. **Arabic first**, RTL, Arabic-Indic digits, Hijri plus Gregorian dates; the English switch is always visible, also before login (US-046 to US-048, D-025, D-026).
2. **Phone first for field work.** Primary action on the start side and in the thumb zone, 44 px targets, no hover (D-076).
3. **Hide what the role can never do** (US-003); an action that is unavailable only for now is disabled with its reason printed.
4. **The server decides.** Early UI checks only warn sooner.
5. **Never lose input.** A failed save, lost signal or language switch keeps typed values and photos (US-017 AC3). Leaving a form with changes asks first.
6. **Status is never colour alone**: icon shape plus label for Good, Needs maintenance, Out of service (D-078).
7. **Every list and screen has loading, empty, error and success** states (design-system section 11.8).
8. **LTR values are isolated** (asset numbers, coordinates, usernames); asset names are shown as entered.
9. **No access** shows screen 13, never a blank page.
10. **Location picker (D-079), stated once for all flows.** Wherever a location is set (add, edit, move), the map has a **fixed centre pin**. The user pans the map under the pin. **Use my location** (crosshair) recentres on the GPS fix and shows the accuracy. Tapping the map recentres there. The coordinates (6 decimals) are shown under the map and can be typed. On a phone the picker is a full-screen step ("Use this location"); on desktop the live map sits beside the form.

---

## 3. Key flows

Each flow lists role, epic, stories, screens, the main path, and the edge paths.

### Flow 1: Register an asset on a phone in the field
- **Roles:** Admin, Data Entry (geofenced or not). **Epic:** EP-02, EP-08. **Stories:** US-009, US-010, US-011, US-012, US-013, US-016, US-017, US-038, US-041. **Screens:** 03, 05, 06.

**Main path**
1. On Assets or the Map, tap **Add asset** (Admin and Data Entry only).
2. The form (screen 05) shows name, category, status (three large options, none preselected, US-009 AC5), photos, location, notes.
3. **Location** (picker rule, section 2 item 10): open the picker, pan under the pin or tap **Use my location**, then **Use this location**. A geofenced user sees their districts outlined (US-041, Could).
4. **Photos:** 1 to 3; the camera or gallery opens on a phone; each has Remove; Add photo hides at three (US-012).
5. Tap **Save asset** (pinned at the bottom on a phone). The server checks, in this order (BR-026): required fields and photo, Eastern Province, geofence, then nearby.
6. Saved: the asset opens in its details with the new number `GA-` plus 6 digits and a toast.

**Edge paths**
- **GPS denied or timed out:** a calm message; the pin is placed by hand; the form stays usable (US-016 AC2, AC3).
- **Outside the Eastern Province:** error under the location, user stays on the form (US-011). **Geofenced and outside districts:** blocked, districts named, no "Save anyway" (US-038).
- **Nearby asset of the same category within the category distance:** dialog lists up to 5, nearest first, with **Save anyway** first and **Cancel** (focused). Cancel keeps every value and photo (US-013).
- **Photo too large or wrong type:** error on that photo only; others kept (US-012).
- **Save fails (network):** message, values and photos kept, Save works again; a double tap creates one asset (US-017 AC3, AC5).
- **No categories exist:** the form says so and Save is unavailable (US-009 AC9).
- **Leave with changes:** "Discard?" with Keep editing as the safe option.
- **Viewer or typed URL:** no button; the URL opens screen 13 (US-003).

### Flow 2: Handle a nearby-asset warning
- **Roles:** Admin, Data Entry. **Epic:** EP-02. **Stories:** US-013, US-014 AC4/AC5. **Screens:** 05 (state `nearby`).
1. After the other checks pass, the dialog "A similar asset is nearby" lists up to five assets of the same category (number, name, status with icon and label, distance in metres), nearest first.
2. The user compares with what is in front of them, then chooses **Save anyway** (saves; history records the confirmation) or **Cancel** (nothing saved, form untouched; the user may move the pin).
3. The same dialog appears on edit when the location or category changes, never for a status-only change.

### Flow 3: Find an asset: search, filter, map, details
- **Roles:** all. Geofencing never limits viewing. **Epics:** EP-03, EP-04. **Stories:** US-018 to US-027. **Screens:** 03, 04, 06.
1. After login every role lands on the **Map** (06); **Assets** (03) is the list. Markers carry status colour and shape (US-024); the legend lists the three statuses; clusters when zoomed out.
2. **Search** by number or name; Arabic spelling variants and Arabic-Indic digits are matched (US-019, US-026).
3. **Filters:** category, status (US-020), district and municipality (US-021), registration date (US-022; Hijri shown beside the Gregorian value). Active filters show as removable chips; a count shows on the apply button.
4. Tap a marker (US-025) or a list row to open the preview or details (screen 04, US-023): photos, number, category, status, location, notes, dates; actions per role.
5. Back returns to the list exactly as left.
- **Edge:** no results (Clear filters), loading skeletons, load error with Try again, boundary layers unavailable (district filters disabled with the reason), asset deleted or missing (not-found state on 04), asset outside a geofenced user's districts (Edit hidden with a note, US-039 AC4).

### Flow 4: Edit an asset and change its status
- **Roles:** Admin, Data Entry (geofenced). **Epic:** EP-02. **Stories:** US-014, US-039. **Screens:** 04, 05 (edit).
1. On details tap **Edit** (first action). The form opens prefilled; asset number, date and creator are read-only.
2. Change the status (three options) or other fields, or move the asset with the picker.
3. **Save changes**; toast; details show new values; history records each change.
- **Edge:** removing the last photo is refused (US-014 AC6); an imported asset without a photo needs one on first edit (AC7); someone else saved first gives the conflict message and keeps the other's change (AC8); moving outside the districts is blocked (US-039).

### Flow 5: Delete an asset, deleted list, restore, history (Admin)
- **Role:** Admin. **Epics:** EP-02, EP-09. **Stories:** US-015, US-043, US-044, US-045. **Screens:** 04, 11, 12.
1. **Delete (04):** the Delete icon button opens the dialog with number and name; **Delete asset** (Forest primary) first, Cancel second and focused. The asset leaves all lists, map, counts and nearby checks (US-015 AC3). Toast.
2. **Deleted assets (11):** list with deleted by and on, search by number or name (US-044).
3. **Restore (04 and 11, same dialog):** "Restore this asset?" with Restore first and Cancel second; the asset returns with its old number, status and photos; toast "Asset restored" (US-045; D-080).
4. **History (12):** newest first; each entry has user, time, action, and for edits Before and After cells per changed field (US-043).
- **Edge:** empty deleted list, no match, load error, an entry made by import, a literal-text name stays literal (US-009 AC8).

### Flow 6: Import from CSV and the report
- **Roles:** Admin, Data Entry (geofenced rows). **Epic:** EP-07, EP-08. **Stories:** US-033 to US-036, US-040, US-049, US-050. **Screen:** 09.
1. Three numbered steps: **Template** (download Excel template, US-033), **Check** (choose the CSV, optional photos or ZIP up to 500 MB, US-034, US-049), **Report**.
2. **Import** shows progress ("rows done of total") and keeps the page open (US-050).
3. The report summarises saved (with nearby), duplicates (not saved), errors; each row has its reason; geofenced rows outside districts are rejected (US-040). **Download the report** (US-036, Should). No list of past imports (D-080).
- **Edge:** a missing column or an unreadable file refuses the whole file before anything is saved (US-034); an interrupted run says what was saved; re-uploading is safe (duplicates skipped, US-035).

### Flow 7: Manage categories
- **Roles:** Admin, Data Entry. **Epic:** EP-05. **Stories:** US-028 to US-031. **Screen:** 07.
1. List shows Arabic name, English name, nearby distance and the count of assets.
2. **Add** and **Edit** open a short dialog: Arabic name, English name, distance in metres (default 10). A duplicate name is refused.
3. **Delete** is offered only when the category has no assets; in use it is shown with the reason (US-031).
- **Edge:** empty list, load error, distance outside the allowed range.

### Flow 8: View the dashboard (Admin)
- **Role:** Admin. **Epic:** EP-06. **Story:** US-032. **Screen:** 08.
1. Four KPI cards (Total and the three statuses), a status breakdown with shape, label, count and share, and the category bars (all categories, zero included).
2. Each card and category row is a link to the list with the filter set (`#status=`, `#category=`).
- **Edge:** no assets (zeros), loading, error with Try again. There is **no refresh control** (US-032 AC2) and no by-municipality block (D-080).

### Flow 9: Manage users, roles, geofencing (Admin)
- **Role:** Admin. **Epics:** EP-01, EP-08. **Stories:** US-004 to US-007, US-037. **Screen:** 10.
1. **List** with name, username, role, geofencing summary, active state.
2. **Add user:** full name, username, initial password, role (three cards with a line each). Only for Data Entry a **Geofencing** switch and a searchable district list appear (D-030; US-037). Save.
3. **Edit:** full name and username are read-only (D-080); change the role (the last administrator cannot be demoted, US-005), reset the password (US-006), or **Deactivate** or **Reactivate** (confirm dialog; US-007, D-065).
- **Edge:** username taken, geofencing on with no district (refused), districts unavailable (switch disabled with the reason), last-admin block, role change applies at the next action.

### Flow 10: Log in, log out, switch language and theme
- **Roles:** all. **Epics:** EP-01, EP-10. **Stories:** US-001, US-002, US-008, US-046, US-052. **Screens:** 01, 02 and the account menu on every screen.
1. **Log in (01):** Arabic first, English switch visible before login. Wrong credentials give one generic message; after repeated failures the locked message (US-008). Help line points to the administrator for a forgotten password (US-006).
2. **Account menu** (every screen): name, username, role, **Theme** (System, Light, Dark; icon, label and a check on the selected one), **Language** (switch re-renders at once, keeps typed values), **Log out** (two taps from anywhere, US-002 AC3).
3. **Language:** direction, digits and dates change; category names switch; asset names stay as entered; the map is not mirrored and its controls sit on the start side.
- **Edge:** session ended message on login; typed URL for a page the role may not use opens 13.

---

## 4. Flow by role

| Flow | Admin | Data Entry | Viewer |
|---|:-:|:-:|:-:|
| 1 Register asset | yes | yes (geofence) | no |
| 2 Nearby warning | yes | yes | no |
| 3 Find an asset | yes | yes | yes |
| 4 Edit, change status | yes | yes (geofence) | no |
| 5 Delete, deleted, restore, history | yes | no | no |
| 6 Import | yes | yes (geofence) | no |
| 7 Categories | yes | yes | no |
| 8 Dashboard | yes | no | no |
| 9 Users and geofencing | yes | no | no |
| 10 Log in, account, language, theme | yes | yes | yes |

## 5. Questions still open from the design side
Only **Q-061** (theme labels and where the theme is stored) is waiting for the BO. The wireframes use the label "تلقائي" until it is answered.
