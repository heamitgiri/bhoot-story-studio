# Install the bhoot-story-studio Agent Plugin into Antigravity on Windows.
param([switch]$NoPause, [switch]$NoKey)
$ErrorActionPreference = 'Stop'
$LOG = Join-Path ([Environment]::GetFolderPath('Desktop')) 'bhoot-plugin-install-log.txt'
try { Start-Transcript -Path $LOG -Force | Out-Null } catch {}
function Done($code) { try { Stop-Transcript | Out-Null } catch {}; if ($code) { Write-Host "`nStopped. Log: $LOG" -ForegroundColor Yellow }; if (-not $NoPause) { Read-Host 'Press Enter to close' }; exit $code }
trap { Write-Host "`nERROR: $_" -ForegroundColor Red; Done 1 }

$PLUGIN = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
if ($PSScriptRoot -like "*\AppData\Local\Temp\*") { Write-Host "Extract All first before running .bat." -ForegroundColor Yellow; Done 1 }
if (-not (Test-Path (Join-Path $PLUGIN 'plugin.json'))) {
  Write-Host "Open this folder directly in Antigravity (workspace mode)." -ForegroundColor Yellow; Done 0
}
$dst = Join-Path $HOME '.gemini\config\plugins\bhoot-story-studio'
$agy = $null
foreach ($c in @((Get-Command agy -ErrorAction SilentlyContinue).Source, "$HOME\.gemini\bin\agy.exe", "$HOME\.gemini\bin\agy.cmd", "$env:LOCALAPPDATA\Programs\Antigravity\bin\agy.cmd")) {
  if ($c -and (Test-Path $c)) { $agy = $c; break }
}
$done = $false
if ($agy) {
  try { & $agy plugin install $PLUGIN | Out-Host; if ($LASTEXITCODE -eq 0) { $done = $true } } catch {}
}
if (-not $done) {
  if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }
  New-Item -ItemType Directory -Force -Path $dst | Out-Null
  Copy-Item -Recurse -Force (Join-Path $PLUGIN '*') $dst -Exclude '__pycache__','*.blend1'
  Write-Host "Copied to $dst"
}
Write-Host "`nPLUGIN INSTALLED. Close and reopen Antigravity, then run SETUP-WINDOWS.bat once." -ForegroundColor Green
Done 0
