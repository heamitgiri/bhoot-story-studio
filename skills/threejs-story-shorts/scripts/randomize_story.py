"""History-aware Story, Intro, Plot, Ending & Environment Randomizer for Bhoot Story Studio.
Usage:
  python3 randomize_story.py --pitches 10    # Roll 10 genuinely diverse, non-repeating story blueprints
  python3 randomize_story.py --json          # Roll 1 randomized blueprint JSON (ready to expand into plan.json)
"""
import argparse, json, os, random, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
REG = os.path.join(ROOT, 'data', 'story_registry.json')
ATLAS = os.path.join(ROOT, 'references', 'ghost-atlas.md')

PLOT_ENGINES = [
    'mystery-investigation',
    'rescue-mission',
    'bargain-or-debt',
    'mistaken-identity',
    'race-against-dawn',
    'found-evidence',
    'comedic-misunderstanding',
]

STRUCTURES = [
    'investigation',
    'survival night',
    'two timelines',
    'backwards',
    'frame story',
    'unreliable narrator',
    'comedy-horror',
]

INTRO_MODES = [
    # (intro_mode, opening_type, intro_visual_choices, weight)
    ('none_cold_open', 'cold-dialogue-mid-action', ['street-dolly', 'crowd-chaos', 'interior-lamp'], 3),
    ('2d_scenic_drift', '2d-sky-birds-clouds-pan', ['2d-scenic-birds-clouds', '2d-misty-ghat-drift', '2d-hills-clouds-birds'], 4),
    ('none_cold_open', 'scream-then-rewind', ['shadow-silhouette', 'interior-lamp'], 2),
    ('macro_prop_cutaway', 'macro-prop-clue', ['prop-macro'], 2),
    ('interior_noir', 'dark-interior-sound', ['interior-lamp', 'shadow-silhouette'], 2),
    ('3d_drone_biome', 'aerial-drone-dive', ['drone_hills', 'drone_desert', 'drone_plains', 'drone_coastal'], 1),
]

ENDING_TYPES = [
    'bittersweet-farewell',
    'mystery-unmasked',
    'comedic-relief-win',
    'morning-calm-realization',
    'tragic-irony',
    'protector-reunion',
    'cliffhanger-sting',
]

LAYOUT_ARCHETYPES = [
    ('diagonal-bazaar-street', 'crowded market alley converging to corner shrine'),
    ('stepped-ghat-waterfront', 'stone ghat steps descending right into dark misty river'),
    ('mountain-terrace-slope', 'ascending stepped khet ridges, slate cottages on left slope'),
    ('interior-courtyard-verandah', 'enclosed three-wall aangan courtyard framed by arched pillars'),
    ('desert-dune-haveli', 'sandstone haveli facade overlooking sunken stepwell baori & dunes'),
    ('railway-crossing-mist', 'rural phatak tracks, fog-lit cabin lamp, signal post in center-right'),
    ('forest-shrine-trail', 'overhanging jungle canopy tunnel framing distant glowing devi mandap'),
]

REGIONS = [
    ('Marwar, Rajasthan', 'khamma ghani, baisa, hukum, baori, Haveli', 'desert-sandstone ochre + turquoise night'),
    ('Kumaon, Uttarakhand', 'ija, bubu, bhula, daajyu, gadhera', 'pine mist moss + slate twilight'),
    ('Mithila / Darbhanga, Bihar', 'babu, maiya, ghat, pokhar, chath', 'brick crimson + Ganga fog gold'),
    ('Upper Assam, Brahmaputra Valley', 'koka, aaita, xatra, beel, jaapi', 'emerald bamboo mist + monsoon copper'),
    ('Malwa / Bundelkhand, MP', 'dau, bhaiya, kua, garh, mashal', 'fort sandstone dusk + brass warm'),
    ('Malwa / Doaba, Punjab', 'bebe, puttar, pind, haveli, sarson', 'mustard yellow + winter fog indigo'),
    ('Madurai Coast, Tamil Nadu', 'anna, paati, kovil, kolam, vilakku', 'lamp-oil bronze + temple teal night'),
    ('Singhbhum Forest, Jharkhand', 'didi, dada, akhara, sal, diyo', 'sal forest bronze + lantern amber'),
    ('Konkan Coast, Maharashtra', 'aaji, dada, wada, chabutara, thela', 'laterite terracotta + haldi warm'),
    ('Rarh Bengal', 'thakuma, khoka, ghat, pukhur, lalten', 'vermilion dusk + mossy teal'),
]

HOOKS = [
    'mid-action dilemma',
    'strange discovery',
    'unexplained disappearance',
    'ominous bargain',
    'scream then rewind',
]

TWISTS = [
    'rule is a lie',
    'ghost is a person',
    'time loop',
    'cure is the curse',
    'victim chose it',
    'protector-not-threat',
    'narrator is the ghost',
]

TIMES = ['misty-dawn', 'monsoon-overcast', 'dusk-golden', 'midnight-moon', 'noon-glare']


def low(s):
    return (s or '').lower().strip()


def key(s):
    return re.sub(r'[^a-z]', '', low(s).split('(')[0])


def atlas_entities():
    txt = open(ATLAS, encoding='utf-8').read()
    return [m.group(1).strip() for m in re.finditer(r'^- \*\*([^*]+)\*\*', txt, re.M)]


def recent_sets(V):
    return {
        'entities': {key(v.get('entity', '')) for v in V[-8:]},
        'regions': {low(v.get('region', '')).split(',')[0].split('(')[0].strip() for v in V[-2:]},
        'plots': {low(v.get('plot_engine', '')) for v in V[-3:] if v.get('plot_engine')},
        'structures': {low(v.get('structure', '')) for v in V[-2:] if v.get('structure')},
        'openings': {low(v.get('opening_type', '')) for v in V[-2:] if v.get('opening_type')},
        'endings': {low(v.get('ending_type', '')) for v in V[-2:] if v.get('ending_type')},
        'layouts': {low(v.get('layout_archetype', '')) for v in V[-3:] if v.get('layout_archetype')},
        'intros': {low(v.get('intro_visual', '')) for v in V[-2:] if v.get('intro_visual')},
        'intro_modes': {low(v.get('intro_mode', '')) for v in V[-2:] if v.get('intro_mode')},
        'has_recent_drone': any(low(v.get('intro_visual', '')).startswith('drone') or low(v.get('intro_mode', '')) == '3d_drone_biome' for v in V[-2:]),
        'hooks': {low(v.get('hook', '')) for v in V[-2:] if v.get('hook')},
        'twists': {low(v.get('twist', '')) for v in V[-3:] if v.get('twist')},
    }


def roll_one(rng, V, avoid_entities=None, avoid_regions=None):
    R = recent_sets(V)
    avoid_e = R['entities'] | (avoid_entities or set())
    avoid_r = R['regions'] | (avoid_regions or set())

    ents = [e for e in atlas_entities() if key(e) not in avoid_e]
    if not ents:
        ents = atlas_entities()
    entity = rng.choice(ents)

    regs = [r for r in REGIONS if low(r[0]).split(',')[0] not in avoid_r]
    if not regs:
        regs = REGIONS
    region, dialect, palette = rng.choice(regs)

    # Pick randomized intro_mode (zero intro vs 2D birds+clouds intro vs macro/interior vs rare 3D drone)
    cand_intros = []
    for imode, otype, visuals, wt in INTRO_MODES:
        if imode == '3d_drone_biome' and R['has_recent_drone']:
            continue
        if otype in R['openings'] or imode in R['intro_modes']:
            continue
        valid_v = [v for v in visuals if v not in R['intros']]
        if valid_v:
            cand_intros.extend([(imode, otype, valid_v)] * wt)
    if not cand_intros:
        cand_intros = [('none_cold_open', 'cold-dialogue-mid-action', ['street-dolly']), ('2d_scenic_drift', '2d-sky-birds-clouds-pan', ['2d-scenic-birds-clouds'])]
    intro_mode, opening_type, vis_pool = rng.choice(cand_intros)
    intro_visual = rng.choice(vis_pool)

    plot_engine = rng.choice([p for p in PLOT_ENGINES if p not in R['plots']] or PLOT_ENGINES)
    structure = rng.choice([s for s in STRUCTURES if s not in R['structures']] or STRUCTURES)
    ending_type = rng.choice([e for e in ENDING_TYPES if e not in R['endings']] or ENDING_TYPES)
    layouts = [l for l in LAYOUT_ARCHETYPES if l[0] not in R['layouts']] or LAYOUT_ARCHETYPES
    layout_archetype, layout_note = rng.choice(layouts)
    hook = rng.choice([h for h in HOOKS if h not in R['hooks']] or HOOKS)
    twist = rng.choice([t for t in TWISTS if t not in R['twists']] or TWISTS)
    tod = rng.choice(TIMES)

    return {
        'entity': entity,
        'region': f'{region} (words: {dialect})',
        'palette': palette,
        'time_of_day': tod,
        'intro_mode': intro_mode,
        'intro_visual': intro_visual,
        'opening_type': opening_type,
        'plot_engine': plot_engine,
        'structure': structure,
        'hook': hook,
        'twist': twist,
        'ending_type': ending_type,
        'layout_archetype': layout_archetype,
        'layout_note': layout_note,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--pitches', type=int, default=10)
    ap.add_argument('--json', action='store_true')
    ap.add_argument('--seed', type=int, default=None)
    args = ap.parse_args()

    rng = random.Random(args.seed) if args.seed is not None else random.SystemRandom()
    V = json.load(open(REG, encoding='utf-8'))['videos']

    if args.json:
        print(json.dumps(roll_one(rng, V), indent=2, ensure_ascii=False))
        return

    used_e, used_r = set(), set()
    print(f'Rolled {args.pitches} randomized non-repeating story blueprints:\n')
    for i in range(1, args.pitches + 1):
        b = roll_one(rng, V, used_e, used_r)
        used_e.add(key(b['entity']))
        used_r.add(low(b['region']).split(',')[0])
        if len(used_r) >= len(REGIONS) - 1:
            used_r.clear()
        print(f"[{i:02d}] {b['entity']} | {b['region'].split('(')[0].strip()}")
        print(f"     intro={b['intro_mode']} ({b['intro_visual']}) | open={b['opening_type']} | tod={b['time_of_day']}")
        print(f"     plot={b['plot_engine']} | struct={b['structure']} | ending={b['ending_type']}")
        print(f"     layout={b['layout_archetype']} ({b['layout_note']})")
        print(f"     hook={b['hook']} | twist={b['twist']}\n")


if __name__ == '__main__':
    main()
