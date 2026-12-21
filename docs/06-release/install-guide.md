# GeoAssets: install guide

Arabic version: [install-guide-ar.md](install-guide-ar.md).

No Docker on the server (for example a Windows Server)? Use the native path instead: [deployment-windows-native.md](deployment-windows-native.md) (D-099, approved).

Status: Tested on a clean clone 2026-12-13 (Windows 11, Docker Desktop 29, Compose v5; first install about 3 minutes). The Arabic version and the one-page restore sheet (US-051 AC5) are Phase 06 work.

GeoAssets runs on one machine in the office. One command starts four containers: `db` (PostgreSQL + PostGIS), `app` (the server), `caddy` (HTTPS and the web pages) and `backup` (nightly backup). Nothing is sent to anyone outside, except the map pictures and boundary lines, which come from Esri and the BO's map server over the internet (NFR-008).

## Quick start: one command (Windows)

From the project folder in PowerShell, with Docker Desktop installed:

| Command | What it does |
|---|---|
| `.\start.ps1` | Starts everything and prints the address (`https://localhost`). First run: makes `app\.env` with random passwords if it is missing, builds the images, starts the four services and waits until they are healthy, asks for the first administrator (section 4) and applies migrations (including loading the bundled Kingdom boundary). Later runs take seconds and keep all data. Add `-SiteAddress "geoassets.office.local, 192.168.1.50"` for phones and other PCs. |
| `.\drop.ps1` | Removes everything `start.ps1` made: containers, images, and the volumes with the database, photos, backups kept in Docker and the HTTPS certificate authority. **This deletes all data and cannot be undone.** It asks you to type `DROP` (`-Force` skips the question). A backup folder set in `BACKUP_DIR` and `app\.env` are kept. |

The scripts use their own Docker project, `geoassets-stack` (database on host port 5434), so they never touch a development database. If PowerShell refuses to run scripts, run once: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. Tested 2026-12-15: first start 202 s, second start 6 s, HTTPS login, map and 433 districts OK, drop left nothing behind. The sections below are the same steps done by hand (and for Linux).

## 1. What you need

- A Windows machine that stays on, with a fixed LAN address (ask IT for a DHCP reservation, for example `192.168.1.50`) and, if possible, an internal name such as `geoassets.office.local`. Avoid names ending in `.local` if Android phones are used; a name that ends in `.lan` or your office domain is safer.
- Docker Desktop, running.
- The release package `geoassets-2.0.0.zip`: unzip it, for example to `D:\GeoAssets`, and work in its `app` folder. (If you use `git clone` on Windows instead, keep the file `.gitattributes`: without it Git gives the `.sh` scripts Windows line endings and the `app` and `backup` containers fail to start with `set: Illegal option -` or `bad interpreter`.)
- Node.js 24 is **not** needed to run the system. It is needed only for the optional test-data seed (section 9).

Nothing is installed system-wide by these steps.

## 2. Settings (secrets)

In the `app` folder:

```bash
cp .env.example .env     # PowerShell: copy .env.example .env
```

Open `.env` in a text editor and set:

| Setting | Value |
|---|---|
| `POSTGRES_PASSWORD` | A long random value (24 or more letters and digits, no spaces, no `@ : / # ?`). Example: `openssl rand -hex 24`, or any password generator. |
| `DATABASE_URL` | Only used on this machine for tools; use the same password: `postgres://geo:<password>@127.0.0.1:5433/geoassets` (change `5433` if you set `DB_HOST_PORT`). |
| `APP_DB_PASSWORD` | Another long random value (the password of the database role the server uses). |
| `SITE_ADDRESS` | The name and the fixed address people will type, comma separated: `geoassets.office.local, 192.168.1.50`. The certificate is made for exactly these. Leave it out to use `localhost` (this machine only). |
| `BACKUP_DIR` | Folder for the backups, with forward slashes: `D:/GeoAssets-backup`. The folder must exist. Without it the backups stay in a Docker volume (not safe if the disk fails). |
| `BACKUP_TIME`, `BACKUP_KEEP` | Time of the nightly backup in Riyadh time (default `02:00`) and the number of backups kept (default `7`). |

`.env` is git-ignored. Never copy it into Git, e-mail or chat.

## 3. Start

From the `app/docker` folder:

```bash
docker compose --env-file ../.env up -d --build
docker compose --env-file ../.env ps
```

The first build takes about 3 minutes (it downloads the images and builds the web pages). Wait until all four services show `healthy` (`caddy` may need another 10 seconds). The database tables are created automatically when the server starts.

Check it: open `https://<SITE_ADDRESS>/api/health` on this machine (add `:<HTTPS_PORT>` if you changed the port). It must show `{"ok":true,"db":true}`. The browser warns about the certificate until you trust it (section 5).

Ports: 443 and 80 (80 only redirects to 443) are open to the office network. The database is published on `127.0.0.1:5433` only, so it is not reachable from other machines. The server container has no published port at all.

Windows Firewall: allow inbound TCP 443 and 80 on the **Private** network profile only.

Stop and start later: `docker compose --env-file ../.env stop` and `... start`. The containers also restart by themselves after a reboot when Docker Desktop starts.

## 4. First administrator, Kingdom boundary, and recovery

```bash
docker compose --env-file ../.env exec -e ADMIN_USERNAME=admin -e ADMIN_FULL_NAME="System Administrator" -e ADMIN_PASSWORD="<a strong password>" app npm run user:create-admin
docker compose --env-file ../.env exec app npm run db:migrate
```

Release 2.0.0 bundles the Kingdom of Saudi Arabia boundary inside the app (`app/data/boundary/saudi-arabia-adm0.geojson`). Running `npm run db:migrate` (also run automatically on server start) applies all schema migrations and loads the Kingdom boundary when missing or updated. To explicitly reload or verify the boundary only, run:

```bash
docker compose --env-file ../.env exec app npm run db:load-country
```

No internet access is needed for boundary checks. Only Esri base-map tiles still require internet access on client devices.

**Operations commands (2.0.0):**
- **Administrator password recovery** (when locked out of the last admin account):
  `docker compose --env-file ../.env exec app npm run reset-admin -- --username admin --generate`
  Sets a temporary strong password, unlocks the account, revokes active sessions, and requires a password change at the next sign-in (`must_change_password = true`).
- **Orphan photo sweep** (also runs automatically at server start and every 24 h):
  `docker compose --env-file ../.env exec app npm run photos:sweep`
  Deletes unreferenced photo and temp files older than 1 hour and reports any DB rows whose file is missing on disk.

The line `../.env not found. Continuing without it.` printed by these commands is harmless. Then open `https://<SITE_ADDRESS>` and log in. Create the other users in the Users page.

## 5. Trust the HTTPS certificate (phones and PCs)

Phones allow GPS and the camera only on a **trusted** HTTPS address. Caddy makes its own certificate authority (CA). Install its public root certificate once on each device.

1. Copy the root certificate to a normal folder (from `app/docker`):

   ```bash
   docker compose --env-file ../.env cp caddy:/data/caddy/pki/authorities/local/root.crt ./geoassets-root.crt
   ```

   This file is public and safe to send by e-mail or message. The `root.key` next to it is secret and never leaves the machine.
2. **iPhone:** open the file, then Settings, "Profile Downloaded", Install. Then Settings, General, About, Certificate Trust Settings, switch **on** full trust for "Caddy Local Authority". Both steps are needed.
3. **Android (Chrome):** Settings, Security, More security settings, Encryption and credentials, Install a certificate, **CA certificate**, choose the file.
4. **Windows PCs** that open the app by its address: double-click the file, Install Certificate, Local Machine, "Trusted Root Certification Authorities". (The machine itself works with `https://localhost` after this too.)
5. On the phone open `https://<SITE_ADDRESS>`: the padlock must show without a warning. Allow location when the app asks.

If the BO's IT already has a company certificate authority that the phones trust, use that instead: replace `tls internal` in `app/docker/Caddyfile` with `tls <cert.pem> <key.pem>` (files mounted into the caddy container) and skip this section.

The root certificate is valid for about 10 years and the server certificate renews itself. Keep the `caddy-data` Docker volume: if it is deleted, a new CA is made and every phone needs the new file.

## 6. Backup

The `backup` container makes a backup every night at `BACKUP_TIME` (Riyadh time). Each backup is a folder in `BACKUP_DIR` named `geoassets-YYYYMMDD-HHMMSS` with:

- `db.dump`: the whole database (users, categories, assets, history, boundaries);
- `photos.tar`: every photo file.

The newest `BACKUP_KEEP` (7) folders are kept; older ones are deleted after each successful backup. If a backup fails (folder missing, disk full) the reason is written, with the time, to the container log and the next night is tried again:

```bash
docker compose --env-file ../.env logs backup
```

Make a backup right now: `docker compose --env-file ../.env exec backup backup.sh now`.

Copy `BACKUP_DIR` to another disk or machine regularly: a backup on the same disk does not survive a disk failure.

## 7. Restore

Use this on the same machine after a problem, or on a clean machine after sections 1 to 3 (the clean machine must have been started once so that the database role exists).

1. Find the backup folder name: look in `BACKUP_DIR`, for example `geoassets-20261212-020000`. On a clean machine copy the folders you saved into the new `BACKUP_DIR` first.
2. Stop the server and the web front:

   ```bash
   docker compose --env-file ../.env stop caddy app
   ```
3. Restore (this **replaces** the database and the photos with the backup):

   ```bash
   docker compose --env-file ../.env exec backup restore.sh geoassets-20261212-020000
   ```
4. Start again: `docker compose --env-file ../.env start app caddy`. Log in and check the assets and a photo.

To only **test** a backup without touching live data, give a scratch database name: `restore.sh geoassets-20261212-020000 geoassets_restore`, count the rows with `docker compose --env-file ../.env exec db psql -U geo -d geoassets_restore -c "select count(*) from asset"`, and drop it: `... psql -U geo -d postgres -c "drop database geoassets_restore"`.

## 8. Update to a new version

1. Take a backup (section 6) and keep the old `app` folder.
2. Replace the `app` folder with the new one (keep your `.env`).
3. From `app/docker`: `docker compose --env-file ../.env up -d --build`. Database changes are applied automatically when the server starts. Data, photos and the certificate authority stay in their Docker volumes.

## 9. Test data (not for the live system)

`tools/seed/seed-10k.mjs` adds 10,000 sample assets (names `SEED10K-00001` and so on, no photos) spread over the districts of the Eastern Province, for speed tests. Needs Node.js 24, `npm install` in `app`, the boundaries loaded and one administrator. From `app`:

```bash
npm run seed:10k          # adds them (running it again replaces the earlier seed)
npm run seed:10k:remove   # removes every SEED10K-* asset and its history
```

It reads `DATABASE_URL` from `app/.env` (the database port on this machine). Do not run it on the live data.

## 10. Troubleshooting

| Problem | Check |
|---|---|
| `docker compose` says `set POSTGRES_PASSWORD in app/.env` | You forgot `--env-file ../.env`, or `.env` is missing. |
| A service is not `healthy` | `docker compose --env-file ../.env logs <service>` (`db`, `app`, `caddy`, `backup`). |
| Phone says the connection is not private | The certificate is not trusted (section 5), or the address typed is not in `SITE_ADDRESS`. |
| Port 80 or 443 already in use | Another program uses it. Stop it, or set `HTTP_PORT` and `HTTPS_PORT` in `.env` (then the address needs the port, for example `https://192.168.1.50:8443`, and the HTTP redirect will not work). |
| Map shows no pictures | The machine and the phones need internet for the Esri base map. |
