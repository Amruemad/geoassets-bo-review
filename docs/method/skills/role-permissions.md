---
name: role-permissions
description: GeoAssets role and permission matrix for version 2.0.0 (System Administrator and Viewer only). Use whenever writing a user story, designing a screen, building an endpoint or UI action, or testing anything that depends on who the user is. The single reference all agents check permissions against.
---

# GeoAssets: roles and permissions (version 2.0.0)

Source of truth: `docs/01-business-analysis/requirements-spec.md` (revision 6, approved 2026-12-15) and `docs/decisions/decision-log.md` (D-103, D-105). If this file and those differ, **they win**; tell the Lead. Anything not in the approved stories is a future proposal (`docs/01-business-analysis/future-proposals.md`), never built.

## Roles (two only)
| Key | English | Arabic | Summary |
|---|---|---|---|
| `admin` | System Administrator | مدير النظام | Full control |
| `viewer` | Viewer | مستخدم الاستعراض | Read only: list, details, search, filters, map, dashboard |

One role per user. There is **no Data Entry role and no geofencing** in this version.

## Permission matrix
| Action | admin | viewer |
|---|:-:|:-:|
| View list, details, map; search and filter; dashboard | yes | yes |
| Add and edit assets (one optional photo) | yes | no |
| Delete an asset (soft delete, with confirmation) | yes | no |
| Manage categories | yes | no |
| Manage users, roles, activation, password reset | yes | no |
| Change own language and theme | yes | yes |

No screens or endpoints exist for importing, viewing or restoring deleted assets, or change history.

## Enforcement rules (Developer)
1. **The server is the authority.** Every route checks the session and the role, even if the UI hides the action.
2. Not logged in: `401`. Logged in but not allowed: `403` with a translated message. Never ignore silently.
3. The UI hides actions the role cannot use.
4. Soft-deleted assets never appear in lists, map, search, dashboard counts or nearby checks, for any role.
5. The last active administrator cannot be deactivated or changed to Viewer. A locked administrator is recovered with the server command, never by a self-service reset.
6. Security events (login, failure, lockout, role change, password reset, 401, 403, recovery) go to the technical log; this is not a business audit history.

## Test checklist (QA)
For every action, test each role through the UI and through a direct API call:
- [ ] Admin allowed; Viewer gets `403`; logged out gets `401`; nothing changes on a refused call.
- [ ] Viewer cannot reach a write screen by typing its URL; Viewer sees the dashboard.
- [ ] Removed endpoints return 404 for everyone.
- [ ] Last-administrator protection; deactivated user's sessions end.
