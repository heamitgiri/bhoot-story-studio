---
name: studio-demo
description: Make the 27-second Bengal village demo video end to end (voices, motion engine, moving background, music, QC, final mp4) to prove the studio works on this PC. Use when the user asks for a demo or test video.
---
# Studio demo (auto mode, no questions)
STUDIO = the `threejs-story-shorts` skill folder, which sits next to this skill folder (`../threejs-story-shorts/`, relative to this SKILL.md). Resolve it to an absolute path first and use that path in every command below. Windows: use `python` (or `py`) and PowerShell. Mac/Linux: use `python3` and bash. Talk to the user in Hinglish. NEVER read, print or ask for the ai33 key: only test whether `~/.ai33_key` exists.

1. Do the checks from step 1 of `studio-setup`. Stop and ask for setup if anything is missing.
2. Make the project inside the current workspace:
   - Windows: `powershell -ExecutionPolicy Bypass -File "STUDIO\scripts\new_project.ps1" videos\demo`
   - Mac/Linux: `bash "STUDIO/scripts/new_project.sh" videos/demo`
   Every command below runs inside `videos/demo`.
3. Copy `auto_script.example.json` to `auto_script.json`. Then run `python tts.py auto_script.json auto` to make the ai33 voices and `timeline_auto.json`.
   For a line marked CHECK BY EAR, read `heard` in `vo/auto_l0N.qc.json`. A romanised `heard` that matches the words is fine.
4. Run `python music.py bengal dread`. This writes `music/bengal_dread.mp3`.
5. **QC stills** (run before the full render): `node render.mjs stills 2,6,10,14,17,21,24 --page autodemo.html --w 1920 --h 1080`.
   The command must not print `QC FAIL`. Open every `out/still_*.png` and check:
   - the wide shot at 2 s is empty, and the munni + mamoni shots are big;
   - the child is smaller than the mother;
   - feet are on the ground, faces and hands are clean, and no prop touches a face;
   - ducks are on the water and smoke rises above the roof.
6. **Motion QC:** cut a 14-frame strip of a turn after the render (step 7), e.g. `ffmpeg -y -ss 20.3 -i demo_final.mp4 -t 0.6 -vf "fps=24,scale=200:-1,tile=14x1" -frames:v 1 out/turn_strip.jpg`.
   The 180-degree turn must pass through the front view, never a thin flip.
7. **Render + mix + mux:**
   `node render.mjs video 24 --page autodemo.html --w 1920 --h 1080`, then
   `python mix_demo.py auto music/bengal_dread.mp3`, then
   `ffmpeg -y -i out/silent.mp4 -i out/auto_audio.wav -c:v copy -c:a aac -b:a 192k -shortest demo_final.mp4`
8. Report: the path of `videos/demo/demo_final.mp4`, its duration, and the QC results (what you checked and what passed). Write the report in Hinglish.
