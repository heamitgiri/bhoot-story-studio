// "Bijli Jaane Ke Baad" environments: 16:9 plates (16 x 9 units, y down) in the ink + cel-shade + hatch look.
// Every set is drawn in its day colours, then lit with a light map (ambient colour + light pools, multiplied),
// so the night / bulb / dusk variants of one place stay identical in layout.
import { fillStroke, strokeOnly, clipTo, hatch as hatchRaw, K } from './bust.js';
import { drawShadowHand } from './shadow.js';
import { TAU, rng } from './lib.js';

const W = 16, H = 9;
const L = 0.024;
const P = (g, f) => { g.beginPath(); f(g); };
const fs = (g, f, fill, lw = L) => fillStroke(g, f, fill, lw);
const so = (g, f, lw = L, ink = K) => strokeOnly(g, f, lw, ink);
const fo = (g, f, fill) => { P(g, f); g.fillStyle = fill; g.fill(); };
const hatch = (g, box, o) => clipTo(g, gg => gg.rect(...box), () => hatchRaw(g, box, o));
const rect = (x, y, w, h) => g => g.rect(x, y, w, h);
const poly = pts => g => { pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
const arch = (x, y, w, h) => g => { g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, TAU); g.lineTo(x + w, y + h); g.closePath(); };
function glowAt(g, x, y, r, col, a = 0.5) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
const WARM = 'rgba(255,196,110,A)', MOON = 'rgba(170,190,230,A)';
function stars(g, n, y1, seed) { const R = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = `rgba(255,250,235,${0.3 + R() * 0.6})`; P(g, g => g.arc(R() * W, R() * y1, 0.008 + R() * 0.018, 0, TAU)); g.fill(); } }
function vignette(g, k = 0.5) { const gr = g.createRadialGradient(8, 4.6, 3, 8, 4.6, 10); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(10,5,2,${k})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
function plaster(g, box, seed, dark = 0.07) { const [x, y, w, h] = box; const R = rng(seed); for (let i = 0; i < w * h * 3; i++) { g.fillStyle = R() < 0.6 ? `rgba(0,0,0,${dark * 0.45})` : 'rgba(255,240,220,0.04)'; P(g, g => g.ellipse(x + R() * w, y + R() * h, 0.04 + R() * 0.14, 0.02 + R() * 0.05, 0, 0, TAU)); g.fill(); }
  for (let i = 0; i < w * h * 25; i++) { g.fillStyle = `rgba(0,0,0,${dark * 0.6})`; g.fillRect(x + R() * w, y + R() * h, 0.012, 0.012); } }
function crack(g, x, y, seed, len = 1, col = 'rgba(40,25,15,0.55)') { const R = rng(seed); so(g, g => { g.moveTo(x, y); let cx = x, cy = y; for (let i = 0; i < 5; i++) { cx += (R() - 0.5) * 0.3 * len; cy += 0.2 * len; g.lineTo(cx, cy); } }, L * 0.5, col); }

// ---------- lighting: multiply the plate by a light map (ambient + additive pools) ----------
// lights: [x, y, radius, '#rrggbb', strength]
export function lightGrade(g, ambient, lights = []) {
  const c = g.canvas, off = document.createElement('canvas'); off.width = c.width; off.height = c.height;
  const o = off.getContext('2d'); o.setTransform(g.getTransform());
  o.fillStyle = ambient; o.fillRect(0, 0, W, H); o.globalCompositeOperation = 'lighter';
  for (const [x, y, r, col, k = 1] of lights) { const gr = o.createRadialGradient(x, y, 0, x, y, r); const [R, G, B] = [1, 3, 5].map(i => parseInt(col.slice(i, i + 2), 16));
    gr.addColorStop(0, `rgba(${R},${G},${B},${k})`); gr.addColorStop(0.35, `rgba(${R},${G},${B},${k * 0.55})`); gr.addColorStop(1, `rgba(${R},${G},${B},0)`); o.fillStyle = gr; o.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.drawImage(off, 0, 0); g.restore();
}
const add = (g, f) => { g.save(); g.globalCompositeOperation = 'lighter'; f(); g.restore(); };

// ---------- props ----------
export function lalten(g, x, y, s = 1, lit = true) { // hurricane lantern standing on (x, y): tank, burner, glass globe with guards, hood, bail
  g.save(); g.translate(x, y); g.scale(s, s); const lw = L * 0.8, tin = '#b3392c', tinD = '#7e2219', metal = '#3a3430';
  fs(g, poly([[-0.24, 0], [0.24, 0], [0.28, -0.08], [0.24, -0.2], [-0.24, -0.2], [-0.28, -0.08]]), tin, lw); fo(g, rect(0.08, -0.2, 0.15, 0.2), tinD);
  fs(g, rect(-0.16, -0.26, 0.32, 0.07), metal, lw * 0.8);
  for (const sx of [-1, 1]) fs(g, rect(sx * 0.3 - 0.025, -0.95, 0.05, 0.8), tin, lw * 0.7); // side tubes
  const globe = g => { g.moveTo(-0.13, -0.27); g.bezierCurveTo(-0.27, -0.42, -0.27, -0.66, -0.12, -0.78); g.lineTo(0.12, -0.78); g.bezierCurveTo(0.27, -0.66, 0.27, -0.42, 0.13, -0.27); g.closePath(); };
  fs(g, globe, lit ? '#ffe2a0' : 'rgba(200,215,220,0.55)', lw);
  if (lit) { clipTo(g, globe, () => glowAt(g, 0, -0.45, 0.3, 'rgba(255,255,230,A)', 0.95));
    fs(g, g => { g.moveTo(0, -0.62); g.quadraticCurveTo(0.06, -0.48, 0.03, -0.38); g.lineTo(-0.03, -0.38); g.quadraticCurveTo(-0.06, -0.48, 0, -0.62); }, '#fff6d0', lw * 0.4); }
  else { so(g, g => { g.moveTo(-0.12, -0.6); g.quadraticCurveTo(-0.16, -0.5, -0.1, -0.38); }, lw * 0.6, 'rgba(255,255,255,0.7)'); fo(g, rect(-0.03, -0.4, 0.06, 0.05), '#2a2420'); }
  for (const gx of [-0.08, 0.08]) so(g, g => { g.moveTo(gx * 1.4, -0.27); g.quadraticCurveTo(gx * 3, -0.52, gx * 1.3, -0.78); }, lw * 0.6, metal);
  fs(g, poly([[-0.2, -0.78], [0.2, -0.78], [0.13, -0.92], [-0.13, -0.92]]), tin, lw); fs(g, rect(-0.32, -0.98, 0.64, 0.06), tin, lw * 0.8);
  fs(g, poly([[-0.1, -0.92], [0.1, -0.92], [0.06, -1.04], [-0.06, -1.04]]), tinD, lw * 0.7);
  so(g, g => { g.moveTo(-0.3, -0.95); g.quadraticCurveTo(-0.3, -1.4, 0, -1.4); g.quadraticCurveTo(0.3, -1.4, 0.3, -0.95); }, lw * 1.1, metal);
  fs(g, rect(0.2, -0.24, 0.1, 0.05), '#c8a050', lw * 0.5); // wick knob
  g.restore();
}
export function diya(g, x, y, s = 1, lit = true, glow = true) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (lit && glow) glowAt(g, 0, -0.15, 0.9, WARM, 0.5);
  fs(g, g => { g.moveTo(-0.2, -0.06); g.quadraticCurveTo(0, 0.08, 0.2, -0.06); g.quadraticCurveTo(0.27, -0.09, 0.28, -0.12); g.lineTo(-0.2, -0.12); g.closePath(); }, '#b0582c', L * 0.6);
  fo(g, g => g.ellipse(0, -0.11, 0.18, 0.025, 0, 0, TAU), '#3a1a0a');
  if (lit) { fs(g, g => { g.moveTo(0.22, -0.13); g.bezierCurveTo(0.14, -0.2, 0.2, -0.32, 0.25, -0.42); g.bezierCurveTo(0.32, -0.3, 0.34, -0.2, 0.26, -0.13); g.closePath(); }, '#ffb030', L * 0.4);
    fo(g, g => g.ellipse(0.25, -0.2, 0.025, 0.05, 0, 0, TAU), '#fff4c0'); }
  else { fs(g, rect(0.22, -0.16, 0.025, 0.04), '#1a1410', 0); }
  g.restore();
}
function clock(g, x, y, r, hh = 10, mm = 59) { // round wall clock with a pendulum box under it
  fs(g, rect(x - r * 0.55, y + r * 0.8, r * 1.1, r * 1.5), '#5a3418'); fo(g, rect(x - r * 0.4, y + r * 0.95, r * 0.8, r * 1.2), '#2a1a10');
  so(g, g => { g.moveTo(x, y + r); g.lineTo(x + r * 0.12, y + r * 1.9); }, L * 0.5, '#c8a050'); fs(g, g => g.arc(x + r * 0.12, y + r * 1.9, r * 0.13, 0, TAU), '#d8b060', L * 0.4);
  fs(g, g => g.arc(x, y, r * 1.12, 0, TAU), '#6a3e1c'); fs(g, g => g.arc(x, y, r, 0, TAU), '#efe6cc', L * 0.8);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; so(g, g => { g.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8); g.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); }, i % 3 ? L * 0.35 : L * 0.7); }
  const hand = (a, l, w) => so(g, g => { g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); }, w);
  hand((hh + mm / 60) / 12 * TAU, r * 0.5, L * 1.1); hand(mm / 60 * TAU, r * 0.78, L * 0.7); fs(g, g => g.arc(x, y, r * 0.06, 0, TAU), '#1a1410', 0);
}
function bulb(g, x, y0, y1, on) { // bare bulb on a flex wire from a ceiling beam
  so(g, g => { g.moveTo(x, y0); g.lineTo(x, y1); }, L * 0.6, '#1a1410'); fs(g, rect(x - 0.07, y1, 0.14, 0.14), '#2a2420', L * 0.5);
  if (on) { glowAt(g, x, y1 + 0.32, 0.7, 'rgba(255,245,210,A)', 0.9); }
  fs(g, g => { g.moveTo(x - 0.06, y1 + 0.14); g.bezierCurveTo(x - 0.16, y1 + 0.22, x - 0.16, y1 + 0.46, x, y1 + 0.48); g.bezierCurveTo(x + 0.16, y1 + 0.46, x + 0.16, y1 + 0.22, x + 0.06, y1 + 0.14); g.closePath(); }, on ? '#fff6d8' : 'rgba(220,225,215,0.75)', L * 0.5);
  so(g, g => { g.moveTo(x - 0.03, y1 + 0.16); g.lineTo(x - 0.03, y1 + 0.3); g.quadraticCurveTo(x, y1 + 0.36, x + 0.03, y1 + 0.3); g.lineTo(x + 0.03, y1 + 0.16); }, L * 0.3, on ? '#e08a20' : '#6a6050');
}
function charpai(g, x0, y0, w, d, h, seed = 1) { // string cot seen from the front, slightly from above: x0 left, y0 = front rail top, d = depth (screen), h = leg height
  const wood = '#8a5a2c', woodD = '#5e3a1a', rope = '#d8c79a';
  const back = y0 - d, sk = d * 0.35; // back rail is higher on screen and inset
  for (const [lx, ly] of [[x0 + sk, back], [x0 + w - sk, back]]) fs(g, rect(lx - 0.07, ly, 0.14, h * 0.7), woodD, L * 0.8);
  const top = poly([[x0 + sk, back], [x0 + w - sk, back], [x0 + w, y0], [x0, y0]]);
  fs(g, top, rope, L);
  clipTo(g, top, () => { for (let i = -30; i < 30; i++) { so(g, g => { g.moveTo(x0 + i * 0.16, back); g.lineTo(x0 + i * 0.16 + 3, y0 + 0.5); }, L * 0.45, 'rgba(120,90,40,0.75)'); so(g, g => { g.moveTo(x0 + i * 0.16, back); g.lineTo(x0 + i * 0.16 - 3, y0 + 0.5); }, L * 0.45, 'rgba(120,90,40,0.75)'); }
    fo(g, rect(x0, back, w, d), 'rgba(0,0,0,0.08)'); });
  so(g, top, L * 2.4, woodD); so(g, top, L * 1.4, wood);
  for (const lx of [x0, x0 + w]) { fs(g, g => { g.moveTo(lx - 0.1, y0 - 0.05); g.lineTo(lx + 0.1, y0 - 0.05); g.lineTo(lx + 0.08, y0 + h); g.lineTo(lx - 0.08, y0 + h); g.closePath(); }, wood, L * 0.9);
    for (const t of [0.3, 0.6]) so(g, g => { g.moveTo(lx - 0.09, y0 + h * t); g.lineTo(lx + 0.09, y0 + h * t); }, L * 0.6, woodD); }
  fs(g, rect(x0, y0 - 0.06, w, 0.12), wood, L);
}
function woodDoor(g, x, y, w, h, o = {}) { // two-leaf plank door in a heavy frame, iron studs, kunda + sankal; y = top, bottom at y+h
  const fr = '#5a3618', pl = o.col || '#7a4a24', gap = o.gap ?? 0.12;
  fs(g, rect(x - 0.28, y - 0.3, w + 0.56, h + 0.3), fr, L * 1.2); hatch(g, [x - 0.28, y - 0.3, w + 0.56, 0.3], { angle: 0.8, gap: 0.05, col: 'rgba(0,0,0,0.3)' });
  fo(g, rect(x, y, w, h), '#0c0a10');
  for (const [lx, lw] of [[x, w / 2 - 0.01], [x + w / 2 + 0.01, w / 2 - 0.01]]) {
    fs(g, rect(lx, y, lw, h - gap), pl, L);
    clipTo(g, rect(lx, y, lw, h - gap), () => { const n = 3; for (let k = 1; k < n; k++) so(g, g => { g.moveTo(lx + k * lw / n, y); g.lineTo(lx + k * lw / n, y + h); }, L * 0.6, 'rgba(0,0,0,0.45)');
      const R = rng(lx * 10 | 0); for (let i = 0; i < 40; i++) { const gx = lx + R() * lw, gy = y + R() * h; so(g, g => { g.moveTo(gx, gy); g.quadraticCurveTo(gx + 0.02, gy + 0.2, gx, gy + 0.4); }, L * 0.25, 'rgba(40,20,5,0.35)'); }
      for (const by of [y + 0.35, y + h * 0.5, y + h - gap - 0.45]) { fs(g, rect(lx, by, lw, 0.16), shadeHex(pl, 0.85), L * 0.6); for (let k = 0; k < 4; k++) fs(g, g => g.arc(lx + (k + 0.5) * lw / 4, by + 0.08, 0.03, 0, TAU), '#2a2420', L * 0.3); } });
  }
  // kunda + chain on the right leaf, near the middle
  const kx = x + w / 2 + 0.12, ky = y + h * 0.42;
  so(g, g => g.arc(kx, ky, 0.07, 0, TAU), L * 1.1, '#2a2622'); so(g, g => g.arc(kx - 0.24, ky, 0.07, 0, TAU), L * 1.1, '#2a2622');
  for (let i = 0; i < 4; i++) so(g, g => g.ellipse(kx - 0.24 - 0.02 * i, ky + 0.1 + i * 0.09, 0.03, 0.05, 0, 0, TAU), L * 0.6, '#2a2622');
}
function shadeHex(hex, k) { const n = parseInt(hex.slice(1), 16); const f = c => Math.max(0, Math.min(255, Math.round(c * k))).toString(16).padStart(2, '0'); return '#' + f(n >> 16) + f((n >> 8) & 255) + f(n & 255); }
function matka(g, x, y, s = 1) { // clay water pot on a ring stand
  g.save(); g.translate(x, y); g.scale(s, s);
  fs(g, poly([[-0.3, 0], [0.3, 0], [0.22, -0.2], [-0.22, -0.2]]), '#6a4a2a', L);
  fs(g, g => { g.moveTo(-0.14, -0.95); g.bezierCurveTo(-0.55, -0.85, -0.55, -0.25, -0.15, -0.18); g.lineTo(0.15, -0.18); g.bezierCurveTo(0.55, -0.25, 0.55, -0.85, 0.14, -0.95); g.closePath(); }, '#b25a30', L);
  fo(g, g => { g.moveTo(0.1, -0.9); g.bezierCurveTo(0.5, -0.8, 0.45, -0.3, 0.1, -0.2); g.lineTo(0.15, -0.18); g.bezierCurveTo(0.55, -0.25, 0.55, -0.85, 0.14, -0.95); g.closePath(); }, 'rgba(0,0,0,0.25)');
  for (const yy of [-0.6, -0.5]) so(g, g => { g.moveTo(-0.37, yy); g.quadraticCurveTo(0, yy + 0.04, 0.37, yy); }, L * 0.5, 'rgba(60,20,5,0.6)');
  fs(g, rect(-0.15, -1.05, 0.3, 0.1), '#9a4a24', L * 0.8); fs(g, g => g.ellipse(0, -1.06, 0.2, 0.05, 0, 0, TAU), '#7a3a1a', L * 0.6);
  g.restore();
}
function tinTrunk(g, x, y, w, h, col = '#3a5a7a') {
  fs(g, rect(x, y - h, w, h), col, L); fs(g, rect(x - 0.03, y - h, w + 0.06, h * 0.22), shadeHex(col, 1.15), L * 0.8);
  for (const fx of [0.2, 0.8]) fs(g, rect(x + w * fx - 0.04, y - h, 0.08, h), shadeHex(col, 0.8), L * 0.5);
  fs(g, rect(x + w / 2 - 0.07, y - h + 0.12, 0.14, 0.14), '#c8a050', L * 0.5); fo(g, rect(x + w * 0.6, y - h, w * 0.4, h), 'rgba(0,0,0,0.18)');
}
function books(g, x, y, n = 4) { const cols = ['#2a5a8a', '#a83a2a', '#3a7a4a', '#c8a040', '#6a3a6a']; let yy = y; for (let i = 0; i < n; i++) { const w = 0.62 - i * 0.04, dx = (i % 2 ? 0.04 : -0.03); fs(g, rect(x - w / 2 + dx, yy - 0.09, w, 0.09), cols[i % 5], L * 0.6); fo(g, rect(x - w / 2 + dx + 0.03, yy - 0.075, 0.02, 0.06), '#f0e8d0'); yy -= 0.09; }
  // open notebook in front
  fs(g, poly([[x - 0.75, y + 0.18], [x - 0.05, y + 0.1], [x - 0.02, y + 0.3], [x - 0.8, y + 0.36]]), '#f2ead4', L * 0.6); fs(g, poly([[x - 0.05, y + 0.1], [x + 0.6, y + 0.16], [x + 0.66, y + 0.34], [x - 0.02, y + 0.3]]), '#f2ead4', L * 0.6);
  for (let k = 1; k < 4; k++) { so(g, g => { g.moveTo(x - 0.7, y + 0.18 + k * 0.04); g.lineTo(x - 0.12, y + 0.12 + k * 0.045); }, L * 0.25, 'rgba(40,60,120,0.6)'); so(g, g => { g.moveTo(x + 0.02, y + 0.13 + k * 0.045); g.lineTo(x + 0.55, y + 0.18 + k * 0.04); }, L * 0.25, 'rgba(40,60,120,0.6)'); } }
function tulsiPlant(g, x, y, s = 1, seed = 4) { const R = rng(seed);
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.22, l = (0.5 + R() * 0.3) * s; so(g, g => { g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.4, y + Math.sin(a) * l * 0.6, x + Math.cos(a) * l, y + Math.sin(a) * l); }, L * 0.6, '#4a3a20');
    for (let k = 0; k < 5; k++) { const t = 0.35 + k * 0.15, lx = x + Math.cos(a) * l * t, ly = y + Math.sin(a) * l * t; for (const sd of [-1, 1]) fs(g, g => g.ellipse(lx + sd * 0.05 * s, ly, 0.06 * s, 0.035 * s, sd * 0.5, 0, TAU), R() < 0.5 ? '#3e7a32' : '#2e6228', L * 0.3); }
    fs(g, g => g.ellipse(x + Math.cos(a) * l, y + Math.sin(a) * l - 0.03, 0.025 * s, 0.07 * s, a + Math.PI / 2, 0, TAU), '#6a4a6a', L * 0.3); } }
function tulsiChaura(g, x, y, s = 1, diyaLit = false) { // plastered square pedestal with a niche and painted motifs; y = ground
  g.save(); g.translate(x, y); g.scale(s, s);
  fs(g, rect(-0.75, -0.25, 1.5, 0.25), '#c8b49a', L); fs(g, rect(-0.55, -1.25, 1.1, 1.0), '#e6d8bc', L); fs(g, rect(-0.65, -1.4, 1.3, 0.17), '#d4c4a6', L);
  fo(g, rect(0.25, -1.25, 0.3, 1.0), 'rgba(0,0,0,0.12)');
  fs(g, arch(-0.16, -0.95, 0.32, 0.45), '#3a2a1a', L * 0.7);
  g.fillStyle = '#b8402a'; for (const sx of [-0.4, 0.4]) { for (let k = 0; k < 3; k++) { P(g, g => g.arc(sx, -1.05 + k * 0.25, 0.04, 0, TAU)); g.fill(); } }
  fo(g, rect(-0.55, -0.4, 1.1, 0.05), '#b8402a'); for (let k = 0; k < 6; k++) fo(g, poly([[-0.5 + k * 0.18, -0.35], [-0.41 + k * 0.18, -0.35], [-0.455 + k * 0.18, -0.29]]), '#f0e6cc');
  fs(g, poly([[-0.4, -1.4], [0.4, -1.4], [0.3, -1.6], [-0.3, -1.6]]), '#a0583a', L * 0.7);
  g.restore();
  tulsiPlant(g, x, y - 1.6 * s, s * 1.1);
  diya(g, x - 0.02 * s, y - 0.53 * s, 0.55 * s, diyaLit, diyaLit);
}
function chulha(g, x, y, s = 1, lit = false) { // U-shaped mud stove with a pot on it
  g.save(); g.translate(x, y); g.scale(s, s);
  fs(g, g => { g.moveTo(-0.7, 0); g.lineTo(-0.65, -0.5); g.quadraticCurveTo(0, -0.62, 0.65, -0.5); g.lineTo(0.7, 0); g.closePath(); }, '#9a6a44', L);
  fs(g, arch(-0.22, -0.42, 0.44, 0.42), '#1a0e08', L * 0.8);
  if (lit) { glowAt(g, 0, -0.15, 0.6, 'rgba(255,140,40,A)', 0.8); for (const [dx, hh] of [[-0.08, 0.22], [0.04, 0.3], [0.12, 0.18]]) fs(g, g => { g.moveTo(dx - 0.06, 0); g.quadraticCurveTo(dx - 0.04, -hh * 0.6, dx, -hh); g.quadraticCurveTo(dx + 0.05, -hh * 0.5, dx + 0.06, 0); }, '#f08a24', L * 0.3); }
  else { for (const [dx, a] of [[-0.1, 0.3], [0.08, -0.2]]) { g.save(); g.translate(dx, -0.06); g.rotate(a); fs(g, rect(-0.2, -0.03, 0.4, 0.06), '#4a3020', L * 0.4); g.restore(); } fo(g, g => g.ellipse(0, -0.02, 0.18, 0.04, 0, 0, TAU), 'rgba(90,90,90,0.8)'); }
  // pot (patila) on top
  fs(g, g => { g.moveTo(-0.42, -0.58); g.quadraticCurveTo(-0.45, -1.0, -0.36, -1.02); g.lineTo(0.36, -1.02); g.quadraticCurveTo(0.45, -1.0, 0.42, -0.58); g.closePath(); }, '#9a9488', L);
  fo(g, rect(0.12, -1.02, 0.28, 0.44), 'rgba(0,0,0,0.2)'); fs(g, g => g.ellipse(0, -1.03, 0.4, 0.06, 0, 0, TAU), '#b8b2a6', L * 0.7);
  fo(g, rect(-0.45, -0.66, 0.9, 0.08), '#2a2420');
  g.restore();
}
function uple(g, x0, y0, cols, rows, s = 0.24) { // dung cakes slapped on a wall, with handprints
  const R = rng(x0 * 7 | 0); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = x0 + c * s * 1.15 + (r % 2) * s * 0.5, y = y0 + r * s * 1.05; fs(g, g => g.ellipse(x, y, s * 0.5, s * 0.45, R(), 0, TAU), R() < 0.5 ? '#6a5236' : '#5a442c', L * 0.5);
    for (let k = 0; k < 3; k++) so(g, g => { g.moveTo(x - s * 0.2 + k * s * 0.15, y - s * 0.25); g.lineTo(x - s * 0.22 + k * s * 0.15, y + s * 0.15); }, L * 0.3, 'rgba(30,20,10,0.4)'); } }
function clothesLine(g, x0, y0, x1, y1, items) {
  const pt = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 0.3 * 4 * t * (1 - t)]; so(g, g => { g.moveTo(...pt(0)); for (let i = 1; i <= 30; i++) g.lineTo(...pt(i / 30)); }, L * 0.5, '#2a2018');
  for (const [t, w, h, col] of items) { const [x, y] = pt(t); fs(g, g => { g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y + 0.02); g.lineTo(x + w / 2 + 0.03, y + h); g.quadraticCurveTo(x, y + h + 0.06, x - w / 2 - 0.02, y + h - 0.02); g.closePath(); }, col, L * 0.6);
    for (let k = 1; k < 3; k++) so(g, g => { g.moveTo(x - w / 2 + k * w / 3, y + 0.05); g.lineTo(x - w / 2 + k * w / 3 + 0.02, y + h - 0.05); }, L * 0.3, 'rgba(0,0,0,0.25)'); } }
function cobweb(g, cx, cy, sx, sy, r = 1.2, a = 0.4) {
  const n = 7; for (let i = 0; i < n; i++) { const t = i / (n - 1) * Math.PI / 2; so(g, g => { g.moveTo(cx, cy); g.lineTo(cx + sx * Math.cos(t) * r, cy + sy * Math.sin(t) * r); }, L * 0.25, `rgba(225,225,215,${a})`); }
  for (let rr = r * 0.2; rr < r; rr += r * 0.17) so(g, g => { for (let i = 0; i < n; i++) { const t = i / (n - 1) * Math.PI / 2; const px = cx + sx * Math.cos(t) * rr, py = cy + sy * Math.sin(t) * rr; if (!i) g.moveTo(px, py); else { const tm = (i - 0.5) / (n - 1) * Math.PI / 2; g.quadraticCurveTo(cx + sx * Math.cos(tm) * rr * 0.86, cy + sy * Math.sin(tm) * rr * 0.86, px, py); } } }, L * 0.25, `rgba(225,225,215,${a})`);
}
function mudFloor(g, y0, base, seed, swirl = true) { // gobar-leeped mud floor with sweep arcs
  fs(g, rect(-0.1, y0, W + 0.2, H - y0 + 0.2), base, L);
  clipTo(g, rect(-0.1, y0, W + 0.2, H - y0 + 0.2), () => { plaster(g, [0, y0, W, H - y0], seed, 0.09); const R = rng(seed + 1);
    if (swirl) for (let i = 0; i < 26; i++) { const x = R() * W, y = y0 + 0.3 + R() * (H - y0), r = 0.4 + R() * 0.7; so(g, g => g.ellipse(x, y, r, r * 0.25, 0, Math.PI * 1.1, Math.PI * 1.9), L * 0.35, 'rgba(60,40,20,0.22)'); }
    const gr = g.createLinearGradient(0, y0, 0, y0 + 0.6); gr.addColorStop(0, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, y0, W, 0.6); });
}
function mudWall(g, box, base, seed, dado = '#7a5a3a') { const [x, y, w, h] = box;
  fs(g, rect(...box), base, L);
  clipTo(g, rect(...box), () => { plaster(g, box, seed, 0.08); fo(g, rect(x, y + h - 0.7, w, 0.7), dado); fo(g, rect(x, y + h - 0.72, w, 0.04), 'rgba(0,0,0,0.25)');
    const R = rng(seed + 3); for (let i = 0; i < 4; i++) crack(g, x + R() * w, y + R() * h * 0.6, seed + i, 0.8 + R()); });
}

// =====================================================================================
// 1. KAMRA: Meena's room at night. Door with a gap under it (left), high barred window, wall clock 10:59,
//    bare bulb, aala with a diya, charpai, tin trunk, lalten on a stool with her books.
//    o.light: 'lalten' (power gone) | 'bulb' (before 11)
export function drawKamra(g, o = {}) {
  const light = o.light || 'lalten', bulbOn = light === 'bulb';
  const FL = 6.6; // floor line
  mudWall(g, [-0.1, -0.1, W + 0.2, FL + 0.1], '#c49a68', 101);
  // ceiling beams (kadi) + battens
  fs(g, rect(-0.1, -0.1, W + 0.2, 0.55), '#4a2e18', L); for (let x = 0.4; x < W; x += 1.6) { fs(g, rect(x, 0.3, 0.4, 0.32), '#5e3a1e', L); fo(g, rect(x + 0.25, 0.3, 0.15, 0.32), 'rgba(0,0,0,0.25)'); }
  fs(g, rect(-0.1, 0.55, W + 0.2, 0.14), '#6a4424', L);
  hatch(g, [0, 0.69, W, 0.55], { angle: Math.PI / 2, gap: 0.05, lw: 0.007, col: 'rgba(40,20,10,0.22)' });
  for (const [x0, a] of [[0, 1.0], [W - 0.9, -1.0]]) hatch(g, [x0, 0.69, 0.9, FL - 0.69], { angle: a, gap: 0.05, lw: 0.007, col: 'rgba(40,20,10,0.2)' });
  // door (left) with a gap underneath
  woodDoor(g, 0.9, 2.4, 2.5, FL - 2.4, { gap: 0.13 });
  // switchboard + wire running up to the bulb
  fs(g, rect(3.85, 3.6, 0.45, 0.6), '#e8e0cc', L * 0.7); for (const [sx, sy] of [[3.97, 3.78], [4.17, 3.78]]) fs(g, rect(sx - 0.03, sy - 0.06, 0.06, 0.12), '#2a2420', L * 0.3); fs(g, g => g.arc(4.07, 4.02, 0.05, 0, TAU), '#2a2420', L * 0.3);
  so(g, g => { g.moveTo(4.07, 3.6); g.lineTo(4.07, 0.8); g.lineTo(6.9, 0.8); }, L * 0.5, '#2a2420'); for (let x = 4.3; x < 6.9; x += 0.5) fs(g, rect(x - 0.03, 0.76, 0.06, 0.08), '#e8e0cc', L * 0.3);
  // high barred window showing the night (moon glow)
  fs(g, rect(5.0, 1.35, 1.5, 1.05), '#5a3a1e', L * 1.1); fs(g, rect(5.12, 1.47, 1.26, 0.81), '#1a2440', L * 0.8);
  clipTo(g, rect(5.12, 1.47, 1.26, 0.81), () => { glowAt(g, 6.0, 1.7, 0.9, MOON, 0.55); stars(g, 0, 0, 1); fo(g, g => g.arc(6.05, 1.72, 0.12, 0, TAU), '#e8ecf0'); fo(g, rect(5.12, 2.0, 1.3, 0.3), '#0c121e'); for (let x = 5.15; x < 6.4; x += 0.22) fo(g, g => g.ellipse(x, 2.0, 0.14, 0.09, 0, 0, TAU), '#0c121e'); });
  for (let k = 1; k < 5; k++) fs(g, rect(5.12 + k * 0.252 - 0.02, 1.47, 0.04, 0.81), '#2a2a2e', L * 0.3);
  fs(g, rect(4.9, 2.4, 1.7, 0.12), '#6a4a2a', L);
  // bulb
  bulb(g, 6.9, 0.69, 1.25, bulbOn);
  // wall clock 10:59
  clock(g, 8.6, 1.75, 0.46, 10, 59);
  // calendar (goddess print, 1 sheet per month)
  fs(g, rect(10.25, 1.55, 0.95, 1.4), '#f4ecd8', L * 0.7); fs(g, rect(10.33, 1.65, 0.79, 0.7), '#d65a2a', L * 0.5);
  clipTo(g, rect(10.33, 1.65, 0.79, 0.7), () => { glowAt(g, 10.72, 1.95, 0.45, 'rgba(255,220,120,A)', 0.9); fo(g, g => { g.moveTo(10.55, 2.35); g.quadraticCurveTo(10.72, 1.75, 10.9, 2.35); g.closePath(); }, '#b0182a'); fo(g, g => g.arc(10.72, 1.92, 0.08, 0, TAU), '#8a5a3a'); fo(g, g => g.arc(10.72, 1.92, 0.15, Math.PI, TAU), '#f2c84a'); });
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) fo(g, rect(10.36 + c * 0.11, 2.45 + r * 0.11, 0.06, 0.05), c === 0 ? 'rgba(200,40,30,0.7)' : 'rgba(40,30,20,0.55)');
  so(g, g => { g.moveTo(10.72, 1.55); g.lineTo(10.72, 1.42); }, L * 0.6); fs(g, g => g.arc(10.72, 1.4, 0.03, 0, TAU), '#8a8a8a', L * 0.3);
  // wooden peg (khoonti) with dadi's shawl + Meena's school bag
  fs(g, rect(12.0, 2.35, 1.6, 0.1), '#5e3a1e', L * 0.8); for (const px of [12.3, 13.3]) fs(g, rect(px - 0.04, 2.42, 0.08, 0.15), '#5e3a1e', L * 0.5);
  fs(g, g => { g.moveTo(12.12, 2.5); g.quadraticCurveTo(12.3, 2.42, 12.5, 2.52); g.lineTo(12.62, 3.7); g.quadraticCurveTo(12.3, 3.82, 12.0, 3.68); g.closePath(); }, '#e8e3d6', L * 0.7); fo(g, rect(12.0, 3.55, 0.62, 0.1), '#9a3a3a');
  fs(g, g => g.roundRect(13.05, 2.65, 0.55, 0.65, 0.08), '#2a5a8a', L * 0.7); so(g, g => { g.moveTo(13.15, 2.66); g.lineTo(13.3, 2.5); g.lineTo(13.45, 2.66); }, L * 0.6, '#1a3a5a'); fs(g, rect(13.1, 2.9, 0.45, 0.2), '#3a6a9a', L * 0.4);
  // aala (wall niche) with an unlit diya and a matchbox
  fs(g, arch(14.3, 3.2, 0.9, 0.95), '#5a3e26', L); clipTo(g, arch(14.3, 3.2, 0.9, 0.95), () => { fo(g, rect(14.3, 3.2, 0.9, 0.95), 'rgba(0,0,0,0.35)'); hatch(g, [14.3, 3.2, 0.9, 0.95], { angle: 0.9, gap: 0.04, col: 'rgba(0,0,0,0.3)' }); });
  diya(g, 14.65, 4.12, 0.7, false); fs(g, rect(14.88, 4.04, 0.2, 0.08), '#e0b830', L * 0.4);
  // floor
  mudFloor(g, FL, '#9a7450', 111);
  // matka on its ring at the far left
  matka(g, 0.55, 8.6, 1.05);
  // tin trunk against the wall, charpai in front of it
  tinTrunk(g, 11.4, FL + 0.25, 1.5, 0.75);
  charpai(g, 9.5, 7.55, 5.9, 1.15, 0.8, 3);
  // rolled razai + pillow on the charpai
  fs(g, g => g.roundRect(13.5, 6.55, 1.55, 0.6, 0.3), '#8a2a3a', L); for (let k = 1; k < 4; k++) so(g, g => { g.moveTo(13.5 + k * 0.38, 6.57); g.lineTo(13.52 + k * 0.38, 7.13); }, L * 0.4, 'rgba(0,0,0,0.3)');
  fs(g, g => g.ellipse(13.6, 6.85, 0.2, 0.29, 0, 0, TAU), '#a83a4a', L * 0.7); so(g, g => g.ellipse(13.6, 6.85, 0.09, 0.14, 0, 0, TAU), L * 0.4, 'rgba(0,0,0,0.35)');
  fs(g, g => g.roundRect(10.0, 6.62, 1.2, 0.36, 0.17), '#e8e0cc', L * 0.8); fo(g, g => g.roundRect(10.05, 6.62, 1.1, 0.12, 0.06), 'rgba(160,60,60,0.5)');
  // low wooden stool with the lalten + her books
  const sx = 7.5, sy = 7.0;
  fs(g, poly([[sx - 0.85, sy], [sx + 0.85, sy], [sx + 0.95, sy + 0.16], [sx - 0.95, sy + 0.16]]), '#8a5a2c', L); fs(g, rect(sx - 0.95, sy + 0.16, 1.9, 0.1), '#6a4420', L * 0.8); for (const lx of [sx - 0.85, sx + 0.75]) fs(g, rect(lx, sy + 0.26, 0.1, 0.55), '#5e3a1a', L * 0.7);
  fo(g, g => g.ellipse(sx, sy + 0.84, 1.15, 0.13, 0, 0, TAU), 'rgba(0,0,0,0.35)');
  lalten(g, sx + 0.1, sy, 0.95, !bulbOn);
  books(g, 8.95, 8.55, 4);
  // light
  if (bulbOn) lightGrade(g, '#9a8f84', [[6.9, 1.6, 11, '#fff2d0', 0.9], [6.9, 1.6, 4, '#fff6e0', 0.4]]);
  else lightGrade(g, '#262c44', [[7.6, 6.1, 7.5, '#ffc888', 1.0], [7.6, 6.1, 2.5, '#fff0d0', 0.6], [6.0, 1.9, 1.6, '#6070a0', 0.4]]);
  add(g, () => { if (bulbOn) glowAt(g, 6.9, 1.6, 2.2, 'rgba(255,245,210,A)', 0.35);
    else { glowAt(g, 7.6, 6.5, 1.2, 'rgba(255,220,150,A)', 0.55); fo(g, rect(0.9, FL - 0.13, 2.5, 0.13), 'rgba(110,130,190,0.55)'); } });
  if (!bulbOn) lalten(g, sx + 0.1, sy, 0.95, true); // globe drawn again on top of the grade so the flame stays bright
  vignette(g, bulbOn ? 0.35 : 0.6);
}

// =====================================================================================
// 2. DARWAZA (andar se): close-up of the door from inside, lalten on the floor; the gap under the door
//    o.under: 'fingers' (long black fingers creeping in) | 'feet' (two shadows of feet breaking the light) | 'none'
export function drawDarwaza(g, o = {}) {
  const under = o.under || 'fingers', FL = 7.55;
  mudWall(g, [-0.1, -0.1, W + 0.2, FL + 0.1], '#c49a68', 201);
  // door, big
  const dx = 4.2, dw = 7.6, dy = 0.5;
  woodDoor(g, dx, dy, dw, FL - dy, { gap: 0.2 });
  // the moonlit strip in the gap, broken by feet shadows
  mudFloor(g, FL, '#9a7450', 211, false);
  // a toran-less nail with a lemon-chilli charm hanging on the door frame (village nazar-battu)
  so(g, g => { g.moveTo(8.0, 0.22); g.lineTo(8.0, 0.75); }, L * 0.5, '#2a2018'); fs(g, g => g.ellipse(8.0, 0.82, 0.09, 0.08, 0, 0, TAU), '#d8c43a', L * 0.5);
  for (let k = 0; k < 4; k++) fs(g, g => { g.moveTo(7.97 + (k % 2) * 0.06 - 0.03, 0.9 + k * 0.1); g.quadraticCurveTo(8.0, 0.97 + k * 0.1, 8.04, 1.02 + k * 0.1); g.lineTo(8.0, 1.06 + k * 0.1); g.closePath(); }, '#2a6a2a', L * 0.4);
  fs(g, g => g.ellipse(8.0, 1.36, 0.035, 0.12, 0, 0, TAU), '#c8261a', L * 0.4);
  // slipper pair by the door
  for (const [cx, a] of [[2.6, -0.1], [3.1, 0.15]]) { g.save(); g.translate(cx, 8.25); g.rotate(a); fs(g, g => g.ellipse(0, 0, 0.17, 0.42, 0, 0, TAU), '#2a5a9a', L * 0.7); so(g, g => { g.moveTo(-0.12, -0.12); g.lineTo(0, -0.25); g.lineTo(0.12, -0.12); }, L * 0.8, '#e8e0cc'); g.restore(); }
  // lalten on the floor, bottom right
  lightGrade(g, '#3a4262', [[13.6, 7.6, 11, '#ffc888', 1.0], [13.6, 7.6, 3, '#fff0d0', 0.55]]);
  add(g, () => { const gy = FL - 0.2, gh = 0.2; fo(g, rect(dx, gy, dw, gh), 'rgba(120,145,205,0.75)');
    const gr = g.createLinearGradient(0, FL, 0, FL + 0.9); gr.addColorStop(0, 'rgba(110,130,190,0.35)'); gr.addColorStop(1, 'rgba(110,130,190,0)'); g.fillStyle = gr; fo(g, poly([[dx, FL], [dx + dw, FL], [dx + dw + 0.4, FL + 0.9], [dx - 0.4, FL + 0.9]]), gr); });
  if (under === 'feet') { for (const fx of [7.1, 8.5]) { fo(g, rect(fx, FL - 0.2, 0.75, 0.2), '#05060a'); const gr = g.createLinearGradient(0, FL, 0, FL + 0.9); gr.addColorStop(0, 'rgba(5,6,10,0.85)'); gr.addColorStop(1, 'rgba(5,6,10,0)'); fo(g, poly([[fx, FL], [fx + 0.75, FL], [fx + 0.95, FL + 0.9], [fx - 0.2, FL + 0.9]]), gr); } }
  if (under === 'fingers') {
    for (const fx of [6.75, 8.45]) { fo(g, rect(fx, FL - 0.2, 0.8, 0.2), '#05060a'); }
    g.save(); g.translate(0, 0); // two hands reach under the door, flat on the floor, fingers pointing into the room
    for (const [hx, ang, k] of [[7.15, 0.18, 1.7], [8.85, -0.15, 1.85]]) { g.save(); g.translate(hx, FL - 0.14); g.scale(k, k * 0.8); drawShadowHand(g, 0, 0, 1, ang, 0.02 / k); g.restore(); }
    g.restore();
  }
  add(g, () => glowAt(g, 13.6, 8.0, 1.6, 'rgba(255,220,150,A)', 0.5));
  lalten(g, 13.6, 8.75, 1.25, true);
  vignette(g, 0.6);
}

// =====================================================================================
// 3. AANGAN: courtyard. Back: verandah (osara) with tiled roof, two pillars, door to the kamra, folk mandana on
//    the wall. Left: chulha + uple on the wall. Middle: tulsi chaura, kanche ring on the floor. Right: the main
//    door in the boundary wall, open a crack onto the lane with the well. Neem branch overhead.
//    o.time: 'day' | 'night'
export function drawAangan(g, o = {}) {
  const night = o.time === 'night', FL = 5.7;
  // sky + neem behind
  const sk = g.createLinearGradient(0, 0, 0, 3); sk.addColorStop(0, '#7ab4e0'); sk.addColorStop(1, '#d8ecf4'); g.fillStyle = sk; g.fillRect(0, 0, W, 3.2);
  if (night) { stars(g, 120, 2.2, 9); fo(g, g => g.arc(10.5, 0.42, 0.24, 0, TAU), '#ffffff'); }
  // distant rooftops over the boundary wall
  { const R = rng(31); let x = 9.6; while (x < W) { const w = 1 + R() * 1.4, h = 0.4 + R() * 0.5; fs(g, rect(x, 2.4 - h, w, h + 0.4), R() < 0.5 ? '#b89068' : '#a88060', L * 0.7); fs(g, poly([[x - 0.1, 2.4 - h], [x + w / 2, 2.4 - h - 0.35], [x + w + 0.1, 2.4 - h]]), '#8a4a30', L * 0.7); x += w + 0.1; } }
  // boundary wall (right) with the main door
  mudWall(g, [9.4, 2.3, 6.8, FL - 2.3 + 0.05], '#c8a074', 301);
  fs(g, rect(9.35, 2.18, 6.9, 0.16), '#a8805a', L);
  // main door, one leaf open a little onto the lane
  const mx = 12.2, mw = 2.2, my = 2.85;
  fs(g, rect(mx - 0.25, my - 0.3, mw + 0.5, FL - my + 0.3), '#5a3618', L * 1.1);
  fs(g, rect(mx, my, mw, FL - my), '#e6d8b8', L); // the lane, bright
  clipTo(g, rect(mx, my, mw, FL - my), () => { fo(g, rect(mx, my, mw, 1.6), '#cfe4ee'); fo(g, rect(mx, my + 1.4, mw, 2), '#c8a878');
    fs(g, rect(mx + 0.9, my + 0.5, 1.6, 1.0), '#b08860', L * 0.6); fs(g, poly([[mx + 0.8, my + 0.5], [mx + 1.7, my + 0.15], [mx + 2.6, my + 0.5]]), '#8a4a30', L * 0.6);
    // the well (kuan) out in the lane
    fs(g, g => g.ellipse(mx + 0.9, my + 2.2, 0.6, 0.14, 0, 0, TAU), '#8a8a84', L * 0.6); fs(g, rect(mx + 0.3, my + 2.2, 1.2, 0.4), '#a8a49a', L * 0.6); fo(g, g => g.ellipse(mx + 0.9, my + 2.2, 0.45, 0.08, 0, 0, TAU), '#1a1a1a');
    for (const px of [mx + 0.35, mx + 1.45]) fs(g, rect(px - 0.04, my + 1.4, 0.08, 0.82), '#6a4a2a', L * 0.4); fs(g, rect(mx + 0.3, my + 1.38, 1.25, 0.07), '#6a4a2a', L * 0.4);
    fo(g, poly([[mx, FL], [mx + mw, FL], [mx + mw, FL - 0.4]]), 'rgba(0,0,0,0.12)'); });
  fs(g, poly([[mx, my], [mx + 0.85, my + 0.12], [mx + 0.85, FL + 0.12], [mx, FL]]), '#7a4a24', L); // left leaf, swung in
  fs(g, rect(mx + 1.25, my, mw - 1.25, FL - my), '#7a4a24', L); // right leaf, half closed
  for (const [x0, x1] of [[mx, mx + 0.85], [mx + 1.25, mx + mw]]) for (const fy of [0.3, 0.55, 0.85]) so(g, g => { g.moveTo(x0, my + (FL - my) * fy); g.lineTo(x1, my + (FL - my) * fy + (x0 === mx ? 0.1 : 0)); }, L * 0.5, 'rgba(0,0,0,0.4)');
  fs(g, rect(mx - 0.4, my - 0.45, mw + 0.8, 0.18), '#6a4424', L);
  // verandah (osara): back wall, tiled roof, two pillars, door to the kamra
  mudWall(g, [-0.1, 1.6, 9.6, FL - 1.6 + 0.05], '#d4ac7c', 311);
  // mandana / rice-paste folk motifs + handprints on the wall
  g.save(); g.strokeStyle = '#f4ecdc'; g.lineWidth = L * 0.7;
  for (const [cx, cy] of [[2.0, 3.05], [7.6, 3.05]]) { for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; P(g, g => { g.moveTo(cx, cy); g.quadraticCurveTo(cx + Math.cos(a + 0.3) * 0.25, cy + Math.sin(a + 0.3) * 0.25, cx + Math.cos(a) * 0.35, cy + Math.sin(a) * 0.35); }); g.stroke(); } P(g, g => g.arc(cx, cy, 0.42, 0, TAU)); g.stroke(); P(g, g => g.arc(cx, cy, 0.08, 0, TAU)); g.stroke(); }
  P(g, g => { for (let x = 0; x < 9.4; x += 0.3) { g.moveTo(x, FL - 0.85); g.lineTo(x + 0.15, FL - 1.0); g.lineTo(x + 0.3, FL - 0.85); } }); g.stroke(); g.restore();
  for (const [hx, hy] of [[6.4, 3.0], [6.65, 3.15]]) { fo(g, g => g.ellipse(hx, hy, 0.09, 0.11, 0, 0, TAU), 'rgba(190,50,30,0.75)'); for (let k = 0; k < 4; k++) fo(g, g => g.ellipse(hx - 0.07 + k * 0.045, hy - 0.16, 0.017, 0.06, 0, 0, TAU), 'rgba(190,50,30,0.75)'); }
  { const gr = g.createLinearGradient(0, 1.76, 0, 2.9); gr.addColorStop(0, 'rgba(40,20,10,0.45)'); gr.addColorStop(1, 'rgba(40,20,10,0)'); g.fillStyle = gr; g.fillRect(-0.1, 1.76, 9.6, 1.2); hatch(g, [-0.1, 1.76, 9.6, 0.55], { angle: 0.9, gap: 0.05, lw: 0.008, col: 'rgba(40,20,10,0.3)' }); }
  // door to the kamra
  fs(g, rect(4.15, 2.35, 1.7, FL - 2.35), '#5a3618', L * 1.1); fs(g, rect(4.35, 2.55, 1.3, FL - 2.55), '#1c120c', L);
  clipTo(g, rect(4.35, 2.55, 1.3, FL - 2.55), () => { fs(g, poly([[4.35, 2.55], [4.75, 2.65], [4.75, FL + 0.1], [4.35, FL]]), '#7a4a24', L); hatch(g, [4.75, 2.55, 0.9, 3.2], { angle: 0.9, gap: 0.04, col: 'rgba(0,0,0,0.4)' }); });
  // clothes line under the eave
  clothesLine(g, 0.2, 1.95, 3.7, 1.95, [[0.15, 0.45, 0.7, '#e8b934'], [0.4, 0.38, 0.55, '#3c6cb4'], [0.62, 0.5, 0.8, '#7e2420'], [0.86, 0.35, 0.5, '#e8e3d6']]);
  // roof: tiles (khaprail) sloping toward us, held by a beam and two pillars
  const rf = poly([[-0.2, 0.55], [9.9, 0.55], [9.9, 1.55], [-0.2, 1.55]]);
  fs(g, rf, '#9a4a2c', L * 1.1);
  clipTo(g, rf, () => { for (let r = 0; r < 6; r++) { const y = 0.6 + r * 0.17; so(g, g => { for (let x = -0.2; x < 10; x += 0.18) { g.moveTo(x, y); g.quadraticCurveTo(x + 0.09, y + 0.09, x + 0.18, y); } }, L * 0.6, '#6a2e18'); } fo(g, rect(-0.2, 0.55, 10.1, 0.2), 'rgba(0,0,0,0.2)'); });
  for (let x = -0.1; x < 9.9; x += 0.18) fs(g, g => { g.moveTo(x, 1.55); g.quadraticCurveTo(x + 0.09, 1.66, x + 0.18, 1.55); g.closePath(); }, '#8a3e22', L * 0.4);
  fs(g, rect(-0.1, 1.6, 9.6, 0.16), '#5a3618', L);
  for (const px of [0.55, 8.85]) { fs(g, rect(px - 0.13, 1.76, 0.26, FL - 1.76), '#7a4a24', L); fo(g, rect(px + 0.03, 1.76, 0.1, FL - 1.76), 'rgba(0,0,0,0.25)'); fs(g, rect(px - 0.22, 1.76, 0.44, 0.12), '#5a3618', L * 0.7); fs(g, rect(px - 0.2, FL - 0.18, 0.4, 0.18), '#9a8a74', L * 0.7); }
  // raised verandah plinth
  fs(g, rect(-0.1, FL - 0.1, 9.6, 0.35), '#b8946a', L); fo(g, rect(-0.1, FL + 0.18, 9.6, 0.07), 'rgba(0,0,0,0.3)');
  // neem branch overhead, top right
  { const R = rng(41); so(g, g => { g.moveTo(16.3, 0.2); g.quadraticCurveTo(13.5, 0.4, 11.0, 1.1); }, 0.07, '#4a3626'); so(g, g => { g.moveTo(13.4, 0.48); g.quadraticCurveTo(12.6, 0.1, 11.8, -0.1); }, 0.04, '#4a3626');
    for (let i = 0; i < 70; i++) { const t = R(), x = 16.2 - t * 5.3, y = 0.2 + t * 0.85 + (R() - 0.5) * 0.7; g.save(); g.translate(x, y); g.rotate(R() * TAU); fs(g, g => g.ellipse(0, 0, 0.12, 0.04, 0, 0, TAU), R() < 0.5 ? '#3e7a32' : '#2e6228', L * 0.3); g.restore(); } }
  // courtyard floor
  mudFloor(g, FL + 0.25, '#b8946a', 321);
  { const gr = g.createLinearGradient(0, FL, 0, FL + 0.5); gr.addColorStop(0, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(9.4, FL, 6.8, 0.5); }
  // chulha corner (left front): low mud wall with uple, chulha, brass pots, firewood
  uple(g, 0.15, 3.3, 3, 3);
  chulha(g, 1.6, 7.5, 1.15, night ? false : true);
  if (!night) { for (let i = 0; i < 14; i++) { const x = 1.6 + Math.sin(i * 0.7) * 0.25 + i * 0.03, y = 6.15 - i * 0.22, r = 0.18 + i * 0.035; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(235,235,230,${0.32 - i * 0.02})`); gr.addColorStop(1, 'rgba(235,235,230,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }
  for (let i = 0; i < 6; i++) { g.save(); g.translate(0.15 + i * 0.08, 8.1 - i * 0.03); g.rotate(-0.05 + i * 0.02); fs(g, rect(0, -0.06, 1.2, 0.1), '#6a4a2a', L * 0.5); g.restore(); }
  for (const [px, r] of [[3.05, 0.22], [3.5, 0.17]]) { fs(g, g => { g.moveTo(px - r * 0.6, 7.6); g.bezierCurveTo(px - r * 1.4, 7.55, px - r * 1.3, 7.6 - r * 1.4, px - r * 0.45, 7.6 - r * 1.6); g.lineTo(px + r * 0.45, 7.6 - r * 1.6); g.bezierCurveTo(px + r * 1.3, 7.6 - r * 1.4, px + r * 1.4, 7.55, px + r * 0.6, 7.6); g.closePath(); }, '#d8a840', L * 0.7); fs(g, g => g.ellipse(px, 7.6 - r * 1.62, r * 0.55, r * 0.14, 0, 0, TAU), '#b8882a', L * 0.5); }
  // tulsi chaura (middle) and Chhotu's kanche ring scratched on the floor
  tulsiChaura(g, 8.0, 7.05, 1.0, night);
  so(g, g => g.ellipse(11.0, 7.9, 0.75, 0.22, 0, 0, TAU), L * 0.8, 'rgba(70,45,20,0.7)');
  for (const [kx, ky, col] of [[10.8, 7.88, '#3aa0c8'], [11.15, 7.95, '#d84a3a'], [11.3, 7.82, '#4ac870'], [12.1, 8.15, '#e0c040']]) { fs(g, g => g.arc(kx, ky, 0.055, 0, TAU), col, L * 0.4); fo(g, g => g.arc(kx - 0.015, ky - 0.018, 0.016, 0, TAU), 'rgba(255,255,255,0.8)'); }
  // a peedha (low seat) and broom near the verandah
  fs(g, poly([[5.6, 6.35], [6.7, 6.35], [6.8, 6.48], [5.5, 6.48]]), '#8a5a2c', L * 0.8); for (const lx of [5.58, 6.68]) fs(g, rect(lx, 6.48, 0.07, 0.2), '#5e3a1a', L * 0.5);
  { g.save(); g.translate(9.25, 5.95); g.rotate(0.35); fs(g, rect(-0.04, -0.6, 0.08, 0.5), '#8a2a20', L * 0.5); fs(g, poly([[-0.05, -0.1], [0.05, -0.1], [0.22, 0.55], [-0.22, 0.55]]), '#c8b070', L * 0.6); g.restore(); }
  if (night) {
    lightGrade(g, '#323c60', [[7.98, 6.6, 4.2, '#ffc888', 0.8], [7.98, 6.6, 1.0, '#fff0d0', 0.4], [13.3, 3.6, 2.4, '#7080b0', 0.35], [10.5, 0.42, 1.6, '#c0d0ff', 0.9]]);
    add(g, () => glowAt(g, 10.5, 0.42, 0.9, MOON, 0.4));
    add(g, () => { glowAt(g, 7.98, 6.5, 0.6, 'rgba(255,220,150,A)', 0.6); fo(g, rect(mx + 0.85, my, 0.4, FL - my), 'rgba(80,100,150,0.35)'); });
    diya(g, 7.98, 6.52, 0.55, true, false);
  } else lightGrade(g, '#fff4e4', [[12, 1, 12, '#fff8e8', 0.2]]);
  vignette(g, night ? 0.6 : 0.3);
}

// =====================================================================================
// 4. GALI: village lane at night in true perspective (camera 1.6 m up, lane 6 m wide). Kachcha houses both
//    sides (tile / thatch roofs, doors, barred windows), a nali along the left, the transformer on its two-pole
//    platform (left), a single-bulb pole (right, front), wires.  o.time: 'night' (bulb on) | 'dark' (power gone) | 'dusk'
export function drawGali(g, o = {}) {
  const time = o.time || 'night', VX = 8.3, VY = 4.55, F = 3.9, CY = 1.6; const dusk = time === 'dusk', dark = time === 'dark';
  const S = (X, Y, z) => [VX + X * F / z, VY + (CY - Y) * F / z];
  const quad = (a, b, c, d) => poly([a, b, c, d]);
  // sky
  const sk = g.createLinearGradient(0, 0, 0, 4.8);
  if (dusk) { sk.addColorStop(0, '#3a3a6a'); sk.addColorStop(0.6, '#c06a5a'); sk.addColorStop(1, '#f0a860'); } else { sk.addColorStop(0, '#0a1020'); sk.addColorStop(1, '#22304e'); }
  g.fillStyle = sk; g.fillRect(0, 0, W, 4.8);
  if (!dusk) { stars(g, 140, 3.8, 21); glowAt(g, 5.6, 0.85, 1.5, MOON, 0.4); fs(g, g => g.arc(5.6, 0.85, 0.3, 0, TAU), '#eceee4', L * 0.6); g.fillStyle = 'rgba(150,150,140,0.35)'; for (const [x, y, r] of [[5.5, 0.77, 0.07], [5.72, 0.95, 0.05]]) { P(g, g => g.arc(x, y, r, 0, TAU)); g.fill(); } }
  else { glowAt(g, 8.6, 4.4, 2.6, 'rgba(255,200,120,A)', 0.6); fo(g, g => g.arc(8.6, 4.5, 0.36, Math.PI, TAU), '#ffd890'); }
  // tree line + temple shikhara closing the lane
  { const R = rng(22); for (let i = 0; i < 40; i++) { const x = 2 + i * 0.32, h = 0.35 + R() * 0.45; fo(g, g => g.ellipse(x, VY - h * 0.5, 0.26, h * 0.55, 0, 0, TAU), dusk ? '#4a3a4a' : '#0e1624'); } }
  { const [tx, tb] = S(0.6, 0, 30); shikhara(g, tx, tb, 0.33, dusk ? '#a87870' : '#4a4e62', dusk ? '#8a6058' : '#363a4c'); }
  // ground
  fs(g, rect(-0.1, VY, W + 0.2, H - VY + 0.1), '#9a7a58', L);
  clipTo(g, rect(-0.1, VY, W + 0.2, H - VY + 0.1), () => { plaster(g, [0, VY, W, H - VY], 401, 0.1); const R = rng(402);
    for (let i = 0; i < 70; i++) { const z = 1 + R() * 25, X = (R() - 0.5) * 5; const [x, y] = S(X, 0, z); so(g, g => { g.moveTo(x, y); g.lineTo(x + 0.6 * F / z, y); }, L * 0.4, 'rgba(60,40,20,0.3)'); }
    for (const X of [-0.9, 0.9]) so(g, g => { g.moveTo(...S(X, 0, 0.8)); g.lineTo(...S(X, 0, 60)); }, L * 1.6, 'rgba(70,50,30,0.3)'); // cart ruts
    fs(g, quad(S(-2.75, 0, 0.8), S(-2.35, 0, 0.8), S(-2.35, 0, 60), S(-2.75, 0, 60)), '#34362f', L * 0.8); fo(g, quad(S(-2.7, 0, 0.8), S(-2.45, 0, 0.8), S(-2.45, 0, 60), S(-2.7, 0, 60)), '#465048'); // nali
    { const [px, py] = S(0.9, 0, 2.6), k = F / 2.6; fs(g, g => g.ellipse(px, py, 0.75 * k, 0.07 * k, 0, 0, TAU), '#4a5a70', L * 0.5); } });
  // houses, far to near, both sides
  const house = (s, z0, z1, h, roofT, col, R) => {
    const X = s * 3;
    const gable = [S(X, 0, z0), S(X, h, z0), S(X + s * 1.9, h + 1.1, z0), S(X + s * 3.8, h, z0), S(X + s * 3.8, 0, z0)];
    fs(g, poly(gable), shadeHex(col, 0.78), L * 0.8); clipTo(g, poly(gable), () => hatch(g, [Math.min(...gable.map(p => p[0])), Math.min(...gable.map(p => p[1])), 6, 4], { angle: 0.9, gap: 0.05, col: 'rgba(40,20,10,0.25)' }));
    const back = quad(S(X, h, z0), S(X, h, z1), S(X + s * 1.9, h + 1.1, z1), S(X + s * 1.9, h + 1.1, z0));
    fs(g, back, roofT ? '#8a7448' : '#944a2c', L * 0.8);
    clipTo(g, back, () => { for (let i = 0; i <= 24; i++) { const z = z0 + (z1 - z0) * i / 24; so(g, g => { g.moveTo(...S(X, h, z)); g.lineTo(...S(X + s * 1.9, h + 1.1, z)); }, L * 0.45, roofT ? 'rgba(60,45,20,0.6)' : 'rgba(70,25,10,0.6)'); }
      if (!roofT) for (let r = 1; r < 5; r++) so(g, g => { g.moveTo(...S(X + s * 0.38 * r, h + 0.22 * r, z0)); g.lineTo(...S(X + s * 0.38 * r, h + 0.22 * r, z1)); }, L * 0.4, 'rgba(70,25,10,0.6)'); });
    const wall = quad(S(X, 0, z0), S(X, 0, z1), S(X, h, z1), S(X, h, z0));
    fs(g, wall, col, L);
    clipTo(g, wall, () => { const xs = wall.length; const [ax, ay] = S(X, h, z0), [bx2, by2] = S(X, 0, z1); const bx = [Math.min(ax, bx2) - 0.1, Math.min(ay, S(X, h, z1)[1]) - 0.1, Math.abs(bx2 - ax) + 0.2, Math.abs(S(X, 0, z0)[1] - ay) + 0.2];
      plaster(g, bx, 430 + z0 * 10 | 0, 0.09); fo(g, quad(S(X, 0, z0), S(X, 0, z1), S(X, 0.35, z1), S(X, 0.35, z0)), 'rgba(90,40,25,0.4)');
      fo(g, quad(S(X, h, z0), S(X, h, z1), S(X, h - 0.5, z1), S(X, h - 0.5, z0)), 'rgba(0,0,0,0.22)'); // eave shadow
      if (z0 < 6) crack(g, ...S(X, h * 0.8, z0 + (z1 - z0) * 0.3), 440 + z0 | 0, 0.5 * F / z0);
      if (R() < 0.5 && z0 < 8) { // painted folk border
        so(g, g => { for (let i = 0; i < 16; i++) { const za = z0 + (z1 - z0) * i / 16, zb = z0 + (z1 - z0) * (i + 0.5) / 16, zc = z0 + (z1 - z0) * (i + 1) / 16; i ? g.lineTo(...S(X, 0.55, za)) : g.moveTo(...S(X, 0.55, za)); g.lineTo(...S(X, 0.75, zb)); g.lineTo(...S(X, 0.55, zc)); } }, L * 0.5, 'rgba(245,235,215,0.8)'); } });
    // door + window on this wall
    const zd = z0 + (z1 - z0) * (0.2 + R() * 0.15), zd1 = zd + 1.0, zw = zd1 + 0.6 + R() * 0.3, zw1 = zw + 0.75;
    const lit = (dark && R() < 0.55) || (!dark && !dusk && R() < 0.2);
    fs(g, quad(S(X, 0, zd - 0.12), S(X, 0, zd1 + 0.12), S(X, 2.15, zd1 + 0.12), S(X, 2.15, zd - 0.12)), '#4a2e18', L * 0.8);
    fs(g, quad(S(X, 0, zd), S(X, 0, zd1), S(X, 2.0, zd1), S(X, 2.0, zd)), '#6e4424', L * 0.6);
    so(g, g => { g.moveTo(...S(X, 0, (zd + zd1) / 2)); g.lineTo(...S(X, 2.0, (zd + zd1) / 2)); }, L * 0.5, 'rgba(0,0,0,0.6)');
    for (const yy of [0.5, 1.5]) so(g, g => { g.moveTo(...S(X, yy, zd)); g.lineTo(...S(X, yy, zd1)); }, L * 0.4, 'rgba(0,0,0,0.4)');
    if (lit) fo(g, quad(S(X, 0, (zd + zd1) / 2 - 0.03), S(X, 0, (zd + zd1) / 2 + 0.03), S(X, 2.0, (zd + zd1) / 2 + 0.03), S(X, 2.0, (zd + zd1) / 2 - 0.03)), '#ffc060');
    if (zw1 < z1 - 0.2) { fs(g, quad(S(X, 1.15, zw - 0.08), S(X, 1.15, zw1 + 0.08), S(X, 1.95, zw1 + 0.08), S(X, 1.95, zw - 0.08)), '#4a2e18', L * 0.6);
      fs(g, quad(S(X, 1.22, zw), S(X, 1.22, zw1), S(X, 1.88, zw1), S(X, 1.88, zw)), (lit && dark) ? '#e8a048' : '#18120e', L * 0.5);
      for (let k = 1; k < 4; k++) { const zz = zw + (zw1 - zw) * k / 4; so(g, g => { g.moveTo(...S(X, 1.22, zz)); g.lineTo(...S(X, 1.88, zz)); }, L * 0.5, '#3a2a1a'); } }
    const eave = quad(S(X, h, z0), S(X, h, z1), S(X - s * 0.55, h - 0.3, z1), S(X - s * 0.55, h - 0.3, z0));
    fs(g, eave, roofT ? '#9a8452' : '#a8542e', L * 0.8);
    clipTo(g, eave, () => { for (let i = 0; i <= 30; i++) { const z = z0 + (z1 - z0) * i / 30; so(g, g => { g.moveTo(...S(X, h, z)); g.lineTo(...S(X - s * 0.55, h - 0.3, z)); }, L * 0.4, 'rgba(60,30,10,0.55)'); } });
    if (!roofT) for (let i = 0; i < 12; i++) { const za = z0 + (z1 - z0) * i / 12, zb = z0 + (z1 - z0) * (i + 1) / 12; so(g, g => { g.moveTo(...S(X - s * 0.55, h - 0.3, za)); g.quadraticCurveTo(...S(X - s * 0.55, h - 0.38, (za + zb) / 2), ...S(X - s * 0.55, h - 0.3, zb)); }, L * 0.5, '#6a2e18'); }
  };
  const cols = ['#c09466', '#b88a5c', '#a87e56', '#c49c6c', '#b08458'];
  for (const s of [-1, 1]) { const R = rng(s < 0 ? 410 : 420); const list = []; let z = 0.85;
    while (z < 34) { const len = 3.2 + R() * 2.2, h = 2.5 + R() * 0.7; list.push([z, z + len, h, R() < 0.45, cols[list.length % 5]]); z += len + (R() < 0.35 ? 0.8 + R() : 0.05); }
    list.reverse().forEach(([a, b, h, t, c]) => house(s, a, b, h, t, c, rng(a * 100 | 0))); }
  // transformer platform (left): two poles, platform, tank with fins, bushings, crossarm + insulators, fuse box, danger board
  const pole = (x, base, top, wb, wt) => { fs(g, poly([[x - wb, base], [x + wb, base], [x + wt, top], [x - wt, top]]), '#a2a29c', L * 0.8); fo(g, poly([[x + wb * 0.15, base], [x + wb, base], [x + wt, top], [x + wt * 0.15, top]]), 'rgba(0,0,0,0.25)'); };
  const tz = 7.5, tk = F / tz, [tcx, tb] = S(-2.0, 0, tz);
  for (const dx of [-1.15, 1.15]) pole(tcx + dx * tk, tb, tb - 8.2 * tk, 0.14 * tk, 0.09 * tk);
  fs(g, rect(tcx - 1.5 * tk, tb - 3.0 * tk, 3.0 * tk, 0.16 * tk), '#5a5a5a', L * 0.7); fs(g, rect(tcx - 1.6 * tk, tb - 7.8 * tk, 3.2 * tk, 0.14 * tk), '#5a5a5a', L * 0.6);
  fs(g, g => g.roundRect(tcx - 0.75 * tk, tb - 4.4 * tk, 1.5 * tk, 1.4 * tk, 0.08 * tk), '#7a8a7a', L); for (let k = 0; k < 7; k++) so(g, g => { g.moveTo(tcx + (-0.62 + k * 0.205) * tk, tb - 4.3 * tk); g.lineTo(tcx + (-0.62 + k * 0.205) * tk, tb - 3.1 * tk); }, L * 0.5, 'rgba(0,0,0,0.35)');
  fs(g, rect(tcx - 0.82 * tk, tb - 4.55 * tk, 1.64 * tk, 0.16 * tk), '#6a7a6a', L * 0.6);
  for (const bx of [-0.45, 0, 0.45]) { fs(g, rect(tcx + (bx - 0.05) * tk, tb - 4.95 * tk, 0.1 * tk, 0.4 * tk), '#c87a3a', L * 0.4); for (let k = 0; k < 3; k++) fs(g, rect(tcx + (bx - 0.09) * tk, tb - (4.9 - k * 0.11) * tk, 0.18 * tk, 0.05 * tk), '#b8683a', L * 0.25); so(g, g => { g.moveTo(tcx + bx * tk, tb - 4.95 * tk); g.quadraticCurveTo(tcx + bx * 1.6 * tk, tb - 6.5 * tk, tcx + bx * 2.6 * tk, tb - 7.7 * tk); }, L * 0.4, '#1a1a1a'); }
  for (const bx of [-1.35, -0.45, 0.45, 1.35]) fs(g, g => g.roundRect(tcx + (bx - 0.05) * tk, tb - 8.1 * tk, 0.1 * tk, 0.3 * tk, 0.03 * tk), '#e8e0cc', L * 0.3);
  fs(g, rect(tcx + 1.25 * tk, tb - 2.3 * tk, 0.55 * tk, 0.75 * tk), '#6a6a6a', L * 0.6); so(g, g => { g.moveTo(tcx + 1.52 * tk, tb - 1.55 * tk); g.quadraticCurveTo(tcx + 1.4 * tk, tb - 0.7 * tk, tcx + 1.6 * tk, tb); }, L * 0.7);
  fs(g, rect(tcx - 1.35 * tk, tb - 2.0 * tk, 0.5 * tk, 0.38 * tk), '#e8d040', L * 0.5); { const cx = tcx - 1.1 * tk, cy = tb - 1.81 * tk, q = 0.12 * tk; fo(g, poly([[cx + 0.2 * q, cy - q], [cx - 0.5 * q, cy + 0.15 * q], [cx + 0.05 * q, cy + 0.15 * q], [cx - 0.25 * q, cy + q], [cx + 0.55 * q, cy - 0.2 * q], [cx, cy - 0.2 * q], [cx + 0.35 * q, cy - q]]), '#c81e1e'); }
  // the bulb pole (right, front): pole runs off the top, bracket arm with shade + bulb
  const bz = 3.0, bk = F / bz, [bpx, bpb] = S(2.4, 0, bz);
  pole(bpx, bpb, -0.2, 0.13 * bk, 0.09 * bk);
  const armY = bpb - 4.3 * bk; so(g, g => { g.moveTo(bpx - 0.06 * bk, armY); g.quadraticCurveTo(bpx - 0.6 * bk, armY - 0.15 * bk, bpx - 0.85 * bk, armY + 0.05 * bk); }, 0.05 * bk, '#3a3a3a');
  const lx = bpx - 0.85 * bk, ly = armY + 0.12 * bk; fs(g, poly([[lx - 0.22 * bk, ly], [lx + 0.22 * bk, ly], [lx + 0.12 * bk, ly - 0.1 * bk], [lx - 0.12 * bk, ly - 0.1 * bk]]), '#3a4a3a', L * 0.6);
  const bulbOn = time === 'night'; fs(g, g => g.ellipse(lx, ly + 0.09 * bk, 0.06 * bk, 0.085 * bk, 0, 0, TAU), bulbOn ? '#fff4c8' : '#c8c8b8', L * 0.4);
  // wires: transformer crossarm off to the left / down the lane / to the bulb pole (whose top is off frame); service drops to houses
  const wire = (x0, y0, x1, y1, sag) => so(g, g => { g.moveTo(x0, y0); for (let i = 1; i <= 24; i++) { const t = i / 24; g.lineTo(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)); } }, L * 0.45, '#0a0a0a');
  for (const bx of [-1.35, -0.45, 0.45, 1.35]) { const x0 = tcx + bx * tk, y0 = tb - 8.1 * tk; wire(x0, y0, bpx + bx * 0.9, -0.3, 0.5 + bx * 0.06); wire(x0, y0, -0.3, y0 - 0.6 + bx * 0.15, 0.35); const [fx, fy] = S(-2.0 + bx * 0.6, 7.9, 22); wire(x0, y0, fx, fy, 0.12); }
  for (const [s, z, h] of [[-1, 3.2, 2.6], [1, 6.0, 2.7], [1, 11, 2.8], [-1, 13, 2.6]]) { const [hx, hy] = S(s * 3.05, h - 0.1, z); wire(s < 0 ? tcx - 1.35 * tk : bpx - 0.1, s < 0 ? tb - 8.1 * tk : 0.6, hx, hy, 0.25); fs(g, g => g.arc(hx, hy, 0.03 * F / z * 2, 0, TAU), '#e8e0cc', L * 0.3); }
  // a sleeping dog by the right wall + a cycle leaning on the left wall
  { const dk = F / 5.5, [dx, dy] = S(2.3, 0, 5.5); fs(g, g => g.ellipse(dx, dy - 0.18 * dk, 0.45 * dk, 0.2 * dk, 0, 0, TAU), '#8a6a44', L * 0.7); fs(g, g => g.ellipse(dx - 0.36 * dk, dy - 0.25 * dk, 0.16 * dk, 0.12 * dk, 0, 0, TAU), '#8a6a44', L * 0.6); fs(g, poly([[dx - 0.44 * dk, dy - 0.34 * dk], [dx - 0.4 * dk, dy - 0.45 * dk], [dx - 0.33 * dk, dy - 0.35 * dk]]), '#6a4a2a', L * 0.4); so(g, g => { g.moveTo(dx + 0.42 * dk, dy - 0.12 * dk); g.quadraticCurveTo(dx + 0.3 * dk, dy - 0.02 * dk, dx, dy - 0.03 * dk); }, L * 0.8, '#6a4a2a'); }
  { const ck = F / 3.6, [cx, cb] = S(-2.75, 0, 3.6), r = 0.34 * ck, cy = cb - r; for (const wx of [cx - 0.55 * ck, cx + 0.55 * ck]) { so(g, g => g.arc(wx, cy, r, 0, TAU), L * 1.3, '#1a1a1a'); so(g, g => g.arc(wx, cy, r * 0.12, 0, TAU), L * 0.7, '#4a4a4a'); }
    so(g, g => { const a = cx - 0.55 * ck, b = cx + 0.55 * ck; g.moveTo(a, cy); g.lineTo(cx - 0.05 * ck, cy - 0.5 * ck); g.lineTo(cx + 0.42 * ck, cy - 0.5 * ck); g.lineTo(b, cy); g.moveTo(cx - 0.05 * ck, cy - 0.5 * ck); g.lineTo(cx, cy); g.lineTo(b, cy); g.moveTo(cx + 0.42 * ck, cy - 0.5 * ck); g.lineTo(cx + 0.38 * ck, cy - 0.72 * ck); g.lineTo(cx + 0.24 * ck, cy - 0.76 * ck); g.moveTo(cx - 0.05 * ck, cy - 0.5 * ck); g.lineTo(cx - 0.1 * ck, cy - 0.62 * ck); }, L * 1.1, '#2a2a2a'); fs(g, g => g.ellipse(cx - 0.12 * ck, cy - 0.64 * ck, 0.12 * ck, 0.04 * ck, 0, 0, TAU), '#2a2018', L * 0.4); }
  // lighting
  if (time === 'night') lightGrade(g, '#2e3858', [[lx, ly + 0.3, 6.5, '#ffd090', 0.95], [lx, ly + 0.3, 1.6, '#fff0c8', 0.6], [5.6, 0.85, 3, '#8090c0', 0.3]]);
  else if (dark) lightGrade(g, '#232c4a', [[5.6, 0.85, 4, '#7080b0', 0.35]]);
  else lightGrade(g, '#d8b8b0', [[8.6, 4.4, 9, '#ffc890', 0.45]]);
  if (time === 'night') add(g, () => { glowAt(g, lx, ly + 0.12, 1.0, 'rgba(255,240,200,A)', 0.7); const [px, py] = S(0.9, 0, 2.6); glowAt(g, px, py, 0.8, 'rgba(255,210,140,A)', 0.3); });
  vignette(g, dusk ? 0.35 : 0.6);
}

// =====================================================================================
// 5. MANDIR: inside the old closed temple. Stone walls + carved pillars, sanctum with a cloth-covered murti,
//    the big brass akhand diya on its stand (unlit, sooty), the old mural of the Andhere Wala with the line
//    under it, bells, cobwebs. Door on the right lets in the evening beam.  o.diya: false | true (finale)
export function drawMandir(g, o = {}) {
  const lit = !!o.diya, FL = 6.9;
  const stone = '#9a9284', stoneD = '#6e685e';
  fs(g, rect(-0.1, -0.1, W + 0.2, FL + 0.1), stone, L);
  clipTo(g, rect(-0.1, -0.1, W + 0.2, FL + 0.1), () => { plaster(g, [0, 0, W, FL], 501, 0.1);
    for (let y = 0.45; y < FL; y += 0.55) { so(g, g => { g.moveTo(0, y); g.lineTo(W, y); }, L * 0.5, 'rgba(40,35,30,0.5)'); for (let x = (Math.round(y / 0.55) % 2) * 0.6; x < W; x += 1.2) so(g, g => { g.moveTo(x, y); g.lineTo(x, y + 0.55); }, L * 0.5, 'rgba(40,35,30,0.5)'); }
    const R = rng(502); for (let i = 0; i < 6; i++) { const sx = R() * W, sw = 0.4 + R() * 0.7; const gr = g.createLinearGradient(0, 0, 0, 3); gr.addColorStop(0, 'rgba(30,25,20,0.35)'); gr.addColorStop(1, 'rgba(30,25,20,0)'); g.fillStyle = gr; g.fillRect(sx, 0, sw, 3); } });
  // MURAL on the left wall: faded fresco panel, villagers with diyas facing the tall many-mouthed shadow
  const mx = 0.6, my = 1.0, mw = 4.6, mh = 3.4;
  fo(g, rect(mx - 0.1, my - 0.1, mw + 0.2, mh + 0.2), '#8a3a24'); fs(g, rect(mx, my, mw, mh), '#d8c49a', L * 0.5);
  clipTo(g, rect(mx, my, mw, mh), () => {
    fo(g, rect(mx, my, mw, mh * 0.62), '#c8a878'); fo(g, rect(mx, my + mh * 0.62, mw, mh * 0.38), '#a8885a');
    // the shadow figure (right half): tall, thin, smoky base, mouths for a face
    const sx = mx + 3.25, top = my + 0.25;
    fs(g, g => { g.moveTo(sx - 0.3, top + 0.55); g.quadraticCurveTo(sx - 0.38, top + 0.15, sx, top); g.quadraticCurveTo(sx + 0.38, top + 0.15, sx + 0.3, top + 0.55); g.lineTo(sx + 0.55, top + 1.0); g.lineTo(sx + 0.62, top + 2.4); g.quadraticCurveTo(sx + 0.3, top + 2.9, sx + 0.7, top + 3.0); g.lineTo(sx - 0.7, top + 3.0); g.quadraticCurveTo(sx - 0.3, top + 2.9, sx - 0.62, top + 2.4); g.lineTo(sx - 0.55, top + 1.0); g.closePath(); }, '#1a1418', L * 0.7);
    for (const s of [-1, 1]) { so(g, g => { g.moveTo(sx + s * 0.5, top + 0.95); g.quadraticCurveTo(sx + s * 0.95, top + 1.5, sx + s * 1.0, top + 2.1); }, 0.11, '#1a1418'); for (let k = 0; k < 4; k++) so(g, g => { g.moveTo(sx + s * 1.0, top + 2.1); g.quadraticCurveTo(sx + s * (1.0 + (k - 1.5) * 0.06), top + 2.35, sx + s * (0.95 + (k - 1.5) * 0.1), top + 2.6); }, 0.025, '#1a1418'); }
    for (const [dx, dy, w] of [[0, 0.22, 0.13], [-0.12, 0.4, 0.09], [0.13, 0.42, 0.1], [0, 0.6, 0.1], [-0.2, 0.8, 0.08], [0.2, 0.85, 0.09]]) { fs(g, g => g.ellipse(sx + dx, top + dy, w, w * 0.45, 0, 0, TAU), '#8a2a30', L * 0.3); so(g, g => { g.moveTo(sx + dx - w * 0.8, top + dy); g.lineTo(sx + dx + w * 0.8, top + dy); }, L * 0.3, '#e8dcc0'); }
    // villagers (simple fresco style, side view), holding diyas up
    for (let i = 0; i < 4; i++) { const vx = mx + 0.45 + i * 0.5, vy = my + 2.95, hgt = 1.1 - (i % 2) * 0.1, col = ['#a83a2a', '#3a6a8a', '#c8902a', '#4a7a3a'][i];
      fs(g, g => { g.moveTo(vx - 0.16, vy); g.lineTo(vx - 0.1, vy - hgt * 0.68); g.quadraticCurveTo(vx, vy - hgt * 0.78, vx + 0.1, vy - hgt * 0.68); g.lineTo(vx + 0.16, vy); g.closePath(); }, col, L * 0.4);
      fs(g, g => g.arc(vx + 0.02, vy - hgt * 0.84, 0.09, 0, TAU), '#8a5a3a', L * 0.4); so(g, g => { g.moveTo(vx + 0.06, vy - hgt * 0.6); g.lineTo(vx + 0.26, vy - hgt * 0.78); }, L * 0.9, '#8a5a3a');
      fo(g, g => g.ellipse(vx + 0.28, vy - hgt * 0.8, 0.06, 0.02, 0, 0, TAU), '#8a4a20'); fo(g, g => g.ellipse(vx + 0.29, vy - hgt * 0.86, 0.02, 0.045, 0, 0, TAU), '#f0a020'); }
    // the akhand diya painted between them, rays
    for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.25; so(g, g => { g.moveTo(mx + 2.45, my + 1.5); g.lineTo(mx + 2.45 + Math.cos(a) * 0.5, my + 1.5 + Math.sin(a) * 0.5); }, L * 0.4, 'rgba(200,120,30,0.8)'); }
    fo(g, g => g.ellipse(mx + 2.45, my + 1.6, 0.12, 0.04, 0, 0, TAU), '#8a4a20'); fo(g, g => g.ellipse(mx + 2.46, my + 1.5, 0.03, 0.07, 0, 0, TAU), '#f0a020');
    // decorative border + age: flaking, damp stains
    so(g, rect(mx + 0.08, my + 0.08, mw - 0.16, mh - 0.16), L * 0.6, '#7a2a20'); const R = rng(511);
    for (let i = 0; i < 40; i++) { const ex = R() < 0.5, fx = ex ? mx + (R() < 0.5 ? R() * 0.6 : mw - R() * 0.6) : mx + R() * mw, fy = ex ? my + R() * mh : my + (R() < 0.5 ? R() * 0.45 : mh - R() * 0.45); fo(g, g => { const r = 0.03 + R() * 0.08; g.moveTo(fx + r, fy); for (let k = 1; k < 7; k++) { const a = k / 7 * TAU, rr = r * (0.6 + R() * 0.6); g.lineTo(fx + Math.cos(a) * rr, fy + Math.sin(a) * rr * 0.7); } g.closePath(); }, R() < 0.6 ? 'rgba(236,226,206,0.85)' : 'rgba(90,70,40,0.35)'); }
    const gr = g.createLinearGradient(0, my, 0, my + mh); gr.addColorStop(0, 'rgba(60,50,30,0)'); gr.addColorStop(1, 'rgba(60,50,30,0.35)'); g.fillStyle = gr; g.fillRect(mx, my, mw, mh); });
  // the line under the mural (Devanagari), painted on the wall
  g.save(); g.fillStyle = '#5a1a14'; g.font = 'bold 0.27px "Kohinoor Devanagari", "Devanagari Sangam MN", sans-serif'; g.textAlign = 'center'; g.fillText('जो अंदर बुला लिया, वो परछाईं में रहता है', mx + mw / 2, my + mh + 0.62); g.restore();
  // SANCTUM (centre): carved doorway with steps, cloth-covered murti inside, bell above
  const gx = 7.0, gw = 2.6, gy = 1.6;
  fs(g, rect(gx - 0.55, gy - 0.6, gw + 1.1, FL - gy + 0.6), '#8a8274', L * 1.1);
  clipTo(g, rect(gx - 0.55, gy - 0.6, gw + 1.1, FL - gy + 0.6), () => { for (let y = gy - 0.45; y < FL; y += 0.32) for (const sx of [gx - 0.42, gx + gw + 0.13]) so(g, g => { g.moveTo(sx, y); g.quadraticCurveTo(sx + 0.15, y - 0.12, sx + 0.3, y); }, L * 0.5, 'rgba(40,35,30,0.6)'); for (let x = gx - 0.4; x < gx + gw + 0.4; x += 0.3) fs(g, g => g.arc(x + 0.15, gy - 0.32, 0.1, 0, TAU), null, L * 0.5); });
  fs(g, arch(gx, gy, gw, FL - gy - 0.5), '#16100c', L);
  clipTo(g, arch(gx, gy, gw, FL - gy - 0.5), () => {
    const cx = gx + gw / 2; fs(g, rect(cx - 0.7, FL - 1.4, 1.4, 0.9), '#5a5248', L * 0.7);
    fs(g, g => { g.moveTo(cx - 0.55, FL - 1.4); g.bezierCurveTo(cx - 0.6, FL - 2.6, cx - 0.35, FL - 3.1, cx, FL - 3.15); g.bezierCurveTo(cx + 0.35, FL - 3.1, cx + 0.6, FL - 2.6, cx + 0.55, FL - 1.4); g.closePath(); }, '#8a2a20', L * 0.8);
    for (let k = -2; k <= 2; k++) so(g, g => { g.moveTo(cx + k * 0.08, FL - 3.0); g.quadraticCurveTo(cx + k * 0.22, FL - 2.2, cx + k * 0.26, FL - 1.45); }, L * 0.4, 'rgba(40,10,5,0.55)');
    fo(g, rect(cx - 0.55, FL - 1.7, 1.1, 0.06), '#c8a040'); fs(g, g => g.ellipse(cx, FL - 2.85, 0.12, 0.05, 0, 0, TAU), '#c8a040', L * 0.4);
    for (let i = 0; i < 5; i++) fo(g, g => g.ellipse(cx - 0.8 + i * 0.4, FL - 1.4, 0.08, 0.04, 0, 0, TAU), '#5a3a20'); // dried flowers
    hatch(g, [gx, gy, gw, FL - gy], { angle: -0.9, gap: 0.04, col: 'rgba(0,0,0,0.35)' }); });
  for (let k = 0; k < 3; k++) fs(g, rect(gx - 0.3 - k * 0.15, FL - 0.5 + k * 0.17, gw + 0.6 + k * 0.3, 0.17), shadeHex(stone, 0.95 - k * 0.06), L * 0.8);
  so(g, g => { g.moveTo(gx + gw / 2, -0.1); g.lineTo(gx + gw / 2, gy - 0.6); }, L * 0.8, '#3a3028');
  fs(g, g => { g.moveTo(gx + gw / 2 - 0.12, gy - 0.65); g.quadraticCurveTo(gx + gw / 2 - 0.14, gy - 0.95, gx + gw / 2, gy - 0.98); g.quadraticCurveTo(gx + gw / 2 + 0.14, gy - 0.95, gx + gw / 2 + 0.12, gy - 0.65); g.closePath(); }, '#a8883a', L * 0.6);
  // right: wooden door open a crack onto the evening
  const dx = 12.4, dw = 2.4, dy = 1.9;
  fs(g, rect(dx - 0.3, dy - 0.35, dw + 0.6, FL - dy + 0.35), '#4a3020', L * 1.1);
  fs(g, rect(dx, dy, dw, FL - dy), lit ? '#1a1a2a' : '#f0b070', L);
  if (!lit) clipTo(g, rect(dx, dy, dw, FL - dy), () => { const gr = g.createLinearGradient(0, dy, 0, FL); gr.addColorStop(0, '#f8c880'); gr.addColorStop(1, '#c8743a'); g.fillStyle = gr; g.fillRect(dx, dy, dw, FL - dy); fo(g, rect(dx, FL - 1.4, dw, 1.4), '#7a4a2a'); for (let i = 0; i < 4; i++) fo(g, g => g.ellipse(dx + 0.3 + i * 0.6, FL - 1.45, 0.35, 0.28, 0, 0, TAU), '#4a3a2a'); });
  fs(g, poly([[dx, dy], [dx + 0.9, dy + 0.15], [dx + 0.9, FL + 0.15], [dx, FL]]), '#5a3a22', L); fs(g, rect(dx + 1.6, dy, dw - 1.6, FL - dy), '#5a3a22', L);
  for (const fy of [0.3, 0.6]) so(g, g => { g.moveTo(dx + 1.6, dy + (FL - dy) * fy); g.lineTo(dx + dw, dy + (FL - dy) * fy); }, L * 0.6, 'rgba(0,0,0,0.5)');
  // carved pillars framing the sanctum
  for (const px of [6.0, 10.6]) { fs(g, rect(px - 0.28, 0.2, 0.56, FL - 0.2), stone, L); fo(g, rect(px + 0.08, 0.2, 0.2, FL - 0.2), 'rgba(0,0,0,0.22)');
    for (const by of [0.2, 1.3, 3.2, FL - 0.5]) { fs(g, rect(px - 0.36, by, 0.72, 0.3), shadeHex(stone, 1.08), L * 0.8); for (let k = 0; k < 4; k++) so(g, g => { g.moveTo(px - 0.3 + k * 0.2, by + 0.04); g.lineTo(px - 0.3 + k * 0.2, by + 0.26); }, L * 0.4, 'rgba(40,35,30,0.55)'); }
    for (let y = 1.8; y < 3.1; y += 0.25) so(g, g => g.arc(px, y, 0.1, 0, TAU), L * 0.4, 'rgba(40,35,30,0.5)'); }
  // floor
  fs(g, rect(-0.1, FL, W + 0.2, H - FL + 0.1), '#7a7468', L);
  clipTo(g, rect(-0.1, FL, W + 0.2, H - FL + 0.1), () => { plaster(g, [0, FL, W, H - FL], 521, 0.1); for (let i = -10; i <= 10; i++) so(g, g => { g.moveTo(8 + i * 1.2, FL); g.lineTo(8 + i * 3.0, H + 0.2); }, L * 0.4, 'rgba(30,25,20,0.45)'); for (const y of [7.3, 7.9, 8.7]) so(g, g => { g.moveTo(0, y); g.lineTo(W, y); }, L * 0.4, 'rgba(30,25,20,0.45)');
    const R = rng(522); for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(220,210,190,0.1)'; g.fillRect(R() * W, FL + R() * (H - FL), 0.025, 0.025); }
    for (let i = 0; i < 12; i++) fo(g, g => g.ellipse(R() * W, FL + 0.3 + R() * 1.8, 0.1, 0.04, R(), 0, TAU), 'rgba(120,80,40,0.5)'); }); // dry leaves
  // the AKHAND DIYA: tall brass deepstambh in front of the sanctum (large lamp bowl on a turned stand)
  const ax = 8.3, ay = 8.25;
  fs(g, g => g.ellipse(ax, ay, 0.55, 0.14, 0, 0, TAU), '#8a6a2a', L);
  fs(g, poly([[ax - 0.5, ay], [ax + 0.5, ay], [ax + 0.3, ay - 0.25], [ax - 0.3, ay - 0.25]]), '#b8903a', L);
  fs(g, rect(ax - 0.07, ay - 1.75, 0.14, 1.5), '#c8a040', L * 0.8); for (const ky of [ay - 0.6, ay - 1.1, ay - 1.55]) fs(g, g => g.ellipse(ax, ky, 0.16, 0.07, 0, 0, TAU), '#b8903a', L * 0.6);
  fs(g, g => { g.moveTo(ax - 0.6, ay - 1.95); g.quadraticCurveTo(ax, ay - 1.6, ax + 0.6, ay - 1.95); g.lineTo(ax + 0.66, ay - 2.05); g.lineTo(ax - 0.66, ay - 2.05); g.closePath(); }, '#c8a040', L);
  fo(g, g => g.ellipse(ax, ay - 2.04, 0.6, 0.07, 0, 0, TAU), lit ? '#6a3a10' : '#2a2018');
  if (!lit) { fo(g, g => g.ellipse(ax - 0.15, ay - 2.1, 0.3, 0.1, 0, 0, TAU), 'rgba(20,15,10,0.55)'); so(g, g => { g.moveTo(ax + 0.45, ay - 2.06); g.quadraticCurveTo(ax + 0.5, ay - 2.2, ax + 0.48, ay - 2.25); }, L * 0.8, '#1a1410'); }
  // bells hanging from the ceiling + cobwebs in corners and between the pillar and the wall
  for (const [bx, len] of [[3.4, 0.5], [12.0, 0.7]]) { so(g, g => { g.moveTo(bx, -0.1); g.lineTo(bx, len); }, L * 0.6, '#3a3028'); fs(g, g => { g.moveTo(bx - 0.1, len); g.quadraticCurveTo(bx - 0.12, len + 0.28, bx, len + 0.3); g.quadraticCurveTo(bx + 0.12, len + 0.28, bx + 0.1, len); g.closePath(); }, '#a8883a', L * 0.5); }
  cobweb(g, 0, 0, 1, 1, 1.7, 0.45); cobweb(g, W, 0, -1, 1, 1.5, 0.45); cobweb(g, 5.72, 0.5, -1, 1, 0.9, 0.35); cobweb(g, 10.88, 0.5, 1, 1, 0.9, 0.35); cobweb(g, gx, gy + 1.1, 1, -1, 0.7, 0.3);
  for (const [cx, cy] of [[2.9, 6.9], [14.8, 6.9]]) cobweb(g, cx, cy, cx < 8 ? -1 : 1, -1, 0.6, 0.3);
  // lighting
  if (lit) {
    lightGrade(g, '#3a2e30', [[ax, ay - 2.4, 9, '#ffc070', 1.0], [ax, ay - 2.4, 2.5, '#fff0c8', 0.7]]);
    add(g, () => { glowAt(g, ax, ay - 2.35, 1.4, 'rgba(255,180,90,A)', 0.7); });
    fs(g, g => { g.moveTo(ax - 0.12, ay - 2.06); g.bezierCurveTo(ax - 0.16, ay - 2.35, ax - 0.02, ay - 2.6, ax, ay - 2.75); g.bezierCurveTo(ax + 0.03, ay - 2.6, ax + 0.16, ay - 2.35, ax + 0.12, ay - 2.06); g.closePath(); }, '#ffb030', L * 0.5);
    fo(g, g => g.ellipse(ax, ay - 2.22, 0.05, 0.11, 0, 0, TAU), '#fff6d0');
  } else {
    lightGrade(g, '#4a4250', [[13.6, 4.4, 5, '#ffb070', 0.8], [9.0, 7.6, 5.5, '#e09060', 0.5]]);
    add(g, () => { const gr = g.createLinearGradient(dx, 0, 6, 0); gr.addColorStop(0, 'rgba(255,190,110,0.32)'); gr.addColorStop(1, 'rgba(255,190,110,0)'); fo(g, poly([[dx + 0.9, dy + 0.15], [dx + 1.6, dy], [dx + 1.6, FL], [7.4, H + 0.2], [4.6, H + 0.2], [dx + 0.9, FL + 0.15]]), gr);
      clipTo(g, poly([[dx + 0.9, dy + 0.15], [dx + 1.6, dy], [dx + 1.6, FL], [7.4, H + 0.2], [4.6, H + 0.2], [dx + 0.9, FL + 0.15]]), () => { const R = rng(530); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,220,170,${0.25 + R() * 0.4})`; P(g, g => g.arc(4.5 + R() * 10, dy + R() * (H - dy), 0.012 + R() * 0.012, 0, TAU)); g.fill(); } }); });
  }
  vignette(g, 0.6);
}

// =====================================================================================
// 6. KESARPUR WIDE: flat UP-Bihar plain from a slightly raised eye. Patchwork of mustard / wheat / fallow fields
//    in perspective, a pagdandi to the village, a big bargad at left, village with a nagara shikhara, the 11 kV line
//    marching to the transformer.  o.time: 'day' | 'dusk' (bulbs lit) | 'y1995' (new poles, bunting, crowd; sepia later)
function clumpTree(g, circles, base, hi, lw = L * 1.1, seed = 1) { // one silhouette outline around many circles, then fill + light side
  for (const [x, y, r] of circles) so(g, g => g.arc(x, y, r, 0, TAU), lw * 2.2);
  for (const [x, y, r] of circles) fo(g, g => g.arc(x, y, r, 0, TAU), base);
  const R = rng(seed); for (const [x, y, r] of circles) { fo(g, g => g.arc(x - r * 0.22, y - r * 0.25, r * 0.62, 0, TAU), hi); }
  for (const [x, y, r] of circles) { for (let k = 0; k < 3; k++) { const a = R() * TAU, d = R() * r * 0.7; so(g, g => g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.18, 0.2, 2.6), lw * 0.45, 'rgba(20,40,15,0.45)'); } }
}
function shikhara(g, cx, base, s, col, colD) { // nagara temple: mandapa with a small dome + curvilinear tower with ribs, amalaka, kalash, flag
  g.save(); g.translate(cx, base); g.scale(s, s);
  fs(g, rect(-1.5, -0.25, 3.0, 0.25), shadeHex(col, 0.9), L * 1.2);
  fs(g, rect(-1.45, -0.95, 1.2, 0.7), col, L * 1.2); fs(g, g => { g.moveTo(-1.5, -0.95); g.quadraticCurveTo(-0.85, -1.6, -0.2, -0.95); g.closePath(); }, col, L * 1.2);
  for (const x of [-1.3, -1.0, -0.7, -0.4]) fs(g, rect(x - 0.04, -0.85, 0.08, 0.6), colD, L * 0.6);
  const tower = g => { g.moveTo(-0.75, -0.25); g.lineTo(-0.72, -1.4); g.bezierCurveTo(-0.7, -2.4, -0.4, -3.0, -0.18, -3.15); g.lineTo(0.18, -3.15); g.bezierCurveTo(0.4, -3.0, 0.7, -2.4, 0.72, -1.4); g.lineTo(0.75, -0.25); g.closePath(); };
  fs(g, tower, col, L * 1.3);
  clipTo(g, tower, () => { fo(g, rect(0.12, -3.3, 1, 3.2), colD); for (let k = 1; k < 10; k++) so(g, g => { g.moveTo(-0.9, -0.25 - k * 0.3); g.lineTo(0.9, -0.25 - k * 0.3); }, L * 0.7, 'rgba(60,40,20,0.55)'); for (const x of [-0.35, 0, 0.35]) so(g, g => { g.moveTo(x * 2, -0.25); g.quadraticCurveTo(x * 1.9, -2.2, x * 0.5, -3.15); }, L * 0.7, 'rgba(60,40,20,0.45)'); });
  fs(g, g => g.ellipse(0, -3.22, 0.36, 0.1, 0, 0, TAU), col, L); fs(g, g => g.ellipse(0, -3.38, 0.14, 0.12, 0, 0, TAU), '#d8a840', L * 0.8);
  so(g, g => { g.moveTo(0, -3.5); g.lineTo(0, -4.3); }, L * 1.0); fs(g, g => { g.moveTo(0, -4.3); g.quadraticCurveTo(0.35, -4.25, 0.65, -4.05); g.quadraticCurveTo(0.35, -4.0, 0, -3.95); g.closePath(); }, '#e0581a', L * 0.7);
  g.restore();
}
export function drawGaon(g, o = {}) {
  const time = o.time || 'day', dusk = time === 'dusk', old = time === 'y1995', HZ = 4.15, VPX = 9.0;
  const sk = g.createLinearGradient(0, 0, 0, HZ);
  if (dusk) { sk.addColorStop(0, '#2c2c58'); sk.addColorStop(0.55, '#b0607a'); sk.addColorStop(1, '#f6a858'); } else { sk.addColorStop(0, '#5a9ad8'); sk.addColorStop(1, '#d8eef6'); }
  g.fillStyle = sk; g.fillRect(0, 0, W, HZ + 0.1);
  if (dusk) { glowAt(g, 12.2, HZ - 0.1, 3.2, 'rgba(255,190,110,A)', 0.75); fo(g, g => g.arc(12.2, HZ - 0.02, 0.5, Math.PI, TAU), '#ffd48a'); }
  else if (!old) { glowAt(g, 13.2, 0.9, 2.0, 'rgba(255,250,220,A)', 0.6); fo(g, g => g.arc(13.2, 0.9, 0.32, 0, TAU), '#fffbe8'); }
  for (const [cx, cy, w] of [[4.6, 0.85, 2.0], [9.6, 0.55, 1.5], [15.0, 1.7, 1.2]]) fs(g, g => { g.moveTo(cx - w, cy + 0.2); g.quadraticCurveTo(cx - w, cy - 0.15, cx - w * 0.5, cy - 0.05); g.quadraticCurveTo(cx - w * 0.3, cy - 0.45, cx + w * 0.1, cy - 0.2); g.quadraticCurveTo(cx + w * 0.5, cy - 0.4, cx + w * 0.7, cy - 0.05); g.quadraticCurveTo(cx + w, cy - 0.05, cx + w, cy + 0.2); g.closePath(); }, dusk ? 'rgba(200,120,140,0.85)' : '#f6f8fa', L * 0.6);
  for (const [bx, by] of [[6.4, 1.3], [6.8, 1.1], [7.2, 1.45], [7.6, 1.25]]) so(g, g => { g.moveTo(bx - 0.12, by); g.quadraticCurveTo(bx - 0.06, by - 0.07, bx, by); g.quadraticCurveTo(bx + 0.06, by - 0.07, bx + 0.12, by); }, L * 0.6, '#2a2a2a');
  // far tree line (one silhouette)
  { const R = rng(601), cs = []; for (let i = 0; i < 70; i++) cs.push([i * 0.24, HZ - 0.12 - R() * 0.12, 0.16 + R() * 0.12]); for (const [x, y, r] of cs) so(g, g => g.arc(x, y, r, 0, TAU), L * 0.9, dusk ? '#2a2034' : '#3e5a3e'); fo(g, rect(0, HZ - 0.15, W, 0.2), dusk ? '#4a3a52' : '#6a8a68'); for (const [x, y, r] of cs) fo(g, g => g.arc(x, y, r, 0, TAU), dusk ? '#4a3a52' : '#6a8a68'); }
  // fields: patchwork in perspective (horizontal bunds get wider toward us, side bunds converge on VPX)
  const ys = [HZ, HZ + 0.18, HZ + 0.42, HZ + 0.78, HZ + 1.3, HZ + 2.1, HZ + 3.3, H + 0.1];
  const xb = [-30, -12, -4, 1.5, 6.4, 12, 19, 30, 50];
  const xAt = (b, y) => VPX + (b - VPX) * (y - HZ) / (H - HZ);
  const palette = dusk ? ['#9a8a3a', '#4a6a32', '#8a7a34', '#6a5a40'] : ['#e2c83a', '#78a840', '#d8bc34', '#a88a5a', '#8ab44a'];
  fo(g, rect(-0.1, HZ - 0.02, W + 0.2, H - HZ + 0.2), dusk ? '#4a6a32' : '#82ac46');
  { const R = rng(604); for (let k = 0; k < 900; k++) { const py = HZ + R() * 1.2, s = 0.01 + (py - HZ) * 0.05, px = R() * W; so(g, g => { g.moveTo(px, py); g.lineTo(px + s * 0.3, py - s * 2.4); }, L * 0.3, dusk ? 'rgba(30,50,25,0.6)' : '#5a8a32'); } }
  const R0 = rng(605);
  for (let i = 0; i < ys.length - 1; i++) for (let j = 0; j < xb.length - 1; j++) {
    const y0 = ys[i], y1 = ys[i + 1], col = palette[Math.floor(R0() * palette.length)];
    const pg = poly([[xAt(xb[j], y0), y0], [xAt(xb[j + 1], y0), y0], [xAt(xb[j + 1], y1), y1], [xAt(xb[j], y1), y1]]);
    fo(g, pg, col);
    clipTo(g, pg, () => { const R = rng(i * 20 + j); const mustard = col === '#e2c83a' || col === '#d8bc34' || col === '#9a8a3a' || col === '#8a7a34'; const fallow = col === '#a88a5a' || col === '#6a5a40';
      const n = 260 * (y1 - y0);
      for (let k = 0; k < n; k++) { const py = y0 + R() * (y1 - y0), d = (py - HZ) / (H - HZ), px = xAt(xb[j], py) + R() * (xAt(xb[j + 1], py) - xAt(xb[j], py)), s = 0.012 + d * 0.06;
        if (mustard) fo(g, g => g.arc(px, py, s, 0, TAU), dusk ? 'rgba(255,220,120,0.55)' : (R() < 0.5 ? '#f6e05a' : '#c8a828'));
        else if (fallow) so(g, g => { g.moveTo(px - s * 2, py); g.lineTo(px + s * 2, py); }, L * 0.35, 'rgba(70,50,30,0.4)');
        else so(g, g => { g.moveTo(px, py); g.lineTo(px + s * 0.3, py - s * 2.4); }, L * 0.35, dusk ? 'rgba(30,50,25,0.6)' : '#4a7a2a'); }
      // furrow rows converge too
      for (let b = xb[j]; b < xb[j + 1]; b += 0.9) so(g, g => { g.moveTo(xAt(b, y0), y0); g.lineTo(xAt(b, y1), y1); }, L * 0.3, 'rgba(60,40,20,0.18)'); });
  }
  for (const y of ys.slice(1, -1)) so(g, g => { g.moveTo(-0.1, y); g.lineTo(W + 0.1, y); }, L * (0.6 + (y - HZ) * 0.5), dusk ? '#4a3828' : '#8a6a42');
  for (const b of xb) so(g, g => { g.moveTo(xAt(b, HZ + 0.18), HZ + 0.18); g.lineTo(xAt(b, H + 0.1), H + 0.1); }, L * 1.0, dusk ? '#4a3828' : '#8a6a42');
  // village on the horizon: shikhara + houses + tree clumps
  const vy = HZ + 0.22;
  { const R = rng(602); const tc = []; for (const [tx, n] of [[8.0, 6], [10.7, 5], [14.9, 4]]) for (let i = 0; i < n; i++) tc.push([tx + (R() - 0.5) * 0.9, vy - 0.55 - R() * 0.35, 0.2 + R() * 0.12]);
    clumpTree(g, tc, dusk ? '#2e3a2a' : '#3e6a32', dusk ? '#38462e' : '#4e7e3c', L * 0.7, 3); }
  shikhara(g, 12.2, vy + 0.02, 0.48, dusk ? '#b08878' : '#e6d4b2', dusk ? '#8a6a60' : '#c8b08a');
  { const R = rng(603); let x = 7.2; while (x < 15.6) { if (x > 11.3 && x < 13.0) { x = 13.0; continue; } const w = 0.55 + R() * 0.6, h = 0.32 + R() * 0.22, b = vy + R() * 0.08; const col = R() < 0.5 ? '#c8a070' : '#b88a5c';
      fs(g, rect(x, b - h, w, h), dusk ? shadeHex(col, 0.7) : col, L * 0.6); fo(g, rect(x + w * 0.62, b - h, w * 0.38, h), 'rgba(0,0,0,0.15)');
      const th = R() < 0.5; fs(g, th ? poly([[x - 0.07, b - h], [x + w / 2, b - h - 0.26], [x + w + 0.07, b - h]]) : poly([[x - 0.05, b - h + 0.02], [x + 0.1, b - h - 0.17], [x + w - 0.1, b - h - 0.17], [x + w + 0.05, b - h + 0.02]]), th ? '#9a8450' : '#9a4a2c', L * 0.6);
      fo(g, rect(x + w * 0.4, b - h * 0.55, w * 0.16, h * 0.55), '#3a2418');
      if (dusk && R() < 0.65) { glowAt(g, x + w * 0.48, b - h * 0.3, 0.32, WARM, 0.9); fo(g, rect(x + w * 0.41, b - h * 0.5, w * 0.14, h * 0.45), '#ffcf70'); }
      x += w + 0.04 + R() * 0.2; } }
  // pagdandi
  const path = g => { g.moveTo(5.0, H + 0.1); g.bezierCurveTo(6.6, 7.4, 4.8, 6.1, 7.3, 5.15); g.bezierCurveTo(8.3, 4.75, 9.0, 4.55, 9.35, vy + 0.03); g.lineTo(9.55, vy + 0.03); g.bezierCurveTo(9.3, 4.6, 8.8, 4.85, 7.9, 5.2); g.bezierCurveTo(5.9, 6.1, 8.6, 7.4, 7.7, H + 0.1); g.closePath(); };
  fs(g, path, dusk ? '#8a6a5a' : '#c8a878', L * 0.9); clipTo(g, path, () => { plaster(g, [4.5, HZ, 4.5, 5], 640, 0.1); const R = rng(641); for (let i = 0; i < 40; i++) { const y = HZ + 0.4 + R() * 4.6, s = 0.02 + (y - HZ) * 0.02; fo(g, g => g.ellipse(4.5 + R() * 4.5, y, s * 1.5, s * 0.6, 0, 0, TAU), 'rgba(90,60,30,0.35)'); } });
  // the 11 kV line: poles get shorter toward the village (ratio 2.7 x distance below the horizon), wires sag between tops
  const poles = [[14.9, 7.7], [12.35, 5.75], [11.05, 5.02], [10.2, 4.66]].map(([x, b]) => [x, b, (b - HZ) * 2.7]);
  const tops = poles.map(([x, b, h]) => [x, b - h]);
  for (const side of [-1, 0, 1]) so(g, g => { let [px, py] = [16.6, -0.6 + side * 0.06]; g.moveTo(px, py); for (const [x, b, h] of poles) { const tx = x + side * h * 0.09, ty = b - h * 0.97; g.quadraticCurveTo((px + tx) / 2, Math.max(py, ty) + 0.05 + Math.abs(tx - px) * 0.04, tx, ty); [px, py] = [tx, ty]; } g.quadraticCurveTo(px - 0.3, py + 0.15, 9.62, vy - 0.62); }, L * 0.5, '#1a1a1a');
  for (const [x, b, h] of poles) { const w = Math.max(0.025, h * 0.016); fs(g, poly([[x - w, b], [x + w, b], [x + w * 0.6, b - h], [x - w * 0.6, b - h]]), '#b0b0aa', L * Math.min(1, 0.4 + h * 0.08)); fo(g, poly([[x + w * 0.1, b], [x + w, b], [x + w * 0.6, b - h], [x + w * 0.06, b - h]]), 'rgba(0,0,0,0.22)');
    fs(g, rect(x - h * 0.11, b - h * 0.97, h * 0.22, Math.max(0.03, h * 0.018)), '#5a5a5a', L * 0.5); for (const ix of [-0.09, 0, 0.09]) fs(g, rect(x + h * ix - h * 0.008, b - h * 1.0, h * 0.016, h * 0.03), '#e8e0cc', L * 0.3); }
  { const tx = 9.62, tb = vy + 0.1, h = 0.75; for (const dx of [-0.13, 0.13]) fs(g, rect(tx + dx - 0.02, tb - h, 0.04, h), '#b0b0aa', L * 0.4); fs(g, rect(tx - 0.12, tb - 0.48, 0.24, 0.18), '#6a7a6a', L * 0.4); fs(g, rect(tx - 0.17, tb - 0.3, 0.34, 0.035), '#5a5a5a', L * 0.3); }
  // the BARGAD (left foreground): wide spreading crown on several trunks, aerial roots, chabutra with a red thread + diya
  const bx = 2.4, bb = 7.35;
  fs(g, g => g.ellipse(bx, bb + 0.05, 2.0, 0.34, 0, 0, TAU), dusk ? '#8a7060' : '#cdb89c', L);
  fs(g, poly([[bx - 2.0, bb + 0.05], [bx + 2.0, bb + 0.05], [bx + 2.0, bb + 0.38], [bx - 2.0, bb + 0.38]]), dusk ? '#6a5448' : '#a8947a', L * 0.8);
  fo(g, g => g.ellipse(bx, bb + 0.05, 2.0, 0.34, 0, 0, Math.PI), dusk ? '#6a5448' : '#a8947a'); so(g, g => g.ellipse(bx, bb + 0.05, 2.0, 0.34, 0, 0, Math.PI), L); fs(g, g => g.ellipse(bx, bb + 0.02, 1.98, 0.32, 0, Math.PI, TAU), dusk ? '#8a7060' : '#cdb89c', 0);
  const bark = dusk ? '#4a3a32' : '#6e5444', barkD = dusk ? '#3a2c26' : '#4e3a2e';
  // branches spreading under the crown
  for (const [sx, ex, ey, w] of [[0, -2.9, -3.3, 0.16], [0, 3.2, -3.6, 0.17], [0, -1.4, -4.3, 0.13], [0, 1.5, -4.4, 0.13], [0, 4.6, -3.0, 0.1], [0, -4.2, -2.9, 0.1]]) so(g, g => { g.moveTo(bx + sx, bb - 2.4); g.quadraticCurveTo(bx + ex * 0.45, bb + ey * 0.92, bx + ex, bb + ey); }, w, barkD);
  // pillar roots (secondary trunks) + the main trunk
  for (const [rx, n] of [[-2.2, 4], [3.0, 5], [4.3, 3]]) { const R = rng(rx * 10 + 700 | 0); for (let k = 0; k < n; k++) { const x0 = bx + rx + (k - n / 2) * 0.035; so(g, g => { g.moveTo(x0 + (R() - 0.5) * 0.04, bb + 0.1); g.bezierCurveTo(x0 + (R() - 0.5) * 0.12, bb - 1.0, x0 + (R() - 0.5) * 0.12, bb - 2.2, x0 + (R() - 0.5) * 0.08, bb - 3.2); }, L * (1.2 + R() * 0.8), k % 2 ? bark : barkD); } }
  const trunk = g => { g.moveTo(bx - 0.7, bb); g.bezierCurveTo(bx - 0.45, bb - 0.6, bx - 0.55, bb - 1.6, bx - 0.4, bb - 2.6); g.lineTo(bx - 0.9, bb - 3.3); g.lineTo(bx - 0.5, bb - 3.35); g.lineTo(bx, bb - 2.85); g.lineTo(bx + 0.55, bb - 3.4); g.lineTo(bx + 0.9, bb - 3.3); g.lineTo(bx + 0.42, bb - 2.6); g.bezierCurveTo(bx + 0.55, bb - 1.6, bx + 0.45, bb - 0.6, bx + 0.75, bb); g.closePath(); };
  fs(g, trunk, bark, L * 1.3);
  clipTo(g, trunk, () => { fo(g, rect(bx + 0.12, bb - 3.5, 1, 3.5), barkD); const R = rng(650); for (let i = 0; i < 16; i++) { const x = bx - 0.6 + i * 0.08; so(g, g => { g.moveTo(x, bb); g.bezierCurveTo(x + (R() - 0.5) * 0.15, bb - 1.0, x + (R() - 0.5) * 0.2, bb - 2.0, x + (x - bx) * 0.6, bb - 3.0); }, L * 0.5, 'rgba(25,15,10,0.5)'); } });
  for (let k = 0; k < 3; k++) so(g, g => { g.moveTo(bx - 0.5, bb - 1.25 - k * 0.07); g.quadraticCurveTo(bx, bb - 1.12 - k * 0.07, bx + 0.53, bb - 1.25 - k * 0.07); }, L * 0.9, '#c8261a');
  diya(g, bx - 0.95, bb + 0.02, 0.6, dusk, dusk);
  // crown: wide flattened dome of leaf clumps
  { const R = rng(620), cs = []; for (let i = 0; i < 70; i++) { const t = R(), a = Math.PI * (0.02 + t * 0.96); const rr = Math.sqrt(R()); cs.push([bx + 0.4 + Math.cos(a) * 4.0 * rr * 1.05, bb - 3.6 - Math.sin(a) * 1.9 * rr, 0.42 + R() * 0.38]); }
    for (let i = 0; i < 14; i++) cs.push([bx + 0.4 - 3.9 + i * 0.6, bb - 3.3 + (R() - 0.5) * 0.25, 0.4 + R() * 0.2]);
    clumpTree(g, cs, dusk ? '#2a3e26' : '#3a6a2c', dusk ? '#34482c' : '#4c8436', L * 1.1, 5);
    // shadow on the underside
    clipTo(g, g => { for (const [x, y, r] of cs) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } }, () => { const gr = g.createLinearGradient(0, bb - 3.9, 0, bb - 2.8); gr.addColorStop(0, 'rgba(10,25,10,0)'); gr.addColorStop(1, 'rgba(10,25,10,0.5)'); g.fillStyle = gr; g.fillRect(bx - 5, bb - 4, 10, 1.4); });
    // aerial roots hanging from the crown
    for (let i = 0; i < 22; i++) { const rx = bx + 0.4 - 3.6 + i * 0.34 + (R() - 0.5) * 0.1; if (Math.abs(rx - bx) < 0.85) continue; const len = 0.6 + R() * 2.2; so(g, g => { g.moveTo(rx, bb - 3.0); g.quadraticCurveTo(rx + 0.03, bb - 3.0 + len * 0.5, rx + (R() - 0.5) * 0.05, bb - 3.0 + len); }, L * (0.6 + R() * 0.6), barkD); } }
  // foreground grass tufts
  { const R = rng(630); for (let i = 0; i < 46; i++) { const x = R() * W, y = H - R() * 0.7; if (x > 4.9 && x < 7.8) continue; for (let k = -2; k <= 2; k++) so(g, g => { g.moveTo(x, y); g.quadraticCurveTo(x + k * 0.04, y - 0.15, x + k * 0.07, y - 0.25 - R() * 0.1); }, L * 0.6, dusk ? '#2a3a22' : '#3a6a2a'); } }
  if (old) { // 1995: bunting on the new line, the first bulb lit on the second pole, villagers cheering under it
    const [px, pb, ph] = poles[1];
    for (let p = 0; p < 2; p++) { const [ax, ay] = [poles[p][0], poles[p][1] - poles[p][2] * 0.5], [cx, cy] = [poles[p + 1][0], poles[p + 1][1] - poles[p + 1][2] * 0.5]; const pt = t => [ax + (cx - ax) * t, ay + (cy - ay) * t + 0.35 * 4 * t * (1 - t)];
      so(g, g => { g.moveTo(...pt(0)); for (let i = 1; i <= 20; i++) g.lineTo(...pt(i / 20)); }, L * 0.4, '#3a2a20'); const n = 14 - p * 5; for (let i = 1; i < n; i++) { const [fx, fy] = pt(i / n), q = 0.06 + (fy - HZ) * 0.03; fs(g, poly([[fx - q, fy], [fx + q, fy], [fx, fy + q * 2]]), ['#c84a3a', '#e2b04a', '#4a8a5a', '#d8d0c0'][i % 4], L * 0.3); } }
    const lx = px - 0.35, ly = pb - ph * 0.72; so(g, g => { g.moveTo(px, ly - 0.08); g.quadraticCurveTo(px - 0.2, ly - 0.14, lx, ly - 0.05); }, L * 0.8, '#3a3a3a'); fs(g, g => g.ellipse(lx, ly + 0.04, 0.06, 0.085, 0, 0, TAU), '#fff8d0', L * 0.4);
    add(g, () => glowAt(g, lx, ly + 0.04, 1.1, 'rgba(255,240,180,A)', 0.85));
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; so(g, g => { g.moveTo(lx + Math.cos(a) * 0.15, ly + 0.04 + Math.sin(a) * 0.15); g.lineTo(lx + Math.cos(a) * 0.32, ly + 0.04 + Math.sin(a) * 0.32); }, L * 0.5, '#5a4a2a'); }
    const R = rng(640); for (let i = 0; i < 18; i++) { const x = px - 1.5 + i * 0.17 + R() * 0.05, y = pb + 0.15 + (i % 3) * 0.07, hh = 0.42 + R() * 0.08; const col = ['#e8e0cc', '#c84a3a', '#3a6a8a', '#d8a840', '#e8e0cc'][i % 5];
      fs(g, poly([[x - 0.06, y], [x + 0.06, y], [x + 0.045, y - hh * 0.72], [x - 0.045, y - hh * 0.72]]), col, L * 0.35); fs(g, g => g.arc(x, y - hh * 0.84, 0.05, 0, TAU), '#6a4a30', L * 0.35);
      so(g, g => { g.moveTo(x - 0.04, y - hh * 0.66); g.lineTo(x - 0.1, y - (i % 2 ? hh * 1.05 : hh * 0.4)); g.moveTo(x + 0.04, y - hh * 0.66); g.lineTo(x + 0.1, y - (i % 2 ? hh * 1.05 : hh * 0.4)); }, L * 0.55, '#6a4a30'); }
  }
  if (dusk) lightGrade(g, '#c8a8b0', [[12.2, 4.0, 10, '#ffc890', 0.4]]);
  vignette(g, dusk ? 0.45 : 0.25);
}

// convert a finished plate to sepia + age it (flashback)
export function sepia(g, seed = 7) { const c = g.canvas, x = c.getContext('2d'); const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const l = 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2]; a[i] = Math.min(255, l * 1.07 + 22); a[i + 1] = Math.min(255, l * 0.9 + 10); a[i + 2] = Math.min(255, l * 0.66); }
  x.putImageData(d, 0, 0);
  const R = rng(seed); for (let i = 0; i < 9; i++) { const sx = R() * W; so(g, g => { g.moveTo(sx, 0); g.lineTo(sx + (R() - 0.5) * 0.3, H); }, 0.006 + R() * 0.01, `rgba(255,240,210,${0.15 + R() * 0.2})`); }
  for (let i = 0; i < 2500; i++) { g.fillStyle = R() < 0.5 ? 'rgba(40,25,10,0.12)' : 'rgba(255,240,210,0.08)'; g.fillRect(R() * W, R() * H, 0.015, 0.015); }
  vignette(g, 0.55); }

export const ENV = { kamra: drawKamra, darwaza: drawDarwaza, aangan: drawAangan, gali: drawGali, mandir: drawMandir, gaon: drawGaon };
