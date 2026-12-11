# TASK-007: Auth, sessions, users admin API, permission guard

| Field | Value |
|---|---|
| Phase | 04 |
| Assignee | developer (Sonnet, D-085) |
| Depends on | TASK-006 APPROVED |
| Can run in parallel with | TASK-008a (boundary loader; different files) |
| Status | APPROVED (Lead, 2026-12-11) |
| Time spent | start 2026-12-11 |

## Goal
Login, logout, sessions, the permission guard every later route uses, and the admin users API (US-001…US-008), server side only. No pages (TASK-010).

## Approved inputs
- Stories US-001…US-008 (`docs/01-business-analysis/user-stories.md`), BR and FR they cite, glossary message keys.
- architecture.md §2 Auth, §5 `app_user`/`user_district`/`session`, §6 API, §7 cross-cutting rules.
- Decisions D-030, D-042, D-047, D-056, D-070 (status codes, Origin check), D-082 (usernames: any case in, stored lowercase, unique on lowercase), D-083 (Origin: missing or foreign Origin on POST/PUT/PATCH/DELETE → 403 `msg.forbidden`; geofence on admin/viewer → 422 `msg.geofence_role_invalid`), D-086 (app connects as `geo_app`).
- Test cases for these stories in `docs/05-testing/test-cases.md` and the 36-route permission matrix in `docs/05-testing/test-plan.md`.

## Files you own
`app/server/src/core/*` (db pool, config, permission guard, error mapping, Origin check, session), `app/server/src/modules/auth/*`, `app/server/src/modules/users/*`, new migration `002_*.sql` if needed, `app/server/src/app.ts` (route registration), their tests. Do **not** touch `modules/boundaries/*` or `src/cli/load-boundaries.ts` (TASK-008a).

## Expected outputs
- D-086: migration runner gives `geo_app` LOGIN + password from `APP_DB_PASSWORD`; the app pool connects as `geo_app`; `.env.example` updated; a test proves the running app cannot UPDATE `asset_history`.
- argon2id hashing; login with lockout and deactivation as the stories say; session in PostgreSQL with 8 h absolute and 60 min idle limits (D-056), `HttpOnly`, `SameSite=Lax`, `Secure` when HTTPS; logout.
- Origin check on every state-changing route (D-083); unsupported methods → 405.
- Permission guard `requireRole(...)` and `requireSession`; 401 when not logged in, 403 when role denied.
- Users admin API: list, create, edit (role, active, geofence + districts for data_entry only, reset password), last-active-admin rule, no delete (D-042). Usernames per D-082.
- A first-admin bootstrap: `npm run user:create-admin` CLI (reads username/password from args or env; never hard-coded).
- Tests written first: every AC of US-001…US-008 that is server-side, plus the permission-matrix rows for these routes.
- Handoff `docs/handoffs/HO-007-dev-to-lead.md` (SUBMITTED): AC → test mapping, commands run and results.

## Acceptance checklist
- [ ] `npm test`, `npm run lint`, `npm run build` pass in `app/`.
- [ ] Every server-side AC of US-001…US-008 has a passing test (listed in the handoff).
- [ ] Permission-matrix rows for auth/users routes pass (401/403/405/422 as D-070/D-083).
- [ ] App runs as `geo_app`; history UPDATE refused at runtime (test).
- [ ] No secret, password or hash in Git or logs; error responses carry message keys (AR/EN) not raw errors.
- [ ] Bilingual (message keys exist in ar.json/en.json) · Permissions · Traceable.
