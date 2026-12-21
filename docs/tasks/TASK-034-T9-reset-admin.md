# TASK-034-T9: Administrator recovery command and forced password change (V2-T9)

| Field | Value |
|---|---|
| Phase | 04 (correction cycle) |
| Assignee | FDE (Antigravity) |
| Branch | `release/2.0.0` |
| Depends on | V2-T8 |
| Specification | `docs/03-engineering/v2/task-specifications-v2.md` section V2-T9; `project-specification.md` section 7 (recovery + `must_change_password`) |
| Status | AI REVIEWED – ACCEPTED 2026-12-21 (not an approval) |

## Goal
Build `npm run reset-admin -- <username> [--generate]` (hidden password prompt twice or generated 20-char password shown once; rejects non-admin/unknown/weak with exit code 1; in one transaction sets hash, clears lockout/throttle, deletes all sessions, sets `must_change_password = true`, emits one `admin_recovery` log line with no secrets). Include minimal end-to-end `must_change_password` enforcement (Option A): `POST /api/auth/change-password`, `requireSession` gate, and `ChangePasswordPage`.

## Acceptance checklist
- [x] Locked admin can log in after `reset-admin`; old sessions rejected with 401
- [x] Unknown or viewer username → exit 1 with message and failure log line
- [x] Weak password → exit 1; no password/hash/session id in stdout/stderr/logs
- [x] `must_change_password` blocks non-auth API routes with 403 until changed via `POST /api/auth/change-password`
- [x] Lint, build, targeted tests (`reset-admin`, `auth`, `permission-matrix`, `logging`, web `change-password`, `i18n`) pass
- [x] Handoff `docs/handoffs/HO-034-developer-to-lead.md`, status SUBMITTED

## Review notes
Lead, 2026-12-21: **AI REVIEWED – ACCEPTED (not an approval).** Lint, build, server (95/95), and web (17/17) clean; real CLI `--generate` verified. Rework: fixed TS type-predicate narrowing in `recovery.ts` and updated 3 `auth.test.ts` assertions for `must_change_password`.
