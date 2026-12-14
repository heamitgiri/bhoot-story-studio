---
name: studio-demo
description: Run a fast end-to-end Blender 5.3 GP v3 2D Cutout demo (verified locked Big Ernie / Mom rig motion clip + multi-pose & post-video OpenCV QC) to prove the studio renders cleanly on this PC.
---
# Studio demo (auto mode, no questions)
STUDIO = the `threejs-story-shorts` skill folder (`../threejs-story-shorts/`, relative to this SKILL.md). Hinglish with the user. NEVER read, print, or ask for `~/.ai33_key`.

1. Verify `studio-setup` checks (Blender 5.x, FFmpeg, Python `numpy`, `PIL`, `cv2`, and `~/.ai33_key`). Stop and ask the user to run `setup.sh` / `setup.ps1` if any dependency is missing.
2. Create a demo project folder in the current workspace (`videos/demo`) via `new_project.sh` / `new_project.ps1`.
3. Run a quick Blender 5.3 headless GP v3 test render using `cutout_core.py` + `pixel_qc.py` on a locked cast asset (`assets/ernie_cutout_rigged.blend` or `assets/mom_cutout_rigged.blend`), encode a `3s` `24fps` MP4 (`libx264`), and verify BOTH `garment_limb_exit_qc` AND `pixel_qc.post_render_video_qc` pass with exit `0`.
4. Visually inspect the rendered proof PNG with `read_file` and report the demo MP4 path, duration, and QC summary in Hinglish (with proof image embedded in chat).
