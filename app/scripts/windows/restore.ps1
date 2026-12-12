<#
  GeoAssets native Windows path: restore a backup made by backup.ps1 or by the Docker backup (run as Administrator).

    .\restore.ps1 -Name geoassets-20261212-020000                       # REPLACES the live database and photos
    .\restore.ps1 -Name geoassets-20261212-020000 -Target geoassets_restore  # test copy only; nothing live is touched

  Asks for the PostgreSQL superuser password (to drop and create the database and its extensions); the data itself
  is restored as the owner role from app\.env, so every table keeps the right owner and the geo_app grants.
  A live restore stops GeoAssets-Web and GeoAssets-API first and starts them again at the end.
#>
param(
  [Parameter(Mandatory)][string]$Name,
  [string]$Target,
  [string]$PgBin,
  [string]$SuperUser = 'postgres'
)
. (Join-Path $PSScriptRoot '_common.ps1')

$settings = Read-GeoEnv
$db = Get-DbParts $settings
$bin = Get-PgBin $PgBin
$dir = Join-Path $settings['BACKUP_DIR'] $Name
$dump = Join-Path $dir 'db.dump'
if (-not (Test-Path $dump)) { throw "No db.dump in $dir" }
if (-not $Target) { $Target = $db.Db }
$live = $Target -eq $db.Db
$psql = Join-Path $bin 'psql.exe'

if ($live) {
  Write-Host "This REPLACES the live database '$Target' and all photos with $Name." -ForegroundColor Yellow
  if ((Read-Host 'Type RESTORE to continue') -cne 'RESTORE') { Write-Host 'Nothing was changed.'; return }
  foreach ($svc in 'GeoAssets-Web', 'GeoAssets-API') { if (Get-Service $svc -ErrorAction SilentlyContinue) { Stop-Service $svc } }
}

$secure = Read-Host "Password of the PostgreSQL superuser '$SuperUser'" -AsSecureString
$superPw = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
try {
  # 1. Empty database owned by the owner role, with the extensions only a superuser may create.
  $env:PGPASSWORD = $superPw; $env:GEO_OWNER = $db.User; $env:GEO_DB = $Target
  $sql = @'
\getenv owner GEO_OWNER
\getenv db GEO_DB
DROP DATABASE IF EXISTS :"db" WITH (FORCE);
CREATE DATABASE :"db" OWNER :"owner" ENCODING 'UTF8' TEMPLATE template0;
\connect :"db"
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS citext;
'@
  Invoke-Exe 'create database' { $sql | & $psql -X -q -v ON_ERROR_STOP=1 -h $db.Host -p $db.Port -U $SuperUser -d postgres }

  # 2. The data, as the owner. --no-comments skips COMMENT ON EXTENSION, which only a superuser may run.
  $env:PGPASSWORD = $db.Password
  Invoke-Exe 'pg_restore' { & (Join-Path $bin 'pg_restore.exe') --no-owner --no-comments --exit-on-error -h $db.Host -p $db.Port -U $db.User -d $Target $dump }
  Write-Host "Database $Target restored from $Name"

  # 3. Photos (live restore only)
  if ($live) {
    $photoDir = $settings['PHOTO_DIR']
    Get-ChildItem $photoDir -Force | Remove-Item -Recurse -Force
    Invoke-Exe 'photos (tar)' { tar.exe -xf (Join-Path $dir 'photos.tar') -C $photoDir }
    Write-Host "Photos restored: $((Get-ChildItem $photoDir -Recurse -File).Count) files"
    # Started again only after a full restore; after an error the services stay stopped so nobody works on half the data.
    foreach ($svc in 'GeoAssets-API', 'GeoAssets-Web') { if (Get-Service $svc -ErrorAction SilentlyContinue) { Start-Service $svc } }
    Write-Host 'GeoAssets started again. Log in and check the assets and a photo.' -ForegroundColor Green
  }
} finally {
  Remove-Item Env:PGPASSWORD, Env:GEO_OWNER, Env:GEO_DB -ErrorAction SilentlyContinue
}
