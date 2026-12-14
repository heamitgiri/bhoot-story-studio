# STORY STUDIO v2.1.0 - Windows one-time setup (Blender 5.x + Python + numpy/pillow/opencv + FFmpeg + ~/.ai33_key).
param([switch]$NoPause, [switch]$NoKey)
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ProgressPreference = 'SilentlyContinue'
$LOG = Join-Path ([Environment]::GetFolderPath('Desktop')) 'bhoot-setup-log.txt'
try { Start-Transcript -Path $LOG -Force | Out-Null } catch {}
function Say($m) { Write-Host "`n== $m" -ForegroundColor Cyan }
function Ok($m)  { Write-Host "   OK  $m" -ForegroundColor Green }
function Warn($m){ Write-Host "   !!  $m" -ForegroundColor Yellow }
function Have($c){ [bool](Get-Command $c -ErrorAction SilentlyContinue) }
function Done($code) { try { Stop-Transcript | Out-Null } catch {}; if ($code) { Write-Host "`nSetup stopped. Log: $LOG" -ForegroundColor Yellow }; if (-not $NoPause) { Read-Host 'Press Enter to close' }; exit $code }
trap { Write-Host "`nERROR: $_" -ForegroundColor Red; Done 1 }
function RefreshPath { $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User') + ';C:\Program Files\Blender Foundation\Blender 5.3' }
function FindPython { foreach ($c in 'python','py') { if (Have $c) { try { $v = (& $c -c "import sys;print(sys.version_info[0])" 2>$null | Out-String).Trim(); if ($v -eq '3') { return $c } } catch {} } }; return $null }

Say "1/4 Blender (>= 5.0)"
if (-not (Have 'blender')) {
  if (Have 'winget') { try { winget install --id BlenderFoundation.Blender -e --silent --accept-source-agreements --accept-package-agreements | Out-Host; RefreshPath } catch {} }
}
if (-not (Have 'blender')) { Warn "Install Blender 5.x from https://www.blender.org/download/ and add to PATH, then re-run SETUP-WINDOWS.bat."; Done 1 }
Ok ((blender --version | Select-Object -First 1))

Say "2/4 Python 3 + numpy + pillow + opencv-python"
$py = FindPython
if (-not $py -and (Have 'winget')) { winget install --id Python.Python.3.12 -e --silent --accept-source-agreements --accept-package-agreements | Out-Host; RefreshPath; $py = FindPython }
if (-not $py) { Warn "Python 3 not found. Disable Windows Store aliases for python.exe and install Python 3.12."; Done 1 }
& $py -m pip install --user --upgrade --quiet numpy pillow opencv-python | Out-Host
& $py -c "import numpy, PIL, cv2; print('   OK  numpy', numpy.__version__, '/ pillow', PIL.__version__, '/ cv2', cv2.__version__)"
[Environment]::SetEnvironmentVariable('PYTHONUTF8', '1', 'User'); $env:PYTHONUTF8 = '1'; Ok "PYTHONUTF8=1"

Say "3/4 FFmpeg"
if (-not (Have 'ffmpeg') -and (Have 'winget')) { winget install --id Gyan.FFmpeg -e --silent --accept-source-agreements --accept-package-agreements | Out-Host; RefreshPath }
if (-not (Have 'ffmpeg')) { Warn "ffmpeg not on PATH yet - close window and run SETUP-WINDOWS.bat again."; Done 1 }
Ok ((ffmpeg -version | Select-Object -First 1))

Say "4/4 ai33.pro API key"
$keyFile = Join-Path $HOME '.ai33_key'
if (-not $NoKey) {
  if (Test-Path $keyFile) { Ok "Key already saved in $keyFile (not shown)" }
  else {
    $sec = Read-Host -Prompt "Paste ai33.pro API key (hidden input)" -AsSecureString
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
    $raw = [Runtime.InteropServices.Marshal]::PtrToStringAuto($ptr)
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr)
    if (-not $raw) { Warn "Empty key"; Done 1 }
    [IO.File]::WriteAllText($keyFile, $raw.Trim(), [Text.UTF8Encoding]::new($false))
    icacls $keyFile /inheritance:r /grant:r "${env:USERNAME}:F" | Out-Null
    Ok "Key saved securely to $keyFile"
  }
}
Write-Host "`nSetup complete!" -ForegroundColor Green
Done 0
