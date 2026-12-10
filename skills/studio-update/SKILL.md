---
name: studio-update
description: Pull latest Bhoot Story Studio plugin updates from the team GitHub repo (heamitgiri/bhoot-story-studio), refresh the installed Antigravity plugin without touching .ai33_key or node_modules/fonts, and optionally sync engine updates into an active project. Use whenever an employee says "update le lo", "git se update karo", "update aa gaya hai", "plugin update", or pastes the team repo URL.
---
# Studio Git Auto-Updater (for team members / employees)
STUDIO = the `threejs-story-shorts` skill folder next to this skill (`../threejs-story-shorts/`, relative to this SKILL.md). Talk to the user in Hinglish. NEVER read, print, or ask for `.ai33_key`.

## When updating an existing setup ("update le lo" / "git se update karo" / "update aa gaya hai"):
1. **Locate the cloned Git repo** on this PC (`https://github.com/heamitgiri/bhoot-story-studio.git`):
   - Windows checks (in order): `C:\BhootPlugin`, `$HOME\BhootPlugin`, `$HOME\Documents\BhootPlugin`, `D:\BhootPlugin`, OR current workspace if `.git` remote matches `bhoot-story-studio`.
   - Mac/Linux checks: `$HOME/BhootPlugin`, `$HOME/Documents/Bhoot-Studio/work/bhoot-story-studio-git`, OR current workspace if `.git` remote matches `bhoot-story-studio`.
   - If no clone exists yet, tell the user you are cloning `https://github.com/heamitgiri/bhoot-story-studio.git` into `C:\BhootPlugin` (Windows) / `~/BhootPlugin` (Mac) once (GitHub login/browser auth popup may appear once).
2. **Pull latest updates & refresh plugin** (never deletes `.ai33_key`, `node_modules`, `fonts`, or `videos`):
   - **Windows PowerShell:** run `powershell -NoProfile -ExecutionPolicy Bypass -File "<REPO>\skills\threejs-story-shorts\scripts\update-plugin.ps1" -NoPause`
   - **Mac/Linux bash:** run `bash "<REPO>/skills/threejs-story-shorts/scripts/update-plugin.sh"`
3. **Ensure dependencies intact:** If `STUDIO/engine/studio/node_modules` is missing (first time or new dependency), run `npm install --no-audit --no-fund` inside `STUDIO/engine/studio`.
4. **Show what changed:** Run `git -C "<REPO>" log -3 --oneline` and summarize in Hinglish what updates came down.
5. **Active project check:** If the user currently has a video project folder open (contains `render.mjs` and `src/`), ask cleanly: *"Kya aapke current project ke engine files (`src/actor.js, motion.js, bust.js, figure.js, ambient.js, stage.js, lineqc.js, isovillage.js, crowd.js`) bhi latest update se refresh kar doon?"* (Wait before overwriting project files!).
6. Tell the user clearly: **"Plugin update complete! Nayi chat open karein (ya Antigravity reload karein) taaki latest rules turant active ho jayein."**
