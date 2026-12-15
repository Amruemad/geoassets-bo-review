# GeoAssets: Sitemap, navigation and visibility by role

Status: revision 7 SUBMITTED with TASK-032 (HO-021), for Lead review. Owner: Product Designer.
Sources: approved requirements revision 6 and user stories (D-103 to D-105), the wireframes in `screens/`. Flows are in `personas-and-flows.md`; story coverage per screen is in `screens/README.md`. If this file differs from the decision log, the decision log wins. The routes are a proposal for Phase 03.

Roles: **System Administrator** and **Viewer** only (D-103).

---

## 1. Screens

| # | Screen (EN / AR) | File | Presented as | Proposed route | Flows |
|---|---|---|---|---|---|
| 01 | Log in / تسجيل الدخول | `01-login.html` | Page, no navigation | `/login` | 9 |
| 02 | Home and navigation / الرئيسية | `02-home-navigation.html` | Shell: top bar (desktop), tab bar (phone), More menu, account menu | all | 9 |
| 03 | Assets (list, search, filters) / الأصول | `03-asset-list.html` | Page; filters are a side panel (desktop) or sheet (phone) | `/assets` (filters in the query string) | 3 |
| 04 | Asset details / تفاصيل الأصل | `04-asset-details.html` | Page; delete is a dialog | `/assets/:id` | 3, 4, 5 |
| 05 | Add and edit asset / إضافة أصل، تعديل أصل | `05-asset-form.html` | Full-screen task; location picker; nearby dialog | `/assets/new`, `/assets/:id/edit` | 1, 2, 4 |
| 06 | Map / الخريطة | `06-map.html` | Full-bleed page; preview sheet (popup with Zoom to asset and, for the administrator, Edit), results list | `/map` | 3 |
| 07 | Categories / التصنيفات | `07-categories.html` | Page; add, edit and delete are dialogs | `/categories` | 6 |
| 08 | Dashboard / لوحة المؤشرات | `08-dashboard.html` | Page | `/dashboard` | 7 |
| 10 | Users / المستخدمون | `10-users.html` | Page; add and edit form; reset and deactivate dialogs | `/users`, `/users/new`, `/users/:id` | 8 |
| 13 | No permission / لا تملك صلاحية | `13-no-permission.html` | Page; any forbidden route | any | 9 |

The nearby-asset warning, the delete, discard and deactivate dialogs, and the account menu are layers on the screens above, not separate routes. A not-found state is part of 04.

Not drawn, because no story asks for it: a self-service change-password page (US-006 is an administrator reset), a dashboard refresh button (US-032 AC2).

Screen numbers 09, 11 and 12 are not part of revision 7 and have no route here.

---

## 2. Navigation

Flat structure: no screen is more than two levels below a top-level section. After login the **Map** opens first for every role (US-024).

### 2.1 Items by role

| Item | System Administrator | Viewer |
|---|:-:|:-:|
| Map | yes | yes |
| Assets | yes | yes |
| Add asset (action on Map and Assets) | yes | no |
| Categories | yes | no |
| Dashboard | yes | yes |
| Users | yes | no |
| Account menu (name, theme, language, Log out) | yes | yes |

### 2.2 Phone (below 768 px)
- Tab bar with three tabs:
  - **System Administrator:** Map, Assets, **More**. More lists Categories, Dashboard and Users.
  - **Viewer:** Map, Assets, **Dashboard** (no More tab, because the Viewer has no other item).
- Header: brand mark (or Back on pushed pages), language switch, account button. On content screens the page title is a large `h1` in the content; the map keeps its title in the header.
- Pushed pages (details, form, user form) hide the tab bar and show Back first.
- Add and edit asset are full screen with an explicit Cancel and a Discard confirm.

### 2.3 Desktop (1024 px and wider)
- Glass top bar: brand, links in this order: Map, Assets, Categories, Dashboard, Users (only those the role may use), then the Add asset pill (System Administrator only), the language switch and the account button. Link padding 12 px so the English administrator bar fits at 1366.
- On Assets the list is a table with a filter panel; a pushed page shows a text Back above the title.
- Between 768 and 1023 px the phone layout is used.

### 2.4 Back and state
- Details and the list are real pages with URLs, so the browser back button works. Returning to Assets restores filters, search, page and scroll.
- Dashboard cards and category rows link to Assets with the filter set (`#status=all|good|maint|out`, `#category=lights|trees|signs|bins`).
- After a delete the administrator returns to Assets.

### 2.5 Location picker
Defined once in `personas-and-flows.md` section 2 (item 10) and `design-system.md` (components): a fixed centre pin, pan the map under it, Use my location, tap to recentre, typeable 6-decimal coordinates. It is the same everywhere a location is set (screen 05, add and edit).

---

## 3. Visibility by role

Yes = shown and usable. No = not in the navigation, and a typed URL shows screen 13 (the server returns 403).

### 3.1 Screens

| Screen | System Administrator | Viewer | Source |
|---|:-:|:-:|---|
| 01 Log in | yes | yes | US-001 |
| 02 Navigation shell and account menu | yes | yes | US-002, US-052 |
| 03 Assets | yes | yes | US-018 to US-020, US-022 |
| 04 Asset details | yes | yes | US-023 |
| 05 Add and edit asset | yes | no | US-009 to US-014, US-016, US-017 |
| 06 Map | yes | yes | US-024 to US-026 |
| 07 Categories | yes | no | US-028 to US-031 |
| 08 Dashboard | yes | yes | US-032 |
| 10 Users | yes | no | US-004 to US-007 |
| 13 No permission | yes | yes | US-003 |

### 3.2 Actions on screens

| Action | System Administrator | Viewer | Where |
|---|:-:|:-:|---|
| Search, filter, view details, view map | yes | yes | 03, 04, 06 |
| Add asset | yes | no | action on 03, 06 |
| Edit asset and status | yes | no | first action on 04; Edit in the map popup |
| Delete asset (soft) | yes | no | icon button on 04 |
| Zoom to asset from the map popup | yes | yes | 06 |
| Manage categories | yes | no | 07 |
| View the dashboard | yes | yes | 08 |
| Create user, change role, reset password, deactivate or reactivate | yes | no | 10 |

Rules on every screen: actions a role can never use are hidden, not greyed; the server re-checks every write (US-003), and QA tests both the UI and the API.
