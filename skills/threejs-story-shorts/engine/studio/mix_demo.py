"""Demo mix: voices + region music (ducked under speech) -> out/demo_audio.wav, -14 LUFS."""
import json, subprocess, os, wave, sys
import numpy as np
ROOT = os.path.dirname(os.path.abspath(__file__)); SR = 44100
TAG = sys.argv[1] if len(sys.argv) > 1 else 'demo'; MUSIC = sys.argv[2] if len(sys.argv) > 2 else 'music/garhwal_wonder.mp3'
TL = json.load(open(f'{ROOT}/timeline_{TAG}.json', encoding='utf-8')); D = TL['duration']; N = int(D * SR)
def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
vo = load(f'{ROOT}/vo/{TAG}_narration.wav')[:N]; out = np.zeros((N, 2), np.float32); out[:len(vo)] += vo
mus = load(f'{ROOT}/{MUSIC}'); mus = np.tile(mus, (int(np.ceil(N / len(mus))) + 1, 1))[:N]
t = np.arange(N) / SR; g = np.full(N, 0.30, np.float32)
for l in TL['lines']:
    if l['voice'] == 'sil': continue
    a, b = l['t0'] - 0.25, l['t1'] + 0.35; k = np.clip(np.minimum((t - a) / 0.25, (b - t) / 0.35), 0, 1); g = np.minimum(g, 0.30 - 0.21 * k)
g *= np.clip(t / 1.5, 0, 1) * np.clip((D - t) / 2.0, 0, 1)
out += mus * g[:, None]
with wave.open(f'{ROOT}/out/{TAG}_pre.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(out, -1, 1) * 32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{ROOT}/out/{TAG}_pre.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', str(SR), f'{ROOT}/out/{TAG}_audio.wav'], check=True)
print('mixed', D)
