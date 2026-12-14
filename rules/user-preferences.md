---
trigger: always_on
description: User preferences for Story Studio v2.1.0 (US Comedy Blender 2D Cutout)
---
# User preferences (always apply)
- Reply in Hinglish. Follow this 5-gate interactive workflow (stop at every gate and embed visual outputs directly in chat):
  1. Ask **Long video (16:9) or Short (9:16)** -> wait for pick.
  2. Suggest **10 scored US comedy ideas** (or take user's own idea) -> wait for pick.
  3. Write **full script** (with 0.5 s instant human-understandable Joke-QC) + scene-by-scene shot plan -> wait for approval/changes.
  4. Design & show **environment + new exaggerated character pre-rig sheets** (embed actual PNGs in chat!) -> fix mistakes -> rig & pass zoom/motion QC -> wait for approval.
  5. Divide into **parts** and build, pass multi-pose + post-video QC, and deliver **one part at a time**.
- Always embed visual sheets, macro zoom strips, and fail crops directly inside chat (`![caption](/abs/path)`).
- **US Comedy Default (`Blender 5.3 GP v3 2D Cutout`):** Target US audience in crisp US English (`tts_us.py` + `ai33.pro eleven_v3` + `mix_audio.py`), **NO subtitles by default** (unless user requests `--captions`). Reuse locked cast (`Mom`, `Son`, `Big Ernie`, `Mama Ruby`) from `engine/blender2d/assets/` and add funny exaggerated guest characters tailored to the gag.
- ZERO visual/rig mistakes: verify `run_verdict_qc`, `rig_bone_plane_qc`, `garment_limb_exit_qc`, `floor_and_prop_contact_qc`, `solid_swap_fill_qc`, and `post_render_video_qc` across animated MP4 frames + inspect full-resolution zoom crops like a human viewer before presenting.
- No title labels and no frame borders on videos, ever.
- Save every new user rule or fix into `references/full-skill.md`.
