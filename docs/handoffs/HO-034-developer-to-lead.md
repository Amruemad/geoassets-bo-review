# HO-034: Developer to Lead — TASK-034-T9 (reset-admin CLI + must_change_password)

| Field | Value |
|---|---|
| Task | [TASK-034-T9-reset-admin.md](../tasks/TASK-034-T9-reset-admin.md) |
| Status | SUBMITTED |
| Start | 2026-12-21 11:38:42 |
| End | 2026-12-21 11:42:14 (~3 min 32 s) |
| Branch | `release/2.0.0` |

## Summary
- Added `app/server/src/modules/users/recovery.ts` (`resetAdminPassword`, `generateRecoveryPassword`) and `app/server/src/cli/reset-admin.ts` (`npm run reset-admin -- <username> [--generate]`).
  - Never accepts passwords on the CLI; reads hidden prompt twice on TTY or generates a 20-char random password shown once.
  - Verifies account exists and `role === 'admin'`; exits 1 with failure log line otherwise.
  - In one transaction: updates argon2id hash, sets `must_change_password = true`, clears `failed_logins`/`locked_until`, deletes `login_throttle` row, deletes all user sessions, emits one secret-free JSON `admin_recovery` log line.
- Implemented Option A minimal `must_change_password` enforcement:
  - Added `must_change_password` to `SessionUser`, login, and `/api/auth/me`.
  - `requireSession` blocks non-auth endpoints with 403 `msg.password_change_required` when true.
  - Added `POST /api/auth/change-password` (verifies current password, validates new password, clears flag, revokes other sessions, logs `password_reset`).
  - Added `app/web/src/pages/ChangePassword.tsx` gate rendered by `Shell.tsx`, plus AR/EN i18n keys.

## Verification
- `npm run lint` & `npm run build` (`shared`, `server`, `web`) → passed (after fixing type-predicate narrowing in `recovery.ts`).
- Server targeted tests (5 files: `reset-admin`, `auth`, `permission-matrix`, `logging`, `no-secrets-in-logs`) → 95/95 passed (incl. real CLI `--generate` test).
- Web targeted tests (3 files: `change-password`, `i18n`, `guard`) → 17/17 passed.
