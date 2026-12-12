# Clean-install test (TASK-021), 2026-12-13

Method: fresh `git clone` of HEAD into a scratch folder, compose project `geoassets-clean`, ports 8080 / 8443 / 5434, new random secrets, install guide followed section by section. Windows 11, Docker Desktop 29.

| Guide section | Result | Time |
|---|---|---|
| 2 Settings | `.env` made from the template; ports and secrets set | 1 s |
| 3 Start | First attempt FAILED (issue 1). After the fix: four services healthy; `/api/health` gave `{"ok":true,"db":true}`; HTTP redirects to HTTPS | 138 s first build, 9 s start after the fix |
| 4 First admin and boundaries | Admin created; boundaries loaded (12 provinces, 23 municipalities, 13 sub-municipalities, 433 of 439 districts, 4 skipped without a code, 2 merged) | 1 s and 10 s |
| 5 Certificate | `root.crt` copied out (Caddy Local Authority, valid to 2036) | 1 s |
| 6 Backup now | `geoassets-<stamp>` with `db.dump` and `photos.tar` (3.1 MB) | 1 s |
| 7 Restore test to a scratch DB | Restored to `geoassets_restore`: 1 asset, 481 boundaries, 1 user; database dropped | 1 s |

Browser check (Playwright, https://localhost:8443, English, 1366 px): admin login; map loads; Districts layer on and drawn; asset added with a photo (saved, 1 photo row); dashboard shows 1 asset, 100% Good condition. Screenshots: `01-map-districts-on.png`, `02-add-asset-form.png`, `03-dashboard.png`. No page errors.

## Issues found and fixes

1. **Install broke on a Windows clone (defect).** With `core.autocrlf=true` the `.sh` files were checked out with CRLF: `app` crashed with `set: Illegal option -` and `backup` with `/bin/sh^M: bad interpreter`. Fix: new `.gitattributes` (`*.sh text eol=lf`), verified by re-checkout and a clean start. The release zip (from `git archive`) was already LF. Guide: note added in section 1.
2. Guide: `DATABASE_URL` port must follow `DB_HOST_PORT`; health URL needs `:<HTTPS_PORT>` when changed; harmless `../.env not found` lines and the expected 4 skipped districts explained; PowerShell `copy` alternative; `openssl` not assumed; package (zip) named as the thing to install; "DRAFT" status replaced.

Teardown: stack, volumes, network, three images, clone and scratch files removed. The dev DB (`geoassets-db-1`), ports 3100 / 5173 and the `geoassets-pkg-*` containers were not touched.
