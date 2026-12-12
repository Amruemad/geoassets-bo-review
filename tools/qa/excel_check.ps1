# TC-239 (US-033 AC5) and TC-283 (US-036 AC2) on the installed Excel 2016, through Excel's COM automation.
# TC-239: the template opens with no repair prompt, its category and status columns are drop-down lists, it saves as
#         "CSV (Comma delimited)" with the sample rows (names prefixed QA110 XL), and that CSV imports with the named photo.
# TC-283: the import report CSV opened in Excel shows the Arabic reasons as Arabic letters.
# Output: docs/05-testing/evidence/p05/blocked/excel-check.log (+ the files used, in blocked/excel/). Runs against the dev build.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$out = Join-Path $root 'docs\05-testing\evidence\p05\blocked\excel'
New-Item -ItemType Directory -Force $out | Out-Null
$log = Join-Path (Split-Path $out) 'excel-check.log'
Set-Content -Path $log -Value "excel check $(Get-Date -Format s)" -Encoding utf8
function Note($m) { $line = "[$(Get-Date -Format HH:mm:ss)] $m"; Write-Host $line; Add-Content -Path $log -Value $line -Encoding utf8 }
# Excel refuses calls while it is busy (RPC_E_CALL_REJECTED, or 0x800AC472); PowerShell has no COM message filter, so retry.
function X([scriptblock]$call) {
  for ($i = 0; $i -lt 120; $i++) {
    try { return & $call } catch {
      $h = $_.Exception.HResult
      if ($h -ne -2147418111 -and $h -ne -2146777998) { throw }
      Start-Sleep -Milliseconds 500
    }
  }
  throw 'Excel stayed busy for a minute'
}
$py = Join-Path $root '.venv\Scripts\python.exe'
$http = Join-Path $PSScriptRoot 'excel_http.py'
$env:PYTHONIOENCODING = 'utf-8'

$xlsx = Join-Path $out 'geoassets-import-template.xlsx'
Note ('template: ' + (& $py $http template $xlsx))

$xl = New-Object -ComObject Excel.Application
try {
  X { $xl.DisplayAlerts = $false } | Out-Null
  Note "Excel version $(X { $xl.Version }) build $(X { $xl.Build })"
  # Alerts are off: a file that needs repair raises an error here instead of opening.
  $wb = X { $xl.Workbooks.Open($xlsx) }
  $ws = X { $wb.Worksheets.Item(1) }
  $header = X { $ws.Range('A1:I1').Value2 }
  Note "opened: sheets=$(X { $wb.Worksheets.Count }) first='$(X { $ws.Name })' header=$(($header | ForEach-Object { $_ }) -join ',')"
  $catType = X { $ws.Range('B2').Validation.Type }; $catList = X { $ws.Range('B2').Validation.Formula1 }
  $stType = X { $ws.Range('C2').Validation.Type }; $stList = X { $ws.Range('C2').Validation.Formula1 }
  Note "drop-downs: category type=$catType list='$catList'; status type=$stType list='$stList' (3 = list)"
  $lists = ($catType -eq 3) -and ($stType -eq 3)
  $stamp = Get-Date -Format 'HHmmss'
  foreach ($r in 2..4) { $v = X { $ws.Cells.Item($r, 1).Value2 }; X { $ws.Cells.Item($r, 1).Value2 = "QA110 XL $stamp $v" } | Out-Null }
  $photoName = X { $ws.Range('G2').Value2 }
  $csv = Join-Path $out 'template-saved.csv'
  if (Test-Path $csv) { Remove-Item $csv }
  X { $ws.SaveAs($csv, 6) } | Out-Null   # 6 = xlCSV, "CSV (Comma delimited)": the Windows code page (here Arabic, 1256)
  X { $wb.Close($false) } | Out-Null
  Note "saved as CSV (Comma delimited); photo named in row 2: $photoName"

  # The sample photo the template names, as a small JPEG.
  Add-Type -AssemblyName System.Drawing
  $photo = Join-Path $out $photoName
  $bmp = New-Object System.Drawing.Bitmap 320, 240
  $g = [System.Drawing.Graphics]::FromImage($bmp); $g.Clear([System.Drawing.Color]::FromArgb(70, 110, 90)); $g.Dispose()
  $bmp.Save($photo, [System.Drawing.Imaging.ImageFormat]::Jpeg); $bmp.Dispose()

  $report = Join-Path $out 'import-report.csv'
  $res = & $py $http import $csv $photo $report
  Note "import: $res"
  $j = $res | ConvertFrom-Json
  $saved = [int]$j.result.saved + [int]$j.result.saved_nearby
  Note ('TC-239 {0} opened without repair, drop-downs={1}, rows saved={2} of 3' -f $(if ($lists -and $saved -eq 3) { 'PASS' } else { 'FAIL' }), $lists, $saved)

  # TC-283: open the report the way a double-click does (Workbooks.Open on the .csv) and read the rows.
  $wb2 = X { $xl.Workbooks.Open($report) }
  $ws2 = X { $wb2.Worksheets.Item(1) }
  $rows = X { $ws2.UsedRange.Rows.Count }
  $cells = foreach ($r in 1..$rows) { ((X { $ws2.Range("A$($r):D$($r)").Value2 }) | ForEach-Object { $_ }) -join ' | ' }
  $cells | ForEach-Object { Add-Content -Path $log -Value "  $_" -Encoding utf8 }
  $text = $cells -join ' '
  $arabic = $text -match '[؀-ۿ]'
  $broken = $text -match "[ØÙ�]"
  X { $wb2.Close($false) } | Out-Null
  Note ('TC-283 {0} Arabic letters in the report={1}, garbled characters={2}' -f $(if ($arabic -and -not $broken) { 'PASS' } else { 'FAIL' }), $arabic, $broken)
} catch {
  Note "ERROR $_ (line $($_.InvocationInfo.ScriptLineNumber))"
} finally {
  try { $xl.Quit() } catch {}
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($xl)
}
