# US Comedy 2D Cutout Studio (v2.1.0 — Blender 5.3 GP v3)

Clean, self-contained **Blender 5.3 Grease Pencil v3 2D Cutout** studio plugin for US Comedy Shorts (`9:16`) & Long (`16:9`) episodes.

## Stack & Engine (`skills/threejs-story-shorts/engine/blender2d/`)
- **Core & QC (`cutout_core.py`, `bx_gp.py`, `pixel_qc.py`):** GP v3 modular part builder, Toon Boom-style `Auto-Patch` joints (`360°` `_Ink` behind `_Fill`), `ShoulderBridge` masking, `1:1` circular sockets (`arm_sleeve_axis_qc`), movable skirt/shorts exit safety (`garment_limb_exit_qc`), `comedy_physics_qc`, `female_bust_qc`, `tgm_snap_pose`, and post-render MP4 OpenCV pixel audit (`post_render_video_qc`).
- **Locked Cast Assets (`assets/`):** `mom_cutout_rigged.blend`, `son_cutout_rigged.blend`, `ernie_cutout_rigged.blend`, `mamaruby_cutout_rigged.blend`.
- **Audio (`tts_us.py`, `ai33sfx.py`, `music.py`, `mix_audio.py`):** US English `ai33.pro eleven_v3` with STT QC + `on-2s` RMS lip-sync + comedy SFX + ducked `-14 LUFS` BGM mix (`NO` subtitles by default unless `--captions`).
- **Reference DNA (`data/tgm_comedy/`):** 13-video TGM pacing (`35–72 cuts/min`, `0.00s` hook), environment situations (`ENV_SITUATIONS.md`), and visual `sheets/*.jpg`.

## Quick Commands (Antigravity)
- **`studio-setup`** — Check Blender 5.x, FFmpeg, Python (`numpy`, `PIL`, `cv2`), and `~/.ai33_key`, plus run a quick Blender GP v3 test frame.
- **`studio-demo`** — Render & QC a crisp 3s rigged 2D Cutout motion demo MP4.
- **`naya-video`** — Full 5-gate flow: (1) Format (Long/Short) -> (2) 10 scored comedy ideas -> (3) Script + 0.5s Joke-QC + Shot Plan -> (4) Environment + Exaggerated Character Sheets -> (5) Build, multi-pose + post-video QC, deliver one part at a time.
- **`studio-qc`** — Full Blender + OpenCV post-video QC & 2x zoom strip audit.
- **`studio-update`** — Pull latest updates from GitHub without touching `~/.ai33_key`.

> API key stays strictly in `~/.ai33_key` (Mac/Linux) or `%USERPROFILE%\.ai33_key` (Windows). Never paste or print it in chat.
