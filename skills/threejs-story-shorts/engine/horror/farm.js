// Khet ka Bijooka: field sets, the scarecrow (full body + bust), dogs, window, straw hand, charcoal hand.
import * as THREE from 'three';
import { TAU, rng } from './lib.js';
import { K, LW, fillStroke, strokeOnly, clipTo, hatch } from './bust.js';
import * as S from './sets.js';

const P = (g, f) => { g.beginPath(); f(g); };
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const layer = S.layer;

export const FPAL = {
  day: { skyTop: '#d9925a', skyBot: '#f3d39a', cloud: '#eab47e', cloud2: '#f6d6a8', moon: '#fff2d0', ground: '#7a5634', ground2: '#694a2c', wall: '#c49a6a', wallSh: '#9a744c', roof: '#8a4a30', roofSh: '#5a2e20', wood: '#6a4a30', tree: '#4e5a34', far: '#9a8a62', crop: '#b08a44', cropS: '#86682e', head: '#9a6a34', night: false },
  night: { ...S.PAL.night, far: '#16233a', crop: '#1c2a26', cropS: '#141e1c', head: '#343a30', night: true },
  dawn: { ...S.PAL.dawn, far: '#5a4a5e', crop: '#5a5246', cropS: '#463e3a', head: '#76664e', night: false },
};

// ---------- field backdrop pieces ----------
function treeLine(pal, seed) {
  return layer(46, 5, 40, g => {
    const R = rng(seed); g.fillStyle = pal.far;
    g.fillRect(0, 4.2, 46, 0.8);
    for (let i = 0; i < 46; i++) { const x = i + R() * 0.6, kind = R();
      if (kind < 0.55) { const h = 1.4 + R() * 1.1; g.fillRect(x - 0.04, 4.3 - h * 0.5, 0.08, h * 0.5); P(g, g => { g.ellipse(x, 4.3 - h * 0.62, 0.55 + R() * 0.3, 0.28 + R() * 0.12, 0, 0, TAU); }); g.fill(); P(g, g => g.ellipse(x + 0.3, 4.3 - h * 0.5, 0.35, 0.2, 0, 0, TAU)); g.fill(); } // khejri
      else if (kind < 0.85) { P(g, g => g.ellipse(x, 4.2, 0.4 + R() * 0.4, 0.25 + R() * 0.15, 0, Math.PI, 0)); g.fill(); } // ber bush
      else { const w = 0.6 + R() * 0.4; g.fillRect(x, 3.6, w, 0.7); P(g, g => { g.moveTo(x - 0.1, 3.6); g.lineTo(x + w / 2, 3.25); g.lineTo(x + w + 0.1, 3.6); g.closePath(); }); g.fill(); } // far hut
    }
  }, 23, 5);
}
// rows of bajra stalks with seed heads
export function cropLayer(len, h, pal, seed, o = {}) {
  return layer(len, h + 0.3, o.ppu || 70, g => {
    const R = rng(seed), base = h + 0.3, gap = o.gap || null;
    const n = Math.floor(len / (o.step || 0.09));
    for (let i = 0; i < n; i++) {
      const x = i * (len / n) + (R() - 0.5) * 0.06;
      if (gap && x > gap[0] && x < gap[1]) continue;
      const hh = h * (0.7 + R() * 0.3), lean = (R() - 0.5) * 0.18, tx = x + lean, ty = base - hh;
      const dk = 0.75 + R() * 0.35;
      strokeOnly(g, g => { g.moveTo(x, base); g.quadraticCurveTo(x + lean * 0.3, base - hh * 0.5, tx, ty); }, 0.022 * (o.thick || 1), new THREE.Color(pal.crop).multiplyScalar(dk).getStyle());
      for (let k = 0; k < 3; k++) { const yy = base - hh * (0.25 + k * 0.22), s = R() < 0.5 ? -1 : 1, L = 0.25 + R() * 0.25;
        fillStroke(g, g => { g.moveTo(x + lean * (0.25 + k * 0.2), yy); g.quadraticCurveTo(x + s * L * 0.6, yy - 0.12, x + s * L, yy + 0.06 + R() * 0.05); g.quadraticCurveTo(x + s * L * 0.55, yy - 0.06, x + lean * (0.25 + k * 0.2), yy + 0.03); g.closePath(); }, new THREE.Color(pal.cropS).multiplyScalar(dk).getStyle(), LW * 0.5); }
      fillStroke(g, g => g.ellipse(tx, ty - 0.08, 0.035, 0.13, lean, 0, TAU), new THREE.Color(pal.head).multiplyScalar(dk).getStyle(), LW * 0.5);
      if (!pal.night) { g.fillStyle = 'rgba(255,240,200,0.25)'; P(g, g => g.ellipse(tx - 0.01, ty - 0.1, 0.012, 0.08, lean, 0, TAU)); g.fill(); }
    }
    if (o.fade) { const gr = g.createLinearGradient(0, 0, 0, base); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${o.fade})`); g.fillStyle = gr; g.globalCompositeOperation = 'source-atop'; g.fillRect(0, 0, len, base); g.globalCompositeOperation = 'source-over'; }
  }, len / 2, h + 0.3);
}
export function oneHut(pal, seed = 3, lit = false, w = 2.4, h = 2.1) {
  return layer(w + 0.8, h + 0.4, 110, g => { const R = rng(seed); S.hut(g, 0.4, h + 0.35, w, h, pal, R, lit); S.tulsi(g, w + 0.62, h + 0.35, 1); }, (w + 0.8) / 2, h + 0.35);
}
// the field: sky, tree line, Bhola's hut, crop rows, ground. Scarecrow is added by the shot.
export function fieldScene(pal, o = {}) {
  const g0 = new THREE.Group();
  g0.add(at(S.sky(70, 34, pal, { moon: null, stars: pal.night }), 0, 8, -44));
  if (pal.night && o.moon !== false) { const mm = S.sky(4, 4, pal, { moon: [0, 0], stars: false }); mm.children[0].visible = false; g0.add(at(mm, o.moonX ?? 1.6, o.moonY ?? 8.4, -30)); }
  if (!pal.night) { g0.add(at(S.glowPlane(16, pal === FPAL.dawn ? '#ffb090' : '#ffd890', 0.55), o.sunX ?? -4, 4.2, -40)); }
  const c1 = S.cloudBand(50, pal, 3); g0.add(at(c1, 0, 10.5, -40)); const c2 = S.cloudBand(50, pal, 8, { opacity: 0.7 }); g0.add(at(c2, 3, 8.4, -38)); g0.userData.clouds = [c1, c2];
  g0.add(at(treeLine(pal, 4), 0, -0.2, -24));
  const hutL = oneHut(pal, 5, pal.night && o.hutLit !== false); if (pal.night) hutL.traverse(m => { if (m.material) m.material.color.setRGB(0.24, 0.27, 0.4); }); g0.add(at(hutL, o.hutX ?? -3.4, 0, o.hutZ ?? -9)); g0.userData.hut = hutL;
  const rows = [];
  const add = (r, x, z) => { g0.add(at(r, x, 0, z)); rows.push(r); return r; };
  add(cropLayer(34, 1.2, pal, 11, { step: 0.07, ppu: 50 }), 0, -12);
  add(cropLayer(30, 1.4, pal, 12, { step: 0.08, ppu: 60 }), 0.4, -6.5);
  add(cropLayer(26, 1.55, pal, 13, { step: 0.1, gap: o.gap || [12.2, 13.8] }), 0, -3.4);
  if (o.front !== false) add(cropLayer(14, 1.0, pal, 14, { step: 0.16, gap: [4.6, 9.4], thick: 1.5, fade: 0.55 }), 0, 2.4);
  g0.userData.rows = rows;
  g0.add(at(S.ground(60, 40, pal), 0, 0, -14));
  if (o.front !== false) g0.add(at(foregroundTufts(14, pal, 5), 0, 0, 4.2));
  // ploughed furrows near camera
  g0.add(at(layer(16, 10, 50, g => { const R = rng(6); for (let i = 0; i < 26; i++) { const y = i * 0.4; strokeOnly(g, g => { g.moveTo(0, y); g.lineTo(16, y + (R() - 0.5) * 0.1); }, 0.05, 'rgba(0,0,0,0.2)'); } }, 8, 5), 0, 0.005, -1).rotateX(-Math.PI / 2));
  g0.userData.update = t => { c1.position.x = t * 0.25; c2.position.x = 3 + t * 0.4; rows.forEach((r, i) => { r.position.x = (i === 1 ? 0.4 : 0) + Math.sin(t * 1.1 + i) * 0.015 * (i + 1); }); };
  return g0;
}

// ---------- charcoal marks on a pot ----------
function charcoal(g, f, w, alpha = 0.92) {
  for (const [dx, dy, a] of [[0, 0, alpha], [0.006, -0.004, alpha * 0.5], [-0.005, 0.005, alpha * 0.45]]) { g.save(); g.translate(dx, dy); P(g, f); g.lineWidth = w; g.strokeStyle = `rgba(14,10,10,${a})`; g.stroke(); g.restore(); }
}
// a hand-scribbled charcoal eye: uneven smudge + 7 looping strokes + grain, so it reads as drawn, not as a hole
function scribbleEye(g, ex, ey, rx, ry, seed) { // crayon-style charcoal scribble: jagged blob, zig-zag strokes with clay showing through, overshoot streaks
  const R = rng(seed);
  const sm = g.createRadialGradient(ex, ey, rx * 0.6, ex, ey, rx * 1.6); sm.addColorStop(0, 'rgba(25,14,10,0.35)'); sm.addColorStop(1, 'rgba(25,14,10,0)');
  g.fillStyle = sm; P(g, g => g.ellipse(ex, ey, rx * 1.6, ry * 1.6, 0, 0, TAU)); g.fill();
  const blob = g => { const n = 14; for (let i = 0; i <= n; i++) { const a = i / n * TAU, r = 0.78 + R() * 0.3; const x = ex + Math.cos(a) * rx * r, y = ey + Math.sin(a) * ry * r; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
  g.fillStyle = 'rgba(20,12,10,0.38)'; P(g, blob); g.fill();
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let pass = 0; pass < 2; pass++) { // two layers of back-and-forth strokes at different angles
    const ang = pass ? 0.9 : -0.5, ca = Math.cos(ang), sa = Math.sin(ang), n = 9;
    P(g, g => { for (let i = 0; i <= n; i++) { const v = (i / n - 0.5) * 2 * 0.95, L = Math.sqrt(Math.max(0, 1 - v * v)) * (0.9 + R() * 0.35), sd = i % 2 ? 1 : -1;
      const px = ex + (-sa * v * rx) + ca * sd * L * rx, py = ey + (ca * v * ry) + sa * sd * L * ry; i ? g.lineTo(px + (R() - 0.5) * rx * 0.1, py + (R() - 0.5) * ry * 0.1) : g.moveTo(px, py); } });
    g.lineWidth = rx * (pass ? 0.13 : 0.17); g.strokeStyle = `rgba(14,9,8,${pass ? 0.7 : 0.85})`; g.stroke(); }
  for (let k = 0; k < 2; k++) { const a0 = R() * TAU; P(g, g => g.ellipse(ex + (R() - 0.5) * rx * 0.1, ey, rx * (0.95 + k * 0.08), ry * (0.92 + k * 0.1), R() * 0.5, a0, a0 + TAU * (0.6 + R() * 0.3))); g.lineWidth = rx * 0.08; g.strokeStyle = 'rgba(14,9,8,0.75)'; g.stroke(); }
  for (let k = 0; k < 3; k++) { const a = R() * TAU; P(g, g => { g.moveTo(ex + Math.cos(a) * rx * 0.9, ey + Math.sin(a) * ry * 0.9); g.lineTo(ex + Math.cos(a + 0.15) * rx * 1.25, ey + Math.sin(a + 0.15) * ry * 1.25); }); g.lineWidth = rx * 0.06; g.strokeStyle = 'rgba(14,9,8,0.5)'; g.stroke(); } // overshoot streaks
  g.lineCap = 'butt';
}
// face marks centred at (cx, cy), scale s; mode: blank | e1 | e2 | eyes | evil | turn ; look = pupil offset
function potFace(g, cx, cy, s, mode, o = {}) {
  if (mode === 'blank') return;
  const sh = o.turn ? 0.13 * s : 0, sq = o.turn ? 0.75 : 1;
  const eye = (side) => { const ex = cx + sh + side * 0.2 * s * sq, ey = cy - 0.02 * s, r = 0.085 * s;
    scribbleEye(g, ex, ey, r * sq * (side > 0 && o.turn ? 0.85 : 1), r * 1.05, 7 + side * 3);
    if (mode === 'evil') { const lx = (o.look || 0) * 0.025 * s; g.fillStyle = '#f4f0e0'; P(g, g => g.arc(ex + lx, ey + 0.005, r * 0.32, 0, TAU)); g.fill(); g.fillStyle = '#c0281c'; P(g, g => g.arc(ex + lx, ey + 0.005, r * 0.16, 0, TAU)); g.fill(); }
    if (mode === 'evil') charcoal(g, g => { g.moveTo(ex - side * 0.11 * s * sq, ey - 0.16 * s); g.lineTo(ex + side * 0.07 * s * sq, ey - 0.1 * s); }, 0.03 * s);
  };
  if (mode !== 'e1' && mode !== 'e2' && mode !== 'eyes' && mode !== 'evil' && mode !== 'turn') return;
  eye(-1); if (mode !== 'e1') eye(1);
  if (mode === 'eyes' || mode === 'evil' || mode === 'turn') {
    const my = cy + 0.2 * s, mw = (mode === 'evil' ? 0.3 : 0.24) * s * sq, mx = cx + sh;
    charcoal(g, g => { g.moveTo(mx - mw, my - 0.03 * s); g.quadraticCurveTo(mx, my + 0.14 * s, mx + mw, my - 0.03 * s); }, 0.03 * s);
    const n = mode === 'evil' ? 9 : 6;
    for (let i = 1; i < n; i++) { const t = i / n, x = mx - mw + t * 2 * mw, y = my - 0.03 * s + Math.sin(t * Math.PI) * 0.07 * s; charcoal(g, g => { g.moveTo(x, y - 0.04 * s); g.lineTo(x, y + 0.04 * s); }, 0.015 * s); }
    charcoal(g, g => { g.moveTo(cx + sh - 0.02 * s, cy + 0.06 * s); g.lineTo(cx + sh + 0.02 * s, cy + 0.1 * s); }, 0.02 * s, 0.6); // nose tick
  }
}
// clay pot head with a torn cloth turban
function potHead(g, cx, cy, rx, ry, pal, mode, o = {}) {
  const terr = o.terr || '#a8532e', terrS = '#7a3a20';
  const pot = g => g.ellipse(cx, cy, rx, ry, 0, 0, TAU);
  fillStroke(g, pot, terr, LW * 1.6 * (rx / 0.6));
  clipTo(g, pot, () => {
    g.fillStyle = terrS; P(g, g => { g.ellipse(cx + rx * 0.55, cy + ry * 0.1, rx * 0.75, ry * 1.1, 0, 0, TAU); }); g.fill();
    hatch(g, [cx + rx * 0.1, cy - ry, rx, ry * 2], { angle: Math.PI / 2, gap: 0.03 * (rx / 0.6), lw: 0.005 * (rx / 0.6), col: 'rgba(40,15,5,0.3)', seed: 4 });
    g.fillStyle = 'rgba(255,220,180,0.18)'; P(g, g => g.ellipse(cx - rx * 0.45, cy - ry * 0.35, rx * 0.22, ry * 0.3, -0.5, 0, TAU)); g.fill();
    // fired bands + lime dots painted round the belly
    strokeOnly(g, g => { g.ellipse(cx, cy + ry * 0.55, rx * 1.02, ry * 0.25, 0, 0.15, Math.PI - 0.15); }, LW * 1.2 * (rx / 0.6), 'rgba(60,20,10,0.6)');
    g.fillStyle = 'rgba(230,220,190,0.75)'; for (let k = 0; k < 9; k++) { const a = 0.35 + k * 0.3; P(g, g => g.arc(cx + Math.cos(a) * rx * 0.92, cy + ry * 0.55 + Math.sin(a) * ry * 0.22, 0.012 * (rx / 0.6), 0, TAU)); g.fill(); }
    // chips + crack
    strokeOnly(g, g => { g.moveTo(cx + rx * 0.3, cy - ry * 0.9); g.lineTo(cx + rx * 0.22, cy - ry * 0.6); g.lineTo(cx + rx * 0.34, cy - ry * 0.4); }, LW * 0.8 * (rx / 0.6), 'rgba(30,10,5,0.8)');
    potFace(g, cx, cy, rx / 0.6 * 0.9, mode, o);
  });
  // wrapped cloth turban: 4 overlapping bands that follow the head curve, a twisted knot at the front-left, a hanging tail
  const k = rx / 0.6, top = cy - ry, cloth = o.cloth || '#c4a86a', clothS = '#9a8250', clothD = '#6e5a34';
  const tail = g => { g.moveTo(cx - rx * 0.62, cy - ry * 0.62); g.bezierCurveTo(cx - rx * 1.12, cy - ry * 0.45, cx - rx * 1.2, cy + ry * 0.15, cx - rx * 1.08, cy + ry * 0.55); g.lineTo(cx - rx * 0.98, cy + ry * 0.46); g.lineTo(cx - rx * 0.93, cy + ry * 0.6); g.bezierCurveTo(cx - rx * 0.98, cy + ry * 0.1, cx - rx * 0.9, cy - ry * 0.3, cx - rx * 0.5, cy - ry * 0.5); g.closePath(); };
  fillStroke(g, tail, clothS, LW * 1.2 * k);
  clipTo(g, tail, () => { for (let i = 0; i < 3; i++) strokeOnly(g, g => { g.moveTo(cx - rx * (0.65 + i * 0.12), cy - ry * 0.55); g.quadraticCurveTo(cx - rx * (1.0 + i * 0.05), cy - ry * 0.1, cx - rx * (0.98 + i * 0.03), cy + ry * 0.5); }, LW * 0.5 * k, clothD); });
  for (let i = 0; i < 4; i++) { // bands from the top down, each a curved strip wider at the front
    const y0 = top - ry * 0.12 + i * ry * 0.13, wd = rx * (0.72 + i * 0.1), th = ry * 0.17, tilt = (i % 2 ? 1 : -1) * ry * 0.04;
    const band = g => { g.moveTo(cx - wd, y0 + th * 0.9 + tilt); g.bezierCurveTo(cx - wd * 0.6, y0 - th * 0.7, cx + wd * 0.6, y0 - th * 0.7 - tilt, cx + wd, y0 + th * 0.8 - tilt);
      g.lineTo(cx + wd * 0.98, y0 + th * 1.8 - tilt); g.bezierCurveTo(cx + wd * 0.6, y0 + th * 0.4 - tilt, cx - wd * 0.6, y0 + th * 0.4 + tilt, cx - wd * 0.98, y0 + th * 1.9 + tilt); g.closePath(); };
    fillStroke(g, band, i % 2 ? cloth : new THREE.Color(cloth).multiplyScalar(0.93).getStyle(), LW * 1.1 * k);
    clipTo(g, band, () => { g.fillStyle = clothS; g.fillRect(cx + wd * 0.35, y0 - th * 2, wd, th * 5); hatch(g, [cx + wd * 0.4, y0 - th, wd * 0.6, th * 3], { angle: Math.PI / 2, gap: 0.022 * k, lw: 0.004 * k, col: 'rgba(40,25,10,0.35)', seed: i });
      for (let f = 0; f < 3; f++) strokeOnly(g, g => { const fx = cx - wd * 0.7 + f * wd * 0.55; g.moveTo(fx, y0 + th * 0.2); g.quadraticCurveTo(fx + wd * 0.1, y0 + th * 0.6, fx + wd * 0.18, y0 + th * 1.3); }, LW * 0.5 * k, clothD); });
  }
  // knot
  const kx = cx - rx * 0.55, ky = cy - ry * 0.62;
  fillStroke(g, g => g.ellipse(kx, ky, rx * 0.13, ry * 0.11, -0.4, 0, TAU), clothS, LW * 1.1 * k);
  strokeOnly(g, g => { g.moveTo(kx - rx * 0.1, ky - ry * 0.03); g.quadraticCurveTo(kx, ky + ry * 0.05, kx + rx * 0.09, ky - ry * 0.06); }, LW * 0.6 * k, clothD);
  // frayed threads at the torn edges
  { const R2 = rng(23); for (let i = 0; i < 8; i++) { const x = cx + rx * (0.3 + R2() * 0.5), y = top + ry * 0.55 + R2() * ry * 0.1; strokeOnly(g, g => { g.moveTo(x, y); g.lineTo(x + (R2() - 0.5) * 0.03 * k, y + 0.04 * k); }, LW * 0.4 * k, clothD); } }
  // a few straws poking out from under the turban
  const R = rng(17); for (let k = 0; k < 10; k++) { const s = R() < 0.5 ? -1 : 1, x = cx + s * rx * (0.75 + R() * 0.2), y = cy - ry * 0.32; strokeOnly(g, g => { g.moveTo(x, y); g.lineTo(x + s * (0.05 + R() * 0.12) * (rx / 0.6), y + (R() - 0.3) * 0.12 * (rx / 0.6)); }, LW * 0.7 * (rx / 0.6), R() < 0.5 ? '#d8b860' : '#a88a40'); }
}
function straw(g, x, y, n, dirA, spread, len, seed, sc = 1) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) { const a = dirA + (R() - 0.5) * spread, L = len * (0.5 + R() * 0.6); g.strokeStyle = R() < 0.4 ? '#e2c46a' : (R() < 0.6 ? '#b8963e' : '#8a6a2a'); g.lineWidth = LW * (0.6 + R() * 0.6) * sc;
    P(g, g => { g.moveTo(x + (R() - 0.5) * 0.05 * sc, y + (R() - 0.5) * 0.05 * sc); g.quadraticCurveTo(x + Math.cos(a) * L * 0.5, y + Math.sin(a) * L * 0.5 + 0.02 * sc, x + Math.cos(a) * L, y + Math.sin(a) * L); }); g.stroke(); }
}
// ragged patched kurta on a crossbar (used by full body + bust)
function raggedKurta(g, path, box, sc, seed) {
  const [x0, y0, w, h] = box;
  fillStroke(g, path, '#7a3a30', LW * 1.3 * sc);
  clipTo(g, path, () => {
    g.fillStyle = '#5a2a24'; g.fillRect(x0 + w * 0.62, y0, w, h + 1);
    hatch(g, [x0 + w * 0.62, y0, w * 0.4, h], { angle: Math.PI / 2, gap: 0.03 * sc, lw: 0.005 * sc, col: 'rgba(0,0,0,0.2)', seed });
    const R = rng(seed);
    for (const [px, py, pw, ph, col] of [[0.2, 0.3, 0.16, 0.14, '#b8903e'], [0.6, 0.55, 0.14, 0.16, '#3e5a6a'], [0.32, 0.7, 0.12, 0.1, '#8a7a5a']]) {
      const X = x0 + px * w, Y = y0 + py * h, Wd = pw * w, Hd = ph * h; fillStroke(g, g => g.rect(X, Y, Wd, Hd), col, LW * 0.7 * sc);
      g.setLineDash([0.02 * sc, 0.02 * sc]); strokeOnly(g, g => g.rect(X + 0.015 * sc, Y + 0.015 * sc, Wd - 0.03 * sc, Hd - 0.03 * sc), LW * 0.5 * sc, '#e8dcc0'); g.setLineDash([]);
    }
    for (let k = 0; k < 6; k++) { const fx = x0 + (0.1 + R() * 0.8) * w; strokeOnly(g, g => { g.moveTo(fx, y0 + h * 0.2); g.quadraticCurveTo(fx + 0.03 * sc, y0 + h * 0.6, fx - 0.02 * sc, y0 + h); }, LW * 0.5 * sc, 'rgba(30,10,10,0.45)'); }
    // holes
    for (const [hx, hy] of [[0.45, 0.42], [0.78, 0.25]]) fillStroke(g, g => g.ellipse(x0 + hx * w, y0 + hy * h, 0.035 * sc, 0.025 * sc, 0.4, 0, TAU), '#1a0e0a', LW * 0.4 * sc);
  });
}

// ---------- full-body scarecrow (front), canvas 2.4 x 3.5, pivot at the pole foot ----------
export function scarecrowFull(mode = 'blank', o = {}) {
  const W0 = 2.4, H0 = 3.5, cx = 1.2;
  return layer(W0, H0, o.ppu || 260, g => {
    // pole (grain, knots) planted in a mound of earth with stones
    const pt = mode === 'headless' ? 1.4 : 0.9; const pole = g => { g.moveTo(cx - 0.055, pt); g.lineTo(cx + 0.05, pt); g.lineTo(cx + 0.06, 3.46); g.lineTo(cx - 0.065, 3.46); g.closePath(); };
    fillStroke(g, pole, '#5e4432', LW * 1.2);
    clipTo(g, pole, () => { g.fillStyle = '#3e2c20'; g.fillRect(cx + 0.01, 0.9, 0.06, 2.6); for (let y = 1.0; y < 3.4; y += 0.11) strokeOnly(g, g => { g.moveTo(cx - 0.04, y); g.quadraticCurveTo(cx, y + 0.05, cx - 0.03, y + 0.1); }, LW * 0.4, 'rgba(0,0,0,0.35)'); });
    fillStroke(g, g => g.ellipse(cx - 0.01, 2.85, 0.022, 0.035, 0, 0, TAU), '#3a2a1e', LW * 0.5);
    const mound = g => { g.moveTo(cx - 0.42, 3.5); g.quadraticCurveTo(cx - 0.25, 3.36, cx, 3.38); g.quadraticCurveTo(cx + 0.27, 3.36, cx + 0.44, 3.5); g.closePath(); };
    fillStroke(g, mound, '#4a3626', LW); clipTo(g, mound, () => { g.fillStyle = '#33251a'; g.fillRect(cx + 0.05, 3.3, 0.5, 0.3); });
    for (const [x, r] of [[-0.3, 0.05], [0.28, 0.04], [0.12, 0.03]]) fillStroke(g, g => g.ellipse(cx + x, 3.47, r, r * 0.6, 0, 0, TAU), '#6a625a', LW * 0.6);
    straw(g, cx, 3.42, 10, -Math.PI / 2, 2.6, 0.16, 31);
    // crossbar with its ends showing past the sleeves, lashed to the pole with rope
    fillStroke(g, g => g.rect(cx - 1.06, 1.41, 2.12, 0.085), '#5e4432', LW);
    for (let i = 0; i < 3; i++) strokeOnly(g, g => { g.moveTo(cx - 0.08, 1.38 + i * 0.04); g.lineTo(cx + 0.08, 1.44 + i * 0.04); }, 0.022, '#a88a50');
    // straw out of the sleeves + hem
    straw(g, cx - 0.9, 1.52, 18, Math.PI + 0.25, 1.4, 0.3, 5); straw(g, cx + 0.9, 1.52, 18, -0.25, 1.4, 0.3, 6);
    straw(g, cx, 2.48, 26, Math.PI / 2, 2.0, 0.34, 7);
    // kurta: shoulders sag off the bar, sleeves hang in folds, body tapers in at the rope and flares to a torn hem
    const kp = g => { g.moveTo(cx - 0.17, 1.33); g.quadraticCurveTo(cx - 0.5, 1.33, cx - 0.88, 1.38); g.quadraticCurveTo(cx - 0.94, 1.52, cx - 0.9, 1.68); g.lineTo(cx - 0.8, 1.64); g.lineTo(cx - 0.74, 1.72); g.quadraticCurveTo(cx - 0.6, 1.7, cx - 0.47, 1.76);
      g.quadraticCurveTo(cx - 0.42, 1.95, cx - 0.4, 2.05); g.quadraticCurveTo(cx - 0.5, 2.3, cx - 0.55, 2.5); g.lineTo(cx - 0.42, 2.44); g.lineTo(cx - 0.33, 2.58); g.lineTo(cx - 0.2, 2.47); g.lineTo(cx - 0.07, 2.6); g.lineTo(cx + 0.06, 2.48); g.lineTo(cx + 0.2, 2.59); g.lineTo(cx + 0.33, 2.46); g.lineTo(cx + 0.45, 2.56); g.lineTo(cx + 0.54, 2.48);
      g.quadraticCurveTo(cx + 0.5, 2.28, cx + 0.4, 2.05); g.quadraticCurveTo(cx + 0.42, 1.95, cx + 0.47, 1.76); g.quadraticCurveTo(cx + 0.6, 1.7, cx + 0.74, 1.72); g.lineTo(cx + 0.81, 1.64); g.lineTo(cx + 0.9, 1.68); g.quadraticCurveTo(cx + 0.94, 1.52, cx + 0.88, 1.38); g.quadraticCurveTo(cx + 0.5, 1.33, cx + 0.17, 1.33); g.closePath(); };
    raggedKurta(g, kp, [cx - 0.95, 1.32, 1.9, 1.28], 0.5, 9);
    clipTo(g, kp, () => { // sag folds under the bar + sleeve folds + shade under the arms
      for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) strokeOnly(g, g => { const x = cx + s * (0.35 + i * 0.13); g.moveTo(x, 1.46); g.quadraticCurveTo(x + s * 0.03, 1.58, x - s * 0.02, 1.7); }, LW * 0.6, 'rgba(25,8,6,0.55)');
        g.fillStyle = 'rgba(20,6,4,0.35)'; P(g, g => { g.moveTo(cx + s * 0.47, 1.6); g.quadraticCurveTo(cx + s * 0.4, 1.8, cx + s * 0.42, 2.0); g.lineTo(cx + s * 0.3, 2.0); g.quadraticCurveTo(cx + s * 0.32, 1.75, cx + s * 0.4, 1.6); g.closePath(); }); g.fill(); }
      strokeOnly(g, g => { g.moveTo(cx - 0.17, 1.33); g.lineTo(cx, 1.62); g.lineTo(cx + 0.17, 1.33); }, LW * 0.8, 'rgba(20,6,4,0.7)'); // neck slit
      for (let i = 0; i < 5; i++) strokeOnly(g, g => { const x = cx - 0.3 + i * 0.15; g.moveTo(x, 2.12); g.quadraticCurveTo(x + 0.04, 2.3, x - 0.01, 2.5); }, LW * 0.5, 'rgba(25,8,6,0.5)');
    });
    // ropes tying the sleeve ends to the bar
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) strokeOnly(g, g => { const x = cx + s * (0.8 + i * 0.05); g.moveTo(x, 1.38); g.lineTo(x + s * 0.02, 1.7); }, 0.022, '#a88a50');
    // rope belt
    strokeOnly(g, g => { g.moveTo(cx - 0.41, 2.03); g.quadraticCurveTo(cx, 2.09, cx + 0.41, 2.03); }, 0.035, '#a88a50'); strokeOnly(g, g => { g.moveTo(cx + 0.1, 2.06); g.lineTo(cx + 0.14, 2.28); g.moveTo(cx + 0.1, 2.06); g.lineTo(cx + 0.03, 2.26); }, 0.025, '#a88a50');
    // straw neck
    if (mode !== 'headless') straw(g, cx, 1.32, 14, -Math.PI / 2, 2.4, 0.18, 8);
    // head
    if (mode === 'headless') return;
    if (mode === 'bhola') bholaHeadSmall(g, cx, 0.95); else potHead(g, cx, 0.95, 0.36, 0.34, null, mode, { turn: o.turn, look: o.look });
  }, cx, H0);
}
// small human face on a sack head (end of the story: the scarecrow has Bhola's face)
function bholaHeadSmall(g, cx, cy) {
  const f = g => g.ellipse(cx, cy, 0.27, 0.34, 0, 0, TAU);
  fillStroke(g, f, '#b89a6a', LW * 1.2);
  clipTo(g, f, () => { g.fillStyle = '#8f744c'; P(g, g => g.ellipse(cx + 0.2, cy + 0.05, 0.2, 0.4, 0, 0, TAU)); g.fill(); hatch(g, [cx - 0.3, cy - 0.35, 0.6, 0.7], { angle: 0.0, gap: 0.02, lw: 0.003, col: 'rgba(60,40,20,0.25)' }); hatch(g, [cx - 0.3, cy - 0.35, 0.6, 0.7], { angle: Math.PI / 2, gap: 0.02, lw: 0.003, col: 'rgba(60,40,20,0.25)' }); });
  fillStroke(g, g => { g.moveTo(cx - 0.27, cy - 0.05); g.bezierCurveTo(cx - 0.3, cy - 0.38, cx + 0.3, cy - 0.38, cx + 0.27, cy - 0.05); g.quadraticCurveTo(cx + 0.15, cy - 0.2, cx, cy - 0.17); g.quadraticCurveTo(cx - 0.15, cy - 0.2, cx - 0.27, cy - 0.05); g.closePath(); }, '#1e1814', LW);
  for (const s of [-1, 1]) { fillStroke(g, g => g.ellipse(cx + s * 0.1, cy, 0.05, 0.03, 0, 0, TAU), '#f3ede4', LW * 0.6); fillStroke(g, g => g.arc(cx + s * 0.1, cy, 0.018, 0, TAU), '#2a1a10', 0); strokeOnly(g, g => { g.moveTo(cx + s * 0.04, cy - 0.06); g.lineTo(cx + s * 0.16, cy - 0.07); }, LW * 1.2, '#1e1814'); }
  strokeOnly(g, g => { g.moveTo(cx, cy + 0.02); g.lineTo(cx + 0.02, cy + 0.1); g.lineTo(cx - 0.02, cy + 0.11); }, LW * 0.6, '#5e4a30');
  fillStroke(g, g => { g.moveTo(cx - 0.12, cy + 0.17); g.quadraticCurveTo(cx, cy + 0.12, cx + 0.12, cy + 0.17); g.quadraticCurveTo(cx, cy + 0.15, cx - 0.12, cy + 0.17); }, '#1e1814', LW * 0.8);
  strokeOnly(g, g => { g.moveTo(cx - 0.06, cy + 0.22); g.quadraticCurveTo(cx, cy + 0.24, cx + 0.06, cy + 0.22); }, LW * 0.8, '#3a2014');
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) strokeOnly(g, g => { const y = cy - 0.15 + k * 0.08, x = cx + s * 0.26; g.moveTo(x - 0.02, y); g.lineTo(x + 0.02, y + 0.02); }, LW * 0.6, '#3a2a1a');
  straw(g, cx - 0.25, cy - 0.12, 6, Math.PI + 0.3, 1, 0.12, 41); straw(g, cx + 0.25, cy - 0.12, 6, -0.3, 1, 0.12, 42);
}

// ---------- scarecrow bust (same 3.0 x 3.7 canvas and pivot as the character busts) ----------
const BW = 3.0, BH = 3.7, CX = 1.5;
export function scarecrowBust(mode, o = {}) {
  const key = 'sb:' + mode + ':' + (o.look || 0);
  return layer(BW, BH, 620, g => {
    // pole behind (shows at the neck), crossbar hidden under the kurta
    fillStroke(g, g => g.rect(CX - 0.09, 1.7, 0.18, 1.0), '#5a4030', LW * 1.6);
    straw(g, CX, 2.3, 40, -Math.PI / 2, 2.8, 0.45, 3, 1.8);
    // kurta shoulders
    const body = g => { g.moveTo(CX - 0.3, 2.28); g.bezierCurveTo(CX - 0.7, 2.36, CX - 1.05, 2.4, CX - 1.25, 2.5); g.lineTo(CX - 1.5, 2.55); g.lineTo(CX - 1.5, 3.75); g.lineTo(CX + 1.5, 3.75); g.lineTo(CX + 1.5, 2.55); g.lineTo(CX + 1.25, 2.5); g.bezierCurveTo(CX + 1.05, 2.4, CX + 0.7, 2.36, CX + 0.3, 2.28); g.closePath(); };
    raggedKurta(g, body, [CX - 1.5, 2.28, 3.0, 1.5], 1.6, 21);
    clipTo(g, body, () => { // the crossbar shows as a hard shoulder line, cloth sags below it in folds
      for (const s of [-1, 1]) { strokeOnly(g, g => { g.moveTo(CX + s * 0.35, 2.36); g.quadraticCurveTo(CX + s * 0.9, 2.4, CX + s * 1.5, 2.46); }, LW * 1.2, 'rgba(20,6,4,0.6)');
        for (let i = 0; i < 6; i++) strokeOnly(g, g => { const x = CX + s * (0.45 + i * 0.17); g.moveTo(x, 2.42); g.quadraticCurveTo(x + s * 0.05, 2.75, x - s * 0.03, 3.1 + (i % 2) * 0.2); }, LW * 0.8, 'rgba(25,8,6,0.5)'); } });
    // collar V torn, straw pushing out
    fillStroke(g, g => { g.moveTo(CX - 0.3, 2.3); g.lineTo(CX, 2.8); g.lineTo(CX + 0.3, 2.3); g.closePath(); }, '#1a0e0a', LW * 1.4);
    straw(g, CX, 2.42, 30, -Math.PI / 2, 1.6, 0.38, 11, 1.8);
    strokeOnly(g, g => { g.moveTo(CX - 0.34, 2.22); g.quadraticCurveTo(CX, 2.32, CX + 0.34, 2.22); }, 0.06, '#a88a50'); // rope at the neck
    potHead(g, CX, 1.3, 0.66, 0.64, null, mode, { look: o.look });
  }, BW / 2, BH);
}
// ---------- props ----------
export function strawHand() { // reads as a HAND at a glance: red kurta sleeve, twine at the wrist, a stitched sack-cloth glove (4 fingers + thumb) with straw poking out of the tips and cuff, draped over the shoulder
  return layer(1.6, 1.5, 380, g => {
    const R = rng(8), cloth = '#b89a68', clothS = '#8a7048', clothD = '#5e4a2c';
    const sl = g => { g.moveTo(1.6, 0.02); g.bezierCurveTo(1.3, 0.1, 1.05, 0.28, 0.86, 0.48); g.lineTo(1.04, 0.74); g.bezierCurveTo(1.22, 0.58, 1.4, 0.48, 1.6, 0.44); g.closePath(); };
    raggedKurta(g, sl, [0.8, 0.02, 0.85, 0.8], 1, 33);
    clipTo(g, sl, () => { const dk = g.createLinearGradient(0.95, 0.65, 1.6, 0.15); dk.addColorStop(0, 'rgba(8,8,18,0)'); dk.addColorStop(1, 'rgba(8,8,18,0.82)'); g.fillStyle = dk; g.fillRect(0.7, 0, 0.95, 0.9); }); // sleeve fades into the dark scarecrow body it comes from
    clipTo(g, sl, () => { for (let i = 0; i < 3; i++) strokeOnly(g, g => { const x = 1.12 + i * 0.14; g.moveTo(x, 0.16 + i * 0.02); g.quadraticCurveTo(x - 0.06, 0.38, x - 0.03, 0.6); }, LW * 0.8, 'rgba(25,8,6,0.55)'); });
    // straw spilling from the cuff, behind the glove
    for (let i = 0; i < 12; i++) { const x = 0.82 + R() * 0.2, y = 0.56 + R() * 0.16, a = 2.3 + R() * 0.9, L = 0.08 + R() * 0.1; strokeOnly(g, g => { g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); }, 0.012, R() < 0.5 ? '#e2c46a' : '#a88a3e'); }
    // fingers (drawn first so the back of the hand overlaps their roots), hanging down over the shoulder, slightly curled
    const fingers = [[0.6, 0.86, 0.52, 1.2, 0.055], [0.68, 0.9, 0.64, 1.3, 0.06], [0.76, 0.92, 0.76, 1.32, 0.06], [0.84, 0.9, 0.88, 1.26, 0.055]];
    for (const [x0, y0, x1, y1, w] of fingers) {
      const f = g => { g.moveTo(x0 - w, y0); g.quadraticCurveTo(x1 - w * 1.3, (y0 + y1) / 2, x1 - w * 0.8, y1); g.quadraticCurveTo(x1, y1 + w * 1.1, x1 + w * 0.8, y1); g.quadraticCurveTo(x1 + w * 0.7, (y0 + y1) / 2, x0 + w, y0); g.closePath(); };
      fillStroke(g, f, cloth, LW * 1.2);
      clipTo(g, f, () => { g.fillStyle = clothS; g.fillRect(x1 + w * 0.15, y0 - 0.05, 0.2, 0.6); hatch(g, [x1 + w * 0.15, y0, w, y1 - y0 + 0.05], { angle: Math.PI / 2, gap: 0.014, lw: 0.003, col: 'rgba(40,25,10,0.4)', seed: 3 });
        for (let k = 0; k < 2; k++) strokeOnly(g, g => { const yy = y0 + (y1 - y0) * (0.4 + k * 0.3); g.moveTo(x1 - w * 0.6, yy); g.quadraticCurveTo(x1, yy + 0.015, x1 + w * 0.6, yy); }, LW * 0.5, clothD); }); // knuckle creases
      for (let k = 0; k < 3; k++) { const x = x1 + (k - 1) * w * 0.45; strokeOnly(g, g => { g.moveTo(x, y1 + w * 0.5); g.lineTo(x + (R() - 0.5) * 0.05, y1 + w * 0.5 + 0.05 + R() * 0.04); }, 0.011, R() < 0.5 ? '#e2c46a' : '#c8a352'); } // straw poking out of the tip
    }
    // back of the hand
    const back = g => { g.moveTo(0.84, 0.5); g.bezierCurveTo(0.7, 0.58, 0.56, 0.72, 0.54, 0.88); g.quadraticCurveTo(0.72, 0.97, 0.92, 0.92); g.bezierCurveTo(0.98, 0.84, 1.02, 0.78, 1.04, 0.72); g.closePath(); };
    fillStroke(g, back, cloth, LW * 1.3);
    clipTo(g, back, () => { g.fillStyle = clothS; P(g, g => { g.moveTo(0.95, 0.55); g.lineTo(1.1, 0.7); g.lineTo(0.95, 0.95); g.lineTo(0.84, 0.9); g.closePath(); }); g.fill();
      hatch(g, [0.86, 0.55, 0.2, 0.4], { angle: Math.PI / 2, gap: 0.014, lw: 0.003, col: 'rgba(40,25,10,0.4)', seed: 5 });
      for (let i = 0; i < 26; i++) { const x = 0.55 + R() * 0.45, y = 0.5 + R() * 0.45; strokeOnly(g, g => { g.moveTo(x, y); g.lineTo(x + 0.025, y + 0.004); }, 0.004, 'rgba(60,40,20,0.35)'); } }); // burlap grain
    // stitched seam round the back of the hand (sparse X stitches)
    strokeOnly(g, g => { g.moveTo(0.8, 0.54); g.bezierCurveTo(0.68, 0.62, 0.6, 0.74, 0.59, 0.85); }, LW * 0.6, clothD);
    for (let k = 0; k < 4; k++) { const t = (k + 0.5) / 4, x = 0.8 - t * 0.21, y = 0.54 + t * 0.31, d = 0.016; strokeOnly(g, g => { g.moveTo(x - d, y - d); g.lineTo(x + d, y + d); g.moveTo(x + d, y - d); g.lineTo(x - d, y + d); }, LW * 0.55, '#2a1a10'); }
    // thumb, curling round the front of the shoulder
    const th = g => { g.moveTo(0.98, 0.78); g.quadraticCurveTo(1.1, 0.88, 1.08, 1.04); g.quadraticCurveTo(1.03, 1.1, 0.99, 1.04); g.quadraticCurveTo(0.99, 0.94, 0.9, 0.88); g.closePath(); };
    fillStroke(g, th, clothS, LW * 1.2); strokeOnly(g, g => { g.moveTo(1.0, 0.92); g.quadraticCurveTo(1.04, 0.94, 1.06, 0.92); }, LW * 0.5, clothD);
    // one twine wrap at the wrist with a tied end
    strokeOnly(g, g => { g.moveTo(0.8, 0.5); g.quadraticCurveTo(0.92, 0.6, 1.02, 0.74); }, 0.035, '#7a5a30'); strokeOnly(g, g => { g.moveTo(0.8, 0.5); g.quadraticCurveTo(0.92, 0.6, 1.02, 0.74); }, 0.01, 'rgba(255,230,170,0.35)');
    strokeOnly(g, g => { g.moveTo(0.98, 0.7); g.quadraticCurveTo(1.08, 0.74, 1.1, 0.84); g.moveTo(0.98, 0.7); g.quadraticCurveTo(1.12, 0.68, 1.16, 0.76); }, 0.014, '#7a5a30');
  }, 0.62, 1.2);
}
export function charcoalHand() { // right hand holding the charcoal like a pencil (thumb + index pinch it, middle finger supports it from below, ring + little finger curled), kurta sleeve running down-right OUT of the frame. Pivot = charcoal tip
  return layer(3.0, 2.6, 300, g => {
    const sk = '#b07a52', skS = '#8e5c3a', skD = '#6a3f26', nail = '#e8cdb6';
    // sleeve: long forearm in a loose kurta sleeve, down to the layer's bottom edge (always off-frame)
    const sl = g => { g.moveTo(0.62, 0.66); g.lineTo(0.84, 0.52); g.bezierCurveTo(1.4, 0.9, 2.2, 1.4, 3.0, 1.75); g.lineTo(3.0, 2.35); g.bezierCurveTo(2.1, 1.95, 1.2, 1.3, 0.62, 0.66); g.closePath(); }; // forearm enters diagonally from the lower-right corner and widens toward the elbow (off-frame)
    fillStroke(g, sl, '#ddd5b8', LW * 1.2);
    clipTo(g, sl, () => { g.fillStyle = '#b0a88c'; P(g, g => { g.moveTo(0.62, 0.66); g.bezierCurveTo(1.2, 1.3, 2.1, 1.95, 3.0, 2.35); g.lineTo(3.0, 2.1); g.bezierCurveTo(2.1, 1.75, 1.2, 1.15, 0.7, 0.62); g.closePath(); }); g.fill();
      hatch(g, [0.7, 0.9, 2.3, 1.5], { angle: Math.PI / 2, gap: 0.02, lw: 0.004, col: 'rgba(0,0,0,0.12)' });
      for (let i = 0; i < 5; i++) strokeOnly(g, g => { const x = 1.0 + i * 0.4, y = 0.78 + i * 0.27; g.moveTo(x, y); g.quadraticCurveTo(x + 0.02, y + 0.14, x - 0.04, y + 0.28); }, LW * 0.6, 'rgba(60,50,40,0.45)'); });
    fillStroke(g, g => { g.moveTo(0.6, 0.64); g.lineTo(0.85, 0.49); g.lineTo(0.87, 0.56); g.lineTo(0.63, 0.71); g.closePath(); }, '#c8c0a4', LW); // cuff
    // middle finger (under the stick, supporting it)
    const mid = g => { g.moveTo(0.56, 0.44); g.bezierCurveTo(0.46, 0.4, 0.36, 0.36, 0.29, 0.31); g.quadraticCurveTo(0.27, 0.34, 0.3, 0.37); g.bezierCurveTo(0.38, 0.42, 0.47, 0.48, 0.55, 0.51); g.closePath(); };
    fillStroke(g, mid, skS, LW);
    // charcoal stick
    fillStroke(g, g => { g.moveTo(0.075, 0.1); g.lineTo(0.105, 0.06); g.lineTo(0.42, 0.33); g.lineTo(0.39, 0.37); g.closePath(); }, '#1a1414', LW);
    g.fillStyle = 'rgba(255,255,255,0.18)'; P(g, g => { g.moveTo(0.1, 0.07); g.lineTo(0.41, 0.335); g.lineTo(0.405, 0.345); g.lineTo(0.095, 0.08); g.closePath(); }); g.fill();
    // back of the hand
    const back = g => { g.moveTo(0.5, 0.33); g.bezierCurveTo(0.58, 0.28, 0.7, 0.36, 0.84, 0.5); g.lineTo(0.62, 0.66); g.bezierCurveTo(0.56, 0.62, 0.52, 0.56, 0.5, 0.5); g.closePath(); };
    fillStroke(g, back, sk, LW * 1.2);
    clipTo(g, back, () => { g.fillStyle = skS; P(g, g => { g.moveTo(0.5, 0.5); g.bezierCurveTo(0.54, 0.58, 0.58, 0.63, 0.62, 0.66); g.lineTo(0.7, 0.6); g.bezierCurveTo(0.62, 0.56, 0.57, 0.5, 0.55, 0.44); g.closePath(); }); g.fill();
      hatch(g, [0.5, 0.48, 0.2, 0.2], { angle: Math.PI / 2, gap: 0.016, lw: 0.0035, col: 'rgba(70,35,15,0.35)' });
      for (let i = 0; i < 3; i++) strokeOnly(g, g => { g.moveTo(0.56 + i * 0.03, 0.36 + i * 0.04); g.quadraticCurveTo(0.66 + i * 0.03, 0.42 + i * 0.04, 0.76 + i * 0.02, 0.5 + i * 0.03); }, LW * 0.5, skD); }); // tendons
    // ring + little finger curled into the palm (knuckles only)
    for (const [x, y] of [[0.5, 0.5], [0.53, 0.57]]) { fillStroke(g, g => { g.moveTo(x + 0.04, y - 0.03); g.quadraticCurveTo(x - 0.04, y - 0.03, x - 0.035, y + 0.02); g.quadraticCurveTo(x - 0.01, y + 0.06, x + 0.05, y + 0.04); g.closePath(); }, skS, LW); strokeOnly(g, g => { g.moveTo(x - 0.01, y + 0.0); g.quadraticCurveTo(x + 0.0, y + 0.02, x + 0.02, y + 0.02); }, LW * 0.45, skD); }
    // index finger lying along the TOP of the stick, tip pressing it, nail
    const idx = g => { g.moveTo(0.54, 0.31); g.bezierCurveTo(0.44, 0.24, 0.32, 0.16, 0.2, 0.135); g.quadraticCurveTo(0.17, 0.15, 0.19, 0.18); g.bezierCurveTo(0.3, 0.22, 0.42, 0.3, 0.52, 0.38); g.closePath(); };
    fillStroke(g, idx, sk, LW * 1.1);
    for (const t of [0.35, 0.6]) strokeOnly(g, g => { const x = 0.2 + t * 0.34, y = 0.15 + t * 0.18; g.moveTo(x - 0.01, y - 0.03); g.quadraticCurveTo(x + 0.008, y, x - 0.005, y + 0.035); }, LW * 0.45, skD); // finger joints
    fillStroke(g, g => g.ellipse(0.205, 0.15, 0.022, 0.014, 0.5, 0, TAU), nail, LW * 0.5);
    // thumb pinching the stick from the near side, nail on the stick
    const th = g => { g.moveTo(0.56, 0.48); g.bezierCurveTo(0.48, 0.42, 0.38, 0.34, 0.28, 0.26); g.quadraticCurveTo(0.25, 0.27, 0.27, 0.31); g.bezierCurveTo(0.36, 0.38, 0.45, 0.46, 0.53, 0.55); g.closePath(); };
    fillStroke(g, th, sk, LW * 1.1);
    clipTo(g, th, () => { g.fillStyle = skS; g.fillRect(0.3, 0.38, 0.3, 0.2); });
    strokeOnly(g, g => { g.moveTo(0.38, 0.33); g.quadraticCurveTo(0.39, 0.36, 0.37, 0.39); }, LW * 0.45, skD);
    fillStroke(g, g => g.ellipse(0.28, 0.285, 0.02, 0.013, 0.65, 0, TAU), nail, LW * 0.5);
  }, 0.09, 0.08);
}
export function dog(pose = 'howl', o = {}) { // sitting village dog, side view facing right, head thrown back howling. Real anatomy: haunch + hind leg with hock and long paw, tapered front legs with elbow/wrist/toes, thick neck, rope collar wrapping the neck, open jaws
  const fur = o.fur || '#a8784a', furS = '#7a5434', furD = '#4e3420', belly = '#e2d2b0';
  return layer(1.3, 1.3, 320, g => {
    const R = rng(21);
    // bushy tail curled on the ground behind
    const tail = g => { g.moveTo(0.24, 1.17); g.bezierCurveTo(0.12, 1.2, 0.02, 1.16, 0.02, 1.06); g.bezierCurveTo(0.02, 1.0, 0.06, 0.97, 0.09, 0.98); g.bezierCurveTo(0.07, 1.04, 0.1, 1.1, 0.24, 1.11); g.closePath(); };
    fillStroke(g, tail, furS, LW * 1.1); clipTo(g, tail, () => { for (let i = 0; i < 6; i++) strokeOnly(g, g => { const x = 0.05 + i * 0.03; g.moveTo(x, 1.06 + i * 0.012); g.lineTo(x + 0.03, 1.1 + i * 0.01); }, LW * 0.4, furD); });
    // far front leg (darker, behind the chest)
    const fLeg = (x, col) => g => { g.moveTo(x - 0.05, 0.8); g.bezierCurveTo(x - 0.045, 0.95, x - 0.03, 1.04, x - 0.028, 1.12); g.quadraticCurveTo(x - 0.04, 1.2, x, 1.2); g.lineTo(x + 0.08, 1.2); g.quadraticCurveTo(x + 0.11, 1.2, x + 0.1, 1.17); g.quadraticCurveTo(x + 0.08, 1.13, x + 0.035, 1.115); g.bezierCurveTo(x + 0.035, 1.04, x + 0.045, 0.94, x + 0.06, 0.8); g.closePath(); };
    fillStroke(g, fLeg(0.69, furS), furS, LW * 1.1);
    // body silhouette: haunch, back, neck, skull, muzzle, open jaws, throat, deep chest
    const body = g => { g.moveTo(0.22, 1.18); g.bezierCurveTo(0.13, 1.02, 0.18, 0.82, 0.34, 0.76); g.bezierCurveTo(0.46, 0.7, 0.56, 0.64, 0.62, 0.56); g.bezierCurveTo(0.66, 0.5, 0.68, 0.44, 0.7, 0.4);
      g.bezierCurveTo(0.68, 0.3, 0.74, 0.225, 0.82, 0.225); g.quadraticCurveTo(0.85, 0.225, 0.865, 0.245); g.lineTo(0.955, 0.13); g.quadraticCurveTo(0.985, 0.11, 0.99, 0.15); g.lineTo(0.905, 0.29);
      g.lineTo(1.0, 0.235); g.quadraticCurveTo(1.01, 0.26, 0.98, 0.275); g.bezierCurveTo(0.95, 0.31, 0.93, 0.36, 0.915, 0.42); g.bezierCurveTo(0.92, 0.54, 0.91, 0.64, 0.865, 0.72); g.bezierCurveTo(0.845, 0.8, 0.81, 0.86, 0.78, 0.9); g.lineTo(0.76, 1.2); g.closePath(); }; // closes behind the near front leg (no stray edge line)
    fillStroke(g, body, fur, LW * 1.3);
    clipTo(g, body, () => {
      g.fillStyle = furS; P(g, g => { g.moveTo(0.1, 0.98); g.bezierCurveTo(0.3, 1.06, 0.55, 1.0, 0.8, 0.86); g.lineTo(0.9, 1.3); g.lineTo(0.1, 1.3); g.closePath(); }); g.fill(); // shade side: underside
      P(g, g => { g.moveTo(0.6, 0.58); g.bezierCurveTo(0.66, 0.5, 0.68, 0.44, 0.7, 0.4); g.lineTo(0.75, 0.42); g.bezierCurveTo(0.73, 0.5, 0.7, 0.55, 0.66, 0.62); g.closePath(); }); g.fill(); // shade behind the neck
      hatch(g, [0.1, 0.98, 0.75, 0.25], { angle: Math.PI / 2, gap: 0.018, lw: 0.004, col: 'rgba(40,20,10,0.35)' });
      // pale chest bib with a jagged fur edge, pale lower muzzle
      g.fillStyle = belly; P(g, g => { g.moveTo(0.92, 0.4); g.bezierCurveTo(0.93, 0.54, 0.9, 0.66, 0.84, 0.82); for (let i = 0; i < 8; i++) { const t = i / 7; g.lineTo(0.8 + t * 0.06 - (i % 2) * 0.025, 0.82 - t * 0.4); } g.closePath(); }); g.fill();
      P(g, g => { g.moveTo(0.905, 0.29); g.lineTo(1.0, 0.235); g.quadraticCurveTo(1.01, 0.26, 0.98, 0.275); g.lineTo(0.925, 0.34); g.closePath(); }); g.fill();
      // fur direction strokes following the form
      for (let i = 0; i < 26; i++) { const x = 0.25 + R() * 0.55, y = 0.6 + R() * 0.45; strokeOnly(g, g => { g.moveTo(x, y); g.quadraticCurveTo(x - 0.015, y + 0.02, x - 0.03, y + 0.045); }, LW * 0.4, 'rgba(60,35,18,0.55)'); }
    });
    // open mouth interior + tongue + canine
    fillStroke(g, g => { g.moveTo(0.988, 0.15); g.lineTo(0.905, 0.29); g.lineTo(0.998, 0.235); g.closePath(); }, '#3a1010', LW * 0.6);
    fillStroke(g, g => { g.moveTo(0.915, 0.28); g.quadraticCurveTo(0.95, 0.245, 0.975, 0.237); g.quadraticCurveTo(0.95, 0.27, 0.92, 0.29); g.closePath(); }, '#c4505a', 0);
    fillStroke(g, g => { g.moveTo(0.972, 0.165); g.lineTo(0.978, 0.185); g.lineTo(0.962, 0.18); g.closePath(); }, '#f4efe0', LW * 0.3);
    fillStroke(g, g => g.ellipse(0.975, 0.125, 0.022, 0.018, -0.9, 0, TAU), '#140c08', 0); // nose
    strokeOnly(g, g => { g.moveTo(0.82, 0.275); g.quadraticCurveTo(0.84, 0.26, 0.86, 0.268); }, LW * 0.9, '#140c08'); // closed eye
    strokeOnly(g, g => { g.moveTo(0.83, 0.245); g.quadraticCurveTo(0.85, 0.235, 0.865, 0.242); }, LW * 0.45, furD); // brow wrinkle
    strokeOnly(g, g => { g.moveTo(0.87, 0.3); g.quadraticCurveTo(0.88, 0.33, 0.9, 0.34); }, LW * 0.45, furD); // cheek line
    // ear folded back along the skull
    fillStroke(g, g => { g.moveTo(0.79, 0.25); g.quadraticCurveTo(0.7, 0.2, 0.62, 0.22); g.quadraticCurveTo(0.68, 0.3, 0.76, 0.33); g.closePath(); }, furS, LW);
    strokeOnly(g, g => { g.moveTo(0.77, 0.27); g.quadraticCurveTo(0.7, 0.24, 0.66, 0.235); }, LW * 0.5, furD);
    // hind leg: thigh, hock, long paw lying forward
    const hind = g => { g.moveTo(0.3, 0.84); g.bezierCurveTo(0.42, 0.8, 0.52, 0.86, 0.53, 0.96); g.bezierCurveTo(0.53, 1.02, 0.49, 1.06, 0.45, 1.1); g.lineTo(0.445, 1.15); g.lineTo(0.6, 1.155); g.quadraticCurveTo(0.65, 1.2, 0.58, 1.2); g.lineTo(0.33, 1.2); g.bezierCurveTo(0.27, 1.12, 0.25, 0.98, 0.3, 0.84); g.closePath(); }; // thigh -> knee -> hock kink -> long paw (not a disc)
    fillStroke(g, hind, fur, 0); // thigh blends into the body: no full outline (an outlined loop reads as a plate)
    strokeOnly(g, g => { g.moveTo(0.36, 0.83); g.bezierCurveTo(0.46, 0.82, 0.53, 0.88, 0.53, 0.96); g.bezierCurveTo(0.53, 1.02, 0.49, 1.06, 0.45, 1.1); g.lineTo(0.445, 1.15); g.lineTo(0.6, 1.155); g.quadraticCurveTo(0.65, 1.2, 0.58, 1.2); g.lineTo(0.4, 1.2); }, LW * 1.1, '#1a120c'); // knee + hock + paw edge only
    clipTo(g, hind, () => { g.fillStyle = furS; P(g, g => { g.moveTo(0.26, 1.02); g.bezierCurveTo(0.33, 1.1, 0.4, 1.13, 0.45, 1.13); g.lineTo(0.7, 1.3); g.lineTo(0.2, 1.3); g.closePath(); }); g.fill(); hatch(g, [0.25, 1.06, 0.25, 0.14], { angle: Math.PI / 2, gap: 0.018, lw: 0.004, col: 'rgba(40,20,10,0.35)' }); });
    strokeOnly(g, g => { g.moveTo(0.445, 1.1); g.quadraticCurveTo(0.43, 1.12, 0.445, 1.15); }, LW * 0.5, furD); // hock
    for (let i = 0; i < 2; i++) strokeOnly(g, g => { g.moveTo(0.56 + i * 0.022, 1.165); g.lineTo(0.58 + i * 0.022, 1.2); }, LW * 0.5, furD);
    // near front leg
    fillStroke(g, fLeg(0.78, fur), fur, LW * 1.1);
    clipTo(g, fLeg(0.78, fur), () => { g.fillStyle = furS; g.fillRect(0.7, 0.8, 0.045, 0.42); });
    for (const x of [0.69, 0.78]) for (let i = 0; i < 2; i++) strokeOnly(g, g => { g.moveTo(x + 0.045 + i * 0.025, 1.165); g.lineTo(x + 0.045 + i * 0.025, 1.2); }, LW * 0.5, furD);
    strokeOnly(g, g => { g.moveTo(0.745, 0.95); g.quadraticCurveTo(0.735, 0.97, 0.74, 0.99); }, LW * 0.5, furD); // elbow tuft
    // rope collar wrapping the neck (curved band with twist marks + knot)
    const col = g => { g.moveTo(0.668, 0.46); g.quadraticCurveTo(0.79, 0.53, 0.918, 0.48); g.lineTo(0.92, 0.515); g.quadraticCurveTo(0.79, 0.565, 0.66, 0.495); g.closePath(); };
    fillStroke(g, col, '#8a2a20', LW * 0.7); clipTo(g, col, () => { for (let i = 0; i < 9; i++) strokeOnly(g, g => { const x = 0.675 + i * 0.028; g.moveTo(x, 0.46); g.lineTo(x + 0.02, 0.55); }, LW * 0.45, '#4a120c'); });
    fillStroke(g, g => g.ellipse(0.905, 0.52, 0.018, 0.015, 0, 0, TAU), '#8a2a20', LW * 0.6);
    strokeOnly(g, g => { g.moveTo(0.902, 0.53); g.quadraticCurveTo(0.907, 0.57, 0.892, 0.6); }, 0.012, '#8a2a20');
  }, 0.5, 1.2);
}
// room wall with a barred window opening (transparent) for the knock scene, seen from inside
export function windowWall() {
  return layer(12, 9, 110, g => {
    g.fillStyle = '#2a2f3a'; g.fillRect(0, 0, 12, 9);
    const R = rng(4); for (let i = 0; i < 260; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.03)'; P(g, g => g.ellipse(R() * 12, R() * 9, 0.1 + R() * 0.3, 0.05 + R() * 0.1, 0, 0, TAU)); g.fill(); }
    hatch(g, [0, 0, 12, 9], { angle: Math.PI / 2, gap: 0.06, lw: 0.006, col: 'rgba(0,0,0,0.12)' });
    const wx = 4.6, wy = 2.4, ww = 2.8, wh = 3.0;
    fillStroke(g, g => g.rect(wx - 0.25, wy - 0.25, ww + 0.5, wh + 0.5), '#3a2a1e', LW * 3);
    strokeOnly(g, g => g.rect(wx - 0.12, wy - 0.12, ww + 0.24, wh + 0.24), LW * 1.5, '#1a120c');
    g.clearRect(wx, wy, ww, wh);
    
    fillStroke(g, g => g.rect(wx - 0.4, wy + wh + 0.25, ww + 0.8, 0.18), '#3a2a1e', LW * 2);
    // open shutters
    for (const s of [-1, 1]) { const x = s < 0 ? wx - 1.35 : wx + ww + 0.3; fillStroke(g, g => g.rect(x, wy - 0.2, 1.05, wh + 0.4), '#4a3424', LW * 2); for (let k = 0; k < 5; k++) strokeOnly(g, g => { g.moveTo(x + 0.08, wy + k * 0.66); g.lineTo(x + 0.97, wy + k * 0.66 + 0.1); }, LW * 1.2, '#2a1a10'); }
    const vg = g.createRadialGradient(6, 4, 2, 6, 4, 7.5); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)'); g.fillStyle = vg; g.fillRect(0, 0, 12, 9);
    g.clearRect(wx, wy, ww, wh);
    for (const f of [0.12, 0.88]) { const x = wx + f * ww; fillStroke(g, g => g.rect(x - 0.055, wy, 0.11, wh), '#22232a', LW * 1.4); g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(x - 0.035, wy, 0.02, wh); }
  }, 6, 4.5);
}
export function diyaSprite() {
  return layer(0.5, 0.35, 400, g => {
    fillStroke(g, g => { g.moveTo(0.04, 0.2); g.quadraticCurveTo(0.25, 0.38, 0.46, 0.2); g.lineTo(0.38, 0.17); g.quadraticCurveTo(0.25, 0.24, 0.12, 0.17); g.closePath(); }, '#9a4a2a', LW);
    fillStroke(g, g => g.ellipse(0.25, 0.185, 0.17, 0.04, 0, 0, TAU), '#5a2a14', LW * 0.6);
    fillStroke(g, g => { g.moveTo(0.36, 0.17); g.quadraticCurveTo(0.42, 0.08, 0.38, 0.0); g.quadraticCurveTo(0.33, 0.1, 0.36, 0.17); }, '#ffe8a0', LW * 0.4, '#e08a20');
  }, 0.25, 0.3);
}
export function emptyPole() { // bare pole + crossbar, cut rope ends, straw scattered at the foot (pivot = pole foot)
  return layer(2.4, 3.5, 260, g => {
    const cx = 1.2;
    fillStroke(g, g => g.rect(cx - 0.05, 0.9, 0.1, 2.6), '#5a4030', LW * 1.2);
    fillStroke(g, g => g.rect(cx - 1.02, 1.42, 2.04, 0.08), '#5a4030', LW);
    fillStroke(g, g => { g.moveTo(cx - 0.07, 0.9); g.lineTo(cx, 0.82); g.lineTo(cx + 0.07, 0.9); g.closePath(); }, '#4a3424', LW);
    for (const [x, l] of [[-0.6, 0.35], [0.55, 0.25], [0.05, 0.2]]) { strokeOnly(g, g => { g.moveTo(cx + x, 1.5); g.quadraticCurveTo(cx + x + 0.04, 1.5 + l * 0.6, cx + x - 0.02, 1.5 + l); }, 0.03, '#a88a50'); straw(g, cx + x, 1.5 + l, 4, Math.PI / 2, 1, 0.08, 50 + l * 10); }
    fillStroke(g, g => { g.ellipse(cx, 3.47, 0.3, 0.06, 0, Math.PI, 0); }, '#3a2a1e', LW);
    straw(g, cx - 0.3, 3.46, 14, -0.2, 0.6, 0.35, 61); straw(g, cx + 0.4, 3.47, 10, Math.PI + 0.2, 0.6, 0.3, 62);
    straw(g, cx + 0.9, 3.48, 8, 0, 0.5, 0.25, 63);
  }, 1.2, 3.5);
}

export function diyaHands() { // Dadi's two hands from below holding a lit diya: forearms running down out of the frame (never cut off) + glass bangles, palms under the bowl, 4 fingers wrapping each side of the bowl, thumbs on the rim (pivot = diya centre)
  return layer(1.6, 2.0, 380, g => {
    const cx = 0.8, skin = ['#9e6c48', '#86583a'], skinD = '#563622';
    // forearms + palms (behind the bowl)
    for (const sd of [-1, 1]) { const sk = skin[sd < 0 ? 0 : 1];
      const arm = g => { g.moveTo(cx + sd * 0.42, 2.0); g.lineTo(cx + sd * 0.78, 2.0); g.bezierCurveTo(cx + sd * 0.6, 1.4, cx + sd * 0.5, 1.0, cx + sd * 0.45, 0.7); g.bezierCurveTo(cx + sd * 0.44, 0.6, cx + sd * 0.4, 0.55, cx + sd * 0.36, 0.55); g.bezierCurveTo(cx + sd * 0.2, 0.62, cx + sd * 0.1, 0.66, cx + sd * 0.02, 0.66); g.lineTo(cx + sd * 0.02, 0.72); g.bezierCurveTo(cx + sd * 0.12, 0.74, cx + sd * 0.2, 0.74, cx + sd * 0.25, 0.73); g.bezierCurveTo(cx + sd * 0.28, 1.0, cx + sd * 0.34, 1.4, cx + sd * 0.42, 2.0); g.closePath(); };
      fillStroke(g, arm, sk, LW * 1.2);
      clipTo(g, arm, () => { g.fillStyle = 'rgba(40,18,8,0.28)'; P(g, g => { g.moveTo(cx + sd * 0.45, 0.7); g.bezierCurveTo(cx + sd * 0.5, 1.0, cx + sd * 0.6, 1.4, cx + sd * 0.78, 2.0); g.lineTo(cx + sd * 0.62, 2.0); g.bezierCurveTo(cx + sd * 0.48, 1.4, cx + sd * 0.42, 1.0, cx + sd * 0.38, 0.72); g.closePath(); }); g.fill();
        hatch(g, [cx + (sd < 0 ? -0.78 : 0.38), 0.7, 0.4, 1.3], { angle: Math.PI / 2, gap: 0.018, lw: 0.0035, col: 'rgba(60,30,15,0.3)' });
        strokeOnly(g, g => { g.moveTo(cx + sd * 0.36, 1.05); g.quadraticCurveTo(cx + sd * 0.42, 1.35, cx + sd * 0.48, 1.7); }, LW * 0.5, skinD); // forearm tendon
        strokeOnly(g, g => { g.moveTo(cx + sd * 0.12, 0.69); g.quadraticCurveTo(cx + sd * 0.2, 0.67, cx + sd * 0.28, 0.62); }, LW * 0.5, skinD); }); // palm crease
      // glass bangles wrapping the wrist
      for (let i = 0; i < 3; i++) { const y = 0.76 + i * 0.035; strokeOnly(g, g => { g.moveTo(cx + sd * (0.245 - i * 0.004), y); g.quadraticCurveTo(cx + sd * 0.36, y + 0.035, cx + sd * (0.465 + i * 0.006), y - 0.01); }, 0.022, i === 1 ? '#c8a040' : '#a8282a'); strokeOnly(g, g => { g.moveTo(cx + sd * 0.27, y - 0.004); g.quadraticCurveTo(cx + sd * 0.36, y + 0.025, cx + sd * 0.44, y - 0.012); }, 0.005, 'rgba(255,255,255,0.4)'); }
    }
    // the clay diya resting in the palms
    fillStroke(g, g => { g.moveTo(cx - 0.3, 0.4); g.quadraticCurveTo(cx, 0.68, cx + 0.3, 0.4); g.lineTo(cx + 0.36, 0.33); g.quadraticCurveTo(cx + 0.18, 0.42, cx, 0.42); g.quadraticCurveTo(cx - 0.2, 0.42, cx - 0.3, 0.4); g.closePath(); }, '#9a4a2a', LW * 1.2);
    clipTo(g, g => { g.moveTo(cx - 0.3, 0.4); g.quadraticCurveTo(cx, 0.68, cx + 0.3, 0.4); g.lineTo(cx - 0.3, 0.4); }, () => { g.fillStyle = '#6a3018'; g.fillRect(cx + 0.05, 0.3, 0.4, 0.4); });
    fillStroke(g, g => g.ellipse(cx, 0.4, 0.29, 0.06, 0, 0, TAU), '#5a2a14', LW * 0.8);
    fillStroke(g, g => g.ellipse(cx, 0.405, 0.22, 0.035, 0, 0, TAU), '#c89a3a', 0); // oil
    strokeOnly(g, g => { g.moveTo(cx + 0.25, 0.39); g.lineTo(cx + 0.32, 0.34); }, 0.02, '#e8e0d0'); // wick
    fillStroke(g, g => { g.moveTo(cx + 0.32, 0.34); g.quadraticCurveTo(cx + 0.4, 0.2, cx + 0.34, 0.06); g.quadraticCurveTo(cx + 0.26, 0.2, cx + 0.32, 0.34); }, '#ffe8a0', LW * 0.4, '#e08a20');
    // fingers wrapping the bowl's sides (in front of it) + thumbs on the rim
    for (const sd of [-1, 1]) { const sk = skin[sd < 0 ? 0 : 1];
      for (let i = 3; i >= 0; i--) { const bx = cx + sd * (0.4 - i * 0.012), by = 0.6 - i * 0.045, tx = cx + sd * (0.27 - i * 0.008), ty = by - 0.03;
        const f = g => { g.moveTo(bx, by - 0.024); g.quadraticCurveTo((bx + tx) / 2, by - 0.05, tx, ty - 0.012); g.quadraticCurveTo(tx - sd * 0.025, ty + 0.004, tx, ty + 0.02); g.quadraticCurveTo((bx + tx) / 2, by - 0.002, bx, by + 0.022); g.closePath(); };
        fillStroke(g, f, i % 2 ? sk : '#946444', LW * 0.9);
        strokeOnly(g, g => { const x = (bx + tx) / 2; g.moveTo(x, by - 0.035); g.quadraticCurveTo(x - sd * 0.008, by - 0.016, x, by + 0.004); }, LW * 0.4, skinD); } // knuckle crease
      const th = g => { g.moveTo(cx + sd * 0.37, 0.47); g.quadraticCurveTo(cx + sd * 0.3, 0.38, cx + sd * 0.22, 0.375); g.quadraticCurveTo(cx + sd * 0.2, 0.39, cx + sd * 0.22, 0.405); g.quadraticCurveTo(cx + sd * 0.29, 0.415, cx + sd * 0.34, 0.5); g.closePath(); };
      fillStroke(g, th, sk, LW * 0.9);
      fillStroke(g, g => g.ellipse(cx + sd * 0.228, 0.39, 0.014, 0.01, 0, 0, TAU), '#d8b8a0', LW * 0.4); // thumbnail
    }
  }, 0.8, 0.4);
}
export function foregroundTufts(len, pal, seed = 3) { // dry grass tufts, clods and pebbles right in front of the camera (fills the empty bottom)
  return layer(len, 0.9, 70, g => {
    const R = rng(seed);
    for (let i = 0; i < len * 3; i++) { const x = R() * len, y = 0.85, n = 6 + Math.floor(R() * 8), h = 0.25 + R() * 0.4;
      for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + (R() - 0.5) * 1.6, L = h * (0.5 + R() * 0.6); strokeOnly(g, g => { g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.4, y + Math.sin(a) * L * 0.6, x + Math.cos(a) * L, y + Math.sin(a) * L); }, 0.02, new THREE.Color(R() < 0.5 ? pal.crop : pal.cropS).multiplyScalar(0.55 + R() * 0.3).getStyle()); }
      if (R() < 0.4) fillStroke(g, g => g.ellipse(x + 0.15, 0.86, 0.06 + R() * 0.06, 0.03, 0, 0, TAU), new THREE.Color(pal.ground).multiplyScalar(1.3).getStyle(), LW * 0.8);
    }
  }, len / 2, 0.9);
}
