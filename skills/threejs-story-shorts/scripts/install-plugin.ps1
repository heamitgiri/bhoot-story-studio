# Install the bhoot-story-studio Agent Plugin into Antigravity on Windows (double-click INSTALL-ANTIGRAVITY-PLUGIN.bat).
# 1) uses the agy CLI if it is there, 2) otherwise copies the plugin into %USERPROFILE%\.gemini\config\plugins\bhoot-story-studio.
param([switch]$NoPause, [switch]$NoKey)   # -NoPause -NoKey: unattended run (remote/SSH); the user saves the key later by running setup normally
$ErrorActionPreference = 'Stop'
$LOG = Join-Path ([Environment]::GetFolderPath('Desktop')) 'bhoot-plugin-install-log.txt'
try { Start-Transcript -Path $LOG -Force | Out-Null } catch {}
function Done($code) { try { Stop-Transcript | Out-Null } catch {}; if ($code) { Write-Host "`nStopped. Log: $LOG (send this file or a screenshot)" -ForegroundColor Yellow }; if (-not $NoPause) { Read-Host 'Press Enter to close' }; exit $code }
trap { Write-Host "`nERROR: $_" -ForegroundColor Red; Done 1 }
$PLUGIN = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
if ($PSScriptRoot -like "*\AppData\Local\Temp\*") { Write-Host "You ran this from INSIDE the zip. Right-click the zip -> Extract All, then run the .bat from the extracted folder." -ForegroundColor Yellow; Done 1 }
if (-not (Test-Path (Join-Path $PLUGIN 'plugin.json'))) {
  Write-Host "This folder is the WORKSPACE package, not the plugin. Just open this folder in Antigravity (File -> Open Folder); its .agents\ skills load by themselves." -ForegroundColor Yellow; Done 0 }
Write-Host "Plugin folder: $PLUGIN"
$dst = Join-Path $HOME '.gemini\config\plugins\bhoot-story-studio'
$engDst = Join-Path $dst 'skills\threejs-story-shorts\engine\studio'
$keep = Join-Path $env:TEMP ('bhoot_keep_' + [guid]::NewGuid().ToString('N').Substring(0,8))
$saved = $false
if (Test-Path $engDst) {
  foreach ($sub in @('node_modules', 'fonts')) {
    $sp = Join-Path $engDst $sub
    if (Test-Path $sp) { New-Item -ItemType Directory -Force -Path $keep | Out-Null; Move-Item -Force $sp (Join-Path $keep $sub); $saved = $true }
  }
}
$agy = $null
foreach ($c in @((Get-Command agy -ErrorAction SilentlyContinue).Source, "$HOME\.gemini\bin\agy.exe", "$HOME\.gemini\bin\agy.cmd", "$env:LOCALAPPDATA\Programs\Antigravity\bin\agy.cmd")) { if ($c -and (Test-Path $c)) { $agy = $c; break } }
$done = $false
if ($agy) {
  Write-Host "Using agy CLI: $agy"
  try { & $agy plugin install $PLUGIN | Out-Host; if ($LASTEXITCODE -eq 0) { $done = $true } } catch { Write-Host "agy install failed: $_ - copying instead" -ForegroundColor Yellow }
}
if (-not $done) {
  if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }
  New-Item -ItemType Directory -Force -Path $dst | Out-Null
  Copy-Item -Recurse -Force (Join-Path $PLUGIN '*') $dst
  Write-Host "Copied to $dst"
}
if ($saved) {
  New-Item -ItemType Directory -Force -Path $engDst | Out-Null
  foreach ($sub in @('node_modules', 'fonts')) {
    $kp = Join-Path $keep $sub; $tp = Join-Path $engDst $sub
    if ((Test-Path $kp) -and (-not (Test-Path $tp))) { Move-Item -Force $kp $tp }
  }
  Remove-Item -Recurse -Force $keep -ErrorAction SilentlyContinue
}
Write-Host "`nPLUGIN INSTALLED. Close and reopen Antigravity, then run SETUP-WINDOWS.bat once (tools + key)." -ForegroundColor Green
Write-Host "Check: in the agent chat ask  'bhoot-story-studio ki skills list karo'."
Done 0
