# Story engine: every video a NEW, human-feeling story

Goal: a viewer who has never seen the channel clicks, stays, and feels a person chose and told this story.
YouTube also demonetises "inauthentic" (mass-produced, templated, repetitive) content: variety is not optional (see youtube-policy.md).

## ANTI-FORMULA BAN (READ FIRST — user feedback 10 Dec 2026)
**NEVER repeat the "Elder Warns -> Hero Disobeys -> Tree Encounter -> Phone/Window Sting" formula!**
Notice how generative stories fall into the same trap:
- ❌ Narrator opens over aerial 3D village drone stating a taboo rule ("<Region> mein agar <rule>...")
- ❌ Grandmother (`Dadi/Ammachi/Aaji`) warns a cocky young man (`mat jaana!`), who laughs it off
- ❌ Hero walks to hero tree (`Pala/Peepal/Banyan`) and hands/drops an item -> spooky sting ending.
**`freshness.py` now HARD-FAILS plans that repeat `plot_engine`, `opening_type`, `ending_type`, `layout_archetype`, or `intro_visual` (`drone_*` blocked when used in last 2 videos)!**

## The process (in this order, never skip a step)
1. **Run the Randomizer & Research** - run `python3 scripts/randomize_story.py --pitches 10` FIRST so every slot (`intro_mode`, `plot_engine`, `structure`, `opening_type`, `ending_type`, `layout_archetype`, `time_of_day`, `region`, `entity`) is freshly randomized with zero recent repeats.
   Web-search each shortlisted folklore entity (2-3 sources): the belief, where it lives, local festivals/professions, regional dialect.
2. **Pitch 10 ideas** to the user as one table (built directly on the randomized slots!): `#`, `title`, `bhoot (region)`, `intro_mode` (some **No Intro**, some **2D Birds+Clouds Scenic**, rare 3D biome), `plot_engine`, `opening_type`, `ending_type`, `hook`, `twist`, `score /30`.
   Every idea must feel like a DIFFERENT genre/situation (detective mystery, rescue, train/road journey, wedding mishap, panchayat trial, heirloom curse, ghost-comedy friendship...) — NEVER 10 variants of "don't go near X at night".
3. **Creative transformation** of the chosen folk belief:
   - Choose ONE `plot_engine` from the rotation table (NEVER the last 3 videos).
   - Give characters real everyday work/conflicts (debt, late train, lost buffalo, festival stall, marriage alliance, exam hall, land dispute), NOT just "grandma says don't go out".
   - Let the **opening_type** drop straight into action (an argument, a snapped wire in the dark, a busy train counter, an unexplainable footprint in wet mud) instead of explaining a narrator rule up front!
   - Pick an **ending_type** that earns its tone (emotional release, riddle solved, comic reversal, quiet bittersweet goodbye, ironic realization — cliffhanger stings at most 1 in 3 videos).
4. **Freshness check** - write `plan.json` (all fields in `data/plan_template.json`) and run `python3 scripts/freshness.py plan.json`.
   Fix every FAIL (same ghost, region, `plot_engine`, `opening_type`, `ending_type`, `layout_archetype`, `intro_visual`, cast names, settings, hook, or twist).
5. **Script & Shot Plan** -> user approval (Hinglish narration + visual beats).
6. **Character + Environment sheets** -> user approval (brand new composition/layout archetype every region; never copy Bengal/Kerala/Konkan furniture positions).
7. **Parts / video** with full QC.
8. **Register** the finished video: `python3 scripts/freshness.py plan.json --register`.

## Rotate ALL of these (checked by `freshness.py`)
- **`plot_engine` (never last 3):** `mystery-investigation` (missing villager/clue trail) | `rescue-mission` (sibling/friend trapped before sunrise) | `bargain-or-debt` (foolish promise to a spirit for help) | `mistaken-identity` (two lookalikes / stranger at feast) | `race-against-dawn` (trapped at station/forest till aarti bell) | `found-evidence` (old diary, voice note, camera photo) | `comedic-misunderstanding` (thief vs ghost or groom mix-up) | `elder-warns-disobeys` (rare only!).
- **`opening_type` (never last 2):** `cold-dialogue-mid-action` (cut mid-sentence into a tense argument/negotiation) | `macro-prop-clue` (close-up hands/object acting mysteriously with crisp SFX) | `crowded-market-chase` (someone running through festival/haat stalls) | `dark-interior-sound` (whisper/footsteps inside locked room, no wide establishing shot!) | `scream-then-rewind` (shock beat -> "Do ghante pehle...") | `aerial-drone-dive` (max 1 in 3 videos!).
- **`ending_type` (never last 2):** `bittersweet-farewell` (spirit departs at peace after unfinished duty) | `mystery-unmasked` (living culprit or tragic truth revealed by morning light) | `comedic-relief-win` (warm village laughter, zero forced horror sting) | `morning-calm-realization` (quiet detail spotted in daylight without jump scare) | `tragic-irony` | `protector-reunion` | `cliffhanger-sting` (max 1 in 3 videos!).
- **`intro_visual` (never `drone_*` if used in last 2!):** `prop-macro` | `street-dolly` | `interior-lamp` | `crowd-chaos` | `shadow-silhouette` | `drone_hills` | `drone_desert` | `drone_plains` | `drone_coastal`.
- **`layout_archetype` (never last 3):** `diagonal-bazaar-street` | `stepped-ghat-waterfront` | `mountain-terrace-slope` | `interior-courtyard-verandah` | `desert-dune-haveli` | `railway-crossing-mist` | `forest-shrine-trail` (NEVER copy `left-house-center-tree`!).
- **Structure / Hook / Twist / Palette / Voices:** rotate as before (`freshness.py` checks structure, hook, twist, cast, settings, palette).

## Sounding human, not AI
- Specific beats real people remember: smell of mustard oil, a radio song, a goat that won't move, a torn exam admit card.
- Imperfect characters; one small joke even in horror; silence used as a beat.
- Ban list (over-used, feels generated): "ek din achanak", "uske baad jo hua wo hairan kar dega", "kahani yahin khatam nahi hoti", "sachchi ghatna", "rongte khade". Max one "achanak" per video.
- Titles hand-made per story (no template): concrete noun + mystery ("Teesri Awaaz", "Aakhri Ticket").
- Narration written like someone telling it at night — OR skip the narrator entirely for stretches and let pure scene dialogue carry the story!

## Story notes (keep in plan.json -> "human_choices")
Write 4-6 lines on WHY this story, plot engine, layout, opening, and ending differ from recent videos.
