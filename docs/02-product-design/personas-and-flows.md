# GeoAssets: Personas and key user flows

Status: revision 7 SUBMITTED with TASK-032 (HO-021), for Lead review. Owner: Product Designer.
Inputs: approved requirements revision 6 (`docs/01-business-analysis/requirements-spec.md`, `user-stories.md`), decisions D-103 to D-105, the wireframes in `screens/`. Where this file and a decision differ, the decision log wins.
Every flow below is tagged with its epic (EP) and stories (US). The screen files are named in each flow. The screen-by-screen story coverage is in `screens/README.md`.

---

## 1. Personas

The names are only there to make the personas easy to remember (they match the demo users in the wireframes). Anything not taken from the brief or a decision is marked (assumption).

The system has two roles only (D-103, D-004 as revised): **System Administrator** and **Viewer**.

### 1.1 System Administrator (مدير النظام): "Noura", `admin1`
| | |
|---|---|
| **Who** | Runs the asset inventory for the public body and is responsible for correct, complete data. Sets up the people who use the system. |
| **Goals** | See the overall picture (dashboard, US-032). Keep the data clean. Register and maintain assets, categories and user accounts (US-004 to US-007, US-009 to US-017, US-028 to US-031). |
| **Context** | Office desktop, stable network; sometimes a phone (assumption). |
| **Top frustrations** | Duplicate records. Assets that sit too close to each other with no warning. Lists that are hard to scan. |
| **Never able to** | Erase an asset for good (soft delete, US-015). Type an asset number (system-assigned). Save a location outside Saudi Arabia (US-011). Deactivate or demote the last active administrator (US-005, US-007). |

### 1.2 Viewer (مستخدم الاستعراض): "Sami", `viewer1`
| | |
|---|---|
| **Who** | Staff who need to know what exists and in what condition. Read only. |
| **Goals** | Find an asset by number or name or on the map; filter; open it and see its photo, status and location (US-018 to US-026). See the overall picture on the dashboard (US-032). |
| **Context** | Desktop in the office, sometimes a phone (assumption). |
| **Top frustrations** | A screen full of buttons they cannot use. Searches that miss because of Arabic spelling variants or Arabic-Indic digits. Statuses that look alike on the map. |
| **Never able to** | Change anything. Reach any write page or the Users and Categories pages by typing their URL (US-003; screen 13). |

### 1.3 What each persona sees
Full table in `sitemap.md`.
- **Noura (System Administrator):** Map, Assets, Categories, Dashboard, Users, Add asset; on an asset Edit and Delete.
- **Sami (Viewer):** Map, Assets, Dashboard, asset details. No action buttons, no Add asset.

---

## 2. Rules every flow follows

1. **Arabic first**, RTL, Arabic-Indic digits, Gregorian dates in DD/MM/YYYY (Riyadh time); the English switch is always visible, also before login (US-046 to US-048).
2. **Phone first for field work.** Primary action on the start side and in the thumb zone, 44 px targets, no hover (D-076).
3. **Hide what the role can never do** (US-003); an action that is unavailable only for now is disabled with its reason printed.
4. **The server decides.** Early UI checks only warn sooner.
5. **Never lose input.** A failed save, lost signal or language switch keeps typed values and photos (US-017 AC3). Leaving a form with changes asks first.
6. **Status is never colour alone**: icon shape plus label for Good condition, Needs maintenance, Out of service.
7. **Every list and screen has loading, empty, error and success** states (design-system section 11.8).
8. **LTR values are isolated** (asset numbers, coordinates, usernames); asset names are shown as entered.
9. **No access** shows screen 13, never a blank page.
10. **Location picker, stated once for all flows.** Wherever a location is set (add, edit), the map has a **fixed centre pin**. The user pans the map under the pin. **Use my location** (crosshair) recentres on the GPS fix and shows the accuracy. Tapping the map recentres there. The coordinates (6 decimals) are shown under the map and can be typed. On a phone the picker is a full-screen step ("Use this location"); on desktop the live map sits beside the form.

---

## 3. Key flows

Each flow lists role, epic, stories, screens, the main path, and the edge paths.

### Flow 1: Register an asset on a phone in the field
- **Role:** System Administrator. **Epic:** EP-02. **Stories:** US-009, US-010, US-011, US-012, US-013, US-016, US-017. **Screens:** 03, 05, 06.

**Main path**
1. On Assets or the Map, tap **Add asset**.
2. The form (screen 05) shows name, category, status (three large options, none preselected, US-009 AC5), one optional photo, location, notes.
3. **Location** (picker rule, section 2 item 10): open the picker, pan under the pin or tap **Use my location**, then **Use this location**.
4. **Photo:** one optional photo, JPG or PNG, up to 5 MB; the camera or gallery opens on a phone; it can be removed or replaced (US-012).
5. Tap **Save asset** (pinned at the bottom on a phone). The server checks, in this order: required fields, location inside Saudi Arabia, then the nearby check.
6. Saved: the asset opens in its details with the new number `GA-` plus 6 digits and a toast.

**Edge paths**
- **GPS denied or timed out:** a calm message; the pin is placed by hand; the form stays usable (US-016 AC2, AC3).
- **Outside Saudi Arabia:** error under the location, user stays on the form, nothing saved, also when a nearby warning was confirmed (US-011).
- **Nearby asset of the same category within 10 m:** dialog lists up to 5, nearest first, with **Save anyway** first and **Cancel** (focused). Cancel keeps every value and photo (US-013).
- **Photo too large or wrong type:** error on that photo only; the other values kept (US-012).
- **Save fails (network):** message, values and photo kept, Save works again; a double tap creates one asset (US-017 AC3, AC5).
- **No categories exist:** the form says so and Save is unavailable (US-009 AC9).
- **Leave with changes:** "Discard?" with Keep editing as the safe option.
- **Viewer or typed URL:** no button; the URL opens screen 13 (US-003).

### Flow 2: Handle a nearby-asset warning
- **Role:** System Administrator. **Epic:** EP-02. **Stories:** US-013, US-014 AC4/AC5. **Screen:** 05 (state `nearby`).
1. After the other checks pass, the dialog lists up to five assets of the same category within 10 m (number, name, status with icon and label, distance in whole metres), nearest first.
2. The user compares with what is in front of them, then chooses **Save anyway** (saves) or **Cancel** (nothing saved, form untouched; the user may move the pin).
3. The same dialog appears on edit when the location or category changes, never for a status-only change.

### Flow 3: Find an asset: search, filter, map, details
- **Roles:** System Administrator and Viewer (the same list and filters for both). **Epics:** EP-03, EP-04. **Stories:** US-018 to US-026. **Screens:** 03, 04, 06.
1. After login the **Map** (06) opens first; **Assets** (03) is the list. Markers carry status colour and shape (US-024); the legend lists the three statuses; clusters when zoomed out.
2. **Search** by number or name; Arabic spelling variants and Arabic-Indic digits are matched (US-019, US-026).
3. **Filters:** category and status (US-020), registration date from and to, either bound alone, DD/MM/YYYY (US-022). Active filters show as removable chips; a count shows on the apply button.
4. Tap a marker (US-025) or a list row to open the preview or details (screen 04, US-023): photo, number, category, status, location, notes, registration date.
5. Back returns to the list exactly as left.
- **Edge:** no results (Clear filters), loading skeletons, load error with Try again, asset removed or missing (not-found state on 04).

### Flow 4: Edit an asset and change its status
- **Role:** System Administrator. **Epic:** EP-02. **Stories:** US-014. **Screens:** 04, 05 (edit).
1. On details tap **Edit** (first action). The form opens prefilled; the asset number and registration date are read-only.
2. Change the status (three options) or other fields, or move the asset with the picker.
3. **Save changes**; toast; details show new values.
- **Edge:** removing the last photo is allowed (the photo is optional); someone else saved first gives the conflict message and keeps the other's change (US-014 AC8); a change to a location outside Saudi Arabia is refused (US-011).

### Flow 5: Delete an asset (System Administrator)
- **Role:** System Administrator. **Epic:** EP-02. **Story:** US-015. **Screen:** 04.
1. The Delete icon button opens the dialog with number and name; **Delete asset** (Forest primary) first, Cancel second and focused.
2. The asset leaves all lists, the map, the counts and the dashboard, and is no longer found by search (US-015 AC3). Toast.
3. A deleted asset returns the not-found state to every user, the administrator included (US-015 AC5). There is no screen to view removed assets.
- **Edge:** the delete confirm is not red; the asset stays until confirmed.

### Flow 6: Manage categories (System Administrator)
- **Role:** System Administrator. **Epic:** EP-05. **Stories:** US-028 to US-031. **Screen:** 07.
1. The list shows Arabic name, English name and the count of assets.
2. **Add** and **Edit** open a short dialog: Arabic name and English name (at most 60 characters each). A duplicate name is refused after normalization.
3. **Delete** is offered only when the category has no assets; in use it is shown with the reason (US-031).
- **Edge:** empty list, load error, a name too long (live counter, Save disabled with the reason).

### Flow 7: View the dashboard (System Administrator and Viewer)
- **Roles:** System Administrator and Viewer. **Epic:** EP-06. **Story:** US-032. **Screen:** 08.
1. Four KPI cards (Total and the three statuses), a status breakdown with shape, label, count and share, and the category bars (all categories, zero included).
2. Each card and category row is a link to the list with the filter set (`#status=`, `#category=`).
- **Edge:** no assets (zeros), loading, error with Try again. There is **no refresh control** (US-032 AC2).

### Flow 8: Manage users and roles (System Administrator)
- **Role:** System Administrator. **Epic:** EP-01. **Stories:** US-004 to US-007. **Screen:** 10.
1. **List** with name, username, role and the account state.
2. **Add user:** full name, username, initial password, role (System Administrator or Viewer, each with a line of text). Save.
3. **Edit:** full name and username are read-only; change the role (the last active administrator cannot be demoted, US-005), reset the password (US-006), or **Deactivate** or **Reactivate** (confirm dialog; US-007).
- **Edge:** username taken, last-admin block, role change applies at the next action.

### Flow 9: Log in, log out, switch language and theme
- **Roles:** System Administrator and Viewer. **Epics:** EP-01, EP-10. **Stories:** US-001, US-002, US-008, US-046, US-052. **Screens:** 01, 02 and the account menu on every screen.
1. **Log in (01):** Arabic first, English switch visible before login. Wrong credentials give one generic message; after repeated failures the locked message (US-008). Help line points to the administrator for a forgotten password (US-006).
2. **Account menu** (every screen): name, username, role, **Theme** (System, Light, Dark; icon, label and a check on the selected one), **Language** (switch re-renders at once, keeps typed values), **Log out** (two taps from anywhere, US-002 AC3).
3. **Language:** direction, digits and dates change; category names switch; asset names stay as entered; the map is not mirrored and its controls sit on the start side.
- **Edge:** session ended message on login; typed URL for a page the role may not use opens 13.

---

## 4. Flow by role

| Flow | System Administrator | Viewer |
|---|:-:|:-:|
| 1 Register asset | yes | no |
| 2 Nearby warning | yes | no |
| 3 Find an asset | yes | yes |
| 4 Edit, change status | yes | no |
| 5 Delete an asset | yes | no |
| 6 Categories | yes | no |
| 7 Dashboard | yes | yes |
| 8 Users and roles | yes | no |
| 9 Log in, account, language, theme | yes | yes |

## 5. Questions still open from the design side
Only **Q-061** (theme labels and where the theme is stored) is waiting for the BO. The wireframes use the label "تلقائي" until it is answered.
