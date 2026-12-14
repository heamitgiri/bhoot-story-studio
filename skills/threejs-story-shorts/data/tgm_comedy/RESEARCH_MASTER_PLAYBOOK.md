# Viral Comedy Production Playbook (Measured Across 13 Reference Videos)

Saare 5 engineering research points (`Audio`, `Cut Rhythm`, `Captions`, `Lip-Sync/Eyes`, `0.0s Hooks & Titles`) across 13 `@TGMCARTOON` videos (`D1tXWcWefLQ` + 6 viral Shorts + 6 long/landscape videos) ke exact measured targets below hain:

---

## 1. Audio, Voice Pacing & SFX Target (`research_1_audio.json`)
- **Loudness & Mastering:** Mean `-15.0` to `-16.2 dB` (`0.0 dB` normalized limiter ceiling) on 9:16 Shorts (`vs -23.8 dB` on older 16:9).
- **Silence & Beat Timing (`<-34 dB`):** Viral Shorts me total dead air sirf **`1.4%–5.1%`** hoti hai. Inter-line comedic pause **`0.16s–0.26s`** par lock rakho (`0.20s` sweet spot) — zero awkward `1s+` dead gaps!
- **Pitch Separation (`F0`):**
  - Mom / Hyper Kid: median **`~246–262 Hz`** (`200–333 Hz` expressive dynamic spikes).
  - Male Dad / Doctor / Old Cop: lower **`140–208 Hz`** (`p25`) pitch contrast taaki bina visuals dekhe speakers alag pehchan me aayein.
- **SFX Density:** Pose snaps, insults aur punchlines par sharp bass/impact SFX hits (`RESEARCH_1_AUDIO_TIMING.jpg`).

---

## 2. Cut Rhythm & Retention Target (`research_2_cuts.json`)
- **Opening Hook (`0–5s`):** Viral Shorts me pehle 5 seconds ke andar **`3 to 5 camera cuts`** (`7BOvi_wFaB0`: 5 cuts, `9wd_BvcV_bg`: 5 cuts, `Jt3QlF8ka-I`: 4 cuts, `PxzGG2WAF_4`: 5 cuts).
- **Shot Speed (`cuts/min`):** Top Shorts average **`35 to 72 cuts/min`**, median shot length **`0.75s to 1.44s`**, aur single shot hold rarely **`> 2.5s–3.5s`**. (Older slow `16:9` was `7.5–12.5 cuts/min` / `28s` max!).
- **Cut Grammar Sequence:** `Wide Establish (0.8s) -> Speaker Medium (1.1s) -> Exaggerated Body Insert (0.7s) -> Silent Reaction Cutaway (0.8s)`.

---

## 3. Caption Typography, Highlights & Safe Zones (`research_3_captions.json`)
- **9:16 Safe Zone (`Y` height):** Captions cleanly centered around **`76%–81%` of frame height** (`~250px–360px` above bottom edge at `1080x1920`) — safely ABOVE Shorts/Reels UI buttons and BELOW faces.
- **Visual Style:** **ALL CAPS**, thick condensed sans-serif, pure crisp white **`#FFFFFF`** + heavy black outline/shadow, **`2–4 words` per pop-on chunk**.
- **Color Highlight Rule:** 1 active/punch word per chunk pops in **Cyan-Blue (`#7FDFFF` / `#97DCE6`)** or bright contrasting yellow/gold (hamare Shorts me `#E83030` red ya `#7FDFFF` cyan accent).

---

## 4. 24fps Lip-Sync & Silent-Listener Micro-Acting (`research_4_lipsync.json`)
- **Mouth Cadence (`24fps`):** Speaking segments hold/swap crisp Preston-Blair mouth shapes roughly **every 2 frames (`on 2s`, `~12–19 swaps/sec` on fast speech)** — tongue tip + upper white teeth flash clearly on open vowels (`F18->F20->F22` Mom).
- **Blink Speed:** Fast **2-frame (`0.08s`) snappy blinks** (`F10->F12` Baby).
- **Silent Partner Acting (`NO STATUES!`):** Jab ek character bol raha ho, silent partner ya listener **continuously subtly move karta hai** — slow smooth head tilt + eye-pupil glance (`Dad F08->F16`), `chin-hold`, `chest-clutch`, ya `35° kid neck-crane look-up`.

---

## 5. `0.00s` First-Frame Scroll-Stopper & Title Formula (`research_5_hooks_titles.json`)
- **Zero Fade-From-Black on Frame 1:** Old `16:9` (`qmW_iAlD208`, `Jub8i1P3Yvc`) start on pure black `0.00s`. ALL viral vertical Shorts start at **`t = 0.00s`** directly on the **weirdest silhouette / immediate confrontation** (`Giant-Chest Pink Lady`, `Mustache Newborn Baby`, `Grandma-Faced Kid`, `Fat Belly Cop w/ Handcuffs`, `Red Horned Devil under HELL sign`).
- **Title Curiosity Pattern (`6–10 words + 😂💀`):**
  - `[Weird Visual / Confident Entry] + [Consequence Cliffhanger without spoiling punchline]`
  - Examples: `"When kids look like grandparents 😂💀"`, `"She came for a makeover and left with emotional damage! 😂💀"`, `"She walked in confident, big mistake 😂💀"`.

---

## 6. Mandatory Garment-Failure & Costume-Stress Audit (Before Coding Any Exaggerated Character)
Kabhi bhi funny oversized/tiny character (`Fat Dad`, `Potbelly Cop`, `Huge Chest`, `Hulk Arms`, `Tall/Lanky`) ke upar **smooth flat kapde mat draw karo**! Har exaggeration par pehle check karo ki **kapde mechanically kaise phat/khinch rahe hain**:
- **Fat Belly Button-Down Shirt (`comedyPhysicsQC` enforced):**
  - Collared half-shirt `2` separate Left/Right panels me draw ho jo Buttons `1, 2, 3` par pinch kare aur **beech me vertical diamond/almond bare-skin gaps** khole;
  - Buttons `2` & `3` se bahar ki taraf **radial starburst strain wrinkles**;
  - Button `3` ke neeche shirt ke flaps **wide open split** hokar curved placket strip + **popped unbuttoned 4th button** + belt ke upar latakta bare belly dikhaye;
  - Macro zoom inserts (`buckle_pop` etc.) par bhi exact same strained placket/diamond skin gap match hona zaroori hai (`1:1` continuity).

- **Seated Chair-Contact Lock (`seatContactQC` / Rule `4z-z`):**
  - Jab bhi koi character chair par baitha ho (`posture: 'sit'`), thighs & glutes ke neeche ka edge **seedha flat horizontal seat plane** par baitha hona chahiye (`zero upward butt slant`), aur chair seat/backrest `measureSeatedBounds()` se automatically exact `actorSeatBotY` & `actorBackX` par flush lock ho taaki character kabhi hawa me tairta na dikhe!
