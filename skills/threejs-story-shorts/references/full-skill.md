---
name: threejs-story-shorts
description: Make Indian folk-horror and village story videos fully in code (three.js + headless Chrome + ffmpeg, ai33.pro voices) - 16:9 long videos in parts and 9:16 Shorts, ink-outline + hatching cartoon style, Hindi narration, Hinglish captions. Includes the whole studio - one-command setup on a new machine (asks for the ai33 key), a state-wise Indian ghost atlas (Nishi Daak, Munjya, Yakshi, Masaan, Jhunjhar...), a research -> pitch -> creative-transformation story process, an originality gate so every video has a new ghost, region, cast, sets and structure, YouTube inauthentic-content and AI-disclosure rules, and natural-voice QC. Use whenever the user wants a bhoot ki kahani / lokkatha / horror story video, a new story idea from Indian folklore, a village moral story cartoon, a three.js / code-made animated video, setup of this video system on a new computer, or QC of such a video, even if they do not name the skill.
---

# three.js story studio (Indian folk horror + village stories)

## START HERE - every new video, in this order (user rule, Dec 2026)
0. **Setup (once per computer):** if `~/.ai33_key`, `node`, `ffmpeg` or `python3 -c "import numpy, PIL"` is missing, ask the user to run
   `bash <this skill>/scripts/setup.sh` in their own terminal (in Claude Code: type `! bash ~/.claude/skills/threejs-story-shorts/scripts/setup.sh`).
   It installs node / ffmpeg / numpy / pillow / a Chrome and asks for the ai33.pro key hidden. NEVER ask the user to paste the key in chat;
   never print, echo, store or log it; scripts read `~/.ai33_key` themselves.
   New project folder: `bash scripts/new_project.sh <folder>` (copies `engine/studio`, npm install, free caption font, plan.json).
1. **Format choice:** Ask the user first — **Long video (16:9, in parts)** OR **Short (9:16, ~60 s)** — and WAIT for their pick.
2. **Research + Idea pick:** Pitch **10 scored ideas** (table; see story-engine step 2) from `references/story-engine.md` and `references/ghost-atlas.md` (`python3 scripts/freshness.py --list`), OR invite the user to share their own idea if they have one. Web-search the chosen folklore entity. WAIT for the user's pick/idea.
3. **plan.json + freshness gate + Narration Script:** Run `python3 scripts/freshness.py plan.json` (must PASS). Then write the **full Hindi/Hinglish narration script + scene-by-scene shot plan** and WAIT for the user's approval or changes (4z-f).
4. **Environments + Character sheets (show images in chat box):**
   - Build the **region environments** (`region-environment`: refs, style card, day/night/scale plates, `ref_compare`, `clearZoneQC`) and **characters** (`character-design`: refs, people card, face kit, drapes, `faceQC`, `clothesQC`, `ageQC`, `neckqc`, `motionqc`, turnarounds, `cast_ref_compare`).
   - Show the **actual rendered images directly in the chat box** (not only text paths) for user approval or fixes before locking!
5. **Voice:** `tts.py` uses `voiceqc.py`: ai33 `eleven_v3` + per-line emotion `tag`, 2 takes per dialogue line, speech-to-text check
   (accuracy, pace, drawn-out words), auto tempo to the voice's natural pace. Lines flagged "CHECK BY EAR" get a fix before render.
   (Old `multilingual_v2` sounded robotic and drew words out: "la-la-ten". Never go back to it. Never macOS `say`.)
6. **Parts / video (one part at a time):** Divide the approved story into parts (Part 1, Part 2, ...) and build, QC (sections 4b, 5, 4l, motion/zoom QC), render, mix (`-14 LUFS`), and share **one part at a time** for user review/changes before moving to the next part.
7. **Finish & Register:** Send `references/youtube-policy.md` upload checklist and run `python3 scripts/freshness.py plan.json --register`.

- **Windows + Antigravity package (8 Dec 2026, user: "esa fully one plugin banao jo windows pc me and antigravity ide me same kaam kar sake"):** `bhoot-story-studio-windows-antigravity.zip` = `SETUP-WINDOWS.bat` -> `setup/setup.ps1` (winget installs Node LTS, Python 3.12, FFmpeg and Chrome, then pip numpy/pillow, PYTHONUTF8=1, npm install, the font, the hidden key into %USERPROFILE%\.ai33_key with an owner-only ACL, and a test render), plus `.agents/skills|rules|workflows` (/setup /demo /naya-video /qc), `AGENTS.md` and `GEMINI.md`. In it, SKILL.md is a short map and this file is `references/full-skill.md`. Cross-platform: `node render.mjs ... --page --w --h`, `python tts.py <script> <tag>`, every JSON read is utf-8. Rebuild that zip whenever the skill changes.

- **Antigravity Agent Plugin (8 Dec 2026):** Antigravity plugins load ONLY skills, rules, agents, hooks and MCP (workflows and commands are ignored), so every flow is a skill: `studio-setup`, `studio-demo`, `naya-video`, `studio-qc` sit next to `threejs-story-shorts`. One source `studio-src/`, and `build_studio.sh` builds both the plugin (`plugin.json` + logo) and the open-folder workspace. Check with `agy plugin validate <dir>`, install with `agy plugin install <dir>` (a directory, not a zip; it copies to `~/.gemini/config/plugins/`). Test headless: `agy -p "<prompt>" --dangerously-skip-permissions` in an empty folder.

- **Antigravity parity (8 Dec 2026, user: "jese claude me flow and qc and better reference then character design step by step he same anti gravity me bhi he na?"):** Antigravity has no Claude memory, so the user preferences live in the plugin rule `rules/user-preferences.md` (always on). Character design and region environment are their own step skills (`character-design`, `region-environment`), and `naya-video` calls them. Whenever a new user preference is saved to memory, add it to `studio-src/rules/user-preferences.md` too, then rebuild with `build_studio.sh` and reinstall the plugin.

The rest of this file is the craft: engines, styles, bugs already hit, QC.

# (craft) three.js story Shorts (style-matched)

Everything is made locally: drawing in Canvas 2D -> textures on planes in a three.js scene -> deterministic `renderAt(t)` -> puppeteer grabs frames -> ffmpeg. Voice: ai33.pro (ElevenLabs eleven_v3) through `voiceqc.py`. Sound: ai33 SFX + numpy mix.
Working engines: `engine/studio/` (latest, portable, long-video parts: use this), `engine/horror/` (9:16 Shorts) and `engine/warm-2d/`. Copy one into a new project folder and change the story; do not start from scratch.

The user writes in Hinglish and wants: style match ("exact same try karo") but **original story and characters, never a copy** (no creator watermark, names or scenes), auto mode, repeated QC until it matches the reference, and every small detail fixed.

## USER RULE: Indian stories, Indian village world (default for every video)
Most work is INDIAN stories (Hindi/Hinglish narration, Indian names, Indian customs). Unless the user says otherwise:
- Setting = Indian village (gaon): kachche-pakke ghar with khaprail/thatch roofs, aangan with tulsi chaura, charpai, mitti ka chulha, haveli, peepal/bargad tree with a chabutra, kuan, chaupal, chhota mandir, khet, pagdandi, talaab, bailgadi, gali with diyas/lalten. Night = lantern/diya/chulha light, not street lamps.
- People and clothes: dhoti-kurta, pagdi/gamchha, saree, ghaghra-odhni, salwar-kurta; jewellery like bindi, chooda, payal, mangalsutra; names like Raju, Kamla, Gauri, Bhola.
- Props, food and sound: lota, matka, thaali, chulha roti, hookah, dhol/shehnai, temple bell, cattle, crickets, roosters.
- Festivals and rituals when the story needs them: shaadi (mandap, phere, haldi), Diwali, Holi, pooja, mela.
- Never default to western houses, furniture or city streets. A city scene only when the story asks for it, and then still Indian (bazaar, chai tapri, auto).
- New environment plates go in a sets file in the same ink style (see shaadiSets.js / sets.js / farm.js) and get an approval sheet with characters for scale (4e).

## USER RULE: no labels, no border (always)
The user asked to remove the top-right name/place labels ("LOKKATHA / RATANPURA / RAJASTHAN" style) and the tribal side border, and never use them again. Keep `SHOW_LABELS = false, SHOW_BORDER = false` in main.js, do not add `label` entries to script.json, and do not draw any frame border. Captions stay. This overrides the reference style below.

## 0. Analyse the reference first (always)
```bash
ffprobe ... ; ffmpeg -i ref.mp4 -vf "fps=1,scale=240:-1,tile=8x4" -frames:v 1 sheet.jpg   # rhythm + palette
ffmpeg -ss <t> -i ref.mp4 -frames:v 1 f.png                                                   # 4-8 full-res frames
```
Write down: caption font/size/position/colours (ignore any labels/border in the reference), character construction (front/side, line weight, shading), palette per mood, shot length, camera motion, narration or not.

## 1. Pipeline (horror engine)
1. `script.json` - lines: `hi` (Devanagari for TTS), `caps` (2-4 word Hinglish chunks, `*word*` = lime highlight), `shots` {chunkIndex: shotName},  (no `label` entries - user rule), `voice` (narr|ghost|mother), `pause`.
2. `python3 tts.py` -> `vo/narration.wav` + `timeline.json` (caption times from detected pauses, shot cut times, labels). Narr rate 128, gap 0.42 s; ghost = pitched down + echo + tremolo.
3. `src/bust.js` front busts (CAST: mohan, gauri, ghost, maa; EXPR list), `src/sets.js` sets, `src/main.js` one builder per shot name `B.<name> = () => ({s, c, update(t, dur, T)})`. Consecutive identical shot names are merged into one shot.
4. Overlay (captions only) is a 2D canvas drawn every frame and composited on top with an ortho quad after the composer, so post FX never touch the text.
5. QC stills: `node render.mjs stills 1.5,3.2,...` -> `python3 qc.py out/qc.jpg 8 out/still_*.png` and LOOK at the sheet. Mid-points of every shot: computed from timeline.json.
6. `node render.mjs video 30` (~40 s for 45 s of video on Metal GPU) -> `python3 sfx.py` -> mux:
   `ffmpeg -i out/silent.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:v libx264 -preset slow -b:v 8M -maxrate 10M -bufsize 16M -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart final.mp4`
7. QC the final: one frame per second sheet + frames at cuts (cut±0.1 s). Fix, re-render, repeat.

### Voice + SFX with ai33.pro (when the user wants ai33pro audio)
- The user gives an API key: save it to `~/.ai33_key` (chmod 600) and never echo it; scripts read the file. If they paste it in chat, still use the file and suggest rotating it later.
- `tts_ai33.py` (engine/horror) = tts.py with ai33: POST `https://api.ai33.pro/v3/text-to-speech` (multipart: text, voice_id, speed) -> task_id -> poll `GET /v1/task/<id>` until `done` -> download `metadata.audio_url`. The CDN returns 403 without a browser `User-Agent` header. Cached per line in vo/lNN.mp3 (delete one file to redo one line). ~1 credit per character.
- `script.json` gets `"voices": {"narr": ..., "dadi": ..., "ghost": ...}` (ElevenLabs ids with the `elevenlabs_` prefix). Find voices with `GET /v3/voices?provider=elevenlabs&language=Hindi&search=horror|old|whisper`. Good picks: narrator `elevenlabs_gQHiMda6xlYavjPRcMYU` (Amit Gupta, bhoot kahani), old woman `elevenlabs_wSMP2ehaozb5I36yi8vg` (Dulari Didi), creepy whisper `elevenlabs_F4AXgTwG8nWPB9dcXaTh` (Krishna). ElevenLabs Hindi reads slow: `atempo=1.12` on narration (90 s story ~ 13 lines of 1-2 sentences).
- Check the voice by transcribing it: `POST /v1/task/speech-to-text` (file=@narration.mp3) and read `metadata.json_url` `.text`. A heavy ghost FX (pitch 0.86 + long echo) made "दीं" heard as "नहीं दीं", flipping the meaning: keep ghost FX light (asetrate 0.9, short echo) and re-check that line.
- `ai33sfx.py`: real SFX from `POST /v1/task/sound-effect` (JSON: text, duration_seconds, loop, model_id `eleven_text_to_sound_v3`), 60 credits per second, result in `metadata.output_uri`. Cached in sfx/<name>.mp3; sfx.py loads them with ffmpeg and places them per shot (crickets/wind loops on night shots, dogs howl, knock, straw rustle, running, charcoal scratch, rooster, hit + riser on scares).

Font: Graphik Black from ~/Library/Fonts (copied to `fonts/`, loaded with FontFace). render.mjs serves `.ttf`; set `PAGE=test.html` to render a test page (bust sheet).

## 2. Horror lokkatha style spec (from reference "Peeche Mat Mudna")
- (Reference had a tribal border and top-right labels: NOT used, user rule.)
- Caption: Graphik Black ~92 px, UPPERCASE Hinglish, white + black 0.2*size stroke + soft shadow, keyword `#d9f53c`, centred at y=1555, pop-in 0.86->1 in 0.1 s, held until next caption.
- Characters: front-facing busts, thin dark ink `#1b1210`, flat skin + one flat shadow shape on viewer's right + parallel hatching inside shadows (neck, jaw), big almond eyes with iris gradient and highlights, thick upper lid, cheek blush. Women: odhni with gold dotted rim, drapes over both shoulders, jewelry (tikka, bindi, nath, jhumka, necklace). Chudail: pale grey-blue skin, dark eye sockets, tiny pupils, 70 wet black strands over the face, dark red torn odhni.
- Face detail that makes it read like the reference (bust.js v2): shading = FINE HORIZONTAL line hatching (`hatch(..., {angle: Math.PI/2, gap .026, lw .0045})`) clipped to the shadow side, forehead band and neck, not diagonal; brows built from ~34 short hair strokes over a 85% alpha base; eyes with a strong crease line, socket shadow, iris radial streaks + dark ring + two highlights, pink tear duct, under-eye line, outer-corner flick for men; nose with a left bridge line and hatched right side; nasolabial folds, philtrum, chin line, lip highlights; men get cheekbone/jaw lines, scalloped curl rows in short hair, jagged hairline, strand-textured mustache, dense stubble. `soft: true` (women, chudail) drops the hard construction lines. Chudail: middle-parted scalp cap, ~95 clumped strands from the parting, white streaks + drip drops, mole, smudged radial-gradient sockets, white eyes with ringed pupils, bright red lips. Odhni fabric gets faint vertical thread lines; kurta gets fold lines.
- Check faces at full size with `PAGE="test.html?l=mohan:scared,gauri:neutral,ghost:ghost,maa:call" node render.mjs stills 0` (engine files sit flat in engine/horror; in a project put the .js files in src/) next to reference crops before every full render.
- Full-body walker (`walker.js`): never a stick figure. It is a jointed side-view rig in the bust style: profile head (nose, lips, chin, ear, profile eye, hair-stroke brow, mustache, stubble, scallop hair, horizontal hatching behind the jaw) on a neck that is hidden by a stand collar; long kurta with folds/slit/placket + shawl (long end down the back, short end down the chest, fringe); arms in two parts (upper arm from a rounded shoulder, forearm with cuff, wrist and a FIST with finger lines + thumb); legs thigh -> shin (knee bends on the forward swing) -> foot with chappal (sole + strap, scaled 0.78); far limbs darkened with `{color:'#9a9aa4'}`. Draw order with `renderOrder` (far arm 1, far leg 2, near leg 3, head 4, torso 5, near arm 7, lantern 8, glow 9), not z offsets (camera tilt breaks z sorting). A held prop is a CHILD of the forearm at the grip point, pivot at its handle top (`lanternSprite(lit, broken, true)`), counter-rotated by the summed arm angle so it hangs straight and swings. Keep the feet above the caption (camera target y ~0.9, distance ~7.8).
- Night: sky `#0b1322`->`#1f2c44`, moon with glow, cloud bands, tiled-roof huts with red plinth + white triangles, temple with red flag, water glints. Busts at night tinted `(0.36,0.4,0.55)` (linear multiply - needs to be strong), lantern = additive warm glow.
- Flashback/day shots warm (ochre haveli wall, framed paintings, niches) with no night tint.
- One cut per 1-2 captions, slow push-in on every shot, blink every ~3 s, breathing scale, shake + white flash (0.5 -> 0 in 0.12 s) on ghost reveals.
- Sound: 55 Hz drone + wind + crickets, sparse reverb piano A minor, risers into hits on scares, scream at the end, heartbeat on tension shots, drips/splash/steps/creak foley, narration ducks the bed by 45 %.

### Field / scarecrow story kit (`farm.js`, story "Khet ka Bijooka" in engine/horror/story_bijooka)
- `fieldScene(FPAL.day|night|dawn, {hutX, hutZ, front, moonX, moonY, gap})`: sky + sun/moon, khejri/ber tree line, Bhola's hut (`oneHut` uses the exported `hut()`), 3-4 rows of bajra stalks with seed heads, ploughed furrows, ground. `front:false` behind busts (the foreground crop row would cover the bust).
- `scarecrowFull(mode)` (pole, crossbar, patched maroon kurta, rope belt, straw, clay-pot head with torn turban) and `scarecrowBust(mode)` (same 3.0x3.7 canvas as busts). Modes: blank, e1, e2, eyes (charcoal), evil (pupils), turn (face shifted), bhola (human face on a sack head). The final "it has his face" bust is a normal CAST entry (`bholaScare`: burlap skin, `scareClothes`, `scareHead` = weave + stitched seams + straw + turban) so it blinks like any bust.
- Props: `strawHand` (hand on the shoulder scare), `charcoalHand` (painting the face, textures switched e1->e2->eyes while the tip traces each feature), `dog('howl')`, `windowWall` (transparent barred window: the scarecrow bust behind it), `emptyPole`, `diyaSprite`.
- `walker({colors})` changes the outfit (villagers must NOT look like the hero) and `stand()` gives a relaxed standing pose. Two walkers frozen mid-stride facing each other read as a fight: use `stand()` for people who are just looking.
- Lip flap for a talking bust: two busts (open-mouth expr + closed expr) toggled by `talking(voice, T)` (line active and `hash(floor(T*9)) > 0.35`).
- A shot can cut inside itself: return an object and set `o.s` / `o.c` in `update` (renderAt reads them after update). Used for wide push -> detailed close-up at the end.
- Light skins (burlap) need a much stronger night tint: `(0.3, 0.34, 0.5)`; `(0.55, 0.6, 0.78)` still looks like daylight.

### Backgrounds and props (round 3 learnings)
- The 12x9 bust backdrop at z -3 is only seen around canvas x 4.3..7.7, y 2.2..7.5 (camera ~6-7 units away, fov 30); the bust hides the centre. Put details THERE (frieze band above the head, paintings + niches + sconces at the sides), not at the canvas edges, or the background reads empty.
- Interiors are built from helpers in sets.js: wallBase (gradient + stains + faint horizontal hatching), frieze (diamond + dot band), elephantPainting, niche (arch with pots), hangingLamp (chain + warm glow), wallSconce, ceilingBeams, vignette. Haveli = warm ochre; Mohan's room = blue-grey with barred arched moon window, peg with shawl, photo frame, cracks; mother = doorway into a lamp-lit room with toran + mandana motifs; day lane = ochre houses, jharokha, temple, marigold flags.
- Well (wellFront): two layers (back = posts with grain, beam with lashings, spoked pulley, ropes, rim top ring + opening with inner wall; front = irregular stones mapped on the cylinder, shadow + horizontal hatching, front rim ring + thickness band, chabutra platform, brass bucket, moss dots, grass). Canvas half-ellipse paths: lower half = `ellipse(.., 0, Math.PI, false)`, back = `(.., Math.PI, 0, true)`; the body's top edge must follow the lower rim arc or it paints over the opening. Pivot at the platform foot so it sits on the ground plane.
- Something falling INTO the well: renderOrder back 1 < object 2 < front 3 (set only in that shot; global renderOrder on the well draws it over busts in other shots).
- Never show an abstract stand-in (a red square in a black disc). Show the readable action: odhni (gold border, buti dots, folds) flutters down past the rim, splash drops fly up, then the top-down shaft with dark water, moon reflection, floating odhni, ripples, bubbles. The top-down camera must be far enough (z ~6) that the stone ring frames the water.

## 3. Warm sepia village style (engine/warm-2d)
Side-view cut-out rigs (`makeChar`: hip/torso/head/arms/legs planes, expressions swap head textures), orthographic-feel perspective camera, parallax house rows, toon 3D props (lathe pot, potter's wheel with inverted-hull outline), paper/grain post shader, per-scene tint for dusk/night with additive diya pools, bloom, no dialogue, synth tanpura/santoor/dholak score.

## 4. Bugs already hit - check these first
- Path with spaces: use `fileURLToPath(import.meta.url)` in render.mjs, not `URL.pathname`.
- `applyTint` must handle material arrays (toon cylinder with 3 materials).
- Tints multiply LINEAR colour: 0.55 only darkens to ~0.76 visually; night needs ~0.06-0.2 for sets, ~0.36 for faces.
- Fake light pools: big additive glows wash the whole frame; keep pools 3-4 units at <=0.3 opacity.
- Grain hash `fract(sin())` with big coords makes diagonal stripes; use the hash12 (`fract(p3...)`) version and wrap time.
- An anim that writes `scale.y = 1 + ...` overrides a scaled bust; keep a base scale (`b.s0`).
- Mist planes over busts make night scenes grey; keep bust-shot mist <= 0.08.
- Odhni back panel must be drawn BEFORE the body, drapes AFTER the body; hair under it must end at the shoulders.
- Top-down well POV: camera must be far enough (z 4-5) that the stone ring frames a small reflection; reflection busts scaled 0.3.
- Check the subject is inside the 9:16 frame: visible half-width = dist * tan(15deg) * 0.5625 at fov 30.
- Contact sheets: `xstack grid` needs an exact input count; use `qc.py` (PIL) instead. Convert RGBA to RGB before JPEG.

### Small-detail audit (user checks these; do it every round)
Render every shot's midpoint at 540x960 (4 per sheet) and look at props, not just faces:
- Every prop must REST on something: bucket on the rim slab (never over the opening; `bucketSpot()` puts it mid-slab), fallen lantern lying flat on the ground (rotation -pi/2, pivot y = half its width * scale) with a contact shadow, walker feet with a soft shadow (depthTest off so the ground does not cut it).
- Ropes end where they are tied (knot on the bucket handle), not at an edge.
- Ground must reach under the camera (`ground(40, 28)` at z -10) or the scene background shows as a flat band at the bottom of outdoor shots.
- Vertical glow/mist planes crossing the ground make hard horizontal lines: mist sheets fade at top and bottom, the lantern glow has depthTest off.
- No floating decoration (pale pebble ellipses read as blobs: removed).
- Light beams start at their source (moonbeam from the window, going into the room).

## 4b. ILLUSTRATION QC (user rule: "up to mark") - run BEFORE the first full render and after every fix
The user checks stills and rejects drawings that are below the bust quality. Round 1 of "Khet ka Bijooka" failed 17 points (list in engine/horror/story_bijooka/ILLUSTRATION_QC_round1.md). Do this every time:
1. Render EVERY shot midpoint at full size and look at 3 per sheet (`qc.py out/a.jpg 3 ...`, 300 px wide each is the minimum to judge drawing). Not 8-up thumbnails.
2. Write a table: shot | mistake | rule. Fix all, re-render the same frames, repeat until the table is empty. Then render the video and check a 1 fps sheet.
Rules (each one has failed before):
- **Style match**: every prop, animal, hand and garment gets the bust treatment: ink outline, one flat shade side, horizontal hatching inside the shade, fold lines, texture. A flat cartoon shape next to a hatched bust is a fail (first scarecrow kurta = flat box with rectangle sleeves; first dogs = stick legs).
- **Readability**: it must read at a glance at phone size. Hands need a wrist + fingers + thumb (a stick hand reads as a bone; a straw hand needs 4 tied finger bundles + thumb + sleeve). Turbans are 3-4 overlapping wrapped bands with a knot and tail (one curved band reads as a lampshade/hat). Charcoal marks are scribbled loops with smudge and grain (a clean black ellipse reads as a hole). Sack-cloth weave stays faint (alpha ~0.2, irregular lines) and seams are sparse X stitches (dense ticks look like spider legs).
- **Composition**: no tangents (an object just touching a head/ear edge looks pasted: separate it or overlap it clearly), no bar/pole through a face (window: bars only at the sides), nothing important cut by the frame edge, no empty bottom third in wide shots (`foregroundTufts` in front of the camera).
- **Everything rests on something**: a diya is held in hands (`diyaHands`) or sits on a ledge, never floats.
- **Staging**: characters look at what the line is about (villagers stand on one side facing the scarecrow, not facing each other); pose fits the action (standing people use `stand()`, not a frozen stride).
- **Depth + light**: background figures darker (tint ~0.16-0.2) and pushed back; a glow covers at most 1/3 of the frame.
- **Continuity**: the same character looks the same wide and close (the wide Bhola-scarecrow uses the bust head `CAST.bholaHead` on `scarecrowFull('headless')`, not a simplified face).
- **Expression**: the face shows the line ("hansa" = open eyes, raised brows, open laugh; lid 0.35 read as a smirk).
- **Proportion**: props and people at believable sizes (scarecrow scaled ~0.75 next to a person).
Round-2 lessons (fixes that LOOKED done in code but still failed on the full-size still - always re-check the pixels, not the intent):
- Charcoal eye drawn as concentric loops still fills into a clean black disc. Use a jagged blob + two layers of zig-zag strokes with clay showing between them + broken outer ring + overshoot streaks (`scribbleEye`).
- Straw "finger bundles" read as a banana bunch, and 4 twine bars at the wrist read as a ladder. A hand made of straw = a stitched sack-cloth GLOVE (back of hand, 4 fingers with knuckle creases, thumb, X-stitched seam) with straw poking out of the tips and cuff, one twine wrap. Size it like a human hand next to the face, resting ON the shoulder.
- Turban bands with gaps between them read as stacked planks/hoops. Draw a solid wrapped mass first, bands overlapping on top (no gaps), plus one diagonal cross-wrap.
- Even 0.22-alpha full weave lines read as a grid on a face. Burlap = ~500 short broken dashes + a few light slubs.
- A background character that does not fit next to the lead's head: either show it fully in the side gap or drop it. Half a figure cut by the frame edge behind a head is clutter.
- Held props (diya) must sit ABOVE the caption band (caption ~y 1550 of 1920), else the caption hides them.
- Night huts near the camera: tint walls to night blue (`setRGB(0.24,0.27,0.4)`), a plain dim still reads light grey under mist.

### 4c. HUMAN-STYLE ZOOM QC (round 3: the user still caught the dog, the walking hand and the lantern)
Full-frame sheets (even 480 px wide) hide drawing errors; the user looks at a phone screen and notices every hand, prop and animal. So, after 4b:
1. List every hand, held prop, animal and machine-like object in every shot (walker fist + lantern, dogs, charcoal hand, diya hands, villagers' hands, scarecrow hands...).
2. Crop each one from the full-res still and look at it at 1.5-2x (about 600-900 px for the object). Ask "would a person instantly say what this is, and does it look like the busts?".
3. Check these specifically - each one failed before:
   - **Gripping hands**: the held object's handle must disappear INTO the fist (render the prop under the arm, `ro(lant, 6.5)` < arm 7). The fist is ONE rounded silhouette with a scalloped finger edge, creases and a thumb over the index finger; separate finger lobes stick out like stubs, a rounded box with a hook thumb reads as a mitten.
   - **Elbows**: a sleeve segment needs a rounded cap at the joint, not a rectangle (box corner at the elbow).
   - **Props with a real-world shape**: draw the real parts. Hurricane lantern = wire bail, vented hood + cap, side tubes, bulging glass globe with highlight and wire guards, flame with core, wick, burner collar, fuel tank with knob. Three flat rectangles + a glow is a fail.
   - **Animals**: real anatomy, not stacked shapes. Sitting dog = haunch, thigh with knee and hock kink + long hind paw (fill only, outline only the knee/hock/paw edge: an outlined loop reads as a plate), tapered front legs with paw and toe lines (not planks), thick short neck, skull bigger than the muzzle, open jaws with mouth, tongue and a canine, ear folded back, collar WRAPPING the neck with twist marks + knot (not a floating rectangle). No random "(" fur ticks; fur strokes follow the form.
   - **Hands holding a bowl/diya**: palms under it, 4 fingers wrapping its side in front of it, thumbs on the rim, bangles wrapping the wrist; and lift it above the caption band.
   - **NO FLOATING LIMBS (round 4, user rule: "float mistake nahi hona chaie")**: every arm, hand and sleeve must visibly connect to a body OR run off the frame edge in EVERY frame of the shot (check first, middle and last frame, not just the midpoint).
     - A sleeve that ends mid-frame (pointed or flat end) = floating hand. Draw the forearm long enough to leave the frame, entering diagonally from a corner like a real arm (not a vertical pole from the bottom), widening toward the elbow.
     - Dadi-style forearms under a held prop run down to the frame bottom; never stop them at the bangles with a flat sleeve plate.
     - A hand reaching from a background figure: its sleeve must fade into / overlap that figure's body in the same tone (a brighter sleeve on a dark body reads as a separate piece).
   - **Joints**: jointed rig parts (upper arm / forearm) are rounded at BOTH ends with the SAME radius around the joint centre, the lower part drawn on top. Make each part canvas tall enough that the round cap is not clipped by the canvas edge (a clipped cap shows as a flat line + box corner at the elbow). No separate wrist block between cuff and fist: the hand grows out of the cuff.
4. Fix, re-crop the same objects, repeat until each one passes. Only then render the video.

### 4d. NECK + CHARACTER TURNAROUND (shaadi round: user caught a line across every neck)
- **No seam across the neck.** The chest skin under a saree/blouse neckline must NOT stroke its top edge (it used to close the path straight across the neck at y 2.3, so every lady had a "cut" line on her neck). Use `chestSkin(g, c, body)` in bust.js: fill, stroke everything except the band where it meets the neck, and run the neck's shadow side down into the chest with a fade. For open shirt collars draw a skin V that continues the neck (`photogVest`). Zoom-check every neck at 2x before sending.
- **Character sheets the user wants for multi-character / long videos:** one 16:9 sheet per character with FULL BODY front / left / right / back + a big talking close-up + 4 expressions (`src/figure.js` + `src/turnaround.js`, page `turnaround.html`, render at W=3840 H=2160 and downscale for QC zooms).
  - FRONT re-uses the approved bust in FULL-BODY MODE (`drawBustLayer(g, {...c, full: true})`): blouse, pallu, odhni drapes, vest, sherwani and dupatta paths in bust.js extend down in the SAME path when `c.full` is set. Never clip the bust and glue a second piece below it: round 2 of this sheet did that and the user caught mismatched lines at the seam (thin line across, edges jumping, hatch/shade stopping on a horizontal line).
  - Anything that must sit UNDER the bust's cloth (forearms under the odhni, Vikram's arm under the dupatta) is drawn BEFORE the bust; sleeves that sit over the shoulders are drawn AFTER.
  - One edge = one line: where two shapes meet (waist, skirt top vs torso bottom) let only one of them stroke there; two near-parallel strokes read as a mistake.
  - Shade and hatch must never end on a straight horizontal cut in the middle of cloth or skin: end them on a real edge (the collarbone, a hem) or extend the box. Neck hatch only in the under-chin shadow; the neck shadow ends on the collarbone line.
  - The shared `hatch()` covers a rotated square bigger than its box: always clip it to the box, or horizontal hatch runs across the whole garment.
  - Draw full-body ink thicker (`setLW(0.018)`) so line weight matches at small scale.
  - An arm whose path has fixed shoulder points must be CLIPPED (not just started lower) when it starts under a dupatta, or self-intersecting wedges appear.
  - Cloth over an arm (odhni, dupatta) must agree in every view: drapes end at the elbow in front, side and back; the hand comes out from under the cloth edge (never floats).
  - Side view: neck base at ~2.42 front / 2.32 back (a lower torso top gives a giraffe neck); camera hangs on a visible strap touching the chest; jewellery under a ghoonghat is drawn BEFORE the veil.

## 5. QC checklist (run every round, fix everything)
Faces: proportions, eyes/blink, expression matches the line, no clipped hair/odhni, neck length. Framing: subject in 9:16, no border and no labels anywhere. Light: night dark enough, no grey wash, glows not blown out. Text: caption readable, highlight words right, captions in sync with voice. Motion: every shot moves, no pops at cuts, ghost reveal has flash+hit. Sound: loudness -14 LUFS, voice above bed, scares land on cuts. Compare side by side with reference frames before calling it done.

### 4e. ENVIRONMENT APPROVAL SHEETS (long videos)
- One 16x9-unit canvas plate per recurring place (`drawX(g)` in a sets file, ppu 240 at 4K), locked characters placed for scale with contact shadows (`envsheet.js`, figure soles at canvas y 11.25).
- QC lessons: plaster/stain texture = many tiny low-alpha mottles + speckle, never big ellipses (reads as camouflage); shade on a backdrop = soft gradient, never a hard rect edge; rose = spiral swirl, not an arc (reads as a "C"); fire = layered multi-tongue flames + sparks, not 4 teardrops; side-view people face the action; loops that lay scallops must stop before the edge.
- Flashback sepia: convert the finished canvas pixels (`sepia(g)`), plate AND figures; a material tint leaves blue skies blue.
- User feedback (Shaadi env round 2): characters looked "bahut small" at ~25-35% of frame height. Place them in the foreground at ~50-60% of frame height (4.4-5.4 of 9 units, feet ~8.3-8.6) and scale props (chairs) to match. Keep the label at the top so it never hides feet.

### 4f. 16:9 MULTI-CHARACTER PARTS (Shaadi ka Photo Part 1)
- Engine: `src/part1.js` (ortho camera in plate units, world x = px-8, y = 4.5-py; `frame(cam, px, py, zoom)` for push-ins). Plates from the approved env sheets, figures from figure.js, busts with talk/blink lip flap.
- GPU: canvas 2D `filter` (blur/brightness) on big canvases crashed the Metal GPU ("Metal command buffer execution failed", all frames black). Never use ctx.filter: blur = shrink 4x twice + scale up with imageSmoothingQuality 'high'; darken = rgba fillRect / source-atop.
- Build shots lazily and dispose the previous shot's textures (all shots at init lost the WebGL context). EffectComposer passes also failed after that: vignette, grain, flash and fade are drawn on the 2D caption overlay instead.
- Camera-screen shots: compose the "photo" in 2D (plate + drawBustLayer), show it behind a DSLR body plane with a hole + HUD; zoom by scaling the photo plane, clamp the target so the photo edge never shows.
- Story QC: a close-up's background must be what is behind that person (photographer facing the stage -> aangan behind him), and an "empty" reveal shot keeps everyone who is really there (only the ghost's spot is empty).
- User feedback ("thik he but best nahi, thoda aur expressive"): static busts with one generic 'talk' face read flat. Now standard: bust.js modifiers `expr+talk` (mouth opens, emotion kept), `+L/+R/+D` eye looks, `+closed`; new EXPR uneasy/beam/gasp. part1.js `rig(key).act(t, T, [[t,'expr+L'],...], voice, {dx,dy,rot,closed})` = lazy faces, head bob + tilt while speaking, 0.28 s scale punch on every expression change. Direct acting beats per shot (eye darts toward the other speaker, smile -> worry -> gasp with camera punch + shake, everyone blinks on the flash, a sideways guilty glance), handheld drift on wides, camera face-detect brackets (one red, flickering, on the ghost), and a one-beat ghost glimpse inside a light flicker at the end of a part.

### 4g. LONG-VIDEO CRAFT (read before planning any 16:9 long video)
Read `references/long-video-craft.md` (rules + part QC checklist) and `references/ref_natia747_data.md` (measured data from a 10M-sub cartoon long video). Short version: hook image in 0-3 s, establishing wide, premise in the first line by ~15 s; one shot per line + a reaction shot after every scare/reveal; base ~18-20 cuts/min (median shot ~2.2 s, nothing > 8 s unless a planned dread hold), 30+/min at peaks; something moves in every shot (blinks, pupil slides, head bob, gestures); low angle = fear, high = alone; story prop always visible; a wordless mood/music beat every 2-3 min; a turn at every part end / ad slot; calm payoff at the end. Run the checklist in section 7 of that file on every part, together with the visual QC.

### 4h. ACTING SHEETS + CRAFT-DRIVEN PART (Shaadi Part 1 v3, user: "analysis data ke sath better character sheet and part 1")
- bust.js now has HAND GESTURES as expression modifiers: `+wave +raise +point +chest +mouth +cheek` (add `r` for the viewer-right hand, e.g. `+pointr`, `+chestr`). The forearm always enters from the bust's bottom edge (never floats), so the bust bottom must sit below the frame. Per-cast `sleeve/sleeveCheck/cuff` or bare skin with `bangles`, `mehendi`, `nail`. Hand = 1.32x local scale (smaller read as a child's hand). Curled fingers = short 0.075 stubs (longer stubs read as extra fingers). Pointing works best with the forearm diagonal and the hand angled out (~-1.2 rad); a horizontal point reads as hitch-hiking. Cheek = BACK of the hand on the face; palm out beside the face reads as a wave.
- Stronger faces: brow ranges up (browUp*0.07, browIn*0.08), `skew` (one brow up), pupil look range 0.056, pinpoint pupils when wide>0.8; new mouths `O` and `grit`; new EXPR doubt / fear / oh; `+O` and `+U` modifiers. Lip sync in rig().act alternates `+talk` / `+O`.
- rig() draws its own faces at a chosen ppu (420 normal, ~680 for a 2x punch-in) and they are freed with the shot; the global bustTex cache at 720 ppu wasted GPU/CPU.
- `src/actsheet.js` (PAGE=actsheet.html, 1920x1080): per character 12 panels (6 emotions + 6 acting beats) and a cast line-up in colour + black silhouette. Shaadi finding: Pooja / Kamla / Shanti share one silhouette (odhni) -> tell them apart by colour + marks and never show them only as silhouettes. Labels are fine on approval sheets.
- Part plan using long-video-craft: 0-1.7 s hook = tight on the scariest image (camera-screen ghost face + red bracket + soft "screen" lift so a dark face reads), 1.7-3.1 s context (whole photo, boxes lock), 3.1 s snap zoom back to it + white flash + boom, dip to black, then establishing crane-down wide -> a DIFFERENT mid framing (same framing twice = invisible cut) -> couple close-up; speaker shot per line with gestures; reaction close-up (fear, heartbeat) after every reveal; a 0.75 s doubt reaction before the final reveal. 16 shots in 32 s, median 1.7 s, max 3.1 s.
- tts.py shot keys: caption index, `+s` = seconds after line start, `e+s` = seconds after line end (cut inside pauses without touching the voice). Re-running tts.py is free (mp3 cached).
- Static wides still need motion: lean the figure group toward the prop, tiny bob on others. Keep gesture hands above the caption band (y < ~8 plate units): raise the bust (bottom 9.0) when a chest gesture would sit under the caption.
- New ai33 SFX that sell beats: heartbeat (reaction close-up), boom (hook snap / reveal), gasp.

### 4i. STYLE DECISION (7 Dec 2026)
A flat toon restyle matched to the comedy reference (`src/toon.js`, `toonsheet.js`: thick outline, huge white eyes) was built and REJECTED by the user ("pahele wala better lag raha tha"). Keep the ink/hatching bust.js + figure.js look; use reference videos only for craft (long-video-craft.md). If a restyle is ever asked again, show ONE character as a side-by-side test before building the whole cast.

### 4j. INDIAN VILLAGE CAST PIECES (Bijli Jaane Ke Baad, engine/bijli)
Reusable, same ink style. All in `engine/bijli/bust.js` + `figure.js` (copy over the older ones for a new project):
- **Child (8 yr)**: `child: true` draws the bust in passes (body at CHILD_K 0.8 hanging from the neck with ink LW/0.8, head full size, hands last) -> big head, small body. Kid face params: `faceW 1.07, jaw 1.0, chinUp 0.1, eyeS 1.16, noseS 0.78, handS 0.86`. Full figure: `childFront/Side/Back` set the whole figure down by CHILD_D 3.05 so soles stay on the ground; niker to the knee, chunky legs, chappal scaled 1.45 (small feet looked like blobs). Without chinUp/eyeS the boy read as a teenager.
- **Do choti girl**: `hair: 'plaits'` = `back: plaitsBack`, `front0: plaitsFront` (drawn BEFORE the face so the jaw hides the plait root), `hairFront: plaitsCap`; `braid()` lobes drawn bottom-up, `ribbonBow()`. Profile hair strands must be smooth curves (the male wavy strands looked like a man's curls).
- **Salwar kurta + U dupatta** (`salwarKurta`, FIG bottom 'salwar'): arms drawn AFTER the bust with `top: 2.62` clip so the dupatta corner stays on top of the shoulder; back view = two dupatta ends hanging from the shoulders.
- **Lineman**: `khakiShirt` (epaulettes, flap pockets, pen) + `gamchha` head cloth (red check `checkCloth`, knot + tail viewer-left; profile knot sits BEHIND the ear) + FIG `top: 'shirt', foot: 'chappal'` (rolled sleeves cuff at 4.85).
- **Elders**: Dadi = white saree + red border + glasses + tulsi kanthi (`sareeKanthi`); Maa 40 = no `age` wrinkles (looked 55), red glass bangles not chooda (chooda = newly-wed).
- **Faceless monster** (`shadow.js`): tall thin dark body with blue hatch + cold rim light, several human mouths with teeth (modes shut/whisper/open/scream/burn), long jointed fingers, lower body breaks into smoke. Smoke must fade in with a gradient from above its start line (a flat-topped wisp row made a hard horizontal band). Show it on a night-blue sheet, scaled so its smoke meets the people's ground line.
- zsh arrays are 1-based: when mapping still_N to names in a loop use `N:name` pairs, never `${arr[$i]}`.

### 4k. VILLAGE ENVIRONMENT PLATES (Bijli, engine/bijli/sets.js + envsheet.js)
- Draw every set ONCE in day colours, then light it with `lightGrade(g, ambient, lights)` (multiply by a light map: ambient fill + additive radial pools). Night / bulb / dusk / power-cut variants of one place come from the same drawing, so props never move between shots. Redraw bright sources (lalten globe, bulb, diya flame) AFTER the grade so they stay bright.
- Night ambient around `#2e385a`-`#3a4466`; darker (`#20263c`) made the door close-up unreadable. In a close-up, give the main light a radius of at least 11 units.
- Lanes and streets: use real perspective `S(X, Y, z) = [VX + X*F/z, VY + (CY - Y)*F/z]` (F about 3.9, camera 1.6 m) and build houses as wall + eave + back roof slope + gable, far to near. Faked "slices toward the VP" gave a corridor of giant walls with black parallelogram windows.
- Wide fields: fill the whole ground first (the converging bund wedges collapse to a point at the horizon and leave black gaps), then a patchwork of horizontal bunds that widen toward camera plus side bunds converging on a VP. Pole height = (base - horizon) x constant, so a pole line shrinks correctly.
- Trees: clumpTree, which strokes all circles thick, then fills all circles, then adds a light-side circle. This gives ONE silhouette outline. Per-circle strokes looked like a pile of balloons. A banyan is wider than it is tall, has aerial roots as thin wavy strands (never straight posts) and a chabutra.
- Temple: shikhara() (curvilinear tower + ribs + amalaka + kalash + flag, small mandapa). A plain egg / bullet shape reads wrong. Keep poles from standing in front of it.
- Shadow hands under a door: scale the whole hand with g.scale (drawShadowHand's own s only scales x). The fingers should run onto the moonlit strip.
- Smoke: soft radial-gradient puffs drifting upward, never stacked flat ellipses. A fresco is painted on the wall (painted border, small irregular flakes near the edges), not a framed picture with big white ovals.
- Approval sheet layout: main plate at 75 % with the locked cast for scale, variant thumbnails in a right column, a notes line underneath, labels auto-fitted to their width. `envsheet.html?full=1` renders every plate full-frame for zoom QC.

### 4l. LONG-VIDEO PART BUILD (Bijli Part 1, engine/bijli/part1.js + tts.py + mix_p1.py + stt.py)
- **Silent lines in script.json:** `{"voice":"sil","sil":secs,"shots":{"+0":...,"+1.5":...}}` (tts.py adds silence + shots). Use them for the hook, the power cut and knock beats; LEAD = 0 so the hook starts at frame 0.
- **Check every voice line with stt.py** (ai33 speech-to-text, model scribe_v1, json_url can be a list). One-word lines fail most ("कौन?" came back "Gone"): make them 2 words ("कौन है?"). "और अँधेरे" heard as "हर": add a word ("और फिर"). Re-make only the bad lNN.mp3 (delete it, re-run tts.py).
- **Bust backgrounds:** blurPlate scale must cover the shift: `scale = max(1.25, (8+|bgX|+0.1)/8, (4.5+|bgY|+0.1)/4.5)` or black bars show at the frame edge.
- **Knock SFX:** generated "three knocks" came back as 4 fast knocks. Cut ONE knock out of the take and place it on the exact picture jolt times (shared KNOCK offsets in part1.js and mix_p1.py).
- **Lighting people to match the plate:** tint busts and figures: DAY (1,.97,.92), DUSK (1,.8,.66), BULB (.93,.86,.74), LALT (.92,.7,.5), GLOOM for dread beats; lerp to BLUE for a shiver.
- **Gesture heights (bust units):** shush wrist (-0.1, 2.3) puts the finger ON the lips; throat wrist (-0.22, 2.5) on the neck (2.5/2.72 landed on the chin/chest). Zoom-check every gesture frame.
- **Full-figure kurta (Ramu):** kurtaShawl needs a `c.full` lower part drawn LAST, filled without stroking its top edge, or a seam line shows at the bust cut. `FIG.plain` skips the lineman's pen, pocket and epaulettes.
- Power-cut grammar that works: bulb close + flicker overlay -> 0.5-0.7 s pure black (khat) -> lalten wide fading in from black.

### 4m. CAST-SHEET LEARNINGS (Bugyal / Lal Dupatta, Dec 2026)
- New headwear (pahadi topi, `src/pahadi.js`) must be drawn in ALL four views: bust front (`bustCore`), figure side (`profileHair` wrapper), back (`backFigure`, `childBack`). Anything drawn on the head AFTER the hat pokes through: child hair tufts are skipped when `c.topi` is set.
- A boat cap is a flat-topped trapezoid that sits low (band at y 0.45-0.8), not a dome; a dome reads as a helmet.
- New hair type (bob) must also switch off the old plait/braid branches in `sideSalwar` / `backSalwar`; check side view for leftover plaits.
- Side view, men in trousers: the far leg must not be offset at the hip, or a dark strip shows behind the shirt.
- Front full figure with a bust outfit (`c.full`): no flat-edged hatch blocks or props that stop at the bust cut (y 3.75); front kurta hem must match the side/back shirt hem; a shawl drawn only in front and not in side/back is a character mistake -> drop it or draw it in all views.
- Jewellery colour goes through `c.goldJ` everywhere (bust jewels, blouse piping, galoband, side `profileJewels`); silver characters otherwise keep gold bits.
- Fairy / beautiful spirits use `fairy: true` with `ghost: true`: soft cold shadow instead of black sockets, a real (pale) iris, no blood stains on the odhni. Corpse-ghost look only for corpse ghosts.
- Expression-row labels must fit inside 1920 px: keep them short (<= 16 chars).

### 4n. CHUNKY CHARACTERS, CLOSE FRAMING, MOTION, MUSIC (Dec 2026, user: "characters bht patle, view bht zoomed out")
- **FRAMING RULE:** characters must be **55-75% of frame height** in story shots; mostly medium shots. A wide is only for the 1st establishing
  beat. Dialogue = front figure (h 6.0 at cam zoom 1.2-1.4) or a bust close-up (`rig`, scale ~2.25, bottom 9.7) over a **blurred** set.
  Blur with canvas `g.filter = 'blur(9px)'` (downscale blur looked pixel-blocky).
- **Body builds** (`figure.js` BUILDS: toon / slim / heavy / short / tall / old / child; `c.build` per cast, default toon): figure is drawn
  offscreen then warped row by row (head / torso / legs zones), feet fixed. Toon = head 1.08, torso 1.18 wide, legs 1.12 wide 0.84 long.
- **Face variety** (`bust.js`): `faceShape` oval/round/square/heart/diamond/long + `faceK`, `eyeW/eyeH/eyeTilt`, `eyeX`, `eyeY`, `browY`,
  `noseW/noseL`, `earIn`. `scripts/facegen.py plan.json --save` picks params farthest from the cast and from past videos.
  Young/child faces get NO forehead worry-lines (read as age in close-ups).
- **Walk cycle:** `drawFigure(g, c, 'right'|'left', expr, { walk: phase })` (side views; legs scissor about the hip, near arm swings,
  bob keeps feet on the ground, saree/lehenga hem sways). Pre-render 12 phases. Tie position to phase: x = x0 + v*t, phase = (x - x0)/stride,
  stride (figure units/cycle) tara/saree 3.5, child 5.1, trousers 5.6 (times scale). Stop only at a half-cycle (legs together). See `demo.js walker()`.
- **Turn:** view swap at the middle of a 0.16 s x-squash to 38% (`turnAt`); a full squash to a stick looks broken.
- **Lip sync from audio:** tts.py stores a 30 fps loudness envelope per line (`env`, after tempo + FX). `mouthOf()`: smoothed < 0.34 closed,
  > 0.82 at a peak 'O', else 'talk' (~25% closed frames = natural). Works for busts and FRONT full figures (side profiles have no talk mouth).
- **Layered parallax environment** (`pahad.js`, LW 24 wide x 9.4): sky / peaks / ridges / village / ground / foreground, factors
  0.04 / 0.14 / 0.32 / 0.6 / 1 / 1.18; characters stand on the ground layer (f 1) so walking never slides. Shown at scale 1 (closer than
  a fitted 16-wide plate). Hide village/ground for a "look up at the peaks" shot. Clouds = union of circles (stroke all, then fill all,
  shade clipped to the circle union; never a source-atop rect on an opaque sky). Far houses: draw at globalAlpha 0.62, never a haze rect.
- **Region music:** `python3 music.py <region> <mood>` (ai33 Suno instrumental, cached in music/; `--list`). Mix ducked under speech:
  `python3 mix_demo.py <TAG> music/<file>.mp3` (0.30 -> 0.09 under lines, -14 LUFS). Check the music licence note in ai33 before upload.
- **Tagged voice runs:** `SCRIPT=x.json TAG=demo python3 tts.py` -> vo/demo_*.mp3 + timeline_demo.json (parts never overwrite each other).
  Shot keys can be negative ("+-2.2") to cut in before the line starts.
- Demo of all of this: `demo.html` / `src/demo.js` / `script.demo.json` (25 s Lal Dupatta scene).

### 4o. USER FEEDBACK 7 Dec 2026: "environment Indian hona chahiye", "leg floating", "side view pichka hua"
- **INDIAN FEEL IS MANDATORY.** A generic hill village reads as Swiss/Alpine (chalet balconies, neat scallop roofs, spiky peaks).
  Every set needs Indian cues: `src/gaon.js` has Garhwali **tibari** house (geru red-ochre ground floor, limewash, carved arched
  wooden verandah with blue trim, low hipped slate roof of rough slabs, outside stone stair, goth doors), **marigold toran +
  red swastik** at the door, **tulsi chaura** with diya, **lootha** (hay round a tree), small stone **mandir with saffron flag**,
  cement **bijli pole + sagging wires**, dish antenna, pahadi **cow**, brass **gagar**, **clothes line** (saree/dhoti/kurta with pegs).
  Other regions: make the same kind of kit (Bengal: mud hut + thatch + pukur + banana; Rajasthan: kachcha walls + jharokha; Kerala: tiled roof + coconut).
  Peaks = broad massifs (w 3.6-7), not a row of teeth. Props that sit behind the dry-stone wall are drawn BEFORE the wall.
  Anything taller than the ground layer's clip (y 6.45) goes in the village layer, or it is cut off.
- **Floating feet:** salwar / pyjama cuffs ended above the foot top (10.78 vs 10.9) -> dark gap. Always draw a skin **ankle** from
  under the cuff to the foot (front, side AND back views). Salwar top must stay inside the kurta (x 0.86, not 0.98).
- **Squashed ("pichka") profiles:** a fully shaded neck block from nape to chin + a straight clip at the chin made faces look pressed.
  Fix: slimmer neck (throat x 0.13, nape -0.27), shadow only as a band under the jaw + the back of the neck, a jawline stroke,
  child heads clipped along the jaw curve (never a horizontal cut). Side-view body depth `sk` 1.26.
- Women/teens: `build: 'slim'`; old: `build: 'old'`; toon build on a girl looked like a box.
- When the user sends tiny crops, find them with `cv2.matchTemplate` at several scales over the sheets + demo frames, then zoom the match.

### 4w. CLOTHES DRAPE FROM THE REFERENCES, NOT FROM HABIT (user, 7 Dec 2026: "ek to ap reference dekhe nahi, saree galat pahena rahe ho")
Mistake: the Bengal women got the old Garhwal/Rajasthan drape - a separate grey odhni cape over BOTH arms, a narrow pallu with a thin 0.04
border on one edge, a Nivi pleat fan down the skirt front. The refs (ref_saree2 r75/r77/r79 laal-paar, r18/r33 head pallu, r10/r15 widow)
show something else. Rule: before drawing ANY garment, open 3-5 refs of exactly that region + role and write down, per garment:
(a) which shoulder the end goes over, (b) which body parts are covered / free (arms? midriff? head?), (c) border width + on which edges,
(d) pleats or plain wrap, (e) how it looks from the side and back. Then draw THAT; never reuse another region's drape by default.
- Bengali saree = `drape: 'bengali'` in the CAST entry (bust.js `bengaliSaree`, `bengaliArm`, `bengaliHeadFall`; figure.js skirt/side/back
  branches): ONE cloth; pallu over HER LEFT shoulder (viewer right) as a wide band across the chest to the viewer-left waist; broad border
  (`borderW` 0.13-0.14 laal-paar, 0.05 widow) on BOTH long edges; with head covered the same cloth goes over the head, the border frames
  the face and runs on, unbroken, into the pallu's top border; back fall hangs behind the left arm; arms FREE (blouse sleeve to mid upper arm,
  bare arm, shankha-pola); skirt = front pleat fan + broad hem border (see the next point - the user's refs override the earlier 'plain wrap'); back view plain
  (no booti, no tassels). `modest: true` (old widow) = cloth covers the midriff.
- HOW INDIAN WOMEN WEAR THE SAREE (user's own refs, 7 Dec 2026: "see how indian women wearing sarees"): the pallu covers the WHOLE
  front - chest AND belly - for every woman (bare midriff = wrong; `modest` is now the default, `modest:false` only if a ref demands it).
  Full body: the pallu's bordered top edge runs from her left shoulder diagonally across the chest and ends on the viewer-left HIP (~y 5.35),
  so the top and skirt read as ONE cloth (no hard horizontal "top + skirt" line at the waist). The free end hangs from the left shoulder
  behind the arm to the KNEE (~y 7.7) with border on its outer edge and end. Skirt: pleats gathered at the front centre fanning a little to
  the hem, wrap hugs the hips, soft diagonal fold from the right hip, broad border ONLY at the hem (no stripe down the front). Blouse: high
  round neck, short sleeve to mid upper arm, arms free.
- MODEST NECKLINE, ALWAYS (user, 7 Dec 2026: "blouse ke paas aisa kyun chhod diya - India me bahut apmaanjanak hai"): the blouse front
  dipped to y 3.05 (deep scoop showing the chest) - offensive for an Indian village woman. Every blouse/kurta/choli now has a HIGH round
  neck: centre at y 2.72 (just 0.25 below the throat notch 2.47), shoulders at 2.62; side view top line 2.85->2.72. Never draw a deep V,
  sweetheart or cleavage on any woman, girl or ghost; the pallu covers the chest on top of that. QC: `neckqc.html?k=<all women>` at zoom.
- NO SKIN GAPS BETWEEN CLOTH PIECES (user, 7 Dec 2026: "still gap he"): after the neckline fix a small skin triangle stayed on the shoulder
  between the blouse top, the sleeve and the head pallu. Every garment edge must MEET or tuck UNDER the next piece: the blouse shoulder seam
  now follows the body outline up to the neck side (CX+-0.44, 2.42) and runs under the head fall and into the sleeve. QC: render the cast
  sheet at 3840x2160 and zoom every junction (shoulder, armpit, waist tuck, pallu ends); bare skin may only show where a real person's would.
- Other regions keep their own drape (default odhni/blouseSaree). A NEW region gets its own `drape` value built the same way.
- QC: `drapeqc.html?k=<keys>` renders front/left/right/back of every saree woman; put refs above ours in a compare sheet
  (sheets/bengal_saree_ref_compare.jpg) and check (a)-(e) one by one, zoomed, before showing the user.

### 4x. AUTO GATES + WHOLE-CAST UPGRADES (user, 7 Dec 2026: "ek ek karke sab improve and fix karo 1,2,3,4,5,6 all")
Every rule from 4w is now a machine check or a cast default, so it cannot slip back:
- CLOTHES GATE (`src/clothesqc.js`, `clothesQC(keys)`): paints skin magenta, renders the bust + front + side views and counts bare skin in
  zones: bust chest y 2.8-3.65 + shoulder gaps y 2.5-2.76; front chest 2.8-4.0 + BELLY 4.0-5.2; side front-of-torso and the waist behind
  the arm. More than 0.4% skin = `QC FAIL: CLOTHES` and render.mjs exits 3. bengalcast.js and turnaround.js call it for every woman;
  `drapeqc.html?k=women` checks all women (FIG kind 'woman', not children) in front/left/right/back; `&neg=1` self-tests the gate (it MUST
  fail a bare-belly test figure). New cast page = call clothesQC(keys) before READY.
- REGION DRAPES for every woman (`c.drape`): 'bengali' (pallu over both shoulders, wide red border), 'nivi' (pallu over the left shoulder,
  covers chest + belly, ends on the left hip, free end to the knee, front pleat fan, hem border) for plains/UP/Bihar/Rajasthan women
  (pooja, kamla, shanti, dadi, maa, gauri, aanchari, ghost), 'garhwali' (full-sleeve angra/cardigan, white patka at the waist, dhantu
  head scarf falling behind both shoulders, cuff at the wrist) for Garhwal women (aama, sunanda). Read from 48 Garhwal refs. `NIVI(c)` =
  any of the three. Variants must override a wrong inherited drape (aanchari got sunanda's garhwali - fixed to nivi).
- NATURAL BODY: saree/skirt tapers hips 1.04 -> 0.9 at the knee -> 0.98 at the hem (no straight tube); front forearms drawn after the bust.
- SIDE + BACK DRAPES: side = garhwali angra + patka or pallu borders + modest fill, head fall to 7.6; back = pallu panel to the knee
  (control points scaled with the length so no slivers), garhwali back panel to 3.5 + patka band. Every view must tell the same dress story.
- OLD CAST FACES: `OLD_FACES` in bust.js gives the old cast (tara ... bhola, 19 people) face kits picked by `facesearch.html` so every
  person differs from every other in >= 4 of 9 face features; variants (shantiVeil, chhotuFake, sunandaAanchari) inherit their person's face.
  Run facesearch.html after adding anyone: it must log `FACE QC ALL: ok`.
- MEN: `F.legs === 'lungi'` now has lungiSide/lungiBack (checked wrap, knot at the front, folds); `c.gamShoulder` = gamchha over the
  shoulder in ALL four views (front, side strips front+back of the shoulder, back strip) incl. the child figure; with gamShoulder no
  gamchha turban appears in profile. `hairStyle: 'receding'/'bald'` is painted in profile too. `c.thread === false` also hides the side
  thread/tabeez. Rule: any accessory added in one view must be drawn in all four (zoom every view before showing).
- GIRL FROCK (`munni`, FIG `frock: true`): girlFrock bodice (white Peter-Pan collar, flower print, sash), figure.js frockSkirt (flared,
  gathered, white scalloped frill above the knee), puffSleeve front/back + side puff, sash bow + tails at the back, plaits: front over the
  shoulders, side = one plait from behind the ear over the shoulder, back = both plaits going forward over the shoulders. A child girl uses
  `kidPlaitsBack` (the adult nape hair mass shows as black "beard" wedges under a child's narrow jaw). Soft brows, no mole on a child.
- FISHERMAN PROPS (bangla.js): `jaal(g, x, gy, s)` cast net hung to dry on a bamboo pole (mesh cone + lead-weight rim) and
  `khalui(g, x, gy, h)` bamboo fish basket (belly, neck, flared mouth, jute cord). In drawBangla by the hut, before the pond so they
  reflect; `o.fisher:false` hides them. Keep props OUT of the clear zones (door/ghat/walkway) - clearZoneQC checks it.
- GAON2 STAGE (`GAON2_STAGE` in gaon2.js): personH = 0.226 x (y - 5.0), calibrated on two doors of the plate (hero door 0.61 at gy 8.0,
  mid doors 0.31 at 6.55, adult ~1.12 x a pahadi door). Shots: wide (EMPTY) + aangan (zoom 9) + raasta (zoom 7) + teela (near knoll) - see 4y. Feet ON the slate, not the grass. Clear zones walkway + door with o.mark calls; gaon2test.html runs
  clearZoneQC (shaam + raat) + checkPlacement. Zoomed shots paint ONLY the visible crop of the plate at screen resolution
  (canvasTex(2hw, 2hh, ppu, g => { g.translate(-x0, -y0); drawPlate(g) })). Calibrate every new plate's personH on its own doors.

### 4y. CHARACTERS ARE BIG - NO TINY-PEOPLE SCENES (user, 7 Dec 2026: "character sizes dekho esa nahi hona chaie... itna small kiw, big character banna chaie... is type ka scene bane QC me remove kardo")
- Size is judged on the figure AS DRAWN: `figureBox()` (stage.js) finds the alpha bounding box of drawFigure; `placeFigure(stage, p)`
  scales so the visible head-to-feet height = personH x BUILD_H and puts the feet exactly on (x, y). Never scale by the 11.25 canvas
  (FOOT) again - the drawn body is ~20% shorter, which made everyone small AND fooled the old size check.
- `checkPlacement` FAILS (render exits 3): any hero under 60% of the frame height (HERO_MIN), anyone at all under 45% (ANY_MIN), head or
  feet cut by the frame. No per-shot lower thresholds. A wide plate with people therefore never passes: WIDES ARE EMPTY ESTABLISHING
  SHOTS ONLY; tiny background walkers are removed, not kept as "extras".
- Getting people big, creatively, without breaking the plate's perspective:
  1. tighten on them (aangan zoom 9 on the house front: two people facing each other, door behind - side views face the other person);
  2. bring them near the camera on the plate's own near ground (raasta shot, feet at the bottom of the frame);
  3. TEELA shot: a near grassy knoll right in front of the camera (`o.teela`, its own stage `ST.teela` with a much bigger personH)
     - people stand on it big, looking out over the valley, and the village/houses stay visible behind them = a "wide" WITH big people.
- Zoomed shots paint only their crop of the plate at screen resolution. Anything painted for the wide that looks bad up close must be
  rebuilt (gaon2 path stones were overlapping ellipses = "bubbles"; now packed without overlap, thinner lines, a light top).

### 4z. MOTION ENGINE - NO SLIDING, NO FLOATING, NO PAPER-PUPPET WALKS (user, 7-8 Dec 2026: "better animation movement - break nahi hoga, float type feel nahi hoga ... creative way me ye sab implement karo plugin me jo age jake use hoga")
Files: `src/motion.js` (maths), `src/figure.js` (rig + drawing), `src/actor.js` (scene rig), `src/motionqc.js` + `motionqc.html` (gate),
`src/motiondemo.js` + `motiondemo.html` (every feature in one 10 s shot), `walktest.html` (8 phases per character), `dbg.html?k=&p=&gest=&v=`.
- RIG: legs are hip -> knee -> ankle chains (`rigLeg`), arms shoulder -> elbow (`rigArm`), drawn as separate layers per segment and
  composited with a ball-joint patch whose width is measured ACROSS the segment in screen space (a row scan made a giant blob on a
  raised / mirrored arm). Walk keys (motion.js KEYS): heel strike, load, mid stance, heel off, toe off, swing - knee bend is NOT scaled
  down with the step (`min(1, amp*3)`), ankle `min(1, amp*2)`: short steps still lift the swing foot.
- FOOT CALIBRATION (`walkGeom` in figure.js): heel/toe and the sole PROFILE are measured from the drawn mid-stance frame per character
  (chappal tips, bare toes, child feet were up to 2x longer than the model and skated). Never hand-type heel/toe again.
- GROUND + ROOT MOTION: `groundShift` lifts the body so the lowest sole point touches the ground every frame; `rootStep` moves the body by
  exactly what the STANCE foot moved back. Stance = near leg from phase 0.1 to 0.6 (the trailing toe keeps the weight until it lifts).
- WALK PLAN (`walkPlan`): starts at mid stance (phase 0.25), steps grow over `ramp`, cadence eases, steps die out and the stop time is
  nudged so they end at a mid stance, then a settle dip. Integrated once at 240 Hz -> any frame in any order gives the same picture.
- TEXTURE WIDTH: `FW = 6` (was 5). The side-view depth widening (`SIDE_SK`) applies only 30% to legs (`SIDE_LEG`), otherwise every
  stride was stretched 26%. `fitAmp` lowers the step only if a stride would still leave the texture; `hemSpread` clamps cloth to it.
  Scenes must use `walkInfo(c).sx` (legW + side widening, x child scale) to turn root motion into texture units.
- OUTFITS: lungi = one tube, hem stretches ankle to ankle (shins stay inside), gait x0.65; saree/lehenga gait x0.6, hem follows the legs
  (front +0.6 / back +0.8 max) with one smooth back sweep; under ankle-length hems only ankle + foot are drawn (a long shin poked out
  as a block). Long wraps use `kneeK = 0.8` + a toe lift in the swing: 1.0 kicked a lone foot out behind the hem, 0.45-0.7
  dragged the toe (motionqc caught both). Salwar legs pivot just above the kurta hem (`clipTop`).
- ACTOR (`actor(scene, key, h, {x, foot, view})`): `.walk(t0, from, to)` (lands exactly on `to`), `.turn(t0, view)` (anticipation
  dip + squash pivoted at the FEET), `.gesture(t0, 'point'|'chest'|'offer', hold)`, `.update(t, {expr, talking, listening, z})`,
  `.x(t)` for `followCam`. Idle life every frame: breath, weight shift (feet fixed), nod, listening nods; trailing cloth on side views.
  Use it for every full-figure shot instead of the old person()/walker()/STRIDE table.
- GESTURES are moderate on purpose (a cut-out shoulder cannot lift above ~50 deg) and their hand must stay inside the texture: arms sit
  in the 1.44x torso warp zone, so keep reach under ~1.7 base units (the first 'offer' cut Haru's hand off at the texture edge).
- MOTION QC (`motionqc.html?k=a,b,c`, fails the render): pixel-measured at 60 px/unit on a full walk with root motion - float/sink <= 2 px,
  planted-foot slip <= 5 px (same contact width + overlapping run => its centre must not move), first/last half step <= 10 px.
  Run it for every cast that walks, and zoom-check walktest (right AND left) for every outfit before a scene uses a walk.
- Found on the way: lungi men had NO shirt body in side view since the lungi was added (the torso sat inside the non-lungi branch).
  clothesQC did not catch it (it checks skin in zones, not missing cloth) - zoom every view of every outfit.

- TURNS (user 8 Dec 2026: "maa character ghumta he wo animation acha nahi lag raha"): a 180 turn must NEVER flip straight from left to right (it squashes to a sliver and mirrors = paper flip). `turnAt` passes through the middle view (left -> front -> right, front -> right -> back), one 0.26 s step per 90 deg, with a light squash (width stays >= 70%), a 0.07 s hold on the middle view and ease-in-out. Check every turn in a frame strip (14 frames) before sending.

### 4z-b. SCENE RECIPE ON THE MOTION ENGINE (auto demo, 8 Dec 2026: "auto mode me ek demo karke dikhao")
Template: `src/autodemo.js` + `autodemo.html` + `auto_script.json` (Bengal, bikel, Nishi Daak hook, 27 s). Build every dialogue scene this way:
- Size + place by the STAGE, animate by the ACTOR: `pf = placeFigure(ST, p)` then `actor(scene, key, pf.sc * 11.25, { x, foot: y + (11.25 - pf.bot) * pf.sc, view })`
  so the DRAWN soles sit on the stage feet y. Run `checkPlacement` on the resting spots; print `QC FAIL: STAGE:` on any problem.
- EVERY cast key needs a `BUILD_H` entry in stage.js. munni was missing and came out as tall as her mother. `checkPlacement` now FAILS a key with no entry.
- Walk timing comes from the voice timeline: measure the walk once on a throwaway scene (`actor(new THREE.Scene(), ...).walk(...).free()`), start it
  so the character arrives ~0.3 s before their line, and print `QC FAIL: TIMING` if they are still walking when they speak.
  Children take short steps (v is capped by their gait), so a 5-unit walk takes ~6 s. Make room with a script `pause` before their line; do not speed up the walk.
- Actors stay hidden in the empty wide (`a.show(false)`). They appear at the cut to the medium shot, already walking in from outside the frame.
- Beats: turn toward the speaker on their first word (feet pivot). Use a side-view gesture inside the line (point / offer / chest). Lip sync uses `expr 'talk'` from
  the line envelope (30/s), with `talking` / `listening` flags for idle nods. The scare beat: both turn, expressions go scared/shock, the camera pushes in to the pair.
- TANGENT CHECK in zoom QC: no background prop may touch a face or head outline. A ghat basket read as a pot "in mamoni's mouth", so shift the cast instead.
- Ghost lines: voiceqc reads Devanagari against a romanised transcript, so `acc 0` on a short call can be a false alarm. Check the `heard` field
  ("munny oh munny" = correct). Make the ghost call at least 2 words so the speech-to-text hears it.
- Music: always the story's REGION (`python3 music.py bengal dread`); never reuse another region's track. Mix: `python3 mix_demo.py <tag> music/<file>`.

### 4z-c. AMBIENT LIFE - THE BACKGROUND MUST MOVE (user, 8 Dec 2026: "background me duck and all kuch running nahi he ok - wo fix karo and add karo background video animation")
A still plate with moving people reads as paper dolls in front of a photo. Every set gets an ambient layer: `src/ambient.js` -> `ambient(scene, spec).update(t)`.
- Plate in LIVE mode: `drawBangla(g, { live: true })` leaves out whatever will move (painted ducks, static smoke, the near banana). Those come back as
  layers from `drawBanglaPart(g, part)`, positioned by `BANGLA_LIVE`. NEVER keep a painted copy under a moving one.
- What moves (all pure functions of t, slow, each on its own clock so nothing pulses in sync):
  - ducks paddle back and forth with a surge per stroke, bob, a V wake (strength = speed) and a reflection; they turn at the ends and dip to feed now and then.
    Their swim range is shrunk until both ends are inside the pond shape (isPointInPath).
  - rings open on the water at hashed times; additive glints drift and twinkle on the pond.
  - a flock crosses the sky in a loose V with 3 wing frames and staggered flaps. Each pass picks a new height and direction.
  - chulha or roof smoke: puffs rise, drift, grow and fade. They must be GREY (150,146,140), because a white puff vanishes against a pale dusk sky.
  - a near plant sways from its base, two sines at about 0.02 rad, lit with the plate's own light + vignette (source-atop) so it does not look pasted on.
  - at night, fireflies drift and blink.
- New region plates must give the same: a `live` flag, a parts drawer, and a LIVE spec (water body shape, animals, smoke source, near plant, sky band).
  If a plate has no water, use other life: goats chewing, cloth drying in the wind, a bullock tail, leaves falling.
- QC: zoom one wide still and one medium still on the background, and check every moving element is visible and stays where it belongs (ducks on water, smoke above the roof).

### 4z-d. AGE READ + REGION CHILD CLOTHES + GARMENT SILHOUETTE (Antigravity cast review, 8 Dec 2026)
The Antigravity agent made a Rajasthan cast (Kanku Daadi 70, Birju, Chamki 8). Every machine gate passed, but the full-size review still found:
- **Chamki (8) read as a grown girl:** long face, freckle dots that looked like spots, creases on the chin and neck. Machine gates check sameness, not AGE.
  Fix = `src/ageqc.js` -> `ageQC(keys)` (QC FAIL): a child (BUILD_H <= 0.8 or `CAST[k].child`) must have a round / heart / oval face, eyeS >= 1.08, jaw <= 0.95,
  and NO adult marks (folds, bags, cheekbones, chinCleft, doubleChin, freckles, scar). Give a child a dimple, a mole or a gap tooth instead.
  The eye half: on the close-up ask "does this read as N years?". A child has a short round face, big eyes, a small nose, a short neck and no lines anywhere on the face or neck.
- **Chamki wore a town frock:** a village child dresses in the region too. Write the CHILD row in the people card (4t) from child refs.
  Rajasthan girl: short ghaghra + choli/kurti + a small lehariya or bandhani odhni, and silver kada/payal. Rajasthan boy: kurta + dhoti or short pyjama, and a small safa on festivals.
  Bengal girl: a frock is fine; at home, a small saree / gamchha wrap. Pahad girl: kurta-salwar + a woollen sweater and a scarf.
- **Birju's angrakha ended in a hard straight box at the waist:** a garment hem follows its real shape. The angrakha/kurta skirt flares a little from the waist and the hem
  curves; ghaghra hems swing. Check every hem line at full size for a straight box edge.
- **Rule:** the machine gates (face, clothes, neck, motion, AGE) are only the floor. The written zoom review is never skipped: for each character answer
  (1) does the age read? (2) would someone from that region recognise these clothes? (3) does every hem and junction look like real cloth? Fix any "no" before you show it.

### 4z-e. WINDOWS INSTALL HARDENING (user, 8 Dec 2026: "windows pc me add hone me issues ho raha he")
setup.ps1 / install-plugin.ps1 now: TLS 1.2, a Desktop log (`bhoot-setup-log.txt`, key never in it), a trap that pauses instead of closing the window, a check for running from inside the zip,
a warning for long or non-English paths (npm path limit), direct-download fallbacks when winget is missing (Node MSI, Python installer, gyan FFmpeg zip), and a real-Python check (the WindowsApps alias opens the Store).
`INSTALL-ANTIGRAVITY-PLUGIN.bat` installs the plugin with agy, or copies it to `%USERPROFILE%\.gemini\config\plugins\bhoot-story-studio`. The .bat files come from `studio-src/windows/` templates (CRLF).
Parse-check every .ps1 with PowerShell's parser before shipping. Ask the user for the log or a screenshot; never guess the error.

### 4z-f. INTERACTIVE APPROVAL FLOW + SHOW IMAGES IN CHAT (user, 8 Dec 2026)
User explicitly asked for this exact interactive step-by-step flow (do NOT skip gates or hide progress unless the user explicitly overrides):
1. **Ask format first:** Long video (16:9, in parts) OR Short (9:16, ~60 s) -> WAIT for user choice.
2. **Ideas:** Suggest 10 scored ideas OR take the user's own story idea -> WAIT for user pick/idea, then pass `freshness.py plan.json`.
3. **Narration script first:** Write the full Hindi/Hinglish narration script + scene-by-scene shot plan BEFORE drawing environments/characters -> WAIT for user approval or changes.
4. **Environments + Characters (show images in chat box):** Build region environment (`din`/`sandhya`/`raat`, scale, `ref_compare`) AND character sheets (lineup, expressions, turnarounds, `cast_ref_compare`) -> run all machine gates + zoom QC + floating-feet check -> **embed/show the actual images directly in the chat box** (`![caption](/abs/path)`) so the user can review and ask for mistake fixes before locking.
5. **Divide into parts & build one by one:** Split the approved video into parts (Part 1, Part 2, ...) and build, QC, render, mix, and deliver **one part at a time** so the user can approve or adjust each part before the next begins.
6. **Always show images in chat box:** Never only say "sheet saved at X" — always embed the visual sheets/stills directly in the chat box whenever asking for review or reporting visual QC.

### 4z-g. 3/4 CHARACTER ANGLES + PRO DIALOGUE/WALK STAGING (user, 8 Dec 2026: "professional animator side view me show nahi karte he"; updated: NO `3/4 back`)
Following craft analysis of `Utkal Cartoon World` (`https://youtu.be/bTTHLZfuVjM` + screenshots), replace flat 90-degree cutout side views with **3/4 Front (`qleft`, `qright`)** — and NEVER include `3/4 BACK` (`qbackR` / `qbackL`) anywhere (user, 8 Dec 2026: "3/4 back right and 3/4 back left ye do nahi chaie remove karo age se koi bhi character design me add bhi matt karna"):
- **Busts (`bust.js`):** Support `+qright` / `+34` / `+qleft` (and `c.view: 'qright'|'qleft'`) for 3/4 talking close-ups: true 3/4 skull/cheek outline, foreshortened far eye (0.72x), near ear only, 3/4 angled nose bridge/tip/nostril, asymmetric mouth/mustache/beard, cylindrical 3/4 chest/clothes wrap (`mapBody34`), and `+offer` gesture.
- **Full body (`figure.js`):** ONLY 4 canonical character views — `front`, `qleft` (`3/4 LEFT`), `qright` (`3/4 RIGHT`), and `back` (`BACK`), plus legacy `left`/`right` side fallback. `qbackR`/`qbackL` (`3/4 BACK RIGHT/LEFT`) are removed and must NEVER be added in character design or movement tests.
- **Walks, turns & sheets (`actor.js`, `motion.js`, `turnaround.js`, `actsheet.js`, `clothesqc.js`, `motionqc.js`, `movetest.html`):** `actor.walk()` defaults to `qright`/`qleft` (`flat: true` opt-in for 90-deg); `walkGait` scales stride by `0.8x` in 3/4 views; `turnAt()` rotates along the 4-angle ring (`back`, `qleft`, `front`, `qright`); turnaround sheets display ONLY 4 full-body angles (`FRONT`, `3/4 LEFT`, `3/4 RIGHT`, `BACK` + `CLOSE-UP (3/4)`); dialogue 2-shots stage characters in `qright`/`qleft`.

### 4v. EVERY LINE ATTACHED (user, 7 Dec 2026: "ye line attach na hona - bahut time se kar rahe ho"; 8 Dec 2026: "line connect nahi ho raha he")
Long-running bug: neck muscle strokes, collarbone hints, facial wrinkles, choker/necklace ends, and 3/4 head-pallu falls started and stopped in open skin or separated across warps. Rule for ALL drawing (people, props, sets, in BOTH `front` AND `3/4`): an interior line must START and END on another line (an outline, a seam, a collar, nostril wing, mouth corner, hairline/temple shade, another stroke) - never float in a flat area.
- Fixed in `bust.js` across ALL cast:
  - `neckLines(g,c,chest)`: starts on the exact neck outline (`Q ? -0.305 : -0.262` left) -> throat notch -> collarbones to shoulder edge; re-drawn clipped inside every open-collar shirt/kurta/V-neck (`kurtaShawl`, `halfShirt`, `khakiShirt`, `photogVest`, `salwarKurta`).
  - `galoband` + `c.necklace`: drawn in `part.body` (`mapBody34` space) hugging exact neck width so ends never protrude beyond neck edges in `3/4`.
  - `bengaliHeadFall` + `odhniDrape`: top edge tucks smoothly behind `odhni` rim using `mapHead34` X anchors and flows to `mapBody34` shoulder/pallu anchors — zero step/horn flaps beside cheeks.
  - `drawFaceShading` + `drawMarks`: no floating cheek construction strokes, mouth brackets, mid-forehead dashes, or duplicate eye bags; nasolabial folds join nostril wing directly to mouth corner.
  - Hands (`figure.js` `hand` + `sideHand`): articulated 5-fingered silhouettes (individual tapered fingers + curved thumb + seamless forearm-to-palm wrist join, never an oven-mitt oval with floating scratch dashes or a horizontal cutoff line across the wrist).

### 4z-h. NATURAL 3/4 STANCE, RELAXED ARMS & GESTURE HANDS (user, 8 Dec 2026: "https://youtu.be/Mn3ZEHMDx1Q se hand posture and leg posture")
Following posture analysis of `Paikhana Paani Gupchup` (`https://youtu.be/Mn3ZEHMDx1Q`, *Utkal Cartoon World*), keep resting and active poses lifelike rather than stiff vertical mannequins:
- **Standing 3/4 legs (`figure.js` `stanceLane`):** Weight-bearing back leg (`-0.24`, kids `-0.20`) and relaxed forward leg (`+0.34`, kids `+0.28`) step naturally with gentle knee flex and real calf/ankle separation while keeping soles locked flat at `y = 11.20` (`walking()` preserves strict `legGeom` gait calibration).
- **Resting arms & hands (`rigArmQ`, `farArmQ34`, `sideHand`, `hand`):** Natural `~8 deg` resting elbow bend (`sA = 0.065, eA = 0.14`) and softly curled C-cup relaxed 5-finger hands rather than stiff 90-degree vertical planks.
- **Dialogue gestures (`motion.js` `GESTURES` + `sideHand`):** Support `'explain'`/`'open'` (extended forearm with open fanned palm & opposed thumb) and `'point'` (extended index finger + curled other fingers), alongside `'offer'` and `'chest'`.
- QC: automated `lineQC(keys)` + `sheetQC(views)` (`src/lineqc.js`, wired into `neckqc.html`, `turnaround.js`, `bengalcast.js`) prints `QC FAIL: LINE:` / `QC FAIL: TURNAROUND:` on detached `3/4` ears, protruding `galoband`, horizontal collar seams, floating face/neck `skinDeep` lines (`>= 14px`), or `3/4 BACK` on sheets. Render `neckqc.html?k=<cast keys>` (zoom of chin/neck/shoulders/face in BOTH `front` AND `3/4` at 700 ppu) for every cast and inspect every line join.

### 4z-i. MODULAR 2D RIG SWAP LIBRARY: LIP-SYNC PHONEME MOUTHS & 7 HAND POSTURES (user, 8 Dec 2026: "ye reference sheet dekho... mouth animation and hand diffrent posture sab")
Modeled on the user's 2D rig swap sheet (`M/B/P`, `smile`, `F/V`, `U/oo`, `E/ee`, `O/oh`, `A/aa`, `sad/worry` mouths + 20-pose hand library):
- **Lip-sync phoneme shapes (`bust.js` `drawMouth` + `parseExpr`):** Added clean cartoon interior phoneme tokens `+A` (wide open dark cavity + upper teeth + tongue), `+E` (wide teeth bar + thin tongue strip), `+O` (tall oval vowel), `+U` (puckered small `'o'`), `+FV` (upper-teeth-over-lower-lip bite), `+sad_open` (quivering worry vowel), alongside `neutral`/`smile`.
- **Automatic envelope/speech lip-sync (`motion.js` `lipSyncExpr` + `actor.js`):** Pass numeric `talking` (audio RMS `0..1`) or boolean `true` to `actor.update({ talking, t, expr })`; `lipSyncExpr(baseExpr, talking, t, seed)` cycles `M/B/P -> F/V -> E -> A -> O -> U` smoothly and works identically on `front`, `qright`, and `qleft` talking busts and full bodies.
- **Modular 7-pose hand swap (`figure.js` `sideHand` + `drawHandPose`, `bust.js` `drawHand`, `motion.js` `GESTURES`):** Full-body hands swap cleanly between `'rest'`, `'open'`, `'point'`, `'fist'`, `'cup'`, `'pinch'`, and `'reach'` via `GESTURES` (`point`, `chest`, `offer`, `open`, `explain`, `fist`, `hold`, `reach`) or explicit `POSE.hand`. Exported `drawHandPose(g, c, pose, x, y, k)` renders standalone hand tiles.
- **Seamless rounded-capsule elbow joints (`figure.js` `drawArmCapsuleRig`):** All `3/4` (`nearArmQ34`, `farArmQ34`, `childQRight`) and `90°` side arms (`sideFigure`, `sideSalwar`, `childSide`) share matching circular elbow caps (`er`) centered at `(ex, ey)` with outer `2*L` ink outline drawn under both fills + half-sleeve cuffs placed above the elbow (`cuffY = 4.38`) — zero sharp flat-clip corners, zero blank elbow notches, and zero sliced cuffs at any bend (`0°..135°`).
- **Seamless ankle-to-foot silhouette (`figure.js` `chappalFront`, `chappalQ34`, `chappalSide`, `backAnkleFoot`):** Ankles, heels, insteps, and feet flow as ONE continuous un-seamed silhouette without horizontal instep cut lines or stacked ovals; trouser (`frontShirtMan`, `qRightManLegs`, `backFigure`) and salwar (`salwarLegsFront`, `qRightSalwar`, `backSalwar`, `qBackSalwar`) ankles tuck upward cleanly inside the cuff, and bare child shins (`nikerLegsFront`, `childQRight`, `childBack`, `childSide`, `childQBack`) join the ankle with side-only strokes (zero floating air gap).
- **Automated `bodyQC(keys)` gate (`src/lineqc.js`, runs inside `lineQC`):** Renders every cast key in `front`, `qright`, `back`, and `qright+bentArm (1.35 rad)` and fails (`QC FAIL: BODY:`, `render.mjs` exits 3) on ANY floating disconnected foot/arm/hand island, ANY horizontal ink seam cutting across ankle/instep ("2-round" defect), ANY `3/4` bare upper-arm mismatch on full-sleeve outfits (`Aama`/`Sunanda` bug), OR ANY `3/4` head-vs-neck misalignment (`checkHeadNeck34`).
- **Showcase QC page (`rigsheet.html?k=<castKey>`):** Renders 8 lip-sync mouth close-ups + 7 zoomed hand tiles + 6 live `3/4` dialogue poses for any cast member (`render.mjs stills 0 --page "rigsheet.html?k=dhan" --w 1920 --h 1080`).

### 4z-j. 3/4 HEAD-NECK ALIGNMENT & NO IN-PLACE CUTOUT ROTATION (user, 8 Dec 2026: "sakal neck se align nahi raha", "23-24s male character rotation kabhi mat add karna")
- **`3/4` Head-Neck Alignment (`bust.js` + `lineqc.js` `checkHeadNeck34`):** In `3/4` (`Q=1`), `mapBody34` uses `0.04` center offset (not `0.10`), the neck curves from `[-0.39, +0.08]` under the skull/jaw into collar `[-0.27, +0.25]`, `heart`/narrow jawlines use gentle `0.55` lower-jaw taper, and `halfShirt` V-collar keeps the shadow on the back neck side (`CX - 0.42`). `checkHeadNeck34` fails `QC FAIL: BODY:` whenever the `3/4` front neck protrudes past `chinRight + 0.015` or the neck midpoint shifts `> 0.14` from skull center.
- **No Standing In-Place Cutout Rotations:** NEVER rotate a standing character in place on camera with sprite-squish (`qleft -> front -> qright`, like `23-24s` in Kerala Short v2). Instead use clean camera cuts (speaker close-up -> listener reaction -> next shot) or pivot off-screen / mid-stride. Use `REFERENCES/long-video-craft.md` acting (speaker/reaction cuts, blinking every 2–4 s, brow & eye movement, head tilt, gestures) instead of long static two-shots.

### 4z-k. ENGAGING FACIAL ACTING & SCRIPT-PACED SHOT RHYTHM (`faceActExpr` + `actor.js`, user 8 Dec 2026)
- **Live Face Acting (`bust.js` `parseExpr`, `motion.js` `faceActExpr` & `idleLife`, `actor.js`):** Beyond phoneme lips (`A/E/O/U/FV`), every speaking/listening actor automatically gets natural eye blinks (`+closed` every `2.7-3.8 s`, suppressed in terror/shock), voice-emphasis eyebrow beats (`+bUp`, `+bUp2`, `+bIn`), eye glances (`+L/+R/+lxs/+rxs/+D/+U`/`gaze: 'scan'`), micro-reactions (`react: 'doubt'|'amused'|'alarm'|'plead'` using `+skew`, `+wide`, `+squint`), and organic head nods/tilts (`idleLife`).
- **Script-Driven Shot Cuts (`1.5-3.4 s`):** Never hold a 15 s static medium two-shot. Alternate between **speaker close-ups**, **listener reaction close-ups** (skeptical smirk, worried glance, terror tremor), and **clean walk exits** across cuts (`turnAt` sprite `squash` removed permanently: `squash: 0`).

### 4z-l. STORY ACTION & PROP CONTINUITY GATE (`drawHeldProp` + `propQC`, user 8 Dec 2026)
- **Physical Prop Handoff in Engine (`figure.js` `drawHeldProp`, `actor.js` `gesture(..., { prop })` / `update(..., { prop })`):** Whenever dialogue or narration involves holding, offering, handing over, or taking a story prop (`chunnambu`, lantern, cup, diya, letter, etc.), pass `prop` so it renders directly anchored to the character's palm/forearm (`sideHand`) and visibly transfers to the receiver's hand on camera.
- **Automated & Visual Prop QC (`lineqc.js` `propQC`, `studio-qc` step 5):** Always run `propQC(TL.caps, PROP_BEATS)` on every video page so any exchange phrase (*"ye lo X"*, *"thoda X doge"*) without an active prop beat, OR any double-prop overlap / teleport gap between giver and receiver, fails the render automatically (`QC FAIL: PROP:`). Also zoom-verify the handoff frames visually.

### 4z-m. MULTI-POSTURE RIG, 5-SHOT CINEMA GRAMMAR & SOFT BLINK (`postureQC`, user 8–9 Dec 2026)
- **QC-Approved Postures (`figure.js` `POSE.posture` + `actor.js` `posture`, `lean`):** Never restrict characters to standing straight in every shot. Use `'stand' | 'leanBack' | 'leanFwd' | 'sit' | 'sitGround' | 'kneel' | 'peek'` plus `GESTURES.fearBlock` / `headClutch` / `namaste` / `lanternHold` (two-hand rigs) and built-in props (`chunnambu`, `diya`, `lalten`, `patra`, `chabi`, `tabeez`, `cup`). Every bent leg/lap must render as a continuous single silhouette grounded flat at `FOOT_Y = 11.25` (zero 2-round knee/ankle cuts, zero skin gaps).
- **Automated `postureQC(keys)` & `posturesheet.html`:** Verify all cast members across `leanBack`, `sit`, `sitGround`, `kneel`, `peek` (`POSTURE QC: ok`) before approving new characters (`character-design` / `studio-qc`).
- **5-Shot Cinema Grammar (`stage.js` `kind`):** Balance dramatic `'wide'` (`WIDE_MIN = 0.46`, explicitly marked `kind: 'wide'` for atmospheric isolation/scale), `'medium'` (`>= 60%`), `'ots'` (`otsForeground` blurred back-shoulder foreground depth), `'cu'`, and `'ecu'`. Mix soft 2-stage blinks (`+halfBlink`), idle cloth breeze (`clothTrail`), cold ghost lighting washes, and layered `sfx/` horror foley (`dusk_amb`, `night_amb`, `footsteps`, `heartbeat`, pre-reveal silence, `sting`+`boom`, `gasp`).

### 4z-n. 16:9 HOOK MONTAGE, ISOMETRIC DRONE INTRO, BORDER-CLIP GUARD & NATURAL WALK (`isovillage.js`, `edgeClipQC` + `walkUpperLife`, user 9 Dec 2026)
- **Hook Montage & Isometric Aerial Drone Intro (`isovillage.js` `buildIsometricDrone`, `0–10 s`):** Never hold a 10 s flat static village wide. Open with a `3D` ink-outlined **isometric village aerial drone swoop** (terraced paddy plots, backwater canal, terracotta houses with warm glowing porches, chimney smoke, swaying palms, flapping ink-silhouette bird flocks across dusk sky -> smooth zoomed-in dive onto hero homestead & landmark tree), then cut 2–3 s hook shots (`night omen -> mysterious stranger -> ECU eyes`) before scene 1.
- **Automated `edgeClipQC` (`stage.js` `checkPlacement`):** In non-OTS close-ups/mediums, any actor whose X sits inside `[frameEdge - 0.55, frameEdge + 0.55]` fails automatically (`QC FAIL: STAGE: <actor> clipped at frame border`) so nobody is ever sliced vertically down the screen edge (17 s bug). Either frame solo or center clearly.
- **Natural Walk Upper-Body Life (`motion.js` `walkUpperLife` + `armAngles` + `actor.js`):** Walks combine calibrated stride limits (`gaitOf`: `lungi 0.65`, `saree 0.63`, `< 5 px` slip) with `1.28x` opposite arm/elbow counter-swing, `2x` cadence vertical `bobDip`, forward `strideLean`, `walkNod`, and active `energy: 0.55` torso sway so characters never walk stiff/robotic.
- **Proportional Leg Length & Zero Shoulder/Towel Overlap (`figure.js` `BUILDS` + `drawArmCapsuleRig` + `bust.js`):** Keep `BUILDS` balanced (`slim` `legH: 1.10, torsoH: 0.76`, `toon` `1.02 / 0.76`, `old` `0.98 / 0.76`, `tall` `1.14 / 0.76`) so adult legs look long and naturally proportioned (`>= 55–58%` of height), nest `thorthuShoulder`/`gamchhaShoulder` cleanly inside the shoulder curve (`CX+0.78`, never overhanging sleeve cap), and stroke `upperOutline` open across the inner shoulder root so sleeves never overlap shoulder towels or show closed oval seams when arms raise.

### 4z-o. ANATOMICAL 5-VIEW FEET, 5-TOE CASCADING SILHOUETTE & WALK SOLE CALIBRATION (`figure.js`, `motion.js`, user 9 Dec 2026)
- **Full anatomical feet across every view (`chappalFront`, `chappalQ34`, `chappalSide`, `backAnkleFoot`):** Never draw tiny stubby wedges or 4 straight ticks on feet. Match anatomical proportions across `FRONT`, `3/4 LEFT`, `3/4 RIGHT`, `SIDE`, `BACK`, bare saree feet, child bare/hawai feet, and seated/kneeling postures:
  - **FRONT:** symmetric medial big-toe to lateral pinky-toe cascade (`~0.40u` forefoot on `~0.224u` ankle), 5 individually rounded toes + subtle toe clefts & nail arcs, contoured malleolus anklebone curves, zero seam across ankle (`y - 0.54` open-top outline), chappal Y-strap anchored cleanly between big toe and 2nd toe.
  - **SIDE & 3/4:** `~0.78–0.84u` anatomical foot length with inward Achilles concavity, rounded heel pad, gentle plantar arch hollow (`yb - 0.04` bare / `-0.018` shod), concave dorsal instep, staggered cascading toes + big toenail detail + malleolus curve. Bare saree hems (`10.35–10.52`) expose sculpted lower calves/ankles above bare feet (`drawAnkleShin`) so `alta` + `payal` (`y = 10.60`) + all 5 bare toes read clearly.
  - **BACK:** Achilles V-contour + asymmetric inner/outer malleolus curves + rounded heel pad + outward lateral forefoot + pinky-toe peek (~15° heel-to-toe turn).
- **Walk & `walkGeom` Calibration:** Keep shod soles crisp and level (`roundRect r=0.010`) and snap near-flat scanned chappal sole points (`|low - yb| <= 2 px`) to `G.ground` in `walkGeom`, with `gaitOf`: `old: 0.80` (`* 0.63` saree = `0.504`), so `motionqc` passes `<= 2 px` float/sink and `<= 5 px` slip across BOTH `v=qright` AND `v=right`.

### 4z-p. 16-POSE HAND KIT, EXPOSED LOWER CALVES/ANKLES, DUAL-ANGLE 3/4 FEET & `charsheet.html` (user, 9 Dec 2026)
- **Only 3 Full-Body Turnaround Views on Rig Sheet (`FRONT`, `3/4`, `BACK` — NEVER `3/4 BACK`):** Match user's rig sheet structure in Bhoot Studio's ink + hatching + realistic-eye style (never restyle to flat toon):
  - **Left 4x4 panel (`HAND_POSES` — 16 modular swaps):** `rest`, `open`, `reach`, `point`, `pointDown`, `fist`, `thumbsUp`, `cup`, `pinch`, `offer`, `stop`, `wave`, `count2`, `snap`, `claw`, `backHand` rendered via `drawHandPose(g, c, hp, x, y, sc)` and usable in animation via `POSE.hand` / `GESTURES`.
  - **Relaxed splayed resting hands (`hand` + `sideHand`):** 5 separated softly fanned fingers with a clear thumb U-gap, held cleanly outside hip/skirt silhouettes.
  - **Exposed tapered calves & ankles (`drawAnkleShin` + `payal`):** Saree (`10.35–10.52`, kasavu border `10.16`) and lungi/mundu (`10.35–10.45`) hems reveal tapered lower shins/ankles and anklets above 5-toe feet (children show calf-to-ankle taper below shorts too).
  - **Dual-angle `3/4` stance & outward `BACK` toes (`chappalQ34` + `chappalQ34Front` + `backAnkleFoot`):** Far leg in `3/4` shows side-profile arch/instep (`chappalQ34`), foreground leg turns slightly toward camera showing all 5 splayed toes (`chappalQ34Front`), and `BACK` feet splay outward ~15° so outer toes + heel pads silhouette cleanly.
  - **New modular rig sheet page (`charsheet.html?k=<keys>`):** Renders 16 Hand Poses + 8 Lip-Sync Mouths + 4-Angle Feet/Ankles Zoom (`FRONT`, `3/4`, `SIDE`, `BACK`) + `FRONT / 3/4 / BACK` turnaround at `1920x1080` with `sheetQC`, `clothesQC`, `lineQC` (`bodyQC`), and `ageQC`.

### 4z-q. "AADE-TEDE" EXPRESSIVE CHARACTER ACTING & WORD/BEAT-SYNCED BACKGROUND (`bust.js`, `figure.js`, `motion.js`, `actor.js`, `ambient.js`, user 9 Dec 2026)
- **Asymmetric "Aade-Tede" Body Deformations (`figure.js` + `motion.js` `idleLife`):** Avoid stiff symmetrical upright stances. Use `life.curve` (`adaa`: hip-pop / S-curve offset above knees with soles locked flat), `life.headPop` (elastic vertical squash/stretch anchored on neck at speech peaks), `life.tremble` (panic shiver), and `react`: `'smug' | 'sassy' | 'eerie' | 'panic' | 'doubt' | 'alarm' | 'plead'`.
- **Two-Arm Asymmetric Poses (`motion.js` `GESTURES` + `actor.js`):** Use `handHip`, `sassyExplain`, `chinThink`, `gaspCover`, `creepReach`, `fingerWag`, and `shiverHold` alongside speech-pumped elbow bounce (`ampNum` modulation in `actor.js`).
- **Exaggerated Facial Tokens (`bust.js`):** Support `+smirk`, `+wobble`, `+browAsym`, `+pupilSmall`, and `+sweat` (`parseExpr` + `drawEyes`/`drawBrows`/`drawMouth`).
- **Word/Clause & Syllable Audio Sync (`motion.js` `speechSync`, `cueAt` + `ambient.js`):** Drive character `headPop`, brow lifts, and hand bounces directly from speech RMS syllable peaks (`speechSync(line, T)`), and lock reactive background events cleanly to caption/audio beat timestamps (`windEvents`, `petalBursts`, `flashEvents`, `lamp.flickerEvents`) inside `ambient()`.

### 4z-r. LIVING WORLD, BACKGROUND CROWD, INSERT CUTAWAYS & GROUP REACTIONS (`Mn3ZEHMDx1Q` full craft breakdown, user 9 Dec 2026)
Deep frame-by-frame + subtitle analysis of `Mn3ZEHMDx1Q` (`Paikhana Paani Gupchup`, 78.6s) revealed 5 craft layers that make a scene feel genuinely alive and relatable:
- **1. Living Background Extras & Passing Life (Never an Empty Stage):** While main heroes speak, populate wide/medium market and lane shots with independent background extras (walk-ons crossing the road, queued bystanders chatting, kids playing/arguing nearby, passing cycle/scooter) scaled cleanly by `STAGE.personH(y)`.
- **2. Literal Visual Insert Cutaways (`Object/Action > Talking Head`):** Whenever dialogue describes a specific object, trick, or gag (*"rotten potatoes in sack"*, *"tap bucket water"*, *"selfie with cart"*, *"dawai bottle"*), cut away for `1.5–2.2s` directly to a tight insert prop/hands shot rather than holding a talking face.
- **3. Multi-Plane Occlusion & Simultaneous Peeking (`z`-Depth + Window/Door Masks):** Layer short kids cleanly in front of adults' hips/legs (`z`-ordered crowd depth), hide watchers waist-down behind barred window frames, and pair them with side-peeking listeners (`peek` posture) around doorway edges in the SAME wide frame.
- **4. Moving Hero Props & Carts:** Link vendor carts (`thela`), buckets, or lanterns to the character's `walkPlan` so props roll/carry smoothly step-for-step (`zero float/slip`).
- **5. Unspoken Group Reactions:** In 2–5 person shots, keep every silent bystander visually alive with synced micro-reactions (frowning kid, wide-eyed `O` shock turn, skeptical side-eye) tied to the speaker's exact clause.

### 4z-s. ANTI-FORMULA STORY, OPENING, ENDING & ENVIRONMENT DIVERSITY GATE (`freshness.py` + `story-engine.md` + `isovillage.js`, user 10 Dec 2026)
User rightly caught that Bengal/Kerala/Konkan shorts felt templated: same `"Dadi/Aaji warns -> youth disobeys -> tree encounter -> cliffhanger sting"`, same `drone -> rule narrator` start, and same `left house + center tree + right pond/shrine` background plate. Permanently fixed across the studio:
- **Hard Freshness Enforcement (`scripts/freshness.py` & `data/plan_template.json`):** Every new `plan.json` must declare and rotate 5 structural fields (`plot_engine`, `opening_type`, `ending_type`, `layout_archetype`, `intro_visual`) against `data/story_registry.json`. `freshness.py` exits `1` (`FAIL`) if:
  - `plot_engine` matches any of last 3 videos (`elder-warns-disobeys` is retired across next 3 videos; rotate `mystery-investigation`, `rescue-mission`, `bargain-or-debt`, `mistaken-identity`, `race-against-dawn`, `found-evidence`, `comedic-misunderstanding`).
  - `opening_type` matches last 2 videos (rotate `cold-dialogue-mid-action`, `macro-prop-clue`, `crowded-market-chase`, `dark-interior-sound`, `scream-then-rewind`, `aerial-drone-dive`).
  - `ending_type` matches last 2 videos (rotate `bittersweet-farewell`, `mystery-unmasked`, `comedic-relief-win`, `morning-calm-realization`, `tragic-irony`, `protector-reunion`, `cliffhanger-sting`).
  - `layout_archetype` matches last 3 videos (blocks repeating `left-house-center-tree`; every new region/story designs a fresh composition — diagonal street, terraced mountain slope, stepped ghat waterfront, enclosed interior verandah, desert sand dunes & haveli, railway crossing).
  - `intro_visual` starts with `drone` when any of last 2 videos used `drone` (enforcing `1-in-3` max drone intros, opening with cold dialogue, macro prop, or street dolly instead).
- **Multi-Biome & Multi-Camera 3D Engine (`isovillage.js`):** When an aerial diorama IS used, pass distinct `{ biome: 'hills'|'desert'|'plains'|'konkan_bazaar'|'coastal', camMode: 'orbit_reveal'|'street_glide'|'top_tilt'|'high_dive', sky: 'dusk'|'night'|'misty_dawn'|'golden_noon' }` so architecture (gable slate mountain houses & pines, sandstone Rajasthan *havelis* & sunken *baori*, temple *shikhara* ghats, etc.) and camera motion never repeat.

### 4z-t. FULL STORY, INTRO MODE & 2D BIRDS/CLOUDS RANDOMIZER (`scripts/randomize_story.py` & `ambient.js`, user 10 Dec 2026)
User asked for true randomization across EVERY story dimension — some with **no intro**, some with a **2D animated scenic intro (`birds flying + moving clouds`)** across different environments, and varied plot/opening/ending archetypes:
- **Randomized Blueprint Generator (`scripts/randomize_story.py`):** Run `python3 scripts/randomize_story.py --pitches 10` before pitching ideas. It reads `data/story_registry.json` and `references/ghost-atlas.md` and picks truly randomized, history-checked tuples across:
  - `intro_mode`: `none_cold_open` (no scenic intro at all, jump straight into action/dialogue/sound at `0.0s`), `2d_scenic_drift` (2D painted region sky with gliding `clouds2d` + flapping 2D `birds` + camera drift), `macro_prop_cutaway`, `interior_noir`, and rare `3d_drone_biome` (blocked for 2 videos after any drone).
  - `plot_engine`, `structure`, `opening_type`, `ending_type`, `layout_archetype`, `time_of_day`, `hook`, `twist`, `region`, and `entity`.
- **2D Animated Scenic Intro Engine (`ambient.js` `clouds2d` + filled `sky` birds):** Pass `clouds2d: { y0, y1, count, speed }` and `sky: [y0, y1], birdScale: 0.88` into `ambient()` so ANY 2D plate gets layered horizontal drifting clouds + filled 3-frame wing-flapping bird flocks boosted cleanly by `windEvents` (with zero 3D boxiness).

### 4z-u. MALE LIP-SYNC CLEARANCE, SPINNING-WHEEL BAZAAR TRAFFIC & ENV RICHNESS (`bust.js`, `motion.js`, `crowd.js`, user 10 Dec 2026)
User identified three high-impact craft fixes after reviewing `Peepal Wali Baraat`:
1. **Male Talking Mouth Bug (`motion.js` `faceActExpr` + `bust.js` `drawMouth`):** When a speaking character (`amp >= 0.10`) had `react: 'sassy' | 'smug' | 'amused' | 'eerie'`, `mods.push('smile'|'smirk')` came AFTER the phoneme (`A/E/O/talk`) and overwrote `e.mouth` closed in `parseExpr`! Plus heavy mustaches painted downward hair bristles right over upper teeth/lip. Permanently fixed: closed mouth tokens are suppressed while `isSpeaking`, phonemes always append LAST in `faceActExpr`, and `drawMouth` lifts the mustache upward + clips bristles cleanly above the open teeth & deepened jaw cavity.
2. **True Distance-Locked Spinning Wheels & Multi-Scene Crowd (`crowd.js` `drawSpokedWheel`, `addCart`, `addCycle`):** Baked cart textures left spokes frozen while rolling. `crowd.addCart` & `crowd.addCycle` now render independent hub-centered wheel sprites spun physically by world displacement (`rotation.z = -(x - x0) / (r * sc)`). In long videos (`long-video-craft.md`), populate MULTIPLE exterior scenes with rolling carts, cyclists, and bystanders (never a single cart crossing in only 1 beat).
3. **Reference-Matched Environmental Richness (`region-environment`):** Break flat vector look by pulling real textures and lived-in props from photo refs: brick/stone mortar courses, roof-tile texture & moss, verandah earthen/brass pots, hanging laundry line, parked bicycle / wooden charpai, threshold rangoli/lantern spill pools, road gravel edges, and foreground corner tree foliage depth.

### 4u. FACE FRESHNESS GATE (user, 7 Dec 2026: "dresses acha, but zyada tar same type face bana rahe ho - different story, different freshness")
Cause found: every cast used the default eyes/nose/lips/brows (and the eye lid lines ignored eyeW/eyeH, so eye tweaks never showed).
Only clothes changed between stories. Now:
1. FACE KIT in bust.js - every character MUST set: `face` (oval/round/square/heart/diamond/long), `eyeStyle` (almond/round/narrow/hooded/
   droopy/upturned), `noseStyle` (straight/broad/hook/button/sharp/bulb), `browStyle` (soft/arched/straight/angled/thick/thin/bushy),
   `lipStyle` (medium/full/thin/wide/small); men: `hairStyle` (sidepart/receding/bald/curly), `beard` (stubble/short/full/goatee/white),
   `mustacheStyle` (thin/thick/walrus/handlebar); plus `marks` (dimple, mole:x:y, scar, folds, bags, cheekbones, freckles, chinCleft,
   doubleChin), and tune faceW / eyeS / eyeX / earS. Pick from the people refs (4t): who has the long nose, the round face, the scar.
2. `faceQC(newKeys, 4)` (bust.js): each new character must differ in >= 4 of 9 face features from EVERY character ever made
   (all earlier stories live in CAST = the face registry) and from each other. Fails print `QC FAIL: FACE: x looks like y` -> render exits 3.
   Call it in every new cast sheet page (see bengalcast.js top). Ghost/young/veil forms of the same person: set `variantOf`.
3. Show a before/after face sheet when introducing a cast (bengalcast.html scene 2) and zoom-QC faces at full size.
Test: a default-face character -> FAIL (0-2 of 9 differ); Bengal cast (thakuma, mamoni, haru, bablu) -> pass.

### 4t. CHARACTER REFERENCE PIPELINE (user, 7 Dec 2026: "jaise wiki se reference leke background banaya, waise character bhi banao")
For every new story region, design the cast from real photo refs, same as backgrounds (4r):
1. `python3 scripts/refpull.py <scratch>/ref_<region>_people "<region> woman saree village" "<region> man" "<region> farmer/fisherman" "<region> children" "<jewellery/clothing item>"`
   - generic queries return junk (meetings, paintings); add specific clothing/jewellery words (e.g. "shankha pola", "gamchha", "lungi").
2. Write `data/regions/<region>_people.md`: per role (married woman, grandmother, man, child) the 3-4 SIGNATURE items that make them read as that region
   at a glance (Bengal: sindoor + big red bindi + shankha-pola + laal-paar saree with pallu over head; lungi + gamchha for men; keys at waist).
3. Build in bust.js (CAST, a "<region> cast" section) + figure.js (FIG); reuse existing clothes, add only what the region needs (Bengal added
   gamchhaShoulder, chabi keys, lungiFront, shankhapola bangle set, bindiR). Add every new key to stage.js BUILD_H.
4. Sheet: lineup on the region plate (everyone on clear ground - never in front of the pond) + faces/expressions (bengalcast.html pattern).
5. `<region>_cast_ref_compare.jpg`: 6 refs on top, lineup below. Ask: would someone from there recognise these people? Zoom-QC before showing.

### 4s. CHARACTER SCALE + STAGE RULE (user, 7 Dec 2026: "character looking so small... aage jo bhi generate ho usme esa nahi hona chaie")
MANDATORY for every plate and every shot. User saw tiny people and Aama standing IN the pond.
- Every plate exports `STAGE = { horizon, personH(y), ground(path), water(path), shots:{wide,medium,closeup...}, path }`
  (see `engine/studio/src/bangla.js` BANGLA_STAGE). Use `engine/studio/src/stage.js`: `clampShot`, `checkPlacement`, `heightAt`, `BUILD_H`.
- Place characters by FEET (x, y) only, preferably ON the walkable path (`P(v,dx)` along `STAGE.path`). Height = personH(y) x BUILD_H[key]
  (children ~0.73, adults 0.9-1.0) - never a hand-picked scale.
- Size minimums (adult height at that spot / visible frame height): dialogue/medium/closeup >= 55%, wide/establishing >= 33%.
  Most story beats are MEDIUM shots (zoom 1.6-2.6), not the full wide plate. Wide plate only to establish the place.
- Feet must be on ground, never in water, never past the frame bottom (>= 4% margin), never outside the frame sideways.
- Camera is clamped inside the 16x9 plate (no black bars). Render the plate at ppu 260 when zoom > 1 so it stays crisp.
- A character must not stand ON a foreground frame element (big banana/kochu leaf) - shift them onto the path/grass.
- `checkPlacement` logs `STAGE QC:` in the console; render prints it. Anything except `STAGE QC: ok` + `CLEAR QC (din/raat): ok` = render exits 3 = fix before showing.
- Quick example (bangla): `banglatest.html?cast=1&shot=medium|wide|aangan` -> sheets bangla_scale_medium / _wide / _closeup_aangan.
- HUMAN-EYE PASS (user, 7 Dec 2026: "aap human ki point of view se kyun nahi dekh pa rahe, raste mein patta aa raha hai, QC ke baad bhi remove nahi kiye"):
  after the technical QC, look at each frame as a villager walking in it. Ask for EVERY object: could this really be here? Would someone have to
  step over it? Is it lying on a path, door, step, or water edge? Paths, doorways, ghat steps and courtyards must be CLEAR - no leaf, stem, plant,
  branch, rock or prop lying on or across them. No plant stem standing inside a path. Big foreground "frame" plants go only where nobody walks
  (never in the corner where the path enters); `banana(..., keepUp=true)` drops low drooping leaves when a plant must stand near a path.
  Bengal fail: a giant banana leaf lay across the brick path + a banana stem stood on the path edge - both passed technical QC, both look absurd.
- AUTOMATIC KEEP-CLEAR GATE (built 7 Dec 2026 so this never repeats - not optional):
  1. Every plate's STAGE has `clear: { walkway, door, ghat/steps, ... }` = path fns of places people walk, enter or step.
  2. In the draw fn call `o.mark?.('<zone>')` right after that zone is painted, and `o.mark?.('end')` just before global
     light / vignette / fireflies / rain. (Light glows that belong to the place, like a lantern, go BEFORE the zone's mark.)
  3. The test page runs `clearZoneQC(drawPlate, STAGE, {opts:{time}})` for day AND night (see banglatest.js). It compares each
     zone's pixels at its mark vs at 'end': anything painted on it later (leaf, stem, bush, pot, cow...) -> `QC FAIL: something is
     lying on the walkway (31.8% covered, around x 1.9-4.6, y 6.0-8.7)`. No clear zones -> QC FAIL too.
  4. `render.mjs` counts every `QC FAIL` line from the page and EXITS WITH CODE 3 ("RENDER FAILED QC"). Never show the user a render
     that exited 3; fix and re-render. (`ALLOW_QC_FAIL=1` only for debugging, never for deliverables.)
  Proven: the old Bengal mistake (frame banana across the path) -> FAIL 31.8%; bush on ghat / in doorway -> FAIL; fixed plate -> pass.
  Placement problems (feet in water, tiny, cut off) also print `QC FAIL: STAGE:` and fail the render the same way.
- Also zoom-QC animals: a cow needs long face angled down, dark muzzle, horns, hump - first pass read as a sheep.

### 4r. REGION BACKGROUND PIPELINE (MANDATORY for every new region; user, 7 Dec 2026: "story Bengal ki hai to background mein Bengal feel aana chahiye, result quality wala")
Every story's region must be recognisable from the background alone. Do this for EVERY new region, before drawing:
1. **Pull references**: `python3 scripts/refpull.py <scratch>/ref_<region> "<region> village" "<region> village house" "<region> village pond/river/field" ...`
   (Wikimedia Commons, CC photos, ~40 thumbs + contact sheets). Look at every sheet. Refs are for study only - never trace or ship them.
2. **Style card**: write `data/regions/<region>.md` (land + light, roof/wall types, trees, water, props, people's things, DON'Ts, horror cues).
   Existing cards: `bengal.md`. Garhwal = see 4o-4q (gaon2.js). Reuse a card if it exists; extend it when a story adds a sub-region.
3. **Plate**: one composed 16x9 plate per region file (`src/bangla.js` -> `drawBangla(g,{time:'bikel'|'din'|'raat'})`, test `banglatest.html?cast=1`),
   applying the 6 "feel" rules from 4q + 6-8 must-have elements from the card. Water: copy the drawn canvas flipped + blur + ripples for reflections.
4. **QC against refs**: make `<region>_ref_compare.jpg` (6 refs on top, plate below). Ask: would a person from that region say "haan, ye hamara gaon hai"?
   Bengal first pass failures: narrow star-shaped "banana" leaves (must be broad, long, arching, torn), dry beige ground (Bengal is green/wet),
   gable stick sticking out of the roof (use hipped char-chala), lily-pad kochu (taro is heart-shaped, tip down), empty lawns (Bengal is crowded with shrubs + trees).
5. Render day + night + scale; zoom-QC; only then show the user.

### 4q. USER FEEDBACK 7 Dec 2026 (3rd): "start se recreate karo, simple detailed background that user can FEEL, pehle check karo"
- Rebuilt as ONE composed plate: `src/gaon2.js` -> `drawGaon(g, {time: 'shaam'|'din'|'raat'})`, test page `gaon2test.html` (`?cast=1` puts people on the path for a scale check). Layered rows (v1 pahad.js) felt flat.
- What makes a background FEEL real (check every new set against this list BEFORE showing the user):
  1. Depth by atmospheric perspective: far = small, pale, haze-blended (`D(col, t)`), thin ink (`inkW(s)`); near = big, dark, saturated, thick ink.
  2. A leading line: a path wide at the bottom, narrowing and winding to the focal house door.
  3. One light source: low sun upper-right -> lit side faces, shaded fronts, long cast shadows to the lower-left, warm wash; raat = moon + lit windows + smoke.
  4. 3/4-view houses (front face + receding side face + hipped roof) at several depths up a slope, hero house big and cropped by the frame edge.
  5. A dark frame in the near corners (big tree canopy top-left, grass + rocks bottom).
  6. Fewer elements, each detailed: terraced valley (fields + dry-stone risers, contours curve), mandir on the crest, patal aangan, kyari, cow, clothes line, chimney smoke, cheel.
- Self-QC mistakes caught in this build: straight vertical cut where two ground shapes meet (use a curve + bushes on the seam), haze bands so strong the valley read as a lake, shadow blocks on snow that looked like curtains (use soft gradients), canopy made of polygons looked like paper (union of circles with ink edge), riser stones too uniform (looked like bricks), thin ribbons drawn as lines read as logs/planks, hero house covering the whole village.
- Scale: hero wall ~1.85 units -> an adult standing at that depth ~0.9; establishing shots keep people small, dialogue uses closer shots / blurred bg.

### 4p. USER FEEDBACK 7 Dec 2026 (2nd pass): "environment me aur kaam karo, only Indian environment"
- A row of houses on a flat lawn under a row of peaks still reads as Alps/plains. A **pahadi** village must sit ON A SLOPE:
  - `ridges`: the terraced hillside rises ABOVE the roof line (hy ~4.45, 15 terrace bands, deodar clumps), peaks lowered (base 3.85 / 4.25) so they only peek over it.
  - `village`: **seedhi khet** steps via `terrace(g,x0,x1,top,h,{crop})` in gaon.js (crops: sarson yellow, gehun green, mandua red-brown, parti fallow, dhaan); neighbours stand on their own **pusta** (dry-stone riser) one step above the path; far houses + mandir on upper terraces, placed in the GAPS between near houses (check they are not hidden).
  - **kohra** (valley mist bands) on the far ridge's foot.
- Ground = gobar-mitti leeped earth + **patal** slate-slab aangan, kachcha path, grass only at edges; below the path a pusta edge + the next field down (gehun with sarson patches). Never a park lawn or cobbled road.
- Sky: long flat cloud streaks + cheel (kites), not round cartoon puffs.
- Peak crests: subdivide the massif keypoints 3x with random displacement (rocky, uneven), not straight-edged triangles.
- More Indian props in gaon.js: `buransh` (rhododendron, small crimson bell clusters, NOT round red balls = apples), `okhal` + musal, ringaal `kandi`, `pula` (cut-grass bundles, drawn above the wall line), badri `cow` (small, dark, white blaze, hump, dewlap, slim legs + hooves).
- Always render day AND night (`pahadtest.html?time=night`) and zoom-QC: floating stairs, props hidden behind the wall, shapes that read as something else.
