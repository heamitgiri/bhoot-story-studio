---
name: naya-video
description: Make a NEW bhoot ki kahani / Indian village story video with the full studio flow - 10 scored ideas, user picks, character sheet, story and environment approvals, ai33 voices, motion-engine scenes, zoom QC, final video. Use when the user wants a new story video, Short or long video.
---
# Naya video - full flow
STUDIO = the `threejs-story-shorts` skill folder, which sits next to this skill folder (`../threejs-story-shorts/`, relative to this SKILL.md). Resolve it to an absolute path first and use that path in every command below. Windows: use `python` (or `py`) and PowerShell. Mac/Linux: use `python3` and bash. Talk to the user in Hinglish. NEVER read, print or ask for the ai33 key: only test whether `~/.ai33_key` exists.
First read `STUDIO/SKILL.md`, then the sections of `STUDIO/references/full-skill.md` that each step names.

1. Do the setup checks (`studio-setup` step 1). Ask the user: **Long video (16:9, in parts)** or **Short (9:16, ~60 s)**? WAIT for their choice. Make the project with new_project
   (see `studio-demo` step 2) under `videos/<name>`, and work inside it.
2. **Ideas:** First run `python STUDIO/scripts/randomize_story.py --pitches 10` so every single concept is genuinely **randomized** across non-repeating axes (`intro_mode`, `plot_engine`, `opening_type`, `ending_type`, `layout_archetype`, `entity`, `region`, `time_of_day`). Notice some ideas have **NO intro** (`none_cold_open`), some have a **2D animated scenic intro** (`2d_scenic_drift`: moving clouds + flapping birds in `ambient.js`), and rare ones have a biome-matched 3D intro.
   Web-search the folklore entities first. Show the 10 scored ideas table (showing Intro Style, Plot Engine, Opening & Ending) and WAIT for the user's pick/idea.
3. Write **plan.json** (all anti-formula fields in `STUDIO/data/plan_template.json`: `intro_mode`, `plot_engine`, `opening_type`, `ending_type`, `layout_archetype`, `intro_visual`, cast, region, settings, structure, hook, twist, human_choices). `python STUDIO/scripts/freshness.py plan.json` must PASS.
4. **Narration Script & Shot Plan (BEFORE sheets):** Write the full Hindi/Hinglish narration script + scene-by-scene shot plan. WAIT for user approval or changes.
5. **Environments + Characters (show images directly in the chat box):**
   - Follow `region-environment` step by step (`refs -> style card -> plate -> stage -> live mode -> ref compare -> QC`) AND `character-design` step by step (`refs -> people card -> drape notes -> face kit -> build -> gates -> turnaround -> ref compare -> zoom QC`).
   - Show the **environment + character images right inside the chat box** (`![caption](/abs/path)`) so the user can approve them or flag any mistakes to fix before locking.
6. Split the approved video into **parts** (`STUDIO/references/long-video-craft.md` for long videos, or logical parts/acts when requested); every later step runs **one part at a time** for user review.
7. Make the **voices** for the current part: script json -> `python tts.py script.json <tag>`. Fix every CHECK BY EAR line.
8. Build the **scenes** on the pattern of `src/autodemo.js`:
   - `placeFigure` + `checkPlacement`;
   - `actor()` walks, turns and gestures, timed from the timeline;
   - `ambient()` for the background;
   - a captions overlay, and an empty wide shot.
9. Run the **QC loop** (`studio-qc`, incl. foot/ankle zoom + 14-frame walk/turn strips) until clean, then render, add music, mix and mux (see `studio-demo` step 7, ~-14 LUFS). Share the finished part (and key QC stills in chat) for user approval before starting the next part.
10. Send the final video and the upload checklist from `STUDIO/references/youtube-policy.md`. Run `python STUDIO/scripts/freshness.py plan.json --register`, and save any new user rule into `STUDIO/references/full-skill.md`.
