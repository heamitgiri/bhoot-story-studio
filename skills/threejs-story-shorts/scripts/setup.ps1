# BHOOT STORY STUDIO - one-time setup on a Windows PC (PowerShell 5+ / Windows 10-11).
# Double-click SETUP-WINDOWS.bat (it runs this file). It:
#   1. installs Node.js LTS, Python 3.12, FFmpeg and Google Chrome with winget (skips anything already there)
#   2. installs the Python libraries (numpy, pillow) and turns on UTF-8 for Python (Hindi text)
#   3. runs npm install for the studio engine and downloads a free caption font (Poppins Black, SIL OFL)
#   4. asks for your ai33.pro API key HIDDEN and saves it only to %USERPROFILE%\.ai33_key (only your Windows user can read it)
#   5. renders one test frame to prove Chrome + WebGL + ffmpeg work
# The key is never shown, never printed, never sent to the AI agent. Never paste it into the Antigravity chat.
param([switch]$NoPause, [switch]$NoKey)   # -NoPause -NoKey: unattended run (remote/SSH); the user saves the key later by running setup normally
$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12   # old Windows 10: downloads fail without TLS 1.2
$ProgressPreference = 'SilentlyContinue'                                            # Invoke-WebRequest is 10x faster without the progress bar
# this file lives in <skill>\scripts\ - works from the workspace package (.agents\skills\...) and from an installed Antigravity plugin
$SKILL = Split-Path -Parent $PSScriptRoot
$ENG   = Join-Path $SKILL 'engine\studio'
# a log on the Desktop the user can send if anything fails (the key is typed as a SecureString and never appears in it)
$LOG = Join-Path ([Environment]::GetFolderPath('Desktop')) 'bhoot-setup-log.txt'
try { Start-Transcript -Path $LOG -Force | Out-Null } catch {}
function Say($m) { Write-Host "`n== $m" -ForegroundColor Cyan }
function Ok($m)  { Write-Host "   OK  $m" -ForegroundColor Green }
function Warn($m){ Write-Host "   !!  $m" -ForegroundColor Yellow }
function Have($c){ [bool](Get-Command $c -ErrorAction SilentlyContinue) }
function Done($code) { try { Stop-Transcript | Out-Null } catch {}; if ($code) { Write-Host "`nSetup stopped. Log: $LOG  (send this file or a screenshot)" -ForegroundColor Yellow }; if (-not $NoPause) { Read-Host 'Press Enter to close' }; exit $code }
trap { Write-Host "`nERROR: $_" -ForegroundColor Red; Write-Host ($_.InvocationInfo.PositionMessage); Done 1 }
function RefreshPath { $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User') + ';' + "$env:LOCALAPPDATA\Microsoft\WinGet\Links" }
function AddUserPath($dir) { $u = [Environment]::GetEnvironmentVariable('Path','User'); if (-not $u) { $u = '' }; if ($u -notlike "*$dir*") { [Environment]::SetEnvironmentVariable('Path', ($u.TrimEnd(';') + ';' + $dir), 'User') }; RefreshPath }
$HAS_WINGET = Have 'winget'
function WingetInstall($id, $name) {
  if (-not $HAS_WINGET) { return }
  Write-Host "   installing $name ($id) with winget ..."
  winget install --id $id -e --silent --accept-source-agreements --accept-package-agreements | Out-Host
  RefreshPath
}
function Fetch($url, $out) { Write-Host "   downloading $url"; Invoke-WebRequest -UseBasicParsing $url -OutFile $out }
# a REAL Python 3 (the WindowsApps 'python.exe' alias only opens the Microsoft Store)
function FindPython { foreach ($c in 'python','py') { if (Have $c) { try { $v = (& $c -c "import sys;print(sys.version_info[0])" 2>$null | Out-String).Trim(); if ($v -eq '3') { return $c } } catch {} } }; return $null }

Say "Checks: folder, Windows, path length"
if ($PSScriptRoot -like "*\AppData\Local\Temp\*") { Warn "You ran this from INSIDE the zip. Right-click the zip -> Extract All, open the extracted folder, then double-click SETUP-WINDOWS.bat."; Done 1 }
Ok ("Windows " + [Environment]::OSVersion.Version + ", PowerShell " + $PSVersionTable.PSVersion)
if ($ENG.Length -gt 110) {
  Warn "This folder path is very long ($($ENG.Length) chars). npm can fail on Windows paths over 260 chars."
  Warn "Best: move the folder to C:\BhootStudio (short path) and run SETUP-WINDOWS.bat again. Trying anyway ..."
  try { if ((Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem').LongPathsEnabled -ne 1) { Warn "Long paths are OFF in Windows. An admin can turn them on: Group Policy 'Enable Win32 long paths'." } } catch {}
}
if ($ENG -match '[^\x00-\x7F]') { Warn "The folder path has non-English letters; if npm fails, move it to C:\BhootStudio." }

Say "0/6 winget (Windows package manager)"
if ($HAS_WINGET) { Ok (winget --version) } else { Warn "winget not found: using direct downloads instead (slower, same result)." }

Say "1/6 Node.js (>= 18)"
$nodeOk = $false
if (Have 'node') { try { $nodeOk = ([int]((node -p "process.versions.node.split('.')[0]") 2>$null) -ge 18) } catch {} }
if (-not $nodeOk) { WingetInstall 'OpenJS.NodeJS.LTS' 'Node.js LTS'
  if (-not (Have 'node')) { $msi = "$env:TEMP\node-lts.msi"; Fetch 'https://nodejs.org/dist/v22.12.0/node-v22.12.0-x64.msi' $msi
    Start-Process msiexec.exe -Wait -ArgumentList "/i `"$msi`" /qb"; RefreshPath; if (Test-Path "$env:ProgramFiles\nodejs\node.exe") { AddUserPath "$env:ProgramFiles\nodejs" } } }
if (-not (Have 'node')) { Warn "Node not on PATH yet - close this window and run SETUP-WINDOWS.bat again."; Done 1 }
Ok ("node " + (node -v))

Say "2/6 Python 3 + numpy + pillow"
$py = FindPython
if (-not $py) { WingetInstall 'Python.Python.3.12' 'Python 3.12'; $py = FindPython }
if (-not $py) { $exe = "$env:TEMP\python-3.12.exe"; Fetch 'https://www.python.org/ftp/python/3.12.8/python-3.12.8-amd64.exe' $exe
  Start-Process $exe -Wait -ArgumentList '/passive InstallAllUsers=0 PrependPath=1 Include_launcher=1'; RefreshPath; $py = FindPython }
if (-not $py) { Warn "Python not found yet. If Windows opens the Store when you type python: Settings -> Apps -> Advanced app settings -> App execution aliases -> turn OFF python.exe and python3.exe. Then run SETUP-WINDOWS.bat again."; Done 1 }
if ($py -eq 'py') { Warn "Python is reachable as 'py' (not 'python'): the agent will use 'py' in commands." }
& $py -m pip install --user --upgrade --quiet numpy pillow | Out-Host
& $py -c "import numpy, PIL; print('   OK  numpy', numpy.__version__, '/ pillow', PIL.__version__)"
# Hindi text in JSON/console: make Python always use UTF-8 (otherwise Windows uses cp1252 and Devanagari breaks)
[Environment]::SetEnvironmentVariable('PYTHONUTF8', '1', 'User'); $env:PYTHONUTF8 = '1'; Ok "PYTHONUTF8=1 (Hindi safe)"

Say "3/6 FFmpeg"
if (-not (Have 'ffmpeg')) { WingetInstall 'Gyan.FFmpeg' 'FFmpeg' }
if (-not (Have 'ffmpeg')) { $z = "$env:TEMP\ffmpeg.zip"; $dst = "$HOME\ffmpeg"; Fetch 'https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip' $z
  Expand-Archive -Force $z $dst; $bin = Get-ChildItem $dst -Recurse -Filter ffmpeg.exe | Select-Object -First 1; if ($bin) { AddUserPath $bin.DirectoryName } }
if (-not (Have 'ffmpeg')) { Warn "ffmpeg not on PATH yet - close this window and run SETUP-WINDOWS.bat again."; Done 1 }
Ok ((ffmpeg -version | Select-Object -First 1))

Say "4/6 Chrome & Git (rendering + team updates)"
if (-not (Have 'git')) { try { WingetInstall 'Git.Git' 'Git' } catch {} }
if (Have 'git') { Ok ("git " + ((git --version) -replace 'git version ','')) } else { Warn "Git not installed yet (optional for UPDATE-PLUGIN.bat): https://git-scm.com/download/win" }
$chromePaths = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe")
$chrome = $chromePaths | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $chrome) { try { WingetInstall 'Google.Chrome' 'Google Chrome' } catch {}; $chrome = $chromePaths | Where-Object { Test-Path $_ } | Select-Object -First 1 }
if (-not $chrome) { Write-Host "   downloading a private Chrome for Testing ..."; npx -y '@puppeteer/browsers' install chrome@stable --path "$HOME\.cache\story-studio" | Out-Host; Ok "Chrome for Testing in $HOME\.cache\story-studio" }
else { Ok $chrome; if ($chrome -like "$env:LOCALAPPDATA*") { [Environment]::SetEnvironmentVariable('CHROME_PATH', $chrome, 'User'); $env:CHROME_PATH = $chrome } }

Say "5/6 Studio engine (npm install + caption font)"
Push-Location $ENG
npm install --silent --no-audit --no-fund | Out-Host
New-Item -ItemType Directory -Force -Path fonts | Out-Null
if (-not (Test-Path 'fonts\Caption.ttf') -and -not (Test-Path 'fonts\Graphik-Black.ttf')) {
  try { Invoke-WebRequest -UseBasicParsing 'https://github.com/google/fonts/raw/main/ofl/poppins/Poppins-Black.ttf' -OutFile 'fonts\Caption.ttf'; Ok "caption font (Poppins Black, OFL)" }
  catch { Warn "font download failed: put any bold .ttf at $ENG\fonts\Caption.ttf" }
}
Pop-Location
Ok "engine ready: $ENG"

Say "6/6 ai33.pro API key (typed hidden, saved only on this PC)"
$keyFile = Join-Path $HOME '.ai33_key'
if ($NoKey) { Warn "key step skipped (-NoKey): double-click SETUP-WINDOWS.bat once to save the ai33 key" }
elseif ((Test-Path $keyFile) -and ((Get-Item $keyFile).Length -gt 10)) { Ok "key already saved in $keyFile (not shown)" }
else {
  Write-Host "   Get it from https://ai33.pro (dashboard -> API key). Typing is hidden. Never paste it in the AI chat."
  $sec = Read-Host '   Paste your ai33.pro API key and press Enter' -AsSecureString
  $b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
  try { $plain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($b).Trim() } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b) }
  if ($plain.Length -lt 10) { Warn "That looks too short - run setup again to save the key."; }
  else {
    [IO.File]::WriteAllText($keyFile, $plain); $plain = $null
    icacls $keyFile /inheritance:r /grant:r "$($env:USERNAME):F" | Out-Null   # only this Windows user can read it
    Ok "key saved to $keyFile (hidden, owner-only)"
  }
}

Say "Test render (Chrome + WebGL + ffmpeg)"
Push-Location $ENG
try { node render.mjs stills 1 --page banglatest.html --w 960 --h 540 | Select-Object -Last 2 | Out-Host
  if (Test-Path 'out\still_1.00.png') { Ok "test frame: $ENG\out\still_1.00.png" } else { Warn "no test frame - see the messages above" } }
catch { Warn "test render failed: $_" }
Pop-Location

Write-Host "`nSETUP DONE." -ForegroundColor Green
Write-Host "Now open your video folder in Antigravity and say in the agent chat:  studio demo chalao  (quick test video)  or  naya bhoot video banao  (full flow)"
Done 0
