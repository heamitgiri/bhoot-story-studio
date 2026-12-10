// "Shaadi ka Photo" environments, 16:9 plates (16 x 9 units, y down) in the ink + cel-shade + hatch look.
// aangan (courtyard + mandap), stage (photo stage), chhat (roof, flashback), store (store room).
import { fillStroke, strokeOnly, clipTo, hatch as hatchRaw, K } from './bust.js';
import { TAU, rng } from './lib.js';

const W = 16, H = 9;
let L = 0.024;
const P = (g, f) => { g.beginPath(); f(g); };
const fs = (g, f, fill, lw = L) => fillStroke(g, f, fill, lw);
const so = (g, f, lw = L, ink = K) => strokeOnly(g, f, lw, ink);
const fillOnly = (g, f, fill) => { P(g, f); g.fillStyle = fill; g.fill(); };
const hatch = (g, box, o) => clipTo(g, gg => gg.rect(...box), () => hatchRaw(g, box, o));
const rect = (x, y, w, h) => g => g.rect(x, y, w, h);
const arch = (x, y, w, h) => g => { g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, TAU); g.lineTo(x + w, y + h); g.closePath(); };
const cusped = (x, y, w, h) => g => { // multifoil (Mughal) arch
  const r = w / 2, cx = x + r, top = y + r * 0.3; g.moveTo(x, y + h); g.lineTo(x, y + r * 1.1);
  for (let i = 0; i < 5; i++) { const a0 = Math.PI + i * Math.PI / 5, a1 = a0 + Math.PI / 5, am = (a0 + a1) / 2; g.quadraticCurveTo(cx + Math.cos(am) * r * 1.25, top + r * 0.8 + Math.sin(am) * r * 1.05, cx + Math.cos(a1) * r, top + r * 0.8 + Math.sin(a1) * r * 0.85); }
  g.lineTo(x + w, y + h); g.closePath(); };
function glowAt(g, x, y, r, col, a = 0.5) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
const WARM = 'rgba(255,196,110,A)', MOON = 'rgba(170,190,230,A)';
function stars(g, n, y1, seed) { const R = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(255,250,235,${0.3 + R() * 0.6})`; P(g, g => g.arc(R() * W, R() * y1, 0.008 + R() * 0.018, 0, TAU)); g.fill(); } }
function vignette(g, k = 0.5) { const gr = g.createRadialGradient(8, 4.6, 3, 8, 4.6, 10); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(10,5,2,${k})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
function plaster(g, box, seed, dark = 0.07) { const [x, y, w, h] = box; const R = rng(seed); for (let i = 0; i < w * h * 3; i++) { g.fillStyle = R() < 0.6 ? `rgba(0,0,0,${dark * 0.45})` : 'rgba(255,240,220,0.035)'; P(g, g => g.ellipse(x + R() * w, y + R() * h, 0.04 + R() * 0.14, 0.02 + R() * 0.05, 0, 0, TAU)); g.fill(); }
  for (let i = 0; i < w * h * 25; i++) { g.fillStyle = `rgba(0,0,0,${dark * 0.6})`; g.fillRect(x + R() * w, y + R() * h, 0.012, 0.012); } }
// marigold string hanging straight down (a "ladi"), alternating orange / yellow flowers
function marigoldString(g, x, y0, y1, r = 0.065, seed = 1) {
  so(g, g => { g.moveTo(x, y0); g.lineTo(x, y1); }, L * 0.4, '#3a5a1a');
  const R = rng(seed); for (let y = y0 + r; y < y1; y += r * 1.6) { const col = R() < 0.5 ? '#f08a14' : '#f6b81e'; flower(g, x + (R() - 0.5) * 0.02, y, r, col); }
}
function flower(g, x, y, r, col) {
  const pet = g => { const n = 12; for (let k = 0; k <= n; k++) { const a = k / n * TAU, rr = k % 2 ? r * 0.72 : r; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.closePath(); };
  fs(g, pet, col, L * 0.45); g.fillStyle = 'rgba(150,60,0,0.55)'; P(g, g => g.arc(x, y, r * 0.35, 0, TAU)); g.fill();
}
// catenary string of fairy lights with glowing bulbs
function lightString(g, x0, y0, x1, y1, sag, n, col = '#ffd27a') {
  const pt = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)];
  so(g, g => { g.moveTo(...pt(0)); for (let i = 1; i <= 40; i++) g.lineTo(...pt(i / 40)); }, L * 0.45, '#1e1610');
  for (let i = 1; i < n; i++) { const [x, y] = pt(i / n); glowAt(g, x, y + 0.04, 0.22, WARM, 0.45); fs(g, g => g.ellipse(x, y + 0.04, 0.028, 0.04, 0, 0, TAU), col, L * 0.3); }
}
// mango-leaf + marigold toran along a horizontal edge
function toran(g, x0, x1, y) {
  so(g, g => { g.moveTo(x0, y); g.lineTo(x1, y); }, L * 0.6, '#3a2a12');
  for (let x = x0 + 0.1; x < x1; x += 0.22) {
    const leaf = g => { g.moveTo(x, y); g.quadraticCurveTo(x + 0.08, y + 0.18, x, y + 0.34); g.quadraticCurveTo(x - 0.08, y + 0.18, x, y); };
    fs(g, leaf, '#3e7a2a', L * 0.45); so(g, g => { g.moveTo(x, y + 0.03); g.lineTo(x, y + 0.3); }, L * 0.3, '#2a5018');
    flower(g, x + 0.11, y + 0.06, 0.055, (Math.round(x * 10) % 2) ? '#f08a14' : '#f6b81e');
  }
}
// perspective floor of square tiles towards vanishing point (vx, vy)
function tileFloor(g, y0, vx, vy, colA, colB, n = 18) {
  fillOnly(g, rect(0, y0, W, H - y0), colA);
  const R = rng(4); for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(0,0,0,0.05)'; P(g, g => g.ellipse(R() * W, y0 + R() * (H - y0), 0.4 + R(), 0.05 + R() * 0.12, 0, 0, TAU)); g.fill(); }
  for (let i = -n; i <= n; i++) { const xb = vx + i * 1.4; so(g, g => { g.moveTo(vx + (xb - vx) * ((y0 - vy) / (H + 2 - vy)), y0); g.lineTo(xb, H + 2); }, L * 0.5, colB); }
  let y = y0, d = 0.12; while (y < H) { so(g, g => { g.moveTo(0, y); g.lineTo(W, y); }, L * 0.5, colB); y += d; d *= 1.35; }
}

// =====================================================================================
// 1. AANGAN: haveli courtyard at night, mandap in the middle, havan kund fire, lights + torans
export function drawAangan(g) {
  // sky above the haveli
  const sky = g.createLinearGradient(0, 0, 0, 2); sky.addColorStop(0, '#0c1226'); sky.addColorStop(1, '#232a48'); g.fillStyle = sky; g.fillRect(0, 0, W, 2.2); stars(g, 90, 1.6, 3);
  // haveli facade (two storeys) with chhatris on the roof corners
  const wall = '#b4824c', wallD = '#7a5430';
  for (const cx of [1.4, 14.6]) { fs(g, rect(cx - 0.55, 0.85, 1.1, 0.5), wall); fs(g, g => { g.moveTo(cx - 0.75, 0.9); g.quadraticCurveTo(cx, 0.1, cx + 0.75, 0.9); g.closePath(); }, '#c8945a'); fs(g, rect(cx - 0.05, 0.05, 0.1, 0.25), '#e2b25a', L * 0.6); }
  fs(g, rect(-0.1, 1.3, W + 0.2, 5.1), wall, L * 1.2);
  clipTo(g, rect(-0.1, 1.3, W + 0.2, 5.1), () => { const gr = g.createLinearGradient(0, 1.3, 0, 6.4); gr.addColorStop(0, 'rgba(20,10,30,0.45)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(40,20,5,0.25)'); g.fillStyle = gr; g.fillRect(0, 1.3, W, 5.1); plaster(g, [0, 1.3, W, 5.1], 11, 0.05);
    hatch(g, [0, 1.3, W, 1.2], { angle: Math.PI / 2, gap: 0.05, lw: 0.007, col: 'rgba(40,20,10,0.15)' }); });
  // crenellated parapet
  for (let x = -0.1; x < W; x += 0.5) fs(g, g => { g.moveTo(x, 1.32); g.lineTo(x, 1.12); g.quadraticCurveTo(x + 0.2, 0.98, x + 0.4, 1.12); g.lineTo(x + 0.4, 1.32); g.closePath(); }, '#c08c52', L * 0.8);
  fs(g, rect(-0.1, 1.3, W + 0.2, 0.14), wallD, L);
  // upper floor: jharokhas with lit lattice
  for (let i = 0; i < 7; i++) { const x = 0.95 + i * 2.15;
    fs(g, cusped(x - 0.1, 1.75, 1.2, 1.55), '#8a5e34', L * 1.1);
    fs(g, cusped(x, 1.85, 1.0, 1.45), '#ffcc78', L);
    clipTo(g, cusped(x, 1.85, 1.0, 1.45), () => { glowAt(g, x + 0.5, 2.8, 0.9, 'rgba(255,240,190,A)', 0.6); g.strokeStyle = 'rgba(90,50,20,0.75)'; g.lineWidth = 0.02; for (let k = -10; k < 10; k++) { P(g, g => { g.moveTo(x + k * 0.12, 1.8); g.lineTo(x + k * 0.12 + 1.6, 3.4); }); g.stroke(); P(g, g => { g.moveTo(x + k * 0.12, 3.4); g.lineTo(x + k * 0.12 + 1.6, 1.8); }); g.stroke(); } });
    glowAt(g, x + 0.5, 2.6, 1.3, WARM, 0.18);
    fs(g, rect(x - 0.25, 3.3, 1.5, 0.14), '#8a5e34'); for (const dx of [0.05, 0.95]) fs(g, g => { g.moveTo(x + dx - 0.05, 3.44); g.lineTo(x + dx + 0.05, 3.44); g.lineTo(x + dx, 3.7); g.closePath(); }, '#8a5e34', L * 0.7); }
  toran(g, -0.1, W + 0.1, 3.52);
  // ground floor arcade
  fs(g, rect(-0.1, 3.95, W + 0.2, 0.12), wallD, L);
  for (let i = 0; i < 8; i++) { const x = 0.25 + i * 2.0;
    fs(g, arch(x, 4.35, 1.5, 2.05), '#2a1a12', L * 1.1);
    clipTo(g, arch(x, 4.35, 1.5, 2.05), () => { g.fillStyle = 'rgba(255,190,110,0.18)'; g.fillRect(x, 5.6, 1.5, 0.8); hatch(g, [x, 4.35, 1.5, 2.05], { angle: 0.9, gap: 0.05, col: 'rgba(0,0,0,0.25)' }); });
    so(g, arch(x - 0.08, 4.27, 1.66, 2.13), L * 0.7, '#5a3a1e'); }
  // floor
  tileFloor(g, 6.4, 8, 3.2, '#8a6440', 'rgba(50,30,15,0.55)');
  fillOnly(g, rect(0, 6.4, W, 0.08), 'rgba(0,0,0,0.35)');
  // lights strung from the facade to the mandap
  lightString(g, -0.2, 2.0, 5.2, 2.85, 0.5, 14); lightString(g, 16.2, 2.0, 10.8, 2.85, 0.5, 14);
  lightString(g, -0.2, 3.7, 5.2, 2.95, 0.45, 12); lightString(g, 16.2, 3.7, 10.8, 2.95, 0.45, 12);
  // ---- mandap
  const red = '#b0182a', redD = '#7a0e1c', yel = '#f2b62a';
  glowAt(g, 8, 6.4, 3.8, WARM, 0.35);
  // platform
  fs(g, g => { g.moveTo(4.7, 6.55); g.lineTo(11.3, 6.55); g.lineTo(11.6, 7.15); g.lineTo(4.4, 7.15); g.closePath(); }, '#7a1a20');
  fs(g, rect(4.4, 7.15, 7.2, 0.3), '#5a1018'); for (let x = 4.6; x < 11.5; x += 0.35) fs(g, g => { g.moveTo(x, 7.15); g.quadraticCurveTo(x + 0.175, 7.4, x + 0.35, 7.15); }, '#e2b040', L * 0.5);
  // back pillars
  for (const x of [5.9, 10.1]) { fs(g, rect(x - 0.09, 3.3, 0.18, 3.3), '#8a5a2a'); fs(g, rect(x + 0.01, 3.3, 0.08, 3.3), 'rgba(0,0,0,0.25)', 0); for (let y = 3.6; y < 6.5; y += 0.45) flower(g, x, y, 0.07, y % 0.9 > 0.45 ? '#f08a14' : '#f6b81e'); }
  // canopy (shamiana) with scalloped edge and hanging marigold strings
  fs(g, g => { g.moveTo(4.9, 2.95); g.quadraticCurveTo(8, 1.7, 11.1, 2.95); g.lineTo(11.1, 3.3); g.lineTo(4.9, 3.3); g.closePath(); }, red, L * 1.1);
  clipTo(g, g => { g.moveTo(4.9, 2.95); g.quadraticCurveTo(8, 1.7, 11.1, 2.95); g.lineTo(11.1, 3.3); g.lineTo(4.9, 3.3); g.closePath(); }, () => { for (let i = -8; i <= 8; i++) fillOnly(g, g => { g.moveTo(8, 1.9); g.lineTo(8 + i * 0.4 - 0.12, 3.4); g.lineTo(8 + i * 0.4 + 0.12, 3.4); g.closePath(); }, i % 2 ? yel : red); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(8.6, 1.5, 3, 2); });
  for (let x = 4.9; x < 11.1; x += 0.31) fs(g, g => { g.moveTo(x, 3.3); g.quadraticCurveTo(x + 0.155, 3.55, x + 0.31, 3.3); g.closePath(); }, yel, L * 0.6);
  for (let i = 0; i < 18; i++) { const x = 5.15 + i * 0.335; marigoldString(g, x, 3.45, 3.95 + (i % 3) * 0.18, 0.055, i + 3); }
  fs(g, g => g.ellipse(8, 1.95, 0.12, 0.12, 0, 0, TAU), '#e2b040', L * 0.7); // kalash finial
  fs(g, g => { g.moveTo(7.94, 1.86); g.lineTo(8, 1.6); g.lineTo(8.06, 1.86); g.closePath(); }, '#e2b040', L * 0.6);
  // havan kund (square brick fire pit) with fire
  fs(g, g => { g.moveTo(7.35, 6.45); g.lineTo(8.65, 6.45); g.lineTo(8.8, 6.75); g.lineTo(7.2, 6.75); g.closePath(); }, '#9a4a2a'); fs(g, rect(7.2, 6.75, 1.6, 0.28), '#7a3820');
  for (let x = 7.2; x < 8.8; x += 0.2) so(g, g => { g.moveTo(x, 6.75); g.lineTo(x, 7.03); }, L * 0.4, 'rgba(0,0,0,0.4)'); so(g, g => { g.moveTo(7.2, 6.89); g.lineTo(8.8, 6.89); }, L * 0.4, 'rgba(0,0,0,0.4)');
  glowAt(g, 8, 6.1, 1.5, 'rgba(255,150,50,A)', 0.55);
  const flame = (x, h, w, col) => fs(g, g => { g.moveTo(x - w, 6.55); g.bezierCurveTo(x - w, 6.3, x - w * 0.2, 6.3 - h * 0.5, x, 6.55 - h); g.bezierCurveTo(x + w * 0.3, 6.3 - h * 0.5, x + w, 6.3, x + w, 6.55); g.closePath(); }, col, L * 0.6);
  const tongues = (cx, base, hw, h, col, seed) => { const R = rng(seed); const n = 5; fs(g, g => { g.moveTo(cx - hw, base); for (let i = 0; i < n; i++) { const xa = cx - hw + (i + 0.5) * 2 * hw / n, xb = cx - hw + (i + 1) * 2 * hw / n; const th = h * (0.55 + 0.45 * Math.sin((i + 0.5) / n * Math.PI)) * (0.8 + R() * 0.4); g.quadraticCurveTo(xa - hw * 0.25, base - th * 0.55, xa + (R() - 0.5) * 0.06, base - th); g.quadraticCurveTo(xa + hw * 0.12, base - th * 0.45, xb, base - h * 0.18 * (i < n - 1)); } g.quadraticCurveTo(cx, base + 0.04, cx - hw, base); g.closePath(); }, col, L * 0.6); };
  tongues(8, 6.5, 0.5, 0.95, '#e0461a', 5); tongues(8, 6.5, 0.38, 0.72, '#f5861e', 6); tongues(8, 6.5, 0.22, 0.42, '#ffd650', 7);
  clipTo(g, rect(7.2, 6.45, 1.6, 0.3), () => hatch(g, [7.2, 6.45, 1.6, 0.3], { angle: -0.9, gap: 0.035, col: 'rgba(40,10,0,0.35)' }));
  { const R = rng(13); for (let i = 0; i < 14; i++) { const sx = 7.6 + R() * 0.8, sy = 5.1 + R() * 0.9; g.fillStyle = `rgba(255,${180 + R() * 60 | 0},80,${0.5 + R() * 0.5})`; P(g, g => g.arc(sx, sy, 0.012 + R() * 0.015, 0, TAU)); g.fill(); } }
  // two low wooden seats (patla) and brass kalash pots at the corners
  for (const x of [6.4, 9.6]) { fs(g, g => { g.moveTo(x - 0.45, 6.7); g.lineTo(x + 0.45, 6.7); g.lineTo(x + 0.52, 6.86); g.lineTo(x - 0.52, 6.86); g.closePath(); }, '#9a6a2a'); fs(g, rect(x - 0.52, 6.86, 1.04, 0.1), '#6a4418', L * 0.8); }
  for (const x of [5.0, 11.0]) { fs(g, g => { g.moveTo(x - 0.12, 6.95); g.bezierCurveTo(x - 0.3, 6.8, x - 0.26, 6.55, x - 0.09, 6.5); g.lineTo(x + 0.09, 6.5); g.bezierCurveTo(x + 0.26, 6.55, x + 0.3, 6.8, x + 0.12, 6.95); g.closePath(); }, '#d8a840', L * 0.7);
    for (let k = -2; k <= 2; k++) fs(g, g => { g.moveTo(x, 6.5); g.quadraticCurveTo(x + k * 0.08, 6.3, x + k * 0.12, 6.25); g.quadraticCurveTo(x + k * 0.05, 6.35, x, 6.5); }, '#3e7a2a', L * 0.4);
    fs(g, g => g.arc(x, 6.38, 0.08, 0, TAU), '#9a6a2a', L * 0.5); }
  // front pillars wrapped with marigold strings, banana leaves at the base
  for (const x of [5.15, 10.85]) { fs(g, rect(x - 0.11, 3.1, 0.22, 4.05), '#9a6a32', L); fillOnly(g, rect(x + 0.02, 3.1, 0.09, 4.05), 'rgba(0,0,0,0.25)');
    for (let y = 3.3; y < 7.0; y += 0.16) flower(g, x + Math.sin(y * 6) * 0.06, y, 0.075, (Math.round(y * 6.25) % 2) ? '#f08a14' : '#f6b81e');
    for (const s of [-1, 1]) fs(g, g => { g.moveTo(x, 7.1); g.bezierCurveTo(x + s * 0.2, 6.4, x + s * 0.55, 5.6, x + s * 0.5, 4.9); g.bezierCurveTo(x + s * 0.3, 5.5, x + s * 0.1, 6.3, x, 7.1); }, '#4a8a32', L * 0.7); }
  vignette(g, 0.55);
}

// =====================================================================================
// 2. STAGE: photo stage with a marigold curtain backdrop, rose ring, two throne chairs
export function drawStage(g) {
  fillOnly(g, rect(0, 0, W, H), '#1a1014');
  // velvet backdrop + marigold curtain strings
  fs(g, rect(1.0, 0.4, 14, 5.8), '#5a0e1a', L * 1.2);
  clipTo(g, rect(1.0, 0.4, 14, 5.8), () => { for (let i = 0; i < 54; i++) { const x = 1.15 + i * 0.255; marigoldString(g, x, 0.5, 6.2, 0.07, 40 + i); } for (const [a, b] of [[1.0, 4.5], [15.0, 11.5]]) { const gr = g.createLinearGradient(a, 0, b, 0); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(Math.min(a, b), 0.4, Math.abs(b - a), 5.8); } });
  // top swag
  fs(g, rect(0.8, 0.25, 14.4, 0.3), '#e2b040', L); for (let x = 0.8; x < 15.2; x += 0.9) fs(g, g => { g.moveTo(x, 0.55); g.quadraticCurveTo(x + 0.45, 1.05, x + 0.9, 0.55); g.closePath(); }, '#9a1626', L * 0.8);
  lightString(g, 0.8, 0.35, 15.2, 0.35, 0.25, 30);
  // rose ring behind the chairs
  const cx = 8, cy = 3.2; for (let i = 0; i < 46; i++) { const a = i / 46 * TAU; const x = cx + Math.cos(a) * 2.0, y = cy + Math.sin(a) * 2.0; fs(g, g => g.arc(x, y, 0.14, 0, TAU), i % 2 ? '#f4efe2' : '#c01830', L * 0.5); so(g, g => { for (let k = 0; k <= 16; k++) { const a = k * 0.75, r = 0.02 + k * 0.0055; const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r; k ? g.lineTo(px, py) : g.moveTo(px, py); } }, L * 0.35, i % 2 ? '#b8b0a0' : '#6a0a18'); }
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; flower(g, cx + Math.cos(a) * 1.72, cy + Math.sin(a) * 1.72, 0.08, '#f6b81e'); }
  glowAt(g, cx, 3.6, 3.5, WARM, 0.25);
  // side flower stands
  for (const x of [2.4, 13.6]) { fs(g, g => { g.moveTo(x - 0.18, 6.0); g.lineTo(x + 0.18, 6.0); g.lineTo(x + 0.1, 4.6); g.lineTo(x - 0.1, 4.6); g.closePath(); }, '#d8a840'); fs(g, g => g.ellipse(x, 4.55, 0.32, 0.1, 0, 0, TAU), '#d8a840');
    const R = rng(x * 10); for (let i = 0; i < 26; i++) { const a = R() * TAU, r = R() * 0.62; fs(g, g => g.arc(x + Math.cos(a) * r, 4.0 + Math.sin(a) * r * 0.75, 0.12, 0, TAU), ['#f4efe2', '#c01830', '#f08a14'][i % 3], L * 0.45); }
    for (let k = -2; k <= 2; k++) fs(g, g => { g.moveTo(x, 4.5); g.quadraticCurveTo(x + k * 0.3, 4.4, x + k * 0.45, 4.7); g.quadraticCurveTo(x + k * 0.2, 4.55, x, 4.5); }, '#3e7a2a', L * 0.4); }
  // stage top (carpet in perspective) + front skirt
  fs(g, g => { g.moveTo(1.0, 6.2); g.lineTo(15.0, 6.2); g.lineTo(15.8, 7.0); g.lineTo(0.2, 7.0); g.closePath(); }, '#8a1424', L);
  clipTo(g, g => { g.moveTo(1.0, 6.2); g.lineTo(15.0, 6.2); g.lineTo(15.8, 7.0); g.lineTo(0.2, 7.0); g.closePath(); }, () => { so(g, g => { g.moveTo(1.5, 6.32); g.lineTo(14.5, 6.32); g.lineTo(15.2, 6.9); g.lineTo(0.8, 6.9); g.closePath(); }, 0.05, '#e2b040'); });
  fs(g, rect(0.2, 7.0, 15.6, 0.62), '#f2ead8', L); for (let x = 0.2; x < 15.7; x += 0.52) { fs(g, g => { g.moveTo(x, 7.0); g.quadraticCurveTo(x + 0.26, 7.35, x + 0.52, 7.0); g.closePath(); }, '#e2b040', L * 0.5); so(g, g => { g.moveTo(x + 0.26, 7.2); g.lineTo(x + 0.26, 7.62); }, L * 0.4, 'rgba(120,100,60,0.5)'); }
  // two throne chairs
  for (const x of [6.4, 9.6]) chair(g, x, 6.55, 1.25);
  // floor in front with petals
  fillOnly(g, rect(0, 7.62, W, H - 7.62), '#2a1a16'); const R = rng(9); for (let i = 0; i < 70; i++) { g.fillStyle = ['#c01830', '#f08a14', '#f6b81e'][i % 3]; P(g, g => g.ellipse(R() * W, 7.75 + R() * 1.2, 0.05, 0.025, R() * 3, 0, TAU)); g.fill(); }
  vignette(g, 0.5);
}
function chair(g, x, yFloor, s) {
  const gold = '#d8aa4a', goldD = '#a87e2a', vel = '#a8122a';
  // back
  const back = g => { g.moveTo(x - 0.62 * s, yFloor - 0.95 * s); g.lineTo(x - 0.62 * s, yFloor - 2.6 * s); g.bezierCurveTo(x - 0.62 * s, yFloor - 3.3 * s, x - 0.2 * s, yFloor - 3.2 * s, x, yFloor - 3.45 * s); g.bezierCurveTo(x + 0.2 * s, yFloor - 3.2 * s, x + 0.62 * s, yFloor - 3.3 * s, x + 0.62 * s, yFloor - 2.6 * s); g.lineTo(x + 0.62 * s, yFloor - 0.95 * s); g.closePath(); };
  fs(g, back, gold, L * 1.1);
  const pad = g => { g.moveTo(x - 0.45 * s, yFloor - 1.0 * s); g.lineTo(x - 0.45 * s, yFloor - 2.55 * s); g.bezierCurveTo(x - 0.45 * s, yFloor - 3.05 * s, x - 0.15 * s, yFloor - 2.95 * s, x, yFloor - 3.15 * s); g.bezierCurveTo(x + 0.15 * s, yFloor - 2.95 * s, x + 0.45 * s, yFloor - 3.05 * s, x + 0.45 * s, yFloor - 2.55 * s); g.lineTo(x + 0.45 * s, yFloor - 1.0 * s); g.closePath(); };
  fs(g, pad, vel); clipTo(g, pad, () => { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 0.1 * s, yFloor - 3.3 * s, s, 3); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { g.fillStyle = 'rgba(255,220,140,0.5)'; P(g, g => g.arc(x - 0.3 * s + i * 0.2 * s, yFloor - 2.7 * s + j * 0.28 * s, 0.022, 0, TAU)); g.fill(); } });
  fs(g, g => g.arc(x, yFloor - 3.45 * s, 0.1 * s, 0, TAU), gold, L * 0.7);
  // seat
  fs(g, g => { g.moveTo(x - 0.75 * s, yFloor - 0.95 * s); g.lineTo(x + 0.75 * s, yFloor - 0.95 * s); g.lineTo(x + 0.8 * s, yFloor - 0.7 * s); g.lineTo(x - 0.8 * s, yFloor - 0.7 * s); g.closePath(); }, vel);
  fs(g, rect(x - 0.8 * s, yFloor - 0.7 * s, 1.6 * s, 0.14 * s), gold, L * 0.9);
  // arms
  for (const sd of [-1, 1]) { fs(g, g => { g.moveTo(x + sd * 0.62 * s, yFloor - 1.55 * s); g.quadraticCurveTo(x + sd * 0.95 * s, yFloor - 1.6 * s, x + sd * 0.9 * s, yFloor - 1.25 * s); g.lineTo(x + sd * 0.82 * s, yFloor - 0.7 * s); g.lineTo(x + sd * 0.7 * s, yFloor - 0.7 * s); g.lineTo(x + sd * 0.62 * s, yFloor - 1.3 * s); g.closePath(); }, sd > 0 ? goldD : gold, L * 0.9);
    fs(g, g => g.arc(x + sd * 0.9 * s, yFloor - 1.42 * s, 0.07 * s, 0, TAU), gold, L * 0.6);
    // legs (lion-paw)
    fs(g, g => { g.moveTo(x + sd * 0.72 * s, yFloor - 0.56 * s); g.lineTo(x + sd * 0.6 * s, yFloor - 0.56 * s); g.quadraticCurveTo(x + sd * 0.66 * s, yFloor - 0.2 * s, x + sd * 0.58 * s, yFloor); g.lineTo(x + sd * 0.82 * s, yFloor); g.quadraticCurveTo(x + sd * 0.74 * s, yFloor - 0.25 * s, x + sd * 0.72 * s, yFloor - 0.56 * s); g.closePath(); }, sd > 0 ? goldD : gold, L * 0.8); }
  fillOnly(g, g => g.ellipse(x, yFloor + 0.03, 0.9 * s, 0.06, 0, 0, TAU), 'rgba(0,0,0,0.35)');
}

// =====================================================================================
// 3. CHHAT: the haveli roof at night (used SEPIA in the flashback), broken parapet where Shanti fell
export function drawChhat(g) {
  const sky = g.createLinearGradient(0, 0, 0, 5.4); sky.addColorStop(0, '#0e1630'); sky.addColorStop(1, '#3a3e5e'); g.fillStyle = sky; g.fillRect(0, 0, W, 5.6); stars(g, 140, 4.5, 8);
  glowAt(g, 12.6, 1.4, 1.8, MOON, 0.35); fs(g, g => g.arc(12.6, 1.4, 0.48, 0, TAU), '#f2ecd6', L); g.fillStyle = 'rgba(160,150,120,0.35)'; for (const [x, y, r] of [[12.45, 1.3, 0.1], [12.8, 1.55, 0.07], [12.7, 1.2, 0.05]]) { P(g, g => g.arc(x, y, r, 0, TAU)); g.fill(); }
  for (const [x, y, w] of [[3, 1.2, 2.4], [9.5, 2.2, 3]]) { fillOnly(g, g => { g.ellipse(x, y, w, 0.18, 0, 0, TAU); g.ellipse(x + w * 0.3, y - 0.12, w * 0.5, 0.16, 0, 0, TAU); }, 'rgba(120,130,170,0.35)'); }
  // distant village rooftops + temple shikhara
  const R = rng(6); let x = -0.2; while (x < W) { const w = 0.8 + R() * 1.4, h = 0.4 + R() * 0.9; fs(g, rect(x, 5.0 - h, w, h + 0.6), R() < 0.5 ? '#2a2638' : '#322c40', L * 0.7); if (R() < 0.5) { g.fillStyle = '#ffcf70'; g.fillRect(x + w * 0.4, 5.1 - h * 0.6, 0.12, 0.16); glowAt(g, x + w * 0.4 + 0.06, 5.18 - h * 0.6, 0.3, WARM, 0.35); } x += w; }
  fs(g, g => { g.moveTo(4.1, 4.4); g.bezierCurveTo(4.2, 3.6, 4.5, 3.1, 4.7, 2.9); g.bezierCurveTo(4.9, 3.1, 5.2, 3.6, 5.3, 4.4); g.closePath(); }, '#3a3248', L * 0.8); so(g, g => { g.moveTo(4.7, 2.9); g.lineTo(4.7, 2.6); }, L * 0.8); fs(g, g => { g.moveTo(4.7, 2.62); g.lineTo(4.95, 2.72); g.lineTo(4.7, 2.8); g.closePath(); }, '#b8402a', L * 0.5);
  // roof floor (lime plaster) in perspective
  fs(g, rect(-0.1, 5.75, W + 0.2, 3.4), '#8e8470', L);
  clipTo(g, rect(-0.1, 5.75, W + 0.2, 3.4), () => { plaster(g, [0, 5.75, W, 3.3], 21, 0.08); for (let i = -10; i <= 10; i++) so(g, g => { g.moveTo(8 + i * 0.9, 5.75); g.lineTo(8 + i * 2.6, 9.2); }, L * 0.35, 'rgba(60,50,40,0.35)');
    so(g, g => { g.moveTo(6, 7.2); g.lineTo(6.6, 7.5); g.lineTo(6.4, 7.9); g.lineTo(7.1, 8.4); }, L * 0.6, 'rgba(40,30,20,0.6)'); hatch(g, [0, 7.8, W, 1.4], { angle: Math.PI / 2, gap: 0.05, lw: 0.007, col: 'rgba(30,20,10,0.15)' }); });
  // parapet along the back with jaali panels; broken gap at the right (where she fell)
  const pTop = 4.95, pBot = 5.8;
  const seg = (x0, x1) => { fs(g, rect(x0, pTop, x1 - x0, pBot - pTop), '#a89a80', L); fs(g, rect(x0 - 0.05, pTop - 0.12, x1 - x0 + 0.1, 0.14), '#bcae92', L);
    clipTo(g, rect(x0, pTop, x1 - x0, pBot - pTop), () => { plaster(g, [x0, pTop, x1 - x0, 0.9], 30 + x0, 0.06); for (let jx = x0 + 0.25; jx < x1 - 0.5; jx += 0.9) { fs(g, arch(jx, pTop + 0.15, 0.55, 0.55), '#2e2a3a', L * 0.7); clipTo(g, arch(jx, pTop + 0.15, 0.55, 0.55), () => { g.strokeStyle = '#a89a80'; g.lineWidth = 0.035; for (let k = -6; k < 6; k++) { P(g, g => { g.moveTo(jx + k * 0.1, pTop + 0.1); g.lineTo(jx + k * 0.1 + 0.7, pTop + 0.8); }); g.stroke(); P(g, g => { g.moveTo(jx + k * 0.1, pTop + 0.8); g.lineTo(jx + k * 0.1 + 0.7, pTop + 0.1); }); g.stroke(); } }); } }); };
  seg(-0.1, 11.6); seg(13.4, W + 0.1);
  // broken edge: jagged bricks + fallen bricks on the floor
  for (const [x0, s] of [[11.6, 1], [13.4, -1]]) { fs(g, g => { g.moveTo(x0, pTop - 0.12); g.lineTo(x0 + s * 0.25, pTop + 0.1); g.lineTo(x0 + s * 0.12, pTop + 0.3); g.lineTo(x0 + s * 0.35, pTop + 0.5); g.lineTo(x0 + s * 0.2, pBot); g.lineTo(x0, pBot); g.closePath(); }, '#9a6a4a', L * 0.8);
    for (let i = 0; i < 4; i++) so(g, g => { g.moveTo(x0, pTop + 0.1 + i * 0.18); g.lineTo(x0 + s * 0.25, pTop + 0.1 + i * 0.18); }, L * 0.4, 'rgba(0,0,0,0.4)'); }
  fillOnly(g, rect(11.8, pBot - 0.05, 1.4, 0.06), 'rgba(0,0,0,0.4)');
  for (const [bx, by, a] of [[12.0, 6.15, 0.2], [12.6, 6.4, -0.3], [11.4, 6.6, 0.5]]) { g.save(); g.translate(bx, by); g.rotate(a); fs(g, rect(-0.2, -0.08, 0.4, 0.16), '#9a5a3a', L * 0.7); g.restore(); }
  // old wedding decoration: faded paper-flag string along the parapet
  const pts = t => [0.2 + t * 11.2, pTop - 0.3 + Math.sin(t * Math.PI * 3) * 0.06 + t * 0.05];
  so(g, g => { g.moveTo(...pts(0)); for (let i = 1; i <= 40; i++) g.lineTo(...pts(i / 40)); }, L * 0.4, '#3a2a20');
  for (let i = 0; i < 34; i++) { const [fx, fy] = pts(i / 34 + 0.01); fs(g, g => { g.moveTo(fx - 0.09, fy); g.lineTo(fx + 0.09, fy); g.lineTo(fx, fy + 0.2); g.closePath(); }, ['#c84a3a', '#e2b04a', '#4a8a5a', '#d8d0c0'][i % 4], L * 0.4); }
  // stair kiosk (mumty) on the left with a wooden door and a lantern hook
  fs(g, g => { g.moveTo(0.2, 6.9); g.lineTo(0.2, 2.6); g.lineTo(3.8, 2.6); g.lineTo(3.8, 6.9); g.closePath(); }, '#a69478', L * 1.1);
  clipTo(g, rect(0.2, 2.6, 3.6, 4.3), () => { plaster(g, [0.2, 2.6, 3.6, 4.3], 41, 0.08); fillOnly(g, rect(2.9, 2.6, 1, 4.3), 'rgba(0,0,0,0.25)'); hatch(g, [2.9, 2.6, 1, 4.3], { angle: Math.PI / 2, gap: 0.05, lw: 0.007, col: 'rgba(30,20,10,0.2)' }); });
  fs(g, rect(0.05, 2.45, 3.9, 0.18), '#8a7a60', L);
  fs(g, arch(1.05, 3.6, 1.5, 3.3), '#5a3a22', L * 1.1); clipTo(g, arch(1.05, 3.6, 1.5, 3.3), () => { for (let k = 1; k < 4; k++) so(g, g => { g.moveTo(1.05 + k * 0.375, 3.6); g.lineTo(1.05 + k * 0.375, 6.9); }, L * 0.5, 'rgba(0,0,0,0.45)'); for (const y of [4.5, 5.7]) fs(g, rect(1.05, y, 1.5, 0.1), '#4a2e1a', L * 0.5); });
  fs(g, g => g.arc(2.42, 5.3, 0.05, 0, TAU), '#c8a050', L * 0.5);
  vignette(g, 0.55);
}

// =====================================================================================
// 4. STORE: dim store room, bare bulb, moon beam through a barred window, shelves, the old sandook
export function drawStore(g) {
  const wall = '#5a4a3a';
  fs(g, rect(-0.1, -0.1, W + 0.2, 6.5), wall, L);
  clipTo(g, rect(-0.1, -0.1, W + 0.2, 6.5), () => { plaster(g, [0, 0, W, 6.4], 51, 0.1); const R = rng(52); for (let i = 0; i < 5; i++) { const sx = 1 + R() * 14, sw = 0.5 + R() * 0.8, sh = 1.5 + R() * 2; const gr = g.createLinearGradient(0, 0, 0, sh); gr.addColorStop(0, 'rgba(30,25,15,0.22)'); gr.addColorStop(1, 'rgba(30,25,15,0)'); g.fillStyle = gr; P(g, g => { g.moveTo(sx - sw, 0); g.lineTo(sx + sw, 0); g.quadraticCurveTo(sx + sw * 0.6, sh * 0.6, sx, sh); g.quadraticCurveTo(sx - sw * 0.6, sh * 0.6, sx - sw, 0); }); g.fill(); } // damp stains
    so(g, g => { g.moveTo(5.2, 0.4); g.lineTo(5.5, 1.0); g.lineTo(5.3, 1.5); g.lineTo(5.7, 2.2); }, L * 0.6, 'rgba(20,15,10,0.6)'); hatch(g, [0, 0, W, 6.4], { angle: Math.PI / 2, gap: 0.06, lw: 0.007, col: 'rgba(20,15,10,0.12)' }); });
  // barred window top-right with a cold moon beam
  fs(g, rect(12.0, 1.0, 1.8, 1.4), '#1a2236', L * 1.1); fs(g, rect(11.85, 2.4, 2.1, 0.15), '#6a5a48', L);
  clipTo(g, rect(12.0, 1.0, 1.8, 1.4), () => glowAt(g, 12.9, 1.5, 1.2, MOON, 0.5)); for (let k = 1; k < 6; k++) fs(g, rect(12.0 + k * 0.3 - 0.025, 1.0, 0.05, 1.4), '#2a2a2e', L * 0.4);
  g.save(); g.globalCompositeOperation = 'lighter'; fillOnly(g, g => { g.moveTo(12.0, 1.0); g.lineTo(13.8, 1.0); g.lineTo(11.2, 8.0); g.lineTo(7.6, 8.0); g.closePath(); }, 'rgba(120,140,190,0.10)'); g.restore();
  // shelves on the left with dusty trunks, brass pots, bottles
  for (const y of [2.2, 3.6]) { fs(g, rect(0.2, y, 5.2, 0.14), '#4a3220', L); for (const bx of [0.5, 5.0]) fs(g, g => { g.moveTo(bx, y + 0.14); g.lineTo(bx + 0.2, y + 0.14); g.lineTo(bx + 0.1, y + 0.5); g.closePath(); }, '#4a3220', L * 0.7); }
  fs(g, rect(0.5, 1.45, 1.5, 0.75), '#5a6a72', L); fs(g, rect(0.5, 1.45, 1.5, 0.12), '#6a7a82', L * 0.7); fs(g, rect(1.15, 1.7, 0.2, 0.15), '#c8b070', L * 0.5);
  fs(g, rect(2.2, 1.7, 1.2, 0.5), '#7a3a2a', L); for (const [bx, h, col] of [[3.7, 0.55, '#3a5a3a'], [4.0, 0.45, '#4a3a5a'], [4.3, 0.62, '#3a4a5a']]) { fs(g, g => { g.moveTo(bx - 0.1, 2.2); g.lineTo(bx - 0.1, 2.2 - h * 0.6); g.quadraticCurveTo(bx - 0.1, 2.2 - h * 0.75, bx - 0.04, 2.2 - h * 0.8); g.lineTo(bx - 0.04, 2.2 - h); g.lineTo(bx + 0.04, 2.2 - h); g.lineTo(bx + 0.04, 2.2 - h * 0.8); g.quadraticCurveTo(bx + 0.1, 2.2 - h * 0.75, bx + 0.1, 2.2 - h * 0.6); g.lineTo(bx + 0.1, 2.2); g.closePath(); }, col, L * 0.6); }
  for (const [bx, r] of [[0.9, 0.3], [1.7, 0.25], [2.5, 0.35]]) { fs(g, g => { g.moveTo(bx - r * 0.45, 3.6); g.bezierCurveTo(bx - r * 1.25, 3.55, bx - r * 1.2, 3.6 - r * 1.25, bx - r * 0.32, 3.6 - r * 1.45); g.lineTo(bx - r * 0.3, 3.6 - r * 1.75); g.lineTo(bx - r * 0.5, 3.6 - r * 1.85); g.lineTo(bx + r * 0.5, 3.6 - r * 1.85); g.lineTo(bx + r * 0.3, 3.6 - r * 1.75); g.lineTo(bx + r * 0.32, 3.6 - r * 1.45); g.bezierCurveTo(bx + r * 1.2, 3.6 - r * 1.25, bx + r * 1.25, 3.55, bx + r * 0.45, 3.6); g.closePath(); }, '#b08a3a', L * 0.7); so(g, g => { g.moveTo(bx - r * 0.33, 3.6 - r * 1.45); g.lineTo(bx + r * 0.33, 3.6 - r * 1.45); }, L * 0.4); g.fillStyle = 'rgba(255,240,200,0.25)'; P(g, g => g.ellipse(bx - r * 0.45, 3.6 - r, r * 0.12, r * 0.3, 0, 0, TAU)); g.fill(); }
  fs(g, rect(3.3, 2.9, 1.8, 0.7), '#3e4a52', L); fs(g, rect(3.3, 2.9, 1.8, 0.1), '#4e5a62', L * 0.6);
  // cobwebs in the corners
  for (const [cx, sx] of [[0, 1], [W, -1]]) { for (let i = 0; i < 6; i++) so(g, g => { g.moveTo(cx, 0); g.lineTo(cx + sx * Math.cos(i * 0.28) * 1.4, Math.sin(i * 0.28) * 1.4); }, L * 0.3, 'rgba(220,220,210,0.35)'); for (let r = 0.3; r < 1.4; r += 0.28) so(g, g => { for (let i = 0; i <= 5; i++) { const a = i * 0.28; const px = cx + sx * Math.cos(a) * r, py = Math.sin(a) * r; i ? g.quadraticCurveTo(cx + sx * Math.cos(a - 0.14) * r * 0.9, Math.sin(a - 0.14) * r * 0.9, px, py) : g.moveTo(px, py); } }, L * 0.3, 'rgba(220,220,210,0.3)'); }
  // bare bulb on a wire, warm pool of light
  so(g, g => { g.moveTo(8.2, -0.1); g.lineTo(8.2, 1.3); }, L * 0.6, '#1a1410'); fs(g, rect(8.12, 1.25, 0.16, 0.16), '#3a3028', L * 0.6);
  glowAt(g, 8.2, 1.6, 4.5, WARM, 0.35); glowAt(g, 8.2, 1.6, 0.6, 'rgba(255,240,200,A)', 0.8); fs(g, g => g.ellipse(8.2, 1.58, 0.13, 0.17, 0, 0, TAU), '#fff0c0', L * 0.5);
  // floor: old stone slabs
  fs(g, rect(-0.1, 6.4, W + 0.2, 2.7), '#3e3228', L); clipTo(g, rect(-0.1, 6.4, W + 0.2, 2.7), () => { plaster(g, [0, 6.4, W, 2.7], 61, 0.1); for (let i = -8; i <= 8; i++) so(g, g => { g.moveTo(8 + i * 1.1, 6.4); g.lineTo(8 + i * 2.8, 9.2); }, L * 0.4, 'rgba(0,0,0,0.4)'); for (const y of [6.8, 7.5, 8.5]) so(g, g => { g.moveTo(0, y); g.lineTo(W, y); }, L * 0.4, 'rgba(0,0,0,0.4)');
    const R = rng(62); for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(200,190,170,0.08)'; g.fillRect(R() * W, 6.4 + R() * 2.7, 0.02, 0.02); } });
  fillOnly(g, rect(0, 6.4, W, 0.1), 'rgba(0,0,0,0.4)');
  // rolled mattress + broken chair on the left
  fs(g, g => g.roundRect(0.6, 5.6, 2.4, 0.85, 0.42), '#8a7a5a', L); for (let k = 1; k < 5; k++) so(g, g => { g.moveTo(0.6 + k * 0.48, 5.62); g.lineTo(0.6 + k * 0.48, 6.43); }, L * 0.5, 'rgba(0,0,0,0.3)'); fs(g, g => g.ellipse(0.95, 6.02, 0.3, 0.4, 0, 0, TAU), '#9a8a6a', L * 0.8); so(g, g => g.ellipse(0.95, 6.02, 0.15, 0.2, 0, 0, TAU), L * 0.5, 'rgba(0,0,0,0.4)');
  fs(g, rect(3.4, 4.6, 0.12, 2.0), '#5a3a20', L * 0.8); fs(g, rect(4.4, 4.6, 0.12, 2.0), '#5a3a20', L * 0.8); fs(g, rect(3.4, 5.5, 1.12, 0.12), '#6a4a28', L * 0.8); for (let k = 0; k < 3; k++) fs(g, rect(3.45, 4.75 + k * 0.22, 1.02, 0.07), '#6a4a28', L * 0.5); fs(g, rect(4.4, 5.62, 0.12, 0.98), '#5a3a20', L * 0.8); fs(g, g => { g.moveTo(3.4, 5.62); g.lineTo(3.52, 5.62); g.lineTo(3.7, 6.2); g.lineTo(3.58, 6.25); g.closePath(); }, '#5a3a20', L * 0.7); // one leg broken
  // old framed photos leaning on the wall (faces turned to the wall: just the backs + one dusty frame)
  fs(g, g => { g.moveTo(13.6, 6.45); g.lineTo(13.9, 4.9); g.lineTo(15.1, 4.9); g.lineTo(15.3, 6.45); g.closePath(); }, '#6a4a2a', L); fs(g, g => { g.moveTo(13.85, 6.3); g.lineTo(14.08, 5.08); g.lineTo(14.92, 5.08); g.lineTo(15.08, 6.3); g.closePath(); }, '#8a8070', L * 0.7);
  // the SANDOOK: big old wooden trunk with iron straps, brass corners, hasp + padlock; photo album on top
  sandook(g, 9.8, 6.75, 1.0);
  fs(g, g => { g.moveTo(8.4, 4.98); g.lineTo(9.5, 4.92); g.lineTo(9.62, 5.06); g.lineTo(8.5, 5.14); g.closePath(); }, '#4a2a2a', L * 0.7); fs(g, g => { g.moveTo(8.5, 5.14); g.lineTo(9.62, 5.06); g.lineTo(9.62, 5.12); g.lineTo(8.5, 5.2); g.closePath(); }, '#e8e0cc', L * 0.4);
  vignette(g, 0.65);
}
export function sandook(g, cx, yFloor, s = 1) {
  const w = 3.6 * s, h = 1.75 * s, x0 = cx - w / 2, top = yFloor - h;
  const wood = '#6a3e1e', woodD = '#4a2a12', iron = '#2a2a2c', brass = '#b88a3a';
  // lid (slightly curved top)
  fs(g, g => { g.moveTo(x0 - 0.06, top + 0.45); g.lineTo(x0 - 0.06, top + 0.12); g.quadraticCurveTo(cx, top - 0.18, x0 + w + 0.06, top + 0.12); g.lineTo(x0 + w + 0.06, top + 0.45); g.closePath(); }, woodD, L * 1.1);
  fs(g, rect(x0, top + 0.45, w, h - 0.45), wood, L * 1.1);
  clipTo(g, rect(x0, top + 0.45, w, h - 0.45), () => { for (let k = 1; k < 5; k++) so(g, g => { g.moveTo(x0, top + 0.45 + k * (h - 0.45) / 5); g.lineTo(x0 + w, top + 0.45 + k * (h - 0.45) / 5); }, L * 0.45, 'rgba(0,0,0,0.35)'); const R = rng(70); for (let i = 0; i < 30; i++) so(g, g => { const y = top + 0.5 + R() * (h - 0.5), x = x0 + R() * w; g.moveTo(x, y); g.quadraticCurveTo(x + 0.2, y - 0.03, x + 0.4, y); }, L * 0.3, 'rgba(0,0,0,0.25)');
    fillOnly(g, rect(cx + w * 0.22, top, w, h), 'rgba(0,0,0,0.25)'); });
  // iron straps
  for (const fx of [0.18, 0.82]) { const x = x0 + w * fx; fs(g, g => { g.moveTo(x - 0.1, top + 0.05 - (fx - 0.5) * 0); g.lineTo(x + 0.1, top + 0.05); g.lineTo(x + 0.1, yFloor); g.lineTo(x - 0.1, yFloor); g.closePath(); }, iron, L * 0.8); for (let y = top + 0.25; y < yFloor; y += 0.35) fs(g, g => g.arc(x, y, 0.03, 0, TAU), '#6a6a6a', L * 0.3); }
  fs(g, rect(x0 - 0.06, top + 0.42, w + 0.12, 0.08), iron, L * 0.8);
  // brass corners
  for (const [x, y, sx, sy] of [[x0, top + 0.5, 1, 1], [x0 + w, top + 0.5, -1, 1], [x0, yFloor, 1, -1], [x0 + w, yFloor, -1, -1]]) fs(g, g => { g.moveTo(x, y); g.lineTo(x + sx * 0.32, y); g.lineTo(x, y + sy * 0.32); g.closePath(); }, brass, L * 0.6);
  // hasp + padlock
  fs(g, rect(cx - 0.12, top + 0.3, 0.24, 0.45), brass, L * 0.7); so(g, g => g.arc(cx, top + 0.82, 0.1, Math.PI, TAU), L * 1.4, '#7a6a4a'); fs(g, g => g.roundRect(cx - 0.15, top + 0.82, 0.3, 0.3, 0.05), brass, L * 0.7); fs(g, g => g.arc(cx, top + 0.95, 0.03, 0, TAU), '#1a1410', 0);
  // side handle
  so(g, g => { g.moveTo(x0 + 0.05, top + 0.8); g.quadraticCurveTo(x0 - 0.2, top + 0.95, x0 + 0.05, top + 1.1); }, L * 1.4, iron);
  fillOnly(g, g => g.ellipse(cx, yFloor + 0.05, w * 0.55, 0.1, 0, 0, TAU), 'rgba(0,0,0,0.45)');
  // dust on the lid
  const R = rng(71); for (let i = 0; i < 120; i++) { g.fillStyle = 'rgba(210,200,180,0.18)'; g.fillRect(x0 + R() * w, top + R() * 0.4, 0.02, 0.02); }
}
export const ENV = { aangan: drawAangan, stage: drawStage, chhat: drawChhat, store: drawStore };

// convert a finished plate to sepia (flashback)
export function sepia(g) { const c = g.canvas, x = c.getContext('2d'); const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const l = 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]; a[i] = Math.min(255, l * 1.07 + 22); a[i + 1] = Math.min(255, l * 0.9 + 10); a[i + 2] = Math.min(255, l * 0.66); }
  x.putImageData(d, 0, 0); }
