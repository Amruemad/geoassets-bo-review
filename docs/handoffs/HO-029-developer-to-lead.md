# HO-029: Developer to Lead — TASK-034-T4 (History/deleted removal + logging)

| Field | Value |
|---|---|
| Task | [TASK-034-T4-history-logging.md](../tasks/TASK-034-T4-history-logging.md) |
| Status | SUBMITTED |
| Start | 2026-12-21 10:29:59 |
| End | 2026-12-21 10:37:11 (~7 min 12 s) |
| Branch | `release/2.0.0` |

## Summary
- Removed `app/server/src/modules/history/` (`routes.ts`, `write.ts`), all `recordHistory` calls, `listDeleted`, `GET /api/assets/deleted`, `POST /api/assets/:id/restore`, and `GET /api/assets/:id/history`.
- Deleted assets and their photos now return `404` for everyone (including administrators). Soft delete (`deleteAsset`) stays.
- Database table `asset_history` is untouched (dropped in V2-T10).
- Removed web pages `ChangeHistory.tsx` and `DeletedAssets.tsx`, routes, nav items, history links, restore dialog, unused CSS, and 24 unused i18n keys (both `ar.json` and `en.json` kept in parity). Updated `asset.delete_body` and `user.deactivate_body` copy.
- Added `app/server/src/core/securityLog.ts` and structured Pino JSON request logging in `app/server/src/app.ts` (`requestId`, `time`, `method`, `path`, `status`, `durationMs`, `userId`, `role`) with redaction of `authorization`, `cookie`, and `set-cookie`. Emits `login_success`, `login_failure`, `lockout`, `user_created`, `role_changed`, `user_deactivated`, `password_reset`, `unauthorized`, and `forbidden`.

## Deleted tests
- `app/server/test/history-role.test.ts`
- `app/web/test/history.test.tsx`
- `app/web/test/deleted.test.tsx`

## Verification
- `git grep -ri "recordHistory\|listDeleted\|asset_history\|/history\|restore" app/server/src app/web/src` → 0 matches.
- `npm run lint` → passed.
- `npm run build` (`shared`, `server`, `web`) → passed.
- Server targeted tests (9 files: `logging`, `no-secrets-in-logs`, `permission-matrix`, `assets-access`, `assets-create`, `assets-edit`, `auth`, `lockout`, `users`) → 242/242 passed.
- Web targeted tests (4 files: `assetDetails`, `guard`, `permissions`, `i18n`) → 46/46 passed.

## Notes
- Anonymous `GET /api/assets/deleted` matches `GET /api/assets/:id`, so `requireSession` returns `401` before `parseRef` (no route existence leak); signed-in users get `404`.
- Fastify 5.6 emits a deprecation notice for `disableRequestLogging` (to be replaced by `logController` in Fastify 6).
- `Created by` / `Last edited by` display left for V2-T5 as instructed.
