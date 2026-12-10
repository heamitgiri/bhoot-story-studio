@echo off
rem Installs the bhoot-story-studio plugin into Antigravity (agy CLI if present, else copies it into your .gemini plugins folder).
cd /d "%~dp0"
echo %~dp0 | find /i "\AppData\Local\Temp\" >nul && (
  echo.
  echo  You opened this from INSIDE the zip.
  echo  Right-click the zip -^> Extract All, open the extracted folder, then double-click INSTALL-ANTIGRAVITY-PLUGIN.bat again.
  pause
  exit /b 1
)
if not exist "%~dp0skills\threejs-story-shorts\scripts\install-plugin.ps1" (
  echo  Missing file: skills\threejs-story-shorts\scripts\install-plugin.ps1 - extract the whole zip again.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0skills\threejs-story-shorts\scripts\install-plugin.ps1"
if errorlevel 1 pause
