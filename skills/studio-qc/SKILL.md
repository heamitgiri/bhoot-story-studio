---
name: studio-qc
description: Full Blender 5.3 GP v3 + OpenCV post-video QC pipeline (run_verdict_qc, rig_bone_plane_qc, garment_limb_exit_qc, comedy_physics_qc, floor_and_prop_contact_qc, post_render_video_qc, TGM cut rhythm & 2x zoom strips).
---
# Studio QC (Blender 5.3 2D Cutout + Post-Video Audit)
STUDIO = the `threejs-story-shorts` skill folder (`../threejs-story-shorts/` relative to this SKILL.md). Hinglish with the user. NEVER read, print, or ask for `~/.ai33_key`.

1. **Blender Pre-Render & Rig Gates (`STUDIO/engine/blender2d/cutout_core.py`, run with `--python-exit-code 1`):**
   - `run_verdict_qc(gp_parts)` -> `ink_perimeter_qc`, `floating_line_qc`, `double_line_qc`, `belt_shorts_alignment_qc`, `open_tip_overhang_qc`, `shoe_overlap_qc`, `shoulder_bridge_depth_qc`, `shoulder_bridge_perimeter_qc`, `neck_collar_seam_qc`, `auto_patch_ink_qc`, `ear_head_merge_qc`, `ankle_cuff_qc`.
   - `rig_bone_plane_qc(rig)` -> `Y=0` bones, `parent_type='BONE'`, `0` weights, `arm_sleeve_axis_qc` (`1:1` circular sleeve lock), `sleeve_socket_pivot_qc`, `skirt_rig_qc`, and `limb_joint_continuity_qc`.
   - `garment_limb_exit_qc(rig, frames=[...])` -> checks extreme poses & animation keyframes so thighs NEVER pop out shorts/skirt side walls, upper arms NEVER poke out sleeve walls, and un-inked `ShoulderBridge` NEVER clips foreground forearms!
   - `floor_and_prop_contact_qc(rigs, floor_z=0.0, prop_grips=..., shadow_obs=...)` + `comedy_physics_qc(...)` + `female_bust_qc(...)`.
2. **Post-Render / Post-Video Pixel Audit (`STUDIO/engine/blender2d/pixel_qc.py`):**
   - `solid_swap_fill_qc()` on all hand/foot swap tiles.
   - `run_pixel_suite()` on character sheets & contact tiles.
   - **`post_render_video_qc(mp4_path, sample_every=2, annotate_fail_path=...)`** directly on rendered `.mp4` / frame folders! Flags `two-line` rails, un-inked `cloth<->skin` seam clips, and lateral `garment_side_exit_pixel_qc` leg protrusions (`saves red-box fail image & aborts`).
3. **TGM Motion, Staging & Audio Check:**
   - `tgm_snap_pose` **2–3f snaps** + overshoot (`no 15–38f arm drift`), `0.00 s` hook, `35–72 cuts/min`, silent-partner reactions, `seatContactQC` (`0 px` seat gap), `no subtitles` unless `--captions`, `on-2s` RMS lip-sync, synced comedy SFX & `-14 LUFS` audio mix (`mix_audio.py`).
4. **Human Visual Inspection (`read_file`):** Inspect beat contact sheets + `2x` macro crops (`face/eyes/mouth`, `raised-arm armpits`, `hands/props`, `shorts/belt/knees`, `shoes/chair contact`), fix any flaw before embedding in chat.
