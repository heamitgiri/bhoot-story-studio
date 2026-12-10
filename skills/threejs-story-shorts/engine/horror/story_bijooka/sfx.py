"""Horror sound bed + SFX driven by timeline.json, narration ducked on top -> out/mix.wav"""
import json, wave, os, numpy as np
from scipy.signal import butter, lfilter

ROOT = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(f'{ROOT}/timeline.json'))
SR = 44100; DUR = TL['duration']; N = int(DUR * SR)
L = np.zeros(N); R = np.zeros(N); rng = np.random.default_rng(3)
shot = {}
for s in TL['shots']: shot.setdefault(s['name'], s['t'])
names = []; [names.append(s['name']) for s in TL['shots'] if not names or names[-1] != s['name']]
starts = []; prev = None
for s in TL['shots']:
    if s['name'] != prev: starts.append((s['name'], s['t'])); prev = s['name']
def span(name):
    for i, (n, t) in enumerate(starts):
        if n == name: return t, (starts[i + 1][1] if i + 1 < len(starts) else DUR)

def bp(x, lo, hi, o=2): b, a = butter(o, [lo / (SR / 2), hi / (SR / 2)], 'band'); return lfilter(b, a, x)
def lp(x, f, o=2): b, a = butter(o, f / (SR / 2), 'low'); return lfilter(b, a, x)
def hp(x, f, o=2): b, a = butter(o, f / (SR / 2), 'high'); return lfilter(b, a, x)
def noise(d): return rng.standard_normal(int(d * SR))
def tt(n): return np.arange(n) / SR
def put(x, t, g=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N or i + len(x) <= 0: return
    if i < 0: x = x[-i:]; i = 0
    x = x[:N - i]; l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    L[i:i + len(x)] += x * g * l * 1.41; R[i:i + len(x)] += x * g * r * 1.41
def fade(x, a=0.3, b=0.3):
    n = len(x); e = np.ones(n); na, nb = int(a * SR), int(b * SR)
    if na: e[:na] = np.linspace(0, 1, na)
    if nb: e[-nb:] = np.minimum(e[-nb:], np.linspace(1, 0, nb))
    return x * e
def reverb(x, decay=1.8, mix=0.35):
    n = int(decay * SR); ir = rng.standard_normal(n) * np.exp(-tt(n) * 5 / decay); ir = lp(ir, 3500)
    from scipy.signal import fftconvolve
    w = fftconvolve(x, ir)[:len(x) + n]; w /= np.max(np.abs(w)) + 1e-9
    w = np.pad(w, (0, len(x) + n - len(w))); y = np.concatenate([x, np.zeros(n)]); return (1 - mix) * y + mix * w * np.max(np.abs(x))

import subprocess
def load(name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{ROOT}/sfx/{name}.mp3', '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float64) / 32768
FXW = {k: load(k) for k in ('crickets', 'wind_crops', 'steps_crops', 'dogs_howl', 'knock', 'straw_rustle', 'run_dirt', 'charcoal', 'rooster', 'hit', 'riser', 'kids_laugh')}
def loop_to(x, d): n = int(d * SR); r = np.tile(x, n // len(x) + 1)[:n]; return r
DAY = ('bhola_day', 'field_day', 'dadi_shock', 'dadi_warn', 'bhola_laugh')
DAWN = ('scare_moved', 'scare_turned', 'villagers_field', 'bhola_scare', 'blink_close')
NIGHT = [n for n, _ in starts if n not in DAY and n not in DAWN]
t = tt(N)
# ---- dark drone bed (quiet on day shots) ----
drone = 0.5 * np.sin(2 * np.pi * 55 * t) + 0.3 * np.sin(2 * np.pi * 55.4 * t) + 0.25 * np.sin(2 * np.pi * 82.4 * t + np.sin(t * 0.3) * 2)
drone += 0.4 * lp(noise(DUR), 180) + 0.15 * np.sin(2 * np.pi * 110 * t) * (0.5 + 0.5 * np.sin(t * 0.21))
env = np.ones(N) * 0.5
for name in DAY:
    a, b = span(name); env[int(a * SR):int(b * SR)] = 0.1
env = lp(env, 2.0, 1)
put(drone * env, 0, 0.15)
# ---- ambience per shot ----
for name in NIGHT:
    a, b = span(name)
    if name in ('bhola_bed', 'window_scare'): put(fade(loop_to(FXW['crickets'], b - a), 0.2, 0.2), a, 0.18); continue
    put(fade(loop_to(FXW['crickets'], b - a), 0.15, 0.15), a, 0.32); put(fade(loop_to(FXW['wind_crops'], b - a), 0.15, 0.15), a, 0.3)
for name in DAY:
    a, b = span(name); put(fade(loop_to(FXW['wind_crops'], b - a), 0.2, 0.2), a, 0.12)
for name in DAWN:
    a, b = span(name); put(fade(loop_to(FXW['wind_crops'], b - a), 0.2, 0.2), a, 0.16)
a, _ = span('scare_moved'); put(FXW['rooster'], a + 0.1, 0.22, 0.5)
a, _ = span('villagers_field'); put(FXW['rooster'], a + 0.2, 0.15, -0.5)
# ---- music: sparse low piano (A minor), off on day shots ----
def piano(f, d=3.0):
    n = int(d * SR); x = tt(n); s = sum((1 / k ** 1.4) * np.sin(2 * np.pi * f * k * x) * np.exp(-x * (1.2 + k * 0.7)) for k in range(1, 7))
    return reverb(s * np.exp(-x * 0.4), 2.5, 0.4) * 0.25
A = 220.0; notes = [0, 3, 7, 3, 0, -2, 0, 3, 8, 7]
def in_day(x): return any(span(n)[0] <= x < span(n)[1] for n in DAY)
tn = 3.6; k = 0
while tn < DUR - 3:
    if not in_day(tn): put(piano(A / 2 * 2 ** (notes[k % len(notes)] / 12)), tn, 0.5, -0.2 + 0.4 * (k % 2))
    tn += 2.4; k += 1
a, b = span('bhola_day')
for i, nt in enumerate([7, 12, 10, 7, 12]): put(piano(A * 2 ** (nt / 12), 1.5), a + 0.1 + i * 0.3, 0.35)
# ---- scares ----
for name, g in (('scare_eyes', 0.8), ('window_scare', 0.9), ('hand_shoulder', 1.0)):
    a, _ = span(name); put(FXW['riser'], a - len(FXW['riser']) / SR, 0.35); put(FXW['hit'], a, g)
a, b = span('end_scare'); put(FXW['riser'], b - 4.2, 0.4); put(FXW['hit'], b - 1.3, 0.9)
a, b = span('blink_close'); put(FXW['hit'], a + 0.9, 0.35)
# ---- foley ----
a, _ = span('bhola_laugh'); put(FXW['kids_laugh'], a + 0.05, 0.3)
a, _ = span('paint_face'); put(FXW['charcoal'], a + 0.2, 0.45); put(FXW['charcoal'], a + 3.0, 0.35)
a, _ = span('night_field'); put(FXW['steps_crops'], a + 0.4, 0.6, 0.3)
a, _ = span('dogs'); put(FXW['dogs_howl'], a, 0.6, 0.2)
a, _ = span('bhola_bed'); put(FXW['knock'], a + 0.8, 0.8, 0.4)
a, _ = span('walk_lantern'); put(FXW['run_dirt'], a, 0.5)
a, _ = span('bhola_terror'); put(FXW['straw_rustle'], a + 0.1, 0.7, 0.5)
a, _ = span('hand_shoulder'); put(FXW['straw_rustle'], a, 0.5, 0.6)
# ---- heartbeat under tense shots ----
def beat():
    n = int(0.35 * SR); x = tt(n); return np.sin(2 * np.pi * (45 + 30 * np.exp(-x * 25)) * x) * np.exp(-x * 14)
for name, bpm in (('bhola_bed', 85), ('walk_lantern', 110), ('empty_pole', 120), ('bhola_terror', 135)):
    a, b = span(name); tb = a
    while tb < b: put(beat(), tb, 0.45); put(beat(), tb + 0.22, 0.3); tb += 60 / bpm

# ---- narration with ducking ----
with wave.open(f'{ROOT}/vo/narration.wav') as w:
    vo = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float64) / 32768
vo = vo[:N]; vo = np.pad(vo, (0, N - len(vo)))
venv = lp(np.abs(vo), 6, 1); venv = np.clip(venv / (venv.max() + 1e-9) * 6, 0, 1)
duck = 1 - 0.45 * venv
L *= duck; R *= duck
L += vo * 1.0; R += vo * 1.0
mix = np.stack([L, R], 1)
mix *= np.minimum(1, t / 0.3)[:, None] * np.clip((DUR - t) / 0.8, 0, 1)[:, None]
mix = np.tanh(mix * 1.1) / 1.1; mix /= np.abs(mix).max() * 1.02
with wave.open(f'{ROOT}/out/mix.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('mix ok', DUR)
