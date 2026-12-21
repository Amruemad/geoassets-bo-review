# Deploy GeoAssets 2.0.0 on Railway (Free Tier, Option A)

Deploys the full GeoAssets `2.0.0` stack (React SPA + Fastify API + PostgreSQL 16 / PostGIS 3.4 + persistent `/data/photos` volume) on **one public HTTPS URL** using Railway's free tier (\$5/month credit, no credit card required).

> **Note:** Railway's free tier sleeps services after 5–10 minutes of inactivity (data stays intact; first request wakes it up) and caps persistent volume storage at `500 MB`. Keep backups off-platform for production data.

## 1. Create the Railway project

1. Sign in at [https://railway.com](https://railway.com) with GitHub.
2. Click **New Project → Empty Project**.

## 2. Service 1 — PostGIS Database

1. Click **+ New → Docker Image**.
2. Image: `postgis/postgis:16-3.4`
3. Open the service → **Volumes → Add Volume**:
   - Mount path: `/var/lib/postgresql/data`
4. Open **Variables** and add:
   - `POSTGRES_DB`: `geoassets`
   - `POSTGRES_USER`: `geo`
   - `POSTGRES_PASSWORD`: `<long random password, no spaces or @ : / # ?>`
   - `PGDATA`: `/var/lib/postgresql/data/pgdata`
5. Note the service name (e.g., `postgis`). Keep it **private** (do **not** generate a public domain for the database).

## 3. Service 2 — GeoAssets (`app` + `web` same-origin)

1. Click **+ New → GitHub Repo** → select **`Amruemad/geoassets-bo-review`**.
2. Open **Settings**:
   - **Branch:** `release/2.0.0` (or `implementation`)
   - **Root Directory:** `app` *(Railway auto-reads `app/railway.json` and `app/docker/Dockerfile.railway`)*
3. Open **Volumes → Add Volume**:
   - Mount path: `/data/photos`
4. Open **Variables** and add:
   - `DATABASE_URL`: `postgres://geo:${{postgis.POSTGRES_PASSWORD}}@${{postgis.RAILWAY_PRIVATE_DOMAIN}}:5432/geoassets` *(replace `postgis` with your DB service name if different)*
   - `APP_DB_PASSWORD`: `<another long random password>`
   - `NODE_ENV`: `production`
   - `PHOTO_DIR`: `/data/photos`
   - `ADMIN_USERNAME`: `admin` *(first boot only — remove `ADMIN_PASSWORD` after first login!)*
   - `ADMIN_FULL_NAME`: `System Administrator`
   - `ADMIN_PASSWORD`: `<strong password, 8+ chars with letters and digits>`
5. Open **Settings → Networking → Generate Domain** to get your public `https://<name>.up.railway.app` URL.

## 4. First boot & verification

- `railway-start.sh` automatically:
  1. Applies migrations `001`–`007` and loads the bundled Kingdom boundary (`saudi-arabia-adm0.geojson`).
  2. Creates the bootstrap administrator (never prints the password).
  3. Starts Fastify internally on `127.0.0.1:3000` (as `geo_app`).
  4. Starts Caddy on Railway's public `$PORT`, serving `web/dist` and proxying `/api/*` same-origin.
- Open `https://<your-domain>.up.railway.app/api/health` → expect `{"ok":true,"db":true}`.
- Log in at `https://<your-domain>.up.railway.app` and then **delete `ADMIN_PASSWORD`** from Railway Variables.
- Because the public Railway URL uses real trusted HTTPS, you can run the pending **real-phone HTTPS check** (`docs/05-testing/qa-report-2.0.0.md` §6) directly from any iPhone or Android phone without installing a self-signed certificate.

## 5. Operations commands (via Railway CLI or Web Shell)

- Recover a locked admin: `npm run reset-admin -- --username admin --generate`
- Sweep orphan photos manually: `npm run photos:sweep` *(empty-DB safety guard is enabled by default; `--force` only when intentionally overriding)*
