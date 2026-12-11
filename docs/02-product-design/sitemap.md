# GeoAssets: Sitemap, navigation and visibility by role

Status: SUBMITTED with TASK-004 (Phase 02), for Lead review. Owner: Product Designer.
Sources: approved Phase 01 stories, decisions D-001 to D-080, the 13 wireframes in `screens/`. Flows are in `personas-and-flows.md`; story coverage per screen is in `screens/README.md`. If this file differs from the decision log, the decision log wins. The routes are a proposal for Phase 03.

---

## 1. Screens

| # | Screen (EN / AR) | File | Presented as | Proposed route | Flows |
|---|---|---|---|---|---|
| 01 | Log in / تسجيل الدخول | `01-login.html` | Page, no navigation | `/login` | 10 |
| 02 | Home and navigation / الرئيسية | `02-home-navigation.html` | Shell: top bar (desktop), tab bar (phone), More menu, account menu | all | 10 |
| 03 | Assets (list, search, filters) / الأصول | `03-asset-list.html` | Page; filters are a side panel (desktop) or sheet (phone) | `/assets` (filters in the query string) | 3 |
| 04 | Asset details / تفاصيل الأصل | `04-asset-details.html` | Page; delete and restore are dialogs | `/assets/:id` | 3, 4, 5 |
| 05 | Add and edit asset / إضافة أصل، تعديل أصل | `05-asset-form.html` | Full-screen task; location picker; nearby dialog | `/assets/new`, `/assets/:id/edit` | 1, 2, 4 |
| 06 | Map / الخريطة | `06-map.html` | Full-bleed page; preview sheet, layers, results list | `/map` | 3 |
| 07 | Categories / التصنيفات | `07-categories.html` | Page; add, edit and delete are dialogs | `/categories` | 7 |
| 08 | Dashboard / لوحة المؤشرات | `08-dashboard.html` | Page | `/dashboard` | 8 |
| 09 | Import / استيراد | `09-import.html` | Page with a 3-step flow | `/import` | 6 |
| 10 | Users / المستخدمون | `10-users.html` | Page; add and edit form; reset and deactivate dialogs | `/users`, `/users/new`, `/users/:id` | 9 |
| 11 | Deleted assets / الأصول المحذوفة | `11-deleted-assets.html` | Page; restore dialog | `/assets/deleted` | 5 |
| 12 | Change history / سجل التغييرات | `12-change-history.html` | Page | `/assets/:id/history` | 5 |
| 13 | No permission / لا تملك صلاحية | `13-no-permission.html` | Page; any forbidden route | any | 10 |

The nearby-asset warning, the delete, restore, discard and deactivate dialogs, and the account menu are layers on the screens above, not separate routes. A not-found state is part of 04.

Not drawn, because no story asks for it: a self-service change-password page (US-006 is an administrator reset), a list of past imports (D-080), a dashboard refresh button (US-032 AC2), a municipality block on the dashboard (D-080).

---

## 2. Navigation

Flat structure: no screen is more than three levels below a top-level section. After login every role lands on the **Map** (US-024).

### 2.1 Items by role

| Item | Admin | Data Entry (and geofenced) | Viewer |
|---|:-:|:-:|:-:|
| Map | yes | yes | yes |
| Assets | yes | yes | yes |
| Add asset (action on Map and Assets) | yes | yes | no |
| Import | yes | yes | no |
| Categories | yes | yes | no |
| Dashboard | yes | no | no |
| Users | yes | no | no |
| Deleted assets | yes | no | no |
| Account menu (name, theme, language, Log out) | yes | yes | yes |

### 2.2 Phone (below 768 px)
- Tab bar with three tabs: **Map**, **Assets**, **More**. More lists the other items the role may use (Import, Categories, Dashboard, Users, Deleted assets); a Viewer has no More tab content, so it is not shown.
- Header: brand mark (or Back on pushed pages), language switch, account button. On content screens the page title is a large `h1` in the content (D-080); the map keeps its title in the header.
- Pushed pages (details, form, deleted assets, history, user form) hide the tab bar and show Back first.
- Add and edit asset are full screen with an explicit Cancel and a Discard confirm.

### 2.3 Desktop (1024 px and wider)
- Glass top bar: brand, links in this order: Map, Assets, Import, Categories, Dashboard, Users, Deleted assets (only those the role may use; link padding 12 px so the English Admin bar fits at 1366), then language switch and account button.
- On Assets the list is a table with a filter panel; a pushed page shows a text Back above the title.
- Between 768 and 1023 px the phone layout is used.

### 2.4 Back and state
- Details, history and the list are real pages with URLs, so the browser back button works. Returning to Assets restores filters, search, page and scroll.
- Dashboard cards and category rows link to Assets with the filter set (`#status=all|good|maint|out`, `#category=lights|trees|signs|bins`).
- After a delete the admin returns to Assets; after a restore the admin stays on the asset (04) or the list refreshes (11).

### 2.5 Location picker (D-079)
Defined once in `personas-and-flows.md` section 2 (item 10) and `design-system.md` section 11.11: a fixed centre pin, pan the map under it, Use my location, tap to recentre, typeable 6-decimal coordinates. It is the same everywhere a location is set (screen 05, add and edit).

---

## 3. Visibility by role

Yes = shown and usable. No = not in the navigation, and a typed URL shows screen 13 (server returns 403). (g) = subject to geofencing when the admin turned it on for that Data Entry user (US-037); a geofenced user sees everything but can only add or edit inside their districts.

### 3.1 Screens

| Screen | Admin | Data Entry | Viewer | Source |
|---|:-:|:-:|:-:|---|
| 01 Log in | yes | yes | yes | US-001 |
| 02 Navigation shell and account menu | yes | yes | yes | US-002, US-052 |
| 03 Assets | yes | yes | yes | US-018 to US-022 |
| 04 Asset details | yes | yes | yes | US-023 |
| 05 Add and edit asset | yes | yes (g) | no | D-004, US-009, US-014 |
| 06 Map | yes | yes | yes | US-024 to US-027 |
| 07 Categories | yes | yes | no | D-014, US-028 to US-031 |
| 08 Dashboard | yes | no | no | D-014, US-032 |
| 09 Import | yes | yes (g) | no | D-014, US-033 to US-036 |
| 10 Users | yes | no | no | D-003, US-004 to US-007, US-037 |
| 11 Deleted assets | yes | no | no | D-029, US-044, US-045 |
| 12 Change history | yes | no | no | D-028, US-043 |
| 13 No permission | yes | yes | yes | US-003 |

### 3.2 Actions on screens

| Action | Admin | Data Entry | Viewer | Where |
|---|:-:|:-:|:-:|---|
| Search, filter, view details, view map | yes | yes | yes | 03, 04, 06 |
| Add asset | yes | yes (g) | no | action on 03, 06 |
| Edit asset and status | yes | yes (g) | no | first action on 04 |
| Delete asset (soft) | yes | no | no | icon button on 04 |
| History | yes | no | no | second action on 04 |
| Restore | yes | no | no | 04 (deleted asset), 11 |
| Import, download template | yes | yes (g) | no | 09 |
| Manage categories | yes | yes | no | 07 |
| Dashboard | yes | no | no | 08 |
| Create user, change role, reset password, deactivate or reactivate | yes | no | no | 10 |
| Turn geofencing on, assign districts | yes | no | no | 10, Data Entry accounts only (D-030) |

Geofencing in the UI: the toggle is shown only on Data Entry accounts. A geofenced user sees their districts on the map (US-041, Could) and is blocked, with the districts named, when adding or moving outside them (US-038, US-039). On an asset outside their districts Edit is hidden with a note. Import rows outside the districts are rejected in the report (US-040). Viewing is never limited.

Rules on every screen: actions a role can never use are hidden, not greyed; soft-deleted assets appear only on screen 11; the server re-checks every write (US-003), and QA tests both the UI and the API.
