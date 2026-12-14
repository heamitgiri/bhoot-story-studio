"""Generate US Comedy cartoon SFX via ai33.pro (ElevenLabs eleven_text_to_sound_v3), cached in sfx/<name>.mp3."""
import json
import os
import sys
import time
import urllib.request

API = "https://api.ai33.pro"
UA = {"User-Agent": "Mozilla/5.0"}
ROOT = os.path.dirname(os.path.abspath(__file__))

FX = {
    "living_amb": ("Quiet suburban American living room room tone, subtle fridge hum far away, warm indoor air", 12, True),
    "dining_amb": ("Cosy family restaurant cafe interior ambience, soft distant plate clinks and low murmur, no vocals", 12, True),
    "street_amb": ("Suburban US neighborhood daytime ambience, distant cars passing and birds, calm", 12, True),
    "pop": ("Crisp cartoon pop sound effect, shirt button snapping off cleanly, short and punchy", 1.0, False),
    "boing": ("Classic bouncy cartoon comic spring boing sound effect, short", 1.2, False),
    "record_scratch": ("Sharp turntable record scratch freeze frame comedic pause sound effect, short", 1.0, False),
    "rimshot": ("Short punchy comedic ba-dum-tss snare and cymbal rimshot", 1.5, False),
    "whoosh": ("Fast snappy cartoon whoosh whip transition sound effect, short", 0.8, False),
    "chair_creak": ("Old wooden chair groaning and creaking under heavy weight, comedic build up", 1.8, False),
    "crash_thud": ("Wooden chair breaking apart and heavy comedic body thud on floor", 1.6, False),
    "door_slam": ("Solid indoor wooden door slamming shut hard, single hit", 1.2, False),
    "gasp": ("Comic shocked vocal inhale gasp, clean single breath", 0.9, False),
    "suspense_sting": ("Short quirky pizzicato double-take comedy sting, playful tension", 1.5, False),
    "plate_clatter": ("Fork tapping a ceramic plate and light silverware clink", 1.2, False),
}


def _key():
    return open(os.path.expanduser("~/.ai33_key"), encoding="utf-8").read().strip()


def _req(url, key, data=None, headers=None):
    h = {"xi-api-key": key, **UA, **(headers or {})}
    return json.load(urllib.request.urlopen(urllib.request.Request(url, data, h)))


def make_sfx(names=None, out_dir=None):
    key = _key()
    sfx_dir = out_dir or os.path.join(ROOT, "sfx")
    os.makedirs(sfx_dir, exist_ok=True)
    targets = names or list(FX.keys())
    for name in targets:
        if name not in FX:
            raise ValueError(f"Unknown SFX preset '{name}'. Available: {sorted(FX)}")
        out = os.path.join(sfx_dir, f"{name}.mp3")
        if os.path.exists(out):
            continue
        text, dur, loop = FX[name]
        body = json.dumps({
            "text": text,
            "duration_seconds": dur,
            "prompt_influence": 0.45,
            "loop": loop,
            "model_id": "eleven_text_to_sound_v3",
        }).encode()
        tid = _req(API + "/v1/task/sound-effect", key, body, {"Content-Type": "application/json"})["task_id"]
        st = {"status": "error"}
        for _ in range(120):
            time.sleep(2)
            st = _req(f"{API}/v1/task/{tid}", key)
            if st["status"] in ("done", "error"):
                break
        if st["status"] != "done":
            raise RuntimeError(f"SFX failed ({name}): {st.get('error_message')}")
        md = st["metadata"]
        url = md.get("output_uri") or md.get("audio_url")
        with open(out, "wb") as f:
            f.write(urllib.request.urlopen(urllib.request.Request(url, headers=UA)).read())
        print("got sfx:", name, "cost:", st.get("credit_cost"))


if __name__ == "__main__":
    if "--list" in sys.argv:
        print("Presets:", ", ".join(sorted(FX)))
    else:
        make_sfx(sys.argv[1:] or None)
