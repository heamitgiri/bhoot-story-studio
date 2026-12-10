import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { TAU, rng, clamp, ease, seg, lerp, bump, keys, applyTint, plane, canvasTex } from './lib.js';
import { makeBust, CAST, BUST, K, LW, fillStroke, strokeOnly, clipTo } from './bust.js';
import * as S from './sets.js';
import { walker } from './walker.js';
import * as F from './farm.js';

const W = 1080, H = 1920;
const TL = await (await fetch('/timeline.json')).json();
{ const starts = []; let pv = null; for (const sh of TL.shots) { if (sh.name !== pv) starts.push(sh.t); pv = sh.name; } for (const l of TL.labels) { const nx = starts.find(st => st > l.t0 + 0.05); if (nx !== undefined) l.t1 = Math.min(l.t1, nx); } }
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const cam = () => new THREE.PerspectiveCamera(30, W / H, 0.1, 300);
const look = (c, x, y, z, lx, ly, lz = 0) => { c.position.set(x, y, z); c.lookAt(lx, ly, lz); };
const NIGHT_BUST = new THREE.Color(0.36, 0.4, 0.55);
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
// blinking: returns true during a ~0.12 s blink, every 2.5-4 s
const blinking = (t, seed = 0) => { const p = 3.1 + hash(seed) * 1.2; const ph = (t + hash(seed + 1) * p) % p; return ph < 0.12; };

// ---------- bust helpers ----------
function bustRig(c, exprs) {
  const all = []; for (const e of exprs) all.push(e, e + '+closed');
  const b = makeBust(c, all); b.base = exprs[0]; b.seed = c.name.length;
  b.s0 = 1; b.anim = (t, ex = b.base, blink = true) => { b.set(blink && blinking(t, b.seed) ? ex + '+closed' : ex); b.grp.scale.y = b.s0 * (1 + 0.005 * Math.sin(t * 2.1)); b.grp.rotation.z = 0.006 * Math.sin(t * 0.9 + b.seed); };
  return b;
}
function lanternGlow(size = 5, op = 0.55) { return S.glowPlane(size, '#ff9a40', op); }
function shake(t, amt) { return [Math.sin(t * 53) * amt, Math.cos(t * 41) * amt]; }

// ---------- shots ----------
// lip flap: true while a line of this voice is playing and the mouth is in an 'open' beat
const talking = (voice, T) => TL.lines.some(l => l.voice === voice && T >= l.t0 && T <= l.t1 - 0.05) && hash(Math.floor(T * 9)) > 0.35;
const B = {}; // shot builders
const N = F.FPAL.night, D = F.FPAL.day, A = F.FPAL.dawn;
const TN = new THREE.Color(0.5, 0.55, 0.72), TA = new THREE.Color(0.9, 0.82, 0.84);
function bustScene(bgFn, o = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color(o.bg || '#05070a');
  const c = cam(); s.add(bgFn());
  return { s, c };
}
function fieldShot(pal, o = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color(pal.skyTop); const c = cam();
  const f = F.fieldScene(pal, o); if (o.z) f.position.z = o.z; s.add(f);
  let m1 = null; if (o.mist) { m1 = S.mistLayer(30, 3, o.mist, 2, pal.night ? '#8090b0' : '#f0d8c0'); s.add(at(m1, 0, 0, o.mistZ ?? -1)); }
  return { s, c, f, upd(t) { f.userData.update(t); if (m1) m1.position.x = t * 0.2; } };
}
function crow(mode, x, z, pal, o = {}) {
  if (mode === 'bhola') { // same detailed face as the close-ups (bust head on the headless body), so wide and close shots match
    const g = new THREE.Group(); g.add(F.scarecrowFull('headless', o)); const r = bustRig(CAST.bholaHead, ['stare']); r.grp.scale.setScalar(0.42); r.s0 = 0.42; r.grp.position.set(0, 1.56, -0.01); g.add(r.grp); g.userData.rig = r;
    g.position.set(x, 0, z); if (pal === N) applyTint(g, TN); if (pal === A) applyTint(g, TA); return g; }
  const sc = F.scarecrowFull(mode, o); sc.position.set(x, 0, z); if (pal === N) applyTint(sc, TN); if (pal === A) applyTint(sc, TA); return sc; }
// scarecrow bust as a plane (cached per mode)
const sbCache = {}; function sbust(mode) { return sbCache[mode] || (sbCache[mode] = F.scarecrowBust(mode)); }
function sbGroup(modes) { const g = new THREE.Group(), f = {}; for (const m of modes) { const p = F.scarecrowBust(m); p.visible = false; g.add(p); f[m] = p; } return { grp: g, set(m) { for (const k in f) f[k].visible = k === m; } }; }
const BHOLA_W = { cloth: '#ddd5b8', clothS: '#b0a88c', shawl: '#6a4030' };
const VILL = [{ cloth: '#c9a24e', clothS: '#9a7a34', shawl: '#7a2a20', hair: '#2a221c' }, { cloth: '#8a9cae', clothS: '#66788a', shawl: '#3a3a2a', hair: '#9a948c' }];
function standing(x, z, flip, tint, colors = BHOLA_W) { // a villager / Bhola standing still (walker rig, no lantern)
  const wk = walker({ colors }); wk.lant.visible = false; wk.glow.visible = false; wk.update(0); wk.stand(); wk.g0.position.set(x, 0, z); if (flip) wk.g0.scale.x = -1; if (tint) applyTint(wk.hip, tint); return wk;
}

B.hook_scare = () => {
  const F0 = fieldShot(N, { mist: 0.12, moonX: 0.35, moonY: 7.2 });
  const sc = crow('eyes', 0, -2, N); F0.s.add(sc);
  return { s: F0.s, c: F0.c, update(t, d) { F0.upd(t); const k = ease(t / d); look(F0.c, 0, lerp(0.9, 1.1, k), lerp(9.5, 7.6, k), 0, 2.05, -2); sc.rotation.z = 0.01 * Math.sin(t * 1.3); } };
};
B.scare_eyes = () => {
  const { s, c } = bustScene(() => F.fieldScene(N, { front: false, moonX: -1.2, moonY: 6.5 }));
  const b = sbGroup(['evil']); b.set('evil'); s.add(b.grp); applyTint(b.grp, new THREE.Color(0.62, 0.66, 0.82));
  const mist = S.mistLayer(14, 3, 0.08, 3, '#7080a0'); s.add(at(mist, 0, 0, 0.8));
  return { s, c, update(t, d) { const [sx, sy] = shake(t, 0.02 * (1 - seg(t, 0, 0.6))); look(c, sx, 2.45 + sy, lerp(6.4, 4.6, ease(t / d)), 0, 2.45); mist.position.x = t * 0.2; } };
};
B.bhola_day = () => {
  const { s, c } = bustScene(S.dayStreet, { bg: '#d6b07a' });
  const m = bustRig({ ...CAST.bhola, name: 'bholaDay', strap: true }, ['smile']); s.add(at(m.grp, 0, 0, 0));
  return { s, c, update(t, d) { m.anim(t, 'smile'); look(c, 0, 2.4, lerp(7.6, 6.8, ease(t / d)), 0, 2.4); } };
};
B.field_day = () => {
  const F0 = fieldShot(D, { hutX: -2.6, hutZ: -8 });
  const sc = crow('blank', 0.5, -1.5, D); sc.scale.setScalar(0.74); F0.s.add(sc);
  const wk = standing(-0.75, -1.3, false); F0.s.add(wk.g0);
  return { s: F0.s, c: F0.c, update(t, d) { F0.upd(t); const k = ease(t / d); const wt = 1.4;
    if (t < wt) { wk.g0.position.x = -1.95 + t * 0.85; wk.update(t); } else { wk.g0.position.x = -1.95 + wt * 0.85; wk.stand(); wk.head.rotation.z = 0.1; }
    look(F0.c, lerp(-0.4, 0.0, k), 1.6, lerp(9.0, 8.0, k), lerp(-0.2, 0.05, k), 1.45, -1.4); } };
};
function dadiShot(expr) {
  const { s, c } = bustScene(() => { const g = F.fieldScene(D, { front: false, hutX: -3, hutZ: -10 }); return g; }); // no scarecrow behind Dadi: it sat on her outline (tangent) and was cut by the frame
  const m = bustRig(CAST.dadi, [expr]); s.add(at(m.grp, 0, 0, 0));
  return { s, c, m };
}
B.dadi_shock = () => { const R = dadiShot('shock'); return { s: R.s, c: R.c, update(t, d) { R.m.anim(t, 'shock'); R.m.grp.position.x = 0.006 * Math.sin(t * 40) * (1 - seg(t, 0, 1)); look(R.c, 0, 2.4, lerp(7.4, 6.6, ease(t / d)), 0, 2.4); } }; };
B.dadi_warn = () => { const R = dadiShot('warn'); const m2 = bustRig(CAST.dadi, ['grim']); R.s.add(m2.grp); return { s: R.s, c: R.c, update(t, d, T) { const talk = talking('dadi', T); R.m.anim(t, 'warn'); m2.anim(t, 'grim'); R.m.grp.visible = talk; m2.grp.visible = !talk; look(R.c, 0.05, 2.45, lerp(6.8, 5.6, ease(t / d)), 0.05, 2.45); } }; };
B.bhola_laugh = () => {
  const { s, c } = bustScene(() => F.fieldScene(D, { front: false, hutX: 3, hutZ: -10 }));
  const m = bustRig(CAST.bhola, ['laugh']); s.add(at(m.grp, 0, 0, 0));
  return { s, c, update(t, d) { m.anim(t, 'laugh'); m.grp.position.y = 0.012 * Math.abs(Math.sin(t * 14)); look(c, 0, 2.4, lerp(7.4, 6.8, ease(t / d)), 0, 2.4); } };
};
B.paint_face = () => {
  const { s, c } = bustScene(() => F.fieldScene(N, { front: false }));
  const b = sbGroup(['blank', 'e1', 'e2', 'eyes']); s.add(b.grp); applyTint(b.grp, new THREE.Color(0.8, 0.7, 0.62));
  const lg = lanternGlow(4, 0.45); s.add(at(lg, -1.1, 1.6, 0.6));
  const hand = F.charcoalHand(); hand.scale.setScalar(0.55); s.add(hand); applyTint(hand, new THREE.Color(0.85, 0.72, 0.62));
  return { s, c, update(t, d) {
    const k = t / d; b.set(k < 0.22 ? 'blank' : k < 0.45 ? 'e1' : k < 0.68 ? 'e2' : 'eyes');
    // tip traces the feature being drawn: left eye, right eye, smile, then pulls away
    let x, y; const loop = (cx, cy, r, u) => [cx + Math.cos(u * TAU * 1.5) * r, cy + Math.sin(u * TAU * 1.5) * r * 1.1];
    if (k < 0.22) [x, y] = loop(-0.2, 2.42, 0.09, k / 0.22); else if (k < 0.45) [x, y] = loop(0.2, 2.42, 0.09, (k - 0.22) / 0.23); else if (k < 0.68) { const u = (k - 0.45) / 0.23; x = lerp(-0.24, 0.24, u); y = 2.2 - Math.sin(u * Math.PI) * 0.07; } else { const u = seg(k, 0.68, 0.85); x = lerp(0.24, 0.9, u); y = lerp(2.2, 1.4, u); }
    hand.position.set(x, y, 0.25); lg.children[0].material.opacity = 0.42 + 0.05 * Math.sin(t * 13);
    look(c, 0, 2.3, lerp(5.6, 4.6, ease(k)), 0, 2.28); } };
};
B.night_field = () => {
  const F0 = fieldShot(N, { mist: 0.18 });
  const sc = crow('eyes', 0.3, -3.0, N); F0.s.add(sc);
  return { s: F0.s, c: F0.c, update(t, d) { F0.upd(t); const r = F0.f.userData.rows[2]; r.position.x = 0.04 * Math.sin(t * 9) * bump(t, 0.6, 2.6); const k = ease(t / d); look(F0.c, lerp(-0.3, 0.1, k), 2.2, lerp(13, 11.5, k), 0.1, 1.5, -3); } };
};
B.scare_moved = () => {
  const F0 = fieldShot(A, { mist: 0.15, hutX: -2.8, hutZ: -9 });
  const sc = crow('eyes', 0.1, -0.6, A); F0.s.add(sc);
  const old = F.emptyPole(); // the old hole: just a dark mound + scattered straw (no pole)
  const hole = S.layer(1.2, 0.4, 200, g => { g.fillStyle = 'rgba(30,20,15,0.85)'; g.beginPath(); g.ellipse(0.6, 0.2, 0.18, 0.07, 0, 0, TAU); g.fill(); g.strokeStyle = '#c8a860'; g.lineWidth = 0.012; for (let i = 0; i < 18; i++) { const x = 0.2 + Math.random() * 0.8; g.beginPath(); g.moveTo(x, 0.22 + Math.random() * 0.1); g.lineTo(x + 0.08, 0.2 + Math.random() * 0.1); g.stroke(); } }, 0.6, 0.2);
  hole.rotation.x = -Math.PI / 2; F0.s.add(at(hole, -0.5, 0.01, -2.6));
  return { s: F0.s, c: F0.c, update(t, d) { F0.upd(t); const k = ease(t / d); look(F0.c, lerp(-0.6, 0.1, k), lerp(2.4, 1.8, k), lerp(9.5, 7.2, k), lerp(-0.3, 0.1, k), 1.3, -1.4); } };
};
B.dogs = () => {
  const F0 = fieldShot(N, { mist: 0.1, hutX: 1.7, hutZ: -3.2, gap: [0, 0] });
  const sc = crow('eyes', -1.6, -9, N); F0.s.add(sc);
  const dg = [F.dog('howl'), F.dog('howl')]; dg.forEach((g, i) => { g.scale.set(-0.75, 0.75, 1); applyTint(g, TN); F0.s.add(at(g, 0.55 + i * 0.55, 0, -1.4 - i * 0.5)); });
  const win = S.glowPlane(2.2, '#ffa050', 0.25); F0.s.add(at(win, 1.6, 1.3, -3.0));
  return { s: F0.s, c: F0.c, update(t, d) { F0.upd(t); dg.forEach((g, i) => { g.rotation.z = -0.03 * Math.sin(t * 2 + i * 2); }); const k = ease(t / d); look(F0.c, lerp(1.3, 0.8, k), 0.9, lerp(7.2, 6.4, k), lerp(0.4, 0.1, k), 1.2, -3); } };
};
B.scare_turned = () => {
  const F0 = fieldShot(A, { mist: 0.12, hutX: 2.4, hutZ: -6.5 });
  const sc = crow('turn', -0.2, -1.6, A, { turn: true }); F0.s.add(sc);
  return { s: F0.s, c: F0.c, update(t, d) { F0.upd(t); const k = ease(t / d); look(F0.c, lerp(0.3, -0.1, k), lerp(1.8, 2.3, k), lerp(9.0, 4.6, k), lerp(0.4, -0.15, k), lerp(1.4, 2.3, k), -1.6); } };
};
B.bhola_bed = () => {
  const { s, c } = bustScene(S.roomNight);
  const m = bustRig(CAST.bhola, ['alert']); s.add(at(m.grp, 0, 0, 0)); applyTint(m.grp, new THREE.Color(0.45, 0.5, 0.7));
  const moon = S.glowPlane(5, '#90a8e0', 0.25); s.add(at(moon, 1.4, 3.6, 0.5));
  return { s, c, update(t, d) { m.anim(t, 'alert'); const knock = [0.9, 1.15, 1.4].some(k => t > k && t < k + 0.06); const [sx, sy] = shake(t, knock ? 0.012 : 0); look(c, sx, 2.4 + sy, lerp(7.8, 6.8, ease(t / d)), 0, 2.4); } };
};
B.window_scare = () => {
  const s = new THREE.Scene(); s.background = new THREE.Color(N.skyTop); const c = cam();
  const f = F.fieldScene(N, { front: false, moonX: 1.0, moonY: 7.5 }); f.position.z = -2; s.add(f);
  const b = sbGroup(['evil']); b.set('evil'); b.grp.position.set(0, 1.0, -1.2); s.add(b.grp); applyTint(b.grp, new THREE.Color(0.6, 0.64, 0.8));
  const wall = F.windowWall(); s.add(at(wall, 0, 2.8, 0)); applyTint(wall, new THREE.Color(0.8, 0.85, 1));
  return { s, c, update(t, d) { const k = ease(t / d); const app = seg(t, 0.0, 0.25); b.grp.position.x = lerp(0.9, 0, app); b.grp.position.y = 1.0 + 0.02 * Math.sin(t * 2);
    const [sx, sy] = shake(t, 0.025 * (1 - seg(t, 0, 0.7))); look(c, sx, 3.35 + sy, lerp(8.6, 7.0, k), 0, 3.35, -0.5); } };
};
B.walk_lantern = () => {
  const F0 = fieldShot(N, { mist: 0.2, hutX: -4.5, hutZ: -7 });
  const wk = walker({ colors: BHOLA_W }); F0.s.add(at(wk.g0, -2, 0, 0.3)); applyTint(wk.hip, new THREE.Color(0.62, 0.62, 0.74)); wk.lant.traverse(o => { if (o.material) o.material.color.set('#ffffff'); });
  return { s: F0.s, c: F0.c, update(t, d) { F0.upd(t); wk.g0.position.x = -1.6 + t * 1.35; wk.update(t * 1.35); const cx = wk.g0.position.x + 0.55; look(F0.c, cx, 1.25, lerp(8.0, 7.6, ease(t / d)), cx, 0.9); } };
};
B.empty_pole = () => {
  const F0 = fieldShot(N, { mist: 0.2 });
  const p = F.emptyPole(); applyTint(p, TN); F0.s.add(at(p, 0.1, 0, -2.2));
  const lg = lanternGlow(2.6, 0.28); F0.s.add(at(lg, -1.1, 0.5, 1.8));
  return { s: F0.s, c: F0.c, update(t, d) { F0.upd(t); lg.children[0].material.opacity = 0.26 + 0.04 * Math.sin(t * 15); const k = ease(t / d); look(F0.c, lerp(-0.3, 0.05, k), 1.7, lerp(8.8, 6.6, k), 0.05, 1.6, -2.2); } };
};
function bholaNight(expr) {
  const { s, c } = bustScene(() => F.fieldScene(N, { front: false, moonX: -1.5, moonY: 7 }));
  const behind = F.scarecrowFull('evil'); applyTint(behind, new THREE.Color(0.16, 0.18, 0.27)); behind.scale.setScalar(1.15); s.add(at(behind, 0.95, 0.35, -1.6)); // head peeks out from behind Bhola's head (clear overlap, fully inside the frame)
  const m = bustRig(CAST.bhola, [expr]); s.add(at(m.grp, 0, 0, 0)); applyTint(m.grp, NIGHT_BUST);
  const lg = lanternGlow(5, 0.4); s.add(at(lg, -0.9, 0.7, 0.8));
  return { s, c, m, behind, lg };
}
B.bhola_terror = () => { const R = bholaNight('scared'); return { s: R.s, c: R.c, update(t, d) { R.m.anim(t, 'scared'); R.behind.position.y = lerp(-0.5, 0.35, ease(t / d)); R.lg.children[0].material.opacity = 0.38 + 0.06 * Math.sin(t * 15); look(R.c, 0.3, 2.4, lerp(7.4, 6.4, ease(t / d)), 0.3, 2.4); } }; };
B.hand_shoulder = () => {
  const R = bholaNight('terror'); R.behind.position.y = 0.35;
  const hand = F.strawHand(); hand.scale.setScalar(1.05); applyTint(hand, new THREE.Color(0.75, 0.75, 0.85)); R.s.add(hand);
  return { s: R.s, c: R.c, update(t, d) { R.m.anim(t, 'terror', false); const k = seg(t, 0, 0.35); hand.position.set(lerp(1.6, 0.47, k), lerp(2.2, 1.2, k), 0.15); hand.rotation.z = 0.02 * Math.sin(t * 3);
    const [sx, sy] = shake(t, 0.03 * (1 - seg(t, 0.3, 1.2))); look(R.c, 0.32 + sx, 2.15 + sy, lerp(6.8, 5.9, ease(t / d)), 0.32, 2.05); } };
};
B.villagers_field = () => {
  const F0 = fieldShot(A, { mist: 0.18, hutX: -3, hutZ: -9 });
  const sc = crow('bhola', 0, -2.2, A); F0.s.add(sc);
  const v1 = standing(-1.35, -0.6, false, TA, VILL[0]), v2 = standing(-0.75, -1.3, false, TA, VILL[1]); F0.s.add(v1.g0, v2.g0);
  return { s: F0.s, c: F0.c, update(t, d) { F0.upd(t); const k = ease(t / d); v1.head.rotation.z = 0.14; v2.head.rotation.z = 0.2; look(F0.c, -0.35, 1.7, lerp(10.5, 8.8, k), -0.3, 1.5, -1.8); } };
};
function scareBustShot(pal) {
  const { s, c } = bustScene(() => F.fieldScene(pal, { front: false }));
  const m = bustRig(CAST.bholaScare, ['stare']); s.add(at(m.grp, 0, 0, 0)); applyTint(m.grp, pal === N ? new THREE.Color(0.3, 0.34, 0.5) : new THREE.Color(0.95, 0.88, 0.88));
  return { s, c, m };
}
B.bhola_scare = () => { const R = scareBustShot(A); return { s: R.s, c: R.c, update(t, d) { R.m.anim(t, 'stare', false); look(R.c, 0, 2.4, lerp(7.6, 6.4, ease(t / d)), 0, 2.4); } }; };
B.blink_close = () => { const R = scareBustShot(A); return { s: R.s, c: R.c, update(t, d) { const bl = (t > 0.9 && t < 1.15) || (t > d - 0.9 && t < d - 0.7); R.m.set(bl ? 'stare+closed' : 'stare'); look(R.c, 0, 2.38, lerp(5.4, 4.3, ease(t / d)), 0, 2.38); } }; };
B.dadi_diya = () => {
  const { s, c } = bustScene(() => { const g = F.fieldScene(N, { front: false, hutX: 3, hutZ: -10 }); return g; });
  const m = bustRig(CAST.dadi, ['grim']); s.add(at(m.grp, 0, 0, 0)); applyTint(m.grp, new THREE.Color(0.62, 0.55, 0.55));
  const dy = F.diyaHands(); dy.scale.setScalar(1.35); applyTint(dy, new THREE.Color(0.85, 0.72, 0.62)); s.add(at(dy, 0.0, 1.46, 1.0));
  const halo = S.glowPlane(1.0, '#ffc070', 0.8); s.add(at(halo, 0.43, 1.84, 1.05)); const pool = S.glowPlane(5, '#ff9a40', 0.35); s.add(at(pool, 0.3, 1.75, 1.0));
  return { s, c, update(t, d) { m.anim(t, 'grim'); halo.children[0].material.opacity = 0.7 + 0.15 * Math.sin(t * 17); pool.children[0].material.opacity = 0.32 + 0.04 * Math.sin(t * 11); look(c, 0, 2.2, lerp(7.6, 6.8, ease(t / d)), 0, 2.15); } };
};
B.end_scare = () => {
  // wide push on the Bhola-faced scarecrow, then a cut to the detailed close-up: it stares, blinks once, hit
  const F0 = fieldShot(N, { mist: 0.2, moonX: 0.6, moonY: 7.8 });
  const sc = crow('bhola', 0, -2, N); F0.s.add(sc);
  const R = scareBustShot(N);
  const o = { s: F0.s, c: F0.c, update(t, d) { F0.upd(t); const cut = d * 0.5;
    if (t < cut) { o.s = F0.s; o.c = F0.c; const k = ease(t / cut); look(F0.c, 0, lerp(1.6, 2.2, k), lerp(9.5, 5.5, k), 0, lerp(1.9, 2.3, k), -2); }
    else { o.s = R.s; o.c = R.c; const u = t - cut, k = ease(u / (d - cut)); const bl = u > 1.3 && u < 1.5; R.m.set(bl ? 'stare+closed' : 'stare');
      const [sx, sy] = shake(t, t > d - 1.3 && t < d - 1.0 ? 0.02 : 0); look(R.c, sx, 2.42 + sy, lerp(5.6, 3.9, k), 0, 2.42); } } };
  return o;
};

// ---------- timeline -> shots ----------
const shots = [];
for (const sh of TL.shots) { if (shots.length && shots[shots.length - 1].name === sh.name) continue; shots.push({ name: sh.name, start: sh.t }); }
shots[0].start = 0;
shots.forEach((s, i) => { s.end = i + 1 < shots.length ? shots[i + 1].start : TL.duration; s.inst = B[s.name](); if (!s.inst) throw new Error('no shot ' + s.name); });

// ---------- overlay: captions (border + labels switched off) ----------
const SHOW_LABELS = false, SHOW_BORDER = false;
const ov = document.createElement('canvas'); ov.width = W; ov.height = H; const og = ov.getContext('2d');
const ovTex = new THREE.CanvasTexture(ov); ovTex.colorSpace = THREE.SRGBColorSpace;
const ovScene = new THREE.Scene(); const ovCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
ovScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: ovTex, transparent: true, depthTest: false })));
const border = document.createElement('canvas'); border.width = W; border.height = H;
(() => {
  const g = border.getContext('2d'), B = 36;
  g.fillStyle = '#3a120e'; g.fillRect(0, 0, W, H); g.clearRect(B, B, W - 2 * B, H - 2 * B);
  const tri = (x, y, s, up, col) => { g.fillStyle = col; g.beginPath(); if (up) { g.moveTo(x - s, y + s * 0.8); g.lineTo(x, y - s * 0.8); g.lineTo(x + s, y + s * 0.8); } else { g.moveTo(x - s, y - s * 0.8); g.lineTo(x, y + s * 0.8); g.lineTo(x + s, y - s * 0.8); } g.fill(); };
  const run = (len, f) => { for (let i = 0; i * 22 < len; i++) f(i); };
  run(W, i => { const x = 11 + i * 22; tri(x, 12, 7, i % 2 === 0, '#e0a63e'); tri(x, H - 12, 7, i % 2 === 1, '#e0a63e'); tri(x, 27, 4, i % 2 === 1, '#c2402c'); tri(x, H - 27, 4, i % 2 === 0, '#c2402c'); });
  run(H, i => { const y = 11 + i * 22; g.save(); g.translate(12, y); g.rotate(Math.PI / 2); tri(0, 0, 7, i % 2 === 0, '#e0a63e'); g.restore(); g.save(); g.translate(W - 12, y); g.rotate(-Math.PI / 2); tri(0, 0, 7, i % 2 === 0, '#e0a63e'); g.restore(); g.save(); g.translate(27, y); g.rotate(Math.PI / 2); tri(0, 0, 4, i % 2 === 1, '#c2402c'); g.restore(); g.save(); g.translate(W - 27, y); g.rotate(-Math.PI / 2); tri(0, 0, 4, i % 2 === 1, '#c2402c'); g.restore(); });
  g.strokeStyle = '#e0a63e'; g.lineWidth = 2; g.strokeRect(B - 1, B - 1, W - 2 * B + 2, H - 2 * B + 2);
  g.strokeStyle = '#120604'; g.lineWidth = 3; g.strokeRect(B + 2, B + 2, W - 2 * B - 4, H - 2 * B - 4);
  for (const [x, y] of [[18, 18], [W - 18, 18], [18, H - 18], [W - 18, H - 18]]) { g.fillStyle = '#3a120e'; g.fillRect(x - 16, y - 16, 32, 32); g.fillStyle = '#e0a63e'; g.beginPath(); g.moveTo(x, y - 13); g.lineTo(x + 13, y); g.lineTo(x, y + 13); g.lineTo(x - 13, y); g.fill(); g.fillStyle = '#c2402c'; g.beginPath(); g.moveTo(x, y - 6); g.lineTo(x + 6, y); g.lineTo(x, y + 6); g.lineTo(x - 6, y); g.fill(); }
})();
const FONT = '"GraphikBlack", "Avenir Next", sans-serif';
function drawCaption(text, k) {
  const words = text.split(' ').map(w => ({ hi: w.includes('*'), w: w.replace(/\*/g, '') }));
  let size = 92; og.font = `900 ${size}px ${FONT}`;
  const space = size * 0.28; let total = words.reduce((a, w) => a + og.measureText(w.w).width, 0) + space * (words.length - 1);
  if (total > 950) { size *= 950 / total; og.font = `900 ${size}px ${FONT}`; total = 950; }
  const sc = 0.86 + 0.14 * ease(k); const y = 1555;
  og.save(); og.translate(W / 2, y); og.scale(sc, sc); og.translate(-W / 2, -y);
  let x = W / 2 - total / 2;
  og.lineJoin = 'round'; og.textBaseline = 'middle';
  for (const w of words) {
    const ww = og.measureText(w.w).width;
    og.shadowColor = 'rgba(0,0,0,0.6)'; og.shadowBlur = 14; og.shadowOffsetY = 4;
    og.lineWidth = size * 0.2; og.strokeStyle = '#000'; og.strokeText(w.w, x, y);
    og.shadowColor = 'transparent';
    og.fillStyle = w.hi ? '#d9f53c' : '#ffffff'; og.fillText(w.w, x, y);
    x += ww + space;
  }
  og.restore();
}
function drawLabel(L, k) {
  og.save(); og.globalAlpha = ease(k); og.textBaseline = 'alphabetic'; og.lineJoin = 'round';
  const bigSize = 84; og.font = `900 ${bigSize}px ${FONT}`; const bw = og.measureText(L.big).width;
  og.font = `900 30px ${FONT}`; const sw = og.measureText(L.small).width;
  const right = 1000, x = right - Math.max(bw, sw, 0) + (1 - ease(k)) * 30;
  const y0 = 200;
  const txt = (t, size, col, y) => { og.font = `900 ${size}px ${FONT}`; og.shadowColor = 'rgba(0,0,0,0.7)'; og.shadowBlur = 10; og.lineWidth = size * 0.12; og.strokeStyle = 'rgba(0,0,0,0.6)'; og.strokeText(t, x, y); og.shadowColor = 'transparent'; og.fillStyle = col; og.fillText(t, x, y); };
  txt(L.small, 30, '#f0a040', y0);
  txt(L.big, bigSize, '#ffffff', y0 + 82);
  if (L.sub) txt(L.sub, 30, '#ffffff', y0 + 124);
  og.restore();
}
function drawOverlay(T) {
  og.clearRect(0, 0, W, H);
  const cap = TL.caps.find(c => T >= c.t0 && T < c.t1);
  if (cap) drawCaption(cap.text, (T - cap.t0) / 0.1);
  // no top-right labels and no frame border (user: never use them)
  const lab = SHOW_LABELS && TL.labels.find(l => T >= l.t0 && T < l.t1);
  if (lab) drawLabel(lab, (T - lab.t0) / 0.3);
  if (SHOW_BORDER) og.drawImage(border, 0, 0);
  ovTex.needsUpdate = true;
}

// ---------- post ----------
const Post = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, fade: { value: 1 }, vig: { value: 0.55 }, flash: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time, fade, vig, flash; varying vec2 vUv;
    float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb;
      float d = distance(vUv, vec2(0.5, 0.48)); c *= 1.0 - vig * smoothstep(0.3, 0.8, d);
      c += (hash(floor(vUv * vec2(540.0, 960.0)) + vec2(mod(floor(time * 15.0), 50.0) * 13.0, 1.0)) - 0.5) * 0.035;
      c = mix(c, vec3(1.0), flash);
      gl_FragColor = vec4(c * fade, 1.0); }`,
};
const composer = new EffectComposer(renderer);
const rp = new RenderPass(new THREE.Scene(), cam()); composer.addPass(rp);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.35, 0.5, 0.85); composer.addPass(bloom);
composer.addPass(new OutputPass());
const post = new ShaderPass(Post); composer.addPass(post);
renderer.autoClear = false;

window.renderAt = (T) => {
  const sh = shots.find(s => T >= s.start && T < s.end) || shots[shots.length - 1];
  const lt = T - sh.start, d = sh.end - sh.start;
  sh.inst.update(lt, d, T);
  rp.scene = sh.inst.s; rp.camera = sh.inst.c;
  post.uniforms.time.value = T;
  post.uniforms.fade.value = seg(T, 0, 0.35) * (1 - seg(T, TL.duration - 0.9, TL.duration - 0.1));
  post.uniforms.flash.value = ['scare_eyes', 'window_scare', 'hand_shoulder'].includes(sh.name) ? 0.5 * (1 - seg(lt, 0, 0.12)) : 0;
  renderer.clear(); composer.render();
  drawOverlay(T); renderer.render(ovScene, ovCam);
};
const ff = new FontFace('GraphikBlack', 'url(/fonts/Graphik-Black.ttf)'); await ff.load(); document.fonts.add(ff);
window.INFO = { duration: TL.duration, shots: shots.map(s => [s.name, +s.start.toFixed(2)]) };
window.renderAt(0.5);
window.READY = true;
