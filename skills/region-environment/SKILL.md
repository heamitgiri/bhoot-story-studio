---
name: region-environment
description: Step-by-step region background/environment design - photo references, region style card, composed ink plate (day/night), stage calibration and clear zones, live mode + ambient life, ref compare and zoom QC, then approval. Use for every new region or new set in a Bhoot Story Studio video.
---
# Region environment (step by step)
STUDIO = the `threejs-story-shorts` skill folder next to this skill folder (`../threejs-story-shorts/`, relative to this SKILL.md); resolve it to an absolute path. Windows: `python` / PowerShell; Mac/Linux: `python3` / bash. Hinglish with the user.
Rules: `STUDIO/references/full-skill.md` sections 4r (pipeline), 4q/4p/4o (feel rules), 4k, 4s (stage + clear zones), 4z-c (ambient life), 4z-s (anti-formula layout variety). NEVER copy another region's furniture layout (`bangla.js`/`kerala.js`/`konkan.js` left-house + center-tree + right-landmark pattern is banned from repeating — pick a fresh `layout_archetype`: `stepped-ghat-waterfront`, `mountain-terrace-slope`, `diagonal-bazaar-street`, `interior-courtyard-verandah`, `desert-dune-haveli`, `railway-crossing-mist`, `forest-shrine-trail`).

1. **Refs**: `python STUDIO/scripts/refpull.py refs/<region> "<region> village" "<region> village house" "<region> pond/river/field" ...`. Look at every sheet. Refs are for study only: never trace or ship them.
2. **Style card** `STUDIO/data/regions/<region>.md`: land + light, roof and wall types, trees, water, props, people's things, DON'Ts, horror cues, AND chosen `layout_archetype`. Reuse a card only if changing its spatial camera/stage layout for the new story.
3. **Plate**: one composed 16x9 (or multi-set courtyard/interior + outdoor) plate in its own file with times (`din`, `bikel`, `raat`), the 6 feel rules (depth fade, leading line, one light, a framing element...) and 6-8 must-have elements from the card arranged in the NEW `layout_archetype` (never house-left + tree-mid + small-shrine-right again!).
3B. **Reference Richness Pass (`4z-u` — never flat or empty!):** From your photo refs, add lived-in surface details & authentic village props (never blocking doorways/walkways):
    - Individual masonry courses/mortar lines + subtle plaster wear + roof-tile course lines/moss/ridge caps;
    - Real everyday props from refs (earthen *matka*/brass pots on verandah edge, parked bicycle or wooden *charpai* cot beside wall, clothesline drying saree/gamchha, threshold *rangoli*/*alpona* + warm door spill light, road gravel pebbles & broken grass edge tufts);
    - Foreground framing depth (overhanging corner tree branch/leaves top-left/top-right casting soft depth) and distant ridge atmospheric haze.
4. **Stage**: a `<REGION>_STAGE` with personH calibrated on the plate's own doors, shots (wide = EMPTY, plus medium/close framings), a ground shape, a water shape, and clear zones (walkway, door...) wired with `o.mark()` + `clearZoneQC`.
5. **Live mode**: `draw<Region>(g, { live: true })` leaves out everything that moves. Add a parts drawer + a LIVE spec (water shape, animals, smoke source, near plant to sway, sky band) and wire `ambient()`.
   With no water, use other life: goats, cloth in the wind, a bullock tail, falling leaves.
6. **Ref compare** `<region>_ref_compare.jpg` (6 refs on top, plate below). Would a local say "haan, ye hamara gaon hai"?
7. Render day + night + a scale check with characters. Do zoom QC and a human-eye pass (paths and doors clear, nothing floating). Then show the **rendered images directly in the chat box** (`![caption](/abs/path)`) and WAIT for approval or fixes.
