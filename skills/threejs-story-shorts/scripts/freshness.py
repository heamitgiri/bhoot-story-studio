"""Freshness / originality gate for a new story plan (YouTube 'inauthentic content' safety + anti-formula diversity).
usage: python3 freshness.py --list            show recent videos and unused atlas entities
       python3 freshness.py plan.json         check the plan (exit 1 on any FAIL)
       python3 freshness.py plan.json --register   append the finished video to the registry
"""
import json, os, re, sys, datetime
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
REG = os.path.join(ROOT, 'data', 'story_registry.json'); ATLAS = os.path.join(ROOT, 'references', 'ghost-atlas.md')
BANNED = ['ek din achanak', 'hairan kar dega', 'yahin khatam nahi', 'sachchi ghatna', 'rongte khade', 'real story', '100%']
reg = json.load(open(REG)); V = reg['videos']
low = lambda s: (s or '').lower().strip()
def key(s): return re.sub(r'[^a-z]', '', low(s).split('(')[0])
def atlas_names():
    return [m.group(1) for m in re.finditer(r'^- \*\*([^*]+)\*\*', open(ATLAS).read(), re.M)]

if len(sys.argv) < 2 or sys.argv[1] == '--list':
    print('Recent videos:')
    for v in V[-8:]:
        print(f"  {v['title']:<26} {v.get('entity',''):<28} {v.get('plot_engine','-'):<22} {v.get('opening_type','-'):<20} {v.get('ending_type','-')}")
    used = ' '.join(key(v['entity']) for v in V)
    print('\nAtlas entities not used yet:'); print('  ' + ', '.join(n for n in atlas_names() if key(n.split('/')[0]) not in used)); sys.exit(0)

P = json.load(open(sys.argv[1])); fails, warns = [], []
def chk(cond, msg, hard=True): (fails if hard else warns).append(msg) if cond else None
recent = V[-8:]
chk(any(key(P['entity']) and key(P['entity']) == key(v['entity']) for v in recent), f"entity '{P['entity']}' used in the last 8 videos")
chk(any(low(P['region']) == low(v['region']) for v in V[-2:]), f"region '{P['region']}' same as one of the last 2 videos")
chk(any(low(P['structure']) == low(v['structure']) for v in V[-2:]), f"structure '{P['structure']}' same as one of the last 2")
chk(any(low(P['hook']) == low(v['hook']) for v in V[-2:]), f"hook type '{P['hook']}' same as one of the last 2")
chk(any(low(P['twist']) == low(v['twist']) for v in V[-3:]), f"twist type '{P['twist']}' same as one of the last 3")

# Anti-formula gates (rule 4z-s & 4z-t): prevent repeating the same plot, opening, ending, layout, or intro mode!
for fld, win in [('plot_engine', 3), ('opening_type', 2), ('ending_type', 2), ('layout_archetype', 3), ('intro_mode', 2)]:
    val = low(P.get(fld))
    chk(not val and fld != 'intro_mode', f"missing required freshness field '{fld}'")
    if val:
        chk(any(val == low(v.get(fld)) for v in V[-win:] if v.get(fld)), f"{fld} '{val}' already used in the last {win} videos")

intro = low(P.get('intro_visual'))
chk(not intro, "missing required freshness field 'intro_visual'")
if intro:
    chk(any(intro == low(v.get('intro_visual')) for v in V[-2:] if v.get('intro_visual')), f"intro_visual '{intro}' same as last 2 videos")
    if intro.startswith('drone') or low(P.get('intro_mode')) == '3d_drone_biome':
        chk(any(low(v.get('intro_visual', '')).startswith('drone') or low(v.get('intro_mode', '')) == '3d_drone_biome' for v in V[-2:]), "3D drone intro used in last 2 videos — use none_cold_open, 2d_scenic_drift (birds + clouds), macro_prop_cutaway, or interior_noir instead!")

old_names = {low(n) for v in V for n in v.get('cast', [])}
chk(bool(set(map(low, P.get('cast', []))) & old_names), f"cast names reused: {sorted(set(map(low, P.get('cast', []))) & old_names)}")
old_set = {low(s) for v in V[-3:] for s in v.get('settings', [])}
chk(bool(set(map(low, P.get('settings', [])[:1])) & old_set), f"main setting '{P.get('settings', [''])[0]}' used in the last 3 videos")
chk(any(low(P.get('palette')) == low(v.get('palette')) for v in V[-2:]), 'palette same as one of the last 2', hard=False)
chk(len(P.get('human_choices', [])) < 4 or any(not c.strip() for c in P.get('human_choices', [])), 'human_choices needs 4+ real lines (why this story)')
chk(not P.get('rule'), 'no one-line premise / rule field')

text = json.dumps(P, ensure_ascii=False).lower()
for b in BANNED: chk(b in text, f"banned / AI-sounding phrase in plan: '{b}'", hard=False)
for f in fails: print('FAIL ', f)
for w in warns: print('warn ', w)
if fails: sys.exit(1)
print('PASS: plan is fresh.')

if '--register' in sys.argv:
    fields = ['title', 'entity', 'region', 'settings', 'cast', 'structure', 'plot_engine', 'intro_mode', 'opening_type', 'ending_type', 'layout_archetype', 'intro_visual', 'hook', 'twist', 'palette']
    e = {k: P.get(k) for k in fields}; e['date'] = datetime.date.today().isoformat()
    V.append(e); json.dump(reg, open(REG, 'w'), ensure_ascii=False, indent=1); print('registered', P['title'])
