// Front-facing vector busts in the flat cel-shaded + hatching look.
import * as THREE from 'three';
import { TAU, rng, canvasTex, plane } from './lib.js';

export const K = '#1b1210';      // ink
export let LW = 0.011;         // base line width (units)
export function setLW(v) { const o = LW; LW = v; return o; } // full-body sheets draw the same bust with thicker ink
const BW = 3.0, BH = 3.7, CX = 1.5; // bust canvas (units), head centre x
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
function faceHalf(c) {
  const j = c.jaw ?? 1, w = c.faceW ?? 1;
  return [[CX, 0.5], [CX + 0.3 * w, 0.5], [CX + 0.52 * w, 0.62], [CX + 0.53 * w, 0.9],
    [CX + 0.555 * w, 1.07], [CX + 0.565 * w, 1.25], [CX + 0.545 * w, 1.4],
    [CX + 0.51 * w * j, 1.62], [CX + 0.42 * w * j, 1.83], [CX + 0.22 * j, 1.98],
    [CX + 0.12, 2.04], [CX + 0.05, 2.05], [CX, 2.05]];
}
function facePath(c) {
  const R = faceHalf(c); const L = mirrorX(R).reverse();
  return g => { bez(g, R); // R ends at chin; continue with left side from chin to top
    for (let i = 1; i < L.length; i += 3) g.bezierCurveTo(L[i][0], L[i][1], L[i + 1][0], L[i + 1][1], L[i + 2][0], L[i + 2][1]); g.closePath(); };
}

// ---------- parts ----------
function drawBody(g, c) {
  const S = c.skin, SS = c.skinShade, SD = c.skinDeep;
  // neck
  const neck = g => { g.moveTo(CX - 0.25, 1.7); g.lineTo(CX - 0.27, 2.55); g.lineTo(CX + 0.27, 2.55); g.lineTo(CX + 0.25, 1.7); g.closePath(); };
  fillStroke(g, neck, S);
  clipTo(g, neck, () => {
    g.fillStyle = SS; P(g, g => { g.moveTo(CX - 0.3, 1.7); g.lineTo(CX + 0.3, 1.7); g.lineTo(CX + 0.3, 2.25); g.quadraticCurveTo(CX, 2.05, CX - 0.3, 2.2); g.closePath(); }); g.fill();
    g.fillStyle = SS; g.fillRect(CX + 0.08, 1.7, 0.3, 1.0);
    clipTo(g, g => { g.moveTo(CX - 0.3, 1.8); g.lineTo(CX + 0.3, 1.8); g.lineTo(CX + 0.3, 2.2); g.quadraticCurveTo(CX, 2.02, CX - 0.3, 2.16); g.closePath(); }, () => hatch(g, [CX - 0.3, 1.8, 0.62, 0.45], { angle: Math.PI / 2, gap: 0.024, lw: 0.0045, col: c.hatch, seed: 5 })); // hatch only in the under-chin shadow
    strokeOnly(g, g => { g.moveTo(CX - 0.05, 2.32); g.quadraticCurveTo(CX, 2.36, CX + 0.05, 2.32); }, LW * 0.5, SD);
    strokeOnly(g, g => { g.moveTo(CX - 0.12, 2.2); g.quadraticCurveTo(CX - 0.05, 2.4, CX - 0.08, 2.55); }, LW * 0.6, SD);
    strokeOnly(g, g => { g.moveTo(CX + 0.12, 2.2); g.quadraticCurveTo(CX + 0.05, 2.4, CX + 0.08, 2.55); }, LW * 0.6, SD);
  });
  // clothing
  c.clothes(g, c);
}
function drawEars(g, c) {
  for (const s of [-1, 1]) {
    const x = CX + s * 0.545 * (c.faceW ?? 1);
    const ear = g => { g.moveTo(x, 1.12); g.bezierCurveTo(x + s * 0.12, 1.05, x + s * 0.14, 1.32, x + s * 0.04, 1.45); g.lineTo(x - s * 0.02, 1.42); g.closePath(); };
    fillStroke(g, ear, s > 0 ? c.skinShade : c.skin);
    strokeOnly(g, g => { g.moveTo(x + s * 0.02, 1.16); g.bezierCurveTo(x + s * 0.09, 1.15, x + s * 0.09, 1.3, x + s * 0.03, 1.36); }, LW * 0.6, c.skinDeep);
    strokeOnly(g, g => { g.moveTo(x + s * 0.03, 1.22); g.quadraticCurveTo(x + s * 0.06, 1.26, x + s * 0.035, 1.31); }, LW * 0.5, c.skinDeep);
    g.fillStyle = 'rgba(80,30,20,0.25)'; P(g, g => g.ellipse(x + s * 0.045, 1.27, 0.018, 0.035, 0, 0, TAU)); g.fill();
  }
}
function drawFaceShading(g, c) {
  const f = facePath(c);
  clipTo(g, f, () => {
    // shadow side (viewer's right)
    g.fillStyle = c.skinShade;
    P(g, g => { g.moveTo(CX + 0.22, 0.4); g.bezierCurveTo(CX + 0.36, 0.9, CX + 0.36, 1.3, CX + 0.3, 1.55); g.bezierCurveTo(CX + 0.24, 1.8, CX + 0.12, 1.98, CX - 0.05, 2.1); g.lineTo(CX + 0.8, 2.2); g.lineTo(CX + 0.8, 0.4); g.closePath(); }); g.fill();
    // fine horizontal line hatching inside the shadow + cheek/jaw bands (reference look)
    const shp = g => { g.moveTo(CX + 0.22, 0.4); g.bezierCurveTo(CX + 0.36, 0.9, CX + 0.36, 1.3, CX + 0.3, 1.55); g.bezierCurveTo(CX + 0.24, 1.8, CX + 0.12, 1.98, CX - 0.05, 2.1); g.lineTo(CX + 0.8, 2.2); g.lineTo(CX + 0.8, 0.4); g.closePath(); };
    clipTo(g, shp, () => hatch(g, [CX + 0.1, 1.0, 0.7, 1.2], { angle: Math.PI / 2, gap: 0.026, lw: 0.0045, col: c.hatch, seed: 9 }));
    if (!c.soft && !c.young) clipTo(g, g => g.ellipse(CX - 0.36, 1.85, 0.16, 0.12, 0, 0, TAU), () => hatch(g, [CX - 0.6, 1.7, 0.45, 0.35], { angle: Math.PI / 2, gap: 0.026, lw: 0.004, col: c.hatch, seed: 2 }));
    clipTo(g, g => g.ellipse(CX + 0.05, 0.62, 0.45, 0.12, 0, 0, TAU), () => hatch(g, [CX - 0.4, 0.5, 0.9, 0.25], { angle: Math.PI / 2, gap: 0.026, lw: 0.0035, col: c.hatch, seed: 6 }));
    // cheekbone + jaw construction lines
    for (const s of [-1, 1]) {
      if (!c.soft && !c.young) strokeOnly(g, g => { g.moveTo(CX + s * 0.36, 1.36); g.quadraticCurveTo(CX + s * 0.46, 1.44, CX + s * 0.47, 1.6); }, LW * 0.5, c.skinDeep);
      if (!c.soft && !c.young) strokeOnly(g, g => { g.moveTo(CX + s * 0.42, 1.72); g.quadraticCurveTo(CX + s * 0.36, 1.86, CX + s * 0.25, 1.94); }, LW * 0.45, c.skinDeep);
    }
    // chin dimple line
    strokeOnly(g, g => { g.moveTo(CX - 0.07, 1.93); g.quadraticCurveTo(CX, 1.955, CX + 0.07, 1.93); }, LW * 0.55, c.skinDeep);
    // under-chin left soft shadow
    g.fillStyle = c.skinShade; P(g, g => { g.moveTo(CX - 0.45, 1.75); g.quadraticCurveTo(CX - 0.3, 1.95, CX - 0.05, 2.06); g.lineTo(CX - 0.55, 2.1); g.closePath(); }); g.fill();
    // cheek blush
    g.fillStyle = c.blush || 'rgba(200,90,70,0.16)';
    for (const s of [-1, 1]) { P(g, g => g.ellipse(CX + s * 0.3, 1.5, 0.12, 0.07, 0, 0, TAU)); g.fill(); }
    // temple/forehead highlight
    g.fillStyle = 'rgba(255,240,220,0.10)'; P(g, g => g.ellipse(CX - 0.18, 0.85, 0.2, 0.12, -0.3, 0, TAU)); g.fill();
    if (c.young) for (const s of [-1, 1]) strokeOnly(g, g => { g.moveTo(CX + s * 0.12, 1.55); g.quadraticCurveTo(CX + s * 0.16, 1.6, CX + s * 0.17, 1.65); }, LW * 0.3, 'rgba(90,50,30,0.35)'); // young: only a faint short smile-crease
    else for (const s of [-1, 1]) strokeOnly(g, g => { g.moveTo(CX + s * 0.12, 1.52); g.quadraticCurveTo(CX + s * 0.21, 1.62, CX + s * 0.2, 1.74); }, LW * (c.soft ? 0.35 : 0.55), c.skinDeep);
    if (c.age) { // forehead + cheek lines
      for (let i = 0; i < 3; i++) strokeOnly(g, g => { g.moveTo(CX - 0.25, 0.82 + i * 0.05); g.quadraticCurveTo(CX, 0.78 + i * 0.05, CX + 0.25, 0.82 + i * 0.05); }, LW * 0.5, c.skinDeep);
      for (const s of [-1, 1]) strokeOnly(g, g => { g.moveTo(CX + s * 0.13, 1.5); g.quadraticCurveTo(CX + s * 0.22, 1.63, CX + s * 0.2, 1.76); }, LW * 0.6, c.skinDeep);
    }
    if (c.old) { // deeper wrinkles: under-eye bags, jowls, mouth brackets, more forehead lines
      for (const s of [-1, 1]) { strokeOnly(g, g => { g.moveTo(CX + s * 0.13, 1.4); g.quadraticCurveTo(CX + s * 0.25, 1.46, CX + s * 0.36, 1.38); }, LW * 0.5, c.skinDeep);
        strokeOnly(g, g => { g.moveTo(CX + s * 0.2, 1.78); g.quadraticCurveTo(CX + s * 0.24, 1.9, CX + s * 0.17, 1.98); }, LW * 0.5, c.skinDeep);
        strokeOnly(g, g => { g.moveTo(CX + s * 0.42, 1.6); g.quadraticCurveTo(CX + s * 0.4, 1.78, CX + s * 0.3, 1.9); }, LW * 0.5, c.skinDeep); }
      for (let i = 0; i < 2; i++) strokeOnly(g, g => { g.moveTo(CX - 0.3, 0.72 + i * 0.05); g.quadraticCurveTo(CX, 0.68 + i * 0.05, CX + 0.3, 0.72 + i * 0.05); }, LW * 0.45, c.skinDeep);
    }
    if (c.stubble) { const R = rng(4); g.fillStyle = 'rgba(30,20,15,0.25)'; for (let i = 0; i < 1400; i++) { const a = R() * TAU, r = R(); const x = CX + Math.cos(a) * 0.45 * r, y = 1.75 + Math.sin(a) * 0.25 * r; if (y > 1.6) g.fillRect(x, y, 0.006, 0.006); } for (let i = 0; i < 500; i++) { const x = CX + (R() - 0.5) * 0.4, y = 1.62 + R() * 0.08; g.fillRect(x, y, 0.005, 0.005); } }
  });
}
function eyeShape(ex, ey, s, open = 1, wide = 0) {
  const w = 0.15, top = (0.095 + wide * 0.05) * open, bot = (0.06 + wide * 0.04) * open;
  return g => { g.moveTo(ex - s * w, ey + 0.01); g.bezierCurveTo(ex - s * 0.06, ey - top, ex + s * 0.06, ey - top * 1.05, ex + s * w, ey - 0.01);
    g.bezierCurveTo(ex + s * 0.06, ey + bot, ex - s * 0.07, ey + bot, ex - s * w, ey + 0.01); g.closePath(); };
}
function drawEyes(g, c, e) {
  const wide = e.wide || 0, ey = 1.24;
  for (const s of [-1, 1]) {
    const ex = CX + s * 0.245;
    // socket / crease
    strokeOnly(g, g => { g.moveTo(ex - s * 0.12, ey - 0.08 - wide * 0.04); g.bezierCurveTo(ex - s * 0.05, ey - 0.16 - wide * 0.05, ex + s * 0.08, ey - 0.16 - wide * 0.05, ex + s * 0.15, ey - 0.07 - wide * 0.03); }, LW * 0.8, c.skinDeep);
    if (c.ghost) { // smudged dark sockets
      const gr = g.createRadialGradient(ex, ey, 0.05, ex, ey, 0.24); gr.addColorStop(0, 'rgba(12,12,18,0.95)'); gr.addColorStop(0.6, 'rgba(18,18,26,0.8)'); gr.addColorStop(1, 'rgba(30,30,40,0)');
      g.fillStyle = gr; P(g, g => g.ellipse(ex, ey + 0.01, 0.24, 0.18, 0, 0, TAU)); g.fill(); }
    else { g.fillStyle = 'rgba(70,35,25,0.18)'; P(g, g => g.ellipse(ex, ey - 0.06, 0.18, 0.08, 0, 0, TAU)); g.fill(); }
    if (e.closed) { strokeOnly(g, g => { g.moveTo(ex - s * 0.13, ey); g.quadraticCurveTo(ex, ey + 0.05, ex + s * 0.13, ey); }, LW * 1.6); continue; }
    const sh = eyeShape(ex, ey, s, 1, wide);
    fillStroke(g, sh, c.ghost ? '#d8dcdc' : '#f3ede4', 0);
    clipTo(g, sh, () => {
      const lx = (e.lookX || 0) * 0.056, ly = (e.lookY || 0) * 0.034;
      const ir = (c.ghost ? 0.03 : 0.074 - wide * 0.014);
      const ix = ex + lx, iy = ey + 0.005 + ly;
      const gr = g.createRadialGradient(ix - 0.01, iy - 0.015, 0, ix, iy, ir);
      gr.addColorStop(0, c.iris2 || '#9a6a3a'); gr.addColorStop(1, c.iris || '#4a2a14');
      if (c.ghost) { // pale eye with a thin ringed pupil
        g.strokeStyle = '#1a1a1e'; g.lineWidth = LW * 0.8; P(g, g => g.arc(ix, iy, 0.046, 0, TAU)); g.stroke();
        g.lineWidth = LW * 0.45; P(g, g => g.arc(ix, iy, 0.03, 0, TAU)); g.stroke();
        g.fillStyle = '#0a0a0c'; P(g, g => g.arc(ix, iy, 0.014, 0, TAU)); g.fill();
      } else { g.fillStyle = gr; P(g, g => g.arc(ix, iy, ir, 0, TAU)); g.fill(); }
      if (!c.ghost) {
        g.strokeStyle = 'rgba(30,15,5,0.35)'; g.lineWidth = LW * 0.3; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; P(g, g => { g.moveTo(ix + Math.cos(a) * ir * 0.45, iy + Math.sin(a) * ir * 0.45); g.lineTo(ix + Math.cos(a) * ir * 0.92, iy + Math.sin(a) * ir * 0.92); }); g.stroke(); }
        g.strokeStyle = 'rgba(20,10,5,0.9)'; g.lineWidth = LW * 0.9; P(g, g => g.arc(ix, iy, ir * 0.97, 0, TAU)); g.stroke();
        g.strokeStyle = 'rgba(20,10,5,0.8)'; g.lineWidth = LW * 0.5; P(g, g => g.arc(ix, iy, ir, 0, TAU)); g.stroke();
        g.fillStyle = '#120a06'; P(g, g => g.arc(ix, iy, ir * (wide > 0.8 ? 0.28 : 0.42), 0, TAU)); g.fill();
        g.fillStyle = '#fff'; P(g, g => g.arc(ix - ir * 0.35, iy - ir * 0.38, ir * 0.22, 0, TAU)); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.6)'; P(g, g => g.arc(ix + ir * 0.35, iy + ir * 0.35, ir * 0.1, 0, TAU)); g.fill();
      }
      // upper lid shadow
      g.fillStyle = 'rgba(60,30,20,0.28)'; P(g, g => g.ellipse(ex, ey - 0.09, 0.16, 0.05, 0, 0, TAU)); g.fill();
      if (e.lid) { g.fillStyle = c.skinShade; P(g, g => g.rect(ex - 0.15, ey - 0.15, 0.3, 0.1 + e.lid * 0.07)); g.fill(); strokeOnly(g, g => { g.moveTo(ex - 0.15, ey - 0.05 + e.lid * 0.07); g.lineTo(ex + 0.15, ey - 0.05 + e.lid * 0.07); }, LW * 1.2); }
    });
    // upper lid line (thick), lower lid (thin)
    const w = 0.15, top = 0.095 + wide * 0.05;
    strokeOnly(g, g => { g.moveTo(ex - s * w, ey + 0.01); g.bezierCurveTo(ex - s * 0.06, ey - top, ex + s * 0.06, ey - top * 1.05, ex + s * (w + 0.015), ey - 0.02); }, LW * 2.0);
    strokeOnly(g, g => { g.moveTo(ex + s * w, ey - 0.01); g.bezierCurveTo(ex + s * 0.06, ey + 0.055 + wide * 0.04, ex - s * 0.07, ey + 0.055 + wide * 0.04, ex - s * w, ey + 0.01); }, LW * 0.6);
    if (c.lashes) for (let i = 0; i < 4; i++) { const x = ex + s * (0.06 + i * 0.025), y = ey - top + 0.01 + i * 0.016; strokeOnly(g, g => { g.moveTo(x, y); g.lineTo(x + s * 0.035, y - 0.03); }, LW * 0.8); }
    if (c.kohl) strokeOnly(g, g => { g.moveTo(ex - s * 0.12, ey + 0.035); g.quadraticCurveTo(ex, ey + 0.07, ex + s * 0.14, ey + 0.0); }, LW * 1.1, '#2a1a14');
    if (!c.ghost) fillStroke(g, g => g.ellipse(ex - s * 0.135, ey + 0.012, 0.014, 0.01, 0, 0, TAU), 'rgba(200,110,100,0.7)', 0);
    if (!c.lashes && !c.ghost) strokeOnly(g, g => { g.moveTo(ex + s * (w - 0.005), ey - 0.015); g.lineTo(ex + s * (w + 0.035), ey - 0.035); }, LW * 0.9);
    if (!c.soft || e.bags || wide > 0.5) strokeOnly(g, g => { g.moveTo(ex - s * 0.09, ey + 0.095 + wide * 0.03); g.quadraticCurveTo(ex, ey + 0.13 + wide * 0.03, ex + s * 0.11, ey + 0.085 + wide * 0.03); }, LW * 0.5, c.skinDeep);
    if (c.age) strokeOnly(g, g => { g.moveTo(ex + s * 0.17, ey - 0.01); g.lineTo(ex + s * 0.22, ey - 0.03); g.moveTo(ex + s * 0.17, ey + 0.02); g.lineTo(ex + s * 0.22, ey + 0.03); }, LW * 0.4, c.skinDeep);
  }
}
function drawBrows(g, c, e) {
  const by0 = 1.06 - (e.browUp || 0) * 0.07;
  for (const s of [-1, 1]) {
    const ex = CX + s * 0.245; const by = by0 - (s > 0 ? (e.skew || 0) * 0.07 : 0) + (s < 0 ? (e.skew || 0) * 0.015 : 0);
    const inner = [ex - s * 0.13, by + 0.02 - (e.browIn || 0) * 0.08], outer = [ex + s * 0.17, by + 0.03 + (e.browIn || 0) * 0.025];
    const mid = [ex + s * 0.02, by - 0.035 - (e.browIn || 0) * 0.02];
    const th = c.browT ?? 0.045;
    const bc = c.browCol || c.hairCol;
    const shape = g => { g.moveTo(inner[0], inner[1] - th * 0.5); g.quadraticCurveTo(mid[0], mid[1] - th * 0.6, outer[0], outer[1]); g.quadraticCurveTo(mid[0], mid[1] + th * 0.25, inner[0], inner[1] + th * 0.5); g.closePath(); };
    g.globalAlpha = 0.85; fillStroke(g, shape, bc, 0); g.globalAlpha = 1;
    const R = rng(31 + s); const qx = (t, a, b, m) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * m + t * t * b;
    g.strokeStyle = bc; g.lineCap = 'round';
    for (let k = 0; k < 34; k++) { const t = k / 33, x = qx(t, inner[0], outer[0], mid[0]), y = qx(t, inner[1], outer[1], mid[1] - 0.005) + (R() - 0.5) * th * 0.5;
      const L = th * (1.1 - t * 0.5) * (0.8 + R() * 0.5); g.lineWidth = LW * (0.45 + R() * 0.35);
      P(g, g => { g.moveTo(x - s * L * 0.15, y + L * 0.45); g.lineTo(x + s * L * 0.55, y - L * 0.45); }); g.stroke(); }
    if (e.browIn > 0.4) strokeOnly(g, g => { g.moveTo(CX + s * 0.04, by - 0.06); g.quadraticCurveTo(CX + s * 0.06, by - 0.01, CX + s * 0.03, by + 0.04); }, LW * 0.5, c.skinDeep);
  }
  const fw = Math.max(e.browIn || 0, e.browUp || 0);
  if (fw > 0.4) for (let i = 0; i < 3; i++) strokeOnly(g, g => { const y = 0.82 + i * 0.055, w = 0.26 - i * 0.03; g.moveTo(CX - w, y + 0.02); g.bezierCurveTo(CX - w * 0.5, y - 0.02, CX - w * 0.2, y + 0.015, CX, y - 0.005); g.bezierCurveTo(CX + w * 0.2, y + 0.015, CX + w * 0.5, y - 0.02, CX + w, y + 0.02); }, LW * 0.5, c.skinDeep);
}
function drawNose(g, c) {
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
  const my = 1.75, w = c.mouthW ?? 0.15, lip = c.lip || '#8a4a3a', lipD = c.lipD || '#5a2a22';
  const m = e.mouth || 'neutral';
  for (const s of [-1, 1]) strokeOnly(g, g => { g.moveTo(CX + s * 0.025, my - 0.13); g.lineTo(CX + s * 0.03, my - 0.05); }, LW * 0.4, c.skinDeep);
  if (m === 'neutral' || m === 'tight') {
    for (const s of [-1, 1]) strokeOnly(g, g => { g.moveTo(CX + s * w * 1.0, my - 0.015); g.quadraticCurveTo(CX + s * w * 1.12, my + 0.005, CX + s * w * 1.05, my + 0.03); }, LW * 0.45, c.skinDeep);
    fillStroke(g, g => { g.moveTo(CX - w, my); g.quadraticCurveTo(CX - w * 0.5, my - 0.045, CX, my - 0.02); g.quadraticCurveTo(CX + w * 0.5, my - 0.045, CX + w, my); g.quadraticCurveTo(CX, my + 0.01, CX - w, my); }, lipD, LW * 0.4);
    fillStroke(g, g => { g.moveTo(CX - w * 0.9, my + 0.005); g.quadraticCurveTo(CX, my + (m === 'tight' ? 0.035 : 0.07), CX + w * 0.9, my + 0.005); g.quadraticCurveTo(CX, my + 0.015, CX - w * 0.9, my + 0.005); }, lip, LW * 0.4);
    strokeOnly(g, g => { g.moveTo(CX - w * 1.05, my + 0.005); g.quadraticCurveTo(CX, my + 0.02, CX + w * 1.05, my + 0.005); }, LW * 0.9);
    g.fillStyle = 'rgba(255,230,220,0.38)'; P(g, g => g.ellipse(CX - 0.025, my + 0.04, 0.045, 0.011, 0, 0, TAU)); g.fill();
    g.fillStyle = 'rgba(255,230,220,0.25)'; P(g, g => g.ellipse(CX - 0.05, my - 0.025, 0.025, 0.007, 0, 0, TAU)); g.fill();
    strokeOnly(g, g => { g.moveTo(CX - 0.05, my + 0.1); g.quadraticCurveTo(CX, my + 0.115, CX + 0.05, my + 0.1); }, LW * 0.45, c.skinDeep);
  } else if (m === 'open' || m === 'scream' || m === 'call') {
    const h = m === 'scream' ? 0.17 : (m === 'call' ? 0.11 : 0.075), ww = m === 'scream' ? w * 0.85 : w * 0.8;
    const mo = g => { g.moveTo(CX - ww, my); g.bezierCurveTo(CX - ww * 0.6, my - 0.04, CX + ww * 0.6, my - 0.04, CX + ww, my); g.bezierCurveTo(CX + ww * 0.8, my + h, CX - ww * 0.8, my + h, CX - ww, my); };
    fillStroke(g, mo, '#2a0e0c', LW);
    clipTo(g, mo, () => { g.fillStyle = '#efe6dc'; g.fillRect(CX - ww, my - 0.05, ww * 2, 0.05 + 0.025); g.fillStyle = '#9a3a3a'; P(g, g => g.ellipse(CX, my + h, ww * 0.6, h * 0.35, 0, 0, TAU)); g.fill(); });
    fillStroke(g, g => { g.moveTo(CX - ww * 1.05, my); g.bezierCurveTo(CX - ww * 0.6, my - 0.07, CX + ww * 0.6, my - 0.07, CX + ww * 1.05, my); g.bezierCurveTo(CX + ww * 0.6, my - 0.035, CX - ww * 0.6, my - 0.035, CX - ww * 1.05, my); }, lipD, LW * 0.4);
    fillStroke(g, g => { g.moveTo(CX - ww * 0.9, my + h * 0.75); g.bezierCurveTo(CX - ww * 0.5, my + h + 0.045, CX + ww * 0.5, my + h + 0.045, CX + ww * 0.9, my + h * 0.75); g.bezierCurveTo(CX + ww * 0.5, my + h + 0.005, CX - ww * 0.5, my + h + 0.005, CX - ww * 0.9, my + h * 0.75); }, lip, LW * 0.4);
    g.fillStyle = 'rgba(255,230,220,0.35)'; P(g, g => g.ellipse(CX - 0.02, my + h + 0.025, 0.04, 0.009, 0, 0, TAU)); g.fill();
    strokeOnly(g, g => { g.moveTo(CX - 0.05, my + h + 0.09); g.quadraticCurveTo(CX, my + h + 0.105, CX + 0.05, my + h + 0.09); }, LW * 0.45, c.skinDeep);
  } else if (m === 'O') { // round 'oh' shape (lip sync + surprise)
    const ww = w * 0.48, h = 0.11; const mo = g => g.ellipse(CX, my + 0.035, ww, h * 0.62, 0, 0, TAU);
    fillStroke(g, mo, '#2a0e0c', LW); clipTo(g, mo, () => { g.fillStyle = '#9a3a3a'; P(g, g => g.ellipse(CX, my + 0.1, ww * 0.7, 0.03, 0, 0, TAU)); g.fill(); });
    strokeOnly(g, mo, LW * 2.2, lip); strokeOnly(g, g => g.ellipse(CX, my + 0.035, ww + 0.012, h * 0.62 + 0.012, 0, 0, TAU), LW * 0.5);
    strokeOnly(g, g => { g.moveTo(CX - 0.05, my + 0.16); g.quadraticCurveTo(CX, my + 0.175, CX + 0.05, my + 0.16); }, LW * 0.45, c.skinDeep);
  } else if (m === 'grit') { // clenched teeth (fear, strain)
    const ww = w * 1.02, h = 0.05; const mo = g => { g.moveTo(CX - ww, my); g.quadraticCurveTo(CX, my - 0.035, CX + ww, my); g.lineTo(CX + ww * 0.95, my + h); g.quadraticCurveTo(CX, my + h + 0.02, CX - ww * 0.95, my + h); g.closePath(); };
    fillStroke(g, mo, '#f1e8dc', LW); clipTo(g, mo, () => { strokeOnly(g, g => { g.moveTo(CX - ww, my + h * 0.5); g.lineTo(CX + ww, my + h * 0.5); }, LW * 0.7, '#5a3a30'); for (let i = -3; i <= 3; i++) strokeOnly(g, g => { g.moveTo(CX + i * ww * 0.27, my - 0.03); g.lineTo(CX + i * ww * 0.27, my + h + 0.02); }, LW * 0.45, '#8a6a5a'); });
    strokeOnly(g, mo, LW * 1.4, lipD);
    for (const s of [-1, 1]) strokeOnly(g, g => { g.moveTo(CX + s * ww * 1.05, my - 0.03); g.quadraticCurveTo(CX + s * ww * 1.2, my + 0.025, CX + s * ww * 1.08, my + 0.07); }, LW * 0.5, c.skinDeep);
  } else if (m === 'laugh' || m === 'smile') {
    const h = m === 'laugh' ? 0.1 : 0.04;
    const mo = g => { g.moveTo(CX - w * 1.15, my - 0.03); g.quadraticCurveTo(CX, my + 0.01, CX + w * 1.15, my - 0.03); g.quadraticCurveTo(CX, my + h + 0.06, CX - w * 1.15, my - 0.03); };
    fillStroke(g, mo, '#3a1210', LW);
    clipTo(g, mo, () => { g.fillStyle = '#f3ece2'; g.fillRect(CX - w * 1.2, my - 0.05, w * 2.4, 0.06 + h * 0.3); });
    strokeOnly(g, g => { g.moveTo(CX - w * 1.15, my - 0.03); g.quadraticCurveTo(CX, my + h + 0.06, CX + w * 1.15, my - 0.03); }, LW * 0.6, lipD);
    for (const s of [-1, 1]) strokeOnly(g, g => { g.moveTo(CX + s * w * 1.25, my - 0.08); g.quadraticCurveTo(CX + s * w * 1.4, my - 0.02, CX + s * w * 1.25, my + 0.04); }, LW * 0.6, c.skinDeep);
  }
  if (c.mustache) {
    const mu = g => { g.moveTo(CX, my - 0.085); g.bezierCurveTo(CX + 0.08, my - 0.11, CX + 0.17, my - 0.09, CX + 0.21, my - 0.005); g.bezierCurveTo(CX + 0.15, my - 0.035, CX + 0.08, my - 0.03, CX, my - 0.035);
      g.bezierCurveTo(CX - 0.08, my - 0.03, CX - 0.15, my - 0.035, CX - 0.21, my - 0.005); g.bezierCurveTo(CX - 0.17, my - 0.09, CX - 0.08, my - 0.11, CX, my - 0.085); g.closePath(); };
    fillStroke(g, mu, c.mustache, LW * 0.6);
    clipTo(g, mu, () => { const R = rng(77); for (let i = 0; i < 70; i++) { const u = (R() - 0.5) * 0.44; strokeOnly(g, g => { g.moveTo(CX + u * 0.6, my - 0.115); g.lineTo(CX + u * 1.05, my + 0.0); }, LW * 0.35, R() < 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.35)'); } });
    const R2 = rng(78); g.strokeStyle = c.mustache; for (let i = 0; i < 26; i++) { const u = (R2() - 0.5) * 0.4, x = CX + u, y = my - 0.03 + Math.abs(u) * 0.12; g.lineWidth = LW * 0.5; P(g, g => { g.moveTo(x, y - 0.02); g.lineTo(x + u * 0.12, y + 0.02 + R2() * 0.015); }); g.stroke(); }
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
  fillStroke(g, rim, bord, LW * 0.8);
  clipTo(g, rim, () => { const R = rng(3); g.fillStyle = '#fff3c8'; for (let i = 0; i < 70; i++) { const a = Math.PI * (0.05 + 0.9 * i / 70); const r = 0.69; P(g, g => g.arc(CX - Math.cos(a) * r * 1.02, 1.2 - Math.sin(a) * 0.86, 0.012, 0, TAU)); g.fill(); } });
  if (c.ghost) { // torn edges + stain
    g.fillStyle = 'rgba(40,0,0,0.45)'; for (const [x, y, r] of [[CX - 0.66, 1.4, 0.05], [CX + 0.65, 1.9, 0.07], [CX - 0.6, 2.1, 0.04]]) { P(g, g => g.arc(x, y, r, 0, TAU)); g.fill(); }
  }
}
function odhniDrape(g, c) {
  const col = c.odhni, bord = c.odhniBorder || '#e2a83a';
  for (const s of [-1, 1]) {
    const d = g => { g.moveTo(CX + s * 0.66, 2.0); g.bezierCurveTo(CX + s * 0.72, 2.35, CX + s * 0.9, 2.5, CX + s * 1.08, 2.62); g.bezierCurveTo(CX + s * 1.25, 2.8, CX + s * 1.3, 3.3, CX + s * 1.34, 3.75);
      if (c.full) { g.bezierCurveTo(CX + s * 1.37, 4.05, CX + s * 1.47, 4.5, CX + s * 1.48, 4.95); g.quadraticCurveTo(CX + s * 1.25, 5.25, CX + s * 0.98, 5.3); g.bezierCurveTo(CX + s * 0.8, 4.8, CX + s * 0.72, 4.2, CX + s * 0.72, 3.75); } else g.lineTo(CX + s * 0.72, 3.75); g.bezierCurveTo(CX + s * 0.72, 3.2, CX + s * 0.66, 2.7, CX + s * 0.56, 2.3); g.closePath(); };
    fillStroke(g, d, col, LW);
    clipTo(g, d, () => { if (s > 0) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(CX, 2, 2, 4); } hatch(g, [CX + s * 0.9 - 0.4, 2.6, 0.8, c.full ? 2.8 : 1.2], { angle: 0.25 * s, gap: 0.035, col: 'rgba(0,0,0,0.18)' });
      strokeOnly(g, g => { g.moveTo(CX + s * 0.6, 2.25); g.bezierCurveTo(CX + s * 0.69, 2.7, CX + s * 0.74, 3.2, CX + s * 0.76, 3.75); if (c.full) g.bezierCurveTo(CX + s * 0.77, 4.25, CX + s * 0.84, 4.8, CX + s * 1.0, 5.27); }, 0.045, bord);
      if (c.full) strokeOnly(g, g => { g.moveTo(CX + s * 1.47, 4.93); g.quadraticCurveTo(CX + s * 1.25, 5.23, CX + s * 0.99, 5.28); }, 0.045, bord); });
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
  const body = g => { g.moveTo(CX - 0.27, 2.3); g.bezierCurveTo(CX - 0.6, 2.4, CX - 0.95, 2.45, CX - 1.12, 2.6); g.bezierCurveTo(CX - 1.3, 2.75, CX - 1.38, 3.2, CX - 1.42, 3.75); g.lineTo(CX + 1.42, 3.75); g.bezierCurveTo(CX + 1.38, 3.2, CX + 1.3, 2.75, CX + 1.12, 2.6); g.bezierCurveTo(CX + 0.95, 2.45, CX + 0.6, 2.4, CX + 0.27, 2.3); g.closePath(); };
  fillStroke(g, body, c.cloth, LW);
  clipTo(g, body, () => {
    g.fillStyle = c.clothShade; P(g, g => { g.moveTo(CX + 0.4, 2.3); g.bezierCurveTo(CX + 0.9, 2.5, CX + 1.0, 3.0, CX + 1.1, 3.8); g.lineTo(CX + 2, 3.8); g.lineTo(CX + 2, 2.2); g.closePath(); }); g.fill();
    hatch(g, [CX + 0.6, 2.5, 1.0, 1.3], { angle: 0.5, gap: 0.035, col: 'rgba(0,0,0,0.12)' });
    for (const [x0, y0, x1, y1] of [[-0.75, 2.6, -0.85, 3.7], [0.55, 2.7, 0.62, 3.7], [0.85, 2.65, 1.05, 3.7], [-0.35, 3.0, -0.4, 3.7], [0.3, 3.1, 0.32, 3.7]]) strokeOnly(g, g => { g.moveTo(CX + x0, y0); g.quadraticCurveTo(CX + (x0 + x1) / 2 + 0.04, (y0 + y1) / 2, CX + x1, y1); }, LW * 0.5, 'rgba(60,50,40,0.45)');
    // collar V
    fillStroke(g, g => { g.moveTo(CX - 0.27, 2.32); g.lineTo(CX, 2.75); g.lineTo(CX + 0.27, 2.32); g.lineTo(CX + 0.2, 2.32); g.lineTo(CX, 2.62); g.lineTo(CX - 0.2, 2.32); g.closePath(); }, c.clothShade, LW * 0.7);
    for (let i = 0; i < 3; i++) { g.fillStyle = '#d8d0c0'; P(g, g => g.arc(CX, 2.85 + i * 0.18, 0.018, 0, TAU)); g.fill(); g.lineWidth = LW * 0.5; g.strokeStyle = K; g.stroke(); }
    // shawl over viewer-left shoulder
    if (c.shawl) {
      const sh = g => { g.moveTo(CX - 0.35, 2.3); g.bezierCurveTo(CX - 0.9, 2.3, CX - 1.4, 2.5, CX - 1.6, 3.8); g.lineTo(CX - 0.75, 3.8); g.bezierCurveTo(CX - 0.7, 3.1, CX - 0.55, 2.6, CX - 0.2, 2.42); g.closePath(); };
      fillStroke(g, sh, c.shawl, LW);
      clipTo(g, sh, () => { for (let i = 0; i < 6; i++) strokeOnly(g, g => { g.moveTo(CX - 0.4 - i * 0.12, 2.38); g.quadraticCurveTo(CX - 0.8 - i * 0.1, 2.9, CX - 0.9 - i * 0.12, 3.8); }, LW * 0.5, 'rgba(0,0,0,0.3)'); });
    }
    if (c.strap) strokeOnly(g, g => { g.moveTo(CX + 0.75, 2.42); g.lineTo(CX - 0.6, 3.8); }, 0.06, '#5a3a22');
  });
}
function scareStraw(g, x, y, n, a0, spread, len, seed) { const R = rng(seed); for (let i = 0; i < n; i++) { const a = a0 + (R() - 0.5) * spread, L = len * (0.5 + R() * 0.6); g.strokeStyle = R() < 0.4 ? '#e2c46a' : (R() < 0.6 ? '#b8963e' : '#8a6a2a'); g.lineWidth = LW * (1 + R()); P(g, g => { g.moveTo(x + (R() - 0.5) * 0.1, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.5, y + Math.sin(a) * L * 0.5 + 0.03, x + Math.cos(a) * L, y + Math.sin(a) * L); }); g.stroke(); } }
function scareClothes(g, c) { // the same ragged maroon kurta as the scarecrow, straw at the collar, rope round the sack neck
  const body = g => { g.moveTo(CX - 0.27, 2.3); g.bezierCurveTo(CX - 0.6, 2.4, CX - 0.95, 2.45, CX - 1.12, 2.6); g.bezierCurveTo(CX - 1.3, 2.75, CX - 1.38, 3.2, CX - 1.42, 3.75); g.lineTo(CX + 1.42, 3.75); g.bezierCurveTo(CX + 1.38, 3.2, CX + 1.3, 2.75, CX + 1.12, 2.6); g.bezierCurveTo(CX + 0.95, 2.45, CX + 0.6, 2.4, CX + 0.27, 2.3); g.closePath(); };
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
function chestSkin(g, c, body) {
  P(g, body); g.fillStyle = c.skin; g.fill();
  clipTo(g, body, () => {
    // the neck's shadow side ends on the collarbone as a clean cel shape (no soft smear, no hard box)
    g.fillStyle = c.skinShade; P(g, g => { g.moveTo(CX + 0.08, 2.15); g.lineTo(CX + 0.08, 2.47); g.quadraticCurveTo(CX + 0.3, 2.43, CX + 0.52, 2.48); g.lineTo(CX + 0.62, 2.15); g.closePath(); }); g.fill();
    // soft collarbone hints
    for (const s of [-1, 1]) strokeOnly(g, g => { g.moveTo(CX + s * 0.08, 2.47); g.quadraticCurveTo(CX + s * 0.3, 2.43, CX + s * 0.52, 2.48); }, LW * 0.45, c.skinDeep);
  });
  // stroke the outline everywhere except the band where the chest meets the neck
  g.save(); P(g, g => { g.rect(-1, -1, 6, 6); g.rect(CX - 0.252, 2.18, 0.504, 0.2); }); g.clip('evenodd');
  P(g, body); g.lineWidth = LW; g.strokeStyle = K; g.stroke(); g.restore();
}
function blouseSaree(g, c) {
  const body = g => { g.moveTo(CX - 0.25, 2.3); g.bezierCurveTo(CX - 0.55, 2.4, CX - 0.85, 2.45, CX - 1.0, 2.6); g.bezierCurveTo(CX - 1.16, 2.75, CX - 1.22, 3.2, CX - 1.26, 3.75); if (c.full) { g.lineTo(CX - 0.77, 4.6); g.lineTo(CX + 0.77, 4.6); } g.lineTo(CX + 1.26, 3.75); g.bezierCurveTo(CX + 1.22, 3.2, CX + 1.16, 2.75, CX + 1.0, 2.6); g.bezierCurveTo(CX + 0.85, 2.45, CX + 0.55, 2.4, CX + 0.25, 2.3); g.closePath(); };
  chestSkin(g, c, body);
  if (c.full) clipTo(g, body, () => { g.fillStyle = c.skinShade; g.fillRect(CX + 0.3, 4.0, 1, 0.7); });
  const bl = g => { g.moveTo(CX - 1.33, 3.75); g.bezierCurveTo(CX - 1.3, 3.0, CX - 0.9, 2.7, CX - 0.5, 2.75); g.quadraticCurveTo(CX - 0.2, 3.05, CX, 3.05); g.quadraticCurveTo(CX + 0.2, 3.05, CX + 0.5, 2.75); g.bezierCurveTo(CX + 0.9, 2.7, CX + 1.3, 3.0, CX + 1.33, 3.75); if (c.full) { g.lineTo(CX + 1.0, 4.18); g.quadraticCurveTo(CX, 4.24, CX - 1.0, 4.18); } g.closePath(); };
  fillStroke(g, bl, c.blouse, LW);
  clipTo(g, bl, () => { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(CX + 0.4, 2.6, 1.2, 1.7); g.fillStyle = '#e8b84a'; P(g, g => { g.moveTo(CX - 0.5, 2.75); g.quadraticCurveTo(CX - 0.2, 3.05, CX, 3.05); g.quadraticCurveTo(CX + 0.2, 3.05, CX + 0.5, 2.75); g.lineTo(CX + 0.5, 2.8); g.quadraticCurveTo(CX + 0.2, 3.1, CX, 3.1); g.quadraticCurveTo(CX - 0.2, 3.1, CX - 0.5, 2.8); g.closePath(); }); g.fill(); });
  // pallu across
  const pl = g => { g.moveTo(CX + 0.55, 2.4); g.bezierCurveTo(CX + 0.4, 2.9, CX - 0.2, 3.4, CX - 0.6, 3.75); if (c.full) { g.lineTo(CX - 0.95, 4.06); g.lineTo(CX - 0.95, 4.6); g.lineTo(CX - 0.39, 4.6); } g.lineTo(CX + 0.2, 3.75); g.bezierCurveTo(CX + 0.5, 3.3, CX + 0.8, 2.9, CX + 0.9, 2.45); g.closePath(); };
  fillStroke(g, pl, c.odhni, LW);
  clipTo(g, pl, () => { strokeOnly(g, g => { g.moveTo(CX + 0.86, 2.47); g.bezierCurveTo(CX + 0.76, 2.9, CX + 0.46, 3.3, CX + 0.16, 3.75); if (c.full) g.lineTo(CX - 0.42, 4.6); }, 0.04, c.odhniBorder || '#e2a83a'); });
  // necklace
  if (c.necklace) {
    strokeOnly(g, g => { g.moveTo(CX - 0.3, 2.35); g.quadraticCurveTo(CX, 2.75, CX + 0.3, 2.35); }, LW * 2.2, '#e2b04a');
    for (let i = 0; i < 11; i++) { const a = i / 10; const x = CX - 0.3 + a * 0.6, y = 2.35 + Math.sin(a * Math.PI) * 0.2; fillStroke(g, g => g.arc(x, y + 0.02, 0.02, 0, TAU), '#f0c860', LW * 0.4); }
    fillStroke(g, g => { g.moveTo(CX - 0.06, 2.56); g.lineTo(CX + 0.06, 2.56); g.lineTo(CX, 2.7); g.closePath(); }, '#e2b04a', LW * 0.5);
    fillStroke(g, g => g.arc(CX, 2.6, 0.022, 0, TAU), '#c22a20', LW * 0.4);
  }
}
function jewelry(g, c) {
  if (c.bindi) fillStroke(g, g => g.arc(CX, 1.06, 0.03, 0, TAU), '#b8201a', LW * 0.4);
  if (c.tikka) { strokeOnly(g, g => { g.moveTo(CX, 0.42); g.lineTo(CX, 0.86); }, LW * 1.2, '#e2b04a'); fillStroke(g, g => g.ellipse(CX, 0.9, 0.035, 0.045, 0, 0, TAU), '#e2b04a', LW * 0.5); fillStroke(g, g => g.arc(CX, 0.9, 0.015, 0, TAU), '#c22a20', 0); }
  if (c.earrings) for (const s of [-1, 1]) { const x = CX + s * 0.6; fillStroke(g, g => g.arc(x, 1.47, 0.03, 0, TAU), '#e2b04a', LW * 0.5); fillStroke(g, g => { g.moveTo(x - 0.07, 1.62); g.quadraticCurveTo(x, 1.48, x + 0.07, 1.62); g.closePath(); }, '#e2b04a', LW * 0.5); for (let i = 0; i < 4; i++) fillStroke(g, g => g.arc(x - 0.05 + i * 0.033, 1.65, 0.012, 0, TAU), '#f6efe0', LW * 0.3); }
}


// ---------- shaadi cast: clothes + headwear ----------
function bodyShape(w = 1.42, full = 0) { return g => { g.moveTo(CX - 0.27, 2.3); g.bezierCurveTo(CX - 0.6, 2.4, CX - 0.95, 2.45, CX - 1.12, 2.6); g.bezierCurveTo(CX - 1.3, 2.75, CX - w + 0.04, 3.2, CX - w, 3.75);
  if (full === 1) { g.bezierCurveTo(CX - w, 4.2, CX - 0.88, 4.6, CX - 0.88, 5.0); g.lineTo(CX - 0.9, 5.35); g.lineTo(CX + 0.9, 5.35); g.lineTo(CX + 0.88, 5.0); g.bezierCurveTo(CX + 0.88, 4.6, CX + w, 4.2, CX + w, 3.75); }
  else if (full === 2) { g.bezierCurveTo(CX - w, 4.3, CX - 0.9, 4.8, CX - 0.92, 5.4); g.bezierCurveTo(CX - 0.98, 6.4, CX - 1.04, 7.3, CX - 1.08, 8.0); g.lineTo(CX + 1.08, 8.0); g.bezierCurveTo(CX + 1.04, 7.3, CX + 0.98, 6.4, CX + 0.92, 5.4); g.bezierCurveTo(CX + 0.9, 4.8, CX + w, 4.3, CX + w, 3.75); }
  g.lineTo(CX + w, 3.75); g.bezierCurveTo(CX + w - 0.04, 3.2, CX + 1.3, 2.75, CX + 1.12, 2.6); g.bezierCurveTo(CX + 0.95, 2.45, CX + 0.6, 2.4, CX + 0.27, 2.3); g.closePath(); }; }
function photogVest(g, c) { // check shirt with collar, khaki pocket vest, camera on a strap
  const body = bodyShape(1.42, c.full ? 1 : 0); const YB = c.full ? 5.45 : 3.8;
  fillStroke(g, body, c.cloth, LW);
  clipTo(g, body, () => { g.strokeStyle = 'rgba(40,60,90,0.35)'; g.lineWidth = 0.012; for (let x = CX - 1.5; x < CX + 1.5; x += 0.14) { P(g, g => { g.moveTo(x, 2.2); g.lineTo(x, YB); }); g.stroke(); } for (let y = 2.35; y < YB; y += 0.14) { P(g, g => { g.moveTo(CX - 1.5, y); g.lineTo(CX + 1.5, y); }); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(CX + 0.5, 2.2, 1.2, 3.4); if (c.full) for (let i = 0; i < 3; i++) fillStroke(g, g => g.arc(CX, 3.95 + i * 0.4, 0.025, 0, TAU), '#f4f4f0', LW * 0.5); });
  { const v = g => { g.moveTo(CX - 0.27, 2.2); g.lineTo(CX + 0.27, 2.2); g.lineTo(CX + 0.26, 2.3); g.lineTo(CX, 2.64); g.lineTo(CX - 0.26, 2.3); g.closePath(); }; // open collar: the neck runs on down into a V of skin, no seam across the neck
    P(g, v); g.fillStyle = c.skin; g.fill(); clipTo(g, v, () => { const gr = g.createLinearGradient(0, 2.26, 0, 2.5); gr.addColorStop(0, c.skinShade); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(CX + 0.08, 2.2, 0.3, 0.45); }); }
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
  const body = bodyShape(1.42, c.full ? 2 : 0); const F = !!c.full;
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
  const gold = c.goldJ || '#e2b04a', gem = c.gem || '#c22a20';
  if (c.bigTikka) { strokeOnly(g, g => { g.moveTo(CX, 0.4); g.lineTo(CX, 0.8); }, LW * 1.4, gold); fillStroke(g, g => { g.moveTo(CX, 0.78); g.quadraticCurveTo(CX + 0.08, 0.86, CX, 0.98); g.quadraticCurveTo(CX - 0.08, 0.86, CX, 0.78); }, gold, LW * 0.6); fillStroke(g, g => g.arc(CX, 0.875, 0.025, 0, TAU), gem, 0); for (let i = -1; i <= 1; i++) fillStroke(g, g => g.arc(CX + i * 0.03, 1.0 + (i ? 0 : 0.012), 0.012, 0, TAU), '#f6f0e0', LW * 0.3); }
  if (c.nath) { const nx = CX - 0.1, ny = 1.585; strokeOnly(g, g => g.arc(nx - 0.04, ny + 0.1, 0.105, -1.15, 3.6), LW * 1.5, gold); // hoop hangs FROM the left nostril, down past the lip corner
    fillStroke(g, g => g.arc(nx - 0.04 - 0.105 * Math.cos(0.5), ny + 0.1 + 0.105 * Math.sin(0.5), 0.022, 0, TAU), gem, LW * 0.4); for (let i = 0; i < 4; i++) fillStroke(g, g => g.arc(nx - 0.1 + i * 0.03, ny + 0.215 - Math.abs(i - 1.5) * 0.008, 0.009, 0, TAU), '#f6f0e0', 0);
    const hx = nx - 0.14, hy = ny + 0.04; strokeOnly(g, g => { g.moveTo(hx, hy); g.quadraticCurveTo(CX - 0.45, 1.5, CX - 0.6, 1.32); }, LW * 0.6, gold); for (let i = 0; i < 7; i++) { const t = i / 6; fillStroke(g, g => g.arc(hx + (CX - 0.6 - hx) * t, hy + (1.32 - hy) * t + Math.sin(t * Math.PI) * 0.03, 0.008, 0, TAU), '#f6f0e0', 0); } }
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
  for (const sd of [-1, 1]) { const ex = CX + sd * 0.245; strokeOnly(g, g => g.roundRect(ex - 0.15, 1.15, 0.3, 0.2, 0.05), LW * 1.3, '#1e1a18'); g.fillStyle = 'rgba(255,255,255,0.12)'; P(g, g => { g.moveTo(ex - 0.1, 1.18); g.lineTo(ex - 0.03, 1.18); g.lineTo(ex - 0.11, 1.32); g.lineTo(ex - 0.13, 1.28); g.closePath(); }); g.fill();
    strokeOnly(g, g => { g.moveTo(ex + sd * 0.15, 1.2); g.lineTo(CX + sd * 0.55, 1.18); }, LW * 1.1, '#1e1a18'); }
  strokeOnly(g, g => { g.moveTo(CX - 0.095, 1.22); g.quadraticCurveTo(CX, 1.18, CX + 0.095, 1.22); }, LW * 1.1, '#1e1a18');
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
  const palm = g => { g.moveTo(-0.13, 0.0); g.bezierCurveTo(-0.17, -0.1, -0.18, -0.24, -0.16, -0.33); g.lineTo(0.16, -0.34); g.bezierCurveTo(0.18, -0.24, 0.16, -0.1, 0.12, 0.0); g.closePath(); };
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
};
export function drawGesture(g, c, name) {
  const side = name.endsWith('r') && GESTURES[name.slice(0, -1)] ? 1 : -1; const key = side > 0 ? name.slice(0, -1) : name.replace(/l$/, '');
  const G = GESTURES[key]; if (!G) return; const [[ax, ay], [wx0, wy0], ang, ext, back] = G;
  g.save(); g.translate(CX, 0); g.scale(-side, 1); // draw as the viewer-left hand, mirror for the right
  drawForearm(g, c, ax, ay, wx0, wy0); g.translate(wx0, wy0); g.rotate(ang); g.scale(1.32, 1.32); drawHand(g, c, ext, back);
  g.restore();
}
export function drawBustLayer(g, c, exprName) {
  // modifiers: +closed (blink), +talk (mouth open, keeps the emotion), +L / +R (eyes look left / right), +D (eyes down)
  const [en, ...mods] = exprName.split('+'); const e = { ...(EXPR[en] || {}) };
  for (const m of mods) {
    if (m === 'closed') e.closed = true;
    else if (m === 'talk') e.mouth = e.mouth === 'smile' ? 'laugh' : (['scream', 'call', 'laugh'].includes(e.mouth) ? e.mouth : 'open');
    else if (m === 'O') e.mouth = e.mouth === 'scream' ? 'scream' : 'O';
    else if (m === 'L') e.lookX = -0.8; else if (m === 'R') e.lookX = 0.8; else if (m === 'D') e.lookY = 1; else if (m === 'U') e.lookY = -1;
    else if (GESTURES[m.replace(/[lr]$/, '')]) (e.hands = e.hands || []).push(m);
  }
  c.back?.(g, c, true);
  c.hair === 'odhni' && odhni(g, c, true);
  drawBody(g, c);
  c.hair === 'odhni' && odhniDrape(g, c);
  g.save(); g.translate(0, 0.08);
  drawEars(g, c);
  fillStroke(g, facePath(c), c.skin, LW * 1.1);
  drawFaceShading(g, c);
  drawEyes(g, c, e);
  drawBrows(g, c, e);
  drawNose(g, c);
  drawMouth(g, c, e);
  if (c.hair === 'male') hairMale(g, c, false);
  if (c.hair === 'odhni') odhni(g, c, false);
  if (c.hair === 'bun') oldHairBun(g, c, false);
  if (c.headCloth) c.headCloth(g, c);
  jewelry(g, c);
  if (c.glasses) glasses(g, c);
  if (c.mole) fillStroke(g, g => g.arc(CX + 0.2, 1.88, 0.02, 0, TAU), '#2a1810', 0); // identity mark (Shanti in every form)
  if (c.nath || c.bigTikka) bridalExtras(g, c);
  if (c.veil) ghoonghat(g, c);
  if (c.ghost && !c.veil && c.wet !== false) wetHair(g, c);
  drawSweat(g, e);
  for (const h of e.hands || []) drawGesture(g, c, h);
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

// ---------- cast ----------
export const CAST = {
  raju: { name: 'raju', young: true, glasses: true, stubble: true, faceW: 1.04, skin: '#b5805a', skinShade: '#93603e', skinDeep: '#6a4128', hatch: 'rgba(70,35,15,0.33)', hairCol: '#16120f', hair: 'male', browT: 0.05, cloth: '#bcd0e0', vest: '#9a8a5e', vestS: '#76683f', clothes: photogVest, sleeve: '#bcd0e0', sleeveCheck: true, cuff: '#a9bfd2', lip: '#7a4434', lipD: '#5a2e22', jaw: 1.06 },
  vikram: { name: 'vikram', young: true, skin: '#c08a62', skinShade: '#9c6a46', skinDeep: '#74482c', hatch: 'rgba(80,40,20,0.3)', hairCol: '#14100d', mustache: '#14100d', hair: 'male', browT: 0.05, cloth: '#efe2c4', clothShade: '#c9b48a', gold: '#d8aa4a', dupatta: '#7a1a26', clothes: sherwani, sleeve: '#efe2c4', cuff: '#d8aa4a', headCloth: safa, safa: '#c4202a', safa2: '#d84a1e', safaS: '#8a1218', lip: '#7e4636', lipD: '#5c3024', jaw: 0.96 },
  pooja: { name: 'pooja', young: true, soft: true, skin: '#c99068', skinShade: '#a46e4a', skinDeep: '#7c4c30', hatch: 'rgba(90,40,20,0.3)', hairCol: '#14100d', hair: 'odhni', odhni: '#c0162a', odhniBorder: '#e6b040', blouse: '#a8122a', lashes: true, kohl: true, bindi: true, earrings: true, bigTikka: true, nath: true, haar: true, mehendi: true, bangles: ['#c4162a', '#f4efe6', '#c4162a', '#f4efe6', '#d8aa4a'], jaw: 0.9, faceW: 0.94, mouthW: 0.13, lip: '#b8243a', lipD: '#8a1426', browT: 0.032, clothes: sareeBride, blush: 'rgba(220,90,80,0.25)' },
  kamla: { name: 'kamla', soft: true, age: true, skin: '#a8724c', skinShade: '#86553a', skinDeep: '#5e3a24', hatch: 'rgba(60,30,15,0.35)', hairCol: '#4a4440', hair: 'odhni', odhni: '#2e7a4a', odhniBorder: '#d8a840', blouse: '#2a5a3a', bindi: true, earrings: true, mangalsutra: true, sindoor: true, bangles: ['#2e7a4a', '#d8aa4a', '#2e7a4a'], jaw: 0.95, mouthW: 0.14, lip: '#7a4434', lipD: '#5a2e22', browT: 0.03, browCol: '#4a4440', clothes: sareeBride },
  shanti: { name: 'shanti', young: true, mole: true, ghost: true, wet: false, soft: true, skin: '#a9b4a6', skinShade: '#7e8a7c', skinDeep: '#525c50', hatch: 'rgba(25,35,25,0.38)', hairCol: '#0c0c10', hair: 'odhni', odhni: '#5e1a20', odhniBorder: '#8a7a44', blouse: '#4e1418', lashes: true, kohl: true, bindi: true, earrings: true, bigTikka: true, nath: true, haar: true, goldJ: '#8a7a44', gem: '#4a1014', jaw: 0.9, faceW: 0.94, mouthW: 0.13, lip: '#7a1a24', lipD: '#4a0a12', browT: 0.03, browCol: '#1a1a1e', clothes: sareeBride, blush: 'rgba(0,0,0,0)', iris: '#1a1a1a', iris2: '#2a2a2a' },
  shantiVeil: null, shantiYoung: null,
  mohan: { name: 'mohan', skin: '#b07a52', skinShade: '#8e5c3a', skinDeep: '#6a3f26', hatch: 'rgba(70,35,15,0.35)', hairCol: '#1e1814', mustache: '#1e1814', stubble: true, hair: 'male', browT: 0.055, cloth: '#e6e0d4', clothShade: '#b9b2a4', shawl: '#2e2e34', clothes: kurtaShawl, lip: '#7a4434', lipD: '#5a2e22' },
  gauri: { name: 'gauri', soft: true, skin: '#c48a60', skinShade: '#a06a44', skinDeep: '#7a4a2c', hatch: 'rgba(90,40,20,0.3)', hairCol: '#16110e', hair: 'odhni', odhni: '#b8282a', odhniBorder: '#e2a83a', blouse: '#a8222a', lashes: true, kohl: true, bindi: true, tikka: true, earrings: true, noseRing: true, necklace: true, jaw: 0.9, faceW: 0.95, mouthW: 0.13, lip: '#b0383a', lipD: '#8a2228', browT: 0.032, clothes: blouseSaree, blush: 'rgba(210,90,80,0.22)', sindoor: false },
  ghost: { name: 'ghost', ghost: true, soft: true, skin: '#b9bfc2', skinShade: '#8f979c', skinDeep: '#5d6469', hatch: 'rgba(30,35,40,0.35)', hairCol: '#0c0c10', hair: 'odhni', odhni: '#6e1416', odhniBorder: '#7a5a2a', blouse: '#5a1014', lashes: false, jaw: 0.9, faceW: 0.95, mouthW: 0.14, lip: '#b0161e', lipD: '#7a0a12', browT: 0.03, browCol: '#202024', clothes: blouseSaree, blush: 'rgba(0,0,0,0)', iris: '#222', iris2: '#333' },
  bhola: { name: 'bhola', skin: '#a8714a', skinShade: '#86543a', skinDeep: '#5e3a24', hatch: 'rgba(70,35,15,0.35)', hairCol: '#1a1410', mustache: '#1a1410', stubble: true, hair: 'male', browT: 0.06, cloth: '#d8cfae', clothShade: '#aaa084', shawl: '#6a4030', clothes: kurtaShawl, lip: '#74402e', lipD: '#56301f', jaw: 1.05 },
  dadi: { name: 'dadi', soft: true, old: true, age: true, skin: '#9e6c48', skinShade: '#7c5034', skinDeep: '#563622', hatch: 'rgba(60,30,15,0.38)', hairCol: '#d4d0c8', hair: 'odhni', odhni: '#e2dccf', odhniBorder: '#7a4a6a', blouse: '#8a8478', bindi: false, earrings: false, noseRing: false, jaw: 0.93, faceW: 0.97, mouthW: 0.13, lip: '#7a4a3a', lipD: '#5a3226', browT: 0.03, browCol: '#c8c2b8', clothes: blouseSaree, necklace: false, blush: 'rgba(180,80,60,0.1)' },
  bholaHead: { name: 'bholaHead', skin: '#b89a6a', skinShade: '#8f744c', skinDeep: '#5e4a30', hatch: 'rgba(60,40,20,0.4)', hairCol: '#1a1410', mustache: '#1a1410', hair: 'male', browT: 0.06, clothes: (g, c) => scareStraw(g, CX, 2.45, 26, -Math.PI / 2, 1.8, 0.35, 12), headCloth: scareHead, lip: '#6a4a34', lipD: '#4a3020', jaw: 1.05, blush: 'rgba(0,0,0,0)', iris: '#2a1a10', iris2: '#5a3a1a' },
  bholaScare: { name: 'bholaScare', skin: '#b89a6a', skinShade: '#8f744c', skinDeep: '#5e4a30', hatch: 'rgba(60,40,20,0.4)', hairCol: '#1a1410', mustache: '#1a1410', hair: 'male', browT: 0.06, clothes: scareClothes, headCloth: scareHead, lip: '#6a4a34', lipD: '#4a3020', jaw: 1.05, blush: 'rgba(0,0,0,0)', iris: '#2a1a10', iris2: '#5a3a1a' },
  maa: { name: 'maa', skin: '#a8724c', skinShade: '#86553a', skinDeep: '#5e3a24', hatch: 'rgba(60,30,15,0.35)', hairCol: '#9a9690', hair: 'odhni', odhni: '#7a2a24', odhniBorder: '#c99a3a', blouse: '#5a3a5a', age: true, bindi: true, earrings: true, jaw: 0.95, mouthW: 0.14, lip: '#7a4434', lipD: '#5a2e22', browT: 0.03, browCol: '#6a645e', clothes: blouseSaree, necklace: false },
};
CAST.shanti.bangles = ['#3a0e12', '#8a7a44', '#3a0e12']; CAST.shanti.nail = '#1a1a1e';
CAST.shantiVeil = { ...CAST.shanti, name: 'shantiVeil', veil: true };
CAST.shantiYoung = { ...CAST.shanti, name: 'shantiYoung', bangles: ['#c4162a', '#e2b04a', '#c4162a'], nail: undefined, mehendi: true, ghost: false, skin: '#c99068', skinShade: '#a46e4a', skinDeep: '#7c4c30', hatch: 'rgba(90,40,20,0.3)', odhni: '#a8182a', odhniBorder: '#e2b040', blouse: '#8a1222', goldJ: '#e2b04a', gem: '#c22a20', lip: '#a8283a', lipD: '#7a1426', blush: 'rgba(220,90,80,0.2)', iris: undefined, iris2: undefined };
