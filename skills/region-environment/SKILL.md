---
name: region-environment
description: Blender 5.3 GP v3 multi-plane 2D Cutout comedy sets, furniture & bone-parented props (using STUDIO/data/tgm_comedy/ENV_SITUATIONS.md + double_line_qc + seatContactQC).
---
# Environment & Props Design (Blender 5.3 GP v3)
STUDIO = the `threejs-story-shorts` skill folder (`../threejs-story-shorts/` relative to this SKILL.md). Hinglish with the user.

1. **Pick & Customize Set (`STUDIO/data/tgm_comedy/ENV_SITUATIONS.md` + `sheets/MASTER_ENVIRONMENTS_BY_SITUATION.jpg`):**
   Build suburban kitchens, diners, living rooms, clinics, sidewalks, classrooms, or courts directly in **Blender 5.3 GP v3** (`use_lights=False`, `view_transform='Standard'`), with lived-in details matching character ink weights and `MULTIPLY` cel shadows.
2. **Multi-Plane `Y`-Depth Layering (`no two-lining`):**
   - `BG_Back` (`Y >= +1.50`), `BG_Mid_Furniture` (`Y >= +0.80`), `Env_GroundShadows` (`Y = +0.10`), `Actors` (`Y = 0.00..-0.25`), `FG_Props` (`Y <= -0.45`).
   - Use `cutout_core.add_occluded_subpart()` on layered sofas, counters, plates, food items, and doors so background furniture strokes never bleed through foreground cushions/tabletops (`run_verdict_qc` + `pixel_qc.run_pixel_suite`).
3. **Interactive Props (`parent_type='BONE'`):**
   Every held or passed prop (plates, phones, belts, donuts, tickets) is a separate GP object parented to the actor's `hand.{side}` bone (`floor_and_prop_contact_qc` `<= 45mm` grip lock).
4. **`seatContactQC` Alignment:**
   Seated pelvis/hip baseline MUST sit flush (`0 px` gap) inside/on chair cushions or sofa seats — never floating backward above the cushion! Chairs only tilt/break on physical impact frames.
5. **Embed Environment + Scale Sheet in Chat:** Render wide/medium scale stills with actors + `2x` prop/seat crops and embed PNGs directly in chat (`![caption](/abs/path)`) for approval.
