# TASK-006 scaffold: implementation notes

| Field | Value |
|---|---|
| Task | TASK-006 (Phase 04) |
| Handoff | `docs/handoffs/HO-006-dev-to-lead.md` |
| Setup steps | `app/README.md` |

## Decisions taken while building (for the Lead to confirm)

1. **Arabic normalization in two places, one rule set.** `normalizeArabic()` in `app/shared` and the SQL function `ga_norm_ar()` in `001_init.sql` apply the same rules (digits, tatweel, tashkeel, alef forms, ta marbuta to ha, alef maksura to ya, trim). Category name uniqueness uses the SQL function. A test compares the two on sample strings. The bilingual-rtl search rules were applied in full, not only the subset in the brief.
2. **`normalizeDigits()` also converts the Arabic decimal separator `٫` to `.`** (D-025, geo-postgis).
3. **Test-database reset needs `NODE_ENV=test` in the shell.** The script does not set it, and `.env.test` does not contain it, so the guard cannot be passed by accident. The reset also refuses any database other than `geoassets_test`.
4. **Vitest is pinned to 3.2.** Vitest 4.1.x could not be installed: npm failed resolving its optional peer dependencies (`Cannot read properties of null (reading 'edgesOut')`).
5. **`.gitignore`:** `.env.*` also matched `.env.example`, so `!.env.example` was added. Both `app/.env` and `app/.env.test` stay ignored.
6. **Port binding:** the database is published on `127.0.0.1:5433` only, not on all interfaces.
7. **Compose secrets:** the `db` service reads `app/.env` with `env_file`, so the compose file holds no password and the brief's command works from the repository root.
8. **The app role:** `geo_app` is created `NOLOGIN` with the grants. See the open decision in the handoff.

## Not in this task (by design)

- No auth, users, categories API, assets API or boundary loader (TASK-007 to TASK-009).
- No ORM, no zod (not needed yet), no photo or Caddy code.
- The `app` and `caddy` compose services and the `backup` service are commented stubs (TASK-014).
