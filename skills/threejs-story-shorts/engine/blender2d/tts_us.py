"""Generate crisp US English comedy VO with ai33.pro (eleven_v3), English STT accuracy QC,
high-energy Shorts FX, tight inter-line gap, 30fps lip-sync RMS envelope -> vo/short_narration.wav + timeline_short.json.
"""
import json, subprocess, re, wave, os, time, uuid, hashlib, difflib, urllib.request, urllib.error, shutil
import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
KEY = open(os.path.expanduser('~/.ai33_key')).read().strip()
API = 'https://api.ai33.pro'
UA = {'User-Agent': 'Mozilla/5.0'}
SR = 44100
GAP = 0.14  # rapid-fire TGM Shorts cut pacing

FX = {
    'mom': 'atempo=1.08,equalizer=f=2200:t=q:w=1.1:g=1.5,acompressor=threshold=-18dB:ratio=2.5',
    'linda': 'atempo=1.07,equalizer=f=2800:t=q:w=1.2:g=1.5,acompressor=threshold=-18dB:ratio=2.5',
    'doctor': 'atempo=1.06,equalizer=f=160:t=q:w=1:g=1.8,acompressor=threshold=-18dB:ratio=2.5',
    'amu': 'atempo=1.06,asetrate=44100*1.11,aresample=44100,acompressor=threshold=-18dB:ratio=2.5',
}


def _req(url, data=None, headers=None):
    h = {'xi-api-key': KEY, **(headers or {})}
    for i in range(6):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(url, data, h)))
        except urllib.error.HTTPError as e:
            if e.code not in (429, 502, 503, 504) or i == 5:
                print('HTTP ERR', e.code, e.read().decode('utf-8', 'ignore')[:250])
                raise
            time.sleep(4 * (i + 1))


def _poll(tid, tries=120, wait=2.2):
    for _ in range(tries):
        time.sleep(wait)
        st = _req(f'{API}/v1/task/{tid}')
        if st['status'] in ('done', 'error'):
            return st
    return {'status': 'error', 'error_message': 'timeout'}


def tts(text, voice, out, model='eleven_v3'):
    b = uuid.uuid4().hex
    body = b''
    for k, v in [('text', text), ('voice_id', voice), ('speed', '1'), ('model_id', model)]:
        body += f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    body += f'--{b}--\r\n'.encode()
    st = _poll(_req(API + '/v3/text-to-speech', body, {'Content-Type': f'multipart/form-data; boundary={b}'})['task_id'])
    if st['status'] != 'done':
        raise RuntimeError(f'ai33 TTS error: {st.get("error_message")}')
    open(out, 'wb').write(urllib.request.urlopen(urllib.request.Request(st['metadata']['audio_url'], headers=UA)).read())


def stt(path):
    b = uuid.uuid4().hex
    body = (
        f'--{b}\r\nContent-Disposition: form-data; name="model_id"\r\n\r\nscribe_v1\r\n'
        f'--{b}\r\nContent-Disposition: form-data; name="language_code"\r\n\r\neng\r\n'
        f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="a.mp3"\r\n'
        f'Content-Type: audio/mpeg\r\n\r\n'
    ).encode() + open(path, 'rb').read() + f'\r\n--{b}--\r\n'.encode()
    st = _poll(_req(API + '/v1/task/speech-to-text', body, {'Content-Type': f'multipart/form-data; boundary={b}'})['task_id'], 90, 2)
    if st['status'] != 'done':
        return {'text': '', 'words': []}
    u = st['metadata']['json_url']
    u = u[0] if isinstance(u, list) else u
    j = json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA))) if isinstance(u, str) else u
    return j[0] if isinstance(j, list) else j


def norm(t):
    t = re.sub(r'\[[^\]]*\]', ' ', t)
    t = re.sub(r'[^a-zA-Z0-9 ]', ' ', t)
    return ' '.join(t.split()).lower()


def score(ref, j):
    heard = norm(j.get('text', ''))
    acc = difflib.SequenceMatcher(None, norm(ref).replace(' ', ''), heard.replace(' ', '')).ratio()
    words = [w for w in j.get('words', []) if w.get('type', 'word') == 'word']
    if not words:
        return {'ok': False, 'acc': 0.0, 'wpm': 0.0, 'score': -9.0, 'heard': heard}
    voiced = max(0.2, words[-1]['end'] - words[0]['start'])
    wpm = (len(ref.split()) / voiced) * 60.0
    s = 2.5 * acc - abs(wpm - 175.0) / 175.0
    return {'ok': acc >= 0.80, 'acc': round(acc, 2), 'wpm': round(wpm, 1), 'score': round(s, 3), 'heard': heard}


def make_line(L, voice_id, voice_key, out_mp3):
    tag = L.get('tag')
    spoken = (f'[{tag}] ' if tag else '') + L['en']
    key = hashlib.md5(f'{spoken}|{voice_id}|eleven_v3'.encode()).hexdigest()
    meta = out_mp3.replace('.mp3', '.qc.json')
    if os.path.exists(out_mp3) and os.path.exists(meta):
        m = json.load(open(meta, encoding='utf-8'))
        if m.get('key') == key:
            return m
    best = None
    for n in range(1, 3):
        p = out_mp3.replace('.mp3', f'.t{n}.mp3')
        tts(spoken, voice_id, p)
        r = score(L['en'], stt(p))
        r['take'] = p
        if not best or r['score'] > best['score']:
            best = r
        if best['ok'] and best['acc'] >= 0.90:
            break
    shutil.copy(best['take'], out_mp3)
    best.update({'key': key, 'spoken': spoken})
    json.dump(best, open(meta, 'w', encoding='utf-8'), indent=1)
    print(f"  {os.path.basename(out_mp3)} ({voice_key}) acc={best['acc']} wpm={best['wpm']} -> {best['heard'][:50]}")
    return best


def read_wav(p):
    with wave.open(p) as w:
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768


def pauses(x, thr=0.014, min_len=0.10):
    hop = int(0.01 * SR)
    env = np.array([np.abs(x[i:i + hop]).max() for i in range(0, len(x), hop)])
    quiet = env < thr
    first = int(np.argmax(~quiet))
    last = len(env) - int(np.argmax(~quiet[::-1]))
    out = []
    i = first
    while i < last:
        if quiet[i]:
            j = i
            while j < last and quiet[j]:
                j += 1
            if (j - i) * 0.01 >= min_len:
                out.append(((i + j) / 2) * 0.01)
            i = j
        else:
            i += 1
    return out, first * 0.01, last * 0.01


def main():
    os.makedirs(f'{ROOT}/vo', exist_ok=True)
    S = json.load(open(f'{ROOT}/short_script.json', encoding='utf-8'))
    tl = {'lines': [], 'caps': [], 'shots': []}
    audio = [np.zeros(int(0.15 * SR), np.float32)]
    t = 0.15
    for n, L in enumerate(S['lines']):
        v = L['voice']
        mp3 = f'{ROOT}/vo/short_l{n:02d}.mp3'
        wav = f'{ROOT}/vo/short_l{n:02d}.wav'
        make_line(L, S['voices'][v], v, mp3)
        subprocess.run([
            'ffmpeg', '-v', 'error', '-y', '-i', mp3, '-af',
            FX[v] + ',silenceremove=start_periods=1:start_threshold=-42dB:stop_periods=-1:stop_threshold=-42dB:stop_duration=0.35',
            '-ac', '1', '-ar', str(SR), wav
        ], check=True)
        x = read_wav(wav)
        ps, a, b = pauses(x)
        dur = len(x) / SR
        caps = L['caps']
        if len(ps) >= len(caps) - 1 and len(caps) > 1:
            lens = np.array([len(c) for c in caps], float)
            cum = np.cumsum(lens)[:-1] / lens.sum()
            est = a + cum * (b - a)
            bounds = []
            pool = list(ps)
            for e in est:
                k = min(pool, key=lambda p: abs(p - e))
                bounds.append(k)
                pool.remove(k)
            bounds = sorted(bounds)
        else:
            lens = np.array([len(c) for c in caps], float)
            cum = np.cumsum(lens)[:-1] / lens.sum()
            bounds = list(a + cum * (b - a))
        edges = [0.0] + bounds + [dur]
        for i, c in enumerate(caps):
            tl['caps'].append({'t0': round(t + edges[i], 3), 't1': round(t + edges[i + 1], 3), 'text': c})
        hop = SR // 30
        rms = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) if len(x[i:i + hop]) else 0 for i in range(0, len(x), hop)])
        ref = np.percentile(rms[rms > 0.005], 90) if (rms > 0.005).any() else 1
        env = [round(float(min(1, r / ref)), 2) for r in rms]
        tl['lines'].append({'i': n, 't0': round(t, 3), 't1': round(t + dur, 3), 'voice': v, 'en': L['en'], 'env': env})
        audio.append(x)
        gap = GAP + (0.12 if n in (3, 8, 9, 14, 15, 20) else 0.0)
        audio.append(np.zeros(int(gap * SR), np.float32))
        t += dur + gap

    for i in range(len(tl['caps']) - 1):
        nxt = tl['caps'][i + 1]['t0']
        if nxt - tl['caps'][i]['t1'] < 0.35:
            tl['caps'][i]['t1'] = nxt
    tl['duration'] = round(t + 1.2, 3)
    y = np.concatenate(audio + [np.zeros(int(1.2 * SR), np.float32)])
    with wave.open(f'{ROOT}/vo/short_narration.wav', 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
    json.dump(tl, open(f'{ROOT}/timeline_short.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(f'DONE: duration={tl["duration"]}s, lines={len(tl["lines"])}, caps={len(tl["caps"])}')


if __name__ == '__main__':
    main()
