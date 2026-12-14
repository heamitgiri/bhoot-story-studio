---
name: threejs-story-shorts
description: US Comedy Blender 5.3 Grease Pencil v3 2D Cutout Studio (v2.1.0) - Y=0 modular cutout rigs, locked Mom/Son/Ernie/MamaRuby cast, 13-video TGM reference DNA, concept-first aada-tedha silhouette & garment stress QC, Auto-Patch joints, 1:1 circular sleeves, multi-pose & post-video OpenCV QC, ai33.pro eleven_v3 US voices + lip-sync + SFX/BGM mix, no subtitles default.
---

# Story Studio v2.1.0 (Blender 5.3 GP v3 2D Cutout)

## 1. Core Pipeline (`engine/blender2d/` + `data/tgm_comedy/`)
- **Blender Geometry & Rig QC ([engine/blender2d/cutout_core.py](engine/blender2d/cutout_core.py), bundled [bx_gp.py](engine/blender2d/bx_gp.py)):**
  - `run_verdict_qc(gp_objects)` (`ink_perimeter_qc`, `floating_line_qc`, `double_line_qc`, `belt_shorts_alignment_qc`, `open_tip_overhang_qc`, `shoe_overlap_qc`, `shoulder_bridge_depth_qc`, `shoulder_bridge_perimeter_qc`, `neck_collar_seam_qc`, `auto_patch_ink_qc`, `ear_head_merge_qc`, `ankle_cuff_qc`)
  - `rig_bone_plane_qc(rig)` (`Y=0` bones, `parent_type='BONE'`, zero weights, `arm_sleeve_axis_qc`, `sleeve_socket_pivot_qc`, `skirt_rig_qc`, `limb_joint_continuity_qc`)
  - `garment_limb_exit_qc(rig, frames=...)` (blocks shorts/skirt side-wall leg exits, sleeve side-wall arm exits, and un-inked `ShoulderBridge` arm clips across extreme poses/keyframes)
  - `floor_and_prop_contact_qc()`, `comedy_physics_qc()`, `female_bust_qc()`, `tgm_snap_pose()` (`2–3f` snappy overshoot)
- **OpenCV Post-Render & Video QC ([engine/blender2d/pixel_qc.py](engine/blender2d/pixel_qc.py)):**
  - `solid_swap_fill_qc()` (hand/foot swap fill check)
  - `run_pixel_suite()` (sheet/tile two-line check `<= 0.035`)
  - `post_render_video_qc(mp4_or_frames)` (scans rendered MP4 frames for animated double-lines, un-inked skin-to-cloth seams, and lateral shorts/skirt side-wall leg protrusions)
- **Locked Cast Assets (`engine/blender2d/assets/`):**
  - `mom_cutout_rigged.blend`, `son_cutout_rigged.blend`, `ernie_cutout_rigged.blend`, `mamaruby_cutout_rigged.blend` (reuse cleanly — never redraw locked cast from scratch).
- **Audio & Lip-Sync (`engine/blender2d/`):**
  - `tts_us.py` (`ai33.pro eleven_v3` US voices + English STT accuracy QC + `on-2s` RMS lip-sync envelope)
  - `ai33sfx.py` (`eleven_text_to_sound_v3` comedy SFX presets)
  - `music.py` (`ai33.pro` quirky/sneaky/chaos/warm instrumental underscores)
  - `mix_audio.py` (`VO + SFX + ducked BGM -> -14 LUFS WAV`)
- **13-Video Comedy DNA ([data/tgm_comedy/](data/tgm_comedy/)):**
  - Inspect `RESEARCH_MASTER_PLAYBOOK.md`, `REF_MASTER_GUIDE.md`, `ENV_SITUATIONS.md`, `research_1..5.json`, and `sheets/*.jpg` (`0.00 s` instant hook, `35–72 cuts/min`, `0.75–1.5 s` shot median, `0.16–0.26 s` punchline micro-pause, silent-partner acting, **NO subtitles by default** unless `--captions`).

## 2. 5-Gate User Approval Flow (never skip or rush)
1. **Setup check (`studio-setup`):** Verify Blender 5.x, FFmpeg, Python (`numpy`, `PIL`, `cv2`), and `~/.ai33_key` (never read/print/echo key). New project folder: `bash scripts/new_project.sh <folder>`.
2. **Format choice:** Ask **Long video (16:9, in parts)** OR **Short (9:16, ~60 s)** -> WAIT.
3. **10 Scored Ideas:** Pitch 10 US comedy concepts with cast (`Mom, Son, Big Ernie, Mama Ruby + guest`), *aada-tedha* physical distortion/crack, 0.5 s joke payoff, and situation set (`ENV_SITUATIONS.md`) -> WAIT.
4. **Full Script + Shot Plan + Joke-QC:** Write crisp US English dialogue + beat-synced shot plan, run **Joke-QC** (`references/full-skill.md` `4z-v`) -> WAIT for approval.
5. **Environments + Pre-Rig Character Sheets -> Rig Proofs:** Build Blender GP v3 multi-plane sets (`region-environment`) and exaggerated characters (`character-design`), pass pre-rig & multi-pose QCs (`--python-exit-code 1`), embed sheets + `2x` zoom crops directly in chat (`![caption](/abs/path)`) -> WAIT for approval.
6. **Render, Post-Video QC & Deliver One Part at a Time:** Animate with `tgm_snap_pose` (`2–3f` snaps), mix `-14 LUFS` audio, run `garment_limb_exit_qc` + `post_render_video_qc(final.mp4)` + visual inspection, share YouTube originality checklist (`references/youtube-policy.md`), and deliver **one part at a time**.

Deep rules & studio bug archive: read `references/full-skill.md`.
