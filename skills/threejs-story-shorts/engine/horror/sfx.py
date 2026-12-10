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

# ---- dark drone bed (whole film, except warm day shots) ----
t = tt(N)
drone = 0.5 * np.sin(2 * np.pi * 55 * t) + 0.3 * np.sin(2 * np.pi * 55.4 * t) + 0.25 * np.sin(2 * np.pi * 82.4 * t + np.sin(t * 0.3) * 2)
drone += 0.4 * lp(noise(DUR), 180)
drone += 0.15 * np.sin(2 * np.pi * 110 * t) * (0.5 + 0.5 * np.sin(t * 0.21))
env = np.ones(N) * 0.5
for name in ('gauri', 'mohan_day'):
    a, b = span(name); i0, i1 = int(a * SR), int(b * SR); env[i0:i1] = 0.12
env = lp(env, 2.0, 1)  # smooth
put(drone * env, 0, 0.16)

# ---- night ambience: wind + crickets on night shots ----
wind = bp(noise(DUR), 150, 700); wind *= 0.6 + 0.4 * np.sin(t * 0.7) * np.sin(t * 0.23 + 1)
put(wind * env * 2, 0, 0.05)
def crickets(a, b, g=0.008):
    n = int((b - a) * SR); x = tt(n)
    s = np.sin(2 * np.pi * 4700 * x) * (np.sin(2 * np.pi * 30 * x) > 0.3) * (np.sin(2 * np.pi * 0.8 * x) > 0.1)
    put(fade(s, 0.3, 0.3), a, g, -0.5); put(fade(np.roll(s, 9000), 0.3, 0.3), a, g * 0.7, 0.5)
for name in ('village', 'well_night', 'mohan_bed', 'walk_lantern', 'well_mist', 'end_well'):
    a, b = span(name); crickets(a, b)

# ---- music: sparse low piano (A minor) ----
def piano(f, d=3.0):
    n = int(d * SR); x = tt(n); s = sum((1 / k ** 1.4) * np.sin(2 * np.pi * f * k * x) * np.exp(-x * (1.2 + k * 0.7)) for k in range(1, 7))
    return reverb(s * np.exp(-x * 0.4), 2.5, 0.4) * 0.25
A = 220.0; notes = [0, 3, 7, 3, 0, -2, 0, 3, 8, 7]
tn = 3.6; k = 0
while tn < DUR - 3:
    a, b = span('gauri'); c, d = span('mohan_day')
    if not (a <= tn < b or c <= tn < d):
        put(piano(A / 2 * 2 ** (notes[k % len(notes)] / 12)), tn, 0.5, -0.2 + 0.4 * (k % 2))
    tn += 2.4; k += 1
# warm music box for the flashback
a, b = span('gauri')
for i, nt in enumerate([12, 15, 19, 17, 15, 12, 10, 12]):
    put(piano(A * 2 ** (nt / 12), 2.0) * 0.8, a + 0.1 + i * 0.32, 0.45, 0.2)
# light day sting
a, b = span('mohan_day')
for i, nt in enumerate([7, 12, 10, 7]): put(piano(A * 2 ** (nt / 12), 1.5), a + 0.1 + i * 0.3, 0.4)

# ---- impacts / risers / scares ----
def hit(g=1.0):
    n = int(2.5 * SR); x = tt(n)
    s = np.sin(2 * np.pi * (40 + 60 * np.exp(-x * 8)) * x) * np.exp(-x * 2.2) + 0.5 * lp(noise(2.5), 400) * np.exp(-x * 4)
    s += 0.25 * hp(noise(2.5), 2500) * np.exp(-x * 9)
    return reverb(s, 2.0, 0.3) * g
def riser(d=1.5):
    n = int(d * SR); x = tt(n); f = 200 + 1600 * (x / d) ** 2
    s = bp(noise(d), 300, 6000) * (x / d) ** 2 + 0.3 * np.sin(2 * np.pi * np.cumsum(f) / SR) * (x / d) ** 3
    return s
def scream(d=1.2):
    n = int(d * SR); x = tt(n); f = 900 + 500 * np.sin(x * 18) * np.exp(-x) + 300 * x
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.6 * np.sin(2 * np.pi * np.cumsum(f * 1.51) / SR)
    s = bp(s + 0.4 * noise(d), 600, 5000) * np.exp(-x * 1.5) * np.minimum(1, x / 0.05)
    return reverb(s, 2.2, 0.45)
def whisper(d=1.0):
    return reverb(bp(noise(d), 1500, 7000) * np.abs(np.sin(tt(int(d * SR)) * 9)) ** 2, 1.5, 0.5)
for name, g in (('hook_ghost', 0.5), ('ghost_close', 0.35), ('pov_ghost', 0.5), ('ghost_eyes', 0.4)):
    a, _ = span(name); put(riser(1.0), a - 1.0, 0.1); put(hit(), a, g)
a, b = span('ghost_eyes'); put(scream(0.9), b - 0.55, 0.22)
a, b = span('end_ghost'); put(riser(1.6), b - 2.6, 0.12); put(hit(), b - 1.6, 0.6); put(scream(1.4), b - 1.6, 0.3)
a, b = span('well_mist'); put(whisper(b - a), a, 0.05, 0.6)
a, b = span('hook_mohan'); put(whisper(1.5), a + 0.3, 0.03, -0.6)

# ---- heartbeat under tense shots ----
def beat():
    n = int(0.35 * SR); x = tt(n); return np.sin(2 * np.pi * (45 + 30 * np.exp(-x * 25)) * x) * np.exp(-x * 14)
for name, bpm in (('mohan_listen', 80), ('walk_lantern', 90), ('look_down', 100), ('pov_water', 105), ('mohan_terror', 125)):
    a, b = span(name); tb = a
    while tb < b: put(beat(), tb, 0.45); put(beat(), tb + 0.22, 0.3); tb += 60 / bpm

# ---- foley ----
def splash():
    n = int(1.6 * SR); x = tt(n); s = lp(noise(1.6), 2500) * np.exp(-x * 4) + 0.5 * np.sin(2 * np.pi * 90 * x) * np.exp(-x * 9)
    return reverb(s, 1.8, 0.5)
a, _ = span('well_fall'); put(splash(), a + 0.9, 0.35)
def drip():
    n = int(0.5 * SR); x = tt(n); f = 1200 + 900 * np.exp(-x * 40); return reverb(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 25), 1.5, 0.6)
for name in ('water_dark', 'pov_water', 'pov_ghost', 'well_night', 'end_well'):
    a, b = span(name); td = a + 0.3
    while td < b: put(drip(), td, 0.12, rng.random() - 0.5); td += 0.9 + rng.random() * 0.8
def step():
    n = int(0.15 * SR); x = tt(n); return bp(noise(0.15), 200, 3000) * np.exp(-x * 30)
a, b = span('walk_lantern'); ts = a
while ts < b: put(step(), ts, 0.18, -0.2); ts += 0.31
def creak(d=0.9):
    n = int(d * SR); x = tt(n); f = 300 + 120 * np.sin(x * 7)
    return bp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5, 400, 3000) * np.minimum(1, x / 0.1) * np.exp(-x * 2)
a, _ = span('mother'); put(creak(), a, 0.07, 0.3)
a, _ = span('walk_lantern'); put(creak(0.6) * 0.5, a + 0.5, 0.03)
a, b = span('village'); n = int(1.2 * SR); x = tt(n); owl = np.sin(2 * np.pi * 380 * x) * (np.sin(np.pi * x / 0.45) * (x < 0.45) + 0.8 * np.sin(np.pi * (x - 0.6) / 0.5) * ((x > 0.6) & (x < 1.1)))
put(reverb(owl, 2.0, 0.5), a + 0.2, 0.06, 0.7)
a, b = span('well_dawn');
for i in range(4): n = int(0.18 * SR); x = tt(n); put(np.sin(2 * np.pi * (2600 + 900 * np.sin(x * 60)) * x) * np.exp(-x * 15), a + 0.3 + i * 0.5, 0.04, 0.6)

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
