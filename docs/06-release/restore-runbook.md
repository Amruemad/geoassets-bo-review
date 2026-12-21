# Backup, restore drill and rollback (runbook)

Status: SUBMITTED (Developer, 2026-12-20). Written for the correction release 2.0.0. It matches `app/scripts/safety-net.mjs` and `app/scripts/safety/`.

**Rule:** no migration that deletes or converts data runs before a backup has been taken and the restore drill printed `PASS`.

## What you need
Docker Desktop running, the stack's database container up (default compose project `geoassets`; use `--project geoassets-stack` for the one-command stack), Node 24, and `app/.env` (never share or commit it). Run every command from the `app` folder.

## 1. Take a backup
```
npm run backup
```
It builds the small backup image if needed, runs the existing `backup.sh now` (database dump in `db.dump`, all photos in `photos.tar`) and then writes `SHA256SUMS` for both files and checks it. The last line shows the folder, for example `BACKUP_FOLDER=geoassets-20261220-164224`.

Defaults: photos are read from `app/data/photos`, backups go to `app/data/backups` (both ignored by Git). Other places: `--photos <folder or Docker volume>` and `--backups <folder>`. For the one-command stack: `npm run backup -- --project geoassets-stack --photos geoassets-stack_photos --backups geoassets-stack_backups` (a name without a slash is a Docker volume). The nightly backup service keeps the newest 7 folders and does not write `SHA256SUMS`; use this command before a migration.

## 2. Run the restore drill
```
npm run restore-drill
```
It restores the **latest** backup into a scratch database `geoassets_drill` (the live database and live photos are never changed), unpacks the photos into a scratch folder, checks `SHA256SUMS`, and compares with the source: row counts for `app_user`, `category`, `asset`, `asset_photo`, `boundary`, `session` (`asset_history` was dropped in release 2.0.0 migration `007_contract_drops.sql`), plus the number and checksum of every photo file. It then drops the scratch database and prints `PASS` (exit code 0) or `FAIL` with the differences (exit code 1). Do not continue if it prints `FAIL`.

Proof that it can fail: `npm run restore-drill -- --simulate-loss` removes one `asset_photo` row from the scratch copy first and must print `FAIL`. Use it only as a test of the drill. Take the backup and run the drill with the same project: the comparison is against the live data, so a change made between the two steps shows up as a difference (stop the app first when you can).

## 3. Roll back
1. Stop the app (`docker compose -p geoassets -f app/docker/compose.yml stop app caddy`, or stop the Windows services). Keep the database container running.
2. Restore the dump and the photos:
   `node scripts/safety-net.mjs restore <backup-folder-name> --confirm`
   This **replaces** the live database and the live photo folder with the backup (it uses `restore.sh`).
3. Start the previous release (its code and image), then check that you can sign in and see the assets.
4. Write down what happened and why.

## 4. Photo sweep safety guard
`runPhotoSweep` (runs at server start and every 24 hours) skips deletion and logs a `photo_sweep_skipped` warning if `asset_photo` has `0` rows while photo files exist on disk. Override manually only when intentionally emptying an orphan folder: `npm run photos:sweep -- --force`.

## 5. Where backups live and copying them off the machine
Backups are folders `geoassets-YYYYMMDD-HHMMSS` in `app/data/backups` (or in the folder or volume given with `--backups`; the nightly service uses `BACKUP_DIR` or the Docker volume `backups`). They sit on the same machine as the data, so they do not protect against a lost disk or machine. **After every backup that matters, copy the folder to another machine or drive.** Backups contain personal data (user names) and the photos: keep them private.
