"""Make the Hindi narration with ai33.pro (ElevenLabs voices), apply per-voice FX, and write timeline.json
with line / caption-chunk / shot times."""
import json, subprocess, re, wave, os
import numpy as np
from voiceqc import make_line

ROOT = os.path.dirname(os.path.abspath(__file__))
import sys  # args work on every OS: python tts.py auto_script.json auto   (or env SCRIPT=... TAG=...)
S = json.load(open(sys.argv[1] if len(sys.argv) > 1 else os.environ.get('SCRIPT', f'{ROOT}/script.json'), encoding='utf-8'))
TAG = sys.argv[2] if len(sys.argv) > 2 else os.environ.get('TAG', '')  # TAG=demo -> vo/demo_l00.mp3, timeline_demo.json (keeps parts apart)
VP = f'{ROOT}/vo/' + (TAG + '_' if TAG else '')
SR = 44100
GAP = 0.32
LEAD = 0.0  # silence before the first line

FX = {
    'narr': 'atempo=1.04,equalizer=f=140:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=2.5',
    'dadi': 'atempo=1.04,equalizer=f=3000:t=q:w=1:g=1.5,acompressor=threshold=-20dB:ratio=2',
    'meena': 'atempo=1.04,acompressor=threshold=-20dB:ratio=2', 'chhotu': 'atempo=1.0,acompressor=threshold=-20dB:ratio=2',
    'maa': 'atempo=1.05,acompressor=threshold=-20dB:ratio=2',
    'ramu': 'asetrate=44100*0.97,aresample=44100,aecho=0.8:0.5:60:0.12,acompressor=threshold=-20dB:ratio=2',
    'outB': 'asetrate=44100*0.94,aresample=44100,atempo=0.92,lowpass=f=3200,aecho=0.8:0.6:90|210:0.3|0.18,highpass=f=110,volume=1.2',
    'aama': 'atempo=1.0,equalizer=f=2600:t=q:w=1:g=1.5,acompressor=threshold=-20dB:ratio=2',
    'tara': 'atempo=1.03,acompressor=threshold=-20dB:ratio=2', 'bhuvan': 'atempo=1.0,acompressor=threshold=-20dB:ratio=2',
    'mamoni': 'atempo=1.02,acompressor=threshold=-20dB:ratio=2', 'munni': 'atempo=1.0,acompressor=threshold=-20dB:ratio=2',
    'outC': 'atempo=0.9,lowpass=f=2500,aecho=0.8:0.6:110|260:0.3|0.2,highpass=f=120,volume=1.3',
    'narr_k': 'atempo=1.05,equalizer=f=150:t=q:w=1:g=2,acompressor=threshold=-20dB:ratio=2.5',
    'omkar': 'atempo=1.03,acompressor=threshold=-20dB:ratio=2',
    'aaji': 'atempo=1.01,equalizer=f=2400:t=q:w=1:g=1.5,acompressor=threshold=-20dB:ratio=2',
    'gopu': 'atempo=1.02,acompressor=threshold=-20dB:ratio=2',
    'munjya': 'atempo=1.03,equalizer=f=2600:t=q:w=1:g=1.2,acompressor=threshold=-20dB:ratio=2',
    'outM': 'atempo=0.96,lowpass=f=2900,aecho=0.8:0.45:75|170:0.22|0.14,highpass=f=110,volume=1.2',
}
KEY = open(os.path.expanduser('~/.ai33_key')).read().strip()
API = 'https://api.ai33.pro'

def ai33(text, voice, out):
    """ai33.pro v3 TTS -> mp3 (cached per line)"""
    import urllib.request, uuid, time
    if os.path.exists(out): return
    b = uuid.uuid4().hex; body = b''
    for k, v in [('text', text), ('voice_id', voice), ('speed', '1')]:
        body += f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    body += f'--{b}--\r\n'.encode()
    rq = urllib.request.Request(API + '/v3/text-to-speech', body, {'xi-api-key': KEY, 'Content-Type': f'multipart/form-data; boundary={b}'})
    tid = json.load(urllib.request.urlopen(rq))['task_id']
    for _ in range(120):
        time.sleep(1.5)
        st = json.load(urllib.request.urlopen(urllib.request.Request(f'{API}/v1/task/{tid}', headers={'xi-api-key': KEY})))
        if st['status'] == 'done': break
        if st['status'] == 'error': raise SystemExit(f'ai33 error: {st.get("error_message")}')
    data = urllib.request.urlopen(urllib.request.Request(st['metadata']['audio_url'], headers={'User-Agent': 'Mozilla/5.0'})).read()
    open(out, 'wb').write(data)
    print('  got', os.path.basename(out), st.get('credit_cost'), 'credits')

def read_wav(p):
    with wave.open(p) as w:
        return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768

def pauses(x, thr=0.012, min_len=0.12):
    """return mid-times of internal silences"""
    hop = int(0.01 * SR); env = np.array([np.abs(x[i:i + hop]).max() for i in range(0, len(x), hop)])
    quiet = env < thr; out = []; i = 0
    first = np.argmax(~quiet); last = len(env) - np.argmax(~quiet[::-1])
    i = first
    while i < last:
        if quiet[i]:
            j = i
            while j < last and quiet[j]: j += 1
            if (j - i) * 0.01 >= min_len: out.append(((i + j) / 2) * 0.01)
            i = j
        else: i += 1
    return out, first * 0.01, last * 0.01

tl = {'lines': [], 'shots': [], 'caps': [], 'labels': []}
audio = [np.zeros(int(LEAD * SR), np.float32)]
t = LEAD
for n, L in enumerate(S['lines']):
    v = L.get('voice', 'narr')
    if v == 'sil':
        d = L['sil']
        for k, shot in L.get('shots', {}).items(): tl['shots'].append({'t': round(t + float(k[1:]), 3), 'name': shot, 'line': n})
        tl['shots'].sort(key=lambda s: s['t']); tl['lines'].append({'t0': round(t, 3), 't1': round(t + d, 3), 'voice': 'sil'})
        audio.append(np.zeros(int(d * SR), np.float32)); t += d; continue
    mp3 = f'{VP}l{n:02d}.mp3'; wav = f'{VP}l{n:02d}.wav'
    qc = make_line(L, S['voices'][v], v, mp3, kind=S.get('kinds', {}).get(v), slow_ok=v.startswith('out'))
    tempo = qc.get('tempo', 1.0)  # bring slow takes up to the voice's natural pace
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp3, '-af', (f'atempo={tempo},' if tempo > 1.001 else '') + FX[v] + ',silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_threshold=-45dB:stop_duration=0.6', '-ac', '1', '-ar', str(SR), wav], check=True)
    x = read_wav(wav)
    ps, a, b = pauses(x)
    dur = len(x) / SR
    caps = L['caps']
    # caption boundaries: use detected pauses if they match, else proportional to text length
    if len(ps) >= len(caps) - 1 and len(caps) > 1:
        # pick the len(caps)-1 pauses closest to proportional estimates
        lens = np.array([len(c) for c in caps], float); cum = np.cumsum(lens)[:-1] / lens.sum()
        est = a + cum * (b - a); bounds = []
        pool = list(ps)
        for e in est:
            k = min(pool, key=lambda p: abs(p - e)); bounds.append(k); pool.remove(k)
        bounds = sorted(bounds)
    else:
        lens = np.array([len(c) for c in caps], float); cum = np.cumsum(lens)[:-1] / lens.sum()
        bounds = list(a + cum * (b - a))
    edges = [a] + bounds + [b]
    for i, c in enumerate(caps):
        tl['caps'].append({'t0': round(t + edges[i], 3), 't1': round(t + edges[i + 1], 3), 'text': c})
    for k, shot in L.get('shots', {}).items():  # key: caption index, '+s' = seconds after line start, 'e+s' = seconds after line end
        off = float(k[1:]) if k.startswith('+') else (dur + float(k[2:]) if k.startswith('e+') else (edges[int(k)] if int(k) > 0 else 0))
        tl['shots'].append({'t': round(t + off, 3), 'name': shot, 'line': n})
    tl['shots'].sort(key=lambda s: s['t'])
    if 'label' in L:
        lb = L['label']; tl['labels'].append({'t0': round(t + edges[lb['at']], 3), 't1': round(t + dur, 3), **{k: v2 for k, v2 in lb.items() if k != 'at'}})
    # lip-sync envelope: loudness of the FINAL processed line at 30 fps (0..1), so mouths open on real syllables after any tempo / FX
    hop = SR // 30; rms = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) if len(x[i:i + hop]) else 0 for i in range(0, len(x), hop)])
    ref = np.percentile(rms[rms > 0.005], 90) if (rms > 0.005).any() else 1
    env = [round(float(min(1, r / ref)), 2) for r in rms]
    tl['lines'].append({'t0': round(t, 3), 't1': round(t + dur, 3), 'voice': v, 'env': env})
    audio.append(x)
    gap = GAP + L.get('pause', 0)
    audio.append(np.zeros(int(gap * SR), np.float32))
    t += dur + gap
# hold captions until the next one starts (no flicker in short gaps)
for i in range(len(tl['caps']) - 1):
    nxt = tl['caps'][i + 1]['t0']
    if nxt - tl['caps'][i]['t1'] < 0.6: tl['caps'][i]['t1'] = nxt
tl['duration'] = round(t + 1.0, 3)
y = np.concatenate(audio + [np.zeros(int(1.0 * SR), np.float32)])
with wave.open(f'{VP}narration.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
json.dump(tl, open(f'{ROOT}/timeline' + ('_' + TAG if TAG else '') + '.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print('duration', tl['duration'], 'shots', len(tl['shots']), 'caps', len(tl['caps']))
for s in tl['shots']: print(s)
