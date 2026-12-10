# Bhoot Story Studio (Windows PC + Antigravity IDE)

Ek folder, ek plugin. Ye Windows PC par Antigravity IDE me (aur Gemini CLI / Mac / Linux par bhi) Indian bhoot ki kahani aur gaon ki kahani wale videos banata hai: three.js ink-style characters, chalne-ghoomne wala motion engine, chalta hua background (battakh, paani, panchhi, dhuaan), Hindi awaaz (ai33.pro) aur Hinglish captions.

## 1. Setup (sirf ek baar, har naye PC par)
1. Ye zip kahin bhi extract karo, jaise `D:\bhoot-story-studio`.
2. **`SETUP-WINDOWS.bat` par double-click karo.** Ye apne aap ye sab karta hai:
   - winget se **Node.js LTS, Python 3.12, FFmpeg, Google Chrome** install karta hai (jo pehle se hai use chhod deta hai)
   - Python ki libraries **numpy, pillow** install karta hai, aur Hindi text ke liye `PYTHONUTF8=1` set karta hai
   - engine ke liye `npm install` chalata hai, aur caption ka free font (Poppins Black) download karta hai
   - **ai33.pro API key** poochta hai. Type karte waqt key dikhti nahi, aur sirf `%USERPROFILE%\.ai33_key` me save hoti hai jise sirf aapka Windows user padh sakta hai
   - ek test frame render karke dikhata hai ki sab chal raha hai
3. Agar koi tool install hone ke baad message aaye ki "PATH par nahi mila", to window band karke `SETUP-WINDOWS.bat` dobara chalao.
4. Agar winget nahi mila, to Microsoft Store se "App Installer" install karo.

> Key kabhi bhi Antigravity ke chat me paste mat karna. Agent ko key ki zaroorat nahi padti; scripts file se khud padh lete hain.

## 1B. Team Auto-Update via GitHub + Antigravity Chat Box
- **Owner (Mac):** Plugin update karne ke baad bas `bash work/publish_plugin.sh "update message"` chalayein (`GitHub` par push ho jayega).
- **Employees (Antigravity Chat Box se sab automatic):**
  1. **Day-1 First Setup (Ek Baar):** Naya employee Antigravity chat mein `https://github.com/heamitgiri/bhoot-story-studio.git` clone karke `INSTALL-ANTIGRAVITY-PLUGIN.bat` + `SETUP-WINDOWS.bat` + pehla video project banwayega (`studio-setup`).
  2. **Roz Update Lene Ke Liye:** Jab bhi owner bole *"update aa gaya hai"*, employee Antigravity chat box mein bas likhega: **`git se plugin update le lo`** (`studio-update` skill khud `git pull` + plugin refresh + optional project engine sync kar degi, bina `.ai33_key` ya `node_modules` ko chhede!).

## 2. Antigravity me chalana
1. Antigravity kholo -> **Open Folder** -> ye `bhoot-story-studio` folder chuno.
2. Agent chat me likho:
   - `/setup` - check karta hai ki sab installed hai aur ek test frame banata hai
   - `/demo` - 27 second ka Bengal gaon wala demo video (motion engine aur chalta background)
   - `/naya-video` - poora flow: 10 story ideas -> aap ek chuno -> character sheet (aapki approval) -> poori story (approval) -> environment sheets (approval) -> awaaz -> scenes -> QC -> final video
   - `/qc` - kisi bhi video ka poora zoom QC
3. Saare videos `videos\<naam>\` me bante hain.

## 3. Folder me kya hai
| path | kaam |
|---|---|
| `SETUP-WINDOWS.bat`, `setup\setup.ps1` | Windows ka installer (Mac/Linux ke liye: `setup/setup.sh`) |
| `.agents\skills\threejs-story-shorts\` | skill: `SKILL.md` (chhota naksha), `references\full-skill.md` (saare niyam aur QC), `engine\studio\` (render engine), `scripts\` (naya project, freshness gate) |
| `.agents\rules\studio-rules.md` | hamesha lagu rehne wale niyam (key ki suraksha, Hinglish, QC) |
| `.agents\workflows\` | `/setup`, `/demo`, `/naya-video`, `/qc` |
| `AGENTS.md`, `GEMINI.md` | agent ke liye guide (Antigravity / Gemini CLI) |
| `videos\` | aapke video projects |

## 4. Purana Antigravity version
Agar skills ya workflows nahi dikhte, to purane version shayad `.agent\` folder dhoondhte hain. Tab `.agents` folder ki ek copy `.agent` naam se bana do.

## 5. Gemini CLI ya Claude Code me
Gemini CLI: `.agents\skills\threejs-story-shorts` folder ko `~/.gemini/skills/` me copy karo. Claude Code: same folder ko `~/.claude/skills/` me copy karo, aur `SKILL.md` ki jagah `references/full-skill.md` ka naam `SKILL.md` kar do.

## Windows pe dikkat aaye to
1. Zip ko pehle **Extract All** karo; zip ke andar se `.bat` mat chalao. Folder chhote path pe rakho, jaise `C:\BhootStudio`.
2. "Windows protected your PC" aaye to **More info -> Run anyway**.
3. Plugin: `INSTALL-ANTIGRAVITY-PLUGIN.bat` double-click karo, phir Antigravity band karke dobara kholo. Tools + key: `SETUP-WINDOWS.bat`.
4. Kuch fail ho to Desktop pe `bhoot-setup-log.txt` (ya `bhoot-plugin-install-log.txt`) banega. Wo file ya screenshot bhejo (isme key nahi hoti).
