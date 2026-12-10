# One-click update for Bhoot Story Studio (Windows employees: double-click UPDATE-PLUGIN.bat).
# 1) Pulls latest plugin/skills/rules from GitHub (git pull --ff-only)
# 2) Updates Antigravity plugin (~/.gemini/config/plugins/bhoot-story-studio) without touching ~/.ai33_key
param([switch]$NoPause)
$ErrorActionPreference = 'Stop'
function Say($m) { Write-Host "`n== $m" -ForegroundColor Cyan }
function Ok($m)  { Write-Host "   OK  $m" -ForegroundColor Green }
function Warn($m){ Write-Host "   !!  $m" -ForegroundColor Yellow }
function Done($code) { if (-not $NoPause) { Read-Host "`nPress Enter to close" }; exit $code }
trap { Write-Host "`nERROR: $_" -ForegroundColor Red; Done 1 }

$SKILL = Split-Path -Parent $PSScriptRoot
$ROOT  = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
# Support both plugin layout (root = plugin) and workspace layout (root/.agents/skills/...)
$GIT_ROOT = $ROOT
if (-not (Test-Path (Join-Path $GIT_ROOT '.git'))) {
  $up = Split-Path -Parent $GIT_ROOT
  if (Test-Path (Join-Path $up '.git')) { $GIT_ROOT = $up }
}

if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  if (Get-Command winget -ErrorAction SilentlyContinue) {
    Say "Installing Git for Windows (one time)"
    winget install --id Git.Git -e --silent --accept-source-agreements --accept-package-agreements | Out-Host
    $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User') + ';C:\Program Files\Git\cmd'
  }
}
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  Warn "Git not found. Install Git (https://git-scm.com/download/win) and run UPDATE-PLUGIN.bat again."; Done 1
}

Say "Checking GitHub updates in $GIT_ROOT"
Push-Location $GIT_ROOT
if (-not (Test-Path '.git')) {
  Warn "This folder was downloaded as a zip (not git clone). Clone the GitHub repo once with 'git clone <repo-url>' so 1-click updates work."
  Done 1
}
git pull --ff-only origin main | Out-Host
Pop-Location
Ok "Latest files pulled from GitHub (your .ai33_key was NOT touched)"

$inst = Join-Path $PSScriptRoot 'install-plugin.ps1'
if ((Test-Path (Join-Path $GIT_ROOT 'plugin.json')) -and (Test-Path $inst)) {
  Say "Refreshing installed Antigravity plugin"
  & $inst -NoPause -NoKey | Out-Host
}

Write-Host "`nUPDATE COMPLETE. Restart/reload Antigravity if it was open." -ForegroundColor Green
Done 0
