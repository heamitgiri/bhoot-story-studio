"""Music + SFX for 'Ek Diya' (52.5 s), synced to the shot timings in src/main.js."""
import numpy as np, wave, sys

SR = 44100
DUR = 52.5
N = int(SR * DUR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(7)
D4 = 293.66

def f(semi, base=D4): return base * 2 ** (semi / 12)

def put(sig, t, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N: return
    sig = sig[: N - i]
    l = np.cos((pan + 1) * np.pi / 4); r = np.sin((pan + 1) * np.pi / 4)
    L[i:i + len(sig)] += sig * gain * l * 1.41
    R[i:i + len(sig)] += sig * gain * r * 1.41

def env_ar(n, a, sr=SR):
    e = np.ones(n); na = max(1, int(a * sr)); e[:na] = np.linspace(0, 1, na); return e

def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR); y = np.empty_like(x); acc = 0.0
    # vectorised one-pole via lfilter-like recursion
    from scipy.signal import lfilter
    return lfilter([1 - a], [1, -a], x)

from scipy.signal import lfilter, butter
def bandpass(x, lo, hi, order=2):
    b, a = butter(order, [lo / (SR / 2), hi / (SR / 2)], btype='band'); return lfilter(b, a, x)
def highpass(x, fc, order=2):
    b, a = butter(order, fc / (SR / 2), btype='high'); return lfilter(b, a, x)
def lp(x, fc, order=2):
    b, a = butter(order, fc / (SR / 2), btype='low'); return lfilter(b, a, x)

# ---------------- instruments ----------------
def santoor(freq, dur=2.2, bright=1.0):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for k in range(1, 8):
        amp = (1 / k ** 1.25) * (bright if k > 2 else 1)
        dec = 2.2 + k * 1.1
        for det in (-0.0009, 0.0011):
            s += amp * np.sin(2 * np.pi * freq * k * (1 + det) * t + k) * np.exp(-dec * t)
    s *= env_ar(n, 0.002)
    s += 0.25 * highpass(rng.standard_normal(n), 3000) * np.exp(-t * 90)  # hammer tick
    return s * 0.18

def tanpura(freq, dur=3.2):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for k in range(1, 18):
        swell = np.clip(t / (0.15 + 0.04 * k), 0, 1)   # jawari: upper partials bloom late
        s += (1 / k) * swell * np.sin(2 * np.pi * freq * k * t + k * 0.7) * np.exp(-t * (0.6 + 0.12 * k))
    return s * env_ar(n, 0.01) * 0.12

def pad(freqs, dur, attack=1.2, release=1.5):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for fr in freqs:
        for det in (-0.004, 0.0, 0.005):
            for k in range(1, 9):
                s += (1 / k) * np.sin(2 * np.pi * fr * (1 + det) * k * t + rng.random() * 6.28)
    s = lp(s, 1400)
    e = np.minimum(np.clip(t / attack, 0, 1), np.clip((dur - t) / release, 0, 1))
    return s * e * 0.012

def bell(freq, dur=3.5):
    n = int(dur * SR); t = np.arange(n) / SR
    ratios = [1, 2.76, 5.4, 8.93, 1.5]; amps = [1, 0.5, 0.3, 0.15, 0.3]
    s = sum(a * np.sin(2 * np.pi * freq * r * t) * np.exp(-t * (1.2 + r * 0.6)) for r, a in zip(ratios, amps))
    return s * env_ar(n, 0.001) * 0.12

def drum(kind):
    n = int(0.45 * SR); t = np.arange(n) / SR
    if kind == 'dha':
        fr = 70 + 110 * np.exp(-t * 18)
        s = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.exp(-t * 7) + 0.3 * lp(rng.standard_normal(n), 900) * np.exp(-t * 30)
    else:
        s = 0.6 * np.sin(2 * np.pi * 420 * t) * np.exp(-t * 28) + 0.4 * bandpass(rng.standard_normal(n), 1500, 5000) * np.exp(-t * 45)
    return s * 0.35

def noise(dur): return rng.standard_normal(int(dur * SR))

# ---------------- music ----------------
def melody(start, step, notes, gain=1.0, base=D4, pan=0.15, dur=2.2, bright=1.0):
    for i, nt in enumerate(notes):
        if nt is None: continue
        put(santoor(f(nt, base), dur, bright), start + i * step, gain * (0.9 + 0.2 * rng.random()), pan + 0.2 * (rng.random() - 0.5))

# tanpura drone (Pa Sa Sa Sa) with section gains
def tanpura_gain(t):
    if t < 23: return 1.0
    if t < 31: return 0.75
    if t < 39: return 0.55
    return 1.0
t = 0.0; seq = [7 - 12, 0, 0, -12]; k = 0
while t < DUR - 1.5:
    put(tanpura(f(seq[k % 4], D4 / 2)), t, tanpura_gain(t), -0.3 + 0.6 * (k % 2))
    t += 0.8; k += 1

# S1 intro (0-5)
melody(0.9, 0.75, [12, 9, 7, None, 4, 7, 9], 0.8, dur=2.6)
put(pad([f(0, D4 / 2), f(7, D4 / 2), f(12, D4 / 2)], 12.5, 2.5, 2), 0.0, 1.0)
# S2-S3 warm (5-17)
A = [0, 2, 4, 7, 9, 7, 4, 2, 4, 7, 9, 12, 9, 7, 4, None]
B = [7, 9, 12, 14, 12, 9, 7, 9, 7, 4, 2, 4, 2, 0, None, None]
melody(5.0, 0.36, A + B, 1.0)
melody(5.0 + 32 * 0.36, 0.36, A[:10], 1.0)
put(pad([f(-5, D4 / 2), f(2, D4 / 2), f(7, D4 / 2)], 6, 1.5, 1.5), 12.0, 1.0)
for i in range(int((17 - 12) / 0.36)):  # light dholak for the walk
    tt = 12.0 + i * 0.36
    put(drum('dha' if i % 4 == 0 else 'ta'), tt, 0.7 if i % 4 == 0 else 0.35, -0.1)
# S4 market (17-23): thinner, questioning
melody(17.2, 0.72, [7, 4, 2, 4, None, 2, 0, -3], 0.8)
put(pad([f(-3, D4 / 2), f(2, D4 / 2), f(7, D4 / 2)], 6.0, 1.5, 0.3), 17.0, 0.8)
# crash at 23.0 -> sad (Bhairavi)
put(pad([f(0, D4 / 4), f(3, D4 / 2), f(7, D4 / 2)], 8.5, 1.8, 2.0), 23.6, 1.0)
melody(24.2, 1.15, [8, 7, 5, 3, 1, 0], 0.65, dur=3.0, bright=0.6)
# S5 lighting the diya (29.45): shimmer
melody(29.45, 0.09, [0, 3, 7, 12, 15, 19], 0.5, dur=2.5)
put(bell(f(12)), 28.9, 0.8, 0.3)
# S6 night (31-39)
put(pad([f(0, D4 / 4), f(3, D4 / 2), f(8, D4 / 2)], 6.0, 2.0, 1.5), 31.0, 0.8)
melody(31.6, 1.35, [7, 8, 7, 5], 0.55, dur=3.0, bright=0.6)
# diya handed over (36.2) -> warm major
put(pad([f(-5, D4 / 2), f(2, D4 / 2), f(7, D4 / 2), f(11, D4 / 2)], 4.5, 1.5, 1.2), 36.0, 1.0)
melody(36.2, 0.6, [0, 4, 7, 9, 7, None, 4, 7, 9, 12, 9, None, 7, 9, 12, 14], 0.85)
put(pad([f(-3, D4 / 2), f(4, D4 / 2), f(9, D4 / 2)], 4.0, 1.0, 1.0), 40.2, 1.0)
# S8 festive (44-52.5)
put(pad([f(0, D4 / 2), f(4, D4 / 2), f(7, D4 / 2), f(12, D4 / 2)], 8.5, 0.6, 2.5), 44.0, 1.3)
F1 = [12, 14, 16, 19, 16, 14, 12, 9, 12, 14, 12, 9, 7, 9, 7, 4]
melody(44.0, 0.24, F1 + F1[::-1] + [0], 0.9, base=D4)
for i in range(int((50.0 - 44.0) / 0.24)):
    tt = 44.0 + i * 0.24; pat = ['dha', 'ta', 'ta', 'dha', 'ta', 'dha', 'ta', 'ta'][i % 8]
    put(drum(pat), tt, 0.8 if pat == 'dha' else 0.4, 0.1)
for tt in (44.0, 46.0, 48.0, 50.0): put(bell(f(24) if tt != 50 else f(12)), tt, 0.6, -0.4)
melody(50.0, 0.0, [0], 1.0, dur=3); melody(50.0, 0.0, [7], 0.8, dur=3); melody(50.0, 0.0, [12], 0.8, dur=3)

# ---------------- SFX ----------------
def wind(start, dur, gain):
    x = bandpass(noise(dur), 200, 900); tt = np.arange(len(x)) / SR
    x *= 0.6 + 0.4 * np.sin(tt * 0.9) * np.sin(tt * 0.37 + 1)
    e = np.minimum(np.clip(tt / 1.0, 0, 1), np.clip((dur - tt) / 1.0, 0, 1))
    put(x * e, start, gain)
wind(0, 5.2, 0.05)
for i in range(14):  # camel bells
    put(bell(f(24 + (i % 3) * 2), 1.0) * 0.4, 0.4 + i * 0.33 + 0.05 * rng.random(), 0.5, 0.4)
# S2 wheel whir + claps
x = lp(noise(7.0), 300); tt = np.arange(len(x)) / SR; x *= 0.6 + 0.4 * np.sin(2 * np.pi * 1.1 * tt)
put(x * np.minimum(np.clip(tt / 0.5, 0, 1), np.clip((7 - tt) / 0.5, 0, 1)), 5.0, 0.08)
for k in range(6):
    c = bandpass(noise(0.08), 800, 4000) * np.exp(-np.arange(int(0.08 * SR)) / SR * 60)
    put(c, 10.0 + k * 0.286, 0.25, 0.4)
def step(gain=0.2, pan=0.0):
    n = int(0.12 * SR); tt = np.arange(n) / SR
    return lp(noise(0.12), 500) * np.exp(-tt * 35) * gain
# S3 child steps (walk freq 1.25 Hz -> 2.5 steps/s)
for k in range(int(5 * 2.5)): put(step(0.35), 12.0 + k / 2.5, 1.0, 0.0)
# S4 market murmur
x = bandpass(noise(10.0), 300, 2500); tt = np.arange(len(x)) / SR
x *= 0.5 + 0.5 * np.abs(np.sin(tt * 5.3) * np.sin(tt * 2.1 + 0.4))
put(x * np.minimum(np.clip(tt / 0.6, 0, 1), np.clip((6.4 - tt) / 1.5, 0.25, 1)), 17.0, 0.025)
for k in range(10): put(step(0.25), 17.3 + k * 0.5, 1.0, -0.3)
# kick whoosh + ceramic crash
w = bandpass(noise(0.3), 400, 3000); put(w * np.sin(np.linspace(0, np.pi, len(w))), 22.85, 0.12)
def shatter(gain):
    n = int(0.6 * SR); tt = np.arange(n) / SR; s = highpass(noise(0.6), 1800) * np.exp(-tt * 14)
    for _ in range(5):
        fr = 1800 + rng.random() * 3500; s += 0.4 * np.sin(2 * np.pi * fr * tt) * np.exp(-tt * (20 + rng.random() * 30))
    return s * gain
put(drum('dha') * 1.5, 23.05, 1.0)
for d in (0.38, 0.45, 0.52, 0.6, 0.66): put(shatter(0.22), 23.05 + d, 1.0, rng.random() - 0.5)
# S5 dusk: steps, flame whoosh at 29.45
for k in range(5): put(step(0.25), 27.1 + k * 0.55, 1.0)
for k in range(3): put(step(0.25), 30.0 + k * 0.55, 1.0)
fl = bandpass(noise(0.5), 300, 2000); put(fl * np.exp(-np.arange(len(fl)) / SR * 6) * np.clip(np.arange(len(fl)) / SR / 0.05, 0, 1), 29.45, 0.18)
# S6-S7 night: crickets
def crickets(start, dur, gain):
    n = int(dur * SR); tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * 4600 * tt) * (np.sin(2 * np.pi * 28 * tt) > 0.3) * (np.sin(2 * np.pi * 0.9 * tt) > 0.2)
    s2 = np.sin(2 * np.pi * 5200 * tt) * (np.sin(2 * np.pi * 32 * tt + 1) > 0.4) * (np.sin(2 * np.pi * 0.7 * tt + 2) > 0.4)
    e = np.minimum(np.clip(tt / 0.8, 0, 1), np.clip((dur - tt) / 0.8, 0, 1))
    put(s * e, start, gain, -0.6); put(s2 * e, start, gain * 0.8, 0.6)
crickets(31.0, 13.0, 0.015)
for k in range(6): put(step(0.3), 31.0 + k * 0.42, 1.0, -0.3)
# torch crackle 39-44 + Seth steps
for _ in range(90):
    tt0 = 39.0 + rng.random() * 5.0; n = int(0.03 * SR)
    put(highpass(noise(0.03), 2000) * np.exp(-np.arange(n) / SR * 120), tt0, 0.08 * rng.random(), 0.4)
x = lp(noise(5.0), 600); put(x * 0.5, 39.0, 0.03, 0.4)
for k in range(4): put(step(0.4), 39.1 + k * 0.45, 1.0, 0.5)
# fireworks (S8 bursts at 44 + [1.2, 2.4, 3.6, 5.0, 6.2])
for i, b in enumerate([1.2, 2.4, 3.6, 5.0, 6.2]):
    t0 = 44.0 + b
    wh = np.sin(2 * np.pi * np.cumsum(np.linspace(1800, 900, int(0.5 * SR))) / SR) * np.linspace(0.2, 1, int(0.5 * SR))
    put(wh * 0.04, t0 - 0.5, 1.0, (i % 2) - 0.5)
    n = int(1.2 * SR); tt = np.arange(n) / SR
    boom = lp(noise(1.2), 300) * np.exp(-tt * 5) + np.sin(2 * np.pi * 55 * tt) * np.exp(-tt * 6)
    put(boom * 0.35, t0, 1.0, (i % 2) - 0.5)
    for _ in range(25):
        c = int(0.02 * SR); put(highpass(noise(0.02), 3000) * np.exp(-np.arange(c) / SR * 150), t0 + 0.15 + rng.random() * 1.2, 0.06, rng.random() * 2 - 1)
crickets(44.0, 8.5, 0.006)

# ---------------- master ----------------
mix = np.stack([L, R], 1)
mix = np.tanh(mix * 1.2) / 1.2
tt = np.arange(N) / SR
mix *= np.clip(tt / 0.5, 0, 1)[:, None] * np.clip((DUR - tt) / 1.2, 0, 1)[:, None]
mix /= np.max(np.abs(mix)) * 1.05
out = sys.argv[1] if len(sys.argv) > 1 else 'out/audio_raw.wav'
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype(np.int16).tobytes())
print('wrote', out)
