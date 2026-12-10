// AUTO DEMO (Bengal village, bikel/dusk, 16:9): built on the motion engine (actor.js) + stage rules (placeFigure / checkPlacement).
// wide (empty establishing) -> medium: munni walks in from the left to mamoni at the pond, points back at the pokhar while talking,
// mamoni turns to her (feet pivot) and beckons (offer gesture); a whisper calls "Munni..." from the pond: both turn, camera pushes in.
import * as THREE from 'three';
import { ease, seg, rng, plane, canvasTex } from './lib.js';
import { drawBangla, drawBanglaPart, pondShape, BANGLA_LIVE as LIVE, BANGLA_STAGE as ST } from './bangla.js';
import { ambient } from './ambient.js';
import { placeFigure, checkPlacement, clampShot } from './stage.js';
import { actor } from './actor.js';

const W = 1920, H = 1080, FOOT = 11.25, TIME = 'bikel';
const TL = await (await fetch('/timeline_auto.json')).json(), DUR = TL.duration;
const line = v => TL.lines.find(l => l.voice === v);
const LN = line('narr'), LM = line('munni'), LA = line('mamoni'), LG = line('outC'), CUT = TL.shots.find(s => s.name === 'medium').t;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.autoClear = false; renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color('#000');
s.add(plane(canvasTex(16, 9, 240, g => drawBangla(g, { time: TIME, live: true })), 16, 9, 8, 4.5));
// background life: swimming ducks, water rings + glints, a flock, chulha smoke, the near banana swaying (ambient.js)
const life = ambient(s, { pond: pondShape, ducks: LIVE.ducks, drawDuck: (g, p) => drawBanglaPart(g, 'duck', { ...p, time: TIME }), dark: LIVE.dark(),
  smoke: LIVE.dark() ? null : LIVE.smoke, sky: LIVE.sky, sway: [{ ...LIVE.banana, draw: g => drawBanglaPart(g, 'banana', { time: TIME }) }] });
const cam = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 50); cam.position.z = 10;

// ---- cast, sized + checked by the stage rules (feet on dry ground, hero >= 60% of frame, nothing cut) ----
const MAMONI = { key: 'mamoni', view: 'qright', expr: 'neutral', feet: [5.7, 8.72] }, MUNNI = { key: 'munni', view: 'qright', expr: 'worry', feet: [3.65, 8.8], hero: false };
const probs = checkPlacement(ST, [MAMONI, MUNNI], ST.shots.medium);
probs.forEach(p => console.error('QC FAIL: STAGE: ' + p)); if (!probs.length) console.log('STAGE QC: ok');
const mk = (p, x, z) => { const pf = placeFigure(ST, p); console.log(p.key, 'h', pf.h.toFixed(2), 'bot', pf.bot.toFixed(2));
  // actor's feet pivot sits at canvas row FOOT; shift so the DRAWN soles land on the stage's feet y
  return actor(s, p.key, pf.sc * FOOT, { x, foot: p.feet[1] + (FOOT - pf.bot) * pf.sc, view: p.view, ppu: 200 }); };
const mamoni = mk(MAMONI, MAMONI.feet[0]), munni0 = MUNNI.feet[0];
// measure munni's walk once on a throwaway scene so she arrives just before her line
const probe = actor(new THREE.Scene(), 'munni', placeFigure(ST, MUNNI).sc * FOOT, { x: -1.1 }).walk(0, -1.1, munni0, { v: 3.0 }), WALK = probe.free();
const tWalk = Math.max(CUT - 0.6, LM.t0 - 0.35 - WALK);
const munni = mk(MUNNI, -1.1); munni.walk(tWalk, -1.1, munni0, { v: 3.0 });
munni.gesture(LM.t0 + 1.25, 'point', 1.5).turn(LG.t0 + 0.25, 'front');
mamoni.turn(LM.t0 + 0.35, 'qleft').gesture(LA.t0 + 0.35, 'offer', 1.6).turn(LG.t0 + 0.5, 'qright');
console.log('munni walk', tWalk.toFixed(2), '->', munni.free().toFixed(2), 'line at', LM.t0);
if (munni.free() > LM.t0 + 0.2) console.error('QC FAIL: TIMING: munni still walking when her line starts');

// ---- lip sync from the voice envelope (30/s) ----
const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const speaking = (v, T) => { const l = line(v); return T >= l.t0 && T <= l.t1; };
const mouth = (v, T) => { const l = line(v); if (!speaking(v, T)) return false; if (!l.env) return hash(Math.floor(T * 9)) > 0.35;
  const i = Math.floor((T - l.t0) * 30), a = l.env[i - 1] ?? 0, b = l.env[i] ?? 0, c = l.env[i + 1] ?? 0; return (a + 2 * b + c) / 4 > 0.34; };

// ---- camera: static medium, slow push; the whisper pushes in harder ----
const setCam = sh => { const c = clampShot(sh), hw = 8 / c.zoom, hh = 4.5 / c.zoom, cx = c.cx - 8, cy = 4.5 - c.cy;
  cam.left = cx - hw; cam.right = cx + hw; cam.top = cy + hh; cam.bottom = cy - hh; cam.updateProjectionMatrix(); };
const camAt = T => { if (T < CUT) { const k = T / CUT; return { cx: 8 - 0.4 * k, cy: 4.5, zoom: 1 + 0.04 * k }; }
  const M = ST.shots.medium, k = seg(T, CUT, LG.t0) * 0.06, p = ease(seg(T, LG.t0 + 0.2, LG.t0 + 2.4)) * 0.22;
  return { cx: M.cx + 0.9 * p * 4, cy: M.cy + 0.2, zoom: M.zoom * (1 + k + p) }; };

// ---- overlay: vignette, grain, captions (Hinglish, key word red), fades ----
const ov = document.createElement('canvas'); ov.width = W; ov.height = H; const og = ov.getContext('2d');
const ovTex = new THREE.CanvasTexture(ov); ovTex.colorSpace = THREE.SRGBColorSpace;
const ovScene = new THREE.Scene(), ovCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
ovScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: ovTex, transparent: true, depthTest: false })));
const FONT = '"GraphikBlack", "Avenir Next", sans-serif';
function drawCaption(text, k) {
  const words = text.split(' ').map(w => ({ hi: w.includes('*'), w: w.replace(/\*/g, '') }));
  let size = 66; og.font = `900 ${size}px ${FONT}`; const space = size * 0.28;
  let total = words.reduce((a, w) => a + og.measureText(w.w).width, 0) + space * (words.length - 1);
  if (total > 1500) { size *= 1500 / total; og.font = `900 ${size}px ${FONT}`; total = 1500; }
  const sc = 0.88 + 0.12 * ease(Math.min(1, k)), y = 968; og.save(); og.translate(W / 2, y); og.scale(sc, sc); og.translate(-W / 2, -y);
  let x = W / 2 - total / 2; og.lineJoin = 'round'; og.textBaseline = 'middle';
  for (const w of words) { const ww = og.measureText(w.w).width; og.shadowColor = 'rgba(0,0,0,0.6)'; og.shadowBlur = 12; og.shadowOffsetY = 3; og.lineWidth = size * 0.2; og.strokeStyle = '#000'; og.strokeText(w.w, x, y); og.shadowColor = 'transparent'; og.fillStyle = w.hi ? '#ff4a3a' : '#ffffff'; og.fillText(w.w, x, y); x += ww + space; }
  og.restore();
}
const vigC = document.createElement('canvas'); vigC.width = W; vigC.height = H; { const g = vigC.getContext('2d'); const gr = g.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 1.05); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
const grain = [0, 1, 2, 3].map(i => { const c = document.createElement('canvas'); c.width = W / 2; c.height = H / 2; const g = c.getContext('2d'); const d = g.createImageData(c.width, c.height); const R = rng(i + 7); for (let j = 0; j < d.data.length; j += 4) { const v = R() < 0.5 ? 0 : 255; d.data[j] = d.data[j + 1] = d.data[j + 2] = v; d.data[j + 3] = R() * 9; } g.putImageData(d, 0, 0); return c; });

window.renderAt = T => {
  life.update(T);
  const medium = T >= CUT; mamoni.show(medium); munni.show(medium);
  const ghost = T >= LG.t0 + 0.2;
  const exM = mouth('munni', T) ? 'talk' : ghost ? 'scared' : 'worry';
  const exA = mouth('mamoni', T) ? 'talk' : ghost ? 'shock' : T > LM.t0 + 0.35 ? 'worry' : 'neutral';
  munni.update(T, { expr: exM, talking: speaking('munni', T), listening: speaking('mamoni', T), z: 0.3 });
  mamoni.update(T, { expr: exA, talking: speaking('mamoni', T), listening: speaking('munni', T), z: 0.2 });
  setCam(camAt(T)); renderer.clear(); renderer.render(s, cam);
  const fade = seg(T, 0, 0.5) * (1 - seg(T, DUR - 1.6, DUR - 0.2)), dip = 1 - 0.85 * Math.max(0, 1 - Math.abs(T - CUT) / 0.12);
  og.clearRect(0, 0, W, H); og.drawImage(vigC, 0, 0); og.drawImage(grain[Math.floor(T * 15) % 4], 0, 0, W, H);
  const cap = TL.caps.find(c => T >= c.t0 && T < c.t1); if (cap) drawCaption(cap.text, (T - cap.t0) / 0.1);
  const a = 1 - fade * dip; if (a > 0) { og.fillStyle = `rgba(0,0,0,${a})`; og.fillRect(0, 0, W, H); }
  ovTex.needsUpdate = true; renderer.render(ovScene, ovCam);
};
for (const f of ['/fonts/Graphik-Black.ttf', '/fonts/Caption.ttf']) { try { const ff = new FontFace('GraphikBlack', `url(${f})`); await ff.load(); document.fonts.add(ff); break; } catch (e) { } }
window.INFO = { duration: DUR, cut: CUT, walk: [tWalk.toFixed(2), munni.free().toFixed(2)] };
window.renderAt(0.5); window.READY = true;
