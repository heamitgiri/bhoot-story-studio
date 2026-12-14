---
name: studio-setup
description: Set up or verify the Blender 5.3 2D Cutout Studio on this PC (Blender 5.x, FFmpeg, Python 3 + numpy/pillow/opencv, ai33.pro key) and run a test render.
---
# Studio setup check
STUDIO = the `threejs-story-shorts` skill folder (`../threejs-story-shorts/` relative to this SKILL.md). Windows: `python` (or `py`) + PowerShell. Mac/Linux: `python3` + bash. Hinglish with the user. NEVER read, print, or ask for `~/.ai33_key`.

1. Verify dependencies one by one:
   - **Blender (`>= 5.0`):** Mac `/Applications/Blender.app/Contents/MacOS/Blender --version`, Windows `blender --version`
   - **FFmpeg:** `ffmpeg -version`
   - **Python 3 + libs:** `python3 -c "import numpy, PIL, cv2; print('ok')"` (`python` on Windows)
   - **ai33 key existence only:** Mac/Linux `test -s ~/.ai33_key && echo yes`, Windows `Test-Path $HOME\.ai33_key`
2. If anything is missing, ask the USER to run the installer in their own terminal (key stays hidden):
   - Mac/Linux: `bash "STUDIO/scripts/setup.sh"`
   - Windows: double-click `SETUP-WINDOWS.bat` or run `powershell -ExecutionPolicy Bypass -File "STUDIO\scripts\setup.ps1"`
3. Run a headless Blender 5.3 GP v3 test frame check importing `STUDIO/engine/blender2d/cutout_core.py` (`--python-exit-code 1`) and verify `cutout_core` + `bx_gp` + `pixel_qc` load cleanly.
4. Report ready in Hinglish: `"Setup ready — studio-demo ya naya-video bolo!"`.
