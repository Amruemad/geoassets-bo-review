<#
  GeoAssets: start the whole system in Docker with one command (database, app, HTTPS, nightly backup).

    .\start.ps1                                   # https://localhost
    .\start.ps1 -SiteAddress "192.168.1.50"       # the name or fixed LAN IP that phones and other PCs use

  First run: makes app\.env with random passwords if there is none, builds the images, starts the four services,
  waits until they are healthy, asks for the first administrator and loads the district boundaries.
  Every later run only starts what is not running (data is kept). To remove everything: .\drop.ps1
  Details: docs\06-release\install-guide.md.
#>
param([string]$SiteAddress)

$ErrorActionPreference = 'Stop'
$app = Join-Path $PSScriptRoot 'app'
$envFile = Join-Path $app '.env'
$composeFile = Join-Path $app 'docker\compose.yml'
# Its own project name and volumes, so it never touches the development database (project "geoassets").
$project = 'geoassets-stack'

function Invoke-Compose {
  # Docker writes its progress to stderr. When this script's output is redirected (.\start.ps1 > log.txt), Windows
  # PowerShell 5.1 turns those lines into errors, which 'Stop' would make fatal; the exit code is what counts.
  $ErrorActionPreference = 'Continue'
  & docker compose -p $project --env-file $envFile -f $composeFile @args
  if ($LASTEXITCODE -ne 0) { throw "docker compose $($args -join ' ') failed (exit $LASTEXITCODE)." }
}
function Read-EnvFile {
  $values = @{}
  foreach ($line in Get-Content $envFile) {
    if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') { $values[$Matches[1]] = $Matches[2].Trim() }
  }
  $values
}
function New-Secret { -join ((1..32) | ForEach-Object { '{0:x2}' -f (Get-Random -Maximum 256) }) }

# 1. Docker must be running (Docker Desktop is started if it is installed but closed).
& docker info *> $null
if ($LASTEXITCODE -ne 0) {
  $desktop = Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe'
  if (-not (Test-Path $desktop)) { throw 'Docker is not running and Docker Desktop was not found. Install Docker Desktop first.' }
  Write-Host 'Starting Docker Desktop...'
  Start-Process $desktop
  $deadline = (Get-Date).AddMinutes(3)
  do { Start-Sleep -Seconds 5; & docker info *> $null } while ($LASTEXITCODE -ne 0 -and (Get-Date) -lt $deadline)
  if ($LASTEXITCODE -ne 0) { throw 'Docker Desktop did not start within 3 minutes. Start it, then run this again.' }
}

# 2. Settings: app\.env, made from the example with random passwords on the first run.
if (-not (Test-Path $envFile)) {
  $db = New-Secret
  $text = (Get-Content (Join-Path $app '.env.example') -Raw).
    Replace('change-me-to-another-long-random-value', (New-Secret)).
    Replace('change-me-to-a-long-random-value', $db).
    Replace('NODE_ENV=development', 'NODE_ENV=production')
  [IO.File]::WriteAllText($envFile, $text, (New-Object Text.UTF8Encoding $false)) # no BOM: Docker reads the first key
  Write-Host 'Made app\.env with new random passwords (keep this file; never put it in Git).'
}
$settings = Read-EnvFile
if ($SiteAddress) { $env:SITE_ADDRESS = $SiteAddress }
# Host port of the database: 5433 is used by the development database, so this stack takes 5434 unless .env says otherwise.
if (-not $settings.ContainsKey('DB_HOST_PORT')) { $env:DB_HOST_PORT = '5434' }

# 3. Build and start the four services and wait until all are healthy.
Write-Host 'Building and starting GeoAssets (the first time takes a few minutes)...'
Invoke-Compose up -d --build --wait --wait-timeout 600

# 4. First administrator, only when there is none.
$pgUser = $settings['POSTGRES_USER']; $pgDb = $settings['POSTGRES_DB']
$admins = (Invoke-Compose exec -T db psql -U $pgUser -d $pgDb -tAc "select count(*) from app_user where role = 'admin'" | Out-String).Trim()
if ($admins -eq '0') {
  Write-Host 'No administrator yet: create the first one.'
  $user = if ($env:ADMIN_USERNAME) { $env:ADMIN_USERNAME } elseif ($settings['ADMIN_USERNAME']) { $settings['ADMIN_USERNAME'] } else { Read-Host 'Administrator username' }
  $name = if ($env:ADMIN_FULL_NAME) { $env:ADMIN_FULL_NAME } elseif ($settings['ADMIN_FULL_NAME']) { $settings['ADMIN_FULL_NAME'] } else { 'System Administrator' }
  if (-not $env:ADMIN_PASSWORD -and -not $settings['ADMIN_PASSWORD']) {
    $secure = Read-Host 'Administrator password (at least 12 characters)' -AsSecureString
    $env:ADMIN_PASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
  }
  $env:ADMIN_USERNAME = $user; $env:ADMIN_FULL_NAME = $name
  # The values pass through the environment, never on the command line; the password is never printed.
  if ($env:ADMIN_PASSWORD) { Invoke-Compose exec -T -e ADMIN_USERNAME -e ADMIN_FULL_NAME -e ADMIN_PASSWORD app npm run --silent user:create-admin }
  else { Invoke-Compose exec -T -e ADMIN_USERNAME -e ADMIN_FULL_NAME app npm run --silent user:create-admin }
}

# 5. District and municipality boundaries from the BO's map service, only when none are loaded (needs the internet).
$boundaries = (Invoke-Compose exec -T db psql -U $pgUser -d $pgDb -tAc 'select count(*) from boundary' | Out-String).Trim()
if ($boundaries -eq '0') {
  Write-Host 'Loading the boundaries from the map service...'
  try { Invoke-Compose exec -T app npm run --silent db:load-boundaries }
  catch { Write-Warning 'The boundaries could not be loaded (no internet?). Run .\start.ps1 again later; the app works without them.' }
}

# 6. Where to open it.
$settings = Read-EnvFile
$site = if ($env:SITE_ADDRESS) { $env:SITE_ADDRESS } elseif ($settings['SITE_ADDRESS']) { $settings['SITE_ADDRESS'] } else { 'localhost' }
$port = if ($settings['HTTPS_PORT'] -and $settings['HTTPS_PORT'] -ne '443') { ":$($settings['HTTPS_PORT'])" } else { '' }
Invoke-Compose ps
Write-Host ''
Write-Host "GeoAssets is running: https://$(($site -split ',')[0].Trim())$port" -ForegroundColor Green
Write-Host 'Stop it with: docker compose -p geoassets-stack stop   |   Remove everything with: .\drop.ps1'
