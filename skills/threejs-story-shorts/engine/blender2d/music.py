"""Generate instrumental US Comedy background music via ai33.pro, cached in music/<scene>_<mood>.mp3."""
import json
import os
import sys
import time
import urllib.error
import urllib.request

API = "https://api.ai33.pro"
UA = {"User-Agent": "Mozilla/5.0"}

SCENE_STYLE = {
    "suburban": "Light cheerful American sitcom pizzicato strings, upright bass, playful marimba",
    "diner": "Jaunty acoustic guitar, brushed snare groove, warm saxophone comedy underscore",
    "office": "Bouncy dry marimba, quirky bassoon, light woodblock office comedy groove",
    "chase": "Fast frantic cartoon jazz chase, snappy brass stabs, energetic snare, upright bass",
    "awkward": "Playful tiptoe pizzicato strings, goofy tuba bassline, curious clarinet pauses",
}

MOOD = {
    "quirky": "bouncy lighthearted cartoon comedy underscore, medium pace, sparse playful beats, no vocals",
    "sneaky": "mischievous tiptoe tension underscore, pizzicato pluck, comic suspense, no vocals",
    "chaos": "fast energetic slapstick comedy buildup, crisp rhythmic groove, no vocals",
    "warm": "sweet upbeat family sitcom background bed, gentle acoustic feel, no vocals",
}


def _key():
    return open(os.path.expanduser("~/.ai33_key"), encoding="utf-8").read().strip()


def _req(url, key, data=None):
    h = {"xi-api-key": key, "Content-Type": "application/json", **UA}
    for i in range(6):
        try:
            return json.load(urllib.request.urlopen(urllib.request.Request(url, data, h)))
        except urllib.error.HTTPError as e:
            if e.code != 429 or i == 5:
                raise SystemExit(f"ai33 HTTP {e.code}: {e.read()[:300]}")
            time.sleep(5 * (i + 1))


def make(scene="suburban", mood="quirky", out_dir="music"):
    if scene not in SCENE_STYLE or mood not in MOOD:
        raise ValueError(f"Choose scene in {sorted(SCENE_STYLE)} and mood in {sorted(MOOD)}")
    os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, f"{scene}_{mood}.mp3")
    if os.path.exists(out):
        print("cached", out)
        return out
    key = _key()
    prompt = f"{SCENE_STYLE[scene]}. {MOOD[mood]}"[:500]
    r = _req(
        API + "/v1s/task/music-generation",
        key,
        json.dumps({"create_mode": "simple", "gpt_description_prompt": prompt, "make_instrumental": True}).encode(),
    )
    tid = r["task_id"]
    print("music task", tid, "credits left", r.get("ec_remain_credits"))
    st = {"status": "error"}
    for _ in range(240):
        time.sleep(5)
        st = _req(f"{API}/v1/task/{tid}", key)
        if st["status"] == "done":
            break
        if st["status"] == "error":
            raise SystemExit(f"music error: {st.get('error_message')}")
    urls = st["metadata"].get("all_audio_urls") or [st["metadata"]["audio_url"]]
    for k, u in enumerate(urls):
        p = out if k == 0 else out.replace(".mp3", f"_t{k}.mp3")
        with open(p, "wb") as f:
            f.write(urllib.request.urlopen(urllib.request.Request(u, headers=UA)).read())
        print("saved", p)
    return out


if __name__ == "__main__":
    if "--list" in sys.argv:
        print("scenes:", ", ".join(sorted(SCENE_STYLE)), "\nmoods:", ", ".join(sorted(MOOD)))
    else:
        make(sys.argv[1] if len(sys.argv) > 1 else "suburban", sys.argv[2] if len(sys.argv) > 2 else "quirky")
