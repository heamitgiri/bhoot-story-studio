"""Part 1 sound mix: voices + village beds + SFX -> out/part1_audio.wav (loudness -14 LUFS)."""
import json, subprocess, os, wave
import numpy as np
ROOT = os.path.dirname(os.path.abspath(__file__)); SR = 44100
TL = json.load(open(f'{ROOT}/timeline.json')); D = TL['duration']; N = int(D * SR)
def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
out = np.zeros((N, 2), np.float32)
def env(pts):
    t = np.arange(N) / SR; ts, gs = zip(*pts); return np.interp(t, ts, gs).astype(np.float32)[:, None]
CACHE = {}
def snd(name): return CACHE.setdefault(name, load(f'{ROOT}/sfx/{name}.mp3'))
def put(x, t0, gain=1.0):
    if isinstance(x, str): x = snd(x)
    a = int(t0 * SR); b = min(N, a + len(x)); out[a:b] += x[:b - a] * gain
def bed(name, curve):
    x = snd(name); reps = int(np.ceil(N / len(x))) + 1; out[:] += np.tile(x, (reps, 1))[:N] * env(curve)
sh = {}
for s in TL['shots']: sh.setdefault(s['name'], []).append(s['t'])
S = lambda n, i=0: sh[n][i]
BLK1, BLK2 = S('black', 0), S('black', 1) if len(sh['black']) > 1 else None
# black appears twice; timeline lists both under the same name
blacks = sh['black']; BLK1, BLK2 = blacks[0], blacks[-1]
LAL1, GW, GD, AD, GDU, KB, LW, END = S('hook_lalten'), S('gaon_wide'), S('gali_dark'), S('aangan_day'), S('gali_dusk'), S('kamra_bulb'), S('lalten_wide'), D
e = 0.15
bed('clock_tick', [(0, 0.45), (BLK1 - e, 0.45), (BLK1, 0), (KB - e, 0), (KB, 0.3), (S('clock_close'), 0.5), (S('maa_lalten'), 0.3), (BLK2 - e, 0.35), (BLK2, 0), (D, 0)])
bed('bulb_hum', [(0, 0.25), (BLK1 - 0.02, 0.25), (BLK1, 0), (KB - e, 0), (KB, 0.18), (BLK2 - 0.02, 0.2), (BLK2, 0), (D, 0)])
bed('night_amb', [(0, 0.18), (BLK1, 0.0), (LAL1, 0.2), (GW - e, 0.2), (GW, 0), (GD - e, 0), (GD, 0.45), (AD - e, 0.45), (AD, 0), (LW - 0.2, 0), (LW, 0.22), (END - 1, 0.22), (END, 0)])
bed('lantern_flicker', [(0, 0), (LAL1, 0), (LAL1 + 0.5, 0.35), (GW - e, 0.35), (GW, 0), (LW - 0.2, 0), (LW + 0.4, 0.35), (END, 0.35)])
bed('day_amb', [(0, 0), (GW - e, 0), (GW + 0.2, 0.5), (GD - e, 0.5), (GD, 0), (AD - e, 0), (AD + 0.3, 0.45), (S('dadi_grim'), 0.4), (S('dadi_grim') + 1, 0.18), (S('chhotu_tease'), 0.35), (GDU - e, 0.35), (GDU, 0), (D, 0)])
bed('chulha', [(0, 0), (S('maa_chulha') - e, 0), (S('maa_chulha') + 0.2, 0.55), (S('dadi_warn') - 0.3, 0.5), (S('dadi_warn'), 0), (D, 0)])
bed('dusk_amb', [(0, 0), (GDU - e, 0), (GDU + 0.3, 0.5), (S('meena_shiver'), 0.4), (S('meena_shiver') + 1, 0.2), (KB - 0.4, 0.3), (KB, 0), (D, 0)])
bed('drone', [(0, 0.25), (S('hook_gap'), 0.45), (GW - 0.1, 0.5), (GW + 0.2, 0), (S('dadi_grim'), 0), (S('dadi_grim') + 1, 0.3), (S('chhotu_tease'), 0.0), (S('meena_shiver'), 0.0), (S('meena_shiver') + 0.8, 0.35), (S('kamra_bulb'), 0.25), (LW, 0.4), (S('door_gap'), 0.55), (S('door_gap_close'), 0.7), (END - 1.5, 0.8), (END, 0)])
# single knock cut out of the generated take, placed exactly on the picture's knock jolts
k3 = snd('knock3'); knock = k3[int(0.40 * SR):int(0.70 * SR)].copy(); knock[-int(0.05 * SR):] *= np.linspace(1, 0, int(0.05 * SR))[:, None]
for name, offs, g in [('hook_door', [0.2, 0.78, 1.36], 1.0), ('door_knock', [0.35, 0.93, 1.51], 0.8), ('door_dark', [0.3, 0.95, 1.6], 1.1)]:
    for o in offs: put(knock, S(name) + o, g)
put('flicker', S('hook_bulb') + 0.25, 0.7); put('power_cut', BLK1 - 0.05, 1.0)
put('match', LAL1 + 0.05, 0.9)
put('sting', S('hook_gap') + 0.05, 0.45); put('heartbeat', S('hook_meena_eyes'), 0.8)
put('whoosh', GW - 0.3, 0.5)
put('kanche', S('chhotu_kanche') + 0.4, 0.6); put('kanche', S('chhotu_kanche') + 1.6, 0.5)
put('footsteps', GDU + 0.2, 0.45)
put('sting', S('meena_shiver') + 0.6, 0.4); put('heartbeat', S('bittu_throat') + 0.3, 0.6)
put('flicker', S('bulb_flicker') + 0.2, 0.8); put('power_cut', BLK2 - 0.05, 1.0)
put('heartbeat', S('family_freeze'), 0.7); put('heartbeat', S('meena_wait'), 0.9)
put('gasp', S('maa_horror') + 0.05, 0.6); put('sting', S('maa_horror'), 0.35)
put('hit', S('chhotu_terror'), 0.9); put('boom', S('trio_horror') + 0.3, 0.5)
duck = np.ones(N, np.float32)
for l in TL['lines']:
    if l['voice'] == 'sil': continue
    a, b = int((l['t0'] - 0.15) * SR), int((l['t1'] + 0.15) * SR); duck[max(0, a):b] = 0.55
k = int(0.12 * SR); duck = np.convolve(duck, np.ones(k) / k, mode='same').astype(np.float32); out *= duck[:, None]
vo = load(f'{ROOT}/vo/narration.wav'); n = min(N, len(vo)); out[:n] += vo[:n]
out /= max(1e-6, np.abs(out).max() / 0.95)
raw = f'{ROOT}/out/part1_raw.wav'
with wave.open(raw, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), f'{ROOT}/out/part1_audio.wav'], check=True)
print('mixed', D, 's')
