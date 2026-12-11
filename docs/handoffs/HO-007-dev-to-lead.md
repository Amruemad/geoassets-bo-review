# HO-007 · Developer to Lead · TASK-007 (auth, sessions, users admin API, permission guard)

From: Developer   To: Lead   Ref: TASK-007
Type: Handoff   Status: SUBMITTED   Date: 2026-12-11
Nothing is committed.

## What changed

| Path | What |
|---|---|
| `app/server/src/config.ts` | `appDatabaseUrl` (user `geo_app`, password `APP_DB_PASSWORD`), time limits from env (`SESSION_MAX_HOURS`, `SESSION_IDLE_MINUTES`, `LOCKOUT_MINUTES`, `LOCKOUT_ATTEMPTS`). |
| `app/server/src/migrate.ts`, `cli/migrate.ts`, `db-reset.ts`, `test/global-setup.ts` | D-086: `ALTER ROLE geo_app LOGIN PASSWORD` after the migrations. |
| `app/server/migrations/002_login_throttle.sql` | Failed-login counter per lower-case username. |
| `app/server/src/core/` | `errors.ts` (error mapping, 404, 405), `origin.ts`, `session.ts` (store, cookie, `requireSession`, `requireRole`), `password.ts` (argon2id), `db.ts`, `messages.ts` + `messages/ar.json` + `en.json`. |
| `app/server/src/modules/auth/routes.ts` | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/me/language`. |
| `app/server/src/modules/users/` | `GET/POST /api/users`, `PUT /api/users/:id`, `POST /api/users/:id/password`; rules, service, bootstrap parser. |
| `app/server/src/cli/create-admin.ts` | `npm run user:create-admin`. |
| `app/server/src/app.ts`, `server.ts` | Route registration; the server pool uses `appDatabaseUrl`. |
| `app/.env.example`, `app/README.md` | `APP_DB_PASSWORD`, optional limits, first-admin steps. |
| `app/package.json`, `app/server/package.json`, lock file | Script `user:create-admin`; new dependencies `argon2` and `@fastify/cookie`. (The `db:load-boundaries` lines in the same files are TASK-008a's.) |
| `app/server/test/` | `config`, `app-role`, `auth`, `lockout`, `users`, `permissions`, `messages`, `create-admin`, `no-secrets-in-logs` tests and `helpers.ts`. |
| `docs/04-implementation/TASK-007-auth-notes.md` | Design notes. |
| `docs/team/team-board.md` | TB-032. |
| `app/.env`, `app/.env.test` (git-ignored, local) | Added a generated `APP_DB_PASSWORD`. |

## How to run

```
cd app
npm run db:migrate                                   # applies 002, sets the geo_app password
ADMIN_USERNAME=admin ADMIN_PASSWORD='...' npm run user:create-admin
npm run dev:server
npm test && npm run lint && npm run build
```

## Results (from `app/`, 2026-12-11)

| Command | Result |
|---|---|
| `npm test` | exit 0. shared 15/15 (3 files). **server 237/237 (17 files)**. web 70/70 (2 files). The server count includes TASK-008a's `boundaries-*` tests (19), which passed in the same run. |
| `npm run lint` | `eslint .` exit 0. |
| `npm run build` | exit 0 (`tsc --noEmit` for shared, server, web; `vite build` 71 modules). |
| Real server | `npm run db:migrate` applied `002_login_throttle.sql` on the development database. The server started as `geo_app` on port 3055: `GET /api/health` `{"ok":true,"db":true}`; login for an unknown user `401 msg.login_failed` in Arabic; `PATCH /api/users/1` `405` with `Allow: PUT`; login without Origin `403`. Stopped afterwards (PID 2900, started by me). |
| Mutation checks | Removing the Origin hook, the admin role on the users routes, `found.active` at login, `u.active` in the session query, the session delete on deactivation, the throttle delete on reset, the idle limit, and the advisory lock each made at least one test fail (two gaps found this way were closed with new tests). |

## AC to test mapping (server-side ACs)

Test files are in `app/server/test/`. "Matrix" = `permissions.test.ts`, one test per role (admin, data_entry, viewer, logged out) for each route.

| Story / AC | Test |
|---|---|
| US-001 AC1 (role returned) | `auth`: "AC1: an active user logs in…", "the role comes back for admin and viewer too". The menu itself is UI (TASK-010). |
| US-001 AC2, AC3, AC4 | `auth`: "AC2 wrong password", "AC3 unknown username gets the same status and body", "AC4 deactivated user". Also: missing or non-text credentials, Accept-Language, any case in the username (D-082). |
| US-001 AC5, AC7 | UI (TASK-010). |
| US-001 AC6, AC6b (8 h, 60 min) | `auth`: "AC6 absolute limit" (479 min ok, 481 min 401 even if active), "AC6b idle 59 / 61", "each request moves the idle clock", "limits come from the configuration". The form keeping its values is UI. |
| US-002 AC1, AC2 | `auth`: "logout ends the session on the server, the old cookie no longer works", "logout without a session is 401". AC3 is UI. |
| US-003 AC1, AC2 | Need the assets routes (TASK-009). The guard is proven by the matrix for the users routes. |
| US-003 AC3 | Matrix `GET /users`; "de1 and viewer1 get 403 on the users endpoints". Dashboard, history, deleted-assets endpoints come with their tasks. |
| US-003 AC5 | Matrix, logged-out column for every auth and users route. |
| US-003 AC7 | `permissions`: "after the admin changes de1 to Viewer, the next call by de1 is 403". |
| US-003 AC8 | `auth`: "saves the language for the user and later refusals use it" (English then Arabic). |
| US-004 AC1 | `users`: "AC1 creates the user… can log in". |
| US-004 AC2 | "AC2 a username that differs only in case is refused" (422 `msg.username_taken`, nothing created). |
| US-004 AC3 | 9 username cases (2, 3, 30, 31 characters, space, `-`, Arabic, dots). |
| US-004 AC4 | 5 password cases (7, 8 no digit, digits only, 8 ok, Arabic letters ok). |
| US-004 AC5 | "AC5 empty or unknown role gives msg.required". |
| US-004 AC7 | "AC7 full name with markup is returned as literal text" (the server stores and returns it unchanged). |
| US-004 AC8 | Matrix `POST /users`. AC6, AC9 are UI. |
| US-005 AC1 | "AC1 the list shows the new role and the next write is 403". |
| US-005 AC2 | "AC2 … geofencing off and districts cleared; back to Data Entry stays off". |
| US-005 AC3 | "AC3 last active admin cannot be demoted", "a deactivated admin does not count", concurrency test (lock held, update waits). |
| US-005 AC4 | Matrix `PUT /users/:id (role)`. |
| US-006 AC1, AC2, AC3 | `users`: "AC1 new password works, old does not", "AC2 6 characters refused", "AC3 a reset ends every session". |
| US-006 AC4 | Matrix `POST /users/:id/password`; "password reset by a non-admin does not change the password". |
| US-007 AC1, AC2, AC3 | "AC1/AC2 deactivating … ends open sessions", "defence in depth", "AC3 reactivating". |
| US-007 AC4 | "AC4 the last active admin cannot be deactivated". |
| US-007 AC5 | The audit join to the user is in TASK-009 (users are never deleted: "no DELETE route", 405). |
| US-007 AC6 | Matrix `PUT /users/:id (active false / true)`. |
| US-008 AC1 | `lockout`: "AC1 4 wrong then correct, counter resets". |
| US-008 AC2 | "AC2 5 wrong then correct is refused, in the UI language" (Arabic and English). |
| US-008 AC3 | "AC3 still locked 14 min after, works after 15 min 01 s" (clock moved in the database), "the lock is 15 minutes from the 5th failure". |
| US-008 AC4 | "AC4 an admin password reset clears the lock". |
| US-008 AC5 | "AC5 a username that does not exist is locked too, same status and body". |
| US-037 AC1…AC4, AC7 (server side) | `users` "US-037 geofencing settings": districts shown, `msg.select_district` for none or unknown ids, off clears, replace list, `msg.geofence_role_invalid` for admin or Viewer (TC-464, D-083), also in create and in a role change request. Matrix `PUT /users/:id (geofence)`. AC5, AC6, AC8 belong to TASK-008b, TASK-009 and the UI. |
| NFR-007 cookie (TC-403) | `auth`: HttpOnly, `SameSite=Lax`, `Secure` only with `X-Forwarded-Proto: https`; session id stored hashed. |
| NFR-007 no hash in replies (TC-404) | `auth`, `users`: reply bodies contain no `password`, `hash`, `salt` or `$argon2`. |
| NFR-007 hash | `users`: stored value matches `^\$argon2id\$`. |
| NFR-007 no secret in logs | `no-secrets-in-logs`. |
| D-083 / TC-467 Origin | `permissions`: foreign Origin on POST, PUT, PATCH, DELETE; missing; `null`; other port; look-alike hosts; own http and https origin; login and logout are checked; GET is not; Origin before 401. |
| D-070 405 / 404 / TC-470 | `permissions`: 8 method and path pairs give 405 with `Allow`; `/api/test/reset`, `/api/reset` give 404. |
| Q-057 / TC-469 | `config`: defaults 8 h, 60 min, 15 min, 5; env overrides; invalid values rejected. |
| D-086 | `app-role`: the app pool is `geo_app`, not superuser; INSERT on `asset_history` works, UPDATE and DELETE are refused; cannot read `schema_migrations`; the migration runner sets the password (also a password with quotes) and is idempotent. |
| First admin | `create-admin`: parser (args, env, defaults, no built-in values) and the real CLI (creates an argon2id admin, never prints the password, refuses a weak password and a taken username). |
| Bilingual | `messages`: identical keys in `ar.json` and `en.json`, no empty text, every key used by these stories exists, `{n}` is filled. |

## Acceptance checklist

| # | Line | Result |
|---|---|---|
| 1 | `npm test`, `npm run lint`, `npm run build` pass in `app/` | **PASS** (above) |
| 2 | Every server-side AC of US-001…US-008 has a passing test | **PASS** (table). The ACs that need other tasks' routes are listed: US-003 AC1, AC2 and the dashboard, history and deleted-assets calls of AC3 (TASK-009 and later), US-007 AC5 (TASK-009). |
| 3 | Permission-matrix rows for auth and users routes pass (401, 403, 405, 422 per D-070 and D-083) | **PASS**: TC-367…TC-376 (all 4 identities, 72 tests incl. 403 with nothing changed and the Arabic message), plus Origin, 405, 422. |
| 4 | App runs as `geo_app`; history UPDATE refused at runtime | **PASS** (`app-role`; `server.ts` and every test app use `appDatabaseUrl`). |
| 5 | No secret, password or hash in Git or logs; error responses carry message keys, not raw errors | **PASS**: scan of every modified or untracked non-ignored file for the real database and app passwords found nothing; log test; the 500 test shows `msg.server_error` without pool or connection text. |
| 6 | Bilingual (keys in ar.json and en.json) | **PASS, with a deviation** (see 3). |
| 7 | Permissions | **PASS**. The server is the authority: guards run before the body is read; role is read from the database on every request. |
| 8 | Traceable | **PASS**: FR-001, FR-002, FR-003, FR-005…FR-010, NFR-007, NFR-009, D-030, D-042, D-047, D-056, D-070, D-082, D-083, D-086. |

## Deviations from the brief (please review)

1. **Failed-login counter in a new table.** US-008 AC5 needs a counter for usernames that do not exist, so migration `002_login_throttle.sql` adds `login_throttle`. The columns `app_user.failed_logins` and `locked_until` from architecture section 5 are now unused (left in place, not dropped).
2. **Server messages live in `app/server/src/core/messages/ar.json` and `en.json`**, not in the web translation files, because `web/src/i18n/*` belong to the web side (TASK-006 and TASK-010). TASK-010 must add the same `msg.*` keys to the web files. Six keys are new and not in the glossary: `msg.unauthorized`, `msg.user_not_found`, `msg.bad_request`, `msg.method_not_allowed`, `msg.route_not_found`, `msg.server_error`. The Arabic wording is mine and needs the BA's review. `msg.geofence_role_invalid` uses the D-083 text.
3. **Status codes D-070 does not fix:** locked username 429, wrong login 401, unknown user 404, malformed JSON 400. Tell QA if you want others.
4. **Files outside the list in the brief:** `app/.env.example` and `app/README.md` (asked for or needed), `app/package.json` (script), `server/src/migrate.ts`, `db-reset.ts`, `cli/migrate.ts` and `test/global-setup.ts` (the D-086 password step), `server/src/server.ts`. `config.ts` was edited in place (it is not under `core/`). Shared with TASK-008a: both of us added scripts to the two `package.json` files; I re-read them before writing and kept their line.
5. **Test-first record.** The config, `app-role` (all six tests) and `create-admin` parser tests were seen red before the code. The auth, lockout, users and permissions tests were written first as files, but I ran them for the first time together with the implementation, so I did not capture a separate red run for each. I made up for it with the mutation checks above.
6. **`.env.test` keeps the production limits.** Time-based tests move the clock in the database and set the limits through `makeApp(overrides)`, so a shortened `.env.test` cannot change the results. QA's real-time TCs can shorten the env variables.
7. **Parallel work.** Another developer's tests ran against the same test database. My tests delete only `t_`-prefixed users. Tests of "the only active admin" deactivate other admins in the test database (no effect on TASK-008a).
8. **Password and username limits not in the stories:** password at most 200 characters, full name at most 100 (FR-005), login username input at most 100 characters (not stored when longer).

## Known limits

- `login_throttle` rows for guessed usernames are never purged (a few bytes each; a cleanup can follow).
- Argon2 makes the permission matrix slow (about 13 s) because each test creates four users.
- `PUT /api/users/:id` with `districts` while geofencing is off answers 422 `msg.bad_request`; the stories do not cover it.
- No audit entry for user changes: the history table is for assets (D-006).
- Only the unit-style Origin check exists; the browser form-POST part of TC-467 is for QA's E2E run.

## Team board

TB-032 posted. Before submitting I re-read `docs/team/team-board.md`: no entry addressed To: Developer or All is unanswered.
