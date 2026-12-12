<#
  GeoAssets: remove everything that .\start.ps1 made in Docker, with one command.

    .\drop.ps1          # asks you to type DROP first
    .\drop.ps1 -Force   # no question

  Removes the four containers, their network, the images built for them and the volumes: the database, the photos,
  the backups kept in Docker and the HTTPS certificate authority. This cannot be undone. A backup folder on this
  machine (BACKUP_DIR in app\.env) and app\.env itself are kept. The development database (project "geoassets") is not touched.
#>
param([switch]$Force)

$ErrorActionPreference = 'Stop'
$app = Join-Path $PSScriptRoot 'app'
$envFile = Join-Path $app '.env'
$composeFile = Join-Path $app 'docker\compose.yml'
$project = 'geoassets-stack'

if (-not $Force) {
  Write-Host "This deletes the GeoAssets Docker system ($project): all assets, photos, users and the backups kept in Docker." -ForegroundColor Yellow
  if ((Read-Host 'Type DROP to continue') -cne 'DROP') { Write-Host 'Nothing was removed.'; return }
}

# The compose file needs these names to be set even when nothing is started.
if (-not (Test-Path $envFile)) { $env:POSTGRES_PASSWORD = 'unused' }
$envArgs = if (Test-Path $envFile) { @('--env-file', $envFile) } else { @() }
# Docker's progress goes to stderr; with redirected output PowerShell 5.1 would make it fatal (see start.ps1).
$ErrorActionPreference = 'Continue'
& docker compose -p $project @envArgs -f $composeFile down --volumes --rmi local --remove-orphans
if ($LASTEXITCODE -ne 0) { throw "docker compose down failed (exit $LASTEXITCODE)." }

$left = @(& docker ps -a --filter "label=com.docker.compose.project=$project" -q) + @(& docker volume ls --filter "label=com.docker.compose.project=$project" -q)
if ($left.Count -gt 0) { throw "Some parts are still there: $($left -join ', ')" }
Write-Host 'GeoAssets was removed from Docker. Start again with: .\start.ps1' -ForegroundColor Green
