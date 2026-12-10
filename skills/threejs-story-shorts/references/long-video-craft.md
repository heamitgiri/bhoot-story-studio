# Long-video craft (16:9 parts, 2-20 min) — how to keep viewers watching

Source: frame + cut analysis of a 10M-sub 2D cartoon long video (1.18M views in 1 day, 18:42), see `ref_natia747_data.md` for the raw data. Translated here into rules for OUR original horror / story videos. Use this when planning (PLAN.md), when writing each part's script.json, and as a QC pass on every part.

## 1. Opening & World Craft (rotate style per `randomize_story.py`)
1. Rotate `intro_mode` & `opening_type`: never repeat `"establishing drone -> Dadi warns"` across videos (use cold-dialogue mid-action, macro prop clue, `2d_scenic_drift` birds+clouds, or interior sound).
2. Establish place & personal stakes quickly so the viewer cares about the hero within 20–30 s.
3. Keep shots crisp and dynamic: median ~2.2 s, mix `wide` + `medium` + `ots` + `cu` + `ecu` + `insertCutaway`.

## 2B. Multi-Scene Street Life & Spinning-Wheel Props (`crowd.js`)
Never put just ONE street cart in ONE opening scene and leave the rest of a 10–15 min long video dead!
- Schedule recurring background life in EVERY exterior act via `ambientCrowd(s, STAGE, [...])`:
  - **Morning/Day scenes:** milkman/postman pushing `crowd.addCycle(...)` with physically spinning wire-spoked bicycle wheels (`rotation.z = -dx/(r*sc)`), villagers walking with baskets (`pujaThali` / `pot`), kids chasing/peeking.
  - **Bazaar/Festival scenes:** vendor pushing `crowd.addCart(...)` (`laddu`, `sabzi`, `chai` cart with spinning brass/wood spoked wheels), multiple queued buyers reacting in the background.
  - **Dusk/Night scenes:** villager hurrying home with lantern, shuttering verandah, before clearing cleanly for the tense ghost confrontation so extras never overlap hero silhouettes.
- Wheel Rule: Wheels MUST ALWAYS spin cleanly locked to horizontal travel distance (`crowd.addCart` / `crowd.addCycle`) — NEVER bake static wheels into a moving cart sprite!

## 2. Shot rhythm (measured)
- Base: ~18-20 cuts/min → median shot ~2.2 s, 90% of shots under ~5 s, almost nothing over 8 s.
- Peaks (scare, chase, reveal): 30-35 cuts/min, mixing very fast close-ups with one readable wide of the action.
- Long holds (8-16 s) only on purpose: dread build-up, a single confident character beat, a music montage wide.
- Every 2-3 minutes change the energy: dialogue block → wordless mood/montage (music, wides, no lines) → peak → calm. Never more than ~3 min of the same energy.
- In our engine: script.json `shots` should average ~2-3 s; when a narration line is long, split it into 2-3 shots (speaker → listener reaction → insert/prop).

## 3. Coverage per line
- ONE SHOT PER LINE for the speaker (bust/close-up, often over-the-shoulder with a blurred foreground edge for depth).
- After every important line, joke or scare: a REACTION shot of the listener (side-eye, gasp, freeze). The audience feels what the reaction shows.
- Inserts: the story prop (camera screen, photo, handi, album) gets its own shots and stays visible in wides, so the open question is always on screen.
- Angles carry meaning: low angle = fear/power/threat, high angle = small, alone, establishing. Change angle when the emotion changes.

## 4. Acting (what makes 2D puppets feel alive)
- Something moves in EVERY shot: blink (every 2-4 s, offset per character), pupil slides, head bob/tilt while speaking, breathing scale, hair/cloth sway, handheld drift.
- Eyes are the main actor: big whites + small pupils; a pupil slide = a thought. Brows change on every emotion change.
- Speaker: mouth shapes follow the voice + a gesture on most lines (finger raise, palm out, point at the listener, thumb back). Listener: held expression, blinks, a small reaction on the other's key word.
- Emotion change = 0.25-0.3 s scale punch + new face (our `rig().act()` with `expr+talk/L/R/D`).
- Distinct silhouettes: hair shape / headwear / colour so each person reads in 0.5 s.

## 5. Sound
- A bed under every scene (ambience or music); duck under lines.
- Reaction SFX tell the viewer how to feel: in comedy laughter/screams, in horror stings, breaths, heartbeats, sudden silence.
- Wordless montage stretches ride on music alone.
- A hit on every reveal cut; silence right before the biggest one.

## 6. Structure for long videos
- Recurring cast + recurring world = viewers come back (series thinking: same narrator, same village/haveli, a returning character).
- Plan scene turns / cliffhangers at ad slots (videos 8 min+: roughly every 7-8 min) and at each part boundary.
- End with a payoff: twist image + a calm closing beat (a fact, a lesson, a last line). Don't stop on chaos.

## 7. Part QC checklist (add to the normal visual QC)
- [ ] Hook in the first 3 s, premise said by ~15 s.
- [ ] Shot lengths: median 2-3 s, no shot > 8 s unless planned as a dread hold (write which).
- [ ] Every line has a speaker shot; every scare/reveal has a reaction shot.
- [ ] Every shot has motion (blink/eyes/head/camera); no frozen frames.
- [ ] Story prop visible or inserted in each scene, and background crowd/carts (`crowd.js` spinning-wheel carts/cycles) active across multiple exterior acts (never 1 lone cart in 1 shot!).
- [ ] Male talking check: mustache lifts cleanly on open vowels (`A/E/O/talk`) so jaw & teeth visibly move on every line.
- [ ] Energy changes at least every 2-3 min (montage/mood plate between dialogue blocks).
- [ ] Angle matches emotion (low = fear, high = alone/establish).
- [ ] Sound: bed everywhere, stings on reveals, silence before the big hit, -14 LUFS.
- [ ] Part ends on a turn/question (or the final payoff for the last part).
