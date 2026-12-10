// "Bijli Jaane Ke Baad" PART 1 "Gyarah Baje" (scenes 1-7), 16:9. Ortho camera in plate units: world x = px - 8, y = 4.5 - py.
import * as THREE from 'three';
import { TAU, rng, clamp, ease, seg, lerp, bump, applyTint, plane, canvasTex, glow } from './lib.js';
import { BUST, CAST, drawBustLayer } from './bust.js';
import { drawFigure, FW, FH } from './figure.js';
import { ENV } from './sets.js';

const W = 1920, H = 1080;
const TL = await (await fetch('/timeline.json')).json();
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.autoClear = false; renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);

const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const blinking = (t, seed = 0) => { const p = 3.1 + hash(seed) * 1.2; return (t + hash(seed + 1) * p) % p < 0.12; };
const talking = (voice, T) => TL.lines.some(l => l.voice === voice && T >= l.t0 && T <= l.t1 - 0.05) && hash(Math.floor(T * 9)) > 0.35;
const newCam = () => { const c = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 50); c.position.z = 10; return c; };
const frame = (c, px, py, z) => { z = Math.max(1, z); px = clamp(px, 8 / z, 16 - 8 / z); py = clamp(py, 4.5 / z, 9 - 4.5 / z); c.position.x = px - 8; c.position.y = 4.5 - py; c.zoom = z; c.updateProjectionMatrix(); };
const frameFree = (c, px, py, z) => { c.position.x = px - 8; c.position.y = 4.5 - py; c.zoom = z; c.updateProjectionMatrix(); }; // for bust shots (no plate edge to protect)
const wx = px => px - 8, wy = py => 4.5 - py;
const toScr = (c, px, py) => [W / 2 + (wx(px) - c.position.x) * 120 * c.zoom, H / 2 - (wy(py) - c.position.y) * 120 * c.zoom];
const shake = (t, amt) => [Math.sin(t * 53) * amt, Math.cos(t * 41) * amt];
const knockAt = (t, times) => times.reduce((a, k) => a + (t >= k ? Math.exp(-(t - k) * 14) : 0), 0); // 0..1 jolt per knock
const shotT = name => TL.shots.find(s => s.name === name).t;

// light tints for busts / figures (sets are lit in the plate; people are multiplied to match)
const DAY = new THREE.Color(1.0, 0.97, 0.92), DUSK = new THREE.Color(1.0, 0.8, 0.66), BULB = new THREE.Color(0.93, 0.86, 0.74);
const LALT = new THREE.Color(0.92, 0.7, 0.5), BLUE = new THREE.Color(0.5, 0.56, 0.8), GLOOM = new THREE.Color(0.62, 0.52, 0.48);

// ---------- assets ----------
const plateCache = {};
const plateTex = (env, o = {}, ppu = 240) => { const k = env + JSON.stringify(o) + ppu; return plateCache[k] || (plateCache[k] = canvasTex(16, 9, ppu, g => ENV[env](g, o))); };
const plateMesh = (env, o, ppu) => { const p = plane(plateTex(env, o, ppu), 16, 9, 8, 4.5); p.position.z = -2; return p; };
function blurPlate(env, o = {}, dark = 0.8) { // soft background: draw, shrink, scale back up with smoothing
  return plane(canvasTex(16, 9, 120, g => {
    const big = document.createElement('canvas'); big.width = 1920; big.height = 1080; const bg = big.getContext('2d'); bg.scale(120, 120); bg.lineJoin = bg.lineCap = 'round'; ENV[env](bg, o);
    let src = big; for (const f of [4, 4]) { const c = document.createElement('canvas'); c.width = src.width / f; c.height = src.height / f; const cg = c.getContext('2d'); cg.imageSmoothingQuality = 'high'; cg.drawImage(src, 0, 0, c.width, c.height); src = c; }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, 1920, 1080); g.restore();
    g.fillStyle = `rgba(0,0,0,${1 - dark})`; g.fillRect(0, 0, 16, 9);
  }), 16, 9, 8, 4.5);
}
const FOOT = 11.25;
const shadowTex = canvasTex(2, 0.4, 100, g => { const gr = g.createRadialGradient(1, 0.2, 0, 1, 0.2, 1); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.setTransform(100, 0, 0, 20, 0, 0); g.beginPath(); g.arc(1, 1, 1, 0, TAU); g.fillStyle = gr; g.fill(); });
function figure(key, view, expr, px, foot, h, tint, z = 0) {
  const grp = new THREE.Group(); const sc = h / FOOT;
  const shadow = plane(shadowTex, 2, 0.4, 1, 0.2); shadow.scale.setScalar(h * 0.3); shadow.position.set(wx(px), wy(foot), z - 0.05); grp.add(shadow);
  const p = plane(canvasTex(FW, FH, 220, g => drawFigure(g, CAST[key], view, expr)), FW, FH, FW / 2, 0); p.scale.setScalar(sc); p.position.set(wx(px), wy(foot) + FOOT * sc, z); grp.add(p);
  if (tint) applyTint(p, tint); grp.userData.fig = p; return grp;
}
// expressive bust rig (expr + talk / look / blink), head bob while talking, punch on change
function rig(key, seed = 1, ppu = 420) {
  const grp = new THREE.Group(); const faces = {}; let cur = null, last = null, changed = -9;
  const b = { grp, seed, tint: null, base: { x: 0, y: 0, s: 1 } };
  b.show = name => { if (!faces[name]) { const p = plane(canvasTex(BUST.W, BUST.H, ppu, g => drawBustLayer(g, CAST[key], name)), BUST.W, BUST.H, BUST.W / 2, BUST.H); p.visible = false; grp.add(p); faces[name] = p; if (b.tint) applyTint(p, b.tint); } if (cur !== name) { if (cur) faces[cur].visible = false; faces[name].visible = true; cur = name; } };
  b.act = (t, T, keys, voice, o = {}) => {
    let ex = keys[0][1]; for (const [kt, e] of keys) if (t >= kt) ex = e;
    if (ex !== last) { changed = t; last = ex; }
    const tk = voice && talking(voice, T); let name = ex + (tk ? (hash(Math.floor(T * 9) + 0.5) < 0.3 ? '+O' : '+talk') : '');
    if (o.closed || (o.blink !== false && !ex.includes('closed') && blinking(t, b.seed))) name += '+closed';
    b.show(name);
    const speak = voice && TL.lines.some(l => l.voice === voice && T >= l.t0 && T <= l.t1);
    const pk = 1 + 0.035 * bump(t - changed, 0, 0.28);
    const breath = 0.006 * Math.sin(t * 1.7 + b.seed);
    const bob = speak ? 0.022 * Math.abs(Math.sin(T * 8.3)) : breath;
    grp.position.set(b.base.x + (o.dx || 0), b.base.y + bob * b.base.s + (o.dy || 0), grp.position.z);
    grp.scale.setScalar(b.base.s * pk);
    grp.rotation.z = (speak ? 0.014 * Math.sin(T * 5.1 + b.seed) : 0.006 * Math.sin(t * 0.9 + b.seed)) + (o.rot || 0);
  };
  return b;
}
const placeBust = (b, px, bottom, s, z = 0) => { b.base = { x: wx(px), y: wy(bottom), s }; b.grp.position.set(b.base.x, b.base.y, z); b.grp.scale.setScalar(s); return b; };
function bustShot(env, eo, list, o = {}) { // list: [key, px, bottom, scale]
  const s = new THREE.Scene(); s.background = new THREE.Color('#000'); const c = newCam(); const bg = blurPlate(env, eo, o.dark ?? 0.75); const bx = o.bgX ?? 0, by = o.bgY ?? 0; bg.scale.setScalar(Math.max(o.bgScale ?? 1.25, (8 + Math.abs(bx) + 0.1) / 8, (4.5 + Math.abs(by) + 0.1) / 4.5)); bg.position.set(o.bgX ?? 0, o.bgY ?? 0, -2); s.add(bg);
  const rigs = list.map(([k, px, b, sc], i) => { const r = rig(k, i * 3 + 1, o.ppu || 420); r.tint = o.tint || null; placeBust(r, px, b, sc, i * 0.01); s.add(r.grp); return r; });
  return { s, c, rigs, bg };
}
const glowMat = p => p.material || p.userData.mesh?.material;
function flame(s, px, py, size = 1.6, col = '#ffb860') { const g1 = glow(size, col, 0.5); g1.position.set(wx(px), wy(py), 1); s.add(g1); const m = glowMat(g1);
  return (t, k = 1) => { if (m) m.opacity = k * (0.42 + 0.08 * Math.sin(t * 13) + 0.05 * Math.sin(t * 31) + 0.04 * hash(Math.floor(t * 12))); }; }
// bulb flicker: 0 = on, 1 = off (pattern ends off when `ends`)
const flickOff = (t, t0, t1, ends = true) => t < t0 ? 0 : t >= t1 ? (ends ? 1 : 0) : (hash(Math.floor(t * 22)) > 0.55 ? 0.85 : 0.1);
const dim = (og, a, col = '0,0,0') => { if (a > 0.001) { og.fillStyle = `rgba(${col},${a})`; og.fillRect(0, 0, W, H); } };
// darkness with a lit hole around a screen point (lalten light)
const pool = (og, x, y, r, a) => { if (a <= 0) return; const gr = og.createRadialGradient(x, y, r * 0.15, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${a})`); og.fillStyle = gr; og.fillRect(0, 0, W, H); };
// clock second hand over the plate clock at (8.6, 1.75), r 0.46
function secondHand(s, base) { const p = plane(canvasTex(0.05, 0.46, 400, g => { g.fillStyle = '#9a1a12'; g.fillRect(0.017, 0, 0.016, 0.42); g.beginPath(); g.arc(0.025, 0.4, 0.022, 0, TAU); g.fill(); }), 0.05, 0.46, 0.025, 0.4); p.position.set(wx(8.6), wy(1.75), 0.5); s.add(p);
  return T => { const sec = Math.floor(T) + base; p.rotation.z = -(sec / 60) * TAU - 0.12 * Math.exp(-(T % 1) * 18); }; }

// ---------- shots ----------
const B = {};
B.black = () => { const s = new THREE.Scene(); s.background = new THREE.Color('#000'); return { s, c: newCam(), update() {} }; };
const KNOCK = [0.2, 0.78, 1.36]; // knock offsets inside a knock shot (mix uses the same)
// HOOK
B.hook_clock = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('kamra', { light: 'bulb' })); const sh = secondHand(s, 52);
  return { s, c, update(t, d) { sh(t); frame(c, 8.6, 1.95, lerp(3.4, 3.8, t / d)); } }; };
B.hook_bulb = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('kamra', { light: 'bulb' }));
  return { s, c, overlay(og, t, d) { dim(og, 0.9 * flickOff(t, 0.25, d - 0.08)); }, update(t, d) { frame(c, 6.9, 1.6, lerp(2.6, 2.8, t / d)); } }; };
B.hook_lalten = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('kamra', { light: 'lalten' })); s.add(figure('meena', 'front', 'fear', 6.0, 8.45, 4.6, LALT)); const fl = flame(s, 7.6, 6.45, 1.4);
  return { s, c, overlay(og, t) { const [x, y] = toScr(c, 7.6, 6.45); const lit = seg(t, 0.25, 0.9); dim(og, 0.95 * (1 - lit)); pool(og, x, y, lerp(120, 1100, lit), 0.75 * (1 - lit * 0.6));
      const m = bump(t, 0.08, 0.5); if (m > 0) { const gr = og.createRadialGradient(x, y - 30, 0, x, y - 30, 140); gr.addColorStop(0, `rgba(255,210,140,${0.8 * m})`); gr.addColorStop(1, 'rgba(255,160,60,0)'); og.fillStyle = gr; og.fillRect(0, 0, W, H); } },
    update(t, d) { fl(t, seg(t, 0.3, 0.8)); frame(c, 6.7, 4.6, lerp(2.0, 2.15, t / d)); } }; };
function knockDoor(under, fx, fy, z0, z1, times = KNOCK) { return () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('darwaza', { under })); const fl = flame(s, 13.6, 8.2, 1.6);
  return { s, c, update(t, d) { fl(t); const j = knockAt(t, times); const [sx, sy] = shake(t, 0.035 * j / Math.max(1, z0)); frame(c, fx + sx, fy + sy, lerp(z0, z1, ease(t / d)) + 0.03 * j); } }; }; }
B.hook_door = knockDoor('none', 8.0, 4.8, 1.25, 1.4);
B.hook_gap = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('darwaza', { under: 'feet' })); const fl = flame(s, 13.6, 8.2, 1.6);
  return { s, c, update(t, d) { fl(t); frame(c, lerp(9.0, 8.2, ease(t / d)), 7.4, lerp(2.2, 2.9, ease(t / d))); } }; };
B.hook_meena_eyes = () => { const R = bustShot('kamra', { light: 'lalten' }, [['meena', 8, 9.6, 2.3]], { tint: LALT, ppu: 640, bgX: 1.5, dark: 0.6 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'fear+L']], null, { blink: false }); const [sx, sy] = shake(t, 0.008); frameFree(R.c, 8 + sx, 3.75 + sy, lerp(1.9, 2.3, ease(t / d))); } }; };
// PREMISE
B.gaon_wide = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('gaon', { time: 'day' }));
  return { s, c, update(t, d) { const k = ease(t / d); frame(c, lerp(7.0, 8.6, k), 4.5, lerp(1.12, 1.05, k)); } }; };
B.gaon_pole = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('gaon', { time: 'day' }));
  return { s, c, update(t, d) { frame(c, 9.9, 4.1, lerp(2.6, 2.9, ease(t / d))); } }; };
B.gali_dark = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('gali', { time: 'dark' }));
  return { s, c, update(t, d) { frame(c, 8.3, 5.0, lerp(1.05, 1.5, ease(t / d))); } }; };
B.door_knock = knockDoor('none', 8.2, 4.4, 1.6, 1.75, [0.35, 0.93, 1.51]);
// AANGAN (day)
B.aangan_day = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('aangan', { time: 'day' }));
  s.add(figure('maa', 'left', 'calm', 2.7, 7.7, 4.2, DAY, 0.1), figure('dadi', 'front', 'calm', 6.6, 7.0, 3.9, DAY, 0.11), figure('meena', 'front', 'calm', 5.0, 7.05, 3.9, DAY, 0.12), figure('chhotu', 'front', 'beam', 10.3, 8.0, 4.4, DAY, 0.13));
  return { s, c, update(t, d) { frame(c, lerp(7.6, 8.0, ease(t / d)), 4.6, lerp(1.08, 1.0, ease(t / d))); } }; };
const AAN = ['aangan', { time: 'day' }];
B.meena_read = () => { const R = bustShot(...AAN, [['meena', 8, 9.6, 2.3]], { tint: DAY, bgX: 2.5, bgY: -0.5 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'calm+D'], [1.8, 'calm+D+closed'], [2.0, 'calm+D'], [2.9, 'smile+L']]); frameFree(R.c, 8, 4.5, lerp(1.0, 1.07, ease(t / d))); } }; };
B.chhotu_kanche = () => { const R = bustShot(...AAN, [['chhotu', 8, 9.6, 2.3]], { tint: DAY, bgX: -3, bgY: -0.8 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'smile+D'], [1.0, 'beam+D'], [1.8, 'laugh']], null, { dy: -0.04 * bump(t, 1.0, 1.4) }); frameFree(R.c, 8, 4.5, lerp(1.0, 1.06, ease(t / d))); } }; };
B.chhotu_grin = () => { const R = bustShot(...AAN, [['chhotu', 8, 9.6, 2.3]], { tint: DAY, bgX: -3.4, bgY: -0.8, ppu: 600 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'beam'], [0.7, 'beam+wave']], null, { rot: 0.03 * Math.sin(t * 3) }); frameFree(R.c, 8, 4.0, lerp(1.45, 1.55, ease(t / d))); } }; };
B.maa_chulha = () => { const R = bustShot(...AAN, [['maa', 8.6, 9.6, 2.3]], { tint: DAY, bgX: 5.0, bgY: -1.2 }); const fl = flame(R.s, 4.6, 8.4, 3.0, '#ff8a30');
  return { s: R.s, c: R.c, update(t, d, T) { fl(t, 0.7); R.rigs[0].act(t, T, [[0, 'calm+D'], [1.6, 'calm+L']]); frameFree(R.c, 8.2, 4.5, lerp(1.0, 1.06, ease(t / d))); } }; };
B.maa_look = () => { const R = bustShot(...AAN, [['maa', 8, 9.6, 2.3]], { tint: DAY, bgX: 4.0, bgY: -1.0 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'calm+R'], [0.5, 'warn+R'], [1.2, 'warn+R+raise']]); frameFree(R.c, 8, 4.4, lerp(1.05, 1.12, ease(t / d))); } }; };
B.dadi_warn = () => { const R = bustShot(...AAN, [['dadi', 8, 9.6, 2.3]], { tint: DAY, bgX: 1.0, bgY: -0.8 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'grim+L'], [0.4, 'warn+raise'], [2.6, 'warn+L+raise']], 'dadi'); frameFree(R.c, 8, 4.3, lerp(1.0, 1.1, ease(t / d))); } }; };
B.meena_listen = () => { const R = bustShot(...AAN, [['meena', 8, 9.6, 2.3]], { tint: DAY, bgX: 2.0, bgY: -0.6 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'listen+R']]); frameFree(R.c, 8, 4.3, 1.1); } }; };
B.dadi_close = () => { const R = bustShot(...AAN, [['dadi', 8, 9.6, 2.3]], { tint: DAY, bgX: 1.0, bgY: -0.8, ppu: 620, dark: 0.65 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'grim'], [2.2, 'grim+D']], 'dadi'); frameFree(R.c, 8, 3.8, lerp(1.55, 1.75, ease(t / d))); } }; };
B.meena_ask = () => { const R = bustShot(...AAN, [['meena', 8, 9.6, 2.3]], { tint: DAY, bgX: 2.0, bgY: -0.6 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'doubt+R'], [1.0, 'uneasy+R']], 'meena', { rot: 0.025 * ease(seg(t, 0, 0.4)) }); frameFree(R.c, 8, 4.3, lerp(1.05, 1.12, ease(t / d))); } }; };
B.dadi_grim = () => { const R = bustShot(...AAN, [['dadi', 8, 9.6, 2.3]], { tint: GLOOM, bgX: 1.0, bgY: -0.8, ppu: 620, dark: 0.55 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'grim+D'], [1.9, 'stare']], 'dadi', { blink: t < 1.9 }); frameFree(R.c, 8, 3.8, lerp(1.6, 1.95, ease(t / d))); } }; };
B.meena_uneasy = () => { const R = bustShot(...AAN, [['meena', 8, 9.6, 2.3]], { tint: GLOOM, bgX: 2.0, bgY: -0.6, dark: 0.6 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'uneasy+R'], [0.5, 'uneasy+D']]); frameFree(R.c, 8, 4.2, lerp(1.15, 1.22, t / d)); } }; };
B.chhotu_tease = () => { const R = bustShot(...AAN, [['chhotu', 8, 9.6, 2.3]], { tint: DAY, bgX: -3, bgY: -0.8 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'laugh+wave'], [1.6, 'beam+cheek'], [2.6, 'laugh']], 'chhotu', { rot: 0.04 * Math.sin(t * 4) }); frameFree(R.c, 8, 4.4, lerp(1.0, 1.08, ease(t / d))); } }; };
B.maa_scold = () => { const R = bustShot(...AAN, [['maa', 8, 9.6, 2.3]], { tint: DAY, bgX: 4.0, bgY: -1.0 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'warn+R+pointr']], 'maa', { dx: 0.15 * ease(seg(t, 0, 0.2)) }); const [sx, sy] = shake(t, t < 0.25 ? 0.03 : 0); frameFree(R.c, 8 + sx, 4.3 + sy, lerp(1.1, 1.18, ease(t / d))); } }; };
B.chhotu_sulk = () => { const R = bustShot(...AAN, [['chhotu', 8, 9.6, 2.3]], { tint: DAY, bgX: -3, bgY: -0.8 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'down']]); frameFree(R.c, 8, 4.3, 1.1); } }; };
// GALI (dusk): Ramu + Bittu
const RB = (foot) => [8.3 + (foot - 4.55) * 0.42, 8.3 + (foot - 4.55) * 0.95, (foot - 4.55) * 1.2];
B.gali_dusk = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('gali', { time: 'dusk' }));
  const ramu = figure('ramu', 'front', 'calm', 0, 0, 1, DUSK, 0.1), bit = figure('bittu', 'front', 'down', 0, 0, 1, DUSK, 0.11); s.add(ramu, bit);
  const place = (g, px, foot, h) => { const p = g.userData.fig, sh = g.children[0]; const sc = h / FOOT; p.scale.setScalar(sc); p.position.set(wx(px), wy(foot) + FOOT * sc, p.position.z); sh.scale.setScalar(h * 0.3); sh.position.set(wx(px), wy(foot), sh.position.z); };
  return { s, c, update(t, d) { const foot = lerp(6.0, 6.9, t / d), [xr, xb, h] = RB(foot), bob = 0.025 * Math.abs(Math.sin(t * 5.2)), bob2 = 0.02 * Math.abs(Math.sin(t * 5.2 + 1.3));
    place(ramu, xr - 0.5, foot - bob, h); place(bit, xb + 0.2, foot + 0.05 - bob2, h); ramu.rotation.z = 0.01 * Math.sin(t * 2.6); frame(c, 8.4, 5.0, lerp(1.1, 1.3, ease(t / d))); } }; };
B.ramu_walk = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('gali', { time: 'dusk' }));
  s.add(figure('ramu', 'front', 'smile', 9.6, 7.3, 3.3, DUSK, 0.1), figure('bittu', 'front', 'down', 11.2, 7.35, 3.3, DUSK, 0.11));
  s.add(figure('dadi', 'back', 'calm', 3.6, 12.6, 8.4, DUSK, 0.3), figure('meena', 'back', 'calm', 5.9, 12.9, 8.6, DUSK, 0.31));
  return { s, c, update(t, d) { frame(c, lerp(7.4, 7.8, ease(t / d)), 5.2, 1.2); } }; };
const GALI = ['gali', { time: 'dusk' }];
B.ramu_talk = () => { const R = bustShot(...GALI, [['bittu', 11.4, 9.7, 2.0], ['ramu', 6.4, 9.6, 2.3]], { tint: DUSK, bgX: 0.5, bgY: -0.6 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[1].act(t, T, [[0, 'smile+R'], [0.5, 'smile+L'], [1.4, 'smile+R']], 'ramu'); R.rigs[0].act(t, T, [[0, 'sad+D'], [1.6, 'sad+L']]); frameFree(R.c, 8.4, 4.6, lerp(1.0, 1.06, ease(t / d))); } }; };
B.meena_shiver = () => { const R = bustShot(...GALI, [['meena', 8, 9.6, 2.3]], { tint: DUSK, bgX: 2.5, bgY: -0.6 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'listen+R'], [0.6, 'scared+R']], null, { blink: false }); applyTint(R.rigs[0].grp, new THREE.Color().lerpColors(DUSK, BLUE, 0.45 * seg(t, 0.5, d)));
    const [sx, sy] = shake(t, 0.006 * seg(t, 0.6, 1.0)); frameFree(R.c, 8 + sx, 4.1 + sy, lerp(1.15, 1.4, ease(t / d))); } }; };
B.bittu_throat = () => { const R = bustShot(...GALI, [['bittu', 8, 9.6, 2.3]], { tint: DUSK, bgX: -1.5, bgY: -0.6, dark: 0.6 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'sad+D'], [0.5, 'sad+D+throat'], [1.6, 'sad+throat']]); frameFree(R.c, 8, 4.2, lerp(1.1, 1.35, ease(t / d))); } }; };
B.bittu_close = () => { const R = bustShot(...GALI, [['bittu', 8, 9.6, 2.3]], { tint: GLOOM, bgX: -1.5, bgY: -0.6, dark: 0.5, ppu: 640 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'sad+L'], [1.0, 'sad+D+throat']]); frameFree(R.c, 8, 3.8, lerp(1.7, 1.9, ease(t / d))); } }; };
B.dadi_look = () => { const R = bustShot(...GALI, [['dadi', 8, 9.6, 2.3]], { tint: GLOOM, bgX: 2.0, bgY: -0.6, dark: 0.55 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'grim+R'], [1.1, 'sad+D']]); frameFree(R.c, 8, 4.2, lerp(1.2, 1.3, t / d)); } }; };
B.gaon_dusk = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('gaon', { time: 'dusk' }));
  return { s, c, overlay(og, t, d) { dim(og, 0.35 * seg(t, 0.5, d), '6,10,30'); }, update(t, d) { const k = ease(t / d); frame(c, lerp(9.4, 8.6, k), 4.4, lerp(1.25, 1.1, k)); } }; };
// KAMRA (night)
const FAM_BULB = [['maa', 'front', 'worry', 3.9, 8.25, 4.6], ['meena', 'front', 'uneasy', 5.35, 8.45, 4.6], ['chhotu', 'front', 'calm', 6.4, 8.5, 4.6], ['dadi', 'front', 'grim', 11.6, 8.35, 4.5]];
B.kamra_bulb = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('kamra', { light: 'bulb' })); FAM_BULB.forEach(([k, v, e, x, f, h], i) => s.add(figure(k, v, e, x, f, h, BULB, 0.1 + i * 0.01)));
  return { s, c, update(t, d) { frame(c, 8, 4.5, lerp(1.0, 1.06, ease(t / d))); } }; };
B.clock_close = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('kamra', { light: 'bulb' })); const sh = secondHand(s, 55);
  return { s, c, update(t, d) { sh(t); frame(c, 8.6, 1.8, lerp(4.2, 4.6, t / d)); } }; };
B.maa_lalten = () => { const R = bustShot('kamra', { light: 'bulb' }, [['maa', 8, 9.6, 2.3]], { tint: BULB, bgX: 3.0, bgY: -0.6 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'worry+L'], [0.3, 'worry+wave']], 'maa'); frameFree(R.c, 8, 4.4, lerp(1.0, 1.08, ease(t / d))); } }; };
B.bulb_flicker = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('kamra', { light: 'bulb' })); FAM_BULB.forEach(([k, v, e, x, f, h], i) => s.add(figure(k, v, i === 2 ? 'alert' : 'scared', x, f, h, BULB, 0.1 + i * 0.01)));
  return { s, c, overlay(og, t, d) { dim(og, 0.92 * flickOff(t, 0.2, d - 0.05)); }, update(t, d) { frame(c, 6.4, 3.4, lerp(1.35, 1.45, t / d)); } }; };
const FAM_LAL = [['maa', 'front', 'scared', 4.7, 8.25, 4.6], ['meena', 'front', 'fear', 5.95, 8.45, 4.6], ['chhotu', 'front', 'scared', 6.85, 8.5, 4.6], ['dadi', 'front', 'grim', 9.6, 8.4, 4.5]];
B.lalten_wide = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('kamra', { light: 'lalten' })); FAM_LAL.forEach(([k, v, e, x, f, h], i) => s.add(figure(k, v, e, x, f, h, LALT, 0.1 + i * 0.01))); const fl = flame(s, 7.6, 6.45, 1.6);
  return { s, c, overlay(og, t) { dim(og, 0.9 * (1 - seg(t, 0, 0.5))); }, update(t, d) { fl(t); frame(c, 7.4, 4.9, lerp(1.25, 1.35, ease(t / d))); } }; };
B.door_dark = knockDoor('none', 8.0, 4.8, 1.1, 1.3, [0.3, 0.95, 1.6]);
const KAM = ['kamra', { light: 'lalten' }];
B.family_freeze = () => { const R = bustShot(...KAM, [['meena', 8, 9.8, 2.0], ['maa', 3.6, 9.7, 2.1], ['chhotu', 12.3, 9.8, 2.0]], { tint: LALT, bgX: -0.5, bgY: -0.8, dark: 0.6 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'fear+L']], null, { blink: false }); R.rigs[1].act(t, T, [[0, 'scared+L']], null, { blink: false }); R.rigs[2].act(t, T, [[0, 'scared+L']], null, { blink: false });
    frameFree(R.c, 8, 4.6, lerp(1.0, 1.05, t / d)); } }; };
B.maa_shush = () => { const R = bustShot(...KAM, [['chhotu', 10.6, 9.8, 2.1], ['maa', 5.6, 9.6, 2.3]], { tint: LALT, bgX: 0, bgY: -0.8, dark: 0.6 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[1].act(t, T, [[0, 'scared+R+shush']], 'maa', { blink: false }); R.rigs[0].act(t, T, [[0, 'scared+L'], [0.5, 'scared+L+mouth']], null, { blink: false }); frameFree(R.c, 8, 4.5, lerp(1.0, 1.06, ease(t / d))); } }; };
B.lalten_flame = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('kamra', { light: 'lalten' })); const fl = flame(s, 7.6, 6.45, 1.0);
  return { s, c, update(t, d) { fl(t * 1.6); frame(c, 7.6, 6.35, lerp(3.6, 3.9, t / d)); } }; };
B.chhotu_curious = () => { const R = bustShot(...KAM, [['chhotu', 8, 9.6, 2.3]], { tint: LALT, bgX: -1.0, bgY: -0.8, dark: 0.6 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'scared+L'], [0.7, 'doubt+L']]); frameFree(R.c, 8, 4.3, lerp(1.1, 1.2, ease(t / d))); } }; };
B.chhotu_whisper = () => { const R = bustShot(...KAM, [['chhotu', 8, 9.6, 2.3]], { tint: LALT, bgX: -1.0, bgY: -0.8, dark: 0.6, ppu: 600 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'worry+L']], 'chhotu'); frameFree(R.c, 8, 4.0, lerp(1.4, 1.5, t / d)); } }; };
B.maa_horror = () => { const R = bustShot(...KAM, [['maa', 8, 9.6, 2.3]], { tint: LALT, bgX: 2.5, bgY: -0.8, dark: 0.6 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'shock+R']], null, { blink: false, dy: -0.06 * bump(t, 0, 0.3) }); frameFree(R.c, 8, 4.2, lerp(1.2, 1.35, ease(t / d))); } }; };
B.door_gap = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('darwaza', { under: 'feet' })); const fl = flame(s, 13.6, 8.2, 1.6);
  return { s, c, update(t, d) { fl(t); frame(c, 8.4, 6.0, lerp(1.4, 1.6, ease(t / d))); } }; };
B.meena_wait = () => { const R = bustShot(...KAM, [['meena', 8, 9.6, 2.3]], { tint: LALT, bgX: 1.5, bgY: -0.8, dark: 0.55, ppu: 600 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'fear+L']], null, { blink: false }); frameFree(R.c, 8, 3.9, lerp(1.5, 1.8, t / d)); } }; };
B.door_gap_close = () => { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('darwaza', { under: 'feet' })); const fl = flame(s, 13.6, 8.2, 1.6);
  return { s, c, update(t, d) { fl(t); frame(c, 8.0, 7.45, lerp(3.0, 3.4, t / d)); } }; };
B.chhotu_terror = () => { const R = bustShot(...KAM, [['chhotu', 8, 9.6, 2.3]], { tint: LALT, bgX: -1.0, bgY: -0.8, dark: 0.55, ppu: 640 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'terror+L']], null, { blink: false }); const [sx, sy] = shake(t, 0.02 * (1 - seg(t, 0, 0.6))); frameFree(R.c, 8 + sx, 3.9 + sy, lerp(1.6, 1.85, ease(seg(t, 0, 0.25)))); } }; };
B.trio_horror = () => { const R = bustShot(...KAM, [['meena', 8, 9.8, 2.0], ['maa', 3.6, 9.7, 2.1], ['chhotu', 12.3, 9.8, 2.0]], { tint: LALT, bgX: -0.5, bgY: -0.8, dark: 0.55 });
  return { s: R.s, c: R.c, overlay(og, t, d) { dim(og, 0.6 * seg(t, 1.6, d - 0.8), '0,0,0'); }, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'terror+L']], null, { blink: false }); R.rigs[1].act(t, T, [[0, 'terror+L']], null, { blink: false }); R.rigs[2].act(t, T, [[0, 'terror+L']], null, { blink: false });
    frameFree(R.c, 8, 4.6, lerp(1.0, 1.12, ease(t / d))); } }; };

// ---------- timeline -> shots ----------
const shots = [];
for (const sh of TL.shots) { if (shots.length && shots[shots.length - 1].name === sh.name) continue; shots.push({ name: sh.name, start: sh.t }); }
shots[0].start = 0;
shots.forEach((s, i) => { s.end = i + 1 < shots.length ? shots[i + 1].start : TL.duration; if (!B[s.name]) throw new Error('no shot ' + s.name); });
let live = null;
function freeGPU(scene) { scene.traverse(o => { if (o.material) { for (const m of [].concat(o.material)) { m.map?.dispose(); } } }); }
function inst(sh) { if (live !== sh) { if (live && live.inst) { freeGPU(live.inst.s); live.inst = null; } live = sh; } if (!sh.inst) sh.inst = B[sh.name](); return sh.inst; }

// ---------- captions + post ----------
const ov = document.createElement('canvas'); ov.width = W; ov.height = H; const og = ov.getContext('2d');
const ovTex = new THREE.CanvasTexture(ov); ovTex.colorSpace = THREE.SRGBColorSpace;
const ovScene = new THREE.Scene(); const ovCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
ovScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: ovTex, transparent: true, depthTest: false })));
const FONT = '"GraphikBlack", "Avenir Next", sans-serif';
function drawCaption(text, k) {
  const words = text.split(' ').map(w => ({ hi: w.includes('*'), w: w.replace(/\*/g, '') }));
  let size = 66; og.font = `900 ${size}px ${FONT}`; const space = size * 0.28;
  let total = words.reduce((a, w) => a + og.measureText(w.w).width, 0) + space * (words.length - 1);
  if (total > 1500) { size *= 1500 / total; og.font = `900 ${size}px ${FONT}`; total = 1500; }
  const sc = 0.88 + 0.12 * ease(k), y = 968;
  og.save(); og.translate(W / 2, y); og.scale(sc, sc); og.translate(-W / 2, -y);
  let x = W / 2 - total / 2; og.lineJoin = 'round'; og.textBaseline = 'middle';
  for (const w of words) { const ww = og.measureText(w.w).width; og.shadowColor = 'rgba(0,0,0,0.6)'; og.shadowBlur = 12; og.shadowOffsetY = 3; og.lineWidth = size * 0.2; og.strokeStyle = '#000'; og.strokeText(w.w, x, y); og.shadowColor = 'transparent'; og.fillStyle = w.hi ? '#d9f53c' : '#ffffff'; og.fillText(w.w, x, y); x += ww + space; }
  og.restore();
}
const vigC = document.createElement('canvas'); vigC.width = W; vigC.height = H; { const g = vigC.getContext('2d'); const gr = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.6)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
const grain = [0, 1, 2, 3].map(i => { const c = document.createElement('canvas'); c.width = W / 2; c.height = H / 2; const g = c.getContext('2d'); const d = g.createImageData(c.width, c.height); const R = rng(i + 7); for (let j = 0; j < d.data.length; j += 4) { const v = R() < 0.5 ? 0 : 255; d.data[j] = d.data[j + 1] = d.data[j + 2] = v; d.data[j + 3] = R() * 10; } g.putImageData(d, 0, 0); return c; });
window.renderAt = T => {
  const sh = shots.find(s => T >= s.start && T < s.end) || shots[shots.length - 1];
  const lt = T - sh.start, d = sh.end - sh.start; const I = inst(sh); I.update(lt, d, T);
  const fade = seg(T, 0, 0.2) * (1 - seg(T, TL.duration - 1.2, TL.duration - 0.2));
  renderer.clear(); renderer.render(I.s, I.c);
  og.clearRect(0, 0, W, H); og.drawImage(vigC, 0, 0); og.drawImage(grain[Math.floor(T * 15) % 4], 0, 0, W, H); I.overlay?.(og, lt, d);
  const cap = TL.caps.find(c => T >= c.t0 && T < c.t1); if (cap) drawCaption(cap.text, (T - cap.t0) / 0.1);
  if (fade < 1) { og.fillStyle = `rgba(0,0,0,${1 - fade})`; og.fillRect(0, 0, W, H); }
  ovTex.needsUpdate = true; renderer.render(ovScene, ovCam);
};
for (const f of ['/fonts/Graphik-Black.ttf', '/fonts/Caption.ttf']) { try { const ff = new FontFace('GraphikBlack', `url(${f})`); await ff.load(); document.fonts.add(ff); break; } catch (e) { } } // Caption.ttf = free Poppins Black from setup.sh
window.INFO = { duration: TL.duration, shots: shots.map(s => [s.name, +s.start.toFixed(2)]) };
window.renderAt(0.5); window.READY = true;
