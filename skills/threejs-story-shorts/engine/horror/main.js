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
const B = {}; // shot builders
const N = S.PAL.night;

function bustScene(bgFn, o = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color(o.bg || '#05070a');
  const c = cam(); s.add(bgFn());
  return { s, c };
}
B.hook_mohan = () => {
  const { s, c } = bustScene(S.darkStone);
  const m = bustRig(CAST.mohan, ['scared']); s.add(at(m.grp, 0, 0, 0)); applyTint(m.grp, NIGHT_BUST);
  const lg = lanternGlow(6, 0.4); s.add(at(lg, -0.9, 0.6, 0.6));
  const mist = S.mistLayer(14, 6, 0.07, 3, '#7080a0'); s.add(at(mist, 0, 0, -1));
  const dust = S.dustMotes(60, [-3, 0, -1, 6, 5, 2]); s.add(dust);
  return { s, c, update(t, d) { m.anim(t, 'scared'); look(c, 0, 2.35, lerp(7.6, 6.6, ease(t / d)), 0, 2.35); lg.children[0].material.opacity = 0.38 + 0.05 * Math.sin(t * 13); mist.position.x = t * 0.15; dust.userData.update(t); } };
};
B.hook_ghost = () => {
  const { s, c } = bustScene(S.darkStone);
  const gh = bustRig(CAST.ghost, ['ghost']); s.add(at(gh.grp, 0.95, 0.25, -0.9)); applyTint(gh.grp, new THREE.Color(0.75, 0.78, 0.85));
  const m = bustRig(CAST.mohan, ['terror']); s.add(at(m.grp, -0.25, 0, 0)); applyTint(m.grp, NIGHT_BUST);
  const lg = lanternGlow(6, 0.4); s.add(at(lg, -1.1, 0.6, 0.6));
  const mist = S.mistLayer(14, 6, 0.07, 5, '#7080a0'); s.add(at(mist, 0, 0, -0.5));
  return { s, c, update(t, d) {
    m.anim(t, 'terror'); gh.anim(t, 'ghost', false);
    const op = seg(t, 0.05, 0.6); gh.grp.traverse(o => { if (o.material) o.material.opacity = op; });
    gh.grp.position.y = 0.25 + (1 - op) * 0.3;
    const [sx, sy] = shake(t, 0.02 * (1 - seg(t, 0, 0.8)));
    look(c, 0.25 + sx, 2.45 + sy, lerp(7.2, 6.4, ease(t / d)), 0.25, 2.45); mist.position.x = -t * 0.2;
  } };
};
B.village = () => {
  const s = new THREE.Scene(); s.background = new THREE.Color(N.skyTop); const c = cam();
  const v = S.village(N); s.add(v);
  const dust = S.dustMotes(40, [-4, 0, -6, 8, 6, 6], '#c8d4f0', 0.05); s.add(dust);
  return { s, c, update(t, d) { const k = ease(t / d); look(c, lerp(-0.6, 0.4, k), 2.6, lerp(16, 14.5, k), lerp(-0.6, 0.4, k), 3.2, -10); v.userData.clouds.forEach((cl, i) => cl.position.x = (i ? 3 : 0) + t * (0.25 + i * 0.15)); dust.userData.update(t); } };
};
function wellShot(pal, o = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color(pal.skyTop); const c = cam();
  const w = S.wellScene(pal, o); s.add(w);
  const m1 = S.mistLayer(20, 4, (o.mist ?? 0.22) * 0.45, 2, o.mistCol || '#8090b0'); s.add(at(m1, 0, 0, 0.6));
  const m2 = S.mistLayer(20, 3, (o.mist ?? 0.22) * 0.35, 7, o.mistCol || '#8090b0'); s.add(at(m2, 0, 0, -1.5));
  let eerie = null; if (o.eerie) { eerie = S.glowPlane(2.2, '#5fb090', 0.22); eerie.scale.y = 0.45; s.add(at(eerie, 0.2, 1.75, -0.45)); }
  return { s, c, w, m1, m2, eerie, upd(t) { w.userData.clouds.forEach(cl => cl.position.x = t * 0.3); m1.position.x = t * 0.25; m2.position.x = -t * 0.18; if (eerie) eerie.children[0].material.opacity = 0.22 + 0.1 * Math.sin(t * 3); } };
}
B.well_night = () => { const W0 = wellShot(N); return { s: W0.s, c: W0.c, update(t, d) { W0.upd(t); const k = ease(t / d); look(W0.c, 0.2, 1.9, lerp(10.5, 8.6, k), 0.2, 1.8); } }; };
B.well_mist = () => { const W0 = wellShot(N, { mist: 0.3, eerie: true, mistCol: '#7a9aa0' }); return { s: W0.s, c: W0.c, update(t, d) { W0.upd(t); const k = ease(t / d); look(W0.c, 0.2, 1.6, lerp(8.2, 6.9, k), 0.2, 1.3); } }; };
B.end_well = () => { const W0 = wellShot(N, { mist: 0.35 }); return { s: W0.s, c: W0.c, update(t, d) { W0.upd(t); const k = ease(t / d); look(W0.c, 0.2, lerp(1.8, 2.6, k), lerp(9.0, 5.2, k), 0.2, lerp(1.6, 1.0, k)); } }; };
B.well_dawn = () => {
  const D = S.PAL.dawn; const W0 = wellShot(D, { mist: 0.35, mistCol: '#e8d0d8', moon: [-3, 7.5], stars: false });
  const l = S.lanternSprite(false, true); l.scale.setScalar(0.75); l.rotation.z = -Math.PI / 2; W0.s.add(at(l, 1.2, 0.27, 0.5)); // lying on its side, resting on the ground
  const sh = S.layer(1.2, 0.3, 100, g => { g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(0.6, 0.15, 0.5, 0.08, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(220,230,240,0.8)'; for (const [x, y] of [[0.1, 0.14], [0.18, 0.18], [1.05, 0.16]]) { g.beginPath(); g.moveTo(x, y - 0.03); g.lineTo(x + 0.03, y); g.lineTo(x, y + 0.02); g.closePath(); g.fill(); } }, 0.6, 0.15); W0.s.add(at(sh, 1.57, 0.01, 0.48));
  return { s: W0.s, c: W0.c, update(t, d) { W0.upd(t); const k = ease(t / d); look(W0.c, lerp(0.6, 1.0, k), 1.5, lerp(8.5, 6.8, k), lerp(0.6, 1.1, k), 1.0); } };
};
B.gauri = () => {
  const { s, c } = bustScene(S.havelWarm, { bg: '#a77d4a' });
  const g = bustRig(CAST.gauri, ['smile', 'neutral']); s.add(at(g.grp, 0, 0, 0));
  const lamp = S.glowPlane(4, '#ffc070', 0.25); s.add(at(lamp, -1.2, 4.2, 0.3));
  return { s, c, update(t, d) { g.anim(t, t < d * 0.55 ? 'smile' : 'neutral'); look(c, 0, 2.4, lerp(7.4, 6.5, ease(t / d)), 0, 2.4); } };
};
function wellTop(o = {}) {
  const s = new THREE.Scene(); s.background = new THREE.Color('#000'); const c = cam();
  const water = S.waterDisc(); s.add(at(water, 0, 0, -0.6));
  const refl = new THREE.Group(); s.add(at(refl, 0, 0, -0.5));
  const ring = S.wellTopRing(N); s.add(at(ring, 0, 0, 0));
  const rip = []; const rt = S.rippleTex(); for (let i = 0; i < 3; i++) { const r = plane(rt, 2, 2, 1, 1, { glow: true, opacity: 0 }); s.add(at(r, 0, 0, -0.45)); rip.push(r); }
  const lg = S.glowPlane(2.2, '#ff9a40', o.lantern ?? 0); s.add(at(lg, -0.2, 0.25, -0.4));
  return { s, c, refl, rip, lg, water };
}
// red odhni cloth with gold border + buti dots + folds (shared by the fall and the floating shot)
function odhniCloth(w = 1.0, h = 0.7, dark = 1) {
  const red = new THREE.Color('#b8282a').multiplyScalar(dark).getStyle(), redS = new THREE.Color('#7a1418').multiplyScalar(dark).getStyle();
  return S.layer(w, h, 360, g => {
    const sh = g => { g.moveTo(0.05 * w, 0.2 * h); g.bezierCurveTo(0.3 * w, 0.02 * h, 0.6 * w, 0.18 * h, 0.95 * w, 0.08 * h); g.bezierCurveTo(0.9 * w, 0.4 * h, 0.98 * w, 0.7 * h, 0.9 * w, 0.95 * h);
      g.bezierCurveTo(0.65 * w, 0.82 * h, 0.35 * w, 0.98 * h, 0.08 * w, 0.88 * h); g.bezierCurveTo(0.12 * w, 0.65 * h, 0.0 * w, 0.4 * h, 0.05 * w, 0.2 * h); g.closePath(); };
    fillStroke(g, sh, red, LW * 1.1);
    clipTo(g, sh, () => {
      for (const [x0, x1] of [[0.3, 0.25], [0.55, 0.6], [0.75, 0.72]]) { g.fillStyle = redS; g.beginPath(); g.moveTo(x0 * w, 0.1 * h); g.bezierCurveTo((x0 + 0.06) * w, 0.4 * h, (x1 - 0.05) * w, 0.6 * h, x1 * w, 0.95 * h); g.lineTo((x1 + 0.05) * w, 0.95 * h); g.bezierCurveTo((x1 + 0.0) * w, 0.6 * h, (x0 + 0.1) * w, 0.4 * h, (x0 + 0.04) * w, 0.1 * h); g.closePath(); g.fill(); }
      g.fillStyle = '#e8b84a'; const R = rng(4); for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(R() * w, R() * h, 0.008, 0, TAU); g.fill(); }
      strokeOnly(g, g => { g.moveTo(0.06 * w, 0.84 * h); g.bezierCurveTo(0.35 * w, 0.94 * h, 0.65 * w, 0.78 * h, 0.92 * w, 0.9 * h); }, 0.05, '#e2a83a');
      strokeOnly(g, g => { g.moveTo(0.06 * w, 0.78 * h); g.bezierCurveTo(0.35 * w, 0.88 * h, 0.65 * w, 0.72 * h, 0.92 * w, 0.84 * h); }, LW * 0.7, '#f6dc90');
      strokeOnly(g, g => { g.moveTo(0.08 * w, 0.26 * h); g.bezierCurveTo(0.3 * w, 0.1 * h, 0.6 * w, 0.24 * h, 0.94 * w, 0.14 * h); }, 0.03, '#e2a83a');
    });
  }, w / 2, h / 2);
}
B.well_fall = () => {
  // side view on the rim at night: the odhni flutters down past the rim into the black opening, water splashes up
  const W0 = wellShot(N, { mist: 0.18 });
  const well = W0.w.userData.well; well.userData.back.traverse(m => { if (m.isMesh) m.renderOrder = 1; }); well.userData.front.traverse(m => { if (m.isMesh) m.renderOrder = 3; }); const rimY = well.userData.mouthY * well.scale.y; // world y of the rim
  const cloth = odhniCloth(); cloth.traverse(m => { if (m.isMesh) m.renderOrder = 2; }); W0.s.add(at(cloth, 0.2, 3.2, -0.499));
  const drops = []; for (let i = 0; i < 14; i++) { const d = S.layer(0.1, 0.14, 200, g => fillStroke(g, g => { g.moveTo(0.05, 0.01); g.quadraticCurveTo(0.09, 0.09, 0.05, 0.13); g.quadraticCurveTo(0.01, 0.09, 0.05, 0.01); }, 'rgba(200,220,235,0.9)', LW * 0.4, 'rgba(40,50,60,0.9)'), 0.05, 0.07); d.traverse(m => { if (m.isMesh) m.renderOrder = 4; }); W0.s.add(at(d, 0.2, rimY, -0.49)); drops.push([d, (hash(i) - 0.5) * 2.4, 1.0 + hash(i + 9) * 2.0]); }
  return { s: W0.s, c: W0.c, update(t, d) { W0.upd(t);
    const f = clamp(t / 0.7), y = lerp(3.3, rimY - 0.55, f * f); cloth.visible = y > rimY - 0.5;
    cloth.position.set(0.2 + 0.25 * Math.sin(t * 5), y, -0.499); cloth.rotation.z = 0.5 * Math.sin(t * 4.2) - f * 0.6; cloth.scale.set(0.68 * (1 + 0.18 * Math.sin(t * 13)), 0.68 * (1 - 0.12 * Math.sin(t * 13 + 1)), 1);
    const st = t - 0.62; drops.forEach(([dp, vx, vy]) => { dp.visible = st > 0 && st < 0.9; const k = Math.max(0, st); dp.position.set(0.2 + vx * k * 0.6, rimY - 0.05 + vy * k - 3.2 * k * k, -0.49); dp.rotation.z = -vx * 0.3; });
    const [sx, sy] = shake(t, st > 0 && st < 0.3 ? 0.03 : 0);
    look(W0.c, 0.2 + sx, lerp(2.2, 1.9, ease(t / d)) + sy, lerp(6.6, 6.0, ease(t / d)), 0.2, lerp(2.0, 1.6, ease(t / d)));
  } };
};
B.water_dark = () => {
  // straight down the shaft: dark water, moon reflection, the floating odhni, ripples, rising bubbles
  const T = wellTop();
  const moonR = S.layer(0.4, 0.4, 300, g => { const gr = g.createRadialGradient(0.2, 0.2, 0.02, 0.2, 0.2, 0.2); gr.addColorStop(0, 'rgba(225,232,240,0.7)'); gr.addColorStop(0.45, 'rgba(200,215,230,0.45)'); gr.addColorStop(0.55, 'rgba(180,200,220,0.08)'); gr.addColorStop(1, 'rgba(180,200,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, 0.4, 0.4); }, 0.2, 0.2, { glow: true });
  T.s.add(at(moonR, -0.38, 0.36, -0.47));
  const cloth = odhniCloth(1.0, 0.7, 0.55); cloth.scale.setScalar(0.42); T.s.add(at(cloth, 0.12, -0.12, -0.44));
  const bub = []; for (let i = 0; i < 10; i++) { const b = S.layer(0.06, 0.06, 300, g => { g.strokeStyle = 'rgba(200,220,240,0.7)'; g.lineWidth = 0.006; g.beginPath(); g.arc(0.03, 0.03, 0.022, 0, TAU); g.stroke(); }, 0.03, 0.03, { glow: true }); T.s.add(at(b, 0, 0, -0.43)); bub.push(b); }
  return { s: T.s, c: T.c, update(t, d) {
    T.rip.forEach((r, i) => { const a = (t + i * 0.7) % 2.1; const k = a / 2.1; r.visible = true; r.position.set(0.1, -0.1, -0.45); r.scale.setScalar(0.3 + k); r.children[0].material.opacity = (1 - k) * 0.35; });
    cloth.rotation.z = 0.2 * Math.sin(t * 0.8); cloth.position.x = 0.12 + 0.05 * Math.sin(t * 0.6); cloth.scale.set(0.42 * (1 + 0.03 * Math.sin(t * 2)), 0.42, 1);
    moonR.scale.set(1 + 0.08 * Math.sin(t * 3), 1 - 0.06 * Math.sin(t * 3 + 1), 1);
    bub.forEach((b, i) => { const ph = (t * 0.8 + hash(i)) % 1; b.position.set(0.1 + (hash(i + 3) - 0.5) * 0.5, -0.1 + (hash(i + 5) - 0.5) * 0.4, -0.43); b.scale.setScalar(0.4 + ph); b.children[0].material.opacity = (1 - ph) * 0.8; });
    const [sx, sy] = shake(t, 0.015 * (1 - seg(t, 0, 0.5)));
    look(T.c, sx, sy, lerp(6.6, 5.4, ease(t / d)), 0, 0, -1);
  } };
};
B.ghost_close = () => {
  const { s, c } = bustScene(S.darkStone);
  const gh = bustRig(CAST.ghost, ['ghost']); s.add(at(gh.grp, 0, 0, 0)); applyTint(gh.grp, new THREE.Color(0.78, 0.8, 0.88));
  const mist = S.mistLayer(14, 6, 0.08, 9, '#7080a0'); s.add(at(mist, 0, 0, 0.8));
  const rim = S.glowPlane(7, '#6080b0', 0.25); s.add(at(rim, 0, 3, -0.5));
  return { s, c, update(t, d) { gh.anim(t, 'ghost', false); const fl = 0.85 + 0.15 * (hash(Math.floor(t * 12)) > 0.9 ? 0 : 1); gh.grp.traverse(o => { if (o.material) o.material.opacity = fl; }); look(c, 0, 2.4, lerp(7.6, 6.0, ease(t / d)), 0, 2.4); mist.position.x = t * 0.2; } };
};
B.ghost_eyes = () => {
  const { s, c } = bustScene(S.darkStone);
  const gh = bustRig(CAST.ghost, ['ghost', 'ghostScream']); s.add(at(gh.grp, 0, 0, 0)); applyTint(gh.grp, new THREE.Color(0.8, 0.82, 0.9));
  return { s, c, update(t, d) { gh.anim(t, t > d - 0.5 ? 'ghostScream' : 'ghost', false); const z = lerp(3.8, 2.9, ease(t / d)); const [sx, sy] = shake(t, t > d - 0.5 ? 0.03 : 0.004); look(c, sx, 2.45 + sy, z, 0, 2.45); } };
};
B.end_ghost = () => {
  const { s, c } = bustScene(S.darkStone);
  const gh = bustRig(CAST.ghost, ['ghost', 'ghostScream']); s.add(at(gh.grp, 0, 0, 0)); applyTint(gh.grp, new THREE.Color(0.8, 0.82, 0.9));
  const mist = S.mistLayer(14, 6, 0.08, 4, '#7080a0'); s.add(at(mist, 0, 0, 0.8));
  return { s, c, update(t, d) { const scream = t > d - 1.6; gh.anim(t, scream ? 'ghostScream' : 'ghost', false); const z = scream ? lerp(5.0, 3.0, ease((t - (d - 1.6)) / 0.25)) : lerp(8.5, 5.0, ease(t / (d - 1.6))); const [sx, sy] = shake(t, scream ? 0.03 : 0); look(c, sx, 2.4 + sy, z, 0, 2.4); mist.position.x = t * 0.2; } };
};
B.mohan_day = () => {
  const { s, c } = bustScene(S.dayStreet, { bg: '#d6b07a' });
  const m = bustRig({ ...CAST.mohan, name: 'mohanDay', strap: true }, ['laugh', 'smile']); s.add(at(m.grp, 0, 0, 0));
  return { s, c, update(t, d) { m.anim(t, t < d * 0.6 ? 'smile' : 'laugh'); m.grp.position.y = t > d * 0.6 ? 0.012 * Math.abs(Math.sin(t * 14)) : 0; look(c, 0, 2.4, lerp(7.6, 6.8, ease(t / d)), 0, 2.4); } };
};
function roomBust(expr, o = {}) {
  const { s, c } = bustScene(S.roomNight);
  const m = bustRig(CAST.mohan, [expr]); s.add(at(m.grp, o.x ?? 0, 0, 0)); applyTint(m.grp, new THREE.Color(0.45, 0.5, 0.7));
  const moon = S.glowPlane(5, '#90a8e0', 0.25); s.add(at(moon, 1.4, 3.6, 0.5));
  return { s, c, m };
}
B.mohan_bed = () => { const R = roomBust('alert'); return { s: R.s, c: R.c, update(t, d) { R.m.anim(t, 'alert'); look(R.c, 0, 2.4, lerp(7.8, 6.8, ease(t / d)), 0, 2.4); } }; };
B.mohan_listen = () => { const R = roomBust('listen'); return { s: R.s, c: R.c, update(t, d) { R.m.anim(t, 'listen'); look(R.c, 0.1, 2.45, lerp(6.8, 6.0, ease(t / d)), 0.1, 2.45); } }; };
B.mohan_terror = () => {
  const W0 = wellShot(N, { mist: 0.3 });
  const m = bustRig(CAST.mohan, ['terror']); W0.s.add(at(m.grp, 0, 0, 2.2)); applyTint(m.grp, NIGHT_BUST);
  const lg = lanternGlow(5, 0.45); W0.s.add(at(lg, 0.8, 1.0, 2.8));
  return { s: W0.s, c: W0.c, update(t, d) { W0.upd(t); m.anim(t, 'terror'); const [sx, sy] = shake(t, 0.012); look(W0.c, sx, 2.45 + sy, lerp(8.8, 7.9, ease(t / d)), 0, 2.45, 2.2); } };
};
B.walk_lantern = () => {
  const W0 = wellShot(N, { mist: 0.25 });
  W0.w.userData.well.position.set(2.6, 0, -0.5);
  const wk = walker(); W0.s.add(at(wk.g0, -2, 0, 0.6)); applyTint(wk.hip, new THREE.Color(0.62, 0.62, 0.74)); wk.lant.traverse(o => { if (o.material) o.material.color.set('#ffffff'); });
  return { s: W0.s, c: W0.c, update(t, d) { W0.upd(t); wk.g0.position.x = -1.6 + t * 0.9; wk.update(t); const cx = wk.g0.position.x + 0.55; look(W0.c, cx, 1.25, lerp(8.0, 7.6, ease(t / d)), cx, 0.9); } };
};
B.look_down = () => {
  const { s, c } = bustScene(S.darkStone);
  const m = bustRig(CAST.mohan, ['down']); s.add(at(m.grp, 0, 0, 0)); applyTint(m.grp, NIGHT_BUST);
  const rim = S.layer(5, 1.4, 160, g => { fillStroke(g, g => g.ellipse(2.5, 0.75, 2.4, 0.6, 0, 0, TAU), '#59606a', LW * 2); fillStroke(g, g => g.ellipse(2.5, 0.7, 1.9, 0.38, 0, 0, TAU), '#05070a', LW * 1.5); }, 2.5, 0.7);
  s.add(at(rim, 0, 1.1, 1.8));
  const lg = lanternGlow(5, 0.55); s.add(at(lg, 0.2, 0.8, 1.0));
  return { s, c, update(t, d) { m.anim(t, 'down'); m.grp.rotation.x = -0.0; look(c, 0, 2.2, lerp(7.2, 6.4, ease(t / d)), 0, 2.15); lg.children[0].material.opacity = 0.5 + 0.06 * Math.sin(t * 15); } };
};
function povShot(withGhost) {
  const T = wellTop({ lantern: 0.22 });
  const m = bustRig(CAST.mohan, ['down']); m.grp.scale.setScalar(0.3); m.s0 = 0.3; T.refl.add(at(m.grp, 0.0, -0.78, 0));
  applyTint(m.grp, new THREE.Color(0.35, 0.5, 0.55));
  let gh = null; if (withGhost) { gh = bustRig(CAST.ghost, ['ghost']); gh.grp.scale.setScalar(0.3); gh.s0 = 0.3; T.refl.add(at(gh.grp, 0.3, -0.7, -0.01)); applyTint(gh.grp, new THREE.Color(0.55, 0.65, 0.7)); }
  return { s: T.s, c: T.c, update(t, d) {
    m.anim(t, 'down', false); m.grp.scale.x = 0.3 * (1 + 0.025 * Math.sin(t * 3)); m.grp.rotation.z = 0.02 * Math.sin(t * 1.7);
    if (gh) { gh.anim(t, 'ghost', false); const op = seg(t, 0.2, 1.0); gh.grp.traverse(o => { if (o.material) o.material.opacity = op; }); gh.grp.scale.x = 0.3 * (1 + 0.025 * Math.sin(t * 3 + 1)); }
    T.rip.forEach((r, i) => { const a = (t + i * 0.9) % 2.7; const k = a / 2.7; r.visible = true; r.scale.setScalar(0.3 + k * 0.8); r.children[0].material.opacity = (1 - k) * 0.18; });
    look(T.c, 0, 0, lerp(withGhost ? 4.6 : 5.4, withGhost ? 3.8 : 4.6, ease(t / d)), 0, 0, -1);
  } };
}
B.pov_water = () => povShot(false);
B.pov_ghost = () => povShot(true);
B.mother = () => {
  const { s, c } = bustScene(S.doorWarm);
  const m = bustRig(CAST.maa, ['worry', 'call']); s.add(at(m.grp, 0, 0, 0)); applyTint(m.grp, new THREE.Color(0.95, 0.85, 0.75));
  const warm = S.glowPlane(6, '#ffb060', 0.3); s.add(at(warm, 0, 3.0, -0.5));
  return { s, c, update(t, d, T) { const calling = TL.lines.some(l => l.voice === 'mother' && T >= l.t0 && T <= l.t1); m.anim(t, calling ? 'call' : 'worry'); look(c, 0, 2.4, lerp(7.4, 6.6, ease(t / d)), 0, 2.4); } };
};
B.footprints = () => {
  const s = new THREE.Scene(); s.background = new THREE.Color('#3a3430'); const c = cam();
  const fp = S.footprintGround(); s.add(at(fp, 0, 0, 0));
  return { s, c, update(t, d) { const k = ease(t / d); look(c, 0, lerp(-3.2, 3.2, k), 9.5, 0, lerp(-3.2, 3.2, k), 0); } };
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
  post.uniforms.flash.value = ['hook_ghost', 'pov_ghost', 'ghost_eyes'].includes(sh.name) ? 0.5 * (1 - seg(lt, 0, 0.12)) : 0;
  renderer.clear(); composer.render();
  drawOverlay(T); renderer.render(ovScene, ovCam);
};
const ff = new FontFace('GraphikBlack', 'url(/fonts/Graphik-Black.ttf)'); await ff.load(); document.fonts.add(ff);
window.INFO = { duration: TL.duration, shots: shots.map(s => [s.name, +s.start.toFixed(2)]) };
window.renderAt(0.5);
window.READY = true;
