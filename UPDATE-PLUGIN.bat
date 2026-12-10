@echo off
rem Pulls the latest Bhoot Story Studio updates from GitHub and refreshes the installed Antigravity plugin (keeps your .ai33_key untouched).
cd /d "%~dp0"
if not exist "%~dp0skills\threejs-story-shorts\scripts\update-plugin.ps1" (
  echo  Missing file: skills\threejs-story-shorts\scripts\update-plugin.ps1 - pull/clone the repo again.
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0skills\threejs-story-shorts\scripts\update-plugin.ps1"
if errorlevel 1 pause
