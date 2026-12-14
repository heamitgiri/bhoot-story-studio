"""Mix VO dialogue WAV + optional timestamped SFX + ducked BGM -> -14 LUFS clean audio WAV.

Usage:
  python3 mix_audio.py timeline.json vo.wav out_audio.wav [--music music/suburban_quirky.mp3] [--sfx sfx_events.json]
"""
import argparse
import json
import os
import subprocess
import wave
import numpy as np

SR = 44100


def load_audio(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def mix_track(timeline_json, vo_wav, out_wav, music_path=None, sfx_json=None, bgm_level=0.22):
    tl = json.load(open(timeline_json, encoding="utf-8"))
    dur = float(tl["duration"])
    n = int(round(dur * SR))
    out = np.zeros((n, 2), np.float32)

    vo = load_audio(vo_wav)[:n]
    out[: len(vo)] += vo

    if music_path and os.path.exists(music_path):
        mus = load_audio(music_path)
        mus = np.tile(mus, (int(np.ceil(n / max(1, len(mus)))) + 1, 1))[:n]
        t = np.arange(n, dtype=np.float32) / SR
        g = np.full(n, bgm_level, np.float32)
        for line in tl.get("lines", []):
            if line.get("voice") == "sil":
                continue
            a = float(line["t0"]) - 0.18
            b = float(line["t1"]) + 0.25
            k = np.clip(np.minimum((t - a) / 0.18, (b - t) / 0.25), 0.0, 1.0)
            g = np.minimum(g, bgm_level - (bgm_level - 0.075) * k)
        g *= np.clip(t / 0.4, 0.0, 1.0) * np.clip((dur - t) / 1.2, 0.0, 1.0)
        out += mus * g[:, None]

    if sfx_json and os.path.exists(sfx_json):
        events = json.load(open(sfx_json, encoding="utf-8"))
        for ev in events:
            p = ev["file"]
            if not os.path.exists(p):
                continue
            s = load_audio(p) * float(ev.get("gain", 0.65))
            idx = max(0, int(round(float(ev["t"]) * SR)))
            if idx < n:
                chunk = min(len(s), n - idx)
                out[idx : idx + chunk] += s[:chunk]

    os.makedirs(os.path.dirname(os.path.abspath(out_wav)), exist_ok=True)
    pre_wav = out_wav.replace(".wav", "_pre.wav")
    with wave.open(pre_wav, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(out, -1.0, 1.0) * 32767).astype(np.int16).tobytes())

    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", pre_wav, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), out_wav],
        check=True,
    )
    if os.path.exists(pre_wav):
        os.remove(pre_wav)
    print(f"Mixed audio ({dur:.2f}s -> -14 LUFS): {out_wav}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("timeline")
    ap.add_argument("vo")
    ap.add_argument("out")
    ap.add_argument("--music", default=None)
    ap.add_argument("--sfx", default=None)
    args = ap.parse_args()
    mix_track(args.timeline, args.vo, args.out, music_path=args.music, sfx_json=args.sfx)
