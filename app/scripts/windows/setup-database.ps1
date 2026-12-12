<#
  GeoAssets native Windows path, step 1 of 2 (run once, as Administrator, in PowerShell 5.1 or later).
  Needs PostgreSQL 16 + PostGIS 3.4 installed (docs/06-release/deployment-windows-native.md, section 3).

    .\setup-database.ps1 -DataDir D:\GeoAssets-data -SiteAddress "geoassets.office.local, 192.168.1.50"

  1. Makes app\.env with random passwords if there is none (production values, database on 127.0.0.1:5432).
  2. Makes the data folders: photos, backups, logs, caddy (HTTPS certificate authority).
  3. With the PostgreSQL superuser password (asked, never printed): creates the owner role and the database,
     the postgis and citext extensions, and limits PostgreSQL to this machine (listen_addresses = localhost).
  Safe to run again: nothing that exists is replaced, except the owner role's password is set to the one in app\.env.
#>
param(
  [string]$DataDir = 'D:\GeoAssets-data',
  [string]$SiteAddress = 'localhost',
  [string]$PgBin,
  [string]$SuperUser = 'postgres'
)
. (Join-Path $PSScriptRoot '_common.ps1')

function New-Secret { -join ((1..32) | ForEach-Object { '{0:x2}' -f (Get-Random -Maximum 256) }) }
$dataFwd = $DataDir.TrimEnd('\') -replace '\\', '/'

# 1. app\.env
if (-not (Test-Path $EnvFile)) {
  $text = (Get-Content (Join-Path $AppDir '.env.example') -Raw).
    Replace('change-me-to-another-long-random-value', (New-Secret)).
    Replace('change-me-to-a-long-random-value', (New-Secret)).
    Replace('NODE_ENV=development', 'NODE_ENV=production').
    Replace('@127.0.0.1:5433/', '@127.0.0.1:5432/').
    Replace('PHOTO_DIR=./data/photos', "PHOTO_DIR=$dataFwd/photos")
  $text += "`n# ---- Native Windows path (app/scripts/windows) ----`nDATA_DIR=$dataFwd`nBACKUP_DIR=$dataFwd/backups`nSITE_ADDRESS=$SiteAddress`nBACKUP_TIME=02:00`nBACKUP_KEEP=7`n"
  [IO.File]::WriteAllText($EnvFile, $text, (New-Object Text.UTF8Encoding $false))
  Write-Host 'Made app\.env with new random passwords (keep this file; never put it in Git).'
}
$settings = Read-GeoEnv
if (-not $settings['DATA_DIR']) { throw 'app\.env exists but has no DATA_DIR. Add DATA_DIR, BACKUP_DIR, SITE_ADDRESS (see the plan, section 5).' }
$db = Get-DbParts $settings

# 2. Data folders
$dataDir = $settings['DATA_DIR']
foreach ($sub in 'photos', 'backups', 'logs', 'caddy') { New-Item -ItemType Directory -Force (Join-Path $dataDir $sub) | Out-Null }

# 3. Role, database, extensions (as the superuser; the passwords pass through the environment only)
$bin = Get-PgBin $PgBin
$secure = Read-Host "Password of the PostgreSQL superuser '$SuperUser' (set in the PostgreSQL installer)" -AsSecureString
$env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
$env:GEO_OWNER = $db.User; $env:GEO_OWNER_PW = $db.Password; $env:GEO_DB = $db.Db
$sql = @'
\getenv owner GEO_OWNER
\getenv owner_pw GEO_OWNER_PW
\getenv db GEO_DB
SELECT NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :'owner') AS need_role \gset
\if :need_role
CREATE ROLE :"owner" LOGIN CREATEROLE PASSWORD :'owner_pw';
\else
ALTER ROLE :"owner" LOGIN CREATEROLE PASSWORD :'owner_pw';
\endif
SELECT NOT EXISTS (SELECT 1 FROM pg_database WHERE datname = :'db') AS need_db \gset
\if :need_db
CREATE DATABASE :"db" OWNER :"owner" ENCODING 'UTF8' TEMPLATE template0;
\endif
\connect :"db"
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS citext;
SELECT 'PostGIS ' || postgis_lib_version() AS postgis;
SHOW listen_addresses;
ALTER SYSTEM SET listen_addresses = 'localhost';
'@
try {
  Invoke-Exe 'psql (if the error names postgis: install the PostGIS 3.4 bundle for PostgreSQL 16 with Stack Builder)' {
    $sql | & (Join-Path $bin 'psql.exe') -X -q -v ON_ERROR_STOP=1 -h 127.0.0.1 -p $db.Port -U $SuperUser -d postgres
  }
} finally {
  Remove-Item Env:PGPASSWORD, Env:GEO_OWNER, Env:GEO_OWNER_PW, Env:GEO_DB -ErrorAction SilentlyContinue
}

# listen_addresses takes effect after a restart of the PostgreSQL service.
$svc = Get-Service 'postgresql*' | Select-Object -First 1
if ($svc) { Restart-Service $svc.Name; Write-Host "Restarted $($svc.Name) (PostgreSQL now listens on this machine only)." }

Write-Host "Database '$($db.Db)' is ready for owner '$($db.User)'. Next: .\install-services.ps1" -ForegroundColor Green
