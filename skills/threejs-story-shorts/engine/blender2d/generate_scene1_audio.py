"""Generate crisp US English comedy VO + 24fps lip-sync RMS envelope + mixed SFX/music for Scene 1."""

import json
import os
import subprocess
import sys
import wave
import numpy as np

THIS_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(THIS_DIR)
if ROOT_DIR not in sys.path:
    sys.path.append(ROOT_DIR)

import tts_us  # Reuse repo ai33.pro eleven_v3 TTS + STT QC + FX pipeline

OUT_DIR = os.path.join(THIS_DIR, "out")
VO_DIR = os.path.join(OUT_DIR, "scene1_vo")
FPS = 24
SR = 44100
GAP = 0.16

SCRIPT = {
    "voices": {
        "mom": "elevenlabs_EXAVITQu4vr4xnSDxMaL",
        "son": "elevenlabs_yl2ZDV1MzN4HbQJbMihG",
    },
    "fx": {
        "mom": tts_us.FX["mom"],
        "son": tts_us.FX["amu"],
    },
    "lines": [
        {
            "speaker": "mom",
            "tag": "angry",
            "en": "Wait a second... who ate my last glazed donut?!",
            "hinglish": "Wait a second... mera *LAST* glazed *DONUT* kisne khaya?!",
            "expr": "talk",
        },
        {
            "speaker": "son",
            "tag": "nervous",
            "en": "Mom, I swear! Maybe the dog broke into the kitchen!",
            "hinglish": "Mom kasam se! Shayad *DOG* kitchen me ghus gaya!",
            "expr": "talk",
        },
        {
            "speaker": "mom",
            "tag": "furious",
            "en": "We don't even have a dog, and you're still holding it!!",
            "hinglish": "Hamare paas *DOG* hi nahi hai... aur tu abhi bhi *PAKDE* khada hai!!",
            "expr": "shock",
        },
        {
            "speaker": "son",
            "tag": "cheeky",
            "en": "Okay fine... want the sprinkles back?",
            "hinglish": "Okay fine... upar ke *SPRINKLES* wapas chahiye?!",
            "expr": "talk",
        },
    ],
}


def main():
    os.makedirs(VO_DIR, exist_ok=True)
    tl = {"fps": FPS, "lines": [], "caps": []}
    audio = [np.zeros(int(0.25 * SR), np.float32)]
    t = 0.25

    for i, line in enumerate(SCRIPT["lines"]):
        spk = line["speaker"]
        mp3 = os.path.join(VO_DIR, f"s1_l{i:02d}.mp3")
        wav = os.path.join(VO_DIR, f"s1_l{i:02d}.wav")
        tts_us.make_line({"en": line["en"], "tag": line.get("tag")}, SCRIPT["voices"][spk], spk, mp3)
        subprocess.run([
            "ffmpeg", "-v", "error", "-y", "-i", mp3, "-af",
            SCRIPT["fx"][spk] + ",silenceremove=start_periods=1:start_threshold=-42dB:stop_periods=-1:stop_threshold=-42dB:stop_duration=0.25",
            "-ac", "1", "-ar", str(SR), wav
        ], check=True)

        x = tts_us.read_wav(wav)
        dur = len(x) / SR
        hop = SR // FPS
        rms = np.array([
            float(np.sqrt(np.mean(x[k:k + hop] ** 2))) if len(x[k:k + hop]) else 0.0
            for k in range(0, len(x), hop)
        ])
        ref = float(np.percentile(rms[rms > 0.005], 88)) if (rms > 0.005).any() else 1.0
        env = [round(min(1.0, r / max(1e-5, ref)), 2) for r in rms]

        f0 = int(round(t * FPS)) + 1
        f1 = int(round((t + dur) * FPS)) + 1
        tl["lines"].append({
            "i": i,
            "speaker": spk,
            "t0": round(t, 3),
            "t1": round(t + dur, 3),
            "f0": f0,
            "f1": f1,
            "en": line["en"],
            "hinglish": line["hinglish"],
            "env": env,
        })
        tl["caps"].append({
            "t0": round(t, 3),
            "t1": round(t + dur + 0.08, 3),
            "text": line["hinglish"],
            "speaker": spk,
        })
        audio.append(x)
        gap = GAP + (0.16 if i in (1, 2) else 0.06)
        audio.append(np.zeros(int(gap * SR), np.float32))
        t += dur + gap

    end_pad = 0.85
    total_dur = round(t + end_pad, 3)
    total_frames = int(round(total_dur * FPS))
    tl["duration"] = total_dur
    tl["total_frames"] = total_frames

    vo_wav = os.path.join(OUT_DIR, "scene1_vo.wav")
    y = np.concatenate(audio + [np.zeros(int(end_pad * SR), np.float32)])
    with wave.open(vo_wav, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())

    # Mix subtle comedy BG music + boing SFX on donut reveal / reaction
    music_mp3 = os.path.join(ROOT_DIR, "music", "us_comedy.mp3")
    boing_mp3 = os.path.join(ROOT_DIR, "sfx", "boing_pop.mp3")
    bell_mp3 = os.path.join(ROOT_DIR, "sfx", "diner_bell.mp3")
    mix_wav = os.path.join(OUT_DIR, "scene1_mix.wav")

    l2_t0 = tl["lines"][2]["t0"]
    l3_t0 = tl["lines"][3]["t0"]
    boing_ms = int(max(0, (l2_t0 - 0.05) * 1000))
    bell_ms = int(max(0, l3_t0 * 1000))

    cmd = [
        "ffmpeg", "-v", "error", "-y",
        "-i", vo_wav,
        "-stream_loop", "-1", "-i", music_mp3,
        "-i", boing_mp3,
        "-i", bell_mp3,
        "-filter_complex",
        f"[0:a]volume=1.15[vo];"
        f"[1:a]atrim=0:{total_dur:.3f},volume=0.14,afade=t=out:st={max(0, total_dur-0.7):.3f}:d=0.7[bg];"
        f"[2:a]adelay={boing_ms}|{boing_ms},volume=0.45[sfx1];"
        f"[3:a]adelay={bell_ms}|{bell_ms},volume=0.25[sfx2];"
        f"[vo][bg][sfx1][sfx2]amix=inputs=4:duration=first:normalize=0,acompressor=threshold=-16dB:ratio=2.2[out]",
        "-map", "[out]", "-ar", str(SR), "-ac", "1", mix_wav
    ]
    subprocess.run(cmd, check=True)

    tl_path = os.path.join(OUT_DIR, "scene1_timeline.json")
    json.dump(tl, open(tl_path, "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    print(f"Scene 1 audio ready: duration={total_dur}s ({total_frames} frames @ {FPS}fps)")
    for ln in tl["lines"]:
        print(f"  L{ln['i']} [{ln['speaker']}] {ln['t0']:.2f}s..{ln['t1']:.2f}s (Fr {ln['f0']}..{ln['f1']}): {ln['en']}")


if __name__ == "__main__":
    main()
