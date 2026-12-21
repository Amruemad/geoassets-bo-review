# TASK-034-T4: Remove history and deleted view; add logging (V2-T4)

| Field | Value |
|---|---|
| Phase | 04 (correction cycle) |
| Assignee | developer (model: sonnet) |
| Branch | `release/2.0.0` (checked out; do **not** commit, push or switch branches; the Lead commits) |
| Depends on | V2-T3 (done and committed) |
| Specification | `docs/03-engineering/v2/task-specifications-v2.md` section V2-T4; `project-specification.md` sections 4 and 7 (technical and security logging); `feature-design-v2.md` F2 (logging not in F2; see section 7); skills `role-permissions`, `test-driven-development` |
| Status | AI REVIEWED – ACCEPTED 2026-12-21 (not an approval) |
| Time | Record start and end clock times (`date`) in your handoff |

## Goal
Remove the change history and the deleted-assets view (code only; the table `asset_history` stays until V2-T10), and add structured technical and security logging.

## Work
1. **Test first** where behaviour is new (logging); then remove.
2. **Remove history:** delete `server/src/modules/history/` (routes, write), every `recordHistory` call (create, edit, delete) and its imports, the `/api/assets/:id/history` route. Keep soft delete. **Remove the deleted view:** `listDeleted`, restore (`POST /api/assets/:id/restore`), `GET /api/assets/deleted` and everything only they use. Asset details of a deleted asset return 404 for everyone (check what it does today; make it 404 even for an administrator). These routes now return 404 (route does not exist). Delete matrix rows of removed routes (the matrix test has a completeness check).
3. **Web:** delete page `history` (`ChangeHistory.tsx`) and the deleted-assets page, their routes in `App.tsx`, nav items, links (history link in `AssetDetails`, restore buttons), styles used only by them, `permissions.ts` entries, i18n keys in both languages (key parity test must pass), and their tests. Do not touch the display of Created by / Last edited by yet (T5).
4. **Logging:** the server already starts with `logger: true`. Make it the structured JSON log of project specification section 7: request id, time, method, path, status, duration, user id and role (add a hook/serializer; user id and role come from the session if present). Redact: `authorization`, `cookie`, `set-cookie` headers, request bodies are never logged, no password, no session id, no photo data in any log line (paths with ids are fine; if a session id could appear in a URL or message, redact). Security events, one JSON line each with an `event` field: `login_success`, `login_failure`, `lockout`, `user_created`, `role_changed`, `user_deactivated`, `password_reset`, plus `401` and `403` as `event: 'unauthorized'` / `'forbidden'` with the path and user id if known. Put the helper in `server/src/core/securityLog.ts` taking the Fastify logger. Never log the username typed in a failed login if it could be a password pasted by mistake? Decision: log the username (needed for lockout diagnosis) but never the password.
5. **Tests:** delete `history-role` and web `history`, `deleted` tests; add `logging.test.ts`: capture log output (pino destination stream passed through `buildApp` logger option, or a custom stream), assert that events are present (failed login produces one `login_failure` line; successful login `login_success`; lockout; user created; role change; deactivation; password reset; a 401 and a 403) and that the output of the whole run contains no password, no session cookie value and no `set-cookie`. Keep the existing `no-secrets-in-logs` test passing.
6. The dev server must still start: `npm run build` and a quick start check is enough (do not leave a server running).

## Rules
- Data stays: `asset_history` table untouched. No column drops.
- Do not run the whole suite. Run: lint, build, the logging test, `permission-matrix` test, `no-secrets-in-logs`, and the tests of every file you changed (server and web). Give counts.
- Node 24: put `C:\Users\Lenovo\AppData\Local\nvm\v24.24.0` first on PATH inside each command; never `nvm use`. Docker Desktop is running with the test database.
- Never print or commit a secret. No unrelated behaviour change.

## Acceptance checklist (the Lead reviews against this)
- [x] `grep -ri "recordHistory\|listDeleted\|asset_history\|/history\|restore" app/server/src app/web/src` shows nothing except the migration directory and (if any) a documented comment
- [x] Routes history, deleted, restore return 404; details of a deleted asset 404 for administrator and viewer (tests)
- [x] Logging test passes: events present, no secret in the output
- [x] Key parity passes; no dead nav item or link
- [x] Lint, build, targeted tests pass; counts given
- [x] Handoff `docs/handoffs/HO-029-developer-to-lead.md`, status SUBMITTED, with times, files changed, deleted tests, open questions

## Review notes
Lead, 2026-12-21: **AI REVIEWED – ACCEPTED (not an approval).** Lint and build clean; acceptance grep returned 0 hits in `server/src` and `web/src`; server targeted tests 242/242 (`logging`, `no-secrets-in-logs`, `permission-matrix`, `assets-access`, `assets-create`, `assets-edit`, `auth`, `lockout`, `users`); web targeted tests 46/46 (`assetDetails`, `guard`, `permissions`, `i18n`). Anonymous `GET /api/assets/deleted` hits `GET /api/assets/:id` auth guard and returns 401 (no route leak); signed-in users get 404 on all three removed routes and on deleted asset details/photos. `asset_history` table stays until V2-T10. Rework: 1 test assertion adjusted for anonymous `/api/assets/deleted` 401.
