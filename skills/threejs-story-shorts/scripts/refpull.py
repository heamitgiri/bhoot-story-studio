#!/usr/bin/env python3
"""Pull CC reference photos of a region from Wikimedia Commons and make contact sheets for study.
Usage: python3 refpull.py OUTDIR "query 1" "query 2" ...   (e.g. "West Bengal village" "Bengal village pond")
Writes OUTDIR/rNN.jpg (900 px thumbs), OUTDIR/index.json (file, title, licence) and OUTDIR/sheetN.jpg (12 per sheet).
References are for STUDY only (shapes, palette, which objects exist) - never trace or ship them."""
import json, sys, os, time, urllib.request, urllib.parse
UA = {'User-Agent': 'ref-study-bot/1.0 (educational reference research)'}
out, qs = sys.argv[1], sys.argv[2:]; os.makedirs(out, exist_ok=True)
def api(p):
    p.update(format='json'); u = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(p)
    return json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30))
rows, seen = [], set()
for q in qs:
    r = api(dict(action='query', generator='search', gsrsearch=q + ' filetype:bitmap', gsrnamespace=6, gsrlimit=12, prop='imageinfo', iiprop='url|extmetadata', iiurlwidth=900))
    for pg in (r.get('query', {}).get('pages', {}) or {}).values():
        t = pg['title']; ii = pg['imageinfo'][0]
        if t in seen or not ii.get('thumburl'): continue
        seen.add(t); fn = os.path.join(out, f'r{len(rows)+1:02d}.jpg')
        try: open(fn, 'wb').write(urllib.request.urlopen(urllib.request.Request(ii['thumburl'], headers=UA), timeout=40).read())
        except Exception as e: print('skip', t, e); continue
        rows.append([fn, t, ii.get('extmetadata', {}).get('LicenseShortName', {}).get('value', '?')]); time.sleep(0.3)
json.dump(rows, open(os.path.join(out, 'index.json'), 'w'), indent=0)
from PIL import Image, ImageDraw
for s in range(0, len(rows), 12):
    sh = Image.new('RGB', (1920, 960), 'black'); d = ImageDraw.Draw(sh)
    for i, (fn, t, l) in enumerate(rows[s:s+12]):
        try: im = Image.open(fn).convert('RGB')
        except Exception: continue
        im.thumbnail((480, 320)); x, y = (i % 4) * 480, (i // 4) * 320; sh.paste(im, (x, y)); d.rectangle((x, y, x + 60, y + 18), fill='black'); d.text((x + 3, y + 3), os.path.basename(fn), fill='yellow')
    sh.save(os.path.join(out, f'sheet{s//12}.jpg'))
print(len(rows), 'refs ->', out)
