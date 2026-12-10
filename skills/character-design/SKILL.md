---
name: character-design
description: Step-by-step character design for a Bhoot Story Studio video - real photo references for the region, signature items, a new face kit, region drape, turnaround sheet (front/3-4 left/3-4 right/back + 3/4 talking close-up + expressions, NO 3/4 back on sheet), machine gates (faceQC, clothesQC, neck front+3/4, walk/motion), ref-vs-ours compare and full-size zoom QC, then approval and lock. Use for every new cast or new character.
---
# Character design (step by step, never skip)
STUDIO = the `threejs-story-shorts` skill folder next to this skill folder (`../threejs-story-shorts/`, relative to this SKILL.md); resolve it to an absolute path. Windows: `python` / PowerShell; Mac/Linux: `python3` / bash. Hinglish with the user.
Rules behind each step: `STUDIO/references/full-skill.md` sections 4t (refs), 4u (faces), 4w (drapes), 4x (gates), 4m, 4d (turnaround), 4v (lines), 4s/4y (size), 4z (motion).
Work inside the video project (`videos/<name>`). Characters live in `src/bust.js` (CAST + face kit) and `src/figure.js` (FIG body/clothes).

1. **People refs for the region** (4t): `python STUDIO/scripts/refpull.py refs/people "<region> woman saree village" "<region> man" "<region> farmer" "<region> children" "<jewellery/clothing item>"`.
   Use specific clothing words, because generic queries return junk. LOOK at every contact sheet.
2. **People card**: write `STUDIO/data/regions/<region>_people.md` with the 3-4 SIGNATURE items per role (married woman, grandmother, man, girl, boy; the child rows come from CHILD refs, so no town frock unless the region really wears one, 4z-d) that make them read as that region.
3. **Drape notes per garment** (4w): from 3-5 refs note which shoulder the end goes over, covered vs free parts, border width, pleats or plain wrap, and the side/back look.
   Set the region `drape`. Modest high neck; the pallu covers chest + belly.
4. **New face kit per character** (4u): face, eyeStyle, noseStyle, browStyle, lipStyle (+ hairStyle, beard, mustacheStyle for men), plus marks. Pick each one from a person in the refs.
5. **Build** in bust.js + figure.js, reusing existing clothes and adding only what the region needs. Add EVERY new key to `src/stage.js` BUILD_H (children ~0.72).
   Any accessory drawn in one view must be drawn in all four.
6. **Gates (must all pass; any `QC FAIL` stops the render):**
   - `faceQC(newKeys, 4)` on the cast page, or run `facesearch.html`: `FACE QC ALL: ok`.
   - `clothesQC(keys)` + `drapeqc.html?k=<keys>` (all 4 views, no bare-skin zones).
   - `ageQC(keys)` from `src/ageqc.js` (copy it from `STUDIO/engine/studio/src/` if the project lacks it): `AGE QC: ok`. A child (BUILD_H <= 0.8) gets a round / heart / oval face, eyeS >= 1.08 and no adult marks such as freckles, folds or chinCleft (4z-d).
   - `lineQC(keys)` + `bodyQC(keys)` (`src/lineqc.js`) + `sheetQC(views)` + `neckqc.html?k=<keys>`: `LINE QC: ok` + `BODY QC: ok` — verifies zero detached `3/4` ears, no protruding `galoband`, no open-collar horizontal seam lines, no floating facial/neck skin strokes (`4v`), no `3/4 BACK` on turnaround sheets (`4z-g`), zero floating feet/arm/body islands across `front`/`3/4`/`back`/bent-arm poses, zero horizontal ankle/instep cut seams, and matching `front` vs `3/4` sleeves.
   - `walktest.html` + `motionqc.html?k=<keys>`: float <= 2 px, slip <= 5 px, right + left walks.
   - `rigsheet.html?k=<key>` + `charsheet.html?k=<key>`: inspect all 8 lip-sync phoneme mouths (`M/B/P`, `smile`, `F/V`, `U/oo`, `E/ee`, `O/oh`, `A/aa`, `sad/worry`), all 16 modular hand postures (`HAND_POSES`), 4-angle `FEET & ANKLES ZOOM`, 6 live `3/4` dialogue gestures (`4z-i`), and `FRONT / 3/4 / BACK` turnaround (`4z-p`, exposed lower calves/ankles, splayed 5-finger hands, outward `BACK` toes, dual-angle `3/4` feet).
7. **Turnaround & Rig Sheet per character**: render `charsheet.html?k=<key>` (`1920x1080`) for 16 hand poses + 8 mouths + feet zoom + `FRONT / 3/4 / BACK` turnaround (never `3/4 BACK`), plus full body `FRONT` / `3/4 LEFT` / `3/4 RIGHT` / `BACK` + `3/4` talking close-up + expression row (`turnaround.html`, `bengalcast.html` pattern) on clear ground of the region plate.
8. **Ref compare**: `<region>_cast_ref_compare.jpg` with 6 refs on top and our lineup below. Ask: would someone from there recognise these people?
9. **Zoom QC at full size**: crop faces, hands, joints, necks, cloth junctions, hems and accessories, in every view. Gates passing is NOT enough (4z-d). For each character write down:
   (a) does the AGE read (a child has a short round face, big eyes and no lines; an elder has wrinkles and grey hair)? (b) would someone from the region recognise the clothes? (c) does every hem curve and fall like real cloth (no straight box edges)? Fix every "no" and repeat until clean.
10. Show the turnaround, expression, and ref-compare images **directly in the chat box** (`![caption](/abs/path)`) one character at a time (or with the environment if requested) and WAIT for approval or fixes. After approval the character is LOCKED: never redraw it per shot; changes need the user's OK.
