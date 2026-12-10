---
name: studio-setup
description: Set up or check the Bhoot Story Studio on this PC (Node, Python, FFmpeg, Chrome, engine, ai33 key) and render a test frame. Use when the user says setup, install, or the studio does not work.
---
# Studio setup check
STUDIO = the `threejs-story-shorts` skill folder, which sits next to this skill folder (`../threejs-story-shorts/`, relative to this SKILL.md). Resolve it to an absolute path first and use that path in every command below. Windows: use `python` (or `py`) and PowerShell. Mac/Linux: use `python3` and bash. Talk to the user in Hinglish. NEVER read, print or ask for the ai33 key: only test whether `~/.ai33_key` exists.

1. Run the checks one at a time and report each one: `node -v` (>= 18), `ffmpeg -version`, `python -c "import numpy, PIL; print('ok')"`.
   For the key, run only the existence test: Windows `Test-Path $HOME\.ai33_key`, Mac/Linux `test -s ~/.ai33_key && echo yes`.
2. If anything is missing, ask the USER to run the installer in their own terminal, because it types the key hidden:
   - Windows: double-click `SETUP-WINDOWS.bat` if the workspace has it, or run `powershell -ExecutionPolicy Bypass -File "STUDIO\scripts\setup.ps1"`
   - Mac/Linux: `bash "STUDIO/scripts/setup.sh"`
   Never ask for the key in chat.
3. If `STUDIO/engine/studio/node_modules` is missing, run `npm install` in `STUDIO/engine/studio`.
4. Test frame: in `STUDIO/engine/studio` run `node render.mjs stills 1 --page banglatest.html --w 960 --h 540`. Open `out/still_1.00.png` and check it shows the Bengal village plate.
5. Say "Setup ready - studio demo ya naya video bolo".
6. **Windows trouble?** The installer writes `bhoot-setup-log.txt` (plugin installer: `bhoot-plugin-install-log.txt`) on the Desktop; the key never appears in it. Read that log and fix by the cause:
   - ran from inside the zip -> Extract All first; very long or non-English folder path -> move it to `C:\BhootStudio`;
   - `python` opens the Store -> turn off the python.exe / python3.exe App execution aliases; no winget -> the installer downloads Node / Python / FFmpeg directly;
   - SmartScreen "Windows protected your PC" -> More info -> Run anyway (the user does this; never bypass security for them);
   - plugin not showing in Antigravity -> run `INSTALL-ANTIGRAVITY-PLUGIN.bat` from the extracted plugin folder, then restart Antigravity.
