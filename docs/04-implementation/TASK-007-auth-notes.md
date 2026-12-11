# TASK-007 implementation notes: auth, sessions, users API

## Layout (`app/server/src/`)

| File | Purpose |
|---|---|
| `config.ts` | Env only. Adds `appDatabaseUrl` (same host and database as `DATABASE_URL`, user `geo_app`, password `APP_DB_PASSWORD`) and the time limits (`SESSION_MAX_HOURS`, `SESSION_IDLE_MINUTES`, `LOCKOUT_MINUTES`, `LOCKOUT_ATTEMPTS`). |
| `migrate.ts` | After the migrations, if `APP_DB_PASSWORD` is given, runs `ALTER ROLE geo_app LOGIN PASSWORD '...'` (quoted by the server with `format('%L')`). `db:migrate` and `db:reset:test` pass it. |
| `core/errors.ts` | `AppError`, error handler (`{ code, message, field?, params?, errors? }`), 404 and 405 (with `Allow`). |
| `core/origin.ts` | Origin check on POST/PUT/PATCH/DELETE (D-083). |
| `core/session.ts` | `SessionStore` (PostgreSQL), cookie helpers, `requireSession` and `requireRole(...)` guards. |
| `core/password.ts` | argon2id hash and verify, password rule. |
| `core/messages.ts`, `core/messages/ar.json`, `en.json` | Server message text, identical keys (tested). |
| `modules/auth/routes.ts` | login, logout, me, language. Lockout counter. |
| `modules/users/{rules,service,routes,bootstrap}.ts` | Admin users API and the first-admin parser. |
| `cli/create-admin.ts` | `npm run user:create-admin`. |
| `migrations/002_login_throttle.sql` | Failed-login counter per lower-case username. |

## Decisions made in this task

- **Session.** The cookie `ga_sid` holds 32 random bytes (base64url). The `session` table stores only its SHA-256. Every request does one `UPDATE ... RETURNING` that checks 8 h absolute, 60 min idle and `active`, and moves `last_seen_at`; no row means 401 and the stale row is deleted. Role and language are read from `app_user` on every request, so a role change applies at the next request (FR-007).
- **Cookie.** `HttpOnly`, `SameSite=Lax`, `Path=/`, `Max-Age` = absolute limit, `Secure` when the request protocol is https (`trustProxy` is on, so Caddy's `X-Forwarded-Proto` is honoured).
- **Origin check.** The `Origin` host must equal the `Host` header; the scheme is ignored (Caddy terminates TLS). It runs before authentication.
- **Lockout.** Table `login_throttle(username, failed, locked_until)`, one row per lower-case username whether or not the account exists (US-008 AC5). The 5th wrong attempt answers `401 msg.login_failed`; the next attempt answers `429 msg.account_locked` until `locked_until`. After the lock ends, the count starts again at 1. A correct login and an admin reset delete the row. `app_user.failed_logins` and `locked_until` are not used.
- **Status codes not fixed by D-070.** Wrong login 401, locked 429, unknown id 404 `msg.user_not_found`, malformed JSON 400, field errors and last-admin 422.
- **Users API.** `GET/POST /api/users`, `PUT /api/users/:id` (role, active, geofence_on, districts; username and full_name are read-only and ignored), `POST /api/users/:id/password`. Field names are snake_case as in the test cases. One advisory lock (`USER_CHANGE_LOCK`) serialises user changes so two admins cannot remove each other (D-042). Districts are `boundary.id` values with `layer = 'district'`; they exist only while geofencing is on.
- **Password rule.** At least 8 characters, a letter (`\p{L}`) and a digit (`\p{Nd}`), at most 200 characters (input size guard, not a business rule).
- **Hashing.** argon2id, 19 MiB, 2 passes (OWASP minimum).
- **No secret in logs.** Fastify's default logger does not log bodies or cookies; `no-secrets-in-logs.test.ts` proves it for login, create, reset and a 500.

## Running

```
cd app
npm run db:migrate                      # applies 002 and sets the geo_app password from APP_DB_PASSWORD
ADMIN_USERNAME=admin ADMIN_PASSWORD='...' npm run user:create-admin
npm run dev:server
```

Test users in the test database all start with `t_`; tests delete only those. Tests that need "the only active admin" deactivate the other admins in the test database.
