---
name: character-design
description: Step-by-step Blender 5.3 GP v3 2D Cutout character design & Y=0 IK rigging (inspect data/tgm_comedy sheets, concept-first aada-tedha silhouette & garment cracks, Auto-Patch 360° joints, 1:1 circular sleeves, ShoulderBridge, full zoom & multi-pose QC).
---
# Character Design & Rigging (Step by Step)
STUDIO = the `threejs-story-shorts` skill folder (`../threejs-story-shorts/` relative to this SKILL.md). Hinglish with the user.
Read `STUDIO/references/full-skill.md` (`4z-w` through `4z-ze`) before coding.

1. **Reuse Locked Cast (`STUDIO/engine/blender2d/assets/`):** `mom_cutout_rigged.blend`, `son_cutout_rigged.blend`, `ernie_cutout_rigged.blend`, and `mamaruby_cutout_rigged.blend` are locked. Never redraw them from scratch.
2. **Inspect Reference & Concept-First Distortion:** Study `STUDIO/data/tgm_comedy/sheets/MASTER_*.jpg` and `RESEARCH_MASTER_PLAYBOOK.md` Section 6. Sculpt the gag directly into the silhouette so it reads in `0.3 s` muted:
   - *Fat / tight-clothes gag:* Heavy sagging lower belly overhanging belt (`min_belly_width >= 0.45`), **2-panel split straining shirt** pinching at buttons with bare skin diamonds (`comedy_physics_qc`). Keep `HIP_L/R.z` within **`0.8–1.5cm`** of `Shorts` cuff hem so legs NEVER burst out trouser side walls in deep squats.
   - *Female / elderly character:* Readable bust silhouette & under-bust curves (`female_bust_qc`), dedicated movable `'skirt'` bone (`skirt_rig_qc`), and crisp age creases when elderly.
3. **Blender 5.3 GP v3 Modular Pre-Rig Architecture (`cutout_core.py`):**
   - Separate GP objects (`Torso`, `ShoulderBridge`, `Shorts`/`Skirt`, `Neck`, `Head`, `Eyes`, `Mouth`, `Sleeve_L/R`, `UpperArm_L/R` + `_Ink`, `Forearm_L/R` + `_Ink`, `Hand_L/R` + `_Ink`, `Thigh_L/R` + `_Ink`, `Shin_L/R` + `_Ink`, `Foot_L/R`) with **zero armature weights**.
   - `Fills` (`fill_id != 0`, `hide_stroke=True`), `Shadow` (`MULTIPLY` masked by `Fills`), `Lines` (`INK_W ~ 0.0021`, `INK_THIN ~ 0.0014`), `use_lights=False`, `view_transform='Standard'`.
   - Use `partition_polygon_by_fn()` for Belt+Shorts / Sash+Skirt / Cuff+Sleeve / Shoe+Sole (`0.0mm` overhang), `add_occluded_subpart()` for layered pockets/collars/buttons (`0` two-lining), `Auto-Patch` 360° `_Ink` (`Y` behind `_Fill`), `1:1` circular-socket sleeves, and `*_ShoulderBridge` (`Y <= min Sleeve Y - 0.010`, trimmed tightly over inner sleeve seam so foreground forearms never clip behind it).
   - Build full Swap Libraries: `10` solid Hands (`solid_swap_fill_qc`), `8` Mouths, `6` Eyes, `Front / 3/4 R / 3/4 L` turnarounds (`NEVER` `3/4 Back`).
4. **Pre-Rig Sheet & Rig Proof + Automated QC (`--python-exit-code 1`):**
   - Pre-rig gates: `run_verdict_qc()`, `comedy_physics_qc()`, `female_bust_qc()`, `pixel_qc.solid_swap_fill_qc()`, `pixel_qc.run_pixel_suite()`.
   - Rig (`Y=0` bones, `align_roll((0,1,0))`, `parent_type='BONE'`, 2-bone Foot/Arm IK, `sleeve.{side}` `COPY_ROTATION influence=1.0`, `skirt` bone if skirted): verify `rig_bone_plane_qc(rig)`, `floor_and_prop_contact_qc()`, `garment_limb_exit_qc(rig, frames=...)`, AND `pixel_qc.post_render_video_qc(demo_mp4)`.
   - Embed Pre-Rig Sheet + Macro Zoom + Rig Proof Sheets directly in chat (`![caption](/abs/path)`) for approval before locking `assets/<char>_cutout_rigged.blend`.
