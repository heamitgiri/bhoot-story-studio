---
name: naya-video
description: Make a NEW US Comedy animated video end to end in Blender 5.3 GP v3 2D Cutout (locked cast + exaggerated guest rigs, Joke-QC, multi-plane sets, ai33.pro eleven_v3 US audio/SFX, multi-pose + post-video OpenCV QC, no subtitles default).
---
# Naya video - US Comedy Blender 2D Cutout Flow
STUDIO = the `threejs-story-shorts` skill folder (`../threejs-story-shorts/`, relative to this SKILL.md). Hinglish with the user. NEVER read, print, or ask for `~/.ai33_key`.
First read `STUDIO/SKILL.md` and `STUDIO/data/tgm_comedy/RESEARCH_MASTER_PLAYBOOK.md` (`+ STUDIO/references/full-skill.md` for Blender 2D QC gates).

## Interactive 5-Gate Flow (stop at each approval gate)
1. **Format choice:** Quick-check Blender/FFmpeg/`~/.ai33_key` (`studio-setup`) + ask: **Long video (16:9, in parts)** or **Short (9:16, ~60 s)**? WAIT for pick.
2. **10 Scored US Comedy Ideas:** Pitch 10 punchy US comedy premises reusing locked cast (**Mom, Son, Big Ernie, Mama Ruby**) + funny exaggerated new guest characters (waiters, cops, teachers, neighbors), stating each episode's *aada-tedha* physical distortion/crack, 0.5 s instant joke payoff, and set (`STUDIO/data/tgm_comedy/ENV_SITUATIONS.md`). Invite custom user ideas too. WAIT for pick.
3. **Full Script, Shot Plan & Joke-QC (BEFORE sheets):**
   - Write US English dialogue script (`0.00 s` instant cold hook, no black fade-in) + scene-by-scene shot plan (`0.75–1.5 s` cuts, silent-partner acting beats, tight macro joke-zoom beats).
   - Run **Joke-QC** (`4z-v`: 0.5 s decode test, natural spoken phrasing, zero AI clichés) before showing script -> WAIT for approval.
4. **Environments + Pre-Rig Character Sheets -> Rig Proof (embed images directly in chat):**
   - Build sets (`region-environment`: Blender GP v3 multi-plane `Y`-sorted stages + `parent_type='BONE'` props + `seatContactQC`) and NEW characters (`character-design`: inspect `STUDIO/data/tgm_comedy/sheets/MASTER_*.jpg`, `Auto-Patch` 360° joints, `ShoulderBridge`, `1:1` circular sleeve, `comedy_physics_qc` / `female_bust_qc`, thin ink `0.0020/0.0014`, pre-rig exploded + swap sheet).
   - Show actual PNGs + `2.5x` zoom strips directly in chat (`![caption](/abs/path)`) for approval/fixes, then lock `.blend` rig after `garment_limb_exit_qc`.
5. **Voice, SFX & Part-by-Part Render + Post-Video QC (`studio-qc`):**
   - Generate US English dialogue with `STUDIO/engine/blender2d/tts_us.py` (`ai33.pro eleven_v3` + STT QC + `on-2s` RMS lip-sync), SFX via `ai33sfx.py`, music via `music.py`, and mix `-14 LUFS` via `mix_audio.py`.
   - Render Blender scenes (`--python-exit-code 1`, `tgm_snap_pose` 2–3f snaps, NO subtitles unless `--captions`), pass `garment_limb_exit_qc(rig, frames=...)` + `pixel_qc.post_render_video_qc(mp4_path)` + visual contact/zoom inspection, and deliver **one part at a time**!
