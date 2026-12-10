"""Region background music via ai33.pro (Suno, POST /v1s/task/music-generation), instrumental, cached in music/<name>.mp3.
usage: python3 music.py garhwal [mood]        mood: dread | wonder | sad | chase (default dread)
       python3 music.py --list
Prompts are original descriptions of a sound (instruments + mood), never a named song or artist: our own track every time.
Rights: check the ai33 / Suno commercial-use terms for your plan before monetising (see references/youtube-policy.md)."""
import json, os, sys, time, urllib.request, urllib.error
KEY = open(os.path.expanduser('~/.ai33_key')).read().strip(); API = 'https://api.ai33.pro'; UA = {'User-Agent': 'Mozilla/5.0'}
REGION = {
 'garhwal':   'Garhwali Uttarakhand folk: dhol and damau drums far away, a lone bansuri flute, mountain wind',
 'kumaon':    'Kumaoni hill folk: hurka drum, bansuri, temple bells in the distance',
 'bengal':    'Bengali folk: ektara, dotara, khol drum, slow baul-style drone',
 'rajasthan': 'Rajasthani desert folk: kamaicha bowed strings, morchang jaw harp, dholak, wind over sand',
 'konkan':    'Konkani coastal folk: ghumat clay drum, shehnai, sea waves',
 'kerala':    'Kerala temple sounds: chenda drum, edakka, idakka pulses, nadaswaram, monsoon rain',
 'punjab':    'Punjabi village folk: algoza double flute, tumbi, soft dhol',
 'upbihar':   'North Indian village: harmonium drone, dholak, shehnai, crickets',
 'karnataka': 'Karnataka folk: dollu drum, nadaswaram, tamte frame drum',
 'assam':     'Assamese folk: pepa buffalo-horn pipe, dhol, gogona jaw harp, river fog',
 'tamil':     'Tamil village folk: thavil, nadaswaram, parai drum',
}
MOOD = {
 'dread':  'slow dark horror underscore, low drone, sparse hits, long silences, eerie, cinematic, no vocals',
 'wonder': 'mysterious and beautiful, moonlit, soft and floating, slow, no vocals',
 'sad':    'slow tender sad theme, gentle, intimate, no vocals',
 'chase':  'tense fast horror chase, pounding drums, rising, no vocals',
}
def req(url, data=None):
    h = {'xi-api-key': KEY, 'Content-Type': 'application/json', **UA}
    for i in range(6):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(url, data, h)))
        except urllib.error.HTTPError as e:
            if e.code != 429 or i == 5: raise SystemExit(f'ai33 HTTP {e.code}: {e.read()[:300]}')
            time.sleep(5 * (i + 1))
def make(region, mood='dread'):
    os.makedirs('music', exist_ok=True); out = f'music/{region}_{mood}.mp3'
    if os.path.exists(out): print('cached', out); return out
    prompt = f"{REGION[region]}. {MOOD[mood]}"[:500]
    r = req(API + '/v1s/task/music-generation', json.dumps({'create_mode': 'simple', 'gpt_description_prompt': prompt, 'make_instrumental': True}).encode())
    tid = r['task_id']; print('task', tid, 'credits left', r.get('ec_remain_credits'))
    for _ in range(240):
        time.sleep(5); st = req(f'{API}/v1/task/{tid}')
        if st['status'] == 'done': break
        if st['status'] == 'error': raise SystemExit(f"music error: {st.get('error_message')}")
    urls = st['metadata'].get('all_audio_urls') or [st['metadata']['audio_url']]
    for k, u in enumerate(urls):  # Suno returns 2 takes: keep both, use take 0 unless the other fits better by ear
        p = out if k == 0 else out.replace('.mp3', f'_t{k}.mp3')
        open(p, 'wb').write(urllib.request.urlopen(urllib.request.Request(u, headers=UA)).read()); print('saved', p)
    return out
if __name__ == '__main__':
    if '--list' in sys.argv: print('regions:', ', '.join(REGION), '\nmoods:', ', '.join(MOOD)); sys.exit()
    make(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'dread')
