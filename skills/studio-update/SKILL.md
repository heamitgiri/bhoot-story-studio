---
name: studio-update
description: Pull latest US Comedy 2D Cutout Studio plugin updates from GitHub (heamitgiri/bhoot-story-studio) and refresh the installed Antigravity plugin without touching .ai33_key or active project renders.
---
# Studio Git Auto-Updater
STUDIO = the `threejs-story-shorts` skill folder (`../threejs-story-shorts/` relative to this SKILL.md). Hinglish with the user. NEVER read, print, or ask for `.ai33_key`.

1. Locate cloned GitHub repo (`https://github.com/heamitgiri/bhoot-story-studio.git`): `$HOME/BhootPlugin`, `C:\BhootPlugin`, or current workspace if `.git` remote matches.
2. Pull latest updates & refresh installed Antigravity plugin (`never deletes ~/.ai33_key`):
   - Mac/Linux: `bash "<REPO>/skills/threejs-story-shorts/scripts/update-plugin.sh"`
   - Windows: `powershell -NoProfile -ExecutionPolicy Bypass -File "<REPO>\skills\threejs-story-shorts\scripts\update-plugin.ps1" -NoPause`
3. Show `git -C "<REPO>" log -3 --oneline` in Hinglish and verify `engine/blender2d/` (`cutout_core.py`, `bx_gp.py`, `pixel_qc.py`) synced cleanly.
4. Tell the user: **"Plugin update complete! Nayi chat open karein (ya Antigravity reload karein) taaki latest rules turant active ho jayein."**
