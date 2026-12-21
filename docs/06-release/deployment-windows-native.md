# GeoAssets: backup deployment plan for a Windows Server without Docker

| | |
|---|---|
| Owner | Technical Lead |
| Status | **APPROVED by the BO (D-099, 2026-12-15).** Scripts not yet run on a real Windows Server: run the go-live checklist (section 12) first |
| Release | 1.2.0 |
| Scripts | `app/scripts/windows/` (new; the Docker files are not changed) |
| Main path | still Docker: `start.ps1` and [install-guide.md](install-guide.md) |

## 1. Summary for the BO

Today GeoAssets runs as four Docker containers: the database (PostgreSQL 16 with PostGIS 3.4), the app (Node.js API),
the web front (Caddy: HTTPS and the built web pages) and the nightly backup. A Windows Server often cannot run these
containers (see section 2). This plan installs the same four parts directly on Windows instead:

| Docker container | Native Windows replacement | Starts on boot as |
|---|---|---|
| `db` (postgis/postgis:16-3.4) | PostgreSQL 16 + PostGIS 3.4 (official Windows installer) | Windows service `postgresql-x64-16` |
| `app` (node:24, `app-start.sh`) | Node.js 24 LTS running the same server code | Windows service `GeoAssets-API` (via NSSM) |
| `caddy` (caddy:2, `Caddyfile`) | Caddy 2 for Windows, same rules | Windows service `GeoAssets-Web` (via NSSM) |
| `backup` (`backup.sh`) | `backup.ps1`, same backup format | Scheduled task `GeoAssets-Backup` |

Same code, same database version, same HTTPS behaviour, same backup files: a backup made on one path restores on the
other. Two scripts do the install (`setup-database.ps1` once, `install-services.ps1` for install and every update);
two scripts do backup and restore.

**Not yet tried on a real Windows Server** (no server is available in this project). Before go-live, IT runs the
checklist in section 12 once on the target server.

## 2. Decision rule: Docker or native

Run on the target server:

```powershell
docker info --format '{{.OSType}}'
```

| Result | Path |
|---|---|
| `linux` (Docker Desktop, or Docker with Linux containers) | **Docker path**: `.\start.ps1` and [install-guide.md](install-guide.md). |
| `windows`, an error, or `docker` not found | **Native path**: this document. |

Why `linux` and not just "Docker is installed": the GeoAssets images are Linux images. Docker Desktop is not
supported on Windows Server, and the Docker Engine that runs on Windows Server (Mirantis / Moby) runs Windows
containers only, so on most Windows Servers the answer is the native path. Do not add WSL2 or a Linux VM just for
Docker: that is more to maintain than the native path.

Use one path per server, never both at once (both want ports 80 and 443).

## 3. Software to install (once, as Administrator)

| Software | Version | Why this version | Where |
|---|---|---|---|
| Windows Server | 2019, 2022 or 2025 | has `tar.exe` (backups) and PowerShell 5.1 | |
| PostgreSQL | **16.x** (latest 16 minor) | the Docker image is `postgis/postgis:16-3.4`; backups use `pg_dump` 16 | EDB installer from postgresql.org |
| PostGIS | **3.4** bundle for PostgreSQL 16 | same as the Docker image | Stack Builder (comes with the installer): *Spatial Extensions* |
| Node.js | **24 LTS** (>= 24) | `app/package.json` engines; the image is `node:24` | nodejs.org, Windows x64 MSI |
| Caddy | **2.x** Windows amd64 | the image is `caddy:2` | caddyserver.com/download or the GitHub release zip; put `caddy.exe` in `C:\Tools` |
| NSSM | 2.24 | runs Node and Caddy as Windows services | nssm.cc; put `win64\nssm.exe` in `C:\Tools` |

Then:

1. PostgreSQL installer: port **5432**, keep the superuser `postgres`, and keep its password in the server's
   password safe (the scripts ask for it; it is never stored). Leave the locale at the default.
2. Stack Builder: install the PostGIS 3.4 bundle for PostgreSQL 16. Say **no** to creating a sample spatial database.
3. Add `C:\Tools` to the system PATH so the scripts find `caddy.exe` and `nssm.exe` (or pass `-Caddy` / `-Nssm`).
4. Set the server's time zone to Riyadh so the backup runs at 02:00 local time and logs show Riyadh time:

   ```powershell
   Set-TimeZone -Id 'Arab Standard Time'
   ```
5. Copy the release (`dist/geoassets-1.2.0.zip`, or a Git checkout) to e.g. `D:\GeoAssets`. The app folder is then
   `D:\GeoAssets\app`. Keep data **outside** the app folder (e.g. `D:\GeoAssets-data`) so an update never touches it.

## 4. Database: role, database, extensions, migrations

```powershell
cd D:\GeoAssets\app\scripts\windows
.\setup-database.ps1 -DataDir D:\GeoAssets-data -SiteAddress "geoassets.office.local, 192.168.1.50"
```

What it does (safe to run again):

1. Makes `app\.env` from `app\.env.example` with new random passwords, `NODE_ENV=production`, the database on
   `127.0.0.1:5432`, `PHOTO_DIR` under the data folder, and the native keys of section 5.
2. Makes `D:\GeoAssets-data\photos`, `backups`, `logs`, `caddy`.
3. Asks for the `postgres` password, then creates the owner role `geo` (LOGIN, CREATEROLE: the first migration
   creates the app role `geo_app`, D-086), the database `geoassets` owned by `geo`, and the `postgis` and `citext`
   extensions. In Docker the owner is a superuser and creates the extensions itself; natively it is **not** a
   superuser, so the extensions are created here, once, by `postgres`.
4. Sets `listen_addresses = 'localhost'` and restarts PostgreSQL: the database is reachable from this machine only,
   as in Docker (NFR-008).

The **migrations** run in `install-services.ps1` (`npm run db:migrate`, as the owner, then the app role gets its
password from `APP_DB_PASSWORD`), exactly as `app-start.sh` does in the container. There is no other seed: the first
administrator and the boundaries are loaded in section 6. The 10,000-asset test data (`npm run seed:10k`) is never
loaded on the live server.

## 5. Configuration, ports, firewall

All settings stay in **one file, `app\.env`** (never in Git). The app reads it itself (`--env-file-if-exists=../.env`).

| Key | Native value | Note |
|---|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | `geo` / random / `geoassets` | owner role, used by migrations and backups |
| `DATABASE_URL` | `postgres://geo:<pw>@127.0.0.1:5432/geoassets` | port 5432 (Docker used 5433/5434 on the host) |
| `APP_DB_PASSWORD` | random | the running app connects as `geo_app` (D-086) |
| `NODE_ENV` / `PORT` | `production` / `3000` | |
| `PHOTO_DIR` | `D:/GeoAssets-data/photos` | forward slashes |
| `DATA_DIR` | `D:/GeoAssets-data` | **native only**: logs, Caddy certificates |
| `BACKUP_DIR` / `BACKUP_TIME` / `BACKUP_KEEP` | `D:/GeoAssets-data/backups` / `02:00` / `7` | same keys as Docker |
| `SITE_ADDRESS` | `geoassets.office.local, 192.168.1.50` | same key as Docker; the HTTPS certificate is made for these names |

Ports:

| Port | Listens | Open in Windows Firewall |
|---|---|---|
| 443 (HTTPS), 80 (redirects to HTTPS) | Caddy, all interfaces | **yes** (the script adds two rules) |
| 3000 | Node API | **no** (only Caddy on the same machine uses it) |
| 5432 | PostgreSQL, localhost only | **no** |
| 2019 | Caddy admin, localhost only | no |

The API binds to all interfaces (`server.ts`, as in the container); the firewall keeps port 3000 closed. If IT's
policy demands a loopback-only bind, that is a one-line follow-up (a `HOST` setting), not part of this plan.

## 6. App and web: install, first run

```powershell
cd D:\GeoAssets\app\scripts\windows
.\install-services.ps1
```

It runs the same steps as the Docker image, then registers the services:

1. `npm ci`, `vite build` of the web app, `precompress.mjs` (the `.br`/`.gz` files Caddy serves).
2. Stops the GeoAssets services if they run, applies the migrations.
3. Installs or updates the services with NSSM (automatic start, restart 5 s after a crash, logs rotated at 10 MB):
   - `GeoAssets-API`: `node ..\node_modules\tsx\dist\cli.mjs --env-file-if-exists=../.env src/server.ts` in `app\server`
     (the same command as `npm run start`, without npm in between so a service stop reaches Node).
   - `GeoAssets-Web`: `caddy run --config scripts\windows\Caddyfile`. This Caddyfile is the Docker one with three
     differences: the API is `127.0.0.1:3000`, the pages are `app\web\dist`, and an access log is written.
4. Firewall rules for 80 and 443; the backup scheduled task.
5. Starts the API, waits for `/api/health`, starts the web front, prints the address.

**First time only**, in `D:\GeoAssets\app`:

```powershell
$env:ADMIN_USERNAME = 'admin'; $env:ADMIN_FULL_NAME = 'System Administrator'; $env:ADMIN_PASSWORD = [Net.NetworkCredential]::new('', (Read-Host 'Administrator password (12+ characters)' -AsSecureString)).Password; npm run user:create-admin; Remove-Item Env:ADMIN_PASSWORD
```

```powershell
npm run db:migrate
npm run db:load-country
```

(In release 2.0.0 the Kingdom boundary file is bundled under `app\data\boundary\saudi-arabia-adm0.geojson`; no internet access is required to load it, and `db:migrate` also loads it automatically when missing or updated.)

**Operations commands (2.0.0):**
- Administrator recovery: `npm run reset-admin -- --username admin --generate` (unlocks account, revokes sessions, requires password change at next login).
- Orphan photo cleanup (also runs at startup and every 24 h): `npm run photos:sweep`.

**Offline server** (no internet for `npm ci`): build on a Windows x64 PC with Node 24 (`npm ci`, then the build steps
above), copy the whole `app` folder **with** `node_modules` and `web\dist`, and run `.\install-services.ps1 -SkipBuild`.
Build on Windows x64: `argon2` and `sharp` carry native files for the platform they were installed on.

## 7. HTTPS

Same as Docker (D-039): Caddy's own certificate authority (`tls internal`) makes a certificate for every name in
`SITE_ADDRESS`. Natively its files live in `D:\GeoAssets-data\caddy\pki\authorities\local\` (the service sets
`XDG_DATA_HOME`). Install `root.crt` from that folder on phones and PCs exactly as in
[install-guide.md section 5](install-guide.md). Caddy also adds it to the server's own trust store.

If IT provides a certificate from the organisation's CA instead, replace `tls internal` in
`app\scripts\windows\Caddyfile` with `tls C:/certs/geoassets.crt C:/certs/geoassets.key` and restart `GeoAssets-Web`.
Then no device needs our root certificate. That is IT's choice; nothing else changes.

## 8. Startup order, reboot, logs

Order on boot (Windows service dependencies, set by the script):

```
postgresql-x64-16  →  GeoAssets-API  →  GeoAssets-Web
```

All three are **Automatic**. If PostgreSQL is up but not yet accepting connections when the API starts, the API
fails and NSSM restarts it after 5 s until it is healthy (the same role as `depends_on: service_healthy`).
The backup task does not depend on the API.

| What | Where |
|---|---|
| API (Fastify log, errors) | `D:\GeoAssets-data\logs\api.log` (rotated) |
| Web front (Caddy) | `D:\GeoAssets-data\logs\web.log`, requests in `web-access.log` |
| Backups | `D:\GeoAssets-data\logs\backup.log` (one line per run: `OK backup …` or `ERROR backup failed: …`) |
| PostgreSQL | `C:\Program Files\PostgreSQL\16\data\log\` |

Daily commands:

```powershell
Get-Service postgresql*, GeoAssets-*
```

```powershell
Restart-Service GeoAssets-API, GeoAssets-Web
```

```powershell
Get-Content D:\GeoAssets-data\logs\api.log -Tail 50
```

## 9. Backup and restore

`backup.ps1` makes exactly the Docker backup (US-051, D-054): a folder `geoassets-YYYYMMDD-HHMMSS` in `BACKUP_DIR`
with `db.dump` (`pg_dump -Fc`) and `photos.tar`, keeps the newest `BACKUP_KEEP`, and writes the result to
`backup.log`. The `GeoAssets-Backup` task runs it every day at `BACKUP_TIME`, as SYSTEM.

Backup now:

```powershell
D:\GeoAssets\app\scripts\windows\backup.ps1
```

Restore (asks for the `postgres` password; the live restore asks you to type `RESTORE`, stops the services and
starts them again only if everything was restored):

```powershell
D:\GeoAssets\app\scripts\windows\restore.ps1 -Name geoassets-20261212-020000
```

Test a backup without touching live data, then remove the copy:

```powershell
D:\GeoAssets\app\scripts\windows\restore.ps1 -Name geoassets-20261212-020000 -Target geoassets_restore
```

The database is restored **as the owner `geo`** (not as `postgres`) so every table keeps its owner and the
`geo_app` grants; the superuser only drops and creates the empty database and its extensions. Backups from the
Docker path restore here too: copy the folder into `BACKUP_DIR` first. On a clean server, run sections 4 and 6
first (the `geo_app` role must exist).

As on the Docker path: copy `BACKUP_DIR` to another disk or machine regularly.

## 10. Update and removal

- **Update to a new version:** back up, replace the app folder with the new release (keep `app\.env`), run
  `.\install-services.ps1` again. It rebuilds, migrates and restarts. Data in `D:\GeoAssets-data` is not touched.
- **Roll back:** put the previous release folder back and run the script; if a migration was applied, restore the
  backup taken before the update.
- **Remove:** `nssm remove GeoAssets-Web confirm`, `nssm remove GeoAssets-API confirm`,
  `Unregister-ScheduledTask GeoAssets-Backup`, remove the two `GeoAssets HTTP(S)` firewall rules, then uninstall
  PostgreSQL if wanted. No script on purpose: removal is rare and should be deliberate.

## 11. Why NSSM + Caddy, not IIS

| Option | For | Against | Choice |
|---|---|---|---|
| **NSSM + Caddy** | Same Caddyfile rules, same `tls internal` certificates and device steps, same precompressed files, as Docker; two small exe files; nothing to configure in a GUI | NSSM is old (but stable and widely used) | **Recommended** |
| IIS reverse proxy | Familiar to Windows IT; can use the org certificate store | Needs the URL Rewrite and ARR modules, a `web.config` with SPA fallback and proxy rules, its own certificate binding; the Node API still needs a service wrapper | Only if IT requires IIS |
| `node` serving the web pages itself | One process fewer | Code change in the server, and HTTPS in Node: more to build and test | No (no code changes for a fallback path) |
| Windows Task Scheduler "at startup" instead of services | No extra tool | No restart on crash, no log rotation | No |

If IT requires IIS, the API service stays as is and IIS replaces only `GeoAssets-Web`; that would be a separate task.

## 12. Go-live checklist on the target server (IT, once)

1. `docker info --format '{{.OSType}}'` is not `linux` (section 2).
2. Software of section 3 installed; `psql --version` shows 16, `node -v` shows 22.
3. `setup-database.ps1` ends with "Database 'geoassets' is ready"; it printed a `PostGIS 3.4…` line.
4. `install-services.ps1` ends with "GeoAssets is running"; `Get-Service GeoAssets-*` shows both Running, Automatic.
5. From another PC: `https://<SITE_ADDRESS>` opens the login page in Arabic (RTL); English switch works.
6. Log in as the administrator, create an asset with a photo, see it on the map.
7. From another PC, ports 3000 and 5432 do **not** answer.
8. Reboot the server: without logging in, the site comes back within two minutes.
9. `backup.ps1` writes `OK backup …`; `restore.ps1 -Target geoassets_restore` succeeds; drop the copy.
10. Next morning: `backup.log` has the nightly line.

## 13. Risks and open points

| # | Risk / point | Mitigation |
|---|---|---|
| 1 | Not run on a real Windows Server yet | Section 12 checklist before go-live; QA can do a dry run on a Windows VM if the BO wants it |
| 2 | Windows locale vs. the container's `en_US.utf8` may sort Arabic text slightly differently in lists | Encoding is UTF-8 either way; check list sorting in step 6 of section 12 |
| 3 | Services run as LocalSystem (NSSM default) | Acceptable for this release; IT may switch them to a dedicated local account with rights on the app and data folders only |
| 4 | `npm ci` installs dev dependencies too (`tsx`, `vite`): the server runs TypeScript through `tsx`, as in the image | Same as Docker; no change |
| 5 | Two copies of the Caddy rules (Docker and native) | Any change to `app/docker/Caddyfile` is copied to `app/scripts/windows/Caddyfile` in the same task (review rule) |
