<#
  GeoAssets native Windows path, step 2 of 2 (run as Administrator). Run it again for every update of the app.

    .\install-services.ps1              # install dependencies, build, migrate, (re)install and start the services
    .\install-services.ps1 -SkipBuild   # node_modules and web\dist were copied in already (offline server)

  Needs: Node.js 24 LTS (>= 24), nssm.exe and caddy.exe on PATH (or -Nssm / -Caddy), setup-database.ps1 done.
  Makes three things that start on boot:
    GeoAssets-API      Windows service: the Node API on port 3000 (logs: DATA_DIR\logs\api*.log)
    GeoAssets-Web      Windows service: Caddy, HTTPS on 443 and HTTP on 80, serves web\dist, proxies /api
    GeoAssets-Backup   scheduled task: backup.ps1 every day at BACKUP_TIME (local time of the server)
  and opens ports 80 and 443 in Windows Firewall (nothing else).
#>
param(
  [switch]$SkipBuild,
  [string]$Nssm = 'nssm.exe',
  [string]$Caddy = 'caddy.exe'
)
. (Join-Path $PSScriptRoot '_common.ps1')

$settings = Read-GeoEnv
$dataDir = Get-DataDir $settings
$logDir = Join-Path $dataDir 'logs'
$node = (Get-Command node.exe).Source
$Nssm = (Get-Command $Nssm).Source
$Caddy = (Get-Command $Caddy).Source
$nodeVersion = [version]((& $node -v).TrimStart('v'))
if ($nodeVersion -lt [version]'24.0.0') { throw "Node.js $nodeVersion is too old; install Node.js 24 LTS." }
$pgService = (Get-Service 'postgresql*' | Select-Object -First 1).Name
if (-not $pgService) { throw 'No PostgreSQL service found. Install PostgreSQL 16 first.' }

# 1. Dependencies and the web build (the same steps as the Docker image, app/docker/Dockerfile)
Push-Location $AppDir
try {
  if (-not $SkipBuild) {
    Write-Host 'Installing dependencies (npm ci)...'
    Invoke-Exe 'npm ci' { npm.cmd ci }
    Write-Host 'Building the web app...'
    Invoke-Exe 'vite build' { npm.cmd exec -w '@geoassets/web' -- vite build }
    Invoke-Exe 'precompress' { & $node docker/precompress.mjs web/dist }
  }
  if (-not (Test-Path 'web\dist\index.html')) { throw 'web\dist\index.html is missing: build the web app first.' }

  # 2. Stop the app while the database changes, then apply the migrations (as the owner role, like app-start.sh)
  foreach ($name in 'GeoAssets-Web', 'GeoAssets-API') { if (Get-Service $name -ErrorAction SilentlyContinue) { Stop-Service $name } }
  Write-Host 'Applying database migrations...'
  Invoke-Exe 'db:migrate' { npm.cmd run db:migrate }
} finally { Pop-Location }

# 3. Services (NSSM). "install" only the first time; every setting is applied again on each run.
#    Paths in AppParameters are relative to AppDirectory, so no quotes are needed.
function Set-GeoService([string]$name, [string]$exe, [string]$arguments, [string]$dir, [string]$dependsOn, [string[]]$environment, [string]$log) {
  if (-not (Get-Service $name -ErrorAction SilentlyContinue)) { Invoke-Exe "nssm install $name" { & $Nssm install $name $exe | Out-Null } }
  $set = @(
    @('Application', $exe), @('AppParameters', $arguments), @('AppDirectory', $dir),
    @('DisplayName', $name), @('Start', 'SERVICE_AUTO_START'), @('DependOnService', $dependsOn),
    @('AppStdout', $log), @('AppStderr', $log), @('AppRotateFiles', '1'), @('AppRotateOnline', '1'), @('AppRotateBytes', '10485760'),
    @('AppExit', 'Default', 'Restart'), @('AppRestartDelay', '5000')
  )
  foreach ($s in $set) { Invoke-Exe "nssm set $name $($s[0])" { & $Nssm set $name @s | Out-Null } }
  Invoke-Exe "nssm set $name AppEnvironmentExtra" { & $Nssm set $name AppEnvironmentExtra @environment | Out-Null }
}

Set-GeoService 'GeoAssets-API' $node '..\node_modules\tsx\dist\cli.mjs --env-file-if-exists=../.env src/server.ts' `
  (Join-Path $AppDir 'server') $pgService @('NODE_ENV=production') (Join-Path $logDir 'api.log')

$site = if ($settings['SITE_ADDRESS']) { $settings['SITE_ADDRESS'] } else { 'localhost' }
Set-GeoService 'GeoAssets-Web' $Caddy 'run --config scripts\windows\Caddyfile --adapter caddyfile' $AppDir 'GeoAssets-API' `
  @("SITE_ADDRESS=$site", "GEO_WEB_ROOT=$(ConvertTo-Fwd (Join-Path $AppDir 'web\dist'))", "GEO_LOG_DIR=$(ConvertTo-Fwd $logDir)", "XDG_DATA_HOME=$(ConvertTo-Fwd $dataDir)") `
  (Join-Path $logDir 'web.log')

# 4. Firewall: only HTTP and HTTPS come in (3000 and 5432 stay closed to the network)
foreach ($port in 80, 443) {
  $rule = "GeoAssets HTTP(S) $port"
  if (-not (Get-NetFirewallRule -DisplayName $rule -ErrorAction SilentlyContinue)) {
    New-NetFirewallRule -DisplayName $rule -Direction Inbound -Protocol TCP -LocalPort $port -Action Allow | Out-Null
  }
}

# 5. Nightly backup task (runs as SYSTEM, whether or not anyone is logged in)
$time = if ($settings['BACKUP_TIME']) { $settings['BACKUP_TIME'] } else { '02:00' }
$action = New-ScheduledTaskAction -Execute 'powershell.exe' `
  -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$(Join-Path $PSScriptRoot 'backup.ps1')`""
$trigger = New-ScheduledTaskTrigger -Daily -At $time
Register-ScheduledTask -TaskName 'GeoAssets-Backup' -Action $action -Trigger $trigger `
  -User 'NT AUTHORITY\SYSTEM' -RunLevel Highest -Force | Out-Null

# 6. Start and check
Start-Service 'GeoAssets-API'
$ok = $false
foreach ($i in 1..30) {
  Start-Sleep -Seconds 2
  try { $ok = (Invoke-WebRequest 'http://127.0.0.1:3000/api/health' -UseBasicParsing -TimeoutSec 3).StatusCode -eq 200 } catch { }
  if ($ok) { break }
}
if (-not $ok) { throw "The API did not answer on /api/health within 60 s. See $logDir\api.log." }
Start-Service 'GeoAssets-Web'
Get-Service 'GeoAssets-*', $pgService | Format-Table Name, Status, StartType -AutoSize
Write-Host "GeoAssets is running: https://$(($site -split ',')[0].Trim())" -ForegroundColor Green
Write-Host 'First time only: create the administrator (the Kingdom boundary is loaded by db:migrate; deployment-windows-native.md, section 6).'
