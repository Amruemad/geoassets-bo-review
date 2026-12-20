# TASK-034-T1: Roles and users (V2-T1)

| Field | Value |
|---|---|
| Phase | 04 (correction cycle) |
| Assignee | developer (model: sonnet) |
| Branch | `release/2.0.0` (checked out; do **not** commit, push or switch branches; the Lead commits) |
| Depends on | V2-T0 (done: backup tool, Node 24) |
| Specification | `docs/03-engineering/v2/task-specifications-v2.md` section V2-T1; `project-specification.md` sections 3, 4, 7 (roles, expand migration, recovery fields); `feature-design-v2.md` F1; skills `role-permissions` and `test-driven-development` |
| Status | AI REVIEWED – ACCEPTED 2026-12-20 (Lead). Not an approval. |
| Time | Record start and end clock times (`date`) in your handoff |

## Goal
Reduce the roles to `admin` and `viewer` and make users manage only those, **without dropping any column or table** (code first, schema last). Everything that mentions Data Entry, geofencing or districts for users stops being read or offered; the columns `app_user.geofence_on` and table `user_district` stay in the database until V2-T10.

## Rules (from the approved specification)
- Roles: `admin` (System Administrator) and `viewer`. Unknown role in a request: 422 `msg.required` on `role`. No role Data Entry anywhere in code, messages, UI text or tests.
- Users API: `POST/PUT /api/users` accept only username, full name, role, password, active; `geofence_on` and `districts` are ignored/unknown. `GET /api/auth/me` and the users list/detail no longer return `districts` or `geofence_on`.
- Unchanged: argon2id, sessions, lockout, Origin check, last-administrator protection (cannot deactivate or change the last active admin), deactivation ends sessions, password reset by an administrator ends that user's sessions.
- **Expand migration `003_roles_expand.sql`** (additive, transaction): convert every `data_entry` user to `viewer` and list them in the migration output (`RAISE NOTICE`); replace the role CHECK so it accepts `admin` and `viewer` only; add `app_user.must_change_password boolean NOT NULL DEFAULT false`. It touches no other table. Before applying it to the development database run `npm run backup` (V2-T0) and the restore drill and keep the output.
- Permission matrix (admin vs viewer vs anonymous) must be tested for **every** route that exists today, through the API: allowed → 2xx, forbidden → 403, anonymous → 401. (Routes of features removed later are still in the code now; test them as they are.) Viewer may call the dashboard route as it is today only if it already allows it; otherwise leave for V2-T7. Do not remove routes in this task.
- Do **not** remove import, history, deleted-assets, boundary or geofence code in this task. Where that code still reads the user's `geofence_on` or districts, make it behave as "no geofence" for everyone (admin and viewer are never geofenced) until its own task removes it; list every such place in your handoff.
- Web: `permissions.ts`, `UserForm.tsx`, `Users.tsx` and related tests show two roles only, no geofence toggle, no district picker. Remove the Data Entry role labels from both languages and keep key parity (`ar.json`, `en.json`).
- Test first: rewrite the failing tests before the code (users, permissions, auth, me-districts delete, web users/permissions/guard). Add: unknown role 422; migration converts a seeded `data_entry` user; last-admin rule; matrix test.

## Acceptance checklist (the Lead reviews against this)
- [ ] `grep -ri "data_entry\|data entry\|geofence_on\|districts" app/server/src app/web/src app/shared/src` shows only: the migration, the code you list in the handoff as "still reads until its task", and nothing in role definitions, validation, users routes, UI or messages
- [ ] Migration 003 applied on the dev database after a PASS backup and restore drill; counts before and after equal; `data_entry` users converted and listed
- [ ] Matrix test covers every route with admin, viewer and anonymous
- [ ] Lint, build and the whole suite pass on Node 24 (`C:\Users\Lenovo\AppData\Local\nvm\v24.24.0` first on PATH; do not run `nvm use`); give the counts
- [ ] No secret printed or committed; no unrelated behaviour change; no commit
- [ ] Handoff `docs/handoffs/HO-023-developer-to-lead.md`, status SUBMITTED, with times, files changed, the list above and any open question

## Review notes
Lead, 2026-12-20, re-ran independently: grep for Data Entry, geofence_on, districts shows only district-boundary filtering (V2-T3/T8) and the unused `isInsideUserDistricts`; lint and build clean; suite on Node 24: shared 15, server 610, web 427, all passing. Migration 003 read: additive, converts data_entry to viewer and lists them, replaces the role check, adds must_change_password; geofence_on and user_district kept.
Notes: (1) the migration clears `geofence_on` on converted users (the old check would refuse them); (2) 22 converted accounts on the dev database were smoke/QA accounts; dev DB has one administrator; (3) test fixtures that were Data Entry users became extra administrators; (4) the matrix test has a completeness check, so rows for removed routes must be deleted in T2, T4, T3 and T7; (5) `must_change_password` is unused until V2-T9. Rework: 1 early failing full run (matrix test left boundary rows), fixed by the Developer.
Why sequential: the next tasks all run the full suite against the same test database, so two agents at once would corrupt each other's runs; parallel agents are kept for work with its own test database.
