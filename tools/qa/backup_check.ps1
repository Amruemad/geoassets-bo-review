# TC-362…TC-365 (US-051): nightly backup, retention, restore on a clean install, failure log.
# Runs on the Docker stack of start.ps1 (Compose project "geoassets-stack"), never on the dev database ("geoassets").
# Output: docs/05-testing/evidence/p05/blocked/backup-check.log. The admin password is read from app\.env and never printed.
# Continue: docker writes progress to stderr, which PowerShell 5.1 would otherwise treat as a fatal error. Results are checked explicitly.
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$log = Join-Path $root 'docs\05-testing\evidence\p05\blocked\backup-check.log'
New-Item -ItemType Directory -Force (Split-Path $log) | Out-Null
Set-Content -Path $log -Value "backup check $(Get-Date -Format s)" -Encoding utf8
function Note($m) { $line = "[$(Get-Date -Format HH:mm:ss)] $m"; Write-Host $line; Add-Content -Path $log -Value $line -Encoding utf8 }
function Result($tc, $ok, $detail) { Note ("{0} {1} {2}" -f $tc, $(if ($ok) { 'PASS' } else { 'FAIL' }), $detail) }

$py = Join-Path $root '.venv\Scripts\python.exe'
$seed = Join-Path $PSScriptRoot 'stack_seed.py'
$compose = @('compose', '-p', 'geoassets-stack', '--env-file', (Join-Path $root 'app\.env'), '-f', (Join-Path $root 'app\docker\compose.yml'))
function Dc { & docker @compose @args }
$settings = @{}
Get-Content (Join-Path $root 'app\.env') | Where-Object { $_ -match '^\s*([A-Z_]+)=(.*)$' } | ForEach-Object { $settings[$Matches[1]] = $Matches[2] }

# A host folder for the backups, so they survive drop.ps1 (the "clean install" of TC-364).
$bdir = Join-Path $env:TEMP 'geoassets-backup-check'
if (Test-Path $bdir) { Remove-Item -Recurse -Force $bdir }
New-Item -ItemType Directory $bdir | Out-Null
$env:BACKUP_DIR = $bdir -replace '\\', '/'
$env:BACKUP_KEEP = '7'
$riyadh = [TimeZoneInfo]::ConvertTimeBySystemTimeZoneId((Get-Date).AddMinutes(3), 'Arab Standard Time')
$env:BACKUP_TIME = $riyadh.ToString('HH:mm')
$env:ADMIN_USERNAME = $settings['SMOKE_USERNAME']; $env:ADMIN_FULL_NAME = 'QA backup check'; $env:ADMIN_PASSWORD = $settings['SMOKE_PASSWORD']
$env:PYTHONIOENCODING = 'utf-8'
Note "BACKUP_DIR=$($env:BACKUP_DIR) BACKUP_TIME=$($env:BACKUP_TIME) (Riyadh)"

Note 'drop.ps1 -Force, then start.ps1 (a fresh stack)'
& (Join-Path $root 'drop.ps1') -Force *>&1 | Out-File -FilePath $log -Append -Encoding utf8
& (Join-Path $root 'start.ps1') *>&1 | Out-File -FilePath $log -Append -Encoding utf8
$before = & $py $seed seed | Select-Object -Last 1
Note "seeded: $before"
$photosLive = (Dc exec -T app sh -c 'find /data/photos -type f | wc -l').Trim()
Note "photo files in the app volume: $photosLive"

# TC-362: the scheduled backup at BACKUP_TIME.
$deadline = (Get-Date).AddMinutes(6)
do { Start-Sleep 15; $made = @(Get-ChildItem $bdir -Directory -Filter 'geoassets-*') } while ($made.Count -eq 0 -and (Get-Date) -lt $deadline)
if ($made.Count -gt 0) {
  $b = $made[0]
  $dump = Test-Path (Join-Path $b.FullName 'db.dump')
  $inTar = (& tar -tf (Join-Path $b.FullName 'photos.tar') | Where-Object { $_ -notmatch '/$' }).Count
  Result 'TC-362' ($dump -and $inTar -eq [int]$photosLive) "scheduled backup $($b.Name): db.dump=$dump, photos in tar=$inTar, photo files live=$photosLive"
} else { Result 'TC-362' $false 'no backup folder within 6 minutes of BACKUP_TIME' }
Note ((Dc logs backup | Select-Object -Last 3) -join ' | ')

# TC-363: 8 more backups now; the newest 7 stay, the oldest are removed and logged.
$first = (Get-ChildItem $bdir -Directory -Filter 'geoassets-*' | Sort-Object Name | Select-Object -First 1).Name
1..8 | ForEach-Object { Dc exec -T backup backup.sh now *>&1 | Out-File -FilePath $log -Append -Encoding utf8; Start-Sleep 2 }
$left = @(Get-ChildItem $bdir -Directory -Filter 'geoassets-*' | Sort-Object Name)
Result 'TC-363' ($left.Count -eq 7 -and ($left.Name -notcontains $first)) "after 9 backups: $($left.Count) kept, first ($first) removed: $($left.Name -notcontains $first)"

# TC-365: a folder that cannot be written (read-only mount = disk full for the script), on the schedule.
$ro = Join-Path $env:TEMP 'geoassets-backup-ro'; New-Item -ItemType Directory -Force $ro | Out-Null
$t2 = [TimeZoneInfo]::ConvertTimeBySystemTimeZoneId((Get-Date).AddMinutes(1), 'Arab Standard Time').ToString('HH:mm')
# A container of its own (not "compose run", whose service mount of BACKUP_DIR would win over the read-only one).
docker rm -f geoassets-backup-ro 2>$null | Out-Null
docker run -d --name geoassets-backup-ro --network geoassets-stack_default --env-file (Join-Path $root 'app\.env') -e PGHOST=db -e TZ=Asia/Riyadh -e "BACKUP_TIME=$t2" -v "$($ro -replace '\\','/'):/backups:ro" -v geoassets-stack_photos:/photos:ro geoassets-stack-backup | Out-Null
Start-Sleep 110
$roLog = (docker logs geoassets-backup-ro 2>&1) -join "`n"
docker rm -f geoassets-backup-ro | Out-Null
Add-Content -Path $log -Value $roLog -Encoding utf8
Result 'TC-365' (($roLog -match 'ERROR backup failed') -and ($roLog -match 'next backup will be tried')) 'read-only backup folder: error with time and reason in the log, next run scheduled'

# TC-364: restore the newest backup on a clean install and compare.
$newest = $left[-1].Name
Note "drop.ps1 -Force, then a clean start.ps1; restore $newest"
& (Join-Path $root 'drop.ps1') -Force *>&1 | Out-File -FilePath $log -Append -Encoding utf8
& (Join-Path $root 'start.ps1') *>&1 | Out-File -FilePath $log -Append -Encoding utf8
$fresh = & $py $seed count | Select-Object -Last 1
Note "clean install before restore: $fresh"
Dc stop app *>&1 | Out-File -FilePath $log -Append -Encoding utf8
Dc exec -T backup restore.sh $newest *>&1 | Out-File -FilePath $log -Append -Encoding utf8
Dc start app *>&1 | Out-File -FilePath $log -Append -Encoding utf8
Start-Sleep 8
$after = & $py $seed count | Select-Object -Last 1
$photosAfter = (Dc exec -T app sh -c 'find /data/photos -type f | wc -l').Trim()
$hist = (Dc exec -T db psql -U $settings['POSTGRES_USER'] -d $settings['POSTGRES_DB'] -At -c "select count(*) from asset_history h join asset a on a.id = h.asset_id where a.name like 'QA-BK%'").Trim()
Note "after restore: $after; photo files $photosAfter; history rows for QA-BK assets $hist"
Result 'TC-364' (($after -eq $before) -and ($photosAfter -eq $photosLive) -and ([int]$hist -ge 4)) 'assets, photos, categories, users and history equal before and after'

Note 'done (the stack is left running; remove it with .\drop.ps1)'

