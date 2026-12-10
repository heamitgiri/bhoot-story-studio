// "Shaadi ka Photo" PART 1 (scenes 1-6), 16:9. Ortho camera in plate units: world x = px - 8, y = 4.5 - py.
import * as THREE from 'three';
import { TAU, rng, clamp, ease, seg, lerp, bump, applyTint, plane, canvasTex } from './lib.js';
import { bustTex, BUST, CAST, drawBustLayer, K } from './bust.js';
import { drawFigure, FW, FH } from './figure.js';
import { ENV } from './shaadiSets.js';
import { glowPlane } from './sets.js';

const W = 1920, H = 1080;
const TL = await (await fetch('/timeline.json')).json();
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.autoClear = false; renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);

const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const blinking = (t, seed = 0) => { const p = 3.1 + hash(seed) * 1.2; return (t + hash(seed + 1) * p) % p < 0.12; };
const talking = (voice, T) => TL.lines.some(l => l.voice === voice && T >= l.t0 && T <= l.t1 - 0.05) && hash(Math.floor(T * 9)) > 0.35;
const lineOf = v => TL.lines.filter(l => l.voice === v);
const newCam = () => { const c = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 50); c.position.z = 10; return c; };
// frame the camera: centre (plate coords) + zoom
const frame = (c, px, py, z) => { c.position.x = px - 8; c.position.y = 4.5 - py; c.zoom = z; c.updateProjectionMatrix(); };
const wx = px => px - 8, wy = py => 4.5 - py;

// ---------- assets ----------
const plateCache = {};
const plateTex = (env, ppu = 240) => plateCache[env + ppu] || (plateCache[env + ppu] = canvasTex(16, 9, ppu, g => ENV[env](g)));
const plateMesh = (env, ppu) => { const p = plane(plateTex(env, ppu), 16, 9, 8, 4.5); p.position.z = -2; return p; };
// soft background for close-ups: low-res plate + canvas blur
function blurPlate(env, blur = 10, dark = 0.8) { // soft background: draw, shrink, scale back up with smoothing (canvas 'filter' crashed the Metal GPU)
  return plane(canvasTex(16, 9, 120, g => {
    const big = document.createElement('canvas'); big.width = 1920; big.height = 1080; const bg = big.getContext('2d'); bg.scale(120, 120); bg.lineJoin = bg.lineCap = 'round'; ENV[env](bg);
    let src = big; for (const f of [4, 4]) { const c = document.createElement('canvas'); c.width = src.width / f; c.height = src.height / f; const cg = c.getContext('2d'); cg.imageSmoothingQuality = 'high'; cg.drawImage(src, 0, 0, c.width, c.height); src = c; }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, 1920, 1080); g.restore();
    g.fillStyle = `rgba(0,0,0,${1 - dark})`; g.fillRect(0, 0, 16, 9);
  }), 16, 9, 8, 4.5);
}
const FOOT = 11.25;
function figure(key, view, expr, px, foot, h) {
  const grp = new THREE.Group(); const sc = h / FOOT;
  const shadow = plane(canvasTex(2, 0.4, 100, g => { const gr = g.createRadialGradient(1, 0.2, 0, 1, 0.2, 1); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.setTransform(100, 0, 0, 20, 0, 0); g.beginPath(); g.arc(1, 1, 1, 0, TAU); g.fillStyle = gr; g.fill(); }), 2, 0.4, 1, 0.2);
  shadow.scale.setScalar(h * 0.32); shadow.position.set(wx(px), wy(foot), -0.05); grp.add(shadow);
  const p = plane(canvasTex(FW, FH, 220, g => drawFigure(g, CAST[key], view, expr)), FW, FH, FW / 2, 0); p.scale.setScalar(sc); p.position.set(wx(px), wy(foot) + FOOT * sc, 0); grp.add(p);
  return grp;
}
// expressive bust rig: faces made on demand (expr + talk / look / blink modifiers), head bob while talking, punch on change
function rig(key, seed = 1, ppu = 420) {
  const grp = new THREE.Group(); const faces = {}; let cur = null, last = null, changed = -9;
  const b = { grp, seed, tint: null, base: { x: 0, y: 0, s: 1 } };
  b.show = name => { if (!faces[name]) { const p = plane(canvasTex(BUST.W, BUST.H, ppu, g => drawBustLayer(g, CAST[key], name)), BUST.W, BUST.H, BUST.W / 2, BUST.H); p.visible = false; grp.add(p); faces[name] = p; if (b.tint) applyTint(p, b.tint); } if (cur !== name) { if (cur) faces[cur].visible = false; faces[name].visible = true; cur = name; } };
  // keys: [[t, 'expr+L'], ...]; voice: lip flap from the timeline; o.blink=false to hold eyes
  b.act = (t, T, keys, voice, o = {}) => {
    let ex = keys[0][1]; for (const [kt, e] of keys) if (t >= kt) ex = e;
    if (ex !== last) { changed = t; last = ex; }
    const tk = voice && talking(voice, T); let name = ex + (tk ? (hash(Math.floor(T * 9) + 0.5) < 0.3 ? '+O' : '+talk') : '');
    if (o.closed || (o.blink !== false && !ex.includes('closed') && blinking(t, b.seed))) name += '+closed';
    b.show(name);
    const speak = voice && TL.lines.some(l => l.voice === voice && T >= l.t0 && T <= l.t1);
    const pk = 1 + 0.035 * bump(t - changed, 0, 0.28);
    const bob = speak ? 0.022 * Math.abs(Math.sin(T * 8.3)) : 0.006 * Math.sin(t * 1.7 + b.seed);
    grp.position.set(b.base.x + (o.dx || 0), b.base.y + bob * b.base.s + (o.dy || 0), grp.position.z);
    grp.scale.setScalar(b.base.s * pk);
    grp.rotation.z = (speak ? 0.014 * Math.sin(T * 5.1 + b.seed) : 0.006 * Math.sin(t * 0.9 + b.seed)) + (o.rot || 0);
  };
  return b;
}
const placeBust = (b, px, bottom, s, z = 0) => { b.base = { x: wx(px), y: wy(bottom), s }; b.grp.position.set(b.base.x, b.base.y, z); b.grp.scale.setScalar(s); return b; };
const shake = (t, amt) => [Math.sin(t * 53) * amt, Math.cos(t * 41) * amt];

// group photo composition (shared by the live scene and the photo on the camera screen)
const GROUP = [ // key, expr, centre x, bottom y, scale (plate coords)
  ['pooja', 'shy', 4.6, 9.2, 2.35], ['kamla', 'smile', 11.6, 9.3, 2.3], ['vikram', 'smile', 8.1, 9.25, 2.45]];
const STAGE_ZOOM = g => { g.translate(8, 4.5); g.scale(1.3, 1.3); g.translate(-8, -3.4); };
// photo n: where Shanti stands in that photo (Part 1 = far back, left)
const SHANTI_IN = { 1: { x: 2.35, bottom: 6.45, s: 1.0, dark: 0.62, blur: 1.6 } };
const photoCache = {};
function photoTex(n) {
  return photoCache[n] || (photoCache[n] = canvasTex(16, 9, 260, g => {
    g.save(); STAGE_ZOOM(g); ENV.stage(g); g.restore();
    const sh = SHANTI_IN[n];
    const bust = (key, expr, x, bottom, s) => { g.save(); g.translate(x - 1.5 * s, bottom - 3.7 * s); g.scale(s, s); drawBustLayer(g, CAST[key], expr); g.restore(); };
    if (sh) { // far back: drawn small on its own canvas, darkened, then scaled in (soft, out of focus)
      const q = 90, off = document.createElement('canvas'); off.width = 3 * q; off.height = 3.7 * q; const o2 = off.getContext('2d'); o2.scale(q, q); o2.lineJoin = o2.lineCap = 'round'; drawBustLayer(o2, CAST.shantiVeil, 'stare');
      o2.globalCompositeOperation = 'source-atop'; o2.fillStyle = `rgba(0,0,0,${1 - sh.dark})`; o2.fillRect(0, 0, 3, 3.7);
      g.imageSmoothingQuality = 'high'; g.drawImage(off, sh.x - 1.5 * sh.s, sh.bottom - 3.7 * sh.s, 3 * sh.s, 3.7 * sh.s); }
    for (const [k, e, x, b, s] of GROUP) bust(k, e, x, b, s);
    // flash look: bright faces, hard dark falloff at the edges
    const gr = g.createRadialGradient(8, 4.2, 2, 8, 4.2, 10); gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(1, 'rgba(0,0,0,0.45)'); g.fillStyle = gr; g.fillRect(0, 0, 16, 9);
  }));
}
const SHANTI_FACE = n => { const s = SHANTI_IN[n]; return [s.x, s.bottom - 2.25 * s.s]; };
// camera back (DSLR) with a screen hole; photo plane sits behind it
const HOLE = { x: 1.0, y: 0.5, w: 14, h: 7.875 };
const camBodyTex = canvasTex(16, 9, 120, g => {
  const gr = g.createLinearGradient(0, 0, 0, 9); gr.addColorStop(0, '#26262c'); gr.addColorStop(1, '#101014'); g.fillStyle = gr; g.fillRect(0, 0, 16, 9);
  g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.roundRect(HOLE.x, HOLE.y, HOLE.w, HOLE.h, 0.12); g.fill(); g.globalCompositeOperation = 'source-over';
  g.lineWidth = 0.05; g.strokeStyle = '#000'; g.beginPath(); g.roundRect(HOLE.x, HOLE.y, HOLE.w, HOLE.h, 0.12); g.stroke();
  g.lineWidth = 0.02; g.strokeStyle = '#3a3a42'; g.beginPath(); g.roundRect(HOLE.x - 0.12, HOLE.y - 0.12, HOLE.w + 0.24, HOLE.h + 0.24, 0.2); g.stroke();
  for (const [x, y, r] of [[15.5, 2.0, 0.22], [15.5, 3.1, 0.22], [15.5, 7.6, 0.3]]) { g.fillStyle = '#1c1c22'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = '#000'; g.stroke(); }
  g.fillStyle = '#c8c8d0'; g.font = 'bold 0.16px sans-serif'; g.textAlign = 'center'; g.fillText('▶', 15.5, 2.06); g.fillText('ⓘ', 15.5, 3.16);
  g.fillStyle = '#b02020'; g.beginPath(); g.arc(0.5, 0.3, 0.06, 0, TAU); g.fill();
});
const hudTex = canvasTex(16, 9, 120, g => { // screen info overlay (inside the hole)
  const txt = (s, x, y, al = 'left', size = 0.24) => { g.font = `600 ${size}px sans-serif`; g.textAlign = al; g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillText(s, x + 0.02, y + 0.02); g.fillStyle = '#f2f2f2'; g.fillText(s, x, y); };
  txt('▶  0148 / 0148', 1.35, 1.05); txt('RAW+L', 14.65, 1.05, 'right');
  g.strokeStyle = '#f2f2f2'; g.lineWidth = 0.03; g.strokeRect(13.2, 0.82, 0.5, 0.26); g.fillStyle = '#f2f2f2'; g.fillRect(13.25, 0.86, 0.32, 0.18); g.fillRect(13.7, 0.9, 0.05, 0.1);
  txt('1/60    F2.8    ISO 3200', 1.35, 8.1); txt('06-12-2026  21:47', 14.65, 8.1, 'right');
});
function cameraScreen(n) {
  const s = new THREE.Scene(); s.background = new THREE.Color('#000'); const c = newCam();
  const photo = plane(photoTex(n), HOLE.w, HOLE.h, HOLE.w / 2, HOLE.h / 2); photo.position.z = -1; s.add(photo);
  const body = plane(camBodyTex, 16, 9, 8, 4.5); body.position.z = 1; s.add(body);
  const hud = plane(hudTex, 16, 9, 8, 4.5); hud.position.z = 0.5; s.add(hud);
  const hc = [HOLE.x + HOLE.w / 2, HOLE.y + HOLE.h / 2]; const k = HOLE.w / 16;
  // zoom z on photo point (fx, fy) in photo units
  const zoomTo = (fx, fy, z) => { fx = clamp(fx, 8 / z, 16 - 8 / z); fy = clamp(fy, 4.5 / z, 9 - 4.5 / z); photo.scale.setScalar(z); photo.position.x = wx(hc[0]) - (fx - 8) * k * z; photo.position.y = wy(hc[1]) + (fy - 4.5) * k * z; };
  // camera face-detection brackets drawn on the 2D overlay (screen space, clipped to the screen hole)
  const toScr = (wxv, wyv) => [960 + (wxv - c.position.x) * 120 * c.zoom, 540 - (wyv - c.position.y) * 120 * c.zoom];
  const boxes = (og, list) => { const z = photo.scale.x; const [hx0, hy0] = toScr(wx(HOLE.x), wy(HOLE.y)), [hx1, hy1] = toScr(wx(HOLE.x + HOLE.w), wy(HOLE.y + HOLE.h));
    og.save(); og.beginPath(); og.rect(hx0, hy0, hx1 - hx0, hy1 - hy0); og.clip();
    for (const [fx, fy, half, col, a] of list) { if (a <= 0) continue; const [sx, sy] = toScr(photo.position.x + (fx - 8) * k * z, photo.position.y - (fy - 4.5) * k * z); const h = half * k * z * 120 * c.zoom, e = h * 0.35;
      og.globalAlpha = a; og.strokeStyle = col; og.lineWidth = Math.max(3, h * 0.04); og.shadowColor = 'rgba(0,0,0,0.6)'; og.shadowBlur = 4; og.beginPath();
      for (const [cx, cy, dx, dy] of [[sx - h, sy - h, 1, 1], [sx + h, sy - h, -1, 1], [sx - h, sy + h, 1, -1], [sx + h, sy + h, -1, -1]]) { og.moveTo(cx + dx * e, cy); og.lineTo(cx, cy); og.lineTo(cx, cy + dy * e); }
      og.stroke(); }
    og.restore(); };
  const lift = (og, fx, fy, a) => { if (a <= 0) return; const z = photo.scale.x; const [sx, sy] = toScr(photo.position.x + (fx - 8) * k * z, photo.position.y - (fy - 4.5) * k * z); const r = 1.1 * k * z * 120 * c.zoom;
    og.save(); og.globalCompositeOperation = 'screen'; const gr = og.createRadialGradient(sx, sy, 0, sx, sy, r); gr.addColorStop(0, `rgba(200,215,205,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); og.fillStyle = gr; og.fillRect(sx - r, sy - r, 2 * r, 2 * r); og.restore(); };
  return { s, c, zoomTo, hud, boxes, lift };
}
const FACES = [[4.6, 3.95, 1.0], [8.1, 3.8, 1.0], [11.6, 4.15, 0.95]];
const flick = (t, t0) => t < t0 ? 0 : (t < t0 + 0.5 ? (Math.floor(t * 18) % 2 ? 1 : 0.25) : 1);
const faceList = (t, t0, tg, n) => { const [gx, gy] = SHANTI_FACE(n); return [...FACES.map(([x, y, h]) => [x, y, h, '#8cff6a', seg(t, t0, t0 + 0.15) * (1 - 0.6 * seg(t, tg + 0.3, tg + 0.8))]), [gx, gy, 0.5, '#ff3a30', flick(t, tg)]]; };

// tripod with the camera on top (plate units, feet at y = h)
function tripod(h) {
  const w = 2.0; return plane(canvasTex(w, h + 0.1, 200, g => {
    g.lineJoin = g.lineCap = 'round'; const ink = (f, fill, lw = 0.022) => { g.beginPath(); f(); if (fill) { g.fillStyle = fill; g.fill(); } g.lineWidth = lw; g.strokeStyle = K; g.stroke(); };
    const hx = 0.9, hy = 0.62;
    for (const [fx, col] of [[0.25, '#2a2a2e'], [1.6, '#2a2a2e'], [0.95, '#3a3a40']]) ink(() => { g.moveTo(hx - 0.04, hy + 0.2); g.lineTo(fx - 0.035, h); g.lineTo(fx + 0.035, h); g.lineTo(hx + 0.04, hy + 0.2); g.closePath(); }, col, 0.016);
    ink(() => g.rect(hx - 0.12, hy + 0.12, 0.24, 0.18), '#3a3a40', 0.016); // head
    ink(() => g.roundRect(hx - 0.32, hy - 0.3, 0.55, 0.42, 0.05), '#1e1e22'); // body
    ink(() => g.roundRect(hx - 0.2, hy - 0.42, 0.24, 0.14, 0.03), '#1e1e22', 0.016); // prism
    ink(() => g.rect(hx + 0.23, hy - 0.22, 0.34, 0.3), '#2a2a30'); ink(() => g.rect(hx + 0.57, hy - 0.25, 0.08, 0.36), '#202024', 0.016); // lens
    g.fillStyle = 'rgba(120,160,220,0.6)'; g.beginPath(); g.ellipse(hx + 0.65, hy - 0.07, 0.02, 0.13, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(hx - 0.28, hy - 0.26, 0.2, 0.05);
  }), w, h + 0.1, 0.9, 0);
}
const fireGlow = (s, px, py) => { const g1 = glowPlane(3.2, '#ff8a30', 0.5); g1.position.set(wx(px), wy(py), 0.5); s.add(g1); return g1; };
function sparks(s, px, py, n = 16) {
  const R = rng(9), ps = []; for (let i = 0; i < n; i++) { const p = glowPlane(0.09, '#ffc060', 1); s.add(p); ps.push({ p, o: R(), x: (R() - 0.5) * 0.7, v: 0.5 + R() * 0.6 }); }
  return t => ps.forEach(q => { const u = (t * q.v * 0.35 + q.o) % 1; q.p.position.set(wx(px) + q.x + Math.sin(u * 9 + q.o * 6) * 0.08, wy(py) + u * 1.6, 0.6); q.p.userData.mesh.material.opacity = (1 - u) * 0.9; });
}

// ---------- shots ----------
const B = {};
B.cam_screen = () => { const R = cameraScreen(1); const [fx, fy] = SHANTI_FACE(1);
  return { s: R.s, c: R.c, overlay(og, t) { R.boxes(og, faceList(t, 0.3, 1.1, 1)); }, update(t, d) { const k = seg(t, 1.6, d - 0.6); R.zoomTo(lerp(8, fx, k), lerp(4.5, fy, k), lerp(1.0, 3.2, k)); frame(R.c, 8, 4.5, lerp(1.0, 1.04, t / d)); } }; };
// HOOK (0-5.8 s): strongest image first, then context, then a snap back to it
B.hook_face = () => { const R = cameraScreen(1); const [fx, fy] = SHANTI_FACE(1);
  return { s: R.s, c: R.c, overlay(og, t) { R.lift(og, fx, fy, 0.22); R.boxes(og, [[fx, fy, 0.5, '#ff3a30', flick(t, 0.35)]]); }, update(t, d) { R.zoomTo(fx - 0.25, fy, lerp(3.9, 4.3, t / d)); frame(R.c, 8, 4.5, 1.0); } }; };
B.hook_photo = () => { const R = cameraScreen(1);
  return { s: R.s, c: R.c, overlay(og, t) { R.boxes(og, faceList(t, 0.05, 0.75, 1)); }, update(t, d) { const k = ease(seg(t, 0, 0.35)); R.zoomTo(8, 4.5, lerp(1.25, 1.0, k) + 0.03 * (t / d)); frame(R.c, 8, 4.5, 1.0); } }; };
B.hook_snap = () => { const R = cameraScreen(1); const [fx, fy] = SHANTI_FACE(1);
  return { s: R.s, c: R.c, overlay(og, t, d) { R.lift(og, fx, fy, 0.22 * seg(t, 0.1, 0.4)); R.boxes(og, [[fx, fy, 0.5, '#ff3a30', 1]]); const a = 0.35 * (1 - seg(t, 0, 0.25)); if (a > 0) { og.fillStyle = `rgba(255,255,255,${a})`; og.fillRect(0, 0, W, H); }
      const r = 0.18 * Math.max(0, Math.sin(t * 9)) * seg(t, 0.4, 1.0); if (r > 0) { og.fillStyle = `rgba(120,0,0,${r})`; og.fillRect(0, 0, W, H); } },
    update(t, d) { const k = ease(seg(t, 0, 0.28)); R.zoomTo(lerp(8, fx - 0.25, k), lerp(4.5, fy, k), lerp(1.0, 3.9, k) + 0.3 * seg(t, 0.3, d)); const [sx, sy] = shake(t, t < 0.4 ? 0.04 * (1 - t / 0.4) : 0); frame(R.c, 8 + sx, 4.5 + sy, 1.0); } }; };
B.photo_zoom = () => { const R = cameraScreen(1); const [fx, fy] = SHANTI_FACE(1);
  return { s: R.s, c: R.c, overlay(og, t) { R.boxes(og, faceList(t, 0.1, 0.45, 1)); }, update(t, d) { const k = seg(t, 0.5, Math.min(d - 0.4, 2.2)); R.zoomTo(lerp(8, fx, k), lerp(4.5, fy, k), lerp(1.0, 3.0, k)); frame(R.c, 8, 4.5, 1.0); } }; };
function aanganScene() { const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('aangan'));
  s.add(figure('pooja', 'front', 'shy', 6.4, 6.75, 3.0), figure('vikram', 'front', 'smile', 9.6, 6.75, 3.25));
  s.add(figure('kamla', 'front', 'smile', 2.6, 8.5, 4.4), figure('raju', 'left', 'smile', 13.5, 8.6, 4.7));
  const fg = fireGlow(s, 8, 6.0); const sp = sparks(s, 8, 6.3); return { s, c, fx: t => { fg.userData.mesh.material.opacity = 0.42 + 0.1 * Math.sin(t * 13) + 0.06 * Math.sin(t * 29); sp(t); } }; }
B.haveli_high = () => { const A = aanganScene();
  return { s: A.s, c: A.c, update(t, d) { const k = ease(t / d); frame(A.c, lerp(8.6, 8, k), lerp(2.6, 4.5, k), lerp(1.75, 1.0, k)); A.fx(t); } }; };
B.couple_close = () => { const R = bustShot('stage', [['pooja', 5.4, 9.6, 2.2], ['vikram', 10.6, 9.6, 2.3]], { tint: WARM, bgScale: 1.3, bgY: -1.2 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'shy+D'], [0.45, 'shy+R'], [0.9, 'beam+cheek']]); R.rigs[1].act(t, T, [[0, 'smile+L'], [0.7, 'beam+L']]);
    frame(R.c, 8 + 0.05 * Math.sin(t * 0.8), 4.5, lerp(1.0, 1.05, ease(t / d))); } }; };
B.raju_intro = () => { const R = bustShot('aangan', [['raju', 8, 9.6, 2.3]], aanganBG);
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'smile+D'], [0.75, 'beam+R'], [1.25, 'smile+R+raise']], null, { rot: -0.02 * ease(seg(t, 0.7, 1.0)) }); frame(R.c, 8, lerp(4.6, 4.35, ease(t / d)), lerp(1.0, 1.1, ease(t / d))); } }; };
B.raju_react = () => { const R = bustShot('aangan', [['raju', 8, 9.6, 2.3]], { ...aanganBG, ppu: 680, dark: 0.6 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'fear'], [0.55, 'fear+L']], null, { blink: false }); const [sx, sy] = shake(t, 0.012);
    frame(R.c, 8 + sx, 4.3 + sy, lerp(2.0, 2.35, t / d)); } }; };
B.raju_doubt = () => { const R = bustShot('aangan', [['raju', 7.4, 9.6, 2.3]], { ...aanganBG, bgX: -1 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'doubt'], [0.35, 'doubt+D']], null, { rot: 0.03 * ease(seg(t, 0, 0.3)) }); frame(R.c, 7.6, 4.4, lerp(1.08, 1.14, t / d)); } }; };
B.aangan_wide = () => { const A = aanganScene(); // mid shot of the mandap after the establishing wide (a real change of framing)
  return { s: A.s, c: A.c, update(t, d) { const k = ease(t / d); frame(A.c, lerp(7.6, 8.1, k) + 0.04 * Math.sin(t * 0.7), 5.2 + 0.03 * Math.sin(t * 0.9), lerp(1.65, 1.78, k)); A.fx(t); } };
};
B.stage_tripod = () => {
  const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('stage'));
  s.add(figure('pooja', 'front', 'shy', 6.4, 6.6, 4.5), figure('vikram', 'front', 'smile', 9.6, 6.6, 4.9));
  const tp = tripod(4.7); tp.scale.setScalar(1.0); tp.position.set(wx(4.45), wy(8.95) + 4.8, 0.2); s.add(tp);
  const rj = figure('raju', 'right', 'smile', 3.45, 9.0, 6.3); s.add(rj); const pj = s.children[1], vk = s.children[2]; // Raju leans in to the viewfinder; couple settles
  return { s, c, update(t, d) { const k = ease(t / d); rj.position.x = 0.12 * ease(seg(t, 0.3, 1.2)) - 0.05 * ease(seg(t, 2.0, 2.8)); rj.position.y = -0.05 * ease(seg(t, 0.3, 1.2)) + 0.05 * ease(seg(t, 2.0, 2.8));
    pj.position.y = 0.012 * Math.sin(t * 2.1); vk.position.y = 0.012 * Math.sin(t * 1.8 + 1); frame(c, lerp(8.0, 8.2, k) + 0.04 * Math.sin(t * 0.8), lerp(4.55, 4.65, k) + 0.03 * Math.sin(t * 1.1), lerp(1.0, 1.05, k)); } };
};
function bustShot(env, list, o = {}) { // list: [key, px, bottom, scale]
  const s = new THREE.Scene(); const c = newCam(); const bg = blurPlate(env, 10, o.dark ?? 0.75); bg.scale.setScalar(o.bgScale ?? 1.25); bg.position.set(o.bgX ?? 0, o.bgY ?? 0, -2); s.add(bg);
  const rigs = list.map(([k, px, b, sc], i) => { const r = rig(k, i * 3 + 1, o.ppu || 420); r.tint = o.tint || null; placeBust(r, px, b, sc, i * 0.01); s.add(r.grp); return r; });
  return { s, c, rigs };
}
const WARM = new THREE.Color(1.0, 0.94, 0.86);
const aanganBG = { tint: WARM, bgX: -2, bgY: -0.6 };
B.raju_call = () => { const R = bustShot('aangan', [['raju', 8, 9.6, 2.3]], aanganBG);
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'call+R+wave'], [0.45, 'call+L+wave'], [0.85, 'beam+raise']], 'raju', { rot: 0.03 * Math.sin(t * 3) }); frame(R.c, 8, 4.4, lerp(1.0, 1.08, ease(t / d))); } }; };
B.group_flash = () => {
  const s = new THREE.Scene(); const c = newCam();
  const bg = plane(plateTex('stage'), 16, 9, 8, 4.5); bg.scale.setScalar(1.3); bg.position.set(0, -1.43, -2); s.add(bg); // same crop as STAGE_ZOOM
  const rigs = GROUP.map(([k, e, x, b, sc], i) => { const r = rig(k, i * 5 + 2); r.tint = WARM; placeBust(r, x, b, sc, [0, 0.02, 0.03][i]); s.add(r.grp); return r; });
  const start = TL.shots.find(x => x.name === 'group_flash').t, flashT = lineOf('raju')[0].t1 + 0.25, ft = flashT - start;
  const ACT = [ // pooja, kamla, vikram (GROUP order)
    [[0, 'shy+R'], [0.55, 'smile'], [ft + 0.25, 'beam'], [ft + 1.0, 'shy+R']],
    [[0, 'smile+L'], [0.45, 'beam'], [ft + 0.9, 'smile+L']],
    [[0, 'smile+L'], [0.5, 'beam'], [ft + 0.9, 'smile+L']]];
  const lean = [0.25, -0.25, 0];
  return { s, c, flashT, update(t, d, T) { const k = ease(seg(t, 0, 0.9)); rigs.forEach((r, i) => r.act(t, T, ACT[i], null, { closed: t > ft && t < ft + 0.2, dx: lean[i] * k }));
    const [sx, sy] = shake(t, t > ft && t < ft + 0.15 ? 0.03 : 0); frame(c, 8 + sx, 4.5 + sy, lerp(1.0, 1.04, t / d)); } };
};
B.raju_look = () => { const R = bustShot('aangan', [['raju', 8, 9.6, 2.3]], aanganBG);
  return { s: R.s, c: R.c, update(t, d, T) { const hit = 0.95; R.rigs[0].act(t, T, [[0, 'smile+D'], [0.5, 'worry+D'], [hit, 'gasp']], null, { dy: t > hit ? -0.08 * bump(t, hit, hit + 0.3) : 0 });
    const [sx, sy] = shake(t, t > hit ? 0.025 * (1 - seg(t, hit, hit + 0.5)) : 0); frame(R.c, 8 + sx, 4.3 + sy, lerp(1.0, 1.06, ease(t / hit)) + (t > hit ? 0.12 * seg(t, hit, hit + 0.12) : 0)); } }; };
B.raju_ask = () => { const R = bustShot('aangan', [['kamla', 11.4, 9.6, 2.15], ['raju', 4.6, 9.6, 2.25]], { ...aanganBG, bgX: 0 });
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[1].act(t, T, [[0, 'worry+R+pointr'], [0.9, 'scared+R+pointr']], 'raju', { rot: 0.02 * Math.sin(t * 2.4) });
    R.rigs[0].act(t, T, [[0, 'smile+L'], [0.7, 'listen+L'], [1.5, 'uneasy+R']]); frame(R.c, 8, 4.5, lerp(1.0, 1.06, ease(t / d))); } }; };
B.kamla_answer = () => { const R = bustShot('aangan', [['kamla', 8, 9.0, 2.3]], { ...aanganBG, bgX: 2 }); // raised so the hand on her chest clears the caption
  return { s: R.s, c: R.c, update(t, d, T) { R.rigs[0].act(t, T, [[0, 'uneasy+R'], [0.3, 'smile+chest'], [d - 0.6, 'uneasy+L']], 'kamla'); frame(R.c, 8, 4.0, lerp(1.0, 1.08, ease(t / d))); } }; };
B.empty_back = () => {
  const s = new THREE.Scene(); const c = newCam(); s.add(plateMesh('stage'));
  s.add(figure('pooja', 'front', 'shy', 6.4, 6.6, 4.5), figure('vikram', 'front', 'smile', 9.6, 6.6, 4.9));
  const ghost = figure('shantiVeil', 'front', 'stare', 3.65, 6.45, 4.3); ghost.visible = false; s.add(ghost); // one-beat glimpse in the light flicker
  const cold = new THREE.Color(0.62, 0.7, 0.9); const G0 = 1.75;
  const dark = t => (t > G0 - 0.2 && t < G0) ? 0.75 : (t >= G0 && t < G0 + 0.16) ? 0.35 : (t >= G0 + 0.16 && t < G0 + 0.3) ? 0.8 : (t > G0 + 0.9 && t < G0 + 0.98) ? 0.5 : 0;
  return { s, c, overlay(og, t) { const a = dark(t); if (a) { og.fillStyle = `rgba(0,0,0,${a})`; og.fillRect(0, 0, W, H); } }, update(t, d) { ghost.visible = t >= G0 && t < G0 + 0.16; const k = ease(t / d); frame(c, lerp(8, 4.6, k), lerp(4.5, 3.9, k), lerp(1.0, 1.45, k)); applyTint(s, new THREE.Color().lerpColors(new THREE.Color(1, 1, 1), cold, seg(t, 0.4, d))); } };
};

// ---------- timeline -> shots ----------
const shots = [];
for (const sh of TL.shots) { if (shots.length && shots[shots.length - 1].name === sh.name) continue; shots.push({ name: sh.name, start: sh.t }); }
shots[0].start = 0;
shots.forEach((s, i) => { s.end = i + 1 < shots.length ? shots[i + 1].start : TL.duration; if (!B[s.name]) throw new Error('no shot ' + s.name); });
// build shots lazily and free the previous shot's GPU textures (all shots at once lost the WebGL context)
let live = null;
function freeGPU(scene) { scene.traverse(o => { if (o.material) { for (const m of [].concat(o.material)) { m.map?.dispose(); } } }); }
function inst(sh) { if (live !== sh) { if (live && live.inst) { freeGPU(live.inst.s); live.inst = null; } live = sh; } if (!sh.inst) sh.inst = B[sh.name](); return sh.inst; }

// ---------- captions ----------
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
function drawOverlay(T) { og.clearRect(0, 0, W, H); const cap = TL.caps.find(c => T >= c.t0 && T < c.t1); if (cap) drawCaption(cap.text, (T - cap.t0) / 0.1); ovTex.needsUpdate = true; }

// ---------- post (2D overlay: vignette, grain, flash, fade; no shader passes) ----------
const vigC = document.createElement('canvas'); vigC.width = W; vigC.height = H; { const g = vigC.getContext('2d'); const gr = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.6)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
const grain = [0, 1, 2, 3].map(i => { const c = document.createElement('canvas'); c.width = W / 2; c.height = H / 2; const g = c.getContext('2d'); const d = g.createImageData(c.width, c.height); const R = rng(i + 7); for (let j = 0; j < d.data.length; j += 4) { const v = R() < 0.5 ? 0 : 255; d.data[j] = d.data[j + 1] = d.data[j + 2] = v; d.data[j + 3] = R() * 10; } g.putImageData(d, 0, 0); return c; });
window.renderAt = T => {
  const sh = shots.find(s => T >= s.start && T < s.end) || shots[shots.length - 1];
  const lt = T - sh.start, d = sh.end - sh.start; const I = inst(sh); I.update(lt, d, T);
  const hs = shots.find(s => s.name === 'hook_snap'); const fade = seg(T, 0, 0.25) * (1 - seg(T, TL.duration - 1.0, TL.duration - 0.1)) * (hs && T > hs.end - 0.45 && T < hs.end ? 1 - seg(T, hs.end - 0.45, hs.end - 0.1) : 1);
  let fl = 0; if (I.flashT !== undefined && T >= I.flashT) fl = 0.95 * (1 - seg(T - I.flashT, 0, 0.35));
  renderer.clear(); renderer.render(I.s, I.c);
  og.clearRect(0, 0, W, H); og.drawImage(vigC, 0, 0); og.drawImage(grain[Math.floor(T * 15) % 4], 0, 0, W, H); I.overlay?.(og, lt, d);
  const cap = TL.caps.find(c => T >= c.t0 && T < c.t1); if (cap) drawCaption(cap.text, (T - cap.t0) / 0.1);
  if (fl > 0) { og.fillStyle = `rgba(255,255,255,${fl})`; og.fillRect(0, 0, W, H); }
  if (fade < 1) { og.fillStyle = `rgba(0,0,0,${1 - fade})`; og.fillRect(0, 0, W, H); }
  ovTex.needsUpdate = true; renderer.render(ovScene, ovCam);
};
const ff = new FontFace('GraphikBlack', 'url(/fonts/Graphik-Black.ttf)'); await ff.load(); document.fonts.add(ff);
window.INFO = { duration: TL.duration, shots: shots.map(s => [s.name, +s.start.toFixed(2)]) };
window.renderAt(0.5); window.READY = true;
