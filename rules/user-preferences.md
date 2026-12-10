---
trigger: always_on
description: The user's standing preferences for every Bhoot Story Studio video (carried over from their Claude memory)
---
# User preferences (always apply)
- The user writes Hinglish; reply in Hinglish. Follow this exact interactive flow (stop at every gate and show progress + images directly in the chat box):
  1. Ask **Long video or Short** -> wait for pick.
  2. Suggest **10 scored story ideas** (or take the user's own idea) -> wait for pick.
  3. Write **full narration script** + scene-by-scene shot plan -> wait for approval/changes.
  4. Show **environment + character sheets** (embed actual images in chat box!) -> wait for approval and fix any mistakes.
  5. Divide the video into **parts** and build, QC, and deliver **one part at a time**.
- Always show visual sheets and key QC images directly inside the chat box (`![caption](/abs/path)`).
- Mostly INDIAN stories; the default world is an Indian village of the story's region (houses, trees, clothes, props, music all region-correct).
- KEEP the ink style (outline, shade side, hatching, realistic eyes: bust.js / figure.js). Never restyle into flat toon. Use reference videos for craft only (hooks, pacing, reaction shots, gestures).
- Every story is NEW: new ghost, region, cast, faces (faceQC >= 4/9 features differ), clothes, sets, structure, twist and voices. It must feel human-made and follow YouTube's inauthentic-content and AI-disclosure rules.
- Long videos (~13-15 min): 10 ideas -> pick -> scene-by-scene plan -> each character approved one by one (`charsheet.html?k=<key>` 16 `HAND_POSES` + 8 lip-sync mouths + feet zoom + `FRONT / 3/4 / BACK` turnaround, plus `FRONT` / `3/4 LEFT` / `3/4 RIGHT` / `BACK` + talking close-up + expression row; exposed lower calves/ankles, splayed 5-finger hands, outward `BACK` toes, dual-angle `3/4` 5-toe feet; NEVER draw or add `3/4 BACK` / `qbackR` / `qbackL` anywhere) -> environments approved -> split into parts -> QC each part before the user sees it. Approved characters and sets are LOCKED assets; never redraw them per shot. Follow `references/long-video-craft.md` (hook opening, one shot per line + reaction shots, ~2.2 s median shot, motion in every shot, part-end turns).
- ZERO character mistakes. Zoom QC everything at full size like a human viewer: hands, joints, necks (no seam line), floating limbs, tangents, props, animals, clothing gaps.
- Every character must LOOK their age and region: a child is drawn as a child (round face, big eyes, no lines on the face or neck; `ageQC`), and children wear the region's clothes too (a Rajasthan girl wears a ghaghra + odhni, not a town frock). Hems curve like real cloth. Machine gates passing is not enough; write the zoom review.
- Women: modest high round necklines, never a deep V. The saree pallu covers chest AND belly. No skin gaps where clothes meet. The drape comes from the region refs, never from habit.
- Characters are BIG (hero >= 60%, anyone >= 45% of the frame); wides are empty establishing shots. Feet on walkable ground, never in water. Paths and doors stay clear (human-eye pass).
- Motion & Story Continuity: no sliding or floating walks (actor.js + motionqc), turns go through the front view (never standing in-place 2D cutout flips like 23-24s), background always moves (ambient.js), AND never omit physical story props or handoffs (`propQC` / `drawHeldProp`: if a character says *"ye lo X"* or uses/gives an object, it must be drawn in hand and visibly passed across).
- Voices: ai33 eleven_v3 with emotion tags + voiceqc (never multilingual_v2: it sounded robotic and drew words out). Music from the story's region.
- No title labels and no frame border, ever. Captions: Hinglish, with the key word in red.
- Write every new rule the user gives into `references/full-skill.md` of the threejs-story-shorts skill, so it is never forgotten.
