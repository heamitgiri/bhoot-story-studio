"""Natural-voice TTS with automatic QC (ai33.pro, ElevenLabs).
- model eleven_v3 by default (multilingual_v2 sounded flat / "AI" and drew words out, e.g. "la-la-ten")
- optional v3 audio tag per line: "tag": "whispers" | "scared" | "angry" | "laughs" | "sad" | "excited" ...
- optional "say": the text actually sent (respelling for pronunciation); "hi" stays the reference for the check
- every take is transcribed (speech-to-text with word times) and scored:
    accuracy  = words heard vs words written (tag words spoken aloud = fail)
    pace      = syllables per voiced second vs the voice's target (too slow = drawl, too fast = rushed)
    stretch   = any single word held too long per syllable (the "laaa-la-teeen" drawl)
  dialogue lines get 2 takes, narration 1; a failing take triggers more takes (max 3). Best take wins.
- cached by a hash of (text, voice, model, tag), so editing a line re-makes only that line.
"""
import json, os, re, time, uuid, hashlib, difflib, urllib.request, urllib.error, shutil

KEY = open(os.path.expanduser('~/.ai33_key')).read().strip()
API = 'https://api.ai33.pro'
UA = {'User-Agent': 'Mozilla/5.0'}
PACE = {'narr': 5.4, 'child': 5.2, 'old': 4.6, 'adult': 5.4}  # target syllables / voiced second (Hindi, schwa-deleted count)

def _req(url, data=None, headers=None):
    h = {'xi-api-key': KEY, **(headers or {})}
    for i in range(6):  # ai33 rate-limits bursts (HTTP 429): back off and retry
        try: return json.load(urllib.request.urlopen(urllib.request.Request(url, data, h)))
        except urllib.error.HTTPError as e:
            if e.code != 429 or i == 5: raise
            time.sleep(5 * (i + 1))

def _poll(tid, tries=120, wait=1.5):
    for _ in range(tries):
        time.sleep(wait); st = _req(f'{API}/v1/task/{tid}')
        if st['status'] in ('done', 'error'): return st
    return {'status': 'error', 'error_message': 'timeout'}

def tts(text, voice, out, model='eleven_v3', speed='1'):
    b = uuid.uuid4().hex; body = b''
    for k, v in [('text', text), ('voice_id', voice), ('speed', speed), ('model_id', model)]:
        body += f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    body += f'--{b}--\r\n'.encode()
    st = _poll(_req(API + '/v3/text-to-speech', body, {'Content-Type': f'multipart/form-data; boundary={b}'})['task_id'])
    if st['status'] != 'done': raise RuntimeError(f'ai33 TTS error: {st.get("error_message")}')
    open(out, 'wb').write(urllib.request.urlopen(urllib.request.Request(st['metadata']['audio_url'], headers=UA)).read())
    return st.get('credit_cost')

def stt(path):
    b = uuid.uuid4().hex; body = f'--{b}\r\nContent-Disposition: form-data; name="model_id"\r\n\r\nscribe_v1\r\n--{b}\r\nContent-Disposition: form-data; name="language_code"\r\n\r\nhin\r\n'.encode()
    body += f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="a.mp3"\r\nContent-Type: audio/mpeg\r\n\r\n'.encode() + open(path, 'rb').read() + f'\r\n--{b}--\r\n'.encode()
    st = _poll(_req(API + '/v1/task/speech-to-text', body, {'Content-Type': f'multipart/form-data; boundary={b}'})['task_id'], 90, 2)
    if st['status'] != 'done': return {'text': '', 'words': []}
    u = st['metadata']['json_url']; u = u[0] if isinstance(u, list) else u
    j = json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA))) if isinstance(u, str) else u
    return j[0] if isinstance(j, list) else j

def norm(t):
    t = re.sub(r'\[[^\]]*\]', ' ', t)
    t = t.replace('़', '').replace('ँ', 'ं')  # nukta off, chandrabindu -> anusvara
    t = re.sub(r'[^ऀ-ॿa-zA-Z ]', ' ', t).replace('।', ' ')
    return ' '.join(t.split()).lower()

def syllables(t):
    """Hindi syllables with schwa deletion: vowel nuclei, minus the silent final 'a' of each word."""
    n = 0
    for w in norm(t).split():
        k = 0; chars = list(w)
        for i, ch in enumerate(chars):
            o = ord(ch); nxt = chars[i + 1] if i + 1 < len(chars) else ''
            if 0x905 <= o <= 0x914: k += 1
            elif 0x915 <= o <= 0x939:
                if nxt == '्': continue
                k += 1
        last = chars[-1] if chars else ''
        if k > 1 and last and 0x915 <= ord(last) <= 0x939: k -= 1  # final consonant: schwa dropped
        n += max(1, k) if re.search(r'[ऀ-ॿ]', w) else len(re.findall(r'[aeiou]+', w)) or 1
    return n

def score(ref, j, target):
    heard = norm(j.get('text', ''))
    acc = difflib.SequenceMatcher(None, norm(ref).replace(' ', ''), heard.replace(' ', '')).ratio()  # char level: STT may split words (दस्तक -> दस तक)
    words = [w for w in j.get('words', []) if w.get('type', 'word') == 'word']
    if not words: return {'ok': False, 'acc': 0, 'pace': 0, 'stretch': 9, 'score': -9, 'heard': heard}
    voiced = sum(w['end'] - w['start'] for w in words)
    pace = syllables(ref) / max(voiced, 0.1)
    # a word followed by a written pause (... , ।) may hold; only unmarked words count as drawl
    marked = [m.start() for m in re.finditer(r'(\.\.\.|…|,|।|!|\?)', ref)]
    held = set(len(ref[:i].split()) - 1 for i in marked)
    stretch = max([(w['end'] - w['start']) / max(1, syllables(w['text'])) for i, w in enumerate(words[:-1]) if i not in held] or [0])
    s = 2 * acc - abs(pace - target) / target - max(0, stretch - 0.32) * 3
    ok = acc >= 0.85 and pace >= 0.7 * target and stretch <= 0.45
    return {'ok': ok, 'acc': round(acc, 2), 'pace': round(pace, 2), 'stretch': round(stretch, 2), 'score': round(s, 3), 'heard': heard}

def make_line(L, voice_id, voice_key, out_mp3, kind=None, slow_ok=False):
    """Make one line with QC. Returns the report dict. kind: narr | child | old | adult (pace target)."""
    model = L.get('model', 'eleven_v3')
    spoken = (f"[{L['tag']}] " if L.get('tag') and model == 'eleven_v3' else '') + L.get('say', L['hi'])
    key = hashlib.md5(f'{spoken}|{voice_id}|{model}'.encode()).hexdigest()
    meta = out_mp3.replace('.mp3', '.qc.json')
    if os.path.exists(out_mp3) and os.path.exists(meta):
        m = json.load(open(meta, encoding='utf-8'))
        if m.get('key') == key: return m
    target = L.get('pace') or PACE.get(kind or ('narr' if voice_key == 'narr' else 'adult'), 5.4)
    single_word = syllables(L['hi']) <= 6  # short exclamations are naturally slower
    takes = 1 if voice_key == 'narr' else 2
    best = None; n = 0
    while n < 3 and (n < takes or not (best and best['ok'])):
        n += 1; p = out_mp3.replace('.mp3', f'.t{n}.mp3')
        tts(spoken, voice_id, p, model)
        r = score(L['hi'], stt(p), target); r['take'] = p
        if not re.search(r'[\u0915-\u0939]\u093e|[\u0905-\u0914]|[\u093e-\u094c]', norm(L['hi'])): r['ok'] = True  # pure sound (श्श्श...): nothing to transcribe
        elif single_word or slow_ok or L.get('tag') in ('whispers',):  # short / deliberately slow lines: judge by accuracy
            r['ok'] = r['acc'] >= 0.6
        if not best or r['score'] > best['score']: best = r
    shutil.copy(best['take'], out_mp3)
    free = single_word or slow_ok or L.get('tag') == 'whispers'
    best.update({'key': key, 'spoken': spoken, 'takes': n, 'target': target, 'tempo': 1.0 if free or not best['pace'] else round(min(1.18, max(1.0, target / best['pace'])), 3)})
    json.dump(best, open(meta, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    flag = '' if best['ok'] else '  <-- CHECK BY EAR'
    print(f"  {os.path.basename(out_mp3)} acc {best['acc']} pace {best['pace']}/{target} stretch {best['stretch']} takes {n} tempo x{best['tempo']}{flag}")
    return best
