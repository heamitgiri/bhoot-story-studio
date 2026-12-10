@echo off
rem One-time setup: installs Node, Python, FFmpeg, Chrome, the studio engine and saves your ai33 key (hidden).
cd /d "%~dp0"
echo %~dp0 | find /i "\AppData\Local\Temp\" >nul && (
  echo.
  echo  You opened this from INSIDE the zip.
  echo  Right-click the zip -^> Extract All, open the extracted folder, then double-click SETUP-WINDOWS.bat again.
  pause
  exit /b 1
)
if not exist "%~dp0skills\threejs-story-shorts\scripts\setup.ps1" (
  echo  Missing file: skills\threejs-story-shorts\scripts\setup.ps1 - extract the whole zip again.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0skills\threejs-story-shorts\scripts\setup.ps1"
if errorlevel 1 pause
