<#
  GeoAssets native Windows path: one backup now (the GeoAssets-Backup scheduled task runs this every night).

    .\backup.ps1

  Same format as the Docker backup (app/docker/backup/backup.sh), so a backup restores on either path:
    BACKUP_DIR\geoassets-YYYYMMDD-HHMMSS\db.dump      pg_dump custom format
    BACKUP_DIR\geoassets-YYYYMMDD-HHMMSS\photos.tar   every photo file (Windows' own tar.exe)
  Keeps the newest BACKUP_KEEP (default 7). Every result is written to DATA_DIR\logs\backup.log. Exit 0 = OK.
#>
param([string]$PgBin)
. (Join-Path $PSScriptRoot '_common.ps1')

$settings = Read-GeoEnv
$db = Get-DbParts $settings
$bin = Get-PgBin $PgBin
$log = Join-Path (Get-DataDir $settings) 'logs\backup.log'
$backupDir = $settings['BACKUP_DIR']
$photoDir = $settings['PHOTO_DIR']
$keep = if ($settings['BACKUP_KEEP']) { [int]$settings['BACKUP_KEEP'] } else { 7 }

$name = 'geoassets-' + (Get-Date -Format 'yyyyMMdd-HHmmss')
$tmp = Join-Path $backupDir ".tmp-$name"
try {
  if (-not (Test-Path $backupDir)) { throw "the folder $backupDir is missing" }
  if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
  New-Item -ItemType Directory $tmp | Out-Null
  $env:PGPASSWORD = $db.Password
  Invoke-Exe 'pg_dump' { & (Join-Path $bin 'pg_dump.exe') -Fc -h $db.Host -p $db.Port -U $db.User -d $db.Db -f (Join-Path $tmp 'db.dump') }
  Invoke-Exe 'photos copy (tar)' { tar.exe -cf (Join-Path $tmp 'photos.tar') -C $photoDir . }
  Rename-Item $tmp $name
  $size = '{0:N1} MB' -f ((Get-ChildItem (Join-Path $backupDir $name) | Measure-Object Length -Sum).Sum / 1MB)
  Write-GeoLog $log "OK backup $name ($size)"
} catch {
  Write-GeoLog $log "ERROR backup failed: $($_.Exception.Message)"
  if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue }
  exit 1
} finally {
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}

# Retention: keep the newest $keep, delete the older ones (US-051 AC2).
Get-ChildItem $backupDir -Directory -Filter 'geoassets-*' | Sort-Object Name -Descending | Select-Object -Skip $keep |
  ForEach-Object { Remove-Item $_.FullName -Recurse -Force; Write-GeoLog $log "removed old backup $($_.Name)" }
exit 0
