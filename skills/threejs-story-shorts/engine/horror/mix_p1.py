"""Part 1 sound mix: narration + wedding bed + SFX -> out/part1_audio.wav (then loudness -14 LUFS)."""
import json, subprocess, os
import numpy as np
ROOT = os.path.dirname(os.path.abspath(__file__)); SR = 44100
TL = json.load(open(f'{ROOT}/timeline.json')); D = TL['duration']; N = int(D * SR)
def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
out = np.zeros((N, 2), np.float32)
def env(pts):  # [(t, gain)] -> per-sample gain curve
    t = np.arange(N) / SR; ts, gs = zip(*pts); return np.interp(t, ts, gs).astype(np.float32)[:, None]
def put(name, t0, gain=1.0, loop_to=None):
    x = load(f'{ROOT}/sfx/{name}.mp3'); a = int(t0 * SR)
    if loop_to:
        n = int((loop_to - t0) * SR); reps = int(np.ceil(n / len(x))) + 1; x = np.tile(x, (reps, 1))[:n]
    b = min(N, a + len(x)); out[a:b] += x[:b - a] * gain
def bed(name, curve):
    x = load(f'{ROOT}/sfx/{name}.mp3'); reps = int(np.ceil(N / len(x))) + 1; x = np.tile(x, (reps, 1))[:N]; out[:] += x * env(curve)
sh = {s['name']: s['t'] for s in TL['shots']}
flashT = [l for l in TL['lines'] if l['voice'] == 'raju'][0]['t1'] + 0.25
HP, HS, A, S_, RC, PZ, RR, RA, EB = sh['hook_photo'], sh['hook_snap'], sh['haveli_high'], sh['stage_tripod'], sh['raju_call'], sh['photo_zoom'], sh['raju_react'], sh['raju_ask'], sh['empty_back']
RL = sh['raju_look']
bed('wedding_amb', [(0, 0.1), (A - 0.2, 0.1), (A + 0.3, 0.5), (S_, 0.42), (RC, 0.3), (PZ - 0.1, 0.3), (PZ + 0.3, 0.08), (RA, 0.16), (EB, 0.14), (EB + 0.8, 0.0), (D, 0)])
bed('dhol', [(0, 0), (A - 0.1, 0), (A + 0.4, 0.32), (RC - 0.3, 0.3), (RC + 0.3, 0.12), (flashT, 0.12), (PZ - 0.1, 0.1), (PZ + 0.2, 0.0), (D, 0)])
bed('fire', [(0, 0), (A, 0), (A + 0.3, 0.3), (S_ - 0.2, 0.3), (S_, 0), (D, 0)])
bed('drone', [(0, 0.25), (HS, 0.4), (A - 0.3, 0.3), (A + 0.1, 0.0), (PZ, 0.0), (PZ + 0.5, 0.35), (RA, 0.25), (EB, 0.35), (D - 1.0, 0.7), (D, 0.0)])
# hook: camera beeps as the face boxes lock, the red one on the ghost, then a snap zoom + boom
put('focus_beep', 0.3, 0.45); put('focus_beep', HP + 0.05, 0.35); put('focus_beep', HP + 0.75, 0.5)
put('zoom_whoosh', HS - 0.12, 0.55); put('boom', HS, 0.75); put('sting', HS + 0.25, 0.5)
put('focus_beep', flashT - 0.55, 0.5); put('shutter', flashT - 0.05, 0.9)
put('gasp', RL + 0.9, 0.55)  # raju sees the photo
put('focus_beep', PZ + 0.1, 0.35); put('focus_beep', PZ + 0.45, 0.45); put('zoom_whoosh', PZ + 0.45, 0.5)
put('heartbeat', RR, 0.8); put('sting', RR + 0.1, 0.5)  # reaction close-up
put('flicker', EB + 1.5, 0.7); put('boom', EB + 1.75, 0.55); put('sting', EB + 1.8, 0.45)
# duck the bed under every spoken line
duck = np.ones(N, np.float32)
for l in TL['lines']: a, b = int((l['t0'] - 0.15) * SR), int((l['t1'] + 0.15) * SR); duck[max(0, a):b] = 0.55
k = int(0.12 * SR); duck = np.convolve(duck, np.ones(k) / k, mode='same').astype(np.float32); out *= duck[:, None]
vo = load(f'{ROOT}/vo/narration.wav'); n = min(N, len(vo)); out[:n] += vo[:n] * 1.0
out /= max(1e-6, np.abs(out).max() / 0.95)
raw = f'{ROOT}/out/part1_raw.wav'
import wave
with wave.open(raw, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), f'{ROOT}/out/part1_audio.wav'], check=True)
print('mixed', D, 's')
