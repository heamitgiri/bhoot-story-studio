// Front-facing vector busts in the flat cel-shaded + hatching look.
import * as THREE from 'three';
import { pahadiTopi, galoband, bobBack, bobFront, brahmkamal } from './pahadi.js';
import { TAU, rng, canvasTex, plane } from './lib.js';
// drapes built from refs (SKILL 4w): bengali (laal-paar), nivi (UP / Hindi belt / generic), garhwali (angra + patka + dhantu)
const NIVI = c => c.drape === 'bengali' || c.drape === 'nivi' || c.drape === 'garhwali';


export const K = '#1b1210';      // ink
export let LW = 0.011;         // base line width (units)
const BW = 3.0, BH = 3.7, CX = 1.5; // bust canvas (units), head centre x
export let Q = 0; // 0 = front view, 1 = 3/4 view (facing +x)
const FX = () => CX + (Q ? 0.16 : 0);
const qf = (u = 0, farK = 0.64, nearK = 0.96) => FX() + u * (u >= 0 ? farK : nearK);
// smooth monotonic 3/4 projections on u = x - CX: skull/hair wrap and chest cylinder wrap (no fold-back across canvas)
export const mapHead34 = u => 0.16 + 0.90 * u - 0.78 * u * u / (1 + 0.6 * u * u);
export const mapBody34 = u => 0.04 + 0.80 * u - 0.076 * u * u;
// project a front-space vector layer (0..BW, 0..BH) into 3/4 view via thin horizontal resampling (keeps 1:1 vertical crispness)
export function drawWarped34(g, w, h, mapU, drawFn, cx = w / 2) {
  const m = g.getTransform(), ppu = Math.max(220, Math.min(900, Math.round(Math.hypot(m.a, m.b))));
  const off = document.createElement('canvas'); off.width = Math.round(w * ppu); off.height = Math.round(h * ppu);
  const o = off.getContext('2d'); o.setTransform(ppu, 0, 0, ppu, 0, 0); o.lineJoin = g.lineJoin || 'round'; o.lineCap = g.lineCap || 'round';
  drawFn(o);
  const N = Math.max(120, Math.round(w * 110));
  const xs = []; for (let i = 0; i <= N; i++) xs.push((i / N) * w - cx);
  const dx = xs.map(u => cx + mapU(u));
  g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  for (let i = 0; i < N; i++) {
    const sx = (xs[i] + cx) * ppu, sw = (xs[i + 1] - xs[i]) * ppu;
    const x0 = dx[i], dw = dx[i + 1] - x0;
    if (dw > 1e-4 && sw > 1e-4) g.drawImage(off, sx, 0, sw, off.height, x0, 0, dw + 0.004, h);
  }
  g.restore();
}
export function setLW(v) { const o = LW; LW = v; return o; } // full-body sheets draw the same bust with thicker ink
export const BUST_PPU = 720;

// ---------- primitives ----------
function P(g, f) { g.beginPath(); f(g); }
export function fillStroke(g, f, fill, lw = LW, ink = K) { P(g, f); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { P(g, f); g.lineWidth = lw; g.strokeStyle = ink; g.stroke(); } }
export function strokeOnly(g, f, lw = LW, ink = K) { P(g, f); g.lineWidth = lw; g.strokeStyle = ink; g.stroke(); }
export function clipTo(g, f, draw) { g.save(); P(g, f); g.clip(); draw(); g.restore(); }
export function hatch(g, box, { angle = -0.9, gap = 0.03, lw = 0.006, col = 'rgba(40,20,10,0.35)', jitter = 0.0, seed = 3 } = {}) {
  const [x, y, w, h] = box; const R = rng(seed);
  g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(angle);
  const D = Math.hypot(w, h);
  g.strokeStyle = col; g.lineWidth = lw;
  for (let u = -D / 2; u < D / 2; u += gap) {
    g.beginPath(); const j = (R() - 0.5) * jitter; g.moveTo(u + j, -D / 2); g.lineTo(u + j, D / 2); g.stroke();
  }
  g.restore();
}
const mirrorX = (pts) => pts.map(([x, y]) => [2 * CX - x, y]);
function bez(g, pts) { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i += 3) g.bezierCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], pts[i + 2][0], pts[i + 2][1]); }

// face outline (right half as bezier chain from top to chin), mirrored
// face shapes (variety between characters): x multipliers for the 13 outline points (top -> temple -> cheek -> jaw -> chin)
export const FACE_SHAPES = {
  oval:    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  round:   [1, 1.05, 1.03, 1.03, 1.04, 1.05, 1.07, 1.1, 1.14, 1.2, 1.1, 1, 1],
  square:  [1, 1.06, 1.04, 1.04, 1.03, 1.02, 1.04, 1.1, 1.18, 1.32, 1.4, 1.3, 1],
  heart:   [1, 1.08, 1.07, 1.06, 1.04, 1.0, 0.97, 0.92, 0.86, 0.8, 0.7, 0.8, 1],
  diamond: [1, 0.9, 0.92, 0.96, 1.03, 1.07, 1.05, 0.97, 0.9, 0.85, 0.8, 0.9, 1],
  long:    [1, 0.97, 0.97, 0.96, 0.95, 0.95, 0.95, 0.95, 0.96, 1, 1, 1, 1],
};
const CHIN_SHIFT = { round: 0.05, long: -0.06, square: 0.02 };
export const faceMul = (c, i) => 1 + ((FACE_SHAPES[c.face] || FACE_SHAPES.oval)[i] - 1) * (c.faceK ?? 1.6);
function faceHalf(c) {
  const j = c.jaw ?? 1, w = c.faceW ?? 1, M = FACE_SHAPES[c.face] || FACE_SHAPES.oval, cu = (c.chinUp || 0) + (CHIN_SHIFT[c.face] || 0);
  return [[CX, 0.5], [CX + 0.3 * w, 0.5], [CX + 0.52 * w, 0.62], [CX + 0.53 * w, 0.9],
    [CX + 0.555 * w, 1.07], [CX + 0.565 * w, 1.25], [CX + 0.545 * w, 1.4],
    [CX + 0.51 * w * j, 1.62], [CX + 0.42 * w * j, 1.83], [CX + 0.22 * j, 1.98],
    [CX + 0.12, 2.04], [CX + 0.05, 2.05], [CX, 2.05]].map(([x, y], i) => [CX + (x - CX) * M[i], y - cu * Math.max(0, i - 5) / 7]);
}
function facePath(c) {
  if (Q) {
    const j = c.jaw ?? 1, w = c.faceW ?? 1, M = FACE_SHAPES[c.face] || FACE_SHAPES.oval, cu = (c.chinUp || 0) + (CHIN_SHIFT[c.face] || 0);
    const k = (c.faceK ?? 1.6) * 0.48, mOf = i => 1 + (M[i] - 1) * k * (i >= 8 ? 0.55 : 1);
    // far contour (crown -> temple -> subtle eye-socket tuck -> cheek -> jaw -> shifted chin)
    const R = [[CX + 0.06, 0.5], [CX + 0.28 * w, 0.5], [CX + 0.44 * w, 0.62], [CX + 0.45 * w, 0.9],
      [CX + 0.47 * w, 1.07], [CX + 0.435 * w, 1.23], [CX + 0.465 * w, 1.4],
      [CX + 0.425 * w * j, 1.61], [CX + 0.345 * w * j, 1.82], [CX + 0.255 * j, 1.98],
      [CX + 0.215, 2.04], [CX + 0.175, 2.06], [CX + 0.145, 2.06]].map(([x, y], i) => [CX + 0.14 + (x - (CX + 0.14)) * mOf(i), y - cu * Math.max(0, i - 5) / 7]);
    // near contour (chin -> softened rounded underjaw -> natural jawline -> cheek -> cranium -> crown top)
    const L = [[CX + 0.06, 0.5], [CX - 0.28 * w, 0.5], [CX - 0.51 * w, 0.62], [CX - 0.53 * w, 0.89],
      [CX - 0.55 * w, 1.07], [CX - 0.555 * w, 1.25], [CX - 0.53 * w, 1.4],
      [CX - 0.465 * w * j, 1.63], [CX - 0.36 * w * j, 1.85], [CX - 0.18 * j, 1.99],
      [CX - 0.04, 2.055], [CX + 0.055, 2.065], [CX + 0.145, 2.06]].map(([x, y], i) => [CX + 0.14 + (x - (CX + 0.14)) * mOf(i), y - cu * Math.max(0, i - 5) / 7]).reverse();
    return g => { bez(g, R); for (let i = 1; i < L.length; i += 3) g.bezierCurveTo(L[i][0], L[i][1], L[i + 1][0], L[i + 1][1], L[i + 2][0], L[i + 2][1]); g.closePath(); };
  }
  const R = faceHalf(c); const L = mirrorX(R).reverse();
  return g => { bez(g, R); // R ends at chin; continue with left side from chin to top
    for (let i = 1; i < L.length; i += 3) g.bezierCurveTo(L[i][0], L[i][1], L[i + 1][0], L[i + 1][1], L[i + 2][0], L[i + 2][1]); g.closePath(); };
}

// ---------- parts ----------
function drawBody(g, c) {
  const S = c.skin, SS = c.skinShade;
  // neck (in 3/4 view, centered under skull & tucked behind the chin, curving smoothly into the collar base)
  const nlTop = Q ? CX - 0.39 : CX - 0.255, nrTop = Q ? CX + 0.08 : CX + 0.255;
  const nlBot = CX - 0.27, nrBot = Q ? CX + 0.25 : CX + 0.27;
  const neck = Q
    ? g => { g.moveTo(nlTop, 1.7); g.bezierCurveTo(nlTop + 0.01, 2.02, CX - 0.31, 2.30, nlBot, 2.55); g.lineTo(nrBot, 2.55); g.bezierCurveTo(nrBot - 0.04, 2.30, nrTop + 0.01, 2.02, nrTop, 1.7); g.closePath(); }
    : g => { g.moveTo(nlTop, 1.7); g.lineTo(nlBot, 2.55); g.lineTo(nrBot, 2.55); g.lineTo(nrTop, 1.7); g.closePath(); };
  fillStroke(g, neck, S);
  clipTo(g, neck, () => {
    g.fillStyle = SS; P(g, g => { g.moveTo(CX - 0.42, 1.7); g.lineTo(CX + 0.3, 1.7); g.lineTo(CX + 0.3, 2.25); g.quadraticCurveTo(CX, 2.05, CX - 0.42, 2.2); g.closePath(); }); g.fill();
    g.fillStyle = SS; if (Q) g.fillRect(CX - 0.44, 1.7, 0.28, 1.0); else g.fillRect(CX + 0.08, 1.7, 0.3, 1.0);
    clipTo(g, g => { g.moveTo(CX - 0.42, 1.8); g.lineTo(CX + 0.3, 1.8); g.lineTo(CX + 0.3, 2.2); g.quadraticCurveTo(CX, 2.02, CX - 0.42, 2.16); g.closePath(); }, () => hatch(g, [CX - 0.42, 1.8, 0.74, 0.45], { angle: Math.PI / 2, gap: 0.024, lw: 0.0045, col: c.hatch, seed: 5 })); // hatch only in the under-chin shadow
    neckLines(g, c, false);
  });
  // clothing (plus galoband on the neck cylinder so mapBody34 warps both flush with zero overhang)
  c.clothes(g, c);
  if (c.galoband) galoband(g, c, Q ? CX - 0.08 : CX, LW, 2.2, Q ? 0.265 : 0.264);
}
function drawEars(g, c) {
  const m5 = 1 + ((FACE_SHAPES[c.face] || FACE_SHAPES.oval)[5] - 1) * (c.faceK ?? 1.6) * 0.48;
  const xL34 = CX + 0.14 - (0.555 * (c.faceW ?? 1) + 0.14) * m5 + 0.025;
  for (const s of (Q ? [-1] : [-1, 1])) {
    const x = Q ? xL34 + (1 - (c.earIn ?? 1)) * 0.5 : CX + s * 0.545 * (c.faceW ?? 1) * faceMul(c, 5) * (c.earIn ?? 1);
    const es = c.earS || 1; const ear = g => { g.moveTo(x, 1.12 - (es - 1) * 0.06); g.bezierCurveTo(x + s * 0.12 * es, 1.05 - (es - 1) * 0.1, x + s * 0.14 * es, 1.32 + (es - 1) * 0.05, x + s * 0.04, 1.45 + (es - 1) * 0.05); g.lineTo(x - s * 0.02, 1.42); g.closePath(); };
    fillStroke(g, ear, (Q || s < 0) ? c.skin : c.skinShade);
    strokeOnly(g, g => { g.moveTo(x + s * 0.02, 1.16); g.bezierCurveTo(x + s * 0.09, 1.15, x + s * 0.09, 1.3, x + s * 0.03, 1.36); }, LW * 0.6, c.skinDeep);
    strokeOnly(g, g => { g.moveTo(x + s * 0.03, 1.22); g.quadraticCurveTo(x + s * 0.06, 1.26, x + s * 0.035, 1.31); }, LW * 0.5, c.skinDeep);
    g.fillStyle = 'rgba(80,30,20,0.25)'; P(g, g => g.ellipse(x + s * 0.045, 1.27, 0.018, 0.035, 0, 0, TAU)); g.fill();
  }
}
function drawFaceShading(g, c) {
  const f = facePath(c);
  clipTo(g, f, () => {
    const fx = FX();
    if (Q) {
      // 3/4 shading: temple + back jaw crescent on the near/back side (-x) away from camera light
      const shp = g => { g.moveTo(CX - 0.25, 0.4); g.bezierCurveTo(CX - 0.34, 0.9, CX - 0.33, 1.35, CX - 0.27, 1.62); g.bezierCurveTo(CX - 0.22, 1.82, CX - 0.08, 1.98, CX + 0.08, 2.08); g.lineTo(CX - 0.9, 2.2); g.lineTo(CX - 0.9, 0.4); g.closePath(); };
      g.fillStyle = c.skinShade; P(g, shp); g.fill();
      clipTo(g, shp, () => hatch(g, [CX - 0.7, 1.0, 0.7, 1.2], { angle: Math.PI / 2, gap: 0.026, lw: 0.0045, col: c.hatch, seed: 9 }));
      clipTo(g, g => g.ellipse(fx + 0.02, 0.62, 0.36, 0.11, 0, 0, TAU), () => hatch(g, [fx - 0.36, 0.5, 0.74, 0.25], { angle: Math.PI / 2, gap: 0.026, lw: 0.0035, col: c.hatch, seed: 6 }));
      g.fillStyle = c.blush || 'rgba(200,90,70,0.16)';
      P(g, g => g.ellipse(qf(-0.28), 1.5, 0.11, 0.065, 0, 0, TAU)); g.fill();
      P(g, g => g.ellipse(qf(0.24), 1.5, 0.08, 0.06, 0, 0, TAU)); g.fill();
      g.fillStyle = 'rgba(255,240,220,0.10)'; P(g, g => g.ellipse(fx - 0.1, 0.85, 0.18, 0.11, -0.2, 0, TAU)); g.fill();
    } else {
    // shadow side (viewer's right)
    g.fillStyle = c.skinShade;
    P(g, g => { g.moveTo(CX + 0.22, 0.4); g.bezierCurveTo(CX + 0.36, 0.9, CX + 0.36, 1.3, CX + 0.3, 1.55); g.bezierCurveTo(CX + 0.24, 1.8, CX + 0.12, 1.98, CX - 0.05, 2.1); g.lineTo(CX + 0.8, 2.2); g.lineTo(CX + 0.8, 0.4); g.closePath(); }); g.fill();
    // fine horizontal line hatching inside the shadow + cheek/jaw bands (reference look)
    const shp = g => { g.moveTo(CX + 0.22, 0.4); g.bezierCurveTo(CX + 0.36, 0.9, CX + 0.36, 1.3, CX + 0.3, 1.55); g.bezierCurveTo(CX + 0.24, 1.8, CX + 0.12, 1.98, CX - 0.05, 2.1); g.lineTo(CX + 0.8, 2.2); g.lineTo(CX + 0.8, 0.4); g.closePath(); };
    clipTo(g, shp, () => hatch(g, [CX + 0.1, 1.0, 0.7, 1.2], { angle: Math.PI / 2, gap: 0.026, lw: 0.0045, col: c.hatch, seed: 9 }));
    if (!c.soft && !c.young) clipTo(g, g => g.ellipse(CX - 0.36, 1.85, 0.16, 0.12, 0, 0, TAU), () => hatch(g, [CX - 0.6, 1.7, 0.45, 0.35], { angle: Math.PI / 2, gap: 0.026, lw: 0.004, col: c.hatch, seed: 2 }));
    clipTo(g, g => g.ellipse(CX + 0.05, 0.62, 0.45, 0.12, 0, 0, TAU), () => hatch(g, [CX - 0.4, 0.5, 0.9, 0.25], { angle: Math.PI / 2, gap: 0.026, lw: 0.0035, col: c.hatch, seed: 6 }));
    // under-chin left soft shadow
    g.fillStyle = c.skinShade; P(g, g => { g.moveTo(CX - 0.45, 1.75); g.quadraticCurveTo(CX - 0.3, 1.95, CX - 0.05, 2.06); g.lineTo(CX - 0.55, 2.1); g.closePath(); }); g.fill();
    // cheek blush
    g.fillStyle = c.blush || 'rgba(200,90,70,0.16)';
    for (const s of [-1, 1]) { P(g, g => g.ellipse(CX + s * 0.3, 1.5, 0.12, 0.07, 0, 0, TAU)); g.fill(); }
    // temple/forehead highlight
    g.fillStyle = 'rgba(255,240,220,0.10)'; P(g, g => g.ellipse(CX - 0.18, 0.85, 0.2, 0.12, -0.3, 0, TAU)); g.fill();
    }
    // nasolabial folds only for age/old/non-soft adults, cleanly attached FROM the nostril wing TO the mouth corner (4v: zero floating cheek dashes)
    if (c.age || c.old || (!c.young && !c.soft)) {
      const { N, Lp } = kitOf(c), ns = c.noseS || 1, nw = c.noseW ?? N.w ?? 1, mw = (c.mouthW ?? 0.15) * (Lp.w || 1);
      const nx = Q ? fx - 0.01 : CX, M = d => Q ? fx + 0.015 + d * (d >= 0 ? 0.62 : 0.96) : CX + d;
      for (const s of [-1, 1]) {
        const sx = Q ? nx + (s < 0 ? -0.095 : 0.085) * ns * nw : CX + s * 0.105 * ns * nw;
        const ex = M(s * mw * 1.02);
        strokeOnly(g, g => { g.moveTo(sx, 1.53); g.quadraticCurveTo((sx + ex) * 0.5 + s * 0.04, 1.63, ex, 1.745); }, LW * (c.old ? 0.58 : 0.45), c.skinDeep);
      }
    }
    if (c.old) { // temple creases attached into the temple shade & hairline (never floating mid-forehead)
      for (let i = 0; i < 2; i++) strokeOnly(g, g => { const y = 0.74 + i * 0.055; g.moveTo(Q ? CX - 0.48 : CX - 0.5, y); g.quadraticCurveTo(Q ? CX - 0.32 : CX - 0.28, y - 0.02, Q ? CX - 0.14 : CX - 0.06, y); }, LW * 0.42, c.skinDeep);
    }
    if (c.stubble) { const R = rng(4); g.fillStyle = 'rgba(30,20,15,0.25)'; for (let i = 0; i < 1400; i++) { const a = R() * TAU, r = R(); const x = qf(Math.cos(a) * 0.45 * r), y = 1.75 + Math.sin(a) * 0.25 * r; if (y > 1.6) g.fillRect(x, y, 0.006, 0.006); } for (let i = 0; i < 500; i++) { const x = qf((R() - 0.5) * 0.4), y = 1.62 + R() * 0.08; g.fillRect(x, y, 0.005, 0.005); } }
  });
}
let EYE = { w: 1, h: 1, tilt: 0 };
// ---------- FACE KIT (7 Dec 2026, user: "zyada tar same type face bana rahe ho") ----------
// every character picks a style per feature; the face-DNA gate (faceQC) makes each new cast differ from ALL earlier faces.
export const EYE_STYLES = { almond: {}, round: { w: 0.92, h: 1.28 }, narrow: { w: 1.1, h: 0.66, tilt: 0.018 }, hooded: { w: 1.02, h: 0.8, hood: true }, droopy: { w: 1.0, h: 0.92, tilt: -0.03, hood: true }, upturned: { w: 1.04, h: 0.95, tilt: 0.035 } };
export const NOSE_STYLES = { straight: {}, broad: { w: 1.38, l: 0.92, bulb: true }, hook: { w: 0.95, l: 1.2, hook: true }, button: { w: 0.85, l: 0.82, round: true }, sharp: { w: 0.8, l: 1.08, ridge: true }, bulb: { w: 1.15, l: 1.0, bulb: true } };
export const BROW_STYLES = { soft: {}, arched: { mid: -0.035 }, straight: { mid: 0.022 }, angled: { inner: 0.035, outer: -0.025 }, thick: { k: 1.75, mid: 0.008 }, thin: { k: 0.5, mid: -0.02 }, bushy: { k: 2.1, mid: 0.0, inner: 0.015 } };
export const LIP_STYLES = { medium: {}, full: { up: 1.35, low: 1.5, w: 1.08 }, thin: { up: 0.55, low: 0.55, w: 0.95 }, wide: { up: 1.0, low: 1.1, w: 1.25 }, small: { up: 1.1, low: 1.2, w: 0.78 } };
const kitOf = (c) => ({ E: EYE_STYLES[c.eyeStyle] || {}, N: NOSE_STYLES[c.noseStyle] || {}, B: BROW_STYLES[c.browStyle] || {}, Lp: LIP_STYLES[c.lipStyle] || {} }); // per character: eyeW (width), eyeH (openness: hooded < 1 < round), eyeTilt (+ = upturned outer corner)
function eyeShape(ex, ey, s, open = 1, wide = 0) {
  const w = 0.15 * EYE.w, top = (0.095 + wide * 0.05) * open * EYE.h, bot = (0.06 + wide * 0.04) * open * (0.6 + 0.4 * EYE.h), t = EYE.tilt;
  return g => { g.moveTo(ex - s * w, ey + 0.01 + t * 0.5); g.bezierCurveTo(ex - s * 0.06, ey - top, ex + s * 0.06, ey - top * 1.05, ex + s * w, ey - 0.01 - t);
    g.bezierCurveTo(ex + s * 0.06, ey + bot, ex - s * 0.07, ey + bot, ex - s * w, ey + 0.01 + t * 0.5); g.closePath(); };
}
function eyeCoord(c, s) {
  if (!Q) return [CX + s * 0.245, 1];
  const wf = Math.max(0.88, (c.faceW ?? 1) * faceMul(c, 5));
  return s < 0 ? [FX() - 0.215 * wf, 0.96] : [FX() + 0.155 * wf, 0.72];
}
function drawEyes(g, c, e) {
  { const E = kitOf(c).E; EYE = { w: c.eyeW ?? E.w ?? 1, h: c.eyeH ?? E.h ?? 1, tilt: c.eyeTilt ?? E.tilt ?? 0, hood: E.hood }; }
  const wide = e.wide || 0, ey = 1.24;
  for (const s of [-1, 1]) { g.save(); const es = c.eyeS || 1, [ex, xs] = eyeCoord(c, s); g.translate(ex, ey); g.scale(es * xs, es); g.translate(-ex, -ey); eyeOne(s, ex); g.restore(); }
  function eyeOne(s, ex) {
    // socket / crease
    strokeOnly(g, g => { g.moveTo(ex - s * 0.12, ey - 0.08 - wide * 0.04); g.bezierCurveTo(ex - s * 0.05, ey - 0.16 - wide * 0.05, ex + s * 0.08, ey - 0.16 - wide * 0.05, ex + s * 0.15, ey - 0.07 - wide * 0.03); }, LW * 0.8, c.skinDeep);
    if (c.fairy || (c.ghost && c.child)) { // subtle soft twilight socket on child spirit (no panda rings)
      g.fillStyle = 'rgba(55,70,100,0.26)'; P(g, g => g.ellipse(ex, ey - 0.01, 0.19, 0.11, 0, 0, TAU)); g.fill(); }
    else if (c.ghost) { // smudged dark sockets
      const gr = g.createRadialGradient(ex, ey, 0.05, ex, ey, 0.24); gr.addColorStop(0, 'rgba(12,12,18,0.95)'); gr.addColorStop(0.6, 'rgba(18,18,26,0.8)'); gr.addColorStop(1, 'rgba(30,30,40,0)');
      g.fillStyle = gr; P(g, g => g.ellipse(ex, ey + 0.01, 0.24, 0.18, 0, 0, TAU)); g.fill(); }
    else { g.fillStyle = 'rgba(70,35,25,0.18)'; P(g, g => g.ellipse(ex, ey - 0.06, 0.18, 0.08, 0, 0, TAU)); g.fill(); }
    if (e.closed) { strokeOnly(g, g => { g.moveTo(ex - s * 0.13, ey); g.quadraticCurveTo(ex, ey + 0.05, ex + s * 0.13, ey); }, LW * 1.6); return; }
    const sh = eyeShape(ex, ey, s, 1, wide);
    fillStroke(g, sh, c.ghost ? '#d8dcdc' : '#f3ede4', 0);
    clipTo(g, sh, () => {
      const lx = (e.lookX || 0) * 0.056, ly = (e.lookY || 0) * 0.034;
      const ir = (c.ghost && !c.fairy ? 0.03 : (0.074 - wide * 0.014) * (e.pupilSmall ? 0.82 : 1) * (c.irisS || 1));
      const ix = ex + lx, iy = ey + 0.005 + ly;
      const gr = g.createRadialGradient(ix - 0.01, iy - 0.015, 0, ix, iy, ir);
      gr.addColorStop(0, c.iris2 || '#9a6a3a'); gr.addColorStop(1, c.iris || '#4a2a14');
      if (c.ghost && !c.fairy) { // pale eye with a thin ringed pupil
        g.strokeStyle = '#1a1a1e'; g.lineWidth = LW * 0.8; P(g, g => g.arc(ix, iy, 0.046, 0, TAU)); g.stroke();
        g.lineWidth = LW * 0.45; P(g, g => g.arc(ix, iy, 0.03, 0, TAU)); g.stroke();
        g.fillStyle = '#0a0a0c'; P(g, g => g.arc(ix, iy, 0.014, 0, TAU)); g.fill();
      } else { g.fillStyle = gr; P(g, g => g.arc(ix, iy, ir, 0, TAU)); g.fill(); }
      if (!c.ghost || c.fairy) {
        g.strokeStyle = 'rgba(30,15,5,0.35)'; g.lineWidth = LW * 0.3; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; P(g, g => { g.moveTo(ix + Math.cos(a) * ir * 0.45, iy + Math.sin(a) * ir * 0.45); g.lineTo(ix + Math.cos(a) * ir * 0.92, iy + Math.sin(a) * ir * 0.92); }); g.stroke(); }
        g.strokeStyle = 'rgba(20,10,5,0.9)'; g.lineWidth = LW * 0.9; P(g, g => g.arc(ix, iy, ir * 0.97, 0, TAU)); g.stroke();
        g.strokeStyle = 'rgba(20,10,5,0.8)'; g.lineWidth = LW * 0.5; P(g, g => g.arc(ix, iy, ir, 0, TAU)); g.stroke();
        const pK = e.pupilSmall ? 0.19 : (wide > 0.8 ? 0.28 : 0.42);
        g.fillStyle = '#120a06'; P(g, g => g.arc(ix, iy, ir * (c.bigPupil ? 0.95 : pK), 0, TAU)); g.fill(); if (c.bigPupil) { g.fillStyle = 'rgba(200,210,220,0.25)'; P(g, g => g.arc(ix - ir * 0.3, iy - ir * 0.35, ir * 0.1, 0, TAU)); g.fill(); return; }
        g.fillStyle = '#fff'; P(g, g => g.arc(ix - ir * 0.35, iy - ir * 0.38, ir * 0.22, 0, TAU)); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.6)'; P(g, g => g.arc(ix + ir * 0.35, iy + ir * 0.35, ir * 0.1, 0, TAU)); g.fill();
      }
      // upper lid shadow
      g.fillStyle = 'rgba(60,30,20,0.28)'; P(g, g => g.ellipse(ex, ey - 0.09, 0.16, 0.05, 0, 0, TAU)); g.fill();
      const lidV = e.halfBlink ? Math.max(e.lid || 0, 1.15) : (e.lid || 0);
      if (lidV) { g.fillStyle = c.skinShade; P(g, g => g.rect(ex - 0.15, ey - 0.15, 0.3, 0.1 + lidV * 0.07)); g.fill(); strokeOnly(g, g => { g.moveTo(ex - 0.15, ey - 0.05 + lidV * 0.07); g.lineTo(ex + 0.15, ey - 0.05 + lidV * 0.07); }, LW * 1.2); }
    });
    // upper lid line (thick), lower lid (thin)
    const w = 0.15 * EYE.w, top = (0.095 + wide * 0.05) * EYE.h, tl = EYE.tilt, bt = (0.055 + wide * 0.04) * (0.6 + 0.4 * EYE.h);
    strokeOnly(g, g => { g.moveTo(ex - s * w, ey + 0.01 + tl * 0.5); g.bezierCurveTo(ex - s * 0.06, ey - top, ex + s * 0.06, ey - top * 1.05, ex + s * (w + 0.015), ey - 0.02 - tl); }, LW * 2.0);
    strokeOnly(g, g => { g.moveTo(ex + s * w, ey - 0.01 - tl); g.bezierCurveTo(ex + s * 0.06, ey + bt, ex - s * 0.07, ey + bt, ex - s * w, ey + 0.01 + tl * 0.5); }, LW * 0.6);
    if (EYE.hood && !wide) { // hooded / droopy: a skin fold rests on the outer upper lid
      const hd = g => { g.moveTo(ex - s * w * 0.4, ey - top * 1.08); g.bezierCurveTo(ex + s * 0.02, ey - top * 1.25, ex + s * w * 0.9, ey - top * 0.95, ex + s * (w + 0.03), ey - 0.0 - tl); g.bezierCurveTo(ex + s * w * 0.8, ey - top * 0.6, ex + s * 0.02, ey - top * 0.8, ex - s * w * 0.4, ey - top * 1.08); g.closePath(); };
      fillStroke(g, hd, s > 0 ? c.skinShade : c.skin, 0); strokeOnly(g, g => { g.moveTo(ex - s * w * 0.3, ey - top * 1.12); g.bezierCurveTo(ex + s * 0.02, ey - top * 1.27, ex + s * w * 0.9, ey - top * 0.97, ex + s * (w + 0.035), ey - 0.0 - tl); }, LW * 0.9, c.skinDeep); }
    if (c.lashes) for (let i = 0; i < 4; i++) { const x = ex + s * (0.06 + i * 0.025), y = ey - top + 0.01 + i * 0.016; strokeOnly(g, g => { g.moveTo(x, y); g.lineTo(x + s * 0.035, y - 0.03); }, LW * 0.8); }
    if (c.kohl) strokeOnly(g, g => { g.moveTo(ex - s * 0.12, ey + 0.035); g.quadraticCurveTo(ex, ey + 0.07, ex + s * 0.14, ey + 0.0); }, LW * 1.1, '#2a1a14');
    if (!c.ghost) fillStroke(g, g => g.ellipse(ex - s * 0.135, ey + 0.012, 0.014, 0.01, 0, 0, TAU), 'rgba(200,110,100,0.7)', 0);
    if (!c.lashes && !c.ghost) strokeOnly(g, g => { g.moveTo(ex + s * (w - 0.005), ey - 0.015); g.lineTo(ex + s * (w + 0.035), ey - 0.035); }, LW * 0.9);
    if (!c.soft || e.bags || (c.marks || []).includes('bags') || wide > 0.5) strokeOnly(g, g => { g.moveTo(ex - s * w * 0.8, ey + 0.09 + wide * 0.03); g.quadraticCurveTo(ex, ey + 0.125 + wide * 0.03, ex + s * (w * 0.9), ey + 0.075 + wide * 0.03); }, LW * (c.old ? 0.6 : 0.48), c.skinDeep);
    if (c.age) strokeOnly(g, g => { g.moveTo(ex + s * 0.17, ey - 0.01); g.lineTo(ex + s * 0.22, ey - 0.03); g.moveTo(ex + s * 0.17, ey + 0.02); g.lineTo(ex + s * 0.22, ey + 0.03); }, LW * 0.4, c.skinDeep);
  }
}
function drawBrows(g, c, e) {
  const by0 = 1.06 - (e.browUp || 0) * 0.07;
  for (const s of [-1, 1]) {
    const [ex, xs] = eyeCoord(c, s);
    const asym = (e.browAsym || 0) * (s > 0 ? -0.092 : 0.032);
    const by = by0 - (s > 0 ? (e.skew || 0) * 0.07 : 0) + (s < 0 ? (e.skew || 0) * 0.015 : 0) + asym;
    g.save(); if (Q) { g.translate(ex, by); g.scale(xs, 1); g.translate(-ex, -by); }
    const B = kitOf(c).B;
    const inner = [ex - s * 0.13, by + 0.02 - (e.browIn || 0) * 0.08 + (B.inner || 0)], outer = [ex + s * 0.17, by + 0.03 + (e.browIn || 0) * 0.025 + (B.outer || 0)];
    const mid = [ex + s * 0.02, by - 0.035 - (e.browIn || 0) * 0.02 + (B.mid || 0)];
    const th = (c.browT ?? 0.045) * (B.k || 1);
    const bc = c.browCol || c.hairCol;
    const shape = g => { g.moveTo(inner[0], inner[1] - th * 0.5); g.quadraticCurveTo(mid[0], mid[1] - th * 0.6, outer[0], outer[1]); g.quadraticCurveTo(mid[0], mid[1] + th * 0.25, inner[0], inner[1] + th * 0.5); g.closePath(); };
    g.globalAlpha = 0.85; fillStroke(g, shape, bc, 0); g.globalAlpha = 1;
    const R = rng(31 + s); const qx = (t, a, b, m) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * m + t * t * b;
    g.strokeStyle = bc; g.lineCap = 'round';
    for (let k = 0; k < 34; k++) { const t = k / 33, x = qx(t, inner[0], outer[0], mid[0]), y = qx(t, inner[1], outer[1], mid[1] - 0.005) + (R() - 0.5) * th * 0.5;
      const L = th * (1.1 - t * 0.5) * (0.8 + R() * 0.5); g.lineWidth = LW * (0.45 + R() * 0.35);
      P(g, g => { g.moveTo(x - s * L * 0.15, y + L * 0.45); g.lineTo(x + s * L * 0.55, y - L * 0.45); }); g.stroke(); }
    if (e.browIn > 0.4) strokeOnly(g, g => { g.moveTo(qf(s * 0.04), by - 0.06); g.quadraticCurveTo(qf(s * 0.06), by - 0.01, qf(s * 0.03), by + 0.04); }, LW * 0.5, c.skinDeep);
    g.restore();
  }
  const fw = Math.max(e.browIn || 0, e.browUp || 0);
  const yng = c.young || c.child, nL = yng ? (fw > 0.85 ? 1 : 0) : 3; // young faces: no worry-lines (they read as age), at most one faint line at full fear
  if (fw > 0.4) for (let i = 0; i < nL; i++) strokeOnly(g, g => { const y = 0.82 + i * 0.055, w = 0.26 - i * 0.03; g.moveTo(qf(-w), y + 0.02); g.bezierCurveTo(qf(-w * 0.5), y - 0.02, qf(-w * 0.2), y + 0.015, FX(), y - 0.005); g.bezierCurveTo(qf(w * 0.2), y + 0.015, qf(w * 0.5), y - 0.02, qf(w), y + 0.02); }, LW * 0.5, yng ? 'rgba(90,50,30,0.3)' : c.skinDeep);
}
function drawNose(g, c) { const N = kitOf(c).N, nx = Q ? FX() : CX; g.save(); const ns = c.noseS || 1; g.translate(nx, 1.56); g.scale(ns * (c.noseW ?? N.w ?? 1), ns * (c.noseL ?? N.l ?? 1)); g.translate(-nx, -1.56); if (Q) drawNose34(g, c, N); else { drawNose0(g, c);
  if (N.bulb) { g.fillStyle = c.skinShade; P(g, g => g.ellipse(CX + 0.03, 1.5, 0.075, 0.06, 0, 0, TAU)); g.fill(); strokeOnly(g, g => { g.moveTo(CX - 0.06, 1.47); g.bezierCurveTo(CX - 0.05, 1.41, CX + 0.07, 1.41, CX + 0.09, 1.49); }, LW * 0.6, c.skinDeep); g.fillStyle = 'rgba(255,240,225,0.3)'; P(g, g => g.ellipse(CX - 0.02, 1.47, 0.03, 0.02, 0, 0, TAU)); g.fill(); }
  if (N.hook) { strokeOnly(g, g => { g.moveTo(CX + 0.04, 1.24); g.quadraticCurveTo(CX + 0.12, 1.32, CX + 0.1, 1.44); g.quadraticCurveTo(CX + 0.08, 1.52, CX + 0.02, 1.6); }, LW * 0.9, c.skinDeep); g.fillStyle = c.skinShade; P(g, g => g.ellipse(CX + 0.01, 1.6, 0.05, 0.022, 0, 0, TAU)); g.fill(); }
  if (N.ridge) strokeOnly(g, g => { g.moveTo(CX - 0.035, 1.18); g.quadraticCurveTo(CX - 0.03, 1.36, CX - 0.045, 1.48); }, LW * 0.8, c.skinDeep);
  if (N.round) { g.fillStyle = 'rgba(255,235,220,0.35)'; P(g, g => g.arc(CX - 0.01, 1.5, 0.035, 0, TAU)); g.fill(); }
  } g.restore(); }
function drawNose34(g, c, N) { // 3/4 angled nose facing +x: bridge depth, turned tip, near wing & nostril
  const nx = FX() - 0.01, hk = N.hook ? 0.045 : 0;
  // under-tip + back wing cel shadow
  g.fillStyle = c.skinShade; P(g, g => { g.moveTo(nx - 0.02, 1.2); g.quadraticCurveTo(nx + 0.04 + hk * 0.8, 1.37, nx + 0.095, 1.5); g.quadraticCurveTo(nx + 0.07, 1.58, nx - 0.04, 1.57); g.quadraticCurveTo(nx - 0.08, 1.44, nx - 0.04, 1.24); g.closePath(); }); g.fill();
  clipTo(g, g => g.ellipse(nx - 0.01, 1.43, 0.07, 0.13, 0, 0, TAU), () => hatch(g, [nx - 0.08, 1.3, 0.14, 0.25], { angle: Math.PI / 2, gap: 0.022, lw: 0.004, col: c.hatch, seed: 11 }));
  // angled nose bridge + hooked/straight ridge -> tip -> under-tip
  strokeOnly(g, g => { g.moveTo(nx - 0.01, 1.18); g.quadraticCurveTo(nx + 0.055 + hk, 1.36, nx + 0.11, 1.49); g.bezierCurveTo(nx + 0.13, 1.54, nx + 0.08, 1.58, nx + 0.015, 1.57); }, LW * (N.ridge ? 1.0 : 0.85), K);
  // near nostril flare + inner nostril cavity
  strokeOnly(g, g => { g.moveTo(nx - 0.06, 1.48); g.bezierCurveTo(nx - 0.11, 1.51, nx - 0.1, 1.58, nx - 0.03, 1.575); }, LW * 0.85, K);
  g.fillStyle = 'rgba(40,15,10,0.85)'; P(g, g => g.ellipse(nx - 0.025, 1.555, 0.024, 0.012, -0.25, 0, TAU)); g.fill();
  g.fillStyle = 'rgba(255,240,225,0.28)'; P(g, g => g.ellipse(nx + 0.06, 1.49, 0.024, 0.016, 0.2, 0, TAU)); g.fill();
  if (N.bulb) strokeOnly(g, g => { g.moveTo(nx + 0.02, 1.44); g.quadraticCurveTo(nx + 0.1, 1.44, nx + 0.11, 1.51); }, LW * 0.55, c.skinDeep);
  if (c.noseRing) { g.strokeStyle = '#e8b84a'; g.lineWidth = LW * 1.2; P(g, g => g.arc(nx - 0.095, 1.57, 0.042, -0.5, 4.2)); g.stroke(); g.fillStyle = '#c9302c'; P(g, g => g.arc(nx - 0.058, 1.6, 0.012, 0, TAU)); g.fill(); }
}
function drawNose0(g, c) {
  // bridge (shadow side) + nostrils + tip shadow
  g.fillStyle = c.skinShade;
  P(g, g => { g.moveTo(CX + 0.04, 1.2); g.quadraticCurveTo(CX + 0.07, 1.4, CX + 0.1, 1.52); g.lineTo(CX + 0.02, 1.52); g.quadraticCurveTo(CX + 0.03, 1.38, CX + 0.0, 1.22); g.closePath(); }); g.fill();
  strokeOnly(g, g => { g.moveTo(CX + 0.05, 1.22); g.quadraticCurveTo(CX + 0.075, 1.4, CX + 0.1, 1.5); }, LW * 0.7, c.skinDeep);
  strokeOnly(g, g => { g.moveTo(CX - 0.085, 1.18); g.quadraticCurveTo(CX - 0.06, 1.32, CX - 0.075, 1.44); }, LW * 0.45, c.skinDeep);
  g.fillStyle = c.skinShade; P(g, g => g.ellipse(CX, 1.58, 0.11, 0.035, 0, 0, TAU)); g.fill();
  clipTo(g, g => g.ellipse(CX + 0.06, 1.42, 0.07, 0.12, 0, 0, TAU), () => hatch(g, [CX, 1.3, 0.14, 0.25], { angle: Math.PI / 2, gap: 0.022, lw: 0.004, col: c.hatch, seed: 11 }));
  for (const s of [-1, 1]) {
    strokeOnly(g, g => { g.moveTo(CX + s * 0.06, 1.47); g.bezierCurveTo(CX + s * 0.13, 1.47, CX + s * 0.14, 1.56, CX + s * 0.07, 1.57); }, LW * 0.9);
    g.fillStyle = 'rgba(40,15,10,0.85)'; P(g, g => g.ellipse(CX + s * 0.04, 1.56, 0.022, 0.011, s * 0.3, 0, TAU)); g.fill();
  }
  strokeOnly(g, g => { g.moveTo(CX - 0.035, 1.555); g.quadraticCurveTo(CX, 1.575, CX + 0.035, 1.555); }, LW * 0.5, c.skinDeep);
  g.fillStyle = 'rgba(255,240,225,0.25)'; P(g, g => g.ellipse(CX - 0.015, 1.5, 0.025, 0.018, 0, 0, TAU)); g.fill();
  if (c.noseRing) { g.strokeStyle = '#e8b84a'; g.lineWidth = LW * 1.2; P(g, g => g.arc(CX - 0.1, 1.57, 0.045, -0.5, 4.2)); g.stroke(); g.fillStyle = '#c9302c'; P(g, g => g.arc(CX - 0.06, 1.6, 0.012, 0, TAU)); g.fill(); }
}
function drawMouth(g, c, e) {
  const Lp = kitOf(c).Lp, my = 1.75, w = (c.mouthW ?? 0.15) * (Lp.w || 1), lip = c.lip || '#8a4a3a', lipD = c.lipD || '#5a2a22', uK = Lp.up || 1, lK = Lp.low || 1;
  const m = e.mouth || 'neutral', M = (d = 0) => Q ? FX() + 0.015 + d * (d >= 0 ? 0.62 : 0.96) : CX + d;
  for (const s of [-1, 1]) strokeOnly(g, g => { g.moveTo(M(s * 0.025), my - 0.13); g.lineTo(M(s * 0.03), my - 0.05); }, LW * 0.4, c.skinDeep);
  const isTalkingOpen = ['open', 'scream', 'call', 'laugh', 'A', 'E', 'O', 'U', 'sad_open'].includes(m);
  const jawLift = c.mustache && isTalkingOpen ? 0.18 : 0;
  if (m === 'neutral' || m === 'tight') {
    for (const s of [-1, 1]) strokeOnly(g, g => { g.moveTo(M(s * w * 1.0), my - 0.015); g.quadraticCurveTo(M(s * w * 1.12), my + 0.005, M(s * w * 1.05), my + 0.03); }, LW * 0.45, c.skinDeep);
    fillStroke(g, g => { g.moveTo(M(-w), my); g.quadraticCurveTo(M(-w * 0.5), my - 0.045 * uK, M(0), my - 0.02 * uK); g.quadraticCurveTo(M(w * 0.5), my - 0.045 * uK, M(w), my); g.quadraticCurveTo(M(0), my + 0.01, M(-w), my); }, lipD, LW * 0.4);
    fillStroke(g, g => { g.moveTo(M(-w * 0.9), my + 0.005); g.quadraticCurveTo(M(0), my + (m === 'tight' ? 0.035 : 0.07) * lK, M(w * 0.9), my + 0.005); g.quadraticCurveTo(M(0), my + 0.015, M(-w * 0.9), my + 0.005); }, lip, LW * 0.4);
    strokeOnly(g, g => { g.moveTo(M(-w * 1.05), my + 0.005); g.quadraticCurveTo(M(0), my + 0.02, M(w * 1.05), my + 0.005); }, LW * 0.9);
    g.fillStyle = 'rgba(255,230,220,0.38)'; P(g, g => g.ellipse(M(-0.025), my + 0.04, 0.04, 0.011, 0, 0, TAU)); g.fill();
    g.fillStyle = 'rgba(255,230,220,0.25)'; P(g, g => g.ellipse(M(-0.05), my - 0.025, 0.025, 0.007, 0, 0, TAU)); g.fill();
    g.fillStyle = c.skinShade; P(g, g => g.ellipse(M(0), my + 0.095, 0.055, 0.018, 0, 0, TAU)); g.fill();
  } else if (m === 'open' || m === 'scream' || m === 'call') {
    const h = (m === 'scream' ? 0.17 : (m === 'call' ? 0.115 : 0.085)) * (1 + jawLift), ww = m === 'scream' ? w * 0.85 : w * 0.84;
    const mo = g => { g.moveTo(M(-ww), my); g.bezierCurveTo(M(-ww * 0.6), my - 0.04, M(ww * 0.6), my - 0.04, M(ww), my); g.bezierCurveTo(M(ww * 0.8), my + h, M(-ww * 0.8), my + h, M(-ww), my); };
    fillStroke(g, mo, '#2a0e0c', LW);
    clipTo(g, mo, () => { g.fillStyle = '#efe6dc'; g.fillRect(M(-ww) - 0.02, my - 0.05, ww * 2.2, 0.05 + 0.025); g.fillStyle = '#9a3a3a'; P(g, g => g.ellipse(M(0), my + h, ww * 0.55, h * 0.35, 0, 0, TAU)); g.fill(); });
    fillStroke(g, g => { g.moveTo(M(-ww * 1.05), my); g.bezierCurveTo(M(-ww * 0.6), my - 0.07, M(ww * 0.6), my - 0.07, M(ww * 1.05), my); g.bezierCurveTo(M(ww * 0.6), my - 0.035, M(-ww * 0.6), my - 0.035, M(-ww * 1.05), my); }, lipD, LW * 0.4);
    fillStroke(g, g => { g.moveTo(M(-ww * 0.9), my + h * 0.75); g.bezierCurveTo(M(-ww * 0.5), my + h + 0.045, M(ww * 0.5), my + h + 0.045, M(ww * 0.9), my + h * 0.75); g.bezierCurveTo(M(ww * 0.5), my + h + 0.005, M(-ww * 0.5), my + h + 0.005, M(-ww * 0.9), my + h * 0.75); }, lip, LW * 0.4);
    g.fillStyle = 'rgba(255,230,220,0.35)'; P(g, g => g.ellipse(M(-0.02), my + h + 0.025, 0.04, 0.009, 0, 0, TAU)); g.fill();
    g.fillStyle = c.skinShade; P(g, g => g.ellipse(M(0), my + h + 0.08, 0.055, 0.016, 0, 0, TAU)); g.fill();
  } else if (m === 'O') { // round 'oh' shape (lip sync + surprise)
    const ww = w * 0.48 * (Q ? 0.85 : 1), h = 0.11; const mo = g => g.ellipse(M(0), my + 0.035, ww, h * 0.62, 0, 0, TAU);
    fillStroke(g, mo, '#2a0e0c', LW); clipTo(g, mo, () => { g.fillStyle = '#9a3a3a'; P(g, g => g.ellipse(M(0), my + 0.1, ww * 0.7, 0.03, 0, 0, TAU)); g.fill(); });
    strokeOnly(g, mo, LW * 2.2, lip); strokeOnly(g, g => g.ellipse(M(0), my + 0.035, ww + 0.012, h * 0.62 + 0.012, 0, 0, TAU), LW * 0.5);
    g.fillStyle = c.skinShade; P(g, g => g.ellipse(M(0), my + 0.15, 0.05, 0.015, 0, 0, TAU)); g.fill();
  } else if (m === 'grit') { // clenched teeth (fear, strain)
    const ww = w * 1.02, h = 0.05; const mo = g => { g.moveTo(M(-ww), my); g.quadraticCurveTo(M(0), my - 0.035, M(ww), my); g.lineTo(M(ww * 0.95), my + h); g.quadraticCurveTo(M(0), my + h + 0.02, M(-ww * 0.95), my + h); g.closePath(); };
    fillStroke(g, mo, '#f1e8dc', LW); clipTo(g, mo, () => { strokeOnly(g, g => { g.moveTo(M(-ww), my + h * 0.5); g.lineTo(M(ww), my + h * 0.5); }, LW * 0.7, '#5a3a30'); for (let i = -3; i <= 3; i++) strokeOnly(g, g => { g.moveTo(M(i * ww * 0.27), my - 0.03); g.lineTo(M(i * ww * 0.27), my + h + 0.02); }, LW * 0.45, '#8a6a5a'); });
    strokeOnly(g, mo, LW * 1.4, lipD);
    for (const s of [-1, 1]) strokeOnly(g, g => { g.moveTo(M(s * ww * 1.05), my - 0.03); g.quadraticCurveTo(M(s * ww * 1.2), my + 0.025, M(s * ww * 1.08), my + 0.07); }, LW * 0.5, c.skinDeep);
  } else if (m === 'laugh' || m === 'smile') {
    const h = m === 'laugh' ? 0.1 : 0.04;
    const mo = g => { g.moveTo(M(-w * 1.15), my - 0.03); g.quadraticCurveTo(M(0), my + 0.01, M(w * 1.15), my - 0.03); g.quadraticCurveTo(M(0), my + h + 0.06, M(-w * 1.15), my - 0.03); };
    fillStroke(g, mo, '#3a1210', LW);
    clipTo(g, mo, () => { g.fillStyle = '#f3ece2'; g.fillRect(M(-w * 1.2), my - 0.05, w * 2.4, 0.06 + h * 0.3); });
    strokeOnly(g, g => { g.moveTo(M(-w * 1.15), my - 0.03); g.quadraticCurveTo(M(0), my + h + 0.06, M(w * 1.15), my - 0.03); }, LW * 0.6, lipD);
    for (const s of [-1, 1]) strokeOnly(g, g => { g.moveTo(M(s * w * 1.25), my - 0.08); g.quadraticCurveTo(M(s * w * 1.4), my - 0.02, M(s * w * 1.25), my + 0.04); }, LW * 0.6, c.skinDeep);
  } else if (m === 'A' || m === 'E' || m === 'sad_open') { // Preston-Blair / 2D rig lip-sync vowels: crisp upper teeth, tongue arc, expressive jaw
    const isE = m === 'E', isSad = m === 'sad_open';
    const ww = w * (isE ? 1.12 : 0.98), h = (isE ? 0.115 : (isSad ? 0.12 : 0.155)) * (1 + jawLift), yTop = isSad ? my + 0.018 : (c.mustache ? my - 0.002 : my - 0.015);
    const mo = isSad
      ? (g => { g.moveTo(M(-ww), yTop + 0.05); g.quadraticCurveTo(M(0), yTop - 0.055, M(ww), yTop + 0.05); g.quadraticCurveTo(M(0), yTop + h + 0.01, M(-ww), yTop + 0.05); })
      : (g => { g.moveTo(M(-ww), yTop); g.quadraticCurveTo(M(0), yTop + 0.018, M(ww), yTop); g.bezierCurveTo(M(ww * 0.88), yTop + h * 1.15, M(-ww * 0.88), yTop + h * 1.15, M(-ww), yTop); });
    fillStroke(g, mo, '#2a0e0c', LW);
    clipTo(g, mo, () => {
      if (!isSad) { g.fillStyle = '#f3ece2'; g.fillRect(M(-ww) - 0.02, yTop - 0.03, ww * 2.2, 0.06); }
      g.fillStyle = '#b4484c'; P(g, g => g.ellipse(M(0), yTop + h * 0.85, ww * 0.58, h * 0.36, 0, 0, TAU)); g.fill();
    });
    strokeOnly(g, mo, LW * 1.25, lipD);
    g.fillStyle = c.skinShade; P(g, g => g.ellipse(M(0), yTop + h + 0.04, 0.055, 0.016, 0, 0, TAU)); g.fill();
  } else if (m === 'U') { // tight pursed 'oo' vowel (smaller & thicker-lipped than 'O')
    const ww = w * 0.34 * (Q ? 0.85 : 1), h = 0.075; const mo = g => g.ellipse(M(0), my + 0.03, ww, h * 0.68, 0, 0, TAU);
    fillStroke(g, mo, '#2a0e0c', LW); strokeOnly(g, mo, LW * 2.4, lip); strokeOnly(g, g => g.ellipse(M(0), my + 0.03, ww + 0.014, h * 0.68 + 0.014, 0, 0, TAU), LW * 0.5);
  } else if (m === 'FV') { // upper teeth resting lightly on lower lip (f/v/bh phoneme)
    const ww = w * 0.92;
    fillStroke(g, g => { g.moveTo(M(-ww), my + 0.01); g.quadraticCurveTo(M(0), my + 0.065, M(ww), my + 0.01); g.quadraticCurveTo(M(0), my + 0.03, M(-ww), my + 0.01); }, lip, LW * 0.5);
    fillStroke(g, g => { g.moveTo(M(-ww * 0.82), my - 0.015); g.lineTo(M(ww * 0.82), my - 0.015); g.quadraticCurveTo(M(ww * 0.78), my + 0.032, M(0), my + 0.035); g.quadraticCurveTo(M(-ww * 0.78), my + 0.032, M(-ww * 0.82), my - 0.015); }, '#efe8dc', LW * 0.65);
    strokeOnly(g, g => { g.moveTo(M(-ww), my - 0.015); g.quadraticCurveTo(M(0), my - 0.028, M(ww), my - 0.015); }, LW * 1.1, lipD);
  } else if (m === 'smirk') { // asymmetric confident / sly half-smirk
    strokeOnly(g, g => { g.moveTo(M(-w * 0.82), my + 0.02); g.bezierCurveTo(M(-w * 0.2), my + 0.025, M(w * 0.45), my - 0.015, M(w * 1.14), my - 0.075); }, LW * 1.05);
    strokeOnly(g, g => { g.moveTo(M(w * 1.06), my - 0.11); g.quadraticCurveTo(M(w * 1.24), my - 0.07, M(w * 1.12), my - 0.02); }, LW * 0.55, c.skinDeep);
    fillStroke(g, g => { g.moveTo(M(-w * 0.55), my + 0.025); g.quadraticCurveTo(M(w * 0.15), my + 0.072 * lK, M(w * 0.72), my - 0.012); g.quadraticCurveTo(M(w * 0.12), my + 0.025, M(-w * 0.55), my + 0.025); }, lip, LW * 0.35);
  } else if (m === 'wobble') { // nervous trembling shock mouth
    const ww = w * 0.96, mo = g => { g.moveTo(M(-ww), my + 0.04); g.bezierCurveTo(M(-ww * 0.4), my - 0.035, M(0), my + 0.035, M(ww * 0.4), my - 0.03); g.quadraticCurveTo(M(ww * 0.8), my, M(ww), my + 0.055); g.bezierCurveTo(M(ww * 0.5), my + 0.105, M(-ww * 0.5), my + 0.105, M(-ww), my + 0.04); g.closePath(); };
    fillStroke(g, mo, '#2a0e0c', LW); strokeOnly(g, mo, LW * 1.4, lipD);
  }
  if (c.mustache) {
    const liftY = isTalkingOpen ? 0.028 : 0;
    const myM = my - liftY;
    const mu = g => { g.moveTo(M(0), myM - 0.085); g.bezierCurveTo(M(0.08), myM - 0.11, M(0.17), myM - 0.09, M(0.21), myM - 0.008); g.bezierCurveTo(M(0.15), myM - 0.032, M(0.08), myM - 0.028, M(0), myM - 0.032);
      g.bezierCurveTo(M(-0.08), myM - 0.028, M(-0.15), myM - 0.032, M(-0.21), myM - 0.008); g.bezierCurveTo(M(-0.17), myM - 0.09, M(-0.08), myM - 0.11, M(0), myM - 0.085); g.closePath(); };
    const MS = { thin: [1.0, 0.45, 0], thick: [1.1, 1.35, 0], walrus: [1.15, 1.7, 0.035], handlebar: [1.35, 0.9, -0.02] }[c.mustacheStyle] || [1, 1, 0];
    const dropClamp = isTalkingOpen ? Math.min(MS[2], 0.005) : MS[2];
    const syScale = isTalkingOpen ? MS[1] * 0.85 : MS[1];
    g.save();
    if (isTalkingOpen) { g.beginPath(); g.rect(M(-0.5), my - 0.35, 1.0, 0.345); g.clip(); } // keep open teeth/jaw clear below mustache
    g.save(); g.translate(M(0), myM - 0.06); g.scale(MS[0], syScale); g.translate(-M(0), -(myM - 0.06) - dropClamp);
    fillStroke(g, mu, c.mustache, LW * 0.6);
    if (c.mustacheStyle === 'handlebar') for (const s of [-1, 1]) strokeOnly(g, g => { g.moveTo(M(s * 0.2), myM - 0.01); g.quadraticCurveTo(M(s * 0.27), myM - 0.02, M(s * 0.26), myM - 0.08); }, LW * 1.6, c.mustache);
    clipTo(g, mu, () => { const R = rng(77); for (let i = 0; i < 70; i++) { const u = (R() - 0.5) * 0.44; strokeOnly(g, g => { g.moveTo(M(u * 0.6), myM - 0.115); g.lineTo(M(u * 1.05), myM - 0.005); }, LW * 0.35, R() < 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.35)'); } });
    g.restore(); const R2 = rng(78); g.strokeStyle = c.mustache; for (let i = 0; i < 26; i++) { const u = (R2() - 0.5) * 0.4, x = M(u), y = myM - 0.03 + Math.abs(u) * (isTalkingOpen ? 0.05 : 0.12); g.lineWidth = LW * 0.5; P(g, g => { g.moveTo(x, y - 0.02); g.lineTo(x + u * 0.12, y + 0.018 + R2() * 0.012); }); g.stroke(); }
    g.restore();
  }
}
function drawSweat(g, e) {
  if (!e.sweat) return;
  for (const [x, y, l] of [[CX - 0.38, 0.86, 0.12], [CX + 0.42, 0.98, 0.18]]) strokeOnly(g, g => { g.moveTo(x, y - l); g.lineTo(x, y - 0.03); }, LW * 0.5, 'rgba(230,240,250,0.6)');
  for (const [x, y, s] of [[CX - 0.38, 0.9, 1], [CX + 0.42, 1.03, 0.8], [CX + 0.15, 0.78, 0.7]]) {
    fillStroke(g, g => { g.moveTo(x, y - 0.05 * s); g.quadraticCurveTo(x + 0.025 * s, y, x, y + 0.025 * s); g.quadraticCurveTo(x - 0.025 * s, y, x, y - 0.05 * s); }, 'rgba(230,240,250,0.9)', LW * 0.4, 'rgba(60,70,80,0.8)');
  }
}

// ---------- hair / headwear presets ----------
export function hairMale(g, c, back) {
  if (back) return;
  const hp = g => { g.moveTo(CX - 0.56, 1.12); g.bezierCurveTo(CX - 0.62, 0.55, CX - 0.35, 0.28, CX, 0.28); g.bezierCurveTo(CX + 0.38, 0.28, CX + 0.63, 0.55, CX + 0.57, 1.12);
    g.lineTo(CX + 0.52, 1.0); g.bezierCurveTo(CX + 0.5, 0.75, CX + 0.42, 0.68, CX + 0.25, 0.66); g.quadraticCurveTo(CX + 0.12, 0.7, CX + 0.04, 0.64); g.quadraticCurveTo(CX - 0.1, 0.71, CX - 0.22, 0.66); g.bezierCurveTo(CX - 0.42, 0.68, CX - 0.5, 0.78, CX - 0.52, 1.0); g.closePath(); };
  fillStroke(g, hp, c.hairCol, LW);
  { const R = rng(13); g.strokeStyle = c.hairCol; g.lineWidth = LW * 0.6; for (let i = 0; i < 40; i++) { const t = i / 39, x = CX - 0.5 + t, y = 0.66 + Math.abs(x - CX) * 0.05 + (Math.abs(x - CX) > 0.42 ? (Math.abs(x - CX) - 0.42) * 2 : 0);
    if (Math.abs(x - CX) > 0.52) continue; P(g, g => { g.moveTo(x, y - 0.02); g.lineTo(x + (R() - 0.5) * 0.02, y + 0.02 + R() * 0.02); }); g.stroke(); } }
  clipTo(g, hp, () => {
    const R = rng(12);
    for (let row = 0; row < 9; row++) { const y = 0.33 + row * 0.055; for (let x = CX - 0.6 + (row % 2) * 0.035; x < CX + 0.6; x += 0.07) {
      const xx = x + (R() - 0.5) * 0.02, yy = y + (R() - 0.5) * 0.015 + Math.abs(xx - CX) * 0.05;
      strokeOnly(g, g => { g.moveTo(xx - 0.035, yy); g.quadraticCurveTo(xx, yy - 0.035, xx + 0.035, yy); }, LW * 0.5, c.hairHi || 'rgba(255,255,255,0.2)'); } }
    g.fillStyle = 'rgba(0,0,0,0.25)'; P(g, g => g.ellipse(CX + 0.35, 0.7, 0.3, 0.4, 0, 0, TAU)); g.fill();
  });
}
function odhni(g, c, back) {
  const col = c.odhni, bord = c.odhniBorder || '#e2a83a';
  if (back) {
    const o = g => { g.moveTo(CX - 0.95, 3.0); g.bezierCurveTo(CX - 0.9, 2.0, CX - 0.85, 0.5, CX, 0.22); g.bezierCurveTo(CX + 0.85, 0.5, CX + 0.9, 2.0, CX + 0.95, 3.0); g.closePath(); };
    fillStroke(g, o, col, LW);
    clipTo(g, o, () => { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(CX + 0.2, 0, 1, 3.7); hatch(g, [CX + 0.3, 1.5, 0.6, 2], { angle: 0.3, gap: 0.03, col: 'rgba(0,0,0,0.2)' });
      for (let i = -9; i <= 9; i++) strokeOnly(g, g => { g.moveTo(CX + i * 0.09, 0.2); g.quadraticCurveTo(CX + i * 0.1, 1.5, CX + i * 0.105, 3.0); }, LW * 0.35, 'rgba(255,200,180,0.12)'); });
    // hair under odhni
    const h = g => { g.moveTo(CX - 0.5, 2.25); g.bezierCurveTo(CX - 0.66, 1.4, CX - 0.6, 0.45, CX, 0.42); g.bezierCurveTo(CX + 0.6, 0.45, CX + 0.66, 1.4, CX + 0.5, 2.25); g.quadraticCurveTo(CX, 2.4, CX - 0.5, 2.25); g.closePath(); };
    fillStroke(g, h, c.hairCol, LW);
    clipTo(g, h, () => { for (let i = -10; i <= 10; i++) strokeOnly(g, g => { g.moveTo(CX + i * 0.055, 0.5); g.quadraticCurveTo(CX + i * 0.065, 1.4, CX + i * 0.05, 2.3); }, LW * 0.4, 'rgba(255,255,255,0.12)'); });
    return;
  }
  // front: hair parting + border rim over the forehead
  const fr = g => { g.moveTo(CX - 0.56, 1.25); g.bezierCurveTo(CX - 0.58, 0.68, CX - 0.3, 0.5, CX, 0.52); g.bezierCurveTo(CX + 0.3, 0.5, CX + 0.58, 0.68, CX + 0.56, 1.25); g.lineTo(CX + 0.5, 1.15); g.bezierCurveTo(CX + 0.48, 0.8, CX + 0.25, 0.66, CX + 0.02, 0.68); g.lineTo(CX - 0.02, 0.68); g.bezierCurveTo(CX - 0.25, 0.66, CX - 0.48, 0.8, CX - 0.5, 1.15); g.closePath(); };
  fillStroke(g, fr, c.hairCol, LW * 0.8);
  strokeOnly(g, g => { g.moveTo(CX, 0.53); g.lineTo(CX, 0.68); }, LW * 1.4, c.sindoor ? '#c22a20' : c.hairCol);
  const rim = g => { g.moveTo(CX - 0.72, 2.3); g.bezierCurveTo(CX - 0.78, 1.0, CX - 0.55, 0.3, CX, 0.27); g.bezierCurveTo(CX + 0.55, 0.3, CX + 0.78, 1.0, CX + 0.72, 2.3); g.lineTo(CX + 0.63, 2.3); g.bezierCurveTo(CX + 0.68, 1.05, CX + 0.48, 0.42, CX, 0.4); g.bezierCurveTo(CX - 0.48, 0.42, CX - 0.68, 1.05, CX - 0.63, 2.3); g.closePath(); };
  if (NIVI(c)) { // laal-paar / widow border: plain woven band, saree colour shows outside it
    const bw = c.borderW || 0.13;
    const out = g => { g.moveTo(CX - 0.74 - bw * 0.3, 2.2); g.bezierCurveTo(CX - 0.8 - bw * 0.3, 0.95, CX - 0.56, 0.24 - bw * 0.2, CX, 0.21 - bw * 0.2); g.bezierCurveTo(CX + 0.56, 0.24 - bw * 0.2, CX + 0.8 + bw * 0.3, 0.95, CX + 0.74 + bw * 0.3, 2.2); g.lineTo(CX + 0.63, 2.2); g.bezierCurveTo(CX + 0.68, 1.05, CX + 0.48, 0.42, CX, 0.4); g.bezierCurveTo(CX - 0.48, 0.42, CX - 0.68, 1.05, CX - 0.63, 2.2); g.closePath(); };
    const fillOnly = (f, col) => { P(g, f); g.fillStyle = col; g.fill(); };
    const inner = g => { g.moveTo(CX + 0.63, 2.2); g.bezierCurveTo(CX + 0.68, 1.05, CX + 0.48, 0.42, CX, 0.4); g.bezierCurveTo(CX - 0.48, 0.42, CX - 0.68, 1.05, CX - 0.63, 2.2); };
    fillOnly(out, col); strokeOnly(g, g => { g.moveTo(CX - 0.74 - bw * 0.3, 2.2); g.bezierCurveTo(CX - 0.8 - bw * 0.3, 0.95, CX - 0.56, 0.24 - bw * 0.2, CX, 0.21 - bw * 0.2); g.bezierCurveTo(CX + 0.56, 0.24 - bw * 0.2, CX + 0.8 + bw * 0.3, 0.95, CX + 0.74 + bw * 0.3, 2.2); }, LW * 0.8); // sides + top only: the fall below carries the cloth on, no seam line
    const inn = g => { g.moveTo(CX - 0.63 - bw, 2.2); g.bezierCurveTo(CX - 0.68 - bw, 1.0, CX - 0.5, 0.4 - bw, CX, 0.4 - bw); g.bezierCurveTo(CX + 0.5, 0.4 - bw, CX + 0.68 + bw, 1.0, CX + 0.63 + bw, 2.2); g.lineTo(CX + 0.63, 2.2); g.bezierCurveTo(CX + 0.68, 1.05, CX + 0.48, 0.42, CX, 0.4); g.bezierCurveTo(CX - 0.48, 0.42, CX - 0.68, 1.05, CX - 0.63, 2.2); g.closePath(); };
    fillOnly(inn, bord); strokeOnly(g, inner, LW * 0.8);
    return;
  }
  fillStroke(g, rim, bord, LW * 0.8);
  clipTo(g, rim, () => { const R = rng(3); g.fillStyle = '#fff3c8'; for (let i = 0; i < 70; i++) { const a = Math.PI * (0.05 + 0.9 * i / 70); const r = 0.69; P(g, g => g.arc(CX - Math.cos(a) * r * 1.02, 1.2 - Math.sin(a) * 0.86, 0.012, 0, TAU)); g.fill(); } });
  if (c.ghost && !c.fairy) { // torn edges + stain
    g.fillStyle = 'rgba(40,0,0,0.45)'; for (const [x, y, r] of [[CX - 0.66, 1.4, 0.05], [CX + 0.65, 1.9, 0.07], [CX - 0.6, 2.1, 0.04]]) { P(g, g => g.arc(x, y, r, 0, TAU)); g.fill(); }
  }
}
function odhniDrape(g, c) {
  if (NIVI(c)) return bengaliHeadFall(g, c);
  const col = c.odhni, bord = c.odhniBorder || '#e2a83a';
  const hx = u => Q ? CX + mapHead34(u) : CX + u;
  const bx = u => Q ? CX + mapBody34(u) : CX + u;
  for (const s of [-1, 1]) {
    const xInT = hx(s * 0.63), xOutT = hx(s * 0.72), yt = 2.34;
    const d = g => { g.moveTo(xOutT, yt); g.bezierCurveTo(bx(s * 0.76), 2.46, bx(s * 0.92), 2.52, bx(s * 1.08), 2.62); g.bezierCurveTo(bx(s * 1.25), 2.8, bx(s * 1.3), 3.3, bx(s * 1.34), 3.75);
      if (c.full) { g.bezierCurveTo(bx(s * 1.37), 4.05, bx(s * 1.47), 4.5, bx(s * 1.48), 4.95); g.quadraticCurveTo(bx(s * 1.25), 5.25, bx(s * 0.98), 5.3); g.bezierCurveTo(bx(s * 0.8), 4.8, bx(s * 0.72), 4.2, bx(s * 0.72), 3.75); } else g.lineTo(bx(s * 0.72), 3.75); g.bezierCurveTo(bx(s * 0.71), 3.2, bx(s * 0.66), 2.75, xInT, yt); g.closePath(); };
    fillStroke(g, d, col, LW);
    clipTo(g, d, () => { if (s > 0) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(CX, 2, 2, 4); }
      strokeOnly(g, g => { g.moveTo(xInT, yt); g.bezierCurveTo(bx(s * 0.69), 2.75, bx(s * 0.74), 3.2, bx(s * 0.76), 3.75); if (c.full) g.bezierCurveTo(bx(s * 0.77), 4.25, bx(s * 0.84), 4.8, bx(s * 1.0), 5.27); }, Q ? 0.036 : 0.045, bord);
      if (c.full) strokeOnly(g, g => { g.moveTo(bx(s * 1.47), 4.93); g.quadraticCurveTo(bx(s * 1.25), 5.23, bx(s * 0.99), 5.28); }, 0.045, bord); });
  }
}
function wetHair(g, c) { // ghost strands over the face: middle parting, clumped wet strands, drips
  const R = rng(21); const ends = [];
  // scalp cap with parting
  fillStroke(g, g => { g.moveTo(CX - 0.56, 0.95); g.bezierCurveTo(CX - 0.55, 0.55, CX - 0.3, 0.45, CX, 0.47); g.bezierCurveTo(CX + 0.3, 0.45, CX + 0.55, 0.55, CX + 0.56, 0.95); g.bezierCurveTo(CX + 0.35, 0.62, CX + 0.1, 0.56, CX, 0.6); g.bezierCurveTo(CX - 0.1, 0.56, CX - 0.35, 0.62, CX - 0.56, 0.95); g.closePath(); }, '#0c0c10', LW * 0.6);
  for (let i = 0; i < 95; i++) {
    const side = R() < 0.5 ? -1 : 1, u = Math.pow(R(), 0.8), x0 = CX + side * (0.02 + u * 0.56);
    const len = 0.9 + R() * 1.7 * (0.5 + u);
    if (u < 0.22 && R() < 0.75) continue; // keep the face partly visible
    const sway = (R() - 0.5) * 0.1, out = side * (0.04 + u * 0.08);
    g.strokeStyle = R() < 0.8 ? '#0a0a0e' : '#2a2a32'; g.lineWidth = LW * (0.7 + R() * 1.3);
    const y0 = 0.55 + R() * 0.08, x1 = x0 + out + sway * 0.5, y1 = 0.5 + len;
    P(g, g => { g.moveTo(CX + side * 0.02, 0.5); g.quadraticCurveTo(x0, y0 - 0.02, x0 + out * 0.5, y0 + 0.2); g.bezierCurveTo(x0 + out + sway, 1.1, x0 + out - sway, 1.6, x1, y1); }); g.stroke();
    if (R() < 0.25 && y1 < 2.6) ends.push([x1, y1]);
  }
  // white highlight streaks + drips
  for (let i = 0; i < 18; i++) { const side = R() < 0.5 ? -1 : 1, x = CX + side * (0.25 + R() * 0.3), y = 0.8 + R() * 0.8;
    strokeOnly(g, g => { g.moveTo(x, y); g.lineTo(x + side * 0.005, y + 0.15 + R() * 0.15); }, LW * 0.35, 'rgba(200,210,220,0.35)'); }
  for (const [x, y] of ends.slice(0, 9)) fillStroke(g, g => { g.moveTo(x, y + 0.01); g.quadraticCurveTo(x + 0.018, y + 0.045, x, y + 0.06); g.quadraticCurveTo(x - 0.018, y + 0.045, x, y + 0.01); }, 'rgba(225,235,240,0.9)', 0);
  // mole
  fillStroke(g, g => g.arc(CX - 0.17, 1.95, 0.014, 0, TAU), '#1a1214', 0);
}
function oldHairBun(g, c, back) {
  const hp = g => { g.moveTo(CX - 0.56, 1.15); g.bezierCurveTo(CX - 0.6, 0.5, CX - 0.3, 0.3, CX, 0.3); g.bezierCurveTo(CX + 0.3, 0.3, CX + 0.6, 0.5, CX + 0.56, 1.15); g.lineTo(CX + 0.5, 1.05); g.bezierCurveTo(CX + 0.45, 0.65, CX + 0.2, 0.6, CX, 0.6); g.bezierCurveTo(CX - 0.2, 0.6, CX - 0.45, 0.65, CX - 0.5, 1.05); g.closePath(); };
  if (!back) { fillStroke(g, hp, c.hairCol, LW); clipTo(g, hp, () => { for (let i = -10; i <= 10; i++) strokeOnly(g, g => { g.moveTo(CX + i * 0.01, 0.6); g.quadraticCurveTo(CX + i * 0.045, 0.35, CX + i * 0.06, 1.1); }, LW * 0.4, 'rgba(60,60,60,0.5)'); }); }
}

// ---------- clothes ----------
export function kurtaShawl(g, c) {
  const sw = c.noArms ? 1.0 : 1.42;
  const body = g => { g.moveTo(CX - 0.27, 2.3); g.bezierCurveTo(CX - 0.6, 2.4, CX - 0.9, 2.45, CX - Math.min(1.0, sw), 2.6); g.bezierCurveTo(CX - sw * 0.96, 2.75, CX - sw * 0.98, 3.2, CX - sw, 3.75); g.lineTo(CX + sw, 3.75); g.bezierCurveTo(CX + sw * 0.98, 3.2, CX + sw * 0.96, 2.75, CX + Math.min(1.0, sw), 2.6); g.bezierCurveTo(CX + 0.9, 2.45, CX + 0.6, 2.4, CX + 0.27, 2.3); g.closePath(); };
  fillStroke(g, body, c.cloth, LW);
  clipTo(g, body, () => {
    g.fillStyle = c.clothShade; P(g, g => { g.moveTo(CX + 0.4, 2.3); g.bezierCurveTo(CX + 0.9, 2.5, CX + 1.0, 3.0, CX + 1.1, 3.8); g.lineTo(CX + 2, 3.8); g.lineTo(CX + 2, 2.2); g.closePath(); }); g.fill();
    if (c.full !== true) hatch(g, [CX + 0.6, 2.5, 1.0, 1.3], { angle: 0.5, gap: 0.035, col: 'rgba(0,0,0,0.12)' }); // full figure: no flat-edged hatch block at the bust cut
    for (const [x0, y0, x1, y1] of [[-0.75, 2.6, -0.85, 3.7], [0.55, 2.7, 0.62, 3.7], [0.85, 2.65, 1.05, 3.7], [-0.35, 3.0, -0.4, 3.7], [0.3, 3.1, 0.32, 3.7]]) strokeOnly(g, g => { g.moveTo(CX + x0, y0); g.quadraticCurveTo(CX + (x0 + x1) / 2 + 0.04, (y0 + y1) / 2, CX + x1, y1); }, LW * 0.5, 'rgba(60,50,40,0.45)');
    for (let i = 0; i < 3; i++) { g.fillStyle = '#d8d0c0'; P(g, g => g.arc(CX, 2.85 + i * 0.18, 0.018, 0, TAU)); g.fill(); g.lineWidth = LW * 0.5; g.strokeStyle = K; g.stroke(); }
    // shawl over viewer-left shoulder
    if (c.shawl) {
      const sh = g => { g.moveTo(CX - 0.35, 2.3); g.bezierCurveTo(CX - 0.9, 2.3, CX - 1.4, 2.5, CX - 1.6, 3.8); g.lineTo(CX - 0.75, 3.8); g.bezierCurveTo(CX - 0.7, 3.1, CX - 0.55, 2.6, CX - 0.2, 2.42); g.closePath(); };
      fillStroke(g, sh, c.shawl, LW);
      clipTo(g, sh, () => { for (let i = 0; i < 6; i++) strokeOnly(g, g => { g.moveTo(CX - 0.4 - i * 0.12, 2.38); g.quadraticCurveTo(CX - 0.8 - i * 0.1, 2.9, CX - 0.9 - i * 0.12, 3.8); }, LW * 0.5, 'rgba(0,0,0,0.3)'); });
    }
    if (c.strap) strokeOnly(g, g => { g.moveTo(CX + 0.75, 2.42); g.lineTo(CX - 0.6, 3.8); }, 0.06, '#5a3a22');
  });
  // open V collar drawn OVER body top edge so no horizontal seam slices the neck
  { const v = g => { g.moveTo(Q ? CX - 0.28 : CX - 0.23, 2.24); g.lineTo(CX + 0.23, 2.24); g.lineTo(CX, 2.66); g.closePath(); };
    P(g, v); g.fillStyle = c.skin; g.fill();
    clipTo(g, v, () => { g.fillStyle = c.skinShade; if (Q) g.fillRect(CX - 0.35, 2.2, 0.22, 0.5); else g.fillRect(CX + 0.06, 2.2, 0.25, 0.5); neckLines(g, c, true); }); }
  fillStroke(g, g => { g.moveTo(CX - 0.27, 2.32); g.lineTo(CX, 2.75); g.lineTo(CX + 0.27, 2.32); g.lineTo(CX + 0.2, 2.32); g.lineTo(CX, 2.62); g.lineTo(CX - 0.2, 2.32); g.closePath(); }, c.clothShade, LW * 0.7);
  if (c.full === true) { // full figure: kurta runs on to the hip, under the bust cut (curved soft hem)
    const low = g => { g.moveTo(CX - sw, 3.6); g.bezierCurveTo(CX - 1.02, 4.3, CX - 1.0, 4.9, CX - 1.01, 5.44); g.quadraticCurveTo(CX - 1.01, 5.56, CX - 0.88, 5.56); g.quadraticCurveTo(CX, 5.62, CX + 0.88, 5.56); g.quadraticCurveTo(CX + 1.01, 5.56, CX + 1.01, 5.44); g.bezierCurveTo(CX + 1.0, 4.9, CX + 1.02, 4.3, CX + sw, 3.6); g.closePath(); };
    P(g, low); g.fillStyle = c.cloth; g.fill();
    strokeOnly(g, g => { g.moveTo(CX - sw, 3.6); g.bezierCurveTo(CX - 1.02, 4.3, CX - 1.0, 4.9, CX - 1.01, 5.44); g.quadraticCurveTo(CX - 1.01, 5.56, CX - 0.88, 5.56); g.quadraticCurveTo(CX, 5.62, CX + 0.88, 5.56); g.quadraticCurveTo(CX + 1.01, 5.56, CX + 1.01, 5.44); g.bezierCurveTo(CX + 1.0, 4.9, CX + 1.02, 4.3, CX + sw, 3.6); }, LW);
    clipTo(g, low, () => { g.fillStyle = c.clothShade; P(g, g => { g.moveTo(CX + 1.08, 3.55); g.bezierCurveTo(CX + 0.9, 4.3, CX + 0.75, 5.0, CX + 0.72, 5.6); g.lineTo(CX + 2, 5.6); g.lineTo(CX + 2, 3.55); g.closePath(); }); g.fill();
      for (const [x0, x1] of [[-0.6, -0.7], [0.3, 0.36], [-0.1, -0.12]]) strokeOnly(g, g => { g.moveTo(CX + x0, 3.8); g.quadraticCurveTo(CX + (x0 + x1) / 2 + 0.04, 4.7, CX + x1, 5.5); }, LW * 0.5, 'rgba(60,50,40,0.45)');
      if (c.shawl) { const sl = g => { g.moveTo(CX - 1.6, 3.6); g.lineTo(CX - 0.75, 3.6); g.bezierCurveTo(CX - 0.8, 4.2, CX - 0.85, 4.6, CX - 0.9, 5.0); g.lineTo(CX - 1.6, 5.0); g.closePath(); }; P(g, sl); g.fillStyle = c.shawl; g.fill(); strokeOnly(g, g => { g.moveTo(CX - 0.75, 3.6); g.bezierCurveTo(CX - 0.8, 4.2, CX - 0.85, 4.6, CX - 0.9, 5.0); g.lineTo(CX - 1.6, 5.0); }, LW); clipTo(g, sl, () => { for (let i = 0; i < 4; i++) strokeOnly(g, g => { g.moveTo(CX - 0.95 - i * 0.12, 3.6); g.lineTo(CX - 1.0 - i * 0.12, 5.0); }, LW * 0.5, 'rgba(0,0,0,0.3)'); }); } });
  }
}
function scareStraw(g, x, y, n, a0, spread, len, seed) { const R = rng(seed); for (let i = 0; i < n; i++) { const a = a0 + (R() - 0.5) * spread, L = len * (0.5 + R() * 0.6); g.strokeStyle = R() < 0.4 ? '#e2c46a' : (R() < 0.6 ? '#b8963e' : '#8a6a2a'); g.lineWidth = LW * (1 + R()); P(g, g => { g.moveTo(x + (R() - 0.5) * 0.1, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.5, y + Math.sin(a) * L * 0.5 + 0.03, x + Math.cos(a) * L, y + Math.sin(a) * L); }); g.stroke(); } }
function scareClothes(g, c) { // the same ragged maroon kurta as the scarecrow, straw at the collar, rope round the sack neck
  const sw = c.noArms ? 1.0 : 1.42;
  const body = g => { g.moveTo(CX - 0.27, 2.3); g.bezierCurveTo(CX - 0.6, 2.4, CX - 0.9, 2.45, CX - Math.min(1.0, sw), 2.6); g.bezierCurveTo(CX - sw * 0.96, 2.75, CX - sw * 0.98, 3.2, CX - sw, 3.75); g.lineTo(CX + sw, 3.75); g.bezierCurveTo(CX + sw * 0.98, 3.2, CX + sw * 0.96, 2.75, CX + Math.min(1.0, sw), 2.6); g.bezierCurveTo(CX + 0.9, 2.45, CX + 0.6, 2.4, CX + 0.27, 2.3); g.closePath(); };
  fillStroke(g, body, '#7a3a30', LW);
  clipTo(g, body, () => { g.fillStyle = '#5a2a24'; g.fillRect(CX + 0.45, 2.2, 1.2, 1.6); hatch(g, [CX + 0.5, 2.4, 1.0, 1.3], { angle: Math.PI / 2, gap: 0.03, lw: 0.005, col: 'rgba(0,0,0,0.2)' });
    for (const [x, y, w, h, col] of [[-0.9, 2.9, 0.42, 0.36, '#b8903e'], [0.6, 3.1, 0.36, 0.4, '#3e5a6a']]) { fillStroke(g, g => g.rect(CX + x, y, w, h), col, LW * 0.7); g.setLineDash([0.03, 0.03]); strokeOnly(g, g => g.rect(CX + x + 0.03, y + 0.03, w - 0.06, h - 0.06), LW * 0.5, '#e8dcc0'); g.setLineDash([]); }
    fillStroke(g, g => g.ellipse(CX - 0.3, 3.35, 0.06, 0.04, 0.3, 0, TAU), '#1a0e0a', LW * 0.5); });
  fillStroke(g, g => { g.moveTo(CX - 0.3, 2.32); g.lineTo(CX, 2.85); g.lineTo(CX + 0.3, 2.32); g.closePath(); }, '#1a0e0a', LW * 1.2);
  scareStraw(g, CX, 2.45, 30, -Math.PI / 2, 1.8, 0.4, 11);
  strokeOnly(g, g => { g.moveTo(CX - 0.3, 2.2); g.quadraticCurveTo(CX, 2.3, CX + 0.3, 2.2); }, 0.06, '#a88a50');
}
function scareHead(g, c) { // sack-cloth face: faint irregular weave, X-stitched seams, straw at the temples, WRAPPED cloth turban with knot + tail
  g.save(); g.globalCompositeOperation = 'source-atop'; // burlap texture: short broken thread dashes + slubs, never a full grid
  const R0 = rng(5);
  for (let i = 0; i < 520; i++) { const x = CX - 0.62 + R0() * 1.24, y = 0.85 + R0() * 1.3, hz = R0() < 0.7, L = 0.03 + R0() * 0.05;
    g.strokeStyle = `rgba(70,50,25,${0.12 + R0() * 0.12})`; g.lineWidth = 0.004 + R0() * 0.003; P(g, g => { g.moveTo(x, y); hz ? g.lineTo(x + L, y + (R0() - 0.5) * 0.006) : g.lineTo(x + (R0() - 0.5) * 0.006, y + L); }); g.stroke(); }
  for (let i = 0; i < 40; i++) { const x = CX - 0.6 + R0() * 1.2, y = 0.9 + R0() * 1.2; g.fillStyle = 'rgba(255,235,190,0.12)'; P(g, g => g.ellipse(x, y, 0.02 + R0() * 0.02, 0.008, 0, 0, TAU)); g.fill(); }
  g.restore();
  for (const s of [-1, 1]) { strokeOnly(g, g => { g.moveTo(CX + s * 0.5, 0.98); g.quadraticCurveTo(CX + s * 0.53, 1.45, CX + s * 0.38, 1.9); }, LW * 0.7, '#4a3620');
    for (let k = 0; k < 6; k++) { const t = (k + 0.5) / 6, y = 0.98 + t * 0.9, x = CX + s * (0.5 + Math.sin(t * Math.PI) * 0.03 - t * t * 0.12);
      strokeOnly(g, g => { g.moveTo(x - 0.025, y - 0.025); g.lineTo(x + 0.025, y + 0.025); g.moveTo(x + 0.025, y - 0.025); g.lineTo(x - 0.025, y + 0.025); }, LW * 0.6, '#2a1a10'); } }
  scareStraw(g, CX - 0.56, 1.05, 10, Math.PI + 0.2, 1.0, 0.25, 41); scareStraw(g, CX + 0.56, 1.05, 10, -0.2, 1.0, 0.25, 42);
  // tail hanging behind the left ear
  const tail = g => { g.moveTo(CX - 0.5, 0.7); g.bezierCurveTo(CX - 0.8, 0.85, CX - 0.85, 1.2, CX - 0.78, 1.55); g.lineTo(CX - 0.7, 1.47); g.lineTo(CX - 0.65, 1.6); g.bezierCurveTo(CX - 0.7, 1.2, CX - 0.64, 0.95, CX - 0.42, 0.8); g.closePath(); };
  fillStroke(g, tail, '#9a8250', LW); clipTo(g, tail, () => { for (let i = 0; i < 3; i++) strokeOnly(g, g => { g.moveTo(CX - 0.52 - i * 0.07, 0.78); g.quadraticCurveTo(CX - 0.78 - i * 0.02, 1.1, CX - 0.72 - i * 0.02, 1.5); }, LW * 0.5, '#6e5a34'); });
  const mass = g => { g.moveTo(CX - 0.66, 0.92); g.bezierCurveTo(CX - 0.72, 0.4, CX - 0.4, 0.16, CX, 0.16); g.bezierCurveTo(CX + 0.4, 0.16, CX + 0.72, 0.4, CX + 0.68, 0.92); g.quadraticCurveTo(CX, 0.8, CX - 0.66, 0.92); g.closePath(); };
  fillStroke(g, mass, '#8e7648', LW * 1.2); clipTo(g, mass, () => { g.fillStyle = '#6e5a34'; g.fillRect(CX + 0.25, 0, 1, 1.2); });
  for (let i = 0; i < 4; i++) { // wrapped bands following the skull, alternating tilt, overlapping (no gaps)
    const y0 = 0.26 + i * 0.13, wd = 0.56 + i * 0.045, th = 0.125, tl = (i % 2 ? 1 : -1) * 0.025;
    const band = g => { g.moveTo(CX - wd, y0 + th + tl); g.bezierCurveTo(CX - wd * 0.6, y0 - th * 0.6, CX + wd * 0.6, y0 - th * 0.6 - tl, CX + wd, y0 + th - tl); g.lineTo(CX + wd * 0.99, y0 + th * 2.1 - tl); g.bezierCurveTo(CX + wd * 0.6, y0 + th * 0.6 - tl, CX - wd * 0.6, y0 + th * 0.6 + tl, CX - wd * 0.99, y0 + th * 2.2 + tl); g.closePath(); };
    fillStroke(g, band, i % 2 ? '#c4a86a' : '#b89c60', LW);
    clipTo(g, band, () => { g.fillStyle = '#9a8250'; g.fillRect(CX + wd * 0.35, 0, 1, 2); hatch(g, [CX + wd * 0.4, y0 - 0.1, wd * 0.6, 0.35], { angle: Math.PI / 2, gap: 0.02, lw: 0.0035, col: 'rgba(40,25,10,0.35)', seed: i });
      for (let f = 0; f < 4; f++) strokeOnly(g, g => { const fx = CX - wd * 0.75 + f * wd * 0.45; g.moveTo(fx, y0 + 0.02); g.quadraticCurveTo(fx + 0.05, y0 + 0.08, fx + 0.09, y0 + 0.16); }, LW * 0.45, '#6e5a34'); });
  }
  const cross = g => { g.moveTo(CX - 0.62, 0.86); g.bezierCurveTo(CX - 0.3, 0.7, CX + 0.1, 0.42, CX + 0.5, 0.24); g.lineTo(CX + 0.6, 0.36); g.bezierCurveTo(CX + 0.2, 0.54, CX - 0.2, 0.8, CX - 0.5, 0.96); g.closePath(); };
  fillStroke(g, cross, '#cdb276', LW); clipTo(g, cross, () => { g.fillStyle = '#a08a58'; g.fillRect(CX + 0.22, 0, 1, 1.2); for (let f = 0; f < 3; f++) strokeOnly(g, g => { const fx = CX - 0.4 + f * 0.32; g.moveTo(fx, 0.95 - f * 0.22); g.quadraticCurveTo(fx + 0.04, 0.88 - f * 0.22, fx + 0.02, 0.8 - f * 0.22); }, LW * 0.45, '#6e5a34'); });
  fillStroke(g, g => g.ellipse(CX - 0.42, 0.62, 0.08, 0.065, -0.4, 0, TAU), '#9a8250', LW); // knot
  strokeOnly(g, g => { g.moveTo(CX - 0.48, 0.6); g.quadraticCurveTo(CX - 0.42, 0.66, CX - 0.36, 0.58); }, LW * 0.5, '#6e5a34');
}
// chest skin that grows out of the neck: filled, but its top edge is NOT stroked (no seam line across the neck),
// and the neck's shadow side runs on down into the chest and fades out
// NECK + COLLARBONE LINES - every line is ATTACHED at both ends (user, 7 Dec 2026: "ye line attach nahi hoti"):
// neck muscle: starts ON the neck outline under the jaw -> ends at the throat notch; notch joins the two;
// collarbones start AT the notch and run out until they meet the shoulder outline. No line may start or stop in open skin.
function neckLines(g, c, chest) {
  const SD = c.skinDeep, nx = 0.035, ny = 2.47;
  for (const s of [-1, 1]) {
    const sx = s < 0 ? (Q ? -0.34 : -0.262) : (Q ? 0.14 : 0.262);
    strokeOnly(g, g => { g.moveTo(CX + sx, 1.93); g.bezierCurveTo(CX + sx * 0.78, 2.12, CX + s * 0.09, 2.34, CX + s * nx, ny); }, LW * 0.6, SD);
  }
  strokeOnly(g, g => { g.moveTo(CX - nx, ny); g.quadraticCurveTo(CX, ny + 0.035, CX + nx, ny); }, LW * 0.6, SD);
  if (chest) for (const s of [-1, 1]) strokeOnly(g, g => { g.moveTo(CX + s * nx, ny); g.bezierCurveTo(CX + s * 0.25, ny - 0.05, CX + s * 0.55, ny - 0.03, CX + s * 0.9, ny + 0.06); }, LW * 0.5, SD);
}
function chestSkin(g, c, body) {
  P(g, body); g.fillStyle = c.skin; g.fill();
  clipTo(g, body, () => {
    // the neck's shadow side ends on the collarbone as a clean cel shape (no soft smear, no hard box)
    g.fillStyle = c.skinShade; P(g, g => { g.moveTo(CX + 0.08, 2.15); g.lineTo(CX + 0.08, 2.47); g.quadraticCurveTo(CX + 0.3, 2.43, CX + 0.52, 2.48); g.lineTo(CX + 0.62, 2.15); g.closePath(); }); g.fill();
  });
  neckLines(g, c, true); // drawn again over the chest skin so every line runs on until it meets another line
  // stroke the outline everywhere except the band where the chest meets the neck
  g.save(); P(g, g => { g.rect(-1, -1, 6, 6); g.rect(CX - 0.252, 2.18, 0.504, 0.2); }); g.clip('evenodd');
  P(g, body); g.lineWidth = LW; g.strokeStyle = K; g.stroke(); g.restore();
}
function blouseSaree(g, c) {
  if (NIVI(c)) return bengaliSaree(g, c);
  const armFree = c.noArms;
  const body = g => { g.moveTo(CX - 0.25, 2.3); g.bezierCurveTo(CX - 0.55, 2.4, CX - 0.85, 2.45, CX - 1.0, 2.6); g.bezierCurveTo(CX - (armFree ? 0.96 : 1.16), 2.75, CX - (armFree ? 0.94 : 1.22), 3.2, CX - (armFree ? 0.92 : 1.26), 3.75); if (c.full) { g.lineTo(CX - 0.77, 4.6); g.lineTo(CX + 0.77, 4.6); } g.lineTo(CX + (armFree ? 0.94 : 1.26), 3.75); g.bezierCurveTo(CX + (armFree ? 0.96 : 1.22), 3.2, CX + (armFree ? 0.98 : 1.16), 2.75, CX + 1.0, 2.6); g.bezierCurveTo(CX + 0.85, 2.45, CX + 0.55, 2.4, CX + 0.25, 2.3); g.closePath(); };
  chestSkin(g, c, body);
  if (c.full) clipTo(g, body, () => { g.fillStyle = c.skinShade; g.fillRect(CX + 0.3, 4.0, 1, 0.7); });
  const bl = g => { g.moveTo(CX - (armFree ? 0.96 : 1.33), 3.75); g.bezierCurveTo(CX - (armFree ? 0.96 : 1.3), 3.0, CX - (armFree ? 0.96 : 1.15), 2.66, CX - (armFree ? 0.94 : 1.0), 2.56); g.bezierCurveTo(CX - 0.85, 2.47, CX - 0.6, 2.42, CX - 0.44, 2.42); g.bezierCurveTo(CX - 0.38, 2.62, CX - 0.2, 2.72, CX, 2.72); g.bezierCurveTo(CX + 0.2, 2.72, CX + 0.38, 2.62, CX + 0.44, 2.42); g.bezierCurveTo(CX + 0.6, 2.42, CX + 0.85, 2.47, CX + (armFree ? 0.94 : 1.0), 2.56); g.bezierCurveTo(CX + (armFree ? 0.98 : 1.15), 2.66, CX + (armFree ? 0.98 : 1.3), 3.0, CX + (armFree ? 0.96 : 1.33), 3.75); if (c.full) { g.lineTo(CX + 0.96, 4.18); g.quadraticCurveTo(CX, 4.24, CX - 0.96, 4.18); } g.closePath(); };
  fillStroke(g, bl, c.blouse, LW);
  clipTo(g, bl, () => { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(CX + 0.4, 2.6, 1.2, 1.7); g.fillStyle = (c.goldJ || '#e8b84a'); P(g, g => { g.moveTo(CX - 0.44, 2.42); g.bezierCurveTo(CX - 0.38, 2.62, CX - 0.2, 2.72, CX, 2.72); g.bezierCurveTo(CX + 0.2, 2.72, CX + 0.38, 2.62, CX + 0.44, 2.42); g.lineTo(CX + 0.5, 2.43); g.bezierCurveTo(CX + 0.43, 2.67, CX + 0.22, 2.77, CX, 2.77); g.bezierCurveTo(CX - 0.22, 2.77, CX - 0.43, 2.67, CX - 0.5, 2.43); g.closePath(); }); g.fill(); });
  // pallu across
  const pl = g => { g.moveTo(CX + 0.55, 2.4); g.bezierCurveTo(CX + 0.4, 2.9, CX - 0.2, 3.4, CX - 0.6, 3.75); if (c.full) { g.lineTo(CX - 0.95, 4.06); g.lineTo(CX - 0.95, 4.6); g.lineTo(CX - 0.39, 4.6); } g.lineTo(CX + 0.2, 3.75); g.bezierCurveTo(CX + 0.5, 3.3, CX + 0.8, 2.9, CX + 0.9, 2.45); g.closePath(); };
  fillStroke(g, pl, c.odhni, LW);
  clipTo(g, pl, () => { strokeOnly(g, g => { g.moveTo(CX + 0.86, 2.47); g.bezierCurveTo(CX + 0.76, 2.9, CX + 0.46, 3.3, CX + 0.16, 3.75); if (c.full) g.lineTo(CX - 0.42, 4.6); }, 0.04, c.odhniBorder || (c.goldJ || '#e2a83a')); });
  // necklace (ends meet neck outline cleanly, never poke into air)
  if (c.necklace) {
    strokeOnly(g, g => { g.moveTo(CX - 0.255, 2.33); g.quadraticCurveTo(CX, 2.72, CX + 0.255, 2.33); }, LW * 2.2, (c.goldJ || '#e2b04a'));
    for (let i = 0; i < 11; i++) { const a = i / 10; const x = CX - 0.255 + a * 0.51, y = 2.33 + Math.sin(a * Math.PI) * 0.19; fillStroke(g, g => g.arc(x, y + 0.02, 0.02, 0, TAU), '#f0c860', LW * 0.4); }
    fillStroke(g, g => { g.moveTo(CX - 0.06, 2.54); g.lineTo(CX + 0.06, 2.54); g.lineTo(CX, 2.68); g.closePath(); }, (c.goldJ || '#e2b04a'), LW * 0.5);
    fillStroke(g, g => g.arc(CX, 2.58, 0.022, 0, TAU), '#c22a20', LW * 0.4);
  }
}
// ---- BENGALI DRAPE (refs ref_saree2: r75/r77/r79 laal-paar, r18/r33 head pallu, r10/r15 widow white)
// Read from the photos: ONE cloth. Pallu over HER LEFT shoulder (viewer right), a wide band across the chest down to the
// viewer-left waist, BROAD border on both long edges; when the head is covered the same cloth goes up over the head
// (border frames the face) and falls on the other shoulder. Arms are FREE: blouse sleeve to mid upper arm, bare arm below.
// No cape, no grey sleeves, no Nivi pleat fan.
function bengaliArm(g, c, s) {
  const a = g => { g.moveTo(CX + s * 0.98, 2.6); g.bezierCurveTo(CX + s * 1.18, 2.62, CX + s * 1.32, 2.85, CX + s * 1.36, 3.2); g.bezierCurveTo(CX + s * 1.4, 3.6, CX + s * 1.42, 3.95, CX + s * 1.42, 4.3);
    if (c.full) { g.bezierCurveTo(CX + s * 1.44, 4.6, CX + s * 1.42, 4.8, CX + s * 1.4, 5.0); g.bezierCurveTo(CX + s * 1.36, 5.5, CX + s * 1.32, 5.8, CX + s * 1.3, 6.05); g.lineTo(CX + s * 1.06, 6.05); g.bezierCurveTo(CX + s * 1.06, 5.6, CX + s * 1.06, 5.2, CX + s * 1.07, 4.75); }
    else g.lineTo(CX + s * 1.06, 4.3);
    g.bezierCurveTo(CX + s * 1.05, 4.2, CX + s * 1.03, 3.7, CX + s * 1.02, 3.4); g.bezierCurveTo(CX + s * 1.0, 3.1, CX + s * 0.96, 2.85, CX + s * 0.9, 2.66); g.closePath(); };
  fillStroke(g, a, s > 0 ? c.skinShade : c.skin, LW);
  clipTo(g, a, () => {
    const sy = c.fullSleeve ? (c.full ? 5.92 : 4.4) : 3.5; // garhwali angra: sleeve to the wrist (refs ref_garhwal_women2 r01/r05/r08)
    const sl = g => { g.moveTo(CX + s * 0.8, 2.5); g.lineTo(CX + s * 1.6, 2.5); g.lineTo(CX + s * 1.6, sy); g.quadraticCurveTo(CX + s * 1.25, sy + 0.08, CX + s * 0.9, sy - 0.04); g.closePath(); };
    fillStroke(g, sl, c.blouse, LW * 0.8);
    if (c.fullSleeve && c.full) strokeOnly(g, g => { g.moveTo(CX + s * 0.9, sy - 0.16); g.quadraticCurveTo(CX + s * 1.25, sy - 0.08, CX + s * 1.6, sy - 0.12); }, LW * 0.6); // cuff
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(s > 0 ? CX + 1.05 : CX - 1.2, 2.5, 0.15, 4);
    if (c.full) strokeOnly(g, g => { g.moveTo(CX + s * 1.1, 4.75); g.quadraticCurveTo(CX + s * 1.22, 4.82, CX + s * 1.36, 4.76); }, LW * 0.5, c.skinDeep);
  });
}
function bordered(g, path, edges, col, bord, bw) { // fill a cloth piece, then lay a broad woven border along the given edge paths
  fillStroke(g, path, col, LW);
  clipTo(g, path, () => { for (const e of edges) { strokeOnly(g, e, bw * 2, bord); strokeOnly(g, e, LW * 0.5, 'rgba(0,0,0,0.35)'); } });
  strokeOnly(g, path, LW);
}
function garhwaliAngra(g, c) { // Garhwal (refs ref_garhwal_women2 r01/r03/r05/r06/r08): long full-sleeve angra/blouse covering the whole torso,
  // a patka (waist cloth) tied round the waist with the knot + ends on one side; head in a tied dhantu scarf (bengaliHeadFall garhwali branch)
  const body = g => { g.moveTo(CX - 0.25, 2.3); g.bezierCurveTo(CX - 0.55, 2.4, CX - 0.85, 2.45, CX - 1.0, 2.6); g.bezierCurveTo(CX - 1.12, 2.75, CX - 1.12, 3.2, CX - 1.1, 3.75); if (c.full) { g.lineTo(CX - 0.8, 4.6); g.lineTo(CX + 0.8, 4.6); } g.lineTo(CX + 1.1, 3.75); g.bezierCurveTo(CX + 1.12, 3.2, CX + 1.12, 2.75, CX + 1.0, 2.6); g.bezierCurveTo(CX + 0.85, 2.45, CX + 0.55, 2.4, CX + 0.25, 2.3); g.closePath(); };
  chestSkin(g, c, body);
  const ang = g => { g.moveTo(CX - 1.12, 3.75); g.bezierCurveTo(CX - 1.14, 3.1, CX - 1.12, 2.7, CX - 1.02, 2.56); g.bezierCurveTo(CX - 0.85, 2.47, CX - 0.6, 2.42, CX - 0.44, 2.42); g.bezierCurveTo(CX - 0.38, 2.62, CX - 0.2, 2.72, CX, 2.72); g.bezierCurveTo(CX + 0.2, 2.72, CX + 0.38, 2.62, CX + 0.44, 2.42); g.bezierCurveTo(CX + 0.6, 2.42, CX + 0.85, 2.47, CX + 1.02, 2.56); g.bezierCurveTo(CX + 1.12, 2.7, CX + 1.14, 3.1, CX + 1.12, 3.75);
    if (c.full) { g.lineTo(CX + 0.86, 4.7); g.lineTo(CX - 0.86, 4.7); } g.closePath(); };
  fillStroke(g, ang, c.blouse, LW);
  clipTo(g, ang, () => { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(CX + 0.45, 2.4, 1.2, 2.4);
    strokeOnly(g, g => { g.moveTo(CX + 0.06, 2.72); g.lineTo(CX + 0.1, 4.75); }, LW * 0.7); // front opening
    for (let i = 0; i < (c.full ? 5 : 3); i++) fillStroke(g, g => g.arc(CX + 0.16, 2.95 + i * 0.32, 0.025, 0, TAU), c.goldJ || '#d8b060', LW * 0.4); });
  if (!c.noArms) for (const s of [-1, 1]) bengaliArm(g, { ...c, fullSleeve: true }, s);
  if (c.full) { // patka: waist cloth, knot on the viewer-left hip, two ends hanging
    const pk = c.patka || '#ece6d6';
    const band = g => { g.moveTo(CX - 0.9, 4.4); g.quadraticCurveTo(CX, 4.5, CX + 0.9, 4.4); g.lineTo(CX + 0.92, 4.74); g.quadraticCurveTo(CX, 4.84, CX - 0.92, 4.74); g.closePath(); };
    fillStroke(g, band, pk, LW); clipTo(g, band, () => { g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(CX + 0.4, 4.3, 1, 0.6); for (const y of [4.52, 4.63]) strokeOnly(g, g => { g.moveTo(CX - 0.9, y); g.quadraticCurveTo(CX, y + 0.1, CX + 0.9, y); }, LW * 0.4, 'rgba(0,0,0,0.25)'); });
    for (const [dx, len] of [[-0.06, 0.62], [0.08, 0.5]]) fillStroke(g, g => { g.moveTo(CX - 0.62 + dx, 4.7); g.lineTo(CX - 0.5 + dx, 4.7); g.bezierCurveTo(CX - 0.48 + dx * 1.4, 4.7 + len * 0.65, CX - 0.48 + dx * 1.5, 4.7 + len - 0.04, CX - 0.51 + dx * 1.5, 4.7 + len); g.quadraticCurveTo(CX - 0.56 + dx * 1.5, 4.7 + len + 0.02, CX - 0.62 + dx * 1.5, 4.7 + len - 0.04); g.closePath(); }, pk, LW * 0.8);
    fillStroke(g, g => g.ellipse(CX - 0.56, 4.6, 0.11, 0.09, 0, 0, TAU), pk, LW * 0.8);
  }
  if (c.necklace) strokeOnly(g, g => { g.moveTo(CX - 0.255, 2.33); g.quadraticCurveTo(CX, 2.68, CX + 0.255, 2.33); }, LW * 2.2, (c.goldJ || '#e2b04a'));
}
function bengaliSaree(g, c) {
  if (c.drape === 'garhwali') return garhwaliAngra(g, c);
  const col = c.odhni, bord = c.odhniBorder || '#c41424', bw = c.borderW || 0.13;
  // the pallu's back fall: hangs behind HER LEFT arm (viewer right), border on its outer edge (skipped on 3/4 full-body so no stick juts outside the hip)
  if (!Q || !c.full) {
    const bfx = c.noArms ? 1.04 : 1.44, bfe = c.noArms ? 1.08 : 1.48;
    const bf = g => { g.moveTo(CX + 0.96, 2.62); g.bezierCurveTo(CX + (bfx + 0.96) / 2, 2.7, CX + bfx, 3.1, CX + bfx, 3.7); g.bezierCurveTo(CX + bfe, 4.3, CX + bfe, 5.6, CX + bfe - 0.03, c.full ? 7.52 : 3.92); g.quadraticCurveTo(CX + bfe - 0.06, c.full ? 7.72 : 4.02, CX + 0.98, c.full ? 7.62 : 4.0); g.lineTo(CX + 0.96, 2.9); g.closePath(); };
    bordered(g, bf, [g => { g.moveTo(CX + (bfx + 0.96) / 2, 2.7); g.bezierCurveTo(CX + bfx, 3.1, CX + bfx, 3.7, CX + bfe, 4.3); g.lineTo(CX + bfe, 7.75); }, ...(c.full ? [g => { g.moveTo(CX + 0.95, 7.6); g.quadraticCurveTo(CX + (0.95 + bfe) / 2, 7.7, CX + bfe + 0.04, 7.62); }] : [])], col, bord, bw);
  }
  const body = g => { g.moveTo(CX - 0.25, 2.3); g.bezierCurveTo(CX - 0.55, 2.4, CX - 0.85, 2.45, CX - 1.0, 2.6); g.bezierCurveTo(CX - 1.12, 2.75, CX - 1.12, 3.2, CX - 1.1, 3.75); if (c.full) { g.lineTo(CX - 0.77, 4.6); g.lineTo(CX + 0.77, 4.6); } g.lineTo(CX + 1.1, 3.75); g.bezierCurveTo(CX + 1.12, 3.2, CX + 1.12, 2.75, CX + 1.0, 2.6); g.bezierCurveTo(CX + 0.85, 2.45, CX + 0.55, 2.4, CX + 0.25, 2.3); g.closePath(); };
  chestSkin(g, c, body);
  if (c.full) clipTo(g, body, () => { g.fillStyle = c.skinShade; g.fillRect(CX + 0.3, 4.0, 1, 0.7); });
  const bl = g => { g.moveTo(CX - 1.12, 3.75); g.bezierCurveTo(CX - 1.14, 3.1, CX - 1.12, 2.7, CX - 1.02, 2.56); g.bezierCurveTo(CX - 0.85, 2.47, CX - 0.6, 2.42, CX - 0.44, 2.42); g.bezierCurveTo(CX - 0.38, 2.62, CX - 0.2, 2.72, CX, 2.72); g.bezierCurveTo(CX + 0.2, 2.72, CX + 0.38, 2.62, CX + 0.44, 2.42); g.bezierCurveTo(CX + 0.6, 2.42, CX + 0.85, 2.47, CX + 1.02, 2.56); g.bezierCurveTo(CX + 1.12, 2.7, CX + 1.14, 3.1, CX + 1.12, 3.75); if (c.full) { g.lineTo(CX + 0.98, 4.16); g.quadraticCurveTo(CX, 4.22, CX - 0.98, 4.16); } g.closePath(); };
  fillStroke(g, bl, c.blouse, LW);
  clipTo(g, bl, () => { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(CX + 0.45, 2.6, 1.2, 1.7); });
  if (!c.noArms) for (const s of [-1, 1]) bengaliArm(g, c, s);
  // the pallu band: from over her left shoulder diagonally across the chest to the viewer-left waist, tucked there
  const yb = c.full ? 4.55 : 4.1;
  // full body (user refs): the band runs on past the waist and ends on the viewer-left HIP, so the top and the skirt read as ONE saree
  const top = c.full ? g => { g.moveTo(CX + 0.5, 2.42); g.bezierCurveTo(CX + 0.2, 2.85, CX - 0.5, 3.4, CX - 0.85, 4.0); g.quadraticCurveTo(CX - 1.0, 4.6, CX - 1.0, 5.35); }
    : g => { g.moveTo(CX + 0.5, 2.42); g.bezierCurveTo(CX + 0.2, 2.85, CX - 0.45, 3.3, CX - 1.0, 3.62); };
  // modest (old widow, refs r10/r15): the cloth covers the whole front down to the waist, no midriff shows
  const modest = c.modest !== false; // user refs (7 Dec): the pallu covers the WHOLE front - chest and belly - for every woman, not only widows
  const lx = modest ? 0.8 : -0.2;
  const low = modest ? g => { g.moveTo(CX + 1.12, 2.66); g.bezierCurveTo(CX + 1.1, 3.4, CX + 1.0, 4.0, CX + lx, yb); } : g => { g.moveTo(CX + 1.12, 2.66); g.bezierCurveTo(CX + 1.0, 3.2, CX + 0.4, 3.85, CX - 0.2, yb); };
  const pl = c.full ? g => { g.moveTo(CX + 0.5, 2.42); g.bezierCurveTo(CX + 0.2, 2.85, CX - 0.5, 3.4, CX - 0.85, 4.0); g.quadraticCurveTo(CX - 1.0, 4.6, CX - 1.0, 5.35);
      g.quadraticCurveTo(CX - 0.1, 5.15, CX + 0.85, 4.62); g.bezierCurveTo(CX + 1.0, 4.0, CX + 1.1, 3.4, CX + 1.12, 2.66); g.bezierCurveTo(CX + 0.85, 2.5, CX + 0.65, 2.44, CX + 0.5, 2.42); g.closePath(); }
    : g => { g.moveTo(CX + 0.5, 2.42); g.bezierCurveTo(CX + 0.2, 2.85, CX - 0.45, 3.3, CX - 1.0, 3.62); if (c.full) { g.lineTo(CX - 0.96, 4.0); g.lineTo(CX - 0.8, yb); } else g.lineTo(CX - 1.0, yb); g.lineTo(CX + lx, yb);
    if (modest) g.bezierCurveTo(CX + 1.0, 4.0, CX + 1.1, 3.4, CX + 1.12, 2.66); else g.bezierCurveTo(CX + 0.4, 3.85, CX + 1.0, 3.2, CX + 1.12, 2.66); g.bezierCurveTo(CX + 0.85, 2.5, CX + 0.65, 2.44, CX + 0.5, 2.42); g.closePath(); };
  fillStroke(g, pl, col, LW);
  clipTo(g, pl, () => {
    g.fillStyle = 'rgba(0,0,0,0.1)'; P(g, g => { g.moveTo(CX + 0.6, 2.3); g.lineTo(CX + 1.3, 2.5); g.lineTo(CX + 0.2, yb + 0.1); g.lineTo(CX - 0.3, yb + 0.1); g.closePath(); }); g.fill();
    for (const k of [0.3, 0.55]) strokeOnly(g, g => { g.moveTo(CX + 0.28 + k * 0.84, 2.38 + k * 0.28); g.bezierCurveTo(CX + 0.1 + k * 0.6, 2.95 + k * 0.3, CX - 0.4 + k * 0.5, 3.45 + k * 0.3, CX - 0.95 + k * 0.7, 3.8 + k * 0.5); }, LW * 0.45, 'rgba(0,0,0,0.22)'); // soft folds along the band
    for (const e of (modest ? [top] : [top, low])) { strokeOnly(g, e, bw * 2, bord); strokeOnly(g, e, LW * 0.5, 'rgba(0,0,0,0.35)'); }
  });
  strokeOnly(g, pl, LW);
  if (c.necklace) strokeOnly(g, g => { g.moveTo(CX - 0.255, 2.33); g.quadraticCurveTo(CX, 2.68, CX + 0.255, 2.33); }, LW * 2.2, (c.goldJ || '#e2b04a'));
}
function bengaliHeadFall(g, c) { // continuous headscarf/pallu fall from odhni bottom (mapHead34 at y 2.28) to shoulder/pallu (mapBody34 at y 2.42..2.66): zero seam step or horn
  const col = c.odhni, bord = c.odhniBorder || '#c41424', bw = c.borderW || 0.13;
  const hx = u => Q ? CX + mapHead34(u) : CX + u;
  const bx = u => Q ? CX + mapBody34(u) : CX + u;
  const lr = (a, b, t) => a + (b - a) * t;
  const yt = 2.24; // tucks 0.04u behind odhni bottom edge (y = 2.28)
  if (c.drape === 'garhwali') {
    for (const s of [-1, 1]) {
      const xInT = hx(s * 0.63), xOutT = hx(s * (0.74 + bw * 0.3));
      const xInB = bx(s * 0.56), xOutB = bx(s * 1.0);
      const bwS = Q ? Math.max(0.024, Math.abs(hx(s * (0.63 + bw)) - xInT)) : bw;
      const f = g => { g.moveTo(xOutT, yt); g.bezierCurveTo(xOutT, 2.36, lr(xOutT, xOutB, 0.55), 2.48, xOutB, 2.6); g.quadraticCurveTo(lr(xInB, xOutB, 0.5), 2.66, xInB, 2.58); g.bezierCurveTo(lr(xInT, xInB, 0.5), 2.45, xInT, 2.34, xInT, yt); g.closePath(); };
      bordered(g, f, [g => { g.moveTo(xInT, yt); g.bezierCurveTo(xInT, 2.34, lr(xInT, xInB, 0.5), 2.45, xInB, 2.6); }], col, bord, bwS);
    }
    return;
  }
  const lInT = hx(-0.63), lOutT = hx(-(0.74 + bw * 0.3)), lInB = bx(-0.58), lOutB = bx(-1.0);
  const lbw = Q ? Math.max(0.03, Math.abs(hx(-(0.63 + bw)) - lInT)) : bw;
  const lf = g => { g.moveTo(lOutT, yt); g.bezierCurveTo(lOutT, 2.36, lr(lOutT, lOutB, 0.55), 2.48, lOutB, 2.6); g.quadraticCurveTo(lr(lInB, lOutB, 0.5), 2.66, lInB, 2.58); g.bezierCurveTo(lr(lInT, lInB, 0.5), 2.45, lInT, 2.34, lInT, yt); g.closePath(); };
  bordered(g, lf, [g => { g.moveTo(lInT, yt); g.bezierCurveTo(lInT, 2.34, lr(lInT, lInB, 0.5), 2.45, lInB, 2.6); }], col, bord, lbw);
  const rInT = hx(0.63), rOutT = hx(0.74 + bw * 0.3), rInB = bx(0.5), rOutB = bx(1.12);
  const rbw = Q ? Math.max(0.03, Math.abs(hx(0.63 + bw) - rInT)) : bw;
  const rf = g => { g.moveTo(rOutT, yt); g.bezierCurveTo(rOutT, 2.36, lr(rOutT, rOutB, 0.65), 2.48, rOutB, 2.66); g.bezierCurveTo(bx(0.85), 2.5, bx(0.65), 2.44, rInB, 2.42); g.bezierCurveTo(lr(rInT, rInB, 0.55), 2.36, rInT, 2.3, rInT, yt); g.closePath(); };
  bordered(g, rf, [g => { g.moveTo(rInT, yt); g.bezierCurveTo(rInT, 2.3, lr(rInT, rInB, 0.55), 2.36, rInB, 2.42); }], col, bord, rbw);
}
function jewelry(g, c) {
  const fx = FX(), earX = CX - (Q ? 0.59 : 0.6);
  if (c.studs) for (const sd of (Q ? [-1] : [-1, 1])) { const x = Q ? earX : CX + sd * 0.6; fillStroke(g, g => g.arc(x, 1.43, 0.022, 0, TAU), (c.goldJ || '#e2b04a'), LW * 0.5); }
  if (c.bindi) fillStroke(g, g => g.ellipse(fx, 1.06 - (c.bindiR ? c.bindiR * 0.4 : 0), (c.bindiR || 0.03) * (Q ? 0.88 : 1), c.bindiR || 0.03, 0, 0, TAU), '#b8201a', LW * 0.4);
  if (c.tikka) { strokeOnly(g, g => { g.moveTo(Q ? CX + 0.11 : CX, 0.42); g.lineTo(fx, 0.86); }, LW * 1.2, (c.goldJ || '#e2b04a')); fillStroke(g, g => g.ellipse(fx, 0.9, 0.032, 0.045, 0, 0, TAU), (c.goldJ || '#e2b04a'), LW * 0.5); fillStroke(g, g => g.arc(fx, 0.9, 0.015, 0, TAU), '#c22a20', 0); }
  if (c.earrings) for (const s of (Q ? [-1] : [-1, 1])) { const x = Q ? earX : CX + s * 0.6; fillStroke(g, g => g.arc(x, 1.47, 0.03, 0, TAU), (c.goldJ || '#e2b04a'), LW * 0.5); fillStroke(g, g => { g.moveTo(x - 0.07, 1.62); g.quadraticCurveTo(x, 1.48, x + 0.07, 1.62); g.closePath(); }, (c.goldJ || '#e2b04a'), LW * 0.5); for (let i = 0; i < 4; i++) fillStroke(g, g => g.arc(x - 0.05 + i * 0.033, 1.65, 0.012, 0, TAU), '#f6efe0', LW * 0.3); }
}


// ---------- shaadi cast: clothes + headwear ----------
function bodyShape(w = 1.42, full = 0) { return g => { g.moveTo(CX - 0.27, 2.3); g.bezierCurveTo(CX - 0.6, 2.4, CX - 0.95, 2.45, CX - 1.12, 2.6); g.bezierCurveTo(CX - 1.3, 2.75, CX - w + 0.04, 3.2, CX - w, 3.75);
  if (full === 1) { g.bezierCurveTo(CX - w, 4.2, CX - 0.88, 4.6, CX - 0.88, 5.0); g.lineTo(CX - 0.9, 5.35); g.lineTo(CX + 0.9, 5.35); g.lineTo(CX + 0.88, 5.0); g.bezierCurveTo(CX + 0.88, 4.6, CX + w, 4.2, CX + w, 3.75); }
  else if (full === 2) { g.bezierCurveTo(CX - w, 4.3, CX - 0.9, 4.8, CX - 0.92, 5.4); g.bezierCurveTo(CX - 0.98, 6.4, CX - 1.04, 7.3, CX - 1.08, 8.0); g.lineTo(CX + 1.08, 8.0); g.bezierCurveTo(CX + 1.04, 7.3, CX + 0.98, 6.4, CX + 0.92, 5.4); g.bezierCurveTo(CX + 0.9, 4.8, CX + w, 4.3, CX + w, 3.75); }
  g.lineTo(CX + w, 3.75); g.bezierCurveTo(CX + w - 0.04, 3.2, CX + 1.3, 2.75, CX + 1.12, 2.6); g.bezierCurveTo(CX + 0.95, 2.45, CX + 0.6, 2.4, CX + 0.27, 2.3); g.closePath(); }; }
function photogVest(g, c) { // check shirt with collar, khaki pocket vest, camera on a strap
  const body = bodyShape(c.noArms ? 1.0 : 1.42, c.full ? 1 : 0); const YB = c.full ? 5.45 : 3.8;
  fillStroke(g, body, c.cloth, LW);
  clipTo(g, body, () => { g.strokeStyle = 'rgba(40,60,90,0.35)'; g.lineWidth = 0.012; for (let x = CX - 1.5; x < CX + 1.5; x += 0.14) { P(g, g => { g.moveTo(x, 2.2); g.lineTo(x, YB); }); g.stroke(); } for (let y = 2.35; y < YB; y += 0.14) { P(g, g => { g.moveTo(CX - 1.5, y); g.lineTo(CX + 1.5, y); }); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(CX + 0.5, 2.2, 1.2, 3.4); if (c.full) for (let i = 0; i < 3; i++) fillStroke(g, g => g.arc(CX, 3.95 + i * 0.4, 0.025, 0, TAU), '#f4f4f0', LW * 0.5); });
  { const v = g => { g.moveTo(Q ? CX - 0.295 : CX - 0.27, 2.2); g.lineTo(CX + 0.27, 2.2); g.lineTo(CX + 0.26, 2.3); g.lineTo(CX, 2.64); g.lineTo(CX - 0.26, 2.3); g.closePath(); }; // open collar: the neck runs on down into a V of skin, no seam across the neck
    P(g, v); g.fillStyle = c.skin; g.fill(); clipTo(g, v, () => neckLines(g, c, true)); clipTo(g, v, () => { const gr = g.createLinearGradient(0, 2.26, 0, 2.5); gr.addColorStop(0, c.skinShade); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(CX + 0.08, 2.2, 0.3, 0.45); }); }
  for (const sd of [-1, 1]) fillStroke(g, g => { g.moveTo(CX + sd * 0.05, 2.62); g.lineTo(CX + sd * 0.3, 2.28); g.lineTo(CX + sd * 0.42, 2.52); g.closePath(); }, c.cloth, LW * 0.8); // shirt collar points
  for (const sd of [-1, 1]) { // vest panels
    const v = g => { g.moveTo(CX + sd * 0.3, 2.34); g.bezierCurveTo(CX + sd * 0.6, 2.42, CX + sd * 0.95, 2.46, CX + sd * 1.1, 2.6); g.bezierCurveTo(CX + sd * 1.25, 2.8, CX + sd * 1.32, 3.2, CX + sd * 1.36, 3.75); if (c.full) { g.bezierCurveTo(CX + sd * 1.36, 4.2, CX + sd * 0.9, 4.6, CX + sd * 0.9, 5.0); g.lineTo(CX + sd * 0.92, 5.4); g.lineTo(CX + sd * 0.22, 5.4); } g.lineTo(CX + sd * 0.2, 3.75); g.lineTo(CX + sd * 0.16, 2.9); g.closePath(); };
    fillStroke(g, v, c.vest, LW);
    clipTo(g, v, () => { if (sd > 0) { g.fillStyle = c.vestS; g.fillRect(CX + 0.62, 2.3, 1, 3.3); hatch(g, [CX + 0.65, 2.6, 0.7, c.full ? 2.8 : 1.1], { angle: Math.PI / 2, gap: 0.03, lw: 0.005, col: 'rgba(0,0,0,0.18)' }); }
      for (const [y, w] of (c.full ? [[2.95, 0.34], [3.35, 0.38], [4.4, 0.4]] : [[2.95, 0.34], [3.35, 0.38]])) { const x = CX + sd * 0.42 - (sd < 0 ? w : 0); fillStroke(g, g => g.rect(x, y, w, 0.26), sd > 0 ? c.vestS : c.vest, LW * 0.7); fillStroke(g, g => g.rect(x - 0.01, y - 0.02, w + 0.02, 0.08), sd > 0 ? c.vestS : c.vest, LW * 0.7); g.setLineDash([0.02, 0.02]); strokeOnly(g, g => g.rect(x + 0.025, y + 0.07, w - 0.05, 0.16), LW * 0.4, 'rgba(40,30,20,0.6)'); g.setLineDash([]); } });
  }
  // strap from the viewer-left shoulder to the camera
  strokeOnly(g, g => { g.moveTo(CX - 0.55, 2.42); g.quadraticCurveTo(CX - 0.3, 3.0, CX - 0.05, 3.2); g.moveTo(CX + 0.55, 2.42); g.quadraticCurveTo(CX + 0.4, 3.0, CX + 0.4, 3.2); }, 0.05, '#1e1e22');
  // camera (DSLR) hanging on the chest
  fillStroke(g, g => g.roundRect(CX - 0.42, 3.15, 0.84, 0.48, 0.06), '#26262a', LW);
  fillStroke(g, g => g.roundRect(CX - 0.32, 3.06, 0.3, 0.12, 0.03), '#26262a', LW * 0.8);
  clipTo(g, g => g.roundRect(CX - 0.42, 3.15, 0.84, 0.48, 0.06), () => { g.fillStyle = '#18181c'; g.fillRect(CX + 0.12, 3.1, 0.4, 0.6); hatch(g, [CX - 0.4, 3.45, 0.8, 0.2], { angle: Math.PI / 2, gap: 0.02, lw: 0.004, col: 'rgba(255,255,255,0.08)' }); });
  fillStroke(g, g => g.arc(CX, 3.42, 0.17, 0, TAU), '#121214', LW); fillStroke(g, g => g.arc(CX, 3.42, 0.11, 0, TAU), '#2a3448', LW * 0.6);
  fillStroke(g, g => g.arc(CX - 0.035, 3.39, 0.03, 0, TAU), 'rgba(255,255,255,0.55)', 0);
  fillStroke(g, g => g.rect(CX + 0.22, 3.2, 0.12, 0.05), '#c8c8c8', LW * 0.5);
}
function sherwani(g, c) { // cream brocade sherwani, band collar, gold placket + buttons, maroon dupatta, marigold-and-rose mala
  const body = bodyShape(c.noArms ? 1.0 : 1.42, c.full ? 2 : 0); const F = !!c.full;
  fillStroke(g, body, c.cloth, LW);
  clipTo(g, body, () => { const R = rng(31); g.fillStyle = 'rgba(190,150,70,0.35)'; for (let i = 0; i < (F ? 260 : 90); i++) { const x = CX - 1.3 + R() * 2.6, y = 2.45 + R() * (F ? 5.6 : 1.3); P(g, g => { g.moveTo(x, y - 0.03); g.lineTo(x + 0.02, y); g.lineTo(x, y + 0.03); g.lineTo(x - 0.02, y); g.closePath(); }); g.fill(); } // brocade motifs
    g.fillStyle = c.clothShade; P(g, g => { g.moveTo(CX + 0.4, 2.3); g.bezierCurveTo(CX + 0.9, 2.5, CX + 1.0, 3.0, CX + 1.1, 3.8); if (F) { g.bezierCurveTo(CX + 0.8, 4.6, CX + 0.6, 5.4, CX + 0.6, 6.2); g.lineTo(CX + 0.66, 8.1); g.lineTo(CX + 2, 8.1); } else g.lineTo(CX + 2, 3.8); g.lineTo(CX + 2, 2.2); g.closePath(); }); g.fill();
    if (F) clipTo(g, g => g.rect(CX + 0.6, 2.5, 1.0, 5.6), () => hatch(g, [CX + 0.6, 2.5, 1.0, 5.6], { angle: 0.5, gap: 0.035, col: 'rgba(0,0,0,0.12)' })); else hatch(g, [CX + 0.6, 2.5, 1.0, 1.3], { angle: 0.5, gap: 0.035, col: 'rgba(0,0,0,0.12)' });
    fillStroke(g, g => g.rect(CX - 0.07, 2.45, 0.14, F ? 5.6 : 1.4), c.gold, LW * 0.6);
    if (F) { fillStroke(g, g => g.rect(CX - 1.2, 7.86, 2.4, 0.2), c.gold, LW * 0.6); for (const sd of [-1, 1]) strokeOnly(g, g => { g.moveTo(CX + sd * 0.55, 5.3); g.quadraticCurveTo(CX + sd * 0.6, 6.6, CX + sd * 0.66, 7.86); }, LW * 0.5, 'rgba(120,90,40,0.5)'); }
    for (let i = 0; i < (F ? 10 : 6); i++) fillStroke(g, g => g.arc(CX, 2.6 + i * 0.2, 0.028, 0, TAU), '#f4e2a0', LW * 0.5); });
  // band collar
  fillStroke(g, g => { g.moveTo(CX - 0.29, 2.2); g.quadraticCurveTo(CX, 2.32, CX + 0.29, 2.2); g.lineTo(CX + 0.3, 2.36); g.quadraticCurveTo(CX, 2.5, CX - 0.3, 2.36); g.closePath(); }, c.gold, LW * 0.8);
  // dupatta over the viewer-left shoulder
  const sh = g => { g.moveTo(CX - 0.35, 2.32); g.bezierCurveTo(CX - 0.9, 2.3, CX - 1.4, 2.5, CX - 1.6, 3.8); if (c.full) { g.bezierCurveTo(CX - 1.64, 4.6, CX - 1.64, 5.6, CX - 1.6, 7.7); g.lineTo(CX - 1.27, 7.75); g.bezierCurveTo(CX - 1.25, 7.0, CX - 1.23, 6.4, CX - 1.22, 6.0); g.bezierCurveTo(CX - 1.16, 5.0, CX - 0.86, 4.2, CX - 0.85, 3.8); } else g.lineTo(CX - 0.85, 3.8); g.bezierCurveTo(CX - 0.8, 3.1, CX - 0.6, 2.6, CX - 0.25, 2.45); g.closePath(); };
  fillStroke(g, sh, c.dupatta, LW); clipTo(g, sh, () => { strokeOnly(g, g => { g.moveTo(CX - 0.3, 2.43); g.bezierCurveTo(CX - 0.6, 2.62, CX - 0.8, 3.1, CX - 0.86, 3.8); if (c.full) { g.bezierCurveTo(CX - 0.88, 4.2, CX - 1.18, 5.0, CX - 1.245, 6.0); g.bezierCurveTo(CX - 1.255, 6.4, CX - 1.27, 7.0, CX - 1.29, 7.75); } }, 0.05, c.gold); for (let i = 0; i < 4; i++) strokeOnly(g, g => { g.moveTo(CX - 0.5 - i * 0.15, 2.4); g.quadraticCurveTo(CX - 0.9 - i * 0.12, 2.9, CX - 1.0 - i * 0.14, 3.8); if (c.full) g.quadraticCurveTo(CX - 1.14 - i * 0.12, 5.5, CX - 1.34 - i * 0.07, 7.7); }, LW * 0.5, 'rgba(0,0,0,0.3)'); });
  if (c.full) { fillStroke(g, g => g.rect(CX - 1.6, 7.7, 0.34, 0.07), c.gold, LW * 0.5); for (let i = 0; i < 5; i++) strokeOnly(g, g => { g.moveTo(CX - 1.57 + i * 0.07, 7.77); g.lineTo(CX - 1.57 + i * 0.07, 7.92); }, LW * 0.6, c.gold); }
  // mala: chain of marigolds with a rose every 4th, hanging in a U over the chest
  for (let i = 0; i <= 26; i++) { const t = i / 26, a = Math.PI * t, x = CX - Math.cos(a) * 0.62, y = 2.38 + Math.sin(a) * 1.05; const rose = i % 4 === 2;
    if (rose) { fillStroke(g, g => g.arc(x, y, 0.06, 0, TAU), '#b0182a', LW * 0.6); strokeOnly(g, g => g.arc(x, y, 0.035, 0.3, 5.2), LW * 0.45, '#5a0a14'); strokeOnly(g, g => g.arc(x + 0.01, y, 0.015, 0, 4), LW * 0.4, '#5a0a14'); continue; }
    const pet = g => { const n = 12; for (let k = 0; k <= n; k++) { const a2 = k / n * TAU, r = k % 2 ? 0.045 : 0.062; const px = x + Math.cos(a2) * r, py = y + Math.sin(a2) * r; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); }; // ruffled marigold
    fillStroke(g, pet, i % 2 ? '#f0a020' : '#e88a14', LW * 0.6); fillStroke(g, g => g.arc(x, y, 0.025, 0, TAU), '#c86a0a', 0); for (let k = 0; k < 5; k++) strokeOnly(g, g => { const a2 = k * 1.26; g.moveTo(x + Math.cos(a2) * 0.02, y + Math.sin(a2) * 0.02); g.lineTo(x + Math.cos(a2) * 0.05, y + Math.sin(a2) * 0.05); }, LW * 0.3, 'rgba(120,50,0,0.6)'); }
}
function safa(g, c) { // red wedding turban: dome mass, bands wrapped DIAGONALLY and clipped to the dome (smooth sides, no stacked plates), bandhani dots, gold kalgi + plume, tail
  const col = c.safa, colS = c.safaS;
  const tail = g => { g.moveTo(CX + 0.5, 0.75); g.bezierCurveTo(CX + 0.85, 0.85, CX + 0.92, 1.4, CX + 0.85, 2.1); g.lineTo(CX + 0.7, 2.05); g.bezierCurveTo(CX + 0.75, 1.5, CX + 0.7, 1.05, CX + 0.48, 0.92); g.closePath(); };
  fillStroke(g, tail, colS, LW); clipTo(g, tail, () => { for (let i = 0; i < 3; i++) strokeOnly(g, g => { g.moveTo(CX + 0.55 + i * 0.06, 0.9); g.quadraticCurveTo(CX + 0.85, 1.4, CX + 0.74 + i * 0.04, 2.05); }, LW * 0.5, 'rgba(0,0,0,0.3)'); });
  const mass = g => { g.moveTo(CX - 0.63, 1.0); g.bezierCurveTo(CX - 0.74, 0.5, CX - 0.48, 0.1, CX, 0.08); g.bezierCurveTo(CX + 0.48, 0.1, CX + 0.74, 0.5, CX + 0.65, 1.0); g.quadraticCurveTo(CX, 0.86, CX - 0.63, 1.0); g.closePath(); };
  fillStroke(g, mass, colS, LW * 1.2);
  clipTo(g, mass, () => {
    for (let i = 0; i < 7; i++) { // diagonal wraps, alternating colour, each overlapping the one below
      const y = 1.0 - i * 0.14, tilt = (i % 2 ? -0.22 : 0.18);
      const band = g => { g.moveTo(CX - 0.9, y + tilt); g.bezierCurveTo(CX - 0.3, y - 0.12 + tilt * 0.5, CX + 0.3, y - 0.12 - tilt * 0.5, CX + 0.9, y - tilt); g.lineTo(CX + 0.9, y - tilt - 0.17); g.bezierCurveTo(CX + 0.3, y - 0.29 - tilt * 0.5, CX - 0.3, y - 0.29 + tilt * 0.5, CX - 0.9, y + tilt - 0.17); g.closePath(); };
      fillStroke(g, band, i % 2 ? col : c.safa2, LW);
      clipTo(g, band, () => { const R = rng(40 + i); g.fillStyle = 'rgba(255,240,200,0.7)'; for (let k = 0; k < 26; k++) { P(g, g => g.arc(CX - 0.7 + R() * 1.4, y - 0.3 + R() * 0.4, 0.009, 0, TAU)); g.fill(); }
        for (let f = 0; f < 3; f++) strokeOnly(g, g => { const fx = CX - 0.45 + f * 0.4; g.moveTo(fx, y - 0.2); g.quadraticCurveTo(fx + 0.04, y - 0.12, fx + 0.07, y - 0.04); }, LW * 0.45, 'rgba(60,0,0,0.5)'); });
    }
    g.fillStyle = 'rgba(40,0,0,0.3)'; P(g, g => { g.moveTo(CX + 0.25, 0); g.bezierCurveTo(CX + 0.45, 0.4, CX + 0.45, 0.7, CX + 0.4, 1.0); g.lineTo(CX + 0.9, 1.0); g.lineTo(CX + 0.9, 0); g.closePath(); }); g.fill(); // shade side
  });
  strokeOnly(g, mass, LW * 1.2);
  // kalgi: soft curled plume (many barbs) on a gold stem + brooch with a red stone and pearl drops
  strokeOnly(g, g => { g.moveTo(CX + 0.02, 0.48); g.bezierCurveTo(CX + 0.05, 0.25, CX + 0.15, 0.05, CX + 0.24, -0.08); }, LW * 0.9, c.gold);
  const R = rng(9); for (let i = 0; i < 28; i++) { const t = i / 27, x = CX + 0.03 + t * 0.21 + t * t * 0.02, y = 0.42 - t * 0.5, L = 0.07 + Math.sin(t * Math.PI) * 0.06;
    for (const sd of [-1, 1]) strokeOnly(g, g => { g.moveTo(x, y); g.quadraticCurveTo(x + sd * L * 0.6, y - 0.02, x + sd * L, y + 0.03 + R() * 0.02); }, LW * 0.45, i % 3 ? '#f4efe2' : '#d8d0c0'); }
  fillStroke(g, g => g.ellipse(CX, 0.55, 0.09, 0.11, 0, 0, TAU), c.gold || '#e2b04a', LW * 0.8);
  fillStroke(g, g => g.ellipse(CX, 0.55, 0.045, 0.06, 0, 0, TAU), '#b8141e', LW * 0.5);
  for (let i = -2; i <= 2; i++) fillStroke(g, g => g.arc(CX + i * 0.035, 0.7 + (2 - Math.abs(i)) * 0.012, 0.014, 0, TAU), '#f6f0e0', LW * 0.3);
}
function ghoonghat(g, c) { // veil pulled down over the face to the upper lip: dark fabric, gold-dot border, folds, eyes barely showing through
  const v = g => { g.moveTo(CX - 0.74, 2.3); g.bezierCurveTo(CX - 0.8, 1.0, CX - 0.56, 0.3, CX, 0.27); g.bezierCurveTo(CX + 0.56, 0.3, CX + 0.8, 1.0, CX + 0.74, 2.3); g.lineTo(CX + 0.6, 1.72); g.quadraticCurveTo(CX, 1.86, CX - 0.6, 1.72); g.closePath(); };
  g.save(); g.globalAlpha = 0.9; fillStroke(g, v, c.odhni, LW); g.restore();
  clipTo(g, v, () => { g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(CX + 0.15, 0, 1, 2.4);
    for (let i = -7; i <= 7; i++) strokeOnly(g, g => { g.moveTo(CX + i * 0.05, 0.3); g.quadraticCurveTo(CX + i * 0.085, 1.0, CX + i * 0.09, 1.85); }, LW * 0.5, 'rgba(0,0,0,0.3)');
    for (const sd of [-1, 1]) { g.fillStyle = 'rgba(10,5,5,0.55)'; P(g, g => g.ellipse(CX + sd * 0.22, 1.25, 0.1, 0.05, 0, 0, TAU)); g.fill(); g.fillStyle = 'rgba(220,230,220,0.35)'; P(g, g => g.arc(CX + sd * 0.22, 1.25, 0.018, 0, TAU)); g.fill(); } });
  strokeOnly(g, g => { g.moveTo(CX - 0.6, 1.72); g.quadraticCurveTo(CX, 1.86, CX + 0.6, 1.72); }, 0.05, c.odhniBorder);
  g.fillStyle = '#d8c890'; for (let i = 0; i < 24; i++) { const t = i / 23, x = CX - 0.58 + t * 1.16, y = 1.72 + Math.sin(t * Math.PI) * 0.07; P(g, g => g.arc(x, y + 0.035, 0.011, 0, TAU)); g.fill(); }
}
function bridalExtras(g, c) { // big nath with a chain to the ear, heavy maang tikka, layered haar, mangalsutra
  const gold = c.goldJ || '#e2b04a', gem = c.gem || '#c22a20', fx = FX(), earX = Q ? CX - 0.58 : CX - 0.6;
  if (c.bigTikka) { strokeOnly(g, g => { g.moveTo(Q ? CX + 0.11 : CX, 0.4); g.lineTo(fx, 0.8); }, LW * 1.4, gold); fillStroke(g, g => { g.moveTo(fx, 0.78); g.quadraticCurveTo(fx + 0.07, 0.86, fx, 0.98); g.quadraticCurveTo(fx - 0.07, 0.86, fx, 0.78); }, gold, LW * 0.6); fillStroke(g, g => g.arc(fx, 0.875, 0.025, 0, TAU), gem, 0); for (let i = -1; i <= 1; i++) fillStroke(g, g => g.arc(fx + i * 0.03, 1.0 + (i ? 0 : 0.012), 0.012, 0, TAU), '#f6f0e0', LW * 0.3); }
  if (c.nath) { const nx = fx - (Q ? 0.1 : 0.1), ny = 1.585; strokeOnly(g, g => g.arc(nx - 0.04, ny + 0.1, 0.105, -1.15, 3.6), LW * 1.5, gold); // hoop hangs FROM the left nostril, down past the lip corner
    fillStroke(g, g => g.arc(nx - 0.04 - 0.105 * Math.cos(0.5), ny + 0.1 + 0.105 * Math.sin(0.5), 0.022, 0, TAU), gem, LW * 0.4); for (let i = 0; i < 4; i++) fillStroke(g, g => g.arc(nx - 0.1 + i * 0.03, ny + 0.215 - Math.abs(i - 1.5) * 0.008, 0.009, 0, TAU), '#f6f0e0', 0);
    const hx = nx - 0.14, hy = ny + 0.04; strokeOnly(g, g => { g.moveTo(hx, hy); g.quadraticCurveTo(earX + 0.15, 1.5, earX, 1.32); }, LW * 0.6, gold); for (let i = 0; i < 7; i++) { const t = i / 6; fillStroke(g, g => g.arc(hx + (earX - hx) * t, hy + (1.32 - hy) * t + Math.sin(t * Math.PI) * 0.03, 0.008, 0, TAU), '#f6f0e0', 0); } }
}
function bridalNeck(g, c) { // drawn with the clothes: layered gold haar (choker + long rani haar) or mangalsutra
  const gold = c.goldJ || '#e2b04a';
  if (c.haar) { fillStroke(g, g => { g.moveTo(CX - 0.27, 2.3); g.quadraticCurveTo(CX, 2.52, CX + 0.27, 2.3); g.lineTo(CX + 0.28, 2.4); g.quadraticCurveTo(CX, 2.64, CX - 0.28, 2.4); g.closePath(); }, gold, LW * 0.7);
    for (let i = 0; i < 9; i++) { const t = i / 8, x = CX - 0.26 + t * 0.52, y = 2.36 + Math.sin(t * Math.PI) * 0.17; fillStroke(g, g => g.arc(x, y, 0.025, 0, TAU), i % 2 ? '#2a8a4a' : '#c22a20', LW * 0.4); fillStroke(g, g => g.arc(x, y + 0.06, 0.012, 0, TAU), '#f6f0e0', 0); }
    strokeOnly(g, g => { g.moveTo(CX - 0.42, 2.4); g.quadraticCurveTo(CX, 3.3, CX + 0.42, 2.4); }, LW * 2, gold);
    fillStroke(g, g => { g.moveTo(CX - 0.12, 2.82); g.lineTo(CX + 0.12, 2.82); g.lineTo(CX, 3.08); g.closePath(); }, gold, LW * 0.6); fillStroke(g, g => g.arc(CX, 2.9, 0.035, 0, TAU), '#c22a20', LW * 0.4); }
  if (c.mangalsutra) { const R = rng(3); for (let i = 0; i <= 30; i++) { const t = i / 30, x = CX - 0.3 + t * 0.6, y = 2.33 + Math.sin(t * Math.PI) * 0.42; fillStroke(g, g => g.arc(x, y, 0.014, 0, TAU), i % 6 === 0 ? gold : '#141414', 0); }
    fillStroke(g, g => g.ellipse(CX, 2.8, 0.05, 0.065, 0, 0, TAU), gold, LW * 0.5); }
}
function glasses(g, c) { // thin dark rectangular spectacles
  const [lx] = eyeCoord(c, -1), [rx, rxs] = eyeCoord(c, 1);
  for (const [ex, xs, sd] of [[lx, 1, -1], [rx, rxs, 1]]) { const rw = 0.3 * (Q ? xs : 1); strokeOnly(g, g => g.roundRect(ex - rw / 2, 1.15, rw, 0.2, 0.05), LW * 1.3, '#1e1a18'); g.fillStyle = 'rgba(255,255,255,0.12)'; P(g, g => { g.moveTo(ex - rw * 0.33, 1.18); g.lineTo(ex - rw * 0.1, 1.18); g.lineTo(ex - rw * 0.36, 1.32); g.lineTo(ex - rw * 0.43, 1.28); g.closePath(); }); g.fill();
    if (!Q || sd < 0) strokeOnly(g, g => { g.moveTo(ex + sd * rw / 2, 1.2); g.lineTo(Q ? CX - 0.56 : CX + sd * 0.55, 1.18); }, LW * 1.1, '#1e1a18'); }
  strokeOnly(g, g => { const x0 = lx + 0.15, x1 = rx - 0.15 * rxs; g.moveTo(x0, 1.22); g.quadraticCurveTo((x0 + x1) / 2, 1.18, x1, 1.22); }, LW * 1.1, '#1e1a18');
}
function sareeBride(g, c) { blouseSaree(g, c); bridalNeck(g, c); }

// ---------- assemble ----------
const EXPR = {
  neutral: {}, calm: { lid: 0.2 },
  smile: { mouth: 'smile' }, laugh: { mouth: 'laugh', lid: 0.08, browUp: 0.55, wide: 0.15 },
  worry: { browIn: 0.7, mouth: 'tight', lookY: 0.2 },
  alert: { wide: 0.5, browUp: 0.6, mouth: 'tight', lookX: -0.6 },
  listen: { wide: 0.3, browIn: 0.6, browUp: 0.3, mouth: 'open', lookX: 0.8 },
  scared: { wide: 1, browIn: 1, browUp: 0.6, mouth: 'open', sweat: true },
  terror: { wide: 1.2, browIn: 1, browUp: 1, mouth: 'scream', sweat: true },
  down: { lookY: 1, lid: 0.45, browIn: 0.5, mouth: 'tight' },
  call: { mouth: 'call', browUp: 0.6, browIn: 0.5, wide: 0.3 },
  ghost: { wide: 0.6 }, ghostScream: { wide: 0.9, mouth: 'scream' },
  shock: { wide: 0.9, browUp: 0.9, browIn: 0.4, mouth: 'open' }, warn: { browIn: 1, mouth: 'call', wide: 0.2 }, grim: { browIn: 0.6, lid: 0.25, mouth: 'tight' },
  stare: { wide: 0.35, mouth: 'tight' },
  shy: { mouth: 'smile', lid: 0.3, lookY: 0.5 }, creep: { mouth: 'smile', wide: 0.55, browIn: 0.3 }, sad: { browIn: 0.8, browUp: 0.4, lid: 0.25, mouth: 'tight', lookY: 0.4 },
  closed: { closed: true }, talk: { mouth: 'open', browUp: 0.25 },
  doubt: { skew: 1, lookX: 0.75, lid: 0.18, mouth: 'tight' }, fear: { wide: 1.05, browIn: 1, browUp: 0.85, mouth: 'grit', sweat: true }, oh: { wide: 0.65, browUp: 0.9, mouth: 'O' },
  uneasy: { browIn: 0.55, browUp: 0.35, wide: 0.25, mouth: 'tight' }, beam: { mouth: 'laugh', lid: 0.12, browUp: 0.35 }, gasp: { wide: 1.1, browUp: 1, browIn: 0.3, mouth: 'open', sweat: true },
};
// ---------- hands + gestures (arm always enters from the bust's bottom edge: never floats) ----------
// local hand: wrist at (0,0), pointing up (-y). ext = which fingers are straight [thumb, index, middle, ring, pinky]; back = we see the back of the hand
function drawHand(g, c, ext, back = false, spread = 1) {
  const S = c.handSkin || c.skin, SD = c.skinDeep, ink = LW * 0.9;
  const palm = g => { g.moveTo(-0.115, 0.0); g.bezierCurveTo(-0.16, -0.09, -0.17, -0.23, -0.145, -0.32); g.quadraticCurveTo(0, -0.35, 0.145, -0.33); g.bezierCurveTo(0.17, -0.23, 0.15, -0.09, 0.11, 0.0); g.closePath(); };
  const F = [[-0.115, 0.26, -0.12], [-0.04, 0.3, -0.04], [0.04, 0.28, 0.04], [0.115, 0.22, 0.12]]; // x, length, splay
  const finger = (x, L, a, straight) => { const len = straight ? L : 0.075; g.save(); g.translate(x, -0.31); g.rotate(straight ? a * spread : 0);
    const w = 0.04; fillStroke(g, g => { g.moveTo(-w, 0.02); g.lineTo(-w * 0.92, -len + w); g.arc(0, -len + w, w * 0.92, Math.PI, 0); g.lineTo(w, 0.02); g.closePath(); }, S, ink);
    if (straight) { strokeOnly(g, g => { g.moveTo(-w * 0.5, -len * 0.45); g.lineTo(w * 0.5, -len * 0.45); }, LW * 0.4, SD); if (back) fillStroke(g, g => g.ellipse(0, -len + w * 1.15, w * 0.55, w * 0.75, 0, 0, TAU), c.nail || 'rgba(255,225,215,0.75)', LW * 0.35); }
    g.restore(); };
  // thumb first if it lies behind (back view), fingers, palm, thumb in front (palm view)
  const thumb = () => { g.save(); g.translate(back ? 0.14 : -0.14, -0.1); g.rotate((back ? 1 : -1) * (ext[0] ? 0.75 : 0.25)); const L = ext[0] ? 0.2 : 0.13, w = 0.045;
    fillStroke(g, g => { g.moveTo(-w, 0.03); g.lineTo(-w * 0.9, -L + w); g.arc(0, -L + w, w * 0.9, Math.PI, 0); g.lineTo(w, 0.03); g.closePath(); }, S, ink); g.restore(); };
  if (back) thumb();
  fillStroke(g, palm, S, ink);
  F.forEach(([x, L, a], i) => finger(x, L, a, ext[i + 1]));
  // curled fingers read as a knuckle ridge
  if (!ext.slice(1).every(Boolean)) strokeOnly(g, g => { g.moveTo(-0.15, -0.3); g.quadraticCurveTo(0, -0.37, 0.15, -0.3); }, LW * 0.5, SD);
  if (back) { for (const x of [-0.08, 0, 0.08]) strokeOnly(g, g => { g.moveTo(x * 0.6, -0.06); g.lineTo(x, -0.26); }, LW * 0.35, SD); }
  else { strokeOnly(g, g => { g.moveTo(-0.1, -0.22); g.quadraticCurveTo(0.0, -0.17, 0.12, -0.24); }, LW * 0.45, SD); strokeOnly(g, g => { g.moveTo(-0.06, -0.04); g.quadraticCurveTo(-0.1, -0.15, -0.06, -0.26); }, LW * 0.4, SD); }
  if (!back) thumb();
  if (c.mehendi) { g.save(); P(g, palm); g.clip(); g.strokeStyle = 'rgba(150,50,20,0.55)'; g.lineWidth = LW * 0.5; P(g, g => g.arc(0, -0.17, 0.07, 0, TAU)); g.stroke(); P(g, g => g.arc(0, -0.17, 0.035, 0, TAU)); g.stroke(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P(g, g => g.arc(Math.cos(a) * 0.1, -0.17 + Math.sin(a) * 0.1, 0.012, 0, TAU)); g.stroke(); } g.restore(); }
}
// forearm from (x0, y0) at the bust edge to the wrist (x1, y1); sleeve colour or bare skin with bangles
function drawForearm(g, c, x0, y0, x1, y1) {
  const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a), w0 = 0.23, w1 = 0.155;
  const arm = g => { g.moveTo(x0 + nx * w0, y0 + ny * w0); g.lineTo(x1 + nx * w1, y1 + ny * w1); g.lineTo(x1 - nx * w1, y1 - ny * w1); g.lineTo(x0 - nx * w0, y0 - ny * w0); g.closePath(); };
  const sleeve = c.sleeve; fillStroke(g, arm, sleeve ? sleeve : (c.handSkin || c.skin), LW);
  clipTo(g, arm, () => { g.fillStyle = 'rgba(0,0,0,0.16)'; P(g, g => { g.moveTo(x0 + nx * w0 * 0.1, y0 + ny * w0 * 0.1); g.lineTo(x1, y1); g.lineTo(x1 - nx * w1, y1 - ny * w1); g.lineTo(x0 - nx * w0, y0 - ny * w0); g.closePath(); }); g.fill();
    if (c.sleeve) for (const t of [0.3, 0.55]) { const fx = x0 + (x1 - x0) * t, fy = y0 + (y1 - y0) * t; strokeOnly(g, g => { g.moveTo(fx + nx * 0.14, fy + ny * 0.14); g.quadraticCurveTo(fx + Math.cos(a) * 0.05, fy + Math.sin(a) * 0.05, fx - nx * 0.06, fy - ny * 0.06); }, LW * 0.5, 'rgba(0,0,0,0.35)'); }
    if (c.sleeveCheck) { g.strokeStyle = 'rgba(40,60,90,0.35)'; g.lineWidth = 0.012; for (let k = -1.2; k < 1.2; k += 0.14) { P(g, g => { g.moveTo(x0 + nx * k - 2 * Math.cos(a), y0 + ny * k - 2 * Math.sin(a)); g.lineTo(x0 + nx * k + 2 * Math.cos(a), y0 + ny * k + 2 * Math.sin(a)); }); g.stroke(); } } });
  if (sleeve) { const cx = x1 - Math.cos(a) * 0.05, cy = y1 - Math.sin(a) * 0.05; fillStroke(g, g => { g.moveTo(cx + nx * 0.17, cy + ny * 0.17); g.lineTo(cx - nx * 0.17, cy - ny * 0.17); g.lineTo(cx - nx * 0.17 - Math.cos(a) * 0.1, cy - ny * 0.17 - Math.sin(a) * 0.1); g.lineTo(cx + nx * 0.17 - Math.cos(a) * 0.1, cy + ny * 0.17 - Math.sin(a) * 0.1); g.closePath(); }, c.cuff || sleeve, LW * 0.8); }
  for (let i = 0; i < (c.bangles || []).length; i++) { const t = 0.07 + i * 0.05, bx = x1 - Math.cos(a) * t, by = y1 - Math.sin(a) * t; strokeOnly(g, g => { g.moveTo(bx + nx * 0.165, by + ny * 0.165); g.lineTo(bx - nx * 0.165, by - ny * 0.165); }, 0.036, c.bangles[i]); strokeOnly(g, g => { g.moveTo(bx + nx * 0.17, by + ny * 0.17); g.lineTo(bx - nx * 0.17, by - ny * 0.17); }, LW * 0.35); }
}
// gesture name -> [arm start (dx from centre, y), wrist (dx, y), hand angle, fingers, back of hand]; dx is for the viewer-left hand, mirrored for 'r'
const GESTURES = {
  wave:  [[-1.0, 3.85], [-1.05, 2.12], -0.12, [1, 1, 1, 1, 1], false],   // open palm up beside the face ("suno / aaiye")
  raise: [[-1.0, 3.85], [-1.0, 2.12], -0.05, [0, 1, 0, 0, 0], false],   // one finger up ("ek minute")
  point: [[-0.3, 3.85], [-0.9, 2.55], -1.2, [0, 1, 0, 0, 0], true],     // index points out to the side
  chest: [[-0.95, 3.85], [-0.5, 3.05], 1.05, [0, 1, 1, 1, 1], true],        // flat hand on own chest
  mouth: [[-0.62, 3.85], [-0.32, 2.36], 0.3, [0, 1, 1, 1, 1], true],       // hand over the mouth (gasp)
  cheek: [[-0.88, 3.85], [-0.58, 2.3], 0.5, [0, 1, 1, 1, 1], true],    // hand on cheek (worry)
  shush: [[-0.5, 3.85], [-0.1, 2.3], 0.08, [0, 1, 0, 0, 0], true],     // index finger up across the lips ("shhh")
  throat: [[-0.75, 3.85], [-0.22, 2.5], 1.05, [0, 1, 1, 1, 1], true],  // hand clutching own throat
  offer: [[-0.95, 3.85], [-0.12, 3.12], 1.48, [1, 1, 1, 1, 1], false], // open palm offered forward across chest (dialogue)
  fist:  [[-0.90, 3.85], [-0.45, 2.90], 0.35, [0, 0, 0, 0, 0], false], // clenched fist (determination / anger)
  grab:  [[-0.92, 3.85], [-0.30, 2.95], 0.85, [1, 0, 0, 0, 0], false], // gripping hand (holding lantern / stick)
};
export function drawGesture(g, c, name) {
  const side = name.endsWith('r') && GESTURES[name.slice(0, -1)] ? 1 : -1; const key = side > 0 ? name.slice(0, -1) : name.replace(/l$/, '');
  const G = GESTURES[key]; if (!G) return; const [[ax, ay], [wx0, wy0], ang, ext, back] = G;
  g.save(); if (Q && side < 0) g.translate(0.14, 0); g.translate(CX, 0); g.scale(-side, 1); // draw as the viewer-left hand, mirror for the right
  drawForearm(g, c, ax, ay, wx0, wy0); g.translate(wx0, wy0); g.rotate(ang); g.scale(1.32 * (c.handS || 1), 1.32 * (c.handS || 1)); drawHand(g, c, ext, back);
  g.restore();
}
function parseExpr(exprName) {
  // modifiers: +closed/+blink/+halfBlink, +talk/+A/+E/+O/+U/+FV, +L/+R/+lxs/+rxs/+D/+U, +bUp/+bUp2/+bIn/+skew/+wide/+squint, +qright/+34/+qleft
  const [en, ...mods] = exprName.split('+'); const e = { ...(EXPR[en] || {}) };
  for (const m of mods) {
    if (m === 'closed' || m === 'blink') e.closed = true;
    else if (m === 'halfBlink') e.halfBlink = true;
    else if (m === 'sweat') e.sweat = true;
    else if (m === 'pupilSmall') e.pupilSmall = true;
    else if (m === 'browAsym') e.browAsym = 1;
    else if (m === 'talk') e.mouth = e.mouth === 'smile' ? 'laugh' : (['scream', 'call', 'laugh'].includes(e.mouth) ? e.mouth : 'open');
    else if (m === 'A' || m === 'E' || m === 'U' || m === 'FV' || m === 'sad_open' || m === 'grit' || m === 'smile' || m === 'laugh' || m === 'open' || m === 'smirk' || m === 'wobble') e.mouth = m;
    else if (m === 'O') e.mouth = e.mouth === 'scream' ? 'scream' : 'O';
    else if (m === 'L') e.lookX = -0.8; else if (m === 'R') e.lookX = 0.8; else if (m === 'D') e.lookY = 1; else if (m === 'U') e.lookY = -1;
    else if (m === 'lxs') e.lookX = -0.42; else if (m === 'rxs') e.lookX = 0.42;
    else if (m === 'bUp') e.browUp = Math.min(1.25, (e.browUp || 0) + 0.45);
    else if (m === 'bUp2') e.browUp = Math.min(1.35, (e.browUp || 0) + 0.82);
    else if (m === 'bIn') e.browIn = Math.min(1.25, (e.browIn || 0) + 0.48);
    else if (m === 'skew') e.skew = 1;
    else if (m === 'wide') e.wide = Math.min(1.15, (e.wide || 0) + 0.42);
    else if (m === 'squint') e.lid = Math.max(e.lid || 0, 0.28);
    else if (m === 'qright' || m === '34') e.q = 1; else if (m === 'qleft') e.q = -1;
    else if (GESTURES[m.replace(/[lr]$/, '')]) (e.hands = e.hands || []).push(m);
  }
  return e;
}
function bustCore(g, c, e, part = { body: true, head: true, hands: true }) {
  const prevQ = Q; Q = e.q ? 1 : 0;
  try {
    const vh = c.full === true ? 8.2 : BH;
    const drawHeadCap = (gg, cc) => {
      if (cc.front0 && cc.hair !== 'bob') cc.front0(gg, cc);
      if (cc.hair === 'male') { hairMale(gg, cc, false); if (cc.hairStyle) hairStyleFx(gg, cc); }
      if (cc.hair === 'odhni') odhni(gg, cc, false);
      if (cc.hair === 'bun') oldHairBun(gg, cc, false);
      if (cc.hair === 'keralaBun') keralaBun(gg, cc, false);
      if (cc.hair === 'keralaLong') keralaLong(gg, cc, false);
      if (cc.hair === 'munjya') munjyaHair(gg, cc, false);
      cc.hairFront?.(gg, cc);
      if (cc.headCloth) cc.headCloth(gg, cc);
      if (cc.topi) pahadiTopi(gg, CX, 'front', cc, LW);
      if (cc.veil) ghoonghat(gg, cc);
      if (cc.ghost && !cc.veil && cc.wet !== false) wetHair(gg, cc);
    };
    if (part.head) {
      const drawBack = gg => { c.back?.(gg, c, true); c.hair === 'odhni' && odhni(gg, c, true); c.hair === 'keralaBun' && keralaBun(gg, c, true); c.hair === 'keralaLong' && keralaLong(gg, c, true); c.hair === 'munjya' && munjyaHair(gg, c, true); };
      if (Q) drawWarped34(g, BW, vh, mapHead34, drawBack); else drawBack(g);
    }
    if (part.body) {
      if (Q) { drawWarped34(g, BW, vh, mapBody34, gg => drawBody(gg, c)); if (c.hair === 'odhni') odhniDrape(g, c); }
      else { drawBody(g, c); if (c.hair === 'odhni') odhniDrape(g, c); }
    }
    g.save(); g.translate(0, 0.08);
    if (part.head) {
      if (Q) {
        if (c.front0 && c.hair === 'bob') drawWarped34(g, BW, vh, mapHead34, gg => c.front0(gg, c));
        drawEars(g, c);
        fillStroke(g, facePath(c), c.skin, LW * 1.1);
        drawFaceShading(g, c);
        if (c.beard) drawBeard(g, c);
        if (c.marks) clipTo(g, facePath(c), () => drawMarks(g, c, e));
        const fx = FX();
        g.save(); g.translate(fx, 1.2 + (c.eyeY || 0)); g.scale(c.eyeX ?? 1, 1); g.translate(-fx, -1.2);
        drawEyes(g, c, e);
        g.translate(0, c.browY || 0); drawBrows(g, c, e); g.restore();
        drawNose(g, c);
        drawMouth(g, c, e);
        drawWarped34(g, BW, vh, mapHead34, gg => drawHeadCap(gg, c));
        jewelry(g, c);
        if (c.glasses) glasses(g, c);
        if (c.mole) fillStroke(g, g => g.arc(qf(0.2), 1.88, 0.02, 0, TAU), '#2a1810', 0);
        if (c.nath || c.bigTikka) bridalExtras(g, c);
        if (c.faceFx) drawWarped34(g, BW, vh, mapHead34, gg => c.faceFx(gg, c, e));
        drawSweat(g, e);
      } else {
        c.front0?.(g, c);
        drawEars(g, c);
        fillStroke(g, facePath(c), c.skin, LW * 1.1);
        drawFaceShading(g, c);
        if (c.beard) drawBeard(g, c);
        if (c.marks) clipTo(g, facePath(c), () => drawMarks(g, c, e));
        g.save(); g.translate(CX, 1.2 + (c.eyeY || 0)); g.scale(c.eyeX ?? 1, 1); g.translate(-CX, -1.2); // eyeX: eye spacing, eyeY: eye height
        drawEyes(g, c, e);
        g.translate(0, c.browY || 0); drawBrows(g, c, e); g.restore();
        drawNose(g, c);
        drawMouth(g, c, e);
        if (c.hair === 'male') { hairMale(g, c, false); if (c.hairStyle) hairStyleFx(g, c); }
        if (c.hair === 'odhni') odhni(g, c, false);
        if (c.hair === 'bun') oldHairBun(g, c, false);
        if (c.hair === 'keralaBun') keralaBun(g, c, false);
        if (c.hair === 'keralaLong') keralaLong(g, c, false);
        if (c.hair === 'munjya') munjyaHair(g, c, false);
        c.hairFront?.(g, c);
        if (c.headCloth) c.headCloth(g, c);
        if (c.topi) pahadiTopi(g, CX, 'front', c, LW);
        jewelry(g, c);
        if (c.glasses) glasses(g, c);
        if (c.mole) fillStroke(g, g => g.arc(CX + 0.2, 1.88, 0.02, 0, TAU), '#2a1810', 0); // identity mark (Shanti in every form)
        if (c.nath || c.bigTikka) bridalExtras(g, c);
        if (c.veil) ghoonghat(g, c);
        if (c.ghost && !c.veil && c.wet !== false) wetHair(g, c);
        c.faceFx?.(g, c, e);
        drawSweat(g, e);
      }
    }
    if (part.hands) for (const h of e.hands || []) drawGesture(g, c, h);
    g.restore();
  } finally { Q = prevQ; }
}
export const CHILD_K = 0.8, CHILD_AY = 1.72; // child: body drawn at 0.8 scale hanging from the neck, head at full size (big head, small body)
export function childBody(g) { g.translate(CX, CHILD_AY); g.scale(CHILD_K, CHILD_K); g.translate(-CX, 1.7 * -1); }
export { plaitsBack, kidHair, checkCloth };
export function drawBustLayer(g, c, exprName) {
  const e = parseExpr(exprName);
  const qDir = c.view === 'qright' ? 1 : c.view === 'qleft' ? -1 : (e.q || 0);
  if (qDir) e.q = qDir;
  g.save();
  if (qDir < 0) { g.translate(2 * CX, 0); g.scale(-1, 1); }
  if (!c.child) { bustCore(g, c, e); g.restore(); return; }
  g.save(); childBody(g); const lw0 = LW; LW = LW / CHILD_K; bustCore(g, { ...c, full: c.full || 'bust' }, e, { body: true }); LW = lw0; g.restore();
  bustCore(g, c, e, { head: true });
  bustCore(g, c, e, { hands: true });
  g.restore();
}
const cache = new Map();
export function bustTex(c, expr) {
  const key = c.name + ':' + expr;
  if (!cache.has(key)) cache.set(key, canvasTex(BW, BH, BUST_PPU, g => drawBustLayer(g, c, expr)));
  return cache.get(key);
}
// a bust group: one plane per expression (switchable), pivot at bottom centre, height BH units
export function makeBust(c, exprs) {
  const grp = new THREE.Group(); const faces = {};
  for (const ex of exprs) { const p = plane(bustTex(c, ex), BW, BH, BW / 2, BH); p.visible = false; grp.add(p); faces[ex] = p; }
  const b = { grp, faces, cur: null, set(ex) { if (b.cur === ex) return; for (const k in faces) faces[k].visible = k === ex; b.cur = ex; } };
  b.set(exprs[0]);
  return b;
}
export const BUST = { W: BW, H: BH };


// ---------- Bijli Jaane Ke Baad cast: plaits, salwar-kurta + dupatta, child half-shirt, lineman khaki + gamchha ----------
function bzPt(p, t) { const u = 1 - t; return [0, 1].map(i => u * u * u * p[0][i] + 3 * u * u * t * p[1][i] + 3 * u * t * t * p[2][i] + t * t * t * p[3][i]); }
export function braid(g, c, pts, w0, w1, n, lw = LW) { // a plait: lobes alternate left/right, drawn bottom-up so each upper lobe overlaps the one below
  for (let k = n - 1; k >= 0; k--) {
    const t = (k + 0.5) / n, [x, y] = bzPt(pts, t), [xa, ya] = bzPt(pts, Math.max(0, t - 0.5 / n)), [xb, yb] = bzPt(pts, Math.min(1, t + 0.5 / n));
    const ang = Math.atan2(yb - ya, xb - xa), len = Math.hypot(xb - xa, yb - ya), w = w0 + (w1 - w0) * t, sd = k % 2 ? 1 : -1;
    const nx = -Math.sin(ang), ny = Math.cos(ang), lx = x + nx * sd * w * 0.22, ly = y + ny * sd * w * 0.22;
    const lobe = g => g.ellipse(lx, ly, len * 0.95, w * 0.55, ang - sd * 0.55, 0, TAU);
    fillStroke(g, lobe, c.hairCol, lw * 0.8);
    clipTo(g, lobe, () => { strokeOnly(g, g => g.ellipse(lx - nx * sd * w * 0.12, ly - ny * sd * w * 0.12, len * 0.7, w * 0.28, ang - sd * 0.55, Math.PI * 1.1, Math.PI * 1.7), lw * 0.7, 'rgba(255,255,255,0.22)'); });
  }
}
export function ribbonBow(g, c, x, y, s = 1, lw = LW) { // ribbon tied at the end of a plait: two loops, two tails, knot
  const r = c.ribbon || '#c81e2e', rs = 'rgba(0,0,0,0.25)';
  for (const sd of [-1, 1]) { fillStroke(g, g => { g.moveTo(x, y + 0.02 * s); g.bezierCurveTo(x + sd * 0.05 * s, y + 0.17 * s, x + sd * 0.1 * s, y + 0.24 * s, x + sd * 0.06 * s, y + 0.3 * s); g.lineTo(x + sd * 0.1 * s, y + 0.27 * s); g.bezierCurveTo(x + sd * 0.12 * s, y + 0.2 * s, x + sd * 0.06 * s, y + 0.1 * s, x + sd * 0.01 * s, y); g.closePath(); }, r, lw * 0.7); } // tails
  for (const sd of [-1, 1]) { const lp = g => { g.moveTo(x, y); g.bezierCurveTo(x + sd * 0.1 * s, y - 0.14 * s, x + sd * 0.22 * s, y - 0.08 * s, x + sd * 0.2 * s, y + 0.02 * s); g.bezierCurveTo(x + sd * 0.18 * s, y + 0.1 * s, x + sd * 0.08 * s, y + 0.06 * s, x, y); g.closePath(); };
    fillStroke(g, lp, r, lw * 0.8); clipTo(g, lp, () => { g.fillStyle = rs; P(g, g => g.ellipse(x + sd * 0.07 * s, y + 0.04 * s, 0.07 * s, 0.03 * s, 0, 0, TAU)); g.fill(); }); }
  fillStroke(g, g => g.ellipse(x, y + 0.005 * s, 0.045 * s, 0.05 * s, 0, 0, TAU), r, lw * 0.8);
  g.fillStyle = 'rgba(255,255,255,0.3)'; P(g, g => g.ellipse(x - 0.012 * s, y - 0.01 * s, 0.015 * s, 0.012 * s, 0, 0, TAU)); g.fill();
}
function plaitsBack(g, c) { // hair mass behind the head (shows at the nape beside the neck)
  const o = 0.08;
  const h = g => { g.moveTo(CX - 0.6, 1.3 + o); g.bezierCurveTo(CX - 0.67, 0.6 + o, CX - 0.4, 0.22 + o, CX, 0.22 + o); g.bezierCurveTo(CX + 0.4, 0.22 + o, CX + 0.67, 0.6 + o, CX + 0.6, 1.3 + o);
    g.bezierCurveTo(CX + 0.58, 1.62 + o, CX + 0.48, 1.86 + o, CX + 0.34, 1.98 + o); g.lineTo(CX - 0.34, 1.98 + o); g.bezierCurveTo(CX - 0.48, 1.86 + o, CX - 0.58, 1.62 + o, CX - 0.6, 1.3 + o); g.closePath(); };
  fillStroke(g, h, c.hairCol, LW);
}
function kidPlaitsBack(g, c) { // girl: hair mass behind the head stops at the ears (the adult nape mass showed as black wedges under a child's narrow jaw)
  const o = 0.08, h = g => { g.moveTo(CX - 0.6, 1.3 + o); g.bezierCurveTo(CX - 0.67, 0.6 + o, CX - 0.4, 0.22 + o, CX, 0.22 + o); g.bezierCurveTo(CX + 0.4, 0.22 + o, CX + 0.67, 0.6 + o, CX + 0.6, 1.3 + o);
    g.bezierCurveTo(CX + 0.56, 1.5 + o, CX + 0.46, 1.58 + o, CX + 0.36, 1.6 + o); g.lineTo(CX - 0.36, 1.6 + o); g.bezierCurveTo(CX - 0.46, 1.58 + o, CX - 0.56, 1.5 + o, CX - 0.6, 1.3 + o); g.closePath(); };
  fillStroke(g, h, c.hairCol, LW);
}
function plaitsFront(g, c) { // two plaits: from behind the jaw, over the shoulders, down the front, red ribbons (head space: body y - 0.08)
  for (const sd of [-1, 1]) {
    const pts = [[CX + sd * 0.44, 1.6], [CX + sd * 0.6, 1.95], [CX + sd * 0.7, 2.45], [CX + sd * 0.64, 3.22]];
    // loose tuft below the ribbon
    fillStroke(g, g => { g.moveTo(CX + sd * 0.6, 3.24); g.quadraticCurveTo(CX + sd * 0.57, 3.42, CX + sd * 0.6, 3.52); g.quadraticCurveTo(CX + sd * 0.64, 3.44, CX + sd * 0.66, 3.5); g.quadraticCurveTo(CX + sd * 0.7, 3.4, CX + sd * 0.68, 3.24); g.closePath(); }, c.hairCol, LW * 0.8);
    braid(g, c, pts, 0.17, 0.11, 12);
    ribbonBow(g, c, CX + sd * 0.64, 3.24, 0.85);
  }
}
function plaitsCap(g, c) { // centre-parted hair pulled back tight over the top halves of the ears
  const cap = g => { g.moveTo(CX - 0.56, 1.28); g.bezierCurveTo(CX - 0.66, 1.18, CX - 0.68, 1.05, CX - 0.66, 0.95); g.bezierCurveTo(CX - 0.66, 0.52, CX - 0.4, 0.23, CX, 0.23); g.bezierCurveTo(CX + 0.4, 0.23, CX + 0.66, 0.52, CX + 0.66, 0.95);
    g.bezierCurveTo(CX + 0.68, 1.05, CX + 0.66, 1.18, CX + 0.56, 1.28); g.bezierCurveTo(CX + 0.54, 1.1, CX + 0.52, 0.95, CX + 0.47, 0.84); g.bezierCurveTo(CX + 0.38, 0.68, CX + 0.2, 0.6, CX + 0.015, 0.6);
    g.lineTo(CX - 0.015, 0.6); g.bezierCurveTo(CX - 0.2, 0.6, CX - 0.38, 0.68, CX - 0.47, 0.84); g.bezierCurveTo(CX - 0.52, 0.95, CX - 0.54, 1.1, CX - 0.56, 1.28); g.closePath(); };
  fillStroke(g, cap, c.hairCol, LW);
  clipTo(g, cap, () => {
    for (const sd of [-1, 1]) for (let i = 0; i < 9; i++) strokeOnly(g, g => { const a = 0.05 + i * 0.075; g.moveTo(CX + sd * 0.02, 0.26 + i * 0.04); g.bezierCurveTo(CX + sd * (0.25 + a * 0.3), 0.3 + i * 0.03, CX + sd * (0.5 + a * 0.1), 0.5 + i * 0.06, CX + sd * 0.7, 0.8 + i * 0.06); }, LW * 0.45, 'rgba(255,255,255,0.14)');
    strokeOnly(g, g => { g.moveTo(CX - 0.42, 0.42); g.quadraticCurveTo(CX - 0.15, 0.27, CX + 0.02, 0.33); }, LW * 2.4, 'rgba(255,255,255,0.13)'); // shine band
    g.fillStyle = 'rgba(0,0,0,0.3)'; P(g, g => g.ellipse(CX + 0.42, 0.85, 0.28, 0.45, 0.2, 0, TAU)); g.fill();
  });
  strokeOnly(g, g => { g.moveTo(CX, 0.25); g.lineTo(CX, 0.6); }, LW * 1.1, c.skinShade); // parting
}
function kidHair(g, c) { // over the neat male cut: tufts sticking up, a cowlick and jagged bangs (shararti look)
  const R = rng(5); g.lineJoin = 'round';
  const tuft = (x, y, a, l) => fillStroke(g, g => { g.moveTo(x - 0.05, y + 0.04); g.quadraticCurveTo(x + Math.cos(a) * l * 0.4, y + Math.sin(a) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l); g.quadraticCurveTo(x + Math.cos(a) * l * 0.2 + 0.03, y + Math.sin(a) * l * 0.2, x + 0.05, y + 0.04); g.closePath(); }, c.hairCol, LW * 0.8);
  tuft(CX - 0.05, 0.3, -1.75, 0.13); tuft(CX + 0.12, 0.3, -1.25, 0.16); tuft(CX + 0.33, 0.4, -0.75, 0.09);
  for (const [x, l, a] of [[-0.32, 0.12, 1.8], [-0.16, 0.15, 1.55], [0.02, 0.13, 1.75], [0.18, 0.14, 1.45], [0.34, 0.1, 1.3]]) tuft(CX + x, 0.62, a, l); // bangs
}
function salwarKurta(g, c) { // yellow kurta with small green booti, green piping, green dupatta draped in a U over both shoulders
  const F = c.full === true; const body = bodyShape(c.noArms ? 1.0 : 1.3, F ? 2 : 0);
  fillStroke(g, body, c.cloth, LW);
  clipTo(g, body, () => {
    const R = rng(51); for (let i = 0; i < (F ? 260 : 90); i++) { const x = CX - 1.3 + R() * 2.6, y = 2.5 + R() * (F ? 5.5 : 1.3); g.fillStyle = c.print; for (let k = 0; k < 3; k++) { P(g, g => g.arc(x + Math.cos(k * 2.1) * 0.018, y + Math.sin(k * 2.1) * 0.018, 0.013, 0, TAU)); g.fill(); } }
    g.fillStyle = c.clothShade; P(g, g => { g.moveTo(CX + 0.45, 2.3); g.bezierCurveTo(CX + 0.85, 2.5, CX + 0.95, 3.0, CX + 1.0, 3.8); if (F) { g.bezierCurveTo(CX + 0.75, 4.6, CX + 0.58, 5.4, CX + 0.6, 6.2); g.lineTo(CX + 0.66, 8.1); g.lineTo(CX + 2, 8.1); } else g.lineTo(CX + 2, 3.8); g.lineTo(CX + 2, 2.2); g.closePath(); }); g.fill();
    hatch(g, [CX + 0.6, 2.5, 1.0, F ? 5.6 : 1.3], { angle: 0.5, gap: 0.035, col: 'rgba(0,0,0,0.12)' });
    for (const [x0, y0, x1, y1] of [[-0.8, 2.7, -0.9, 3.7], [0.62, 2.8, 0.7, 3.7], [-0.3, 3.2, -0.34, 3.75]]) strokeOnly(g, g => { g.moveTo(CX + x0, y0); g.quadraticCurveTo(CX + (x0 + x1) / 2 + 0.04, (y0 + y1) / 2, CX + x1, y1); }, LW * 0.5, 'rgba(90,60,10,0.45)');
    if (F) { for (const sd of [-1, 1]) strokeOnly(g, g => { g.moveTo(CX + sd * 0.5, 5.4); g.quadraticCurveTo(CX + sd * 0.58, 6.6, CX + sd * 0.66, 7.85); }, LW * 0.5, 'rgba(90,60,10,0.45)');
      // soft subtle hem + gentle curved piping (no protruding cardboard slit triangles)
      fillStroke(g, g => { g.moveTo(CX - 1.3, 7.86); g.quadraticCurveTo(CX, 7.93, CX + 1.3, 7.86); g.lineTo(CX + 1.3, 8.1); g.lineTo(CX - 1.3, 8.1); g.closePath(); }, c.trim, LW * 0.7); }
  });
  strokeOnly(g, body, LW);
  // round neck with a short slit: neck skin runs on down, green piping round the edge
  const nk = g => { g.moveTo(Q ? CX - 0.295 : CX - 0.27, 2.26); g.quadraticCurveTo(CX - 0.25, 2.6, CX, 2.62); g.quadraticCurveTo(CX + 0.25, 2.6, CX + 0.27, 2.26); g.closePath(); };
  P(g, nk); g.fillStyle = c.skin; g.fill(); clipTo(g, nk, () => { g.fillStyle = c.skinShade; if (Q) g.fillRect(CX - 0.35, 2.2, 0.2, 0.5); else g.fillRect(CX + 0.08, 2.2, 0.3, 0.5); neckLines(g, c, true); });
  strokeOnly(g, g => { g.moveTo(CX - 0.27, 2.28); g.quadraticCurveTo(CX - 0.25, 2.6, CX, 2.62); g.quadraticCurveTo(CX + 0.25, 2.6, CX + 0.27, 2.28); }, LW * 2.6, c.trim);
  strokeOnly(g, g => { g.moveTo(CX - 0.3, 2.28); g.quadraticCurveTo(CX - 0.28, 2.64, CX, 2.66); g.quadraticCurveTo(CX + 0.28, 2.64, CX + 0.3, 2.28); }, LW * 0.8);
  strokeOnly(g, g => { g.moveTo(CX, 2.66); g.lineTo(CX, 2.86); }, LW * 0.9); fillStroke(g, g => g.arc(CX, 2.88, 0.022, 0, TAU), c.trim, LW * 0.5);
  // dupatta: U over the chest, both ends thrown back over the shoulders
  const dp = g => { g.moveTo(CX - 0.42, 2.31); g.bezierCurveTo(CX - 0.38, 3.28, CX + 0.38, 3.28, CX + 0.42, 2.31); g.quadraticCurveTo(CX + 0.76, 2.36, CX + 1.06, 2.53);
    g.bezierCurveTo(CX + 0.78, 3.78, CX - 0.78, 3.78, CX - 1.06, 2.53); g.quadraticCurveTo(CX - 0.76, 2.36, CX - 0.42, 2.31); g.closePath(); };
  fillStroke(g, dp, c.dupatta, LW);
  clipTo(g, dp, () => { g.fillStyle = c.dupattaS; P(g, g => { g.moveTo(CX + 0.2, 2.2); g.lineTo(CX + 0.35, 3.6); g.lineTo(CX + 1.3, 3.6); g.lineTo(CX + 1.3, 2.2); g.closePath(); }); g.fill();
    const R = rng(8); g.fillStyle = 'rgba(255,250,230,0.55)'; for (let i = 0; i < 70; i++) { P(g, g => g.arc(CX - 1.1 + R() * 2.2, 2.3 + R() * 1.3, 0.011, 0, TAU)); g.fill(); }
    for (let i = 1; i <= 3; i++) { const f = i / 4; strokeOnly(g, g => { g.moveTo(CX - 0.42 - f * 0.64, 2.31 + f * 0.2); g.bezierCurveTo(CX - 0.38 - f * 0.4, 3.28 + f * 0.48, CX + 0.38 + f * 0.4, 3.28 + f * 0.48, CX + 0.42 + f * 0.64, 2.31 + f * 0.2); }, LW * 0.5, 'rgba(0,30,10,0.35)'); }
    strokeOnly(g, g => { g.moveTo(CX + 1.06, 2.53); g.bezierCurveTo(CX + 0.78, 3.78, CX - 0.78, 3.78, CX - 1.06, 2.53); }, 0.045, c.dupattaB); });
  strokeOnly(g, dp, LW);
}
function kaalaDhaaga(g, c) { // black thread with a small silver tabeez (nazar se bachne ke liye)
  strokeOnly(g, g => { g.moveTo(CX - 0.22, 2.12); g.quadraticCurveTo(CX - 0.2, 2.62, CX, 2.74); g.quadraticCurveTo(CX + 0.2, 2.62, CX + 0.22, 2.12); }, LW * 1.8, '#0e0c0c');
  fillStroke(g, g => g.roundRect(CX - 0.045, 2.73, 0.09, 0.17, 0.04), '#9aa0a8', LW * 0.7); strokeOnly(g, g => { g.moveTo(CX - 0.045, 2.79); g.lineTo(CX + 0.045, 2.79); g.moveTo(CX - 0.045, 2.84); g.lineTo(CX + 0.045, 2.84); }, LW * 0.5, '#4a5058');
}
function halfShirt(g, c) { // boy's blue half-sleeve shirt: collar, placket, chest pocket; bust mode shows bare upper arms under the sleeves
  const F = c.full === true, YB = F ? 5.35 : 4.6;
  if (!F) for (const sd of [-1, 1]) { // upper arms at the bust edges: sleeve to 3.85, skin below
    const arm = g => { g.moveTo(CX + sd * 0.9, 2.5); g.bezierCurveTo(CX + sd * 1.12, 2.55, CX + sd * 1.24, 2.85, CX + sd * 1.26, 3.3); g.lineTo(CX + sd * 1.24, 4.7); g.lineTo(CX + sd * 0.96, 4.7); g.lineTo(CX + sd * 0.98, 3.2); g.closePath(); };
    fillStroke(g, arm, sd > 0 ? c.skinShade : c.skin, LW);
    clipTo(g, arm, () => { const sl = g => g.rect(CX - 2, 2, 4, 1.85); P(g, sl); g.fillStyle = sd > 0 ? c.clothShade : c.cloth; g.fill(); strokeOnly(g, g => { g.moveTo(CX - 2, 3.85); g.lineTo(CX + 2, 3.85); }, LW); strokeOnly(g, g => { g.moveTo(CX - 2, 3.78); g.lineTo(CX + 2, 3.78); }, LW * 0.5, 'rgba(0,0,0,0.4)'); });
    strokeOnly(g, arm, LW);
  }
  const body = g => { g.moveTo(CX - 0.27, 2.28); g.bezierCurveTo(CX - 0.54, 2.38, CX - 0.78, 2.46, CX - 0.92, 2.6); g.bezierCurveTo(CX - 0.99, 2.92, CX - 0.99, 3.3, CX - 0.96, 3.6); g.bezierCurveTo(CX - 0.95, 4.3, CX - 0.97, 4.95, CX - 0.97, YB - 0.1);
    g.quadraticCurveTo(CX - 0.97, YB + 0.02, CX - 0.84, YB + 0.03); g.quadraticCurveTo(CX, YB + 0.09, CX + 0.84, YB + 0.03); g.quadraticCurveTo(CX + 0.97, YB + 0.02, CX + 0.97, YB - 0.1);
    g.bezierCurveTo(CX + 0.97, 4.95, CX + 0.95, 4.3, CX + 0.96, 3.6); g.bezierCurveTo(CX + 0.99, 3.3, CX + 0.99, 2.92, CX + 0.92, 2.6); g.bezierCurveTo(CX + 0.78, 2.46, CX + 0.54, 2.38, CX + 0.27, 2.28); g.closePath(); };
  fillStroke(g, body, c.cloth, LW);
  clipTo(g, body, () => { g.fillStyle = c.clothShade; P(g, g => { g.moveTo(CX + 0.35, 2.3); g.bezierCurveTo(CX + 0.7, 2.6, CX + 0.6, 3.6, CX + 0.62, YB + 0.1); g.lineTo(CX + 2, YB + 0.1); g.lineTo(CX + 2, 2.2); g.closePath(); }); g.fill();
    hatch(g, [CX + 0.62, 2.5, 0.5, YB - 2.5], { angle: 0.5, gap: 0.035, col: 'rgba(0,0,0,0.14)' });
    strokeOnly(g, g => { g.moveTo(CX + 0.04, 2.6); g.lineTo(CX + 0.04, YB + 0.08); }, LW * 0.8); strokeOnly(g, g => { g.moveTo(CX - 0.06, 2.62); g.lineTo(CX - 0.06, YB + 0.08); }, LW * 0.5, 'rgba(0,0,0,0.35)');
    for (let i = 0; i < (F ? 5 : 3); i++) fillStroke(g, g => g.arc(CX - 0.01, 2.85 + i * 0.5, 0.026, 0, TAU), '#e8e8e4', LW * 0.5);
    const pk = g => { g.moveTo(CX - 0.72, 2.95); g.lineTo(CX - 0.34, 2.95); g.lineTo(CX - 0.34, 3.28); g.quadraticCurveTo(CX - 0.34, 3.37, CX - 0.43, 3.37); g.lineTo(CX - 0.63, 3.37); g.quadraticCurveTo(CX - 0.72, 3.37, CX - 0.72, 3.28); g.closePath(); }; fillStroke(g, pk, c.cloth, LW * 0.7); strokeOnly(g, g => { g.moveTo(CX - 0.72, 3.03); g.lineTo(CX - 0.34, 3.03); }, LW * 0.5); // pocket
    for (const [x0, y0, x1, y1] of [[-0.7, 3.5, -0.78, YB], [0.35, 3.0, 0.42, YB], [-0.25, 3.6, -0.3, YB]]) strokeOnly(g, g => { g.moveTo(CX + x0, y0); g.quadraticCurveTo(CX + (x0 + x1) / 2 + 0.04, (y0 + y1) / 2, CX + x1, y1); }, LW * 0.5, 'rgba(0,10,40,0.4)');
    if (F) strokeOnly(g, g => { g.moveTo(CX - 1, YB - 0.04); g.quadraticCurveTo(CX, YB + 0.02, CX + 1, YB - 0.04); }, LW * 0.5, 'rgba(0,0,0,0.35)');
  });
  strokeOnly(g, body, LW);
  const v = g => { g.moveTo(Q ? CX - 0.33 : CX - 0.27, 2.2); g.lineTo(Q ? CX + 0.23 : CX + 0.27, 2.2); g.lineTo(CX + 0.25, 2.3); g.lineTo(CX, 2.64); g.lineTo(CX - 0.25, 2.3); g.closePath(); };
  P(g, v); g.fillStyle = c.skin; g.fill(); clipTo(g, v, () => neckLines(g, c, true)); clipTo(g, v, () => { g.fillStyle = c.skinShade; if (Q) g.fillRect(CX - 0.42, 2.2, 0.28, 0.45); else g.fillRect(CX + 0.08, 2.2, 0.3, 0.45); });
  for (const sd of [-1, 1]) fillStroke(g, g => { g.moveTo(CX + sd * 0.04, 2.64); g.lineTo(CX + sd * (Q && sd < 0 ? 0.33 : 0.3), 2.24); g.lineTo(CX + sd * 0.46, 2.5); g.closePath(); }, sd > 0 ? c.clothShade : c.cloth, LW * 0.8); // collar points
  if (c.thread) kaalaDhaaga(g, c);
}
function khakiShirt(g, c) { // lineman's khaki shirt: open collar, epaulettes, two flap pockets, pen
  const F = c.full === true; const body = bodyShape(c.noArms ? 1.0 : 1.45, F ? 1 : 0), YB = F ? 5.35 : 3.8;
  fillStroke(g, body, c.cloth, LW);
  clipTo(g, body, () => { g.fillStyle = c.clothShade; P(g, g => { g.moveTo(CX + 0.4, 2.3); g.bezierCurveTo(CX + 0.85, 2.5, CX + 0.95, 3.0, CX + 1.05, 3.8); if (F) { g.bezierCurveTo(CX + 0.75, 4.4, CX + 0.6, 5.0, CX + 0.6, 5.5); } g.lineTo(CX + 2, 5.5); g.lineTo(CX + 2, 2.2); g.closePath(); }); g.fill();
    hatch(g, [CX + 0.62, 2.5, 1.0, YB - 2.4], { angle: 0.5, gap: 0.033, col: 'rgba(0,0,0,0.14)' });
    strokeOnly(g, g => { g.moveTo(CX + 0.05, 2.62); g.lineTo(CX + 0.05, YB + 0.2); }, LW * 0.8); strokeOnly(g, g => { g.moveTo(CX - 0.07, 2.64); g.lineTo(CX - 0.07, YB + 0.2); }, LW * 0.5, 'rgba(0,0,0,0.35)');
    for (let i = 0; i < (F ? 5 : 3); i++) fillStroke(g, g => g.arc(CX - 0.01, 2.85 + i * 0.5, 0.026, 0, TAU), '#d8c89a', LW * 0.5);
    for (const sd of [-1, 1]) { const x = sd < 0 ? CX - 0.78 : CX + 0.3, col = sd > 0 ? c.clothShade : c.cloth;
      fillStroke(g, g => g.rect(x, 2.95, 0.48, 0.55), col, LW * 0.7); fillStroke(g, g => { g.moveTo(x - 0.02, 2.92); g.lineTo(x + 0.5, 2.92); g.lineTo(x + 0.5, 3.07); g.lineTo(x + 0.24, 3.13); g.lineTo(x - 0.02, 3.07); g.closePath(); }, col, LW * 0.7);
      fillStroke(g, g => g.arc(x + 0.24, 3.07, 0.02, 0, TAU), '#d8c89a', LW * 0.4); strokeOnly(g, g => { g.moveTo(x + 0.24, 3.13); g.lineTo(x + 0.24, 3.5); }, LW * 0.45, 'rgba(0,0,0,0.3)'); }
    for (const [x0, y0, x1, y1] of [[-0.95, 3.4, -1.05, YB], [0.92, 3.4, 1.0, YB], [-0.35, 3.55, -0.4, YB]]) strokeOnly(g, g => { g.moveTo(CX + x0, y0); g.quadraticCurveTo(CX + (x0 + x1) / 2 + 0.04, (y0 + y1) / 2, CX + x1, y1); }, LW * 0.5, 'rgba(60,40,10,0.4)');
  });
  // pen clipped in the viewer-left pocket
  fillStroke(g, g => g.roundRect(CX - 0.62, 2.78, 0.05, 0.26, 0.02), '#2a4aa0', LW * 0.6); strokeOnly(g, g => { g.moveTo(CX - 0.585, 2.82); g.lineTo(CX - 0.585, 3.02); }, LW * 0.6, '#d8d8d8');
  // epaulettes
  for (const sd of [-1, 1]) { fillStroke(g, g => { g.moveTo(CX + sd * 0.42, 2.33); g.quadraticCurveTo(CX + sd * 0.75, 2.38, CX + sd * 1.02, 2.5); g.lineTo(CX + sd * 1.0, 2.62); g.quadraticCurveTo(CX + sd * 0.74, 2.5, CX + sd * 0.44, 2.45); g.closePath(); }, sd > 0 ? c.clothShade : c.cloth, LW * 0.7);
    fillStroke(g, g => g.arc(CX + sd * 0.5, 2.39, 0.022, 0, TAU), '#d8c89a', LW * 0.4); }
  const v = g => { g.moveTo(Q ? CX - 0.295 : CX - 0.27, 2.2); g.lineTo(CX + 0.27, 2.2); g.lineTo(CX + 0.26, 2.3); g.lineTo(CX, 2.7); g.lineTo(CX - 0.26, 2.3); g.closePath(); };
  P(g, v); g.fillStyle = c.skin; g.fill(); clipTo(g, v, () => neckLines(g, c, true)); clipTo(g, v, () => { g.fillStyle = c.skinShade; g.fillRect(CX + 0.08, 2.2, 0.3, 0.5); const R = rng(9); g.fillStyle = 'rgba(30,20,15,0.35)'; for (let i = 0; i < 40; i++) g.fillRect(CX - 0.12 + R() * 0.24, 2.45 + R() * 0.2, 0.008, 0.012); });
  for (const sd of [-1, 1]) fillStroke(g, g => { g.moveTo(CX + sd * 0.03, 2.7); g.lineTo(CX + sd * 0.3, 2.22); g.lineTo(CX + sd * 0.5, 2.55); g.closePath(); }, sd > 0 ? c.clothShade : c.cloth, LW * 0.8);
}
function checkCloth(g, x, y, w, h, base, s = 1) { // gamchha check: base colour, white stripes, thin green lines
  g.fillStyle = base; g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(245,232,215,0.6)'; for (let u = x; u < x + w; u += 0.11 * s) g.fillRect(u, y, 0.022 * s, h); for (let v = y; v < y + h; v += 0.11 * s) g.fillRect(x, v, w, 0.022 * s);
  g.fillStyle = 'rgba(40,20,20,0.35)'; for (let u = x + 0.055 * s; u < x + w; u += 0.11 * s) g.fillRect(u, y, 0.008 * s, h); for (let v = y + 0.055 * s; v < y + h; v += 0.11 * s) g.fillRect(x, v, w, 0.008 * s);
}
function gamchha(g, c) { // red check gamchha wrapped round the head, knot + short tail at the viewer-left
  const tail = g => { g.moveTo(CX - 0.5, 0.74); g.bezierCurveTo(CX - 0.8, 0.82, CX - 0.86, 1.18, CX - 0.8, 1.5); g.lineTo(CX - 0.64, 1.47); g.bezierCurveTo(CX - 0.68, 1.2, CX - 0.64, 0.98, CX - 0.48, 0.88); g.closePath(); };
  fillStroke(g, tail, c.gam, LW); clipTo(g, tail, () => { checkCloth(g, CX - 1, 0.7, 0.6, 0.9, c.gam, 0.8); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(CX - 0.7, 0.7, 0.3, 0.9); });
  for (let i = 0; i < 5; i++) strokeOnly(g, g => { g.moveTo(CX - 0.8 + i * 0.035, 1.49); g.lineTo(CX - 0.81 + i * 0.035, 1.56); }, LW * 0.7, '#efe6d6'); // fringe
  strokeOnly(g, tail, LW);
  const m = g => { g.moveTo(CX - 0.63, 1.0); g.bezierCurveTo(CX - 0.72, 0.5, CX - 0.46, 0.18, CX, 0.17); g.bezierCurveTo(CX + 0.46, 0.18, CX + 0.72, 0.5, CX + 0.63, 1.0); g.quadraticCurveTo(CX, 0.78, CX - 0.63, 1.0); g.closePath(); };
  fillStroke(g, m, c.gam, LW * 1.1);
  clipTo(g, m, () => { checkCloth(g, CX - 0.8, 0.1, 1.6, 1.0, c.gam);
    for (let i = 0; i < 3; i++) { const y = 0.95 - i * 0.22, t = i % 2 ? -0.14 : 0.12; strokeOnly(g, g => { g.moveTo(CX - 0.8, y + t); g.bezierCurveTo(CX - 0.3, y - 0.12 + t * 0.5, CX + 0.3, y - 0.12 - t * 0.5, CX + 0.8, y - t); }, LW * 0.9);
      g.fillStyle = 'rgba(60,0,0,0.22)'; P(g, g => { g.moveTo(CX - 0.8, y + t); g.bezierCurveTo(CX - 0.3, y - 0.12 + t * 0.5, CX + 0.3, y - 0.12 - t * 0.5, CX + 0.8, y - t); g.lineTo(CX + 0.8, y - t + 0.05); g.bezierCurveTo(CX + 0.3, y - 0.07 - t * 0.5, CX - 0.3, y - 0.07 + t * 0.5, CX - 0.8, y + t + 0.05); g.closePath(); }); g.fill(); }
    g.fillStyle = 'rgba(40,0,0,0.32)'; P(g, g => { g.moveTo(CX + 0.25, 0); g.bezierCurveTo(CX + 0.45, 0.4, CX + 0.45, 0.7, CX + 0.42, 1.0); g.lineTo(CX + 0.9, 1.0); g.lineTo(CX + 0.9, 0); g.closePath(); }); g.fill(); });
  strokeOnly(g, m, LW * 1.1);
  const kn = g => g.ellipse(CX - 0.55, 0.8, 0.11, 0.09, -0.4, 0, TAU); fillStroke(g, kn, c.gam, LW); clipTo(g, kn, () => { checkCloth(g, CX - 0.7, 0.68, 0.3, 0.25, c.gam, 0.6); strokeOnly(g, g => { g.moveTo(CX - 0.62, 0.74); g.quadraticCurveTo(CX - 0.55, 0.82, CX - 0.48, 0.76); }, LW * 0.7); });
}
function kanthi(g, c) { // tulsi kanthi mala: small wooden beads close round the neck
  for (let i = 0; i <= 22; i++) { const t = i / 22, x = CX - 0.27 + t * 0.54, y = 2.3 + Math.sin(t * Math.PI) * 0.2; fillStroke(g, g => g.arc(x, y, 0.017, 0, TAU), i % 2 ? '#8a5a2a' : '#a8743a', LW * 0.35); }
}
function sareeKanthi(g, c) { blouseSaree(g, c); kanthi(g, c); }

// ---------- cast ----------
export const CAST = {
  raju: { name: 'raju', young: true, glasses: true, stubble: true, faceW: 1.04, skin: '#b5805a', skinShade: '#93603e', skinDeep: '#6a4128', hatch: 'rgba(70,35,15,0.33)', hairCol: '#16120f', hair: 'male', browT: 0.05, cloth: '#bcd0e0', vest: '#9a8a5e', vestS: '#76683f', clothes: photogVest, sleeve: '#bcd0e0', sleeveCheck: true, cuff: '#a9bfd2', lip: '#7a4434', lipD: '#5a2e22', jaw: 1.06 },
  vikram: { name: 'vikram', young: true, skin: '#c08a62', skinShade: '#9c6a46', skinDeep: '#74482c', hatch: 'rgba(80,40,20,0.3)', hairCol: '#14100d', mustache: '#14100d', hair: 'male', browT: 0.05, cloth: '#efe2c4', clothShade: '#c9b48a', gold: '#d8aa4a', dupatta: '#7a1a26', clothes: sherwani, sleeve: '#efe2c4', cuff: '#d8aa4a', headCloth: safa, safa: '#c4202a', safa2: '#d84a1e', safaS: '#8a1218', lip: '#7e4636', lipD: '#5c3024', jaw: 0.96 },
  pooja: { name: 'pooja', drape: 'nivi', borderW: 0.07, young: true, soft: true, skin: '#c99068', skinShade: '#a46e4a', skinDeep: '#7c4c30', hatch: 'rgba(90,40,20,0.3)', hairCol: '#14100d', hair: 'odhni', odhni: '#c0162a', odhniBorder: '#e6b040', blouse: '#a8122a', lashes: true, kohl: true, bindi: true, earrings: true, bigTikka: true, nath: true, haar: true, mehendi: true, bangles: ['#c4162a', '#f4efe6', '#c4162a', '#f4efe6', '#d8aa4a'], jaw: 0.9, faceW: 0.94, mouthW: 0.13, lip: '#b8243a', lipD: '#8a1426', browT: 0.032, clothes: sareeBride, blush: 'rgba(220,90,80,0.25)' },
  kamla: { name: 'kamla', drape: 'nivi', borderW: 0.07, soft: true, age: true, skin: '#a8724c', skinShade: '#86553a', skinDeep: '#5e3a24', hatch: 'rgba(60,30,15,0.35)', hairCol: '#4a4440', hair: 'odhni', odhni: '#2e7a4a', odhniBorder: '#d8a840', blouse: '#2a5a3a', bindi: true, earrings: true, mangalsutra: true, sindoor: true, bangles: ['#2e7a4a', '#d8aa4a', '#2e7a4a'], jaw: 0.95, mouthW: 0.14, lip: '#7a4434', lipD: '#5a2e22', browT: 0.03, browCol: '#4a4440', clothes: sareeBride },
  shanti: { name: 'shanti', drape: 'nivi', borderW: 0.07, young: true, mole: true, ghost: true, wet: false, soft: true, skin: '#a9b4a6', skinShade: '#7e8a7c', skinDeep: '#525c50', hatch: 'rgba(25,35,25,0.38)', hairCol: '#0c0c10', hair: 'odhni', odhni: '#5e1a20', odhniBorder: '#8a7a44', blouse: '#4e1418', lashes: true, kohl: true, bindi: true, earrings: true, bigTikka: true, nath: true, haar: true, goldJ: '#8a7a44', gem: '#4a1014', jaw: 0.9, faceW: 0.94, mouthW: 0.13, lip: '#7a1a24', lipD: '#4a0a12', browT: 0.03, browCol: '#1a1a1e', clothes: sareeBride, blush: 'rgba(0,0,0,0)', iris: '#1a1a1a', iris2: '#2a2a2a' },
  shantiVeil: null, shantiYoung: null,
  mohan: { name: 'mohan', skin: '#b07a52', skinShade: '#8e5c3a', skinDeep: '#6a3f26', hatch: 'rgba(70,35,15,0.35)', hairCol: '#1e1814', mustache: '#1e1814', stubble: true, hair: 'male', browT: 0.055, cloth: '#e6e0d4', clothShade: '#b9b2a4', shawl: '#2e2e34', clothes: kurtaShawl, lip: '#7a4434', lipD: '#5a2e22' },
  gauri: { name: 'gauri', drape: 'nivi', borderW: 0.07, soft: true, skin: '#c48a60', skinShade: '#a06a44', skinDeep: '#7a4a2c', hatch: 'rgba(90,40,20,0.3)', hairCol: '#16110e', hair: 'odhni', odhni: '#b8282a', odhniBorder: '#e2a83a', blouse: '#a8222a', lashes: true, kohl: true, bindi: true, tikka: true, earrings: true, noseRing: true, necklace: true, jaw: 0.9, faceW: 0.95, mouthW: 0.13, lip: '#b0383a', lipD: '#8a2228', browT: 0.032, clothes: blouseSaree, blush: 'rgba(210,90,80,0.22)', sindoor: false },
  ghost: { name: 'ghost', drape: 'nivi', borderW: 0.07, ghost: true, soft: true, skin: '#b9bfc2', skinShade: '#8f979c', skinDeep: '#5d6469', hatch: 'rgba(30,35,40,0.35)', hairCol: '#0c0c10', hair: 'odhni', odhni: '#6e1416', odhniBorder: '#7a5a2a', blouse: '#5a1014', lashes: false, jaw: 0.9, faceW: 0.95, mouthW: 0.14, lip: '#b0161e', lipD: '#7a0a12', browT: 0.03, browCol: '#202024', clothes: blouseSaree, blush: 'rgba(0,0,0,0)', iris: '#222', iris2: '#333' },
  bhola: { name: 'bhola', skin: '#a8714a', skinShade: '#86543a', skinDeep: '#5e3a24', hatch: 'rgba(70,35,15,0.35)', hairCol: '#1a1410', mustache: '#1a1410', stubble: true, hair: 'male', browT: 0.06, cloth: '#d8cfae', clothShade: '#aaa084', shawl: '#6a4030', clothes: kurtaShawl, lip: '#74402e', lipD: '#56301f', jaw: 1.05 },
  dadi: { name: 'dadi', drape: 'nivi', borderW: 0.07, soft: true, old: true, age: true, skin: '#9e6c48', skinShade: '#7c5034', skinDeep: '#563622', hatch: 'rgba(60,30,15,0.38)', hairCol: '#d4d0c8', hair: 'odhni', odhni: '#e2dccf', odhniBorder: '#7a4a6a', blouse: '#8a8478', bindi: false, earrings: false, noseRing: false, jaw: 0.93, faceW: 0.97, mouthW: 0.13, lip: '#7a4a3a', lipD: '#5a3226', browT: 0.03, browCol: '#c8c2b8', clothes: blouseSaree, necklace: false, blush: 'rgba(180,80,60,0.1)' },
  bholaHead: { name: 'bholaHead', skin: '#b89a6a', skinShade: '#8f744c', skinDeep: '#5e4a30', hatch: 'rgba(60,40,20,0.4)', hairCol: '#1a1410', mustache: '#1a1410', hair: 'male', browT: 0.06, clothes: (g, c) => scareStraw(g, CX, 2.45, 26, -Math.PI / 2, 1.8, 0.35, 12), headCloth: scareHead, lip: '#6a4a34', lipD: '#4a3020', jaw: 1.05, blush: 'rgba(0,0,0,0)', iris: '#2a1a10', iris2: '#5a3a1a' },
  bholaScare: { name: 'bholaScare', skin: '#b89a6a', skinShade: '#8f744c', skinDeep: '#5e4a30', hatch: 'rgba(60,40,20,0.4)', hairCol: '#1a1410', mustache: '#1a1410', hair: 'male', browT: 0.06, clothes: scareClothes, headCloth: scareHead, lip: '#6a4a34', lipD: '#4a3020', jaw: 1.05, blush: 'rgba(0,0,0,0)', iris: '#2a1a10', iris2: '#5a3a1a' },
  maa: { name: 'maa', drape: 'nivi', borderW: 0.07, skin: '#a8724c', skinShade: '#86553a', skinDeep: '#5e3a24', hatch: 'rgba(60,30,15,0.35)', hairCol: '#9a9690', hair: 'odhni', odhni: '#7a2a24', odhniBorder: '#c99a3a', blouse: '#5a3a5a', age: true, bindi: true, earrings: true, jaw: 0.95, mouthW: 0.14, lip: '#7a4434', lipD: '#5a2e22', browT: 0.03, browCol: '#6a645e', clothes: blouseSaree, necklace: false },
};
CAST.shanti.bangles = ['#3a0e12', '#8a7a44', '#3a0e12']; CAST.shanti.nail = '#1a1a1e';
CAST.shantiVeil = { ...CAST.shanti, name: 'shantiVeil', veil: true };
CAST.shantiYoung = { ...CAST.shanti, name: 'shantiYoung', bangles: ['#c4162a', '#e2b04a', '#c4162a'], nail: undefined, mehendi: true, ghost: false, skin: '#c99068', skinShade: '#a46e4a', skinDeep: '#7c4c30', hatch: 'rgba(90,40,20,0.3)', odhni: '#a8182a', odhniBorder: '#e2b040', blouse: '#8a1222', goldJ: '#e2b04a', gem: '#c22a20', lip: '#a8283a', lipD: '#7a1426', blush: 'rgba(220,90,80,0.2)', iris: undefined, iris2: undefined };

// ---------- Bijli Jaane Ke Baad ----------
Object.assign(CAST, {
  meena: { name: 'meena', young: true, soft: true, skin: '#b97f56', skinShade: '#966043', skinDeep: '#6e432c', hatch: 'rgba(80,40,20,0.3)', hairCol: '#15100d', hair: 'plaits', back: plaitsBack, front0: plaitsFront, hairFront: plaitsCap, ribbon: '#c81e2e',
    lashes: true, kohl: true, studs: true, jaw: 0.9, faceW: 0.95, mouthW: 0.13, lip: '#9a4a40', lipD: '#6a2a24', browT: 0.034, blush: 'rgba(210,90,80,0.2)',
    cloth: '#e9b934', clothShade: '#c4922a', print: '#2f8a4a', dupatta: '#2f8a4a', dupattaS: '#22693a', dupattaB: '#f2c84a', trim: '#2f8a4a', salwar: '#2f8a4a', salwarS: '#22693a', clothes: salwarKurta,
    sleeve: '#e9b934', cuff: '#2f8a4a', bangles: ['#2f8a4a', '#c81e2e'] },
  chhotu: { name: 'chhotu', child: true, young: true, skin: '#a86e46', skinShade: '#875334', skinDeep: '#5e3822', hatch: 'rgba(70,35,15,0.3)', hairCol: '#17120e', hair: 'male', hairFront: kidHair,
    faceW: 1.07, jaw: 1.0, chinUp: 0.1, eyeS: 1.16, noseS: 0.78, irisS: 1.08, mouthW: 0.115, lip: '#8a4434', lipD: '#5e2a20', browT: 0.04, blush: 'rgba(200,90,70,0.22)', cloth: '#3c6cb4', clothShade: '#2a4f88', clothes: halfShirt, thread: true, handS: 0.86 },
  bansi: { name: 'bansi', age: true, skin: '#98623e', skinShade: '#784a2c', skinDeep: '#52301c', hatch: 'rgba(60,30,15,0.38)', hairCol: '#221a14', mustache: '#1c1410', stubble: true, hair: 'male', headCloth: gamchha, gam: '#b8322a',
    browT: 0.06, cloth: '#b39b62', clothShade: '#8a7444', clothes: khakiShirt, sleeve: '#b39b62', cuff: '#9a844e', lip: '#74402e', lipD: '#56301f', jaw: 1.06, faceW: 1.03 },
});
CAST.maa = { ...CAST.maa, age: false, soft: true, hairCol: '#1e1a17', browCol: '#2a2420', sindoor: true, mangalsutra: true, blouse: '#5e1c1a', odhni: '#7e2420', odhniBorder: '#d8a840', clothes: sareeBride, bangles: ['#b0142a', '#d8aa4a', '#b0142a'] };
CAST.dadi = { ...CAST.dadi, glasses: true, odhni: '#e8e3d6', odhniBorder: '#9a3a3a', blouse: '#d4cdbd', clothes: sareeKanthi };
CAST.chhotuFake = { ...CAST.chhotu, name: 'chhotuFake', iris: '#050505', iris2: '#0a0a0a', irisS: 1.3, bigPupil: true, skin: '#9c7058', skinShade: '#7a5442', skinDeep: '#523628', blush: 'rgba(0,0,0,0)', hollow: true, faceFx: (g, c) => { for (const sd of [-1, 1]) { g.fillStyle = 'rgba(30,25,40,0.35)'; P(g, g => { const x = CX + sd * 0.245; g.moveTo(x - 0.15, 1.32); g.quadraticCurveTo(x, 1.44, x + 0.15, 1.32); g.quadraticCurveTo(x, 1.38, x - 0.15, 1.32); g.closePath(); }); g.fill(); } } };
// minor cast: Ramu Kaka (50, neighbour) + Bittu (12, his son, voice stolen)
CAST.ramu = { name: 'ramu', age: true, skin: '#9a643f', skinShade: '#7a4a2c', skinDeep: '#54321c', hatch: 'rgba(60,30,15,0.38)', hairCol: '#8a8680', mustache: '#cfcac0', stubble: true, hair: 'male', browT: 0.06, browCol: '#bdb8ae', cloth: '#e6e0d2', clothShade: '#bdb5a2', shawl: '#cdc5b2', clothes: kurtaShawl, sleeve: '#e6e0d2', cuff: '#d6cfbe', lip: '#74402e', lipD: '#56301f', jaw: 1.04, faceW: 1.0 };
CAST.bittu = { ...CAST.chhotu, name: 'bittu', skin: '#9c6640', skinShade: '#7c4c30', skinDeep: '#54321e', faceW: 1.02, chinUp: 0.05, eyeS: 1.08, noseS: 0.88, irisS: 1.0, cloth: '#8a3030', clothShade: '#682020', thread: false, blush: 'rgba(0,0,0,0)' };

// ---------- Bugyal (Garhwal): Tara, Aama, Bhuvan, Dhan Singh, Sunanda, Aanchari ----------
const aancharFx = (g, c) => { brahmkamal(g, CX - 0.5, 0.62, 0.11); brahmkamal(g, CX + 0.52, 0.66, 0.09); brahmkamal(g, CX - 0.62, 0.9, 0.07); };
Object.assign(CAST, {
  tara: { name: 'tara', build: 'slim', young: true, soft: true, skin: '#c48c62', skinShade: '#a06c48', skinDeep: '#74482e', hatch: 'rgba(80,40,20,0.28)', hairCol: '#1a1310', hair: 'bob', front0: bobBack, hairFront: bobFront,
    lashes: true, jaw: 0.9, faceW: 0.94, mouthW: 0.13, eyeS: 1.05, lip: '#9e5046', lipD: '#6e3028', browT: 0.036, blush: 'rgba(230,100,90,0.28)',
    cloth: '#2a3e6e', clothShade: '#1e2c50', print: '#e8e2d4', dupatta: '#c41e2a', dupattaS: '#961620', dupattaB: '#f2ead8', trim: '#e8e2d4', salwar: '#e8e2d4', salwarS: '#c4bcac', clothes: salwarKurta,
    sleeve: '#2a3e6e', cuff: '#e8e2d4', bangles: ['#1a1a1a'] },
  aama: { name: 'aama', drape: 'garhwali', borderW: 0.05, skirt: '#7a3a2e', patka: '#e8e2d2', build: 'old', soft: true, old: true, age: true, skin: '#b07a50', skinShade: '#8a5a38', skinDeep: '#5e3c24', hatch: 'rgba(60,30,15,0.38)', hairCol: '#cfc9c0', hair: 'odhni', odhni: '#24222a', odhniBorder: '#8a2030', blouse: '#2e5a3e',
    nath: true, goldJ: '#e2b04a', gem: '#b8202a', galoband: '#8a1424', bindi: false, earrings: true, jaw: 0.93, faceW: 0.98, mouthW: 0.13, lip: '#7a4a3a', lipD: '#5a3226', browT: 0.03, browCol: '#c8c2b8', clothes: blouseSaree, necklace: false, blush: 'rgba(200,80,60,0.18)', bangles: ['#e2b04a', '#2e5a3e'] },
  bhuvan: { name: 'bhuvan', child: true, young: true, skin: '#b07a52', skinShade: '#8c5c3a', skinDeep: '#603c24', hatch: 'rgba(70,35,15,0.3)', hairCol: '#18120e', hair: 'male', topi: '#1e1c22', topiBand: '#b8402a',
    faceW: 1.05, jaw: 1.0, chinUp: 0.08, eyeS: 1.14, noseS: 0.8, irisS: 1.06, mouthW: 0.115, lip: '#8a4434', lipD: '#5e2a20', browT: 0.04, blush: 'rgba(220,80,70,0.42)', cloth: '#8a5a34', clothShade: '#6a4224', clothes: halfShirt, thread: false, handS: 0.86 },
  dhan: { name: 'dhan', age: true, skin: '#9c6640', skinShade: '#7a4c2c', skinDeep: '#52321c', hatch: 'rgba(60,30,15,0.38)', hairCol: '#2a221c', mustache: '#3a3028', stubble: true, hair: 'male', topi: '#2a2a30', topiBand: '#2f6a4a',
    browT: 0.065, cloth: '#d8d0bc', clothShade: '#aea690', shawl: null, clothes: kurtaShawl, sleeve: '#d8d0bc', cuff: '#c4bca8', lip: '#74402e', lipD: '#56301f', jaw: 1.06, faceW: 1.03 },
  sunanda: { name: 'sunanda', drape: 'garhwali', borderW: 0.06, skirt: '#2c4a3e', patka: '#efe6d0', build: 'slim', soft: true, skin: '#c08a60', skinShade: '#9c6a44', skinDeep: '#704a2e', hatch: 'rgba(80,40,20,0.3)', hairCol: '#16110e', hair: 'odhni', odhni: '#c41e2a', odhniBorder: '#f2ead8', blouse: '#3a2a5a',
    nath: true, goldJ: '#e2b04a', gem: '#c22a20', galoband: '#8a1424', lashes: true, kohl: true, bindi: true, earrings: true, jaw: 0.9, faceW: 0.95, mouthW: 0.13, lip: '#a8343a', lipD: '#7a1e26', browT: 0.032, clothes: blouseSaree, blush: 'rgba(220,90,80,0.22)', bangles: ['#c41e2a', '#e2b04a'] },
});
CAST.aanchari = { ...CAST.sunanda, name: 'aanchari', drape: 'nivi', skirt: undefined, borderW: 0.08, ghost: true, fairy: true, lashes: true, wet: false, skin: '#c8d0dc', skinShade: '#9aa4b4', skinDeep: '#6a7488', hatch: 'rgba(40,50,70,0.3)', hairCol: '#0e0e14', odhni: '#eef0f4', odhniBorder: '#b8c4d4', blouse: '#d8dee8',
  goldJ: '#d8dce4', gem: '#9ab0d0', galoband: '#c8d0e0', lip: '#8a6a8a', lipD: '#5a4a6a', blush: 'rgba(0,0,0,0)', iris: '#dfe6f0', iris2: '#b8c4d8', bangles: ['#d8dce4', '#eef0f4'], faceFx: aancharFx, bindi: false };
CAST.aanchari2 = { ...CAST.aanchari, name: 'aanchari2', jaw: 0.88, faceW: 0.92, eyeS: 1.06, hairCol: '#14141c', odhniBorder: '#9ab0c8' };
CAST.sunandaAanchari = { ...CAST.aanchari, name: 'sunandaAanchari', jaw: 0.9, faceW: 0.95, odhniBorder: '#c41e2a', iris: '#5a4a3a', iris2: '#3a2e24' }; // keeps a thread of red: Tara's mother, eyes still human

// ---------- Bengal village cast (built from Wikimedia Commons photo refs, 7 Dec 2026 - see data/regions/bengal_people.md) ----------
// gamchha slung over the viewer-right shoulder: one end hangs down the chest, fringe at the end (refs: boys/men in lungi, r10/r47)
function gamchhaShoulder(g, c) {
  const F = c.full === true, yEnd = F ? (c.child ? 4.3 : 4.75) : 4.4;
  // Tucked cleanly inside shoulder width (CX+0.78, never overhanging past sleeve cap)
  const band = g => { g.moveTo(CX + 0.21, 2.24); g.bezierCurveTo(CX + 0.44, 2.24, CX + 0.68, 2.34, CX + 0.78, 2.50); g.bezierCurveTo(CX + 0.72, 3.0, CX + 0.68, 3.6, CX + 0.68, yEnd); g.lineTo(CX + 0.36, yEnd); g.bezierCurveTo(CX + 0.36, 3.6, CX + 0.38, 2.9, CX + 0.21, 2.24); g.closePath(); };
  fillStroke(g, band, c.gam, LW); clipTo(g, band, () => { checkCloth(g, CX + 0.2, 2.1, 0.9, yEnd - 2.0, c.gam, 0.75); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(CX + 0.6, 2.1, 0.5, yEnd); strokeOnly(g, g => { g.moveTo(CX + 0.36, yEnd - 0.14); g.lineTo(CX + 0.72, yEnd - 0.14); }, 0.035, 'rgba(245,235,215,0.8)'); });
  strokeOnly(g, band, LW);
  for (let i = 0; i < 8; i++) strokeOnly(g, g => { const x = CX + 0.38 + i * 0.047; g.moveTo(x, yEnd); g.lineTo(x + 0.004, yEnd + 0.08); }, LW * 0.7, '#efe6d6');
}
function fisherShirt(g, c) { halfShirt(g, c); gamchhaShoulder(g, c); }
function boyGamchha(g, c) { halfShirt(g, c); gamchhaShoulder(g, c); }
// village girl's frock (user 7 Dec 2026, step 6): fitted bodice to the waist, white rounded collar, sash, small flower print, puff sleeves.
// In full-body mode the bodice ends at the sash (FROCK_W) and figure.js draws the flared skirt + frill underneath; bust mode flares to the crop.
export const FROCK_W = 4.22;
export function frockPrint(g, x0, y0, w, h, seed = 7) { const R = rng(seed); for (let y = y0; y < y0 + h; y += 0.17) for (let x = x0 + ((Math.round(y * 10) % 2) * 0.09); x < x0 + w; x += 0.18) { const px = x + (R() - 0.5) * 0.03, py = y + (R() - 0.5) * 0.03;
  g.fillStyle = 'rgba(255,250,240,0.85)'; for (let k = 0; k < 4; k++) { P(g, g => g.arc(px + Math.cos(k * 1.57) * 0.016, py + Math.sin(k * 1.57) * 0.016, 0.013, 0, TAU)); g.fill(); } g.fillStyle = '#f2c84a'; P(g, g => g.arc(px, py, 0.009, 0, TAU)); g.fill(); } }
export function puffSleeve(g, sd, x0, lw, col, colS) { // round puff over the top of the arm, white trim band at the bottom (front/back views, body coords)
  const pf = g => { g.moveTo(x0 + sd * 0.86, 2.5); g.bezierCurveTo(x0 + sd * 1.1, 2.34, x0 + sd * 1.46, 2.56, x0 + sd * 1.48, 2.98); g.bezierCurveTo(x0 + sd * 1.5, 3.28, x0 + sd * 1.44, 3.48, x0 + sd * 1.38, 3.52);
    g.lineTo(x0 + sd * 0.98, 3.52); g.bezierCurveTo(x0 + sd * 0.96, 3.2, x0 + sd * 0.92, 2.8, x0 + sd * 0.86, 2.5); g.closePath(); };
  fillStroke(g, pf, sd > 0 ? colS : col, lw);
  clipTo(g, pf, () => { frockPrint(g, x0 + sd * 0.8 - 0.4, 2.3, 1.2, 1.3, 11 + sd); for (let i = 0; i < 4; i++) strokeOnly(g, g => { const x = x0 + sd * (1.02 + i * 0.12); g.moveTo(x, 3.44); g.quadraticCurveTo(x + sd * 0.05, 3.1, x - sd * 0.02, 2.62); }, lw * 0.45, 'rgba(0,0,0,0.3)');
    fillStroke(g, g => g.rect(x0 - 3, 3.42, 6, 0.12), '#f4efe6', lw * 0.6); });
  strokeOnly(g, pf, lw);
}
function girlFrock(g, c) {
  const F = c.full === true, W = FROCK_W, YB = F ? W + 0.1 : 4.6, col = c.cloth, colS = c.clothShade;
  if (!F) for (const sd of [-1, 1]) { // bust mode: bare upper arms under puff sleeves
    const arm = g => { g.moveTo(CX + sd * 0.9, 2.5); g.bezierCurveTo(CX + sd * 1.12, 2.55, CX + sd * 1.24, 2.85, CX + sd * 1.26, 3.3); g.lineTo(CX + sd * 1.24, 4.7); g.lineTo(CX + sd * 0.96, 4.7); g.lineTo(CX + sd * 0.98, 3.2); g.closePath(); };
    fillStroke(g, arm, sd > 0 ? c.skinShade : c.skin, LW); puffSleeve(g, sd, CX, LW, col, colS);
  }
  const body = g => { g.moveTo(CX - 0.27, 2.28); g.bezierCurveTo(CX - 0.55, 2.36, CX - 0.82, 2.42, CX - 0.98, 2.52); g.bezierCurveTo(CX - 1.04, 2.9, CX - 1.0, 3.4, CX - 0.94, 3.8); g.lineTo(CX - 0.92, W);
    if (!F) g.lineTo(CX - 1.08, YB); else g.lineTo(CX - 0.93, YB);
    if (!F) g.lineTo(CX + 1.08, YB); else g.lineTo(CX + 0.93, YB);
    g.lineTo(CX + 0.92, W); g.lineTo(CX + 0.94, 3.8); g.bezierCurveTo(CX + 1.0, 3.4, CX + 1.04, 2.9, CX + 0.98, 2.52); g.bezierCurveTo(CX + 0.82, 2.42, CX + 0.55, 2.36, CX + 0.27, 2.28); g.closePath(); };
  fillStroke(g, body, col, LW);
  clipTo(g, body, () => { frockPrint(g, CX - 1.1, 2.3, 2.2, YB - 2.2);
    g.fillStyle = 'rgba(80,0,30,0.22)'; P(g, g => { g.moveTo(CX + 0.4, 2.3); g.bezierCurveTo(CX + 0.7, 2.7, CX + 0.6, 3.6, CX + 0.6, YB); g.lineTo(CX + 2, YB); g.lineTo(CX + 2, 2.2); g.closePath(); }); g.fill();
    for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) strokeOnly(g, g => { g.moveTo(CX + x, 2.95); g.lineTo(CX + x * 1.05, 3.05); }, LW * 0.5, 'rgba(0,0,0,0.3)'); // smocking ticks under the yoke
    strokeOnly(g, g => { g.moveTo(CX - 1, 2.98); g.quadraticCurveTo(CX, 3.06, CX + 1, 2.98); }, LW * 0.5, 'rgba(0,0,0,0.3)');
    const sash = g => g.rect(CX - 1.2, W - 0.08, 2.4, 0.18); fillStroke(g, sash, c.sash || colS, LW * 0.8); strokeOnly(g, g => { g.moveTo(CX - 1.2, W + 0.01); g.lineTo(CX + 1.2, W + 0.01); }, LW * 0.4, 'rgba(255,255,255,0.35)');
    if (!F) for (let i = -4; i <= 4; i++) strokeOnly(g, g => { const x = CX + i * 0.24; g.moveTo(x, W + 0.12); g.quadraticCurveTo(x + 0.03, W + 0.3, x + i * 0.02, YB); }, LW * 0.45, 'rgba(0,0,0,0.3)'); });
  for (const sd of [-1, 1]) { const cl = g => { g.moveTo(CX + sd * 0.03, 2.36); g.bezierCurveTo(CX + sd * 0.2, 2.3, CX + sd * 0.44, 2.33, CX + sd * 0.46, 2.44); g.bezierCurveTo(CX + sd * 0.48, 2.62, CX + sd * 0.3, 2.74, CX + sd * 0.12, 2.7); g.bezierCurveTo(CX + sd * 0.05, 2.66, CX + sd * 0.02, 2.55, CX + sd * 0.03, 2.36); g.closePath(); };
    fillStroke(g, cl, '#f6f1e6', LW * 0.8); strokeOnly(g, g => { g.moveTo(CX + sd * 0.1, 2.64); g.bezierCurveTo(CX + sd * 0.28, 2.66, CX + sd * 0.4, 2.56, CX + sd * 0.4, 2.45); }, LW * 0.35, 'rgba(0,0,0,0.25)'); }
  if (!F) { const bw = g => { g.moveTo(CX, W + 0.01); g.bezierCurveTo(CX - 0.16, W - 0.12, CX - 0.24, W + 0.14, CX, W + 0.01); g.bezierCurveTo(CX + 0.16, W - 0.12, CX + 0.24, W + 0.14, CX, W + 0.01); g.closePath(); }; fillStroke(g, bw, c.sash || colS, LW * 0.7); }
}
// chabir gochha: bunch of keys tucked at the saree waist (Bengali housewife / grandmother signature)
function chabi(g, c) {
  if (!c.full) return; const x = CX - 0.72, y = 4.45;
  strokeOnly(g, g => { g.arc(x, y, 0.07, 0, TAU); }, LW * 0.9, '#8a7a5a');
  for (let i = 0; i < 4; i++) { const a = 1.2 + i * 0.28, x1 = x + Math.cos(a) * 0.1, y1 = y + Math.sin(a) * 0.1; strokeOnly(g, g => { g.moveTo(x1, y1); g.lineTo(x1 + Math.cos(a) * 0.2, y1 + Math.sin(a) * 0.2); }, 0.022, '#9a8a62');
    fillStroke(g, g => g.arc(x1 + Math.cos(a) * 0.21, y1 + Math.sin(a) * 0.21, 0.025, 0, TAU), '#b8a678', LW * 0.4); }
}
function sareeLalPaar(g, c) { blouseSaree(g, c); chabi(g, c); }
function sareeThakuma(g, c) { blouseSaree(g, c); kanthi(g, c); chabi(g, c); }
// FACES (face kit): each one different on purpose - thakuma long hooked nose + hooded eyes; mamoni round face, big round eyes, full lips, dimples;
// haru square jaw, narrow eyes, broad nose, bushy brows, walrus moustache, receding hair, scar; bablu long face, upturned eyes, freckles, big ears
const BENGAL_FACES = {
  thakuma: { faceW: 0.88, eyeX: 1.05, eyeS: 0.92, face: 'diamond', eyeStyle: 'hooded', noseStyle: 'hook', browStyle: 'thin', lipStyle: 'thin', marks: ['folds', 'mole:0.24:1.62'] },
  mamoni: { faceW: 1.08, eyeS: 1.14, eyeX: 1.03, face: 'round', eyeStyle: 'round', noseStyle: 'button', browStyle: 'arched', lipStyle: 'full', marks: ['dimple'] },
  haru: { faceW: 1.1, eyeS: 0.9, eyeX: 0.95, face: 'square', eyeStyle: 'narrow', noseStyle: 'broad', browStyle: 'bushy', lipStyle: 'wide', hairStyle: 'receding', mustacheStyle: 'walrus', beard: 'stubble', marks: ['scar', 'cheekbones'] },
  bablu: { faceW: 0.94, eyeS: 1.06, face: 'long', eyeStyle: 'upturned', noseStyle: 'bulb', browStyle: 'straight', lipStyle: 'small', earS: 1.22, marks: ['freckles'] },
};
const SHANKHA_POLA = ['#f4efe6', '#c4162a', '#f4efe6', '#3a3634']; // white conch shell, red coral, white, iron loha (refs r14-r16)
Object.assign(CAST, {
  thakuma: { name: 'thakuma', build: 'old', soft: true, old: true, age: true, skin: '#a87450', skinShade: '#86573a', skinDeep: '#5c3a24', hatch: 'rgba(60,30,15,0.38)', hairCol: '#dcd8d0', hair: 'odhni', odhni: '#f1ede4', odhniBorder: '#8a7e74', blouse: '#e4dfd4', drape: 'bengali', borderW: 0.05, modest: true,
    glasses: true, bindi: false, earrings: false, noseRing: false, necklace: false, jaw: 0.92, faceW: 0.97, mouthW: 0.13, lip: '#7a4a3a', lipD: '#5a3226', browT: 0.03, browCol: '#cfc9c0', clothes: sareeThakuma, blush: 'rgba(180,80,60,0.12)', bangles: ['#f4efe6'] },
  mamoni: { name: 'mamoni', soft: true, skin: '#b9825a', skinShade: '#96633f', skinDeep: '#6c4428', hatch: 'rgba(80,40,20,0.3)', hairCol: '#15100d', hair: 'odhni', odhni: '#f4eee2', odhniBorder: '#c41424', blouse: '#b4141f', drape: 'bengali', borderW: 0.14,
    sindoor: true, bindi: true, bindiR: 0.058, lashes: true, kohl: true, earrings: true, noseRing: true, jaw: 0.9, faceW: 0.96, mouthW: 0.13, lip: '#9a3a36', lipD: '#6e2226', browT: 0.033, clothes: sareeLalPaar, blush: 'rgba(210,90,80,0.2)', bangles: SHANKHA_POLA, necklace: false },
  haru: { name: 'haru', age: true, skin: '#8e5a36', skinShade: '#704428', skinDeep: '#4a2c18', hatch: 'rgba(60,30,15,0.4)', hairCol: '#1c1612', mustache: '#1c1612', stubble: true, hair: 'male', browT: 0.065,
    cloth: '#c9d2d4', clothShade: '#9eaaae', gam: '#c0302a', gamShoulder: true, clothes: fisherShirt, sleeve: '#c9d2d4', lip: '#6e3a2a', lipD: '#4e281c', jaw: 1.08, faceW: 1.04 },
  bablu: { ...CAST.chhotu, name: 'bablu', faceW: 1.0, jaw: 0.95, skin: '#a06a42', skinShade: '#7e5032', skinDeep: '#56341e', cloth: '#e8a83a', clothShade: '#c0862a', gam: '#c8302c', gamShoulder: true, clothes: boyGamchha, thread: false, blush: 'rgba(200,90,70,0.2)' },
  // munni: village girl (~8 yrs) - two oiled plaits with red ribbons, rose flower-print frock, hawai chappals (user, 7 Dec 2026: 'girl frock')
  munni: { ...CAST.chhotu, name: 'munni', fig: 'munni', soft: true, faceW: 0.96, jaw: 0.88, skin: '#a8724a', skinShade: '#865636', skinDeep: '#5c3a22', hair: 'plaits', hairStyle: undefined, back: kidPlaitsBack, front0: plaitsFront, hairFront: plaitsCap, ribbon: '#d02a3a',
    cloth: '#d4486e', clothShade: '#a83252', sash: '#8e2244', clothes: girlFrock, thread: false, lashes: true, earrings: true, bindi: true, gam: undefined, gamShoulder: false, blush: 'rgba(210,90,90,0.24)', lip: '#a0503e', lipD: '#7a3a2c' },
});

// ---------- FACE KIT parts ----------
function drawBeard(g, c) { // stubble | short | full | goatee | white
  const col = c.beardCol || c.mustache || c.hairCol, f = facePath(c), b = c.beard, fx = FX();
  const zone = b === 'goatee' ? (g => { g.moveTo(qf(-0.12), 1.82); g.quadraticCurveTo(fx, 1.78, qf(0.12), 1.82); g.quadraticCurveTo(qf(0.13), 2.02, fx, 2.1); g.quadraticCurveTo(qf(-0.13), 2.02, qf(-0.12), 1.82); g.closePath(); })
    : (g => { g.moveTo(qf(-0.62), 1.3); g.quadraticCurveTo(qf(-0.42), 1.62, qf(-0.2), 1.62); g.quadraticCurveTo(fx, 1.6, qf(0.2), 1.62); g.quadraticCurveTo(qf(0.42), 1.62, qf(0.62), 1.3); g.lineTo(qf(0.72), 2.3); g.lineTo(qf(-0.72), 2.3); g.closePath(); });
  clipTo(g, f, () => clipTo(g, zone, () => { const R = rng(41);
    if (b === 'stubble') { g.fillStyle = 'rgba(30,20,15,0.28)'; for (let i = 0; i < 2600; i++) g.fillRect(qf(-0.6 + R() * 1.2), 1.3 + R() * 0.8, 0.006, 0.006); return; }
    g.globalAlpha = b === 'short' ? 0.75 : 0.95; g.fillStyle = col; g.fillRect(CX - 0.8, 1.2, 1.6, 1.2); g.globalAlpha = 1;
    for (let i = 0; i < (b === 'full' ? 260 : 160); i++) { const u = -0.6 + R() * 1.2, x = qf(u), y = 1.4 + R() * 0.75; strokeOnly(g, g => { g.moveTo(x, y); g.lineTo(x + u * 0.05, y + 0.04 + R() * 0.03); }, LW * 0.45, R() < 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.3)'); } }));
  if (b === 'full' || b === 'white') { const ch = g => { g.moveTo(qf(-0.3), 1.95); g.quadraticCurveTo(fx, 2.32, qf(0.3), 1.95); g.quadraticCurveTo(fx, 2.12, qf(-0.3), 1.95); }; fillStroke(g, ch, col, LW * 0.8); }
}
function drawMarks(g, c, e = {}) { // identity marks that make a face THIS person: mole, dimple, scar, folds, bags, cheekbones, freckles, chinCleft, doubleChin
  const fx = FX();
  for (const m of c.marks) {
    if (m === 'dimple') { if (e.mouth === 'smile' || e.mouth === 'laugh') for (const s of [-1, 1]) strokeOnly(g, g => { g.moveTo(qf(s * 0.27), 1.74); g.quadraticCurveTo(qf(s * 0.29), 1.78, qf(s * 0.27), 1.82); }, LW * 0.8, c.skinDeep); }
    else if (m.startsWith('mole')) { const [, x, y] = m.split(':').map(Number); fillStroke(g, g => g.arc(qf(x || -0.22), y || 1.68, 0.022, 0, TAU), '#2a1810', 0); }
    else if (m === 'scar') strokeOnly(g, g => { g.moveTo(qf(0.3), 0.98); g.lineTo(qf(0.2), 1.12); }, LW * 1.3, 'rgba(240,200,180,0.75)');
    else if (m === 'folds' && !(c.age || c.old || (!c.young && !c.soft))) { const { N, Lp } = kitOf(c), ns = c.noseS || 1, nw = c.noseW ?? N.w ?? 1, mw = (c.mouthW ?? 0.15) * (Lp.w || 1), nx = Q ? fx - 0.01 : CX, M = d => Q ? fx + 0.015 + d * (d >= 0 ? 0.62 : 0.96) : CX + d;
      for (const s of [-1, 1]) { const sx = Q ? nx + (s < 0 ? -0.095 : 0.085) * ns * nw : CX + s * 0.105 * ns * nw, ex = M(s * mw * 1.02); strokeOnly(g, g => { g.moveTo(sx, 1.53); g.quadraticCurveTo((sx + ex) * 0.5 + s * 0.04, 1.63, ex, 1.745); }, LW * 0.65, c.skinDeep); } }
    else if (m === 'bags') { /* attached under-eye crease drawn cleanly inside drawEyes */ }
    else if (m === 'cheekbones') for (const s of [-1, 1]) { g.fillStyle = 'rgba(40,20,10,0.12)'; P(g, g => g.ellipse(qf(s * 0.38), 1.64, 0.08, 0.11, 0, 0, TAU)); g.fill(); }
    else if (m === 'freckles') { const R = rng(5); g.fillStyle = 'rgba(70,35,20,0.55)'; for (let i = 0; i < 26; i++) { const s = R() < 0.5 ? -1 : 1; P(g, g => g.arc(qf(s * (0.12 + R() * 0.2)), 1.4 + R() * 0.12, 0.008, 0, TAU)); g.fill(); } }
    else if (m === 'chinCleft') { const cy = 2.05 - ((c.chinUp || 0) + (CHIN_SHIFT[c.face] || 0)), cx = Q ? CX + 0.15 : CX; strokeOnly(g, g => { g.moveTo(cx, cy - 0.06); g.lineTo(cx, cy); }, LW * 0.85, c.skinDeep); }
    else if (m === 'doubleChin') strokeOnly(g, g => { g.moveTo(qf(-0.2), 2.08); g.quadraticCurveTo(fx, 2.16, qf(0.2), 2.08); }, LW * 0.8, c.skinDeep);
  }
}
function hairStyleFx(g, c) { // variations on the neat male cut
  const st = c.hairStyle, skin = c.skin;
  if (st === 'sidepart') { strokeOnly(g, g => { g.moveTo(CX - 0.22, 0.3); g.quadraticCurveTo(CX - 0.24, 0.48, CX - 0.2, 0.66); }, LW * 1.1, 'rgba(255,240,220,0.45)'); for (let i = 0; i < 9; i++) strokeOnly(g, g => { g.moveTo(CX - 0.18 + i * 0.07, 0.33 + i * 0.01); g.quadraticCurveTo(CX - 0.05 + i * 0.07, 0.4, CX + i * 0.07, 0.62); }, LW * 0.5, 'rgba(255,255,255,0.25)'); g.fillStyle = 'rgba(255,255,255,0.22)'; P(g, g => g.ellipse(CX + 0.12, 0.42, 0.18, 0.05, -0.2, 0, TAU)); g.fill(); }
  if (st === 'receding' || st === 'bald') {
    const top = st === 'bald' ? (g => { g.moveTo(CX - 0.56, 0.94); g.bezierCurveTo(CX - 0.62, 0.48, CX - 0.34, 0.25, CX, 0.25); g.bezierCurveTo(CX + 0.34, 0.25, CX + 0.62, 0.48, CX + 0.56, 0.94); g.bezierCurveTo(CX + 0.42, 0.78, CX - 0.42, 0.78, CX - 0.56, 0.94); g.closePath(); })
      : (g => { g.moveTo(CX - 0.56, 0.86); g.bezierCurveTo(CX - 0.56, 0.48, CX - 0.42, 0.3, CX - 0.24, 0.36); g.quadraticCurveTo(CX - 0.08, 0.5, CX, 0.48); g.quadraticCurveTo(CX + 0.08, 0.5, CX + 0.24, 0.36); g.bezierCurveTo(CX + 0.42, 0.3, CX + 0.56, 0.48, CX + 0.56, 0.86); g.lineTo(CX - 0.56, 0.86); g.closePath(); });
    fillStroke(g, top, skin, 0); clipTo(g, top, () => { g.fillStyle = c.skinShade; g.fillRect(CX + 0.25, 0.2, 0.5, 0.8); g.fillStyle = 'rgba(255,245,230,0.35)'; P(g, g => g.ellipse(CX - 0.12, 0.45, 0.14, 0.07, -0.3, 0, TAU)); g.fill(); });
    strokeOnly(g, g => { if (st === 'bald') { g.moveTo(CX - 0.55, 0.92); g.bezierCurveTo(CX - 0.6, 0.48, CX - 0.32, 0.27, CX, 0.27); g.bezierCurveTo(CX + 0.32, 0.27, CX + 0.6, 0.48, CX + 0.55, 0.92); } else { g.moveTo(CX - 0.52, 0.74); g.bezierCurveTo(CX - 0.52, 0.48, CX - 0.42, 0.34, CX - 0.24, 0.38); g.quadraticCurveTo(CX - 0.08, 0.5, CX, 0.48); g.quadraticCurveTo(CX + 0.08, 0.5, CX + 0.24, 0.38); g.bezierCurveTo(CX + 0.42, 0.34, CX + 0.52, 0.48, CX + 0.52, 0.74); } }, LW * 0.8);
  }
  if (st === 'curly') { const R = rng(19); for (let i = 0; i < 46; i++) { const a = Math.PI * (0.05 + 0.9 * i / 45), x = CX - Math.cos(a) * 0.58, y = 0.95 - Math.sin(a) * 0.66; fillStroke(g, g => g.arc(x, y, 0.06 + R() * 0.02, 0, TAU), c.hairCol, LW * 0.7); }
    for (let i = 0; i < 30; i++) { const x = CX - 0.45 + R() * 0.9, y = 0.35 + R() * 0.3; strokeOnly(g, g => g.arc(x, y, 0.025, 0, 5), LW * 0.5, 'rgba(255,255,255,0.22)'); } }
}
// ---------- FACE DNA gate ----------
// The features a viewer actually notices. Two faces read as "the same person type" when they share most of these.
export const FACE_DNA_KEYS = ['face', 'eyeStyle', 'noseStyle', 'browStyle', 'lipStyle', 'hairLook', 'facialHair', 'marks', 'build'];
export function faceDNA(c) {
  const hairLook = c.hair === 'male' ? (c.hairStyle || 'neat') + (c.hairFront ? '+front' : '') : (c.hair || '-') + ':' + (c.veil ? 'veil' : '');
  return { face: c.face || 'oval', eyeStyle: c.eyeStyle || 'almond', noseStyle: c.noseStyle || 'straight', browStyle: c.browStyle || 'soft', lipStyle: c.lipStyle || 'medium',
    hairLook, facialHair: (c.beard || '') + '/' + (c.mustache ? (c.mustacheStyle || 'std') : ''), marks: (c.marks || []).map(m => m.split(':')[0]).sort().join(',') || '-', build: c.build || (c.child ? 'child' : c.old ? 'old' : 'toon') };
}
export const dnaDiff = (a, b) => FACE_DNA_KEYS.filter(k => a[k] !== b[k]).length;
// keys = the NEW story's cast. Each must differ in >= minDiff features from every other character ever made (old stories included)
// and from the other new characters. Variants of one person (ghost form, veil, young) are skipped via c.variantOf / name prefix.
export function faceQC(keys, minDiff = 4) {
  const out = [], base = n => (CAST[n].variantOf || n);
  for (const k of keys) { const a = faceDNA(CAST[k]);
    for (const o of Object.keys(CAST)) { if (o === k || base(o) === base(k) || o.startsWith(k) || k.startsWith(o)) continue; if (CAST[o].ghost && !keys.includes(o)) continue;
      const d = dnaDiff(a, faceDNA(CAST[o])); if (d < minDiff) out.push(`QC FAIL: FACE: ${k} looks like ${o} (only ${d} of ${FACE_DNA_KEYS.length} face features differ, need ${minDiff}) - change eyeStyle/noseStyle/browStyle/lipStyle/face/hairStyle/beard/marks`); } }
  return out;
}

for (const [k, f] of Object.entries(BENGAL_FACES)) Object.assign(CAST[k], f);
// OLD CASTS get the face kit too (user, 7 Dec 2026: 'sab improve karo') - picked by src/facesearch.js so every character differs from
// every other in >= 4 of 9 face features (faceQC). Variants (chhotuFake, shantiVeil, aanchari...) inherit from their base before this runs.
const OLD_FACES = {'tara': {'face': 'heart', 'eyeStyle': 'almond', 'noseStyle': 'straight', 'browStyle': 'arched', 'lipStyle': 'full', 'marks': ['chinCleft']}, 'aama': {'face': 'square', 'eyeStyle': 'narrow', 'noseStyle': 'straight', 'browStyle': 'straight', 'lipStyle': 'thin', 'marks': ['bags']}, 'sunanda': {'face': 'square', 'eyeStyle': 'almond', 'noseStyle': 'sharp', 'browStyle': 'thin', 'lipStyle': 'medium', 'marks': ['mole:0.25:1.4']}, 'bhuvan': {'face': 'round', 'eyeStyle': 'hooded', 'noseStyle': 'sharp', 'browStyle': 'thin', 'lipStyle': 'medium', 'marks': ['chinCleft']}, 'dhan': {'face': 'diamond', 'eyeStyle': 'upturned', 'noseStyle': 'broad', 'browStyle': 'bushy', 'lipStyle': 'wide', 'marks': ['bags']}, 'pooja': {'face': 'diamond', 'eyeStyle': 'almond', 'noseStyle': 'broad', 'browStyle': 'thin', 'lipStyle': 'full', 'marks': ['cheekbones']}, 'kamla': {'face': 'heart', 'eyeStyle': 'narrow', 'noseStyle': 'sharp', 'browStyle': 'angled', 'lipStyle': 'wide', 'marks': ['cheekbones', 'folds']}, 'gauri': {'face': 'round', 'eyeStyle': 'narrow', 'noseStyle': 'bulb', 'browStyle': 'angled', 'lipStyle': 'small', 'marks': ['cheekbones', 'mole:-0.2:1.7']}, 'dadi': {'face': 'oval', 'eyeStyle': 'droopy', 'noseStyle': 'hook', 'browStyle': 'thick', 'lipStyle': 'small', 'marks': ['folds']}, 'maa': {'face': 'long', 'eyeStyle': 'droopy', 'noseStyle': 'bulb', 'browStyle': 'soft', 'lipStyle': 'wide', 'marks': ['mole:0.25:1.4']}, 'meena': {'face': 'long', 'eyeStyle': 'round', 'noseStyle': 'bulb', 'browStyle': 'arched', 'lipStyle': 'thin', 'marks': ['chinCleft']}, 'raju': {'face': 'heart', 'eyeStyle': 'upturned', 'noseStyle': 'straight', 'browStyle': 'straight', 'lipStyle': 'medium', 'marks': ['cheekbones', 'mole:-0.2:1.7']}, 'vikram': {'face': 'square', 'eyeStyle': 'droopy', 'noseStyle': 'hook', 'browStyle': 'angled', 'lipStyle': 'wide', 'marks': ['cheekbones', 'mole:-0.2:1.7']}, 'mohan': {'face': 'long', 'eyeStyle': 'narrow', 'noseStyle': 'button', 'browStyle': 'thick', 'lipStyle': 'small', 'marks': ['cheekbones', 'mole:-0.2:1.7']}, 'bansi': {'face': 'heart', 'eyeStyle': 'almond', 'noseStyle': 'sharp', 'browStyle': 'angled', 'lipStyle': 'thin', 'marks': ['bags']}, 'ramu': {'face': 'long', 'eyeStyle': 'hooded', 'noseStyle': 'straight', 'browStyle': 'arched', 'lipStyle': 'full', 'marks': ['bags', 'mole:0.22:1.7']}, 'chhotu': {'face': 'square', 'eyeStyle': 'hooded', 'noseStyle': 'button', 'browStyle': 'soft', 'lipStyle': 'thin', 'marks': ['mole:0.2:1.6']}, 'bittu': {'face': 'square', 'eyeStyle': 'upturned', 'noseStyle': 'sharp', 'browStyle': 'thin', 'lipStyle': 'full', 'marks': ['dimple']}, 'bhola': {'face': 'long', 'eyeStyle': 'round', 'noseStyle': 'bulb', 'browStyle': 'straight', 'lipStyle': 'medium', 'marks': ['cheekbones']}};
for (const [k, f] of Object.entries(OLD_FACES)) for (const o of Object.keys(CAST)) if (o === k || o.startsWith(k)) Object.assign(CAST[o], f);
Object.assign(CAST.munni, { face: 'heart', eyeStyle: 'round', eyeS: 1.12, noseStyle: 'soft', browStyle: 'arched', lipStyle: 'small', marks: ['dimple'] }); // new girl: own face (faceQC) // variants (chhotuFake, shantiVeil, sunandaAanchari...) keep the SAME face as their person

// ---------- Kerala village cast (Yakshi short: Karthik, Ammachi, Neeli) ----------
function keralaBun(g, c, back) {
  if (back) {
    fillStroke(g, g => g.ellipse(CX + 0.04, 1.85, 0.34, 0.26, 0, 0, TAU), c.hairCol, LW * 0.9);
    return;
  }
  const hp = g => { g.moveTo(CX - 0.56, 1.18); g.bezierCurveTo(CX - 0.6, 0.5, CX - 0.3, 0.32, CX, 0.32); g.bezierCurveTo(CX + 0.3, 0.32, CX + 0.6, 0.5, CX + 0.56, 1.18);
    g.lineTo(CX + 0.5, 1.06); g.bezierCurveTo(CX + 0.44, 0.68, CX + 0.2, 0.62, CX, 0.64); g.bezierCurveTo(CX - 0.2, 0.62, CX - 0.44, 0.68, CX - 0.5, 1.06); g.closePath(); };
  fillStroke(g, hp, c.hairCol, LW);
  clipTo(g, hp, () => {
    for (let i = -8; i <= 8; i++) strokeOnly(g, g => { g.moveTo(CX + i * 0.015, 0.62); g.quadraticCurveTo(CX + i * 0.05, 0.36, CX + i * 0.06, 1.12); }, LW * 0.4, 'rgba(60,60,60,0.4)');
    strokeOnly(g, g => { g.moveTo(CX, 0.32); g.lineTo(CX, 0.64); }, LW * 0.7, 'rgba(20,15,12,0.5)');
  });
}
function keralaLong(g, c, back) {
  if (back) {
    const bh = g => { g.moveTo(CX - 0.62, 1.1); g.bezierCurveTo(CX - 0.78, 1.8, CX - 0.86, 2.7, CX - 0.84, 3.6); g.lineTo(CX + 0.84, 3.6); g.bezierCurveTo(CX + 0.86, 2.7, CX + 0.78, 1.8, CX + 0.62, 1.1); g.closePath(); };
    fillStroke(g, bh, c.hairCol, LW);
    clipTo(g, bh, () => { for (let i = -9; i <= 9; i++) strokeOnly(g, g => { g.moveTo(CX + i * 0.08, 1.1); g.quadraticCurveTo(CX + i * 0.09, 2.3, CX + i * 0.085, 3.6); }, LW * 0.4, 'rgba(255,255,255,0.12)'); });
    return;
  }
  const hp = g => { g.moveTo(CX - 0.58, 1.24); g.bezierCurveTo(CX - 0.62, 0.52, CX - 0.32, 0.3, CX, 0.3); g.bezierCurveTo(CX + 0.32, 0.3, CX + 0.62, 0.52, CX + 0.58, 1.24);
    g.lineTo(CX + 0.51, 1.1); g.bezierCurveTo(CX + 0.45, 0.72, CX + 0.2, 0.62, CX, 0.66); g.bezierCurveTo(CX - 0.2, 0.62, CX - 0.45, 0.72, CX - 0.51, 1.1); g.closePath(); };
  fillStroke(g, hp, c.hairCol, LW);
  clipTo(g, hp, () => {
    for (let i = -8; i <= 8; i++) strokeOnly(g, g => { g.moveTo(CX + i * 0.015, 0.64); g.quadraticCurveTo(CX + i * 0.05, 0.36, CX + i * 0.065, 1.14); }, LW * 0.4, 'rgba(255,255,255,0.16)');
    strokeOnly(g, g => { g.moveTo(CX, 0.32); g.lineTo(CX, 0.66); }, LW * 0.8, 'rgba(240,210,190,0.45)');
  });
  for (const [fx, fy] of [[CX - 0.54, 0.94], [CX - 0.58, 1.06], [CX - 0.52, 1.18]]) {
    for (let k = 0; k < 5; k++) { const a = k * TAU / 5; fillStroke(g, g => g.arc(fx + Math.cos(a) * 0.032, fy + Math.sin(a) * 0.032, 0.022, 0, TAU), '#f8f6ee', LW * 0.35); }
    fillStroke(g, g => g.arc(fx, fy, 0.015, 0, TAU), '#e2d28a', 0);
  }
}
function thorthuShoulder(g, c) {
  const F = c.full === true, yEnd = F ? 4.85 : 4.45;
  // Folded cleanly inside the shirt shoulder slope (CX+0.78, zero sleeve-cap overlap notch!)
  const band = g => { g.moveTo(CX + 0.21, 2.24); g.bezierCurveTo(CX + 0.44, 2.24, CX + 0.68, 2.34, CX + 0.78, 2.50); g.bezierCurveTo(CX + 0.72, 3.0, CX + 0.68, 3.6, CX + 0.68, yEnd); g.lineTo(CX + 0.34, yEnd); g.bezierCurveTo(CX + 0.34, 3.6, CX + 0.38, 2.9, CX + 0.21, 2.24); g.closePath(); };
  fillStroke(g, band, c.gam || '#f4f0e4', LW);
  clipTo(g, band, () => {
    g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(CX + 0.58, 2.1, 0.5, yEnd);
    strokeOnly(g, g => { g.moveTo(CX + 0.34, yEnd - 0.16); g.lineTo(CX + 0.72, yEnd - 0.16); }, 0.04, c.gamStripe || '#b82a2a');
    strokeOnly(g, g => { g.moveTo(CX + 0.34, yEnd - 0.09); g.lineTo(CX + 0.72, yEnd - 0.09); }, 0.02, '#c99632');
  });
  strokeOnly(g, band, LW);
  for (let i = 0; i < 8; i++) strokeOnly(g, g => { const x = CX + 0.36 + i * 0.048; g.moveTo(x, yEnd); g.lineTo(x + 0.004, yEnd + 0.08); }, LW * 0.7, '#e8e0cf');
}
function keralaManShirt(g, c) { halfShirt(g, c); thorthuShoulder(g, c); }
const ammachiMark = (g, c) => {
  strokeOnly(g, g => { g.moveTo(CX - 0.14, 0.96); g.quadraticCurveTo(CX, 0.94, CX + 0.14, 0.96); }, LW * 1.1, 'rgba(242,234,210,0.85)');
  fillStroke(g, g => g.arc(CX, 1.03, 0.024, 0, TAU), '#c48638', 0);
};
Object.assign(CAST, {
  karthik: {
    name: 'karthik', build: 'slim', young: true, skin: '#9d6844', skinShade: '#7a4d30', skinDeep: '#54321c', hatch: 'rgba(65,30,15,0.34)',
    hairCol: '#14100d', hair: 'male', hairStyle: 'curly', mustache: '#14100d', mustacheStyle: 'thick', beard: 'stubble',
    face: 'square', eyeStyle: 'almond', noseStyle: 'hook', browStyle: 'thick', lipStyle: 'full', marks: ['dimple', 'mole:-0.2:1.6'],
    faceW: 1.02, jaw: 1.02, browT: 0.058, cloth: '#7fa89b', clothShade: '#5c8276', gam: '#f4f0e4', gamStripe: '#b82a2a', gamShoulder: true, thorthu: true,
    clothes: keralaManShirt, sleeve: '#7fa89b', lip: '#764030', lipD: '#542a1e',
  },
  ammachi: {
    name: 'ammachi', build: 'old', soft: true, old: true, age: true, skin: '#9f6c48', skinShade: '#7d5034', skinDeep: '#563420', hatch: 'rgba(60,30,15,0.38)',
    hairCol: '#d2cec6', hair: 'keralaBun', odhni: '#f5efe0', odhniBorder: '#b88628', blouse: '#3a5e44', drape: 'nivi', borderW: 0.1, modest: true,
    face: 'round', eyeStyle: 'hooded', noseStyle: 'broad', browStyle: 'soft', lipStyle: 'thin', marks: ['folds', 'bags'],
    studs: true, goldJ: '#d8aa4a', bindi: false, earrings: false, noseRing: false, necklace: false,
    jaw: 0.92, faceW: 1.0, mouthW: 0.13, lip: '#7a4a3a', lipD: '#583024', browT: 0.032, browCol: '#c6c0b6',
    clothes: blouseSaree, blush: 'rgba(180,80,60,0.12)', bangles: ['#d8aa4a'], faceFx: ammachiMark,
  },
  neeli: {
    name: 'neeli', build: 'slim', young: true, soft: true, skin: '#c49674', skinShade: '#9e7050', skinDeep: '#744b32', hatch: 'rgba(80,40,20,0.28)',
    hairCol: '#121014', hair: 'keralaLong', odhni: '#f7f3e8', odhniBorder: '#c99632', blouse: '#5a1624', drape: 'nivi', borderW: 0.13, modest: true,
    face: 'heart', eyeStyle: 'upturned', noseStyle: 'sharp', browStyle: 'arched', lipStyle: 'thin', marks: ['mole:0.18:1.85'],
    lashes: true, kohl: true, bindi: true, bindiR: 0.028, earrings: true, necklace: true, goldJ: '#d8aa4a',
    jaw: 0.88, faceW: 0.94, mouthW: 0.12, lip: '#9a363e', lipD: '#6a1c24', browT: 0.03,
    clothes: blouseSaree, blush: 'rgba(200,85,80,0.16)', bangles: ['#d8aa4a', '#5a1624'],
  },
});
CAST.neeliGhost = {
  ...CAST.neeli, name: 'neeliGhost', variantOf: 'neeli', ghost: true, wet: false,
  skin: '#b8c0c4', skinShade: '#889298', skinDeep: '#525c62', hatch: 'rgba(20,25,35,0.38)',
  iris: '#0b0b10', iris2: '#1a1a22', bigPupil: true, lip: '#6a1c28', lipD: '#3c0e16', blush: 'rgba(0,0,0,0)',
};

// ---------- Konkan village cast (Peepal Wali Baraat: Omkar, Aaji, Gopu, Munjya + Bazaar Extras) ----------
function munjyaHair(g, c, back) {
  if (!back) {
    // subtle Konkan shaved-scalp stubble rim + protruding back shendi firmly seated ON crown (y=0.52)
    strokeOnly(g, g => { g.moveTo(CX - 0.50, 0.72); g.quadraticCurveTo(CX, 0.48, CX + 0.50, 0.72); }, LW * 0.55, 'rgba(30,25,22,0.45)');
    const tf = g => { g.moveTo(CX - 0.09, 0.54); g.bezierCurveTo(CX - 0.18, 0.24, CX - 0.05, 0.04, CX + 0.14, 0.14); g.bezierCurveTo(CX + 0.18, 0.24, CX + 0.08, 0.40, CX + 0.08, 0.54); g.closePath(); };
    fillStroke(g, tf, c.hairCol, LW * 0.9);
    strokeOnly(g, g => { g.moveTo(CX - 0.06, 0.48); g.lineTo(CX + 0.06, 0.48); }, LW * 1.2, '#c82424');
    return;
  }
  const tuft = g => { g.moveTo(CX - 0.08, 0.52); g.bezierCurveTo(CX - 0.18, 0.22, CX - 0.04, 0.02, CX + 0.14, 0.12); g.bezierCurveTo(CX + 0.22, 0.22, CX + 0.10, 0.40, CX + 0.08, 0.52); g.closePath(); };
  fillStroke(g, tuft, c.hairCol, LW);
  strokeOnly(g, g => { g.moveTo(CX - 0.06, 0.48); g.lineTo(CX + 0.07, 0.48); }, LW * 1.3, '#c82424');
}
function omkarClothes(g, c) {
  halfShirt(g, c);
  const F = c.full === true, bot = F ? 5.15 : 4.45;
  // Festive maroon Nehru jacket / bandi over cream half-kurta
  for (const s of [-1, 1]) {
    const p = g => {
      g.moveTo(CX + s * 0.26, 2.26); g.lineTo(CX + s * 0.76, 2.46); g.lineTo(CX + s * 0.78, bot);
      g.lineTo(CX + s * 0.10, bot); g.lineTo(CX + s * 0.12, 2.55); g.closePath();
    };
    fillStroke(g, p, c.vest || '#6d2028', LW);
    clipTo(g, p, () => {
      if (s > 0) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(CX + 0.44, 2.2, 0.6, 3.2); }
      for (const y of [2.9, 3.45, 4.0, 4.55]) if (y < bot - 0.12 && s < 0) fillStroke(g, g => g.arc(CX - 0.18, y, 0.032, 0, TAU), '#e2b852', LW * 0.4);
    });
  }
}
function munjyaClothes(g, c) {
  halfShirt(g, c);
  const F = c.full === true, y2 = F ? 5.05 : 4.42;
  // Sacred white Konkan janve cord diagonally across left shoulder to right waist
  strokeOnly(g, g => { g.moveTo(CX - 0.34, 2.34); g.quadraticCurveTo(CX + 0.15, 3.5, CX + 0.68, y2); }, LW * 1.9, '#f8f4ea');
  strokeOnly(g, g => { g.moveTo(CX - 0.34, 2.34); g.quadraticCurveTo(CX + 0.15, 3.5, CX + 0.68, y2); }, LW * 0.55, 'rgba(30,22,18,0.45)');
}
const omkarMark = g => {
  fillStroke(g, g => g.roundRect(CX - 0.018, 0.80, 0.036, 0.20, 0.014), '#c82020', 0);
};
const aajiMark = g => {
  // Traditional Konkani chandrakor crescent bindi
  fillStroke(g, g => { g.moveTo(CX - 0.055, 0.96); g.quadraticCurveTo(CX, 1.04, CX + 0.055, 0.96); g.quadraticCurveTo(CX, 1.00, CX - 0.055, 0.96); g.closePath(); }, '#b81e24', LW * 0.25);
};
const gopuMark = g => {
  fillStroke(g, g => g.arc(CX, 0.98, 0.032, 0, TAU), '#d84e1c', 0);
};
Object.assign(CAST, {
  omkar: {
    name: 'omkar', build: 'slim', young: true, skin: '#c48d66', skinShade: '#9a6846', skinDeep: '#6a4128', hatch: 'rgba(70,35,18,0.32)',
    hairCol: '#14100e', hair: 'male', hairStyle: 'sidepart', mustache: '#14100e', mustacheStyle: 'handlebar',
    face: 'diamond', eyeStyle: 'upturned', noseStyle: 'sharp', browStyle: 'angled', lipStyle: 'full', marks: ['dimple'],
    faceW: 1.0, jaw: 0.96, browT: 0.048, cloth: '#efe8d6', clothShade: '#d2c7ae', vest: '#6d2028', sleeve: '#efe8d6',
    clothes: omkarClothes, lip: '#7c4234', lipD: '#56291e', faceFx: omkarMark,
  },
  aaji: {
    name: 'aaji', build: 'old', soft: true, old: true, age: true, skin: '#966544', skinShade: '#75492e', skinDeep: '#502e1a', hatch: 'rgba(55,28,15,0.38)',
    hairCol: '#a8a29a', hair: 'keralaBun', odhni: '#3e3058', odhniBorder: '#b83244', blouse: '#782230', drape: 'nivi', borderW: 0.12, modest: true, skirt: '#402e54',
    face: 'oval', eyeStyle: 'narrow', noseStyle: 'button', browStyle: 'arched', lipStyle: 'thin', marks: ['folds', 'bags'],
    studs: true, goldJ: '#e0b044', bindi: false, earrings: false, necklace: true,
    jaw: 0.90, faceW: 0.96, mouthW: 0.125, lip: '#7a4638', lipD: '#562c20', browT: 0.030, browCol: '#9a948c',
    clothes: blouseSaree, blush: 'rgba(180,80,60,0.12)', bangles: ['#2f6e3e', '#e0b044'], faceFx: aajiMark,
  },
  gopu: {
    name: 'gopu', child: true, build: 'child', young: true, soft: true, skin: '#a8724e', skinShade: '#845435', skinDeep: '#58341c', hatch: 'rgba(65,30,15,0.28)',
    hairCol: '#161210', hair: 'male',
    face: 'heart', eyeStyle: 'round', eyeS: 1.15, noseStyle: 'button', browStyle: 'soft', lipStyle: 'small', marks: [],
    cloth: '#e28d2c', clothShade: '#bc6d1a', clothes: halfShirt, faceW: 1.04, jaw: 0.92, thread: false,
    lip: '#804536', lipD: '#562c20', blush: 'rgba(210,95,75,0.22)', faceFx: gopuMark,
  },
  munjya: {
    name: 'munjya', child: true, build: 'child', young: true, soft: true, ghost: true, wet: false,
    skin: '#b6c2cf', skinShade: '#8898ab', skinDeep: '#4d5d70', hatch: 'rgba(25,35,55,0.34)',
    hairCol: '#141216', hair: 'munjya',
    face: 'oval', eyeStyle: 'round', eyeS: 1.16, noseStyle: 'sharp', browStyle: 'arched', lipStyle: 'wide', marks: [],
    cloth: '#e8b64c', clothShade: '#c49232', clothes: munjyaClothes, faceW: 0.98, jaw: 0.90, thread: false,
    iris: '#161e2a', iris2: '#2d3f58', bigPupil: false, lip: '#566070', lipD: '#343c48', blush: 'rgba(110,140,180,0.14)',
  },
  vilkaka: {
    name: 'vilkaka', build: 'heavy', old: true, age: true, skin: '#8d5b3b', skinShade: '#6d4228', skinDeep: '#492a17', hatch: 'rgba(55,28,15,0.38)',
    hairCol: '#bcb6ac', hair: 'male', hairStyle: 'receding', mustache: '#bcb6ac', mustacheStyle: 'walrus', beard: 'short',
    face: 'round', eyeStyle: 'droopy', noseStyle: 'bulb', browStyle: 'bushy', lipStyle: 'medium', marks: ['folds'],
    cloth: '#f0ece0', clothShade: '#d2ccbc', sleeve: '#f0ece0', clothes: halfShirt, lip: '#6c3e30', lipD: '#4a261c',
  },
  vilbai: {
    name: 'vilbai', build: 'short', young: true, soft: true, skin: '#b47c56', skinShade: '#8c5c3c', skinDeep: '#603b24', hatch: 'rgba(65,30,15,0.30)',
    hairCol: '#161210', hair: 'keralaBun', odhni: '#2e724a', odhniBorder: '#dfa83c', blouse: '#b03238', drape: 'nivi', borderW: 0.11, modest: true, skirt: '#2e724a',
    face: 'square', eyeStyle: 'hooded', noseStyle: 'broad', browStyle: 'straight', lipStyle: 'full', marks: ['mole:-0.2:1.5'],
    bindi: true, studs: true, earrings: false, goldJ: '#e0b044', jaw: 0.94, faceW: 0.98, clothes: blouseSaree, bangles: ['#b03238', '#e0b044'],
  },
});

