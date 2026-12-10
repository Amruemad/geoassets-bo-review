# GeoAssets — Sitemap, navigation and visibility by role

> **Status: DRAFT.** Stays DRAFT until TASK-001 is approved. Owner: Product Designer. Ref: TASK-002.
> No wireframes yet; those come in Phase 02. Flows referenced here are in `personas-and-flows.md`. Open points **[DQ-NN]** are listed in `docs/handoffs/HO-002-design-to-lead.md`.
> Permission source: `.claude/skills/role-permissions/SKILL.md` and decisions D-003, D-004, D-005, D-010, D-012, D-014, D-019, D-028, D-029, D-030. If anything here differs from the decision log, the decision log wins.

---

## 1. Screens

Screen IDs are for cross-reference only. The routes are a **proposal** for the Developer, given here so that QA can test the "typed URL" cases. The Lead decides them in Phase 03.

| ID | Screen (EN / AR) | What it is for | Presented as | Proposed route | Flows |
|---|---|---|---|---|---|
| S-01 | Login / تسجيل الدخول | Username and password, language switch | Page | `/login` | 9 |
| S-02 | Assets: Map / الأصول: الخريطة | All assets on the map, coloured **and** shaped by status; legend; search; boundary layer toggle | Page (home for all roles) | `/assets?view=map` | 2 |
| S-03 | Assets: List / الأصول: القائمة | The same results as a list; **Load more** | The same page, other view (side by side with the map on desktop) | `/assets?view=list` | 2 |
| S-04 | Filters / التصفية | Category, status, district, municipality, registration date | Sheet (phone), side panel (desktop) | part of S-02/03 (filters in the URL) | 2 |
| S-05 | Asset preview card | Photo, name, number, status, **View details** | Bottom sheet (phone), popover on the marker (desktop) | part of S-02 | 2 |
| S-06 | Asset details / تفاصيل الأصل | All fields, photos, location, notes, Hijri and Gregorian date; role-based actions | Page | `/assets/:id` | 2, 3, 6 |
| S-07 | Add asset / إضافة أصل | Step 1 location map → Step 2 details (phone); one combined screen (desktop) | Full-screen task with explicit Cancel | `/assets/new` | 1 |
| S-08 | Edit asset / تعديل الأصل | Same form as S-07, prefilled | Full-screen task with explicit Cancel | `/assets/:id/edit` | 3 |
| S-09 | Nearby-asset warning / تنبيه أصل قريب | Lists nearby same-category assets; **Save anyway** / **Cancel** | Dialog over S-07/S-08 | — | 1, 3 |
| S-10 | Delete confirmation / تأكيد الحذف | Confirms a soft delete | Dialog over S-06 | — | 6 |
| S-11 | Asset history / سجل التغييرات | Timeline of changes | Page | `/assets/:id/history` | 6 |
| S-12 | Deleted assets / الأصول المحذوفة | List of soft-deleted assets → read-only details → **Restore** | Page | `/assets/deleted`, `/assets/deleted/:id` | 6 |
| S-13 | Import from CSV / استيراد من ملف CSV | Template download, upload, progress, import report | Page | `/import` | 4 |
| S-14 | Categories / التصنيفات | List; add or edit a category (AR name, EN name, nearby distance) | Page + sheet/dialog form | `/categories` | 7 |
| S-15 | Dashboard / لوحة المؤشرات | Total, by status, by category | Page | `/dashboard` | 8 |
| S-16 | Users / المستخدمون | List of users | Page | `/users` | 5 |
| S-17 | Add / edit user / إضافة مستخدم | Name, username, password, role; **Geofencing + districts for Data Entry accounts only** | Page | `/users/new`, `/users/:id` | 5 |
| S-18 | No access / لا تملك صلاحية | Shown for any screen the role can't use (server 403) | Page | any forbidden route | all |
| S-19 | Not found / غير موجود | Wrong link, or an asset that doesn't exist or was deleted | Page | any unknown route | 2 |
| — | Header (on every screen) | App name; **language switch**; user menu (name, role, Log out) | Persistent bar | — | 9 |

Not drawn: a "My account / change password" screen. Whether users change their own password is part of the BA's authentication scope (TASK-001). **DQ-29.**

---

## 2. Navigation

The structure is flat: no screen is more than three levels below a top-level section. Asset-related tasks (add, import, deleted assets) live **inside Assets**, so the top level stays at four sections or fewer.

### 2.1 Top-level sections by role

| Role | Top-level sections | Where asset tasks live |
|---|---|---|
| **System Administrator** | Assets · Dashboard · Categories · Users | On Assets: **Add asset**, **Import from CSV**, **Deleted assets** |
| **Data Entry user** | Assets · Categories | On Assets: **Add asset**, **Import from CSV** |
| **Viewer** | Assets only (no tab bar or menu is needed) | none |

Every role lands on **Assets (Map)** after login. One home for everyone keeps the user guide and the support answers the same for all roles. *Alternative:* the admin could land on Dashboard. This is a small design choice, so it is not raised as a question.

### 2.2 Phone (below 768 px)

```
┌────────────────────────────────┐   Arabic, RTL
│ GeoAssets   [English] [👤] [⋯] │ ← header: language switch, user menu, "More" (asset tasks)
├────────────────────────────────┤
│ [ بحث …                ] [تصفية]│
│ ( الخريطة | القائمة )            │
│                                │
│            MAP                 │   map is never mirrored;
│                                │   zoom/locate controls on the start side (right in AR)
│                   [+ إضافة أصل]│ ← primary action in the thumb zone (admin, data entry)
├────────────────────────────────┤
│ الأصول │ لوحة المؤشرات │ التصنيفات │ المستخدمون │ ← bottom tab bar (admin: 4; data entry: 2; viewer: none)
└────────────────────────────────┘
```
- The tab bar switches sections only; tabs never trigger actions. Each tab remembers its own state (map position, filters, scroll).
- The header's **More** (⋯) menu on Assets holds **Import from CSV** (admin, data entry) and **Deleted assets** (admin). For a Viewer it is not shown, because it would be empty.
- Add/Edit asset (S-07, S-08) open full screen and hide the tab bar. They have an explicit **Cancel**, and there is no swipe-to-dismiss.
- The preview card and Filters are bottom sheets. Details, History, Deleted assets and Import are pages, so the browser back button works.

### 2.3 Desktop (1024 px and wider)

```
┌──────────────────────────────────────────────────────────────────────┐
│ GeoAssets   الأصول  لوحة المؤشرات  التصنيفات  المستخدمون     [English] [👤 نورة ▾] │
├──────────────────────────────────────────────────────────────────────┤
│ [ بحث …        ] [التصفية]      [+ إضافة أصل] [استيراد] [الأصول المحذوفة] │
├──────────────────────────┬───────────────────────────────────────────┤
│ LIST (start side)        │                 MAP                        │
│ ١٢ أصلًا                 │                                             │
│ ▢ عمود إنارة …  GA-000123 │                                             │
│ ▢ …                      │                                             │
└──────────────────────────┴───────────────────────────────────────────┘
```
- The top bar holds the sections allowed for the role. The language switch and user menu sit at the end of the bar.
- List and map are side by side; selecting a row highlights its marker, and selecting a marker highlights its row.
- Between 768 and 1023 px (tablet), the phone layout is used with the list and map toggle, but without the bottom tab bar; the sections move into the header.

### 2.4 Back and state

- Asset details, History and Deleted assets are real pages with URLs, so the browser back button and the in-page back link (labelled with the previous screen's name, for example "← Assets") behave the same.
- Returning to Assets restores the view, search, filters, map position and list scroll (Flow 2, step 7).
- After a soft delete, the admin returns to Assets. After a restore, the admin stays on the restored asset.

---

## 3. Visibility by role

### 3.1 Screens

✅ = shown and usable · ❌ = not in the navigation, and the route shows **S-18 No access** (server 403) · ¹ = subject to geofencing when it is turned on for that Data Entry user.

| Screen | Admin | Data Entry | Viewer | Source |
|---|:-:|:-:|:-:|---|
| S-01 Login | ✅ | ✅ | ✅ | — |
| S-02 / S-03 Assets map and list | ✅ | ✅ | ✅ | brief |
| S-04 Filters | ✅ | ✅ | ✅ | brief |
| S-05 Preview card | ✅ | ✅ | ✅ | brief |
| S-06 Asset details | ✅ | ✅ | ✅ | brief |
| S-07 Add asset | ✅ | ✅ ¹ | ❌ | D-004 |
| S-08 Edit asset | ✅ | ✅ ¹ | ❌ | D-004 |
| S-09 Nearby warning | ✅ | ✅ | ❌ (never reaches it) | D-002 |
| S-10 Delete confirmation | ✅ | ❌ | ❌ | D-005, D-014 |
| S-11 Asset history | ✅ | ❌ | ❌ | D-028 |
| S-12 Deleted assets (+ restore) | ✅ | ❌ | ❌ | D-029 |
| S-13 Import from CSV (+ template) | ✅ | ✅ ¹ | ❌ | D-008, D-014 |
| S-14 Categories (+ nearby distance) | ✅ | ✅ | ❌ | D-002, D-014 |
| S-15 Dashboard | ✅ | ❌ | ❌ | D-014, brief |
| S-16 Users | ✅ | ❌ | ❌ | D-003 |
| S-17 Add / edit user (role, geofencing, districts) | ✅ | ❌ | ❌ | D-003, D-010, D-012, D-019 |
| S-18 No access · S-19 Not found | ✅ | ✅ | ✅ | `role-permissions` rule 2 |

### 3.2 Actions, one row per row of the `role-permissions` matrix

| Action (matrix row) | Admin | Data Entry | Viewer | Where it appears in the UI | Source |
|---|:-:|:-:|:-:|---|---|
| View asset list, asset details, map | ✅ | ✅ | ✅ | S-02, S-03, S-05, S-06 | brief |
| Search and filter | ✅ | ✅ | ✅ | S-02/S-03 search box, S-04 | brief |
| Add asset (incl. photos, map location) | ✅ | ✅ ¹ | ❌ | **Add asset** button on Assets → S-07 | D-004 |
| Edit asset (incl. status) | ✅ | ✅ ¹ | ❌ | **Edit** on S-06 → S-08 | D-004 |
| Delete asset (soft delete) | ✅ | ❌ | ❌ | **Delete asset** on S-06 → S-10 | D-005, D-014 |
| View and restore deleted assets | ✅ | ❌ | ❌ | **Deleted assets** on Assets → S-12 → **Restore asset** | D-029 |
| View an asset's change history | ✅ | ❌ | ❌ | **History** on S-06 and on deleted-asset details → S-11 | D-028 |
| Import assets from CSV / download Excel template | ✅ | ✅ ¹ | ❌ | **Import from CSV** on Assets → S-13 | D-008, D-014 |
| Manage categories (incl. nearby-check distance per category) | ✅ | ✅ | ❌ | **Categories** section → S-14 | D-002, D-014 |
| Dashboard | ✅ | ❌ | ❌ | **Dashboard** section → S-15 | D-014, brief |
| Manage users and assign roles | ✅ | ❌ | ❌ | **Users** section → S-16, S-17 | D-003 |
| Turn geofencing on or off per user; assign districts | ✅ | ❌ | ❌ | S-17, **only on Data Entry accounts** (D-030) | D-010, D-012, D-019 |

**Geofencing in the UI (¹):**
- Shown only on Data Entry accounts in S-17. Admin and Viewer accounts never show the toggle (D-030).
- A geofenced Data Entry user sees their districts outlined and named on the S-07 location map.
- Outside their districts, **adding** or **moving** an asset is blocked with a message naming the allowed districts, and **Edit** is hidden on assets outside their districts. That last point waits on **DQ-04**.
- In the CSV import, rows outside their districts are rejected and listed in the report.
- **Viewing is never limited** (S-02 to S-06 are the same for everyone).

**Rules that apply on every screen:**
- Actions a role can never use are hidden, not greyed out (`role-permissions` rule 3).
- Soft-deleted assets never appear in S-02, S-03, S-05, S-15 or nearby checks for any role. The only place they appear is S-12 (admin).
- The server re-checks every write. The table above describes the UI only, and QA tests both (`role-permissions` test checklist).
