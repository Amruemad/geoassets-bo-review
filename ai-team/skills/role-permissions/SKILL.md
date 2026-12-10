---
name: role-permissions
description: GeoAssets role and permission matrix (System Administrator, Data Entry user, Viewer) plus geofencing rules. Use whenever writing a user story, designing a screen, building an endpoint or UI action, or testing anything that depends on who the user is or where an asset is. The single reference all agents check permissions against.
---

# GeoAssets — Roles and permissions

Source of truth: `docs/decisions/decision-log.md` (D-003, D-004, D-005, D-010, D-012, D-014, D-019, D-028, D-029, D-030).
If this file and the decision log ever differ, **the decision log wins**. Tell the Lead so this file gets fixed.

## Roles

| Key | English | Arabic | Summary |
|---|---|---|---|
| `admin` | System Administrator | مدير النظام | Full control |
| `data_entry` | Data Entry user | مستخدم إدخال البيانات | Adds and edits assets, imports CSV, manages categories |
| `viewer` | Viewer | مستخدم الاستعراض | Read only: view, search, map |

One role per user.

## Permission matrix

| Action | admin | data_entry | viewer | Source |
|---|:-:|:-:|:-:|---|
| View asset list, asset details, map | ✅ | ✅ | ✅ | brief |
| Search and filter | ✅ | ✅ | ✅ | brief |
| Add asset (incl. photos, map location) | ✅ | ✅ ¹ | ❌ | D-004 |
| Edit asset (incl. status) | ✅ | ✅ ¹ | ❌ | D-004 |
| Delete asset (soft delete) | ✅ | ❌ | ❌ | D-005, D-014 |
| View and restore deleted assets | ✅ | ❌ | ❌ | D-029 |
| View an asset's change history | ✅ | ❌ | ❌ | D-028 |
| Import assets from CSV / download Excel template | ✅ | ✅ ¹ | ❌ | D-008, D-014 |
| Manage categories (incl. nearby-check distance per category) | ✅ | ✅ | ❌ | D-002, D-014 |
| Dashboard | ✅ | ❌ | ❌ | D-014, brief |
| Manage users and assign roles | ✅ | ❌ | ❌ | D-003 |
| Turn geofencing on or off per user; assign districts | ✅ | ❌ | ❌ | D-010, D-012, D-019 |

¹ Subject to geofencing, if the admin has turned it on for that Data Entry user (see below). Admins are never geofenced (D-030).

## Geofencing rules (D-010, D-012, D-019, D-030)

- Geofencing exists **only for Data Entry users**. Admins are never geofenced, and Viewers make no changes. The toggle and district picker appear only on Data Entry accounts.
- The admin turns geofencing on or off per Data Entry user and assigns that user **one or more districts**.
- When it is on, the user can only **add** an asset, or **edit** an asset, if the location is inside **any** of their districts. On edit, both the current and the new location must be inside (D-036): an asset outside their districts can't be edited at all, and can't be moved in. Anything else is **blocked** with a clear message that names the allowed districts. This is a block, not a warning.
- CSV import applies the same rule to each row. Rows outside the user's districts are rejected and listed in the import report.
- Geofencing never limits what a user can **view**.
- District boundaries come from the BO's map service (D-060, D-061), copied into the `boundary` table by the loader. For how the boundary check works, see the `geo-postgis` skill.

## Enforcement rules (Developer)

1. **The server is the authority.** Every write endpoint checks role **and** geofence on the server, even if the UI already hides the action.
2. Not logged in → `401`. Logged in but not allowed → `403` with a translated message. Never silently ignore the request.
3. The UI hides actions the role can't use. It doesn't show buttons that are greyed out with no explanation.
4. Soft-deleted assets don't appear in lists, the map, search, the dashboard or nearby checks for any role. The only exception is the admin's **Deleted assets** view, where the admin can also restore an asset (D-029).
5. Every create, edit, status change, delete, restore and import is written to the audit history (D-006): who, what changed (old value → new value), when. **Only admins can read the history** (D-028).

## Test checklist (QA)

For every action in the matrix, test each role **through the UI and through a direct API call**:
- [ ] Allowed role → succeeds.
- [ ] Each forbidden role → `403`, nothing changes in the database, nothing is written to the audit log.
- [ ] Logged out → `401`.
- [ ] Geofenced user: inside a district → succeeds. Outside → blocked. Exactly on a district border → succeeds (see `geo-postgis`). Has two districts → works in both.
- [ ] Geofencing off → the same user can work anywhere.
- [ ] An admin can add or edit anywhere in the Eastern Province (D-062), and no geofence option appears on admin or Viewer accounts.
- [ ] Data Entry and Viewer get `403` on the history and deleted-assets endpoints, and those screens aren't shown to them.
- [ ] Viewer can't reach any write screen by typing its URL.
