# Shared helpers for the native Windows scripts (dot-sourced; not run on its own).
$ErrorActionPreference = 'Stop'
$script:AppDir = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$script:EnvFile = Join-Path $AppDir '.env'

function Read-GeoEnv {
  if (-not (Test-Path $EnvFile)) { throw "app\.env not found. Run setup-database.ps1 first." }
  $values = @{}
  foreach ($line in Get-Content $EnvFile) {
    if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') { $values[$Matches[1]] = $Matches[2].Trim() }
  }
  $values
}

# Host, port, owner user and password, database name from DATABASE_URL.
function Get-DbParts([hashtable]$settings) {
  $u = [Uri]$settings['DATABASE_URL']
  $userInfo = $u.UserInfo -split ':', 2
  @{
    Host = $u.Host; Port = $u.Port; Db = $u.AbsolutePath.TrimStart('/')
    User = [Uri]::UnescapeDataString($userInfo[0]); Password = [Uri]::UnescapeDataString($userInfo[1])
  }
}

function Get-PgBin([string]$pgBin) {
  if ($pgBin) { return $pgBin }
  $found = Get-ChildItem "$env:ProgramFiles\PostgreSQL\*\bin\psql.exe" -ErrorAction SilentlyContinue |
    Sort-Object FullName -Descending | Select-Object -First 1
  if (-not $found) { throw 'PostgreSQL was not found under Program Files. Install PostgreSQL 16 or pass -PgBin.' }
  $found.DirectoryName
}

function Get-DataDir([hashtable]$settings) {
  if (-not $settings['DATA_DIR']) { throw 'DATA_DIR is not set in app\.env. Run setup-database.ps1 first.' }
  $settings['DATA_DIR']
}

# Runs a native program. Its stderr (npm, nssm, pg_dump progress) must not become a fatal error when the
# script's output is redirected (Windows PowerShell 5.1); the exit code is what counts.
function Invoke-Exe([string]$what, [scriptblock]$command) {
  $ErrorActionPreference = 'Continue'
  & $command
  if ($LASTEXITCODE -ne 0) { throw "$what failed (exit $LASTEXITCODE)." }
}

function ConvertTo-Fwd([string]$path) { $path -replace '\\', '/' }

function Write-GeoLog([string]$file, [string]$message) {
  $line = "[{0}] {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $message
  Add-Content -Path $file -Value $line -Encoding UTF8
  Write-Host $line
}
