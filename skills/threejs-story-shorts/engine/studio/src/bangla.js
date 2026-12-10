// BENGAL village plate (16x9), built from the Bengal style card (data/regions/bengal.md), refs = Wikimedia Commons photos.
// Composition: flat plain, low horizon with a palm tree line; a pukur (pond) across the middle reflecting a chala-thatch mud hut,
// a tile-roof house, a palui straw stack and a leaning coconut palm; a brick path leads from the viewer along the pond bank to the
// courtyard; banana leaves frame the near left corner. Same "feel" rules as gaon2.js: depth fade, leading line, one light, frame.
import { fillStroke, strokeOnly, clipTo, K } from './bust.js';
import { TAU, rng } from './lib.js';

const P = (g, f) => { g.beginPath(); f(g); };
const fs = (g, f, fill, lw) => fillStroke(g, f, fill, lw);
const so = (g, f, lw, ink = K) => strokeOnly(g, f, lw, ink);
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

const TIMES = {
  bikel: { skyT: '#9dbbd2', skyM: '#d8dcd4', skyB: '#f4e2be', haze: '#e8e0c8', dark: 0, sunX: 2.2, sunY: 3.1, warm: 'rgba(255,205,135,', shadow: 'rgba(40,40,30,0.28)' },
  din:   { skyT: '#a8c6dc', skyM: '#dfe6e6', skyB: '#f2efe2', haze: '#e6e9e4', dark: 0, sunX: 4.0, sunY: 0.9, warm: 'rgba(255,240,200,', shadow: 'rgba(30,40,40,0.24)' },
  raat:  { skyT: '#0a1222', skyM: '#16243e', skyB: '#26385a', haze: '#26385a', dark: 0.64, sunX: 11.0, sunY: 1.4, warm: 'rgba(255,190,110,', shadow: 'rgba(0,0,10,0.35)' },
};
let T = TIMES.bikel;
const C = c => T.dark ? mix(c, '#121a30', T.dark) : c;
const D = (c, t) => mix(C(c), T.haze, t);
const inkW = s => 0.01 + 0.016 * s;
const HZ = 5.0;          // horizon (far paddy edge)
const WL = 6.3;          // pond far waterline

// ---------------- sky ----------------
function sky(g) {
  const gr = g.createLinearGradient(0, 0, 0, HZ); gr.addColorStop(0, T.skyT); gr.addColorStop(0.6, T.skyM); gr.addColorStop(1, T.skyB); g.fillStyle = gr; g.fillRect(0, 0, 16, 9);
  const R = rng(5);
  if (T.dark) { for (let i = 0; i < 200; i++) { g.fillStyle = `rgba(255,250,235,${0.25 + R() * 0.6})`; P(g, g => g.arc(R() * 16, R() * 3.8, 0.006 + R() * 0.013, 0, TAU)); g.fill(); }
    const gl = g.createRadialGradient(T.sunX, T.sunY, 0.1, T.sunX, T.sunY, 2.4); gl.addColorStop(0, 'rgba(210,222,255,0.5)'); gl.addColorStop(1, 'rgba(210,222,255,0)'); g.fillStyle = gl; g.fillRect(T.sunX - 3, T.sunY - 3, 6, 6);
    fs(g, g => g.arc(T.sunX, T.sunY, 0.3, 0, TAU), '#f2eedc', 0.01); return; }
  const gl = g.createRadialGradient(T.sunX, T.sunY, 0.05, T.sunX, T.sunY, 6); gl.addColorStop(0, T.warm + '0.85)'); gl.addColorStop(0.18, T.warm + '0.35)'); gl.addColorStop(1, T.warm + '0)'); g.fillStyle = gl; g.fillRect(0, 0, 16, 9);
  fs(g, g => g.arc(T.sunX, T.sunY, 0.24, 0, TAU), '#fff4da', 0);
  // humid sky: soft broad cumulus banks low on the horizon + a few streaks
  for (let i = 0; i < 7; i++) { const cx = R() * 16, cy = 3.0 + R() * 1.0, w = 1.0 + R() * 1.6;
    const cs = []; for (let k = 0; k < 6; k++) cs.push([cx + (k - 2.5) * w * 0.32, cy - Math.sin(k / 5 * Math.PI) * w * 0.32 - R() * 0.1, w * (0.22 + R() * 0.14)]);
    P(g, g => { for (const [x, y, r] of cs) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } }); g.fillStyle = 'rgba(255,252,244,0.55)'; g.fill(); }
  for (let i = 0; i < 4; i++) { const x = R() * 16, y = 0.8 + R() * 1.6, w = 1.5 + R() * 2; P(g, g => g.ellipse(x, y, w, 0.06, 0, 0, TAU)); g.fillStyle = 'rgba(255,255,250,0.5)'; g.fill(); }
  for (const [bx, by, bs] of [[9.2, 1.7, 0.1], [9.7, 1.95, 0.08], [6.4, 1.3, 0.07]]) so(g, g => { g.moveTo(bx - bs, by - bs * 0.15); g.quadraticCurveTo(bx - bs * 0.5, by - bs * 0.45, bx, by); g.quadraticCurveTo(bx + bs * 0.5, by - bs * 0.45, bx + bs, by - bs * 0.15); }, 0.011, 'rgba(40,40,50,0.7)');
}

// ---------------- trees ----------------
function coconut(g, x0, y0, x1, y1, s, t, seed = 1) { // trunk from base (x0,y0) curving to crown (x1,y1)
  const R = rng(seed), lw = inkW(s), trunk = D('#7a6650', t), cx = (x0 + x1) / 2 + (x1 - x0) * 0.25, cy = (y0 + y1) / 2 + 0.25 * s;
  const tw = 0.09 * s;
  const tr = g => { g.moveTo(x0 - tw * 1.3, y0); g.quadraticCurveTo(cx - tw, cy, x1 - tw * 0.7, y1); g.lineTo(x1 + tw * 0.7, y1); g.quadraticCurveTo(cx + tw, cy, x0 + tw * 1.3, y0); g.closePath(); };
  fs(g, tr, trunk, lw);
  clipTo(g, tr, () => { for (let k = 0; k < 40; k++) { const u = k / 40, px = (1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * cx + u * u * x1, py = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * cy + u * u * y1;
    so(g, g => { g.moveTo(px - tw * 1.5, py); g.lineTo(px + tw * 1.5, py - tw * 0.3); }, lw * 0.4, 'rgba(40,30,20,0.45)'); }
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(Math.min(x0, x1) - 1, y1, Math.abs(x1 - x0) + 2, y0 - y1); });
  // fronds: arched spines with drooping leaflets
  const n = 11; for (let i = 0; i < n; i++) { const a = -Math.PI * 0.05 - (i / (n - 1)) * Math.PI * 1.1 + (R() - 0.5) * 0.15, L = (1.0 + R() * 0.35) * s;
    const ex = x1 + Math.cos(a) * L, ey = y1 + Math.sin(a) * L * 0.55 + L * 0.35, mx = x1 + Math.cos(a) * L * 0.55, my = y1 + Math.sin(a) * L * 0.6 - 0.05 * s;
    const col = D(i % 3 ? '#3e6a2e' : '#4e7c36', t);
    for (let k = 1; k <= 14; k++) { const u = k / 15, px = (1 - u) * (1 - u) * x1 + 2 * u * (1 - u) * mx + u * u * ex, py = (1 - u) * (1 - u) * y1 + 2 * u * (1 - u) * my + u * u * ey, ll = 0.26 * s * (1 - u * 0.6);
      so(g, g => { g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a + 1.2) * ll * 0.5, py, px + Math.cos(a + 1.4) * ll * 0.4, py + ll); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a - 1.2) * ll * 0.5, py, px + Math.cos(a - 1.4) * ll * 0.4, py + ll); }, lw * 0.9, col); }
    so(g, g => { g.moveTo(x1, y1); g.quadraticCurveTo(mx, my, ex, ey); }, lw * 0.9, D('#2e4a22', t)); }
  for (let k = 0; k < 4; k++) fs(g, g => g.arc(x1 + (k - 1.5) * 0.07 * s, y1 + 0.08 * s, 0.06 * s, 0, TAU), D('#5a6a2a', t), lw * 0.5); // nuts
}
function taal(g, x, gy, h, s, t) { // palmyra: straight trunk, spiky round crown
  const lw = inkW(s); fs(g, g => g.rect(x - 0.05 * s, gy - h, 0.1 * s, h), D('#5e4e3e', t), lw);
  const cy = gy - h; for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU, r = 0.5 * s * (0.8 + 0.2 * Math.sin(i * 3.1));
    fs(g, g => { g.moveTo(x, cy); g.lineTo(x + Math.cos(a - 0.12) * r, cy + Math.sin(a - 0.12) * r * 0.8); g.lineTo(x + Math.cos(a) * r * 1.1, cy + Math.sin(a) * r * 0.88); g.lineTo(x + Math.cos(a + 0.12) * r, cy + Math.sin(a + 0.12) * r * 0.8); g.closePath(); }, D(i % 2 ? '#2e4a2a' : '#3a5a32', t), lw * 0.5); }
}
function banana(g, x, gy, s, t, seed = 2, flip = 1, keepUp = false) { // keepUp: drop the low drooping leaves (so no leaf lies across a path) // pseudostem + 5-6 broad, arching, torn leaves
  const R = rng(seed), lw = inkW(s), top = gy - 0.95 * s;
  fs(g, g => { g.moveTo(x - 0.08 * s, gy); g.quadraticCurveTo(x - 0.06 * s, gy - 0.5 * s, x - 0.04 * s, top); g.lineTo(x + 0.04 * s, top); g.quadraticCurveTo(x + 0.06 * s, gy - 0.5 * s, x + 0.08 * s, gy); g.closePath(); }, D('#8a9a52', t), lw);
  const angs = [-1.75, -1.25, -2.2, -0.75, -2.6, -0.3].map(a => a * 1 + (R() - 0.5) * 0.15);
  angs.forEach((a0, i) => { if (keepUp && (a0 > -1.0 || a0 < -2.45)) return; const a = flip > 0 ? a0 : -Math.PI - a0, L = (1.25 + R() * 0.4) * s;
    // midrib: rises along a0 then droops (gravity)
    const p0 = [x, top], p1 = [x + Math.cos(a) * L * 0.55, top + Math.sin(a) * L * 0.55], p2 = [x + Math.cos(a) * L * 0.95, top + Math.sin(a) * L * 0.5 + L * 0.45 * Math.abs(Math.cos(a))];
    const pt = u => [(1 - u) * (1 - u) * p0[0] + 2 * u * (1 - u) * p1[0] + u * u * p2[0], (1 - u) * (1 - u) * p0[1] + 2 * u * (1 - u) * p1[1] + u * u * p2[1]];
    const nrm = u => { const [ax, ay] = pt(Math.max(0, u - 0.01)), [bx, by] = pt(Math.min(1, u + 0.01)), d = Math.hypot(bx - ax, by - ay); return [-(by - ay) / d, (bx - ax) / d]; };
    const wd = u => (u < 0.12 ? 0 : 0.2 * s * Math.sin(Math.min(1, (u - 0.12) / 0.88) * Math.PI) ** 0.6);
    const edge = sg => { const pts = []; for (let k = 0; k <= 30; k++) { const u = k / 30, [px, py] = pt(u), [nx, ny] = nrm(u), w = wd(u) * (sg > 0 ? 1 : 0.9); pts.push([px + nx * w * sg, py + ny * w * sg]); } return pts; };
    const E1 = edge(1), E2 = edge(-1);
    const leaf = g => { g.moveTo(...E1[0]); for (const q of E1) g.lineTo(...q); for (let k = E2.length - 1; k >= 0; k--) g.lineTo(...E2[k]); g.closePath(); };
    const col = D(i % 2 ? '#5a9638' : '#6aa642', t);
    fs(g, leaf, col, lw);
    clipTo(g, leaf, () => { for (let k = 3; k < 30; k++) { const u = k / 30, [px, py] = pt(u), [nx, ny] = nrm(u), w = wd(u); so(g, g => { g.moveTo(px, py); g.lineTo(px + nx * w * 1.1 + (p2[0] - p0[0]) * 0.02, py + ny * w * 1.1 + 0.02 * s); }, lw * 0.3, 'rgba(30,60,20,0.35)'); }
      P(g, g => { g.moveTo(...E2[0]); for (const q of E2) g.lineTo(...q); for (let k = 30; k >= 0; k--) g.lineTo(...pt(k / 30)); g.closePath(); }); g.fillStyle = 'rgba(20,50,15,0.22)'; g.fill(); });
    // torn slits: a few gaps cut from the edge toward the midrib
    for (let k = 0; k < 3; k++) { const u = 0.35 + R() * 0.55, [px, py] = pt(u), [nx, ny] = nrm(u), sg = R() < 0.5 ? 1 : -1, w = wd(u);
      so(g, g => { g.moveTo(px + nx * w * sg * 1.05, py + ny * w * sg * 1.05); g.lineTo(px + nx * w * sg * 0.25, py + ny * w * sg * 0.25); }, lw * 1.3, T.dark ? '#1a2238' : 'rgba(0,0,0,0)'); 
      so(g, g => { g.moveTo(px + nx * w * sg * 1.05, py + ny * w * sg * 1.05); g.lineTo(px + nx * w * sg * 0.25, py + ny * w * sg * 0.25); }, lw * 0.6); }
    so(g, g => { g.moveTo(...p0); g.quadraticCurveTo(...p1, ...p2); }, lw * 0.9, D('#d8dca0', t)); });
}
function mocha(g, x, y, s, t) { // banana bunch + hanging purple flower bud (kola + mocha)
  const lw = inkW(s); so(g, g => { g.moveTo(x, y); g.quadraticCurveTo(x + 0.25 * s, y + 0.1 * s, x + 0.3 * s, y + 0.75 * s); }, lw * 1.6, D('#7a8a4a', t));
  for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const px = x + 0.12 * s + k * 0.07 * s, py = y + 0.12 * s + r * 0.11 * s; fs(g, g => g.ellipse(px, py, 0.03 * s, 0.07 * s, 0.3, 0, TAU), D(r % 2 ? '#8aa83a' : '#9ab84a', t), lw * 0.4); }
  fs(g, g => { g.moveTo(x + 0.3 * s, y + 0.72 * s); g.quadraticCurveTo(x + 0.4 * s, y + 0.82 * s, x + 0.3 * s, y + 1.0 * s); g.quadraticCurveTo(x + 0.2 * s, y + 0.82 * s, x + 0.3 * s, y + 0.72 * s); g.closePath(); }, D('#7a2a4a', t), lw * 0.7);
}
function bamboo(g, x, gy, s, t, seed = 3) { const R = rng(seed), lw = inkW(s);
  for (let i = 0; i < 14; i++) { const bx = x + (R() - 0.5) * 0.7 * s, lean = (R() - 0.5) * 1.6 * s + (bx - x) * 1.5, h = (3.0 + R() * 1.4) * s, ex = bx + lean, ey = gy - h;
    so(g, g => { g.moveTo(bx, gy); g.quadraticCurveTo(bx + lean * 0.2, gy - h * 0.6, ex, ey); }, lw * 1.6, D(i % 2 ? '#7a8e3e' : '#8ea04a', t));
    for (let k = 0; k < 9; k++) { const u = 0.35 + k / 12, px = bx + (lean * 0.2 * 2 * u * (1 - u)) + (ex - bx) * u * u, py = gy - h * 0.6 * 2 * u * (1 - u) - (h) * u * u;
      for (let j = 0; j < 4; j++) { const a = (R() - 0.5) * 2.4 + (lean > 0 ? 0.6 : -0.6) + Math.PI / 2; fs(g, g => g.ellipse(px + Math.cos(a) * 0.08 * s, py + Math.sin(a) * 0.08 * s, 0.1 * s, 0.018 * s, a, 0, TAU), D(R() < 0.5 ? '#4e7a34' : '#6a9244', t), lw * 0.25); } } }
}
function shrub(g, x, gy, w, s, t, seed = 6) { // dense low greenery (Bengal villages are crowded with it)
  const R = rng(seed), lw = inkW(s), cs = []; const n = Math.max(3, Math.round(w / (0.25 * s)));
  for (let i = 0; i < n; i++) cs.push([x + (i / (n - 1) - 0.5) * w + (R() - 0.5) * 0.1 * s, gy - (0.14 + R() * 0.22) * s, (0.16 + R() * 0.12) * s]);
  for (const [cx, cy, r] of cs) so(g, g => g.arc(cx, cy, r, 0, TAU), lw * 1.8, K);
  const u = g => { for (const [cx, cy, r] of cs) { g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, TAU); } g.rect(x - w / 2, gy - 0.15 * s, w, 0.15 * s); };
  P(g, u); g.fillStyle = D('#4a7234', t); g.fill();
  clipTo(g, u, () => { g.fillStyle = D('#2e4e24', t); g.fillRect(x - w, gy - 0.12 * s, w * 2, 0.2 * s); for (let i = 0; i < 40 * w; i++) { const [cx, cy, r] = cs[Math.floor(R() * cs.length)]; g.fillStyle = D(R() < 0.5 ? '#6a9644' : '#365a2a', t); P(g, g => g.ellipse(cx + (R() - 0.5) * r * 1.6, cy + (R() - 0.5) * r * 1.4, 0.04 * s, 0.02 * s, R() * 3, 0, TAU)); g.fill(); }
    if (!T.dark) { g.fillStyle = T.warm + '0.15)'; g.fillRect(x - w / 2, gy - s, w * 0.4, s); } });
}
function bigTree(g, x, gy, s, t, seed = 4) { // mango / banyan canopy, union of circles
  const R = rng(seed), lw = inkW(s); fs(g, g => { g.moveTo(x - 0.12 * s, gy); g.quadraticCurveTo(x - 0.05 * s, gy - 0.6 * s, x - 0.2 * s, gy - 1.0 * s); g.lineTo(x + 0.2 * s, gy - 1.0 * s); g.quadraticCurveTo(x + 0.05 * s, gy - 0.6 * s, x + 0.12 * s, gy); g.closePath(); }, D('#4e3e2e', t), lw);
  const cs = []; for (let i = 0; i < 12; i++) { const a = Math.PI * (0.05 + 0.9 * i / 11); cs.push([x - Math.cos(a) * 0.9 * s, gy - 1.2 * s - Math.sin(a) * 0.55 * s, (0.32 + R() * 0.15) * s]); } cs.push([x, gy - 1.4 * s, 0.5 * s]);
  for (const [cx, cy, r] of cs) so(g, g => g.arc(cx, cy, r, 0, TAU), lw * 2, K);
  const u = g => { for (const [cx, cy, r] of cs) { g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, TAU); } };
  P(g, u); g.fillStyle = D('#3a5a2e', t); g.fill();
  clipTo(g, u, () => { g.fillStyle = D('#2a4422', t); P(g, g => g.ellipse(x + 0.3 * s, gy - 0.9 * s, 1.2 * s, 0.5 * s, 0, 0, TAU)); g.fill(); for (let i = 0; i < 160 * s; i++) { const [cx, cy, r] = cs[Math.floor(R() * cs.length)]; g.fillStyle = D(R() < 0.5 ? '#4e7238' : '#2e4a26', t); P(g, g => g.ellipse(cx + (R() - 0.5) * r * 1.6, cy + (R() - 0.5) * r * 1.4, 0.05 * s, 0.025 * s, R() * 3, 0, TAU)); g.fill(); } });
}

// ---------------- far tree line + paddy ----------------
function farLine(g, R) {
  const t = 0.55, top = x => 4.35 - Math.sin(x * 0.7) * 0.18 - Math.sin(x * 2.3 + 1) * 0.08;
  // palms poking up behind the line
  for (const [x, h] of [[0.9, 1.6], [2.0, 1.2], [9.4, 1.5], [12.6, 1.4], [14.9, 1.7], [15.5, 1.2]]) taal(g, x, top(x) + 0.2, h, 0.45, t + 0.1);
  for (const [x, h] of [[8.9, 1.0], [11.2, 1.5]]) coconut(g, x, top(x) + 0.2, x + 0.25, top(x) - h, 0.42, t + 0.1, Math.round(x * 3));
  const f = g => { g.moveTo(-0.5, HZ + 0.2); for (let x = -0.5; x <= 16.5; x += 0.12) g.lineTo(x, top(x) - Math.abs(Math.sin(x * 9)) * 0.08); g.lineTo(16.5, HZ + 0.2); g.closePath(); };
  fs(g, f, D('#3e5e3a', t), 0.008);
  clipTo(g, f, () => { for (let i = 0; i < 600; i++) { const x = R() * 16, y = top(x) + R() * 0.7; g.fillStyle = D(R() < 0.5 ? '#4e6e44' : '#2e4a2c', t); P(g, g => g.arc(x, y, 0.03 + R() * 0.05, 0, TAU)); g.fill(); } });
  // paddy: bright green bands with thin aal lines converging to the horizon
  const pd = g => g.rect(-0.5, HZ - 0.12, 17, 1.6);
  fs(g, pd, D('#8ab84a', 0.3), 0);
  clipTo(g, pd, () => { for (let k = 0; k < 5; k++) so(g, g => { const y = HZ - 0.05 + k * k * 0.06; g.moveTo(-0.5, y); g.lineTo(16.5, y + 0.02); }, 0.012, D('#b8a070', 0.3));
    for (let k = -10; k < 26; k++) so(g, g => { g.moveTo(8 + k * 0.4, HZ - 0.12); g.lineTo(8 + k * 1.6, HZ + 1.5); }, 0.008, D('#9a8a5a', 0.35) + '88');
    for (let i = 0; i < 900; i++) { const x = R() * 16, y = HZ - 0.1 + R() * 1.5; so(g, g => { g.moveTo(x, y); g.lineTo(x, y - 0.02 - (y - HZ) * 0.03); }, 0.006, D(R() < 0.5 ? '#6e9e3a' : '#a6cc5e', 0.25)); } });
  const hz = g.createLinearGradient(0, 3.6, 0, HZ + 0.2); const [r, gg, b] = hex(T.haze); hz.addColorStop(0, `rgba(${r},${gg},${b},0)`); hz.addColorStop(1, `rgba(${r},${gg},${b},0.45)`); g.fillStyle = hz; g.fillRect(-1, 3.6, 18, 1.8);
}

// ---------------- buildings ----------------
// chala hut: mud walls, curved ("bangla") thatch roof, 3/4 view; side face recedes to the RIGHT (sun is on the left)
function chalaHut(g, x, gy, w, dp, h, s, o = {}) {
  const R = rng(o.seed || 1), t = o.fade || 0, lw = inkW(s), dx = dp * 0.7, dy = -dp * 0.36;
  const mud = D('#c2a07a', t), mudD = D('#a8865e', t), plinth = D(o.dado || '#8e4a32', t), thatch = D('#b89a5e', t), thatchD = D('#8a7040', t);
  const top = gy - h, plH = h * 0.18;
  const apexH = h * 0.95; // gable height above the wall top
  // side face (shade side); the hipped roof covers its top
  const side = g => { g.moveTo(x + w, gy); g.lineTo(x + w + dx, gy + dy); g.lineTo(x + w + dx, top + dy); g.lineTo(x + w, top); g.closePath(); };
  fs(g, side, mudD, lw);
  clipTo(g, side, () => { P(g, g => { g.moveTo(x + w, gy); g.lineTo(x + w + dx, gy + dy); g.lineTo(x + w + dx, gy + dy - plH); g.lineTo(x + w, gy - plH); g.closePath(); }); g.fillStyle = mix(plinth, '#000000', 0.2); g.fill();
    g.fillStyle = 'rgba(30,25,40,0.22)'; g.fillRect(x + w - 1, top - 3, dx + 2, h + 4); });
  // front wall (lit)
  const front = g => g.rect(x, top, w, h);
  fs(g, front, mud, lw);
  clipTo(g, front, () => {
    g.fillStyle = plinth; g.fillRect(x, gy - plH, w, plH); so(g, g => { g.moveTo(x, gy - plH); g.lineTo(x + w, gy - plH); }, lw * 0.6);
    for (let i = 0; i < 40 * s; i++) { const px = x + R() * w, py = top + R() * (h - plH); so(g, g => { g.moveTo(px, py); g.lineTo(px + 0.08 * s, py + (R() - 0.5) * 0.02); }, lw * 0.3, 'rgba(90,60,30,0.35)'); } // hand-smoothed mud strokes
    // alpana: white rice-paste dots + a vine border above the plinth
    if (s > 0.5) for (let k = 0; k < w / (0.12 * s); k++) { const px = x + 0.06 * s + k * 0.12 * s; g.fillStyle = C('#f6f0e2'); P(g, g => g.arc(px, gy - plH - 0.06 * s, 0.022 * s, 0, TAU)); g.fill(); P(g, g => g.arc(px + 0.06 * s, gy - plH - 0.11 * s, 0.014 * s, 0, TAU)); g.fill(); }
    // door + small window
    const dw = w * 0.17, dh = h * 0.62, ddx = x + w * (o.doorAt ?? 0.42);
    fs(g, g => g.rect(ddx - dw * 0.1, gy - dh - dw * 0.1, dw * 1.2, dh + dw * 0.1), D('#5a3a22', t), lw * 0.7);
    fs(g, g => g.rect(ddx, gy - dh, dw, dh), o.lit ? '#f0a848' : (o.open ? '#140c08' : D('#6a4a2e', t)), lw * 0.6);
    if (!o.open && !o.lit) for (let k = 1; k < 4; k++) so(g, g => { g.moveTo(ddx + dw * k / 4, gy - dh); g.lineTo(ddx + dw * k / 4, gy); }, lw * 0.35, 'rgba(0,0,0,0.4)');
    const wx = x + w * 0.12, wy = top + h * 0.36; fs(g, g => g.rect(wx, wy, w * 0.1, h * 0.2), o.lit ? '#f0b860' : '#1c120a', lw * 0.6);
    for (let k = 1; k < 3; k++) so(g, g => { g.moveTo(wx + w * 0.1 * k / 3, wy); g.lineTo(wx + w * 0.1 * k / 3, wy + h * 0.2); }, lw * 0.5, D('#5a3a22', t));
    // ghunte (cow-dung cakes) on the wall right of the door
    if (o.ghunte !== false && s > 0.5) for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) fs(g, g => g.ellipse(x + w * 0.72 + k * 0.17 * s + (R() - 0.5) * 0.03, top + h * 0.35 + r * 0.17 * s, 0.07 * s, 0.058 * s, R(), 0, TAU), D('#5a4230', t), lw * 0.3); if (false) for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) fs(g, g => g.arc(x + w * 0.72 + k * 0.17 * s, top + h * 0.35 + r * 0.17 * s, 0.065 * s, 0, TAU), D('#6a5038', t), lw * 0.4);
    if (!T.dark) { g.fillStyle = T.warm + '0.18)'; g.fillRect(x, top, w, h); }
    const eg = g.createLinearGradient(0, top, 0, top + h * 0.45); eg.addColorStop(0, 'rgba(20,10,0,0.5)'); eg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = eg; g.fillRect(x, top, w, h * 0.45); // deep eave shadow
  });
  // roof: front slope with curved ridge + curved drooping eave, thick thatch
  const ov = w * 0.12, sag = 0.16 * s, eY = top + h * 0.12;
  const A = [x - ov, eY + sag], B = [x + w + ov, eY + sag], Bm = [x + w / 2, eY - sag * 0.3];
  const ridgeY = top + dy / 2 - apexH, R1 = [x + w * 0.22 + dx / 2, ridgeY + sag * 0.7], R2 = [x + w * 0.78 + dx / 2, ridgeY + sag * 0.7], Rm = [x + w / 2 + dx / 2, ridgeY - sag * 0.5];
  const Cc = [x + w + dx + ov * 0.8, top + dy - h * 0.04];
  // back slope edge visible behind the gable (thatch thickness strip)
  // right hip slope (shade side) covers the gable: char-chala
  const hip = g => { g.moveTo(...B); g.quadraticCurveTo((B[0] + Cc[0]) / 2, (B[1] + Cc[1]) / 2 - sag * 0.6, ...Cc); g.lineTo(...R2); g.closePath(); };
  fs(g, hip, thatchD, lw * 1.1);
  clipTo(g, hip, () => { for (let i = 0; i < 90 * s; i++) { const u = R(), v = R(); const ex = B[0] + (Cc[0] - B[0]) * u, ey = B[1] + (Cc[1] - B[1]) * u, px = R2[0] + (ex - R2[0]) * v, py = R2[1] + (ey - R2[1]) * v; so(g, g => { g.moveTo(px, py); g.lineTo(px + (ex - R2[0]) * 0.12, py + (ey - R2[1]) * 0.12); }, lw * 0.35, 'rgba(60,45,20,0.5)'); }
    g.fillStyle = 'rgba(30,20,40,0.2)'; g.fillRect(B[0] - 1, R2[1] - 1, 3, 3); });
  const slope = g => { g.moveTo(...A); g.quadraticCurveTo(Bm[0], Bm[1] * 2 - (A[1] + B[1]) / 2, ...B); g.lineTo(...R2); g.quadraticCurveTo(Rm[0], Rm[1] * 2 - (R1[1] + R2[1]) / 2, ...R1); g.closePath(); };
  fs(g, slope, thatch, lw * 1.1);
  clipTo(g, slope, () => {
    for (let i = 0; i < 260 * s; i++) { const u = R(), v = R(); const ax = A[0] + (B[0] - A[0]) * u, ay = A[1] + (B[1] - A[1]) * u - Math.sin(u * Math.PI) * sag * 1.3, rx = R1[0] + (R2[0] - R1[0]) * u, ry = R1[1] + (R2[1] - R1[1]) * u - Math.sin(u * Math.PI) * sag * 1.5;
      const px = rx + (ax - rx) * v, py = ry + (ay - ry) * v, L = 0.18 * s; so(g, g => { g.moveTo(px, py); g.lineTo(px + (ax - rx) / Math.hypot(ax - rx, ay - ry) * L, py + (ay - ry) / Math.hypot(ax - rx, ay - ry) * L); }, lw * 0.35, R() < 0.5 ? 'rgba(90,70,30,0.5)' : 'rgba(240,220,160,0.4)'); }
    // weathered patches and the light falling across from the left
    const lg = g.createLinearGradient(x - ov, 0, x + w + ov, 0); lg.addColorStop(0, T.dark ? 'rgba(0,0,0,0)' : T.warm + '0.25)'); lg.addColorStop(1, 'rgba(0,0,0,0.15)'); g.fillStyle = lg; g.fillRect(x - ov - 1, ridgeY - 1, w + ov * 2 + 2, h * 2);
  });
  // ragged thatch eave fringe + ridge roll
  for (let u = 0; u <= 1; u += 0.012) { const px = A[0] + (B[0] - A[0]) * u, py = A[1] + (B[1] - A[1]) * u - Math.sin(u * Math.PI) * sag * 1.3; so(g, g => { g.moveTo(px, py - 0.02); g.lineTo(px + (R() - 0.5) * 0.03, py + 0.04 * s + R() * 0.05 * s); }, lw * 0.5, thatchD); }
  so(g, g => { g.moveTo(...A); g.quadraticCurveTo(Bm[0], Bm[1] * 2 - (A[1] + B[1]) / 2, ...B); }, lw * 1.2);
  so(g, g => { g.moveTo(...R1); g.quadraticCurveTo(Rm[0], Rm[1] * 2 - (R1[1] + R2[1]) / 2, ...R2); }, lw * 2.6, thatchD);
  so(g, g => { g.moveTo(...B); g.lineTo(...R2); }, lw * 1.2); so(g, g => { g.moveTo(...A); g.lineTo(...R1); }, lw * 1.2);
  return { eave: A, top };
}
// tile-roof house (pucca-ish): plastered walls with coloured dado, terracotta khapra roof, verandah posts
function tileHouse(g, x, gy, w, dp, h, s, o = {}) {
  const R = rng(o.seed || 2), t = o.fade || 0, lw = inkW(s), dx = dp * 0.7, dy = -dp * 0.36, top = gy - h;
  const wall = D('#e8dcc4', t), dado = D(o.dado || '#5a8aa8', t), tile = D('#b0583a', t);
  fs(g, g => { g.moveTo(x + w, gy); g.lineTo(x + w + dx, gy + dy); g.lineTo(x + w + dx, top + dy); g.lineTo(x + w + dx / 2, top + dy / 2 - h * 0.55); g.lineTo(x + w, top); g.closePath(); }, mix(wall, '#000000', 0.18), lw);
  const front = g => g.rect(x, top, w, h); fs(g, front, wall, lw);
  clipTo(g, front, () => { g.fillStyle = dado; g.fillRect(x, gy - h * 0.3, w, h * 0.3); so(g, g => { g.moveTo(x, gy - h * 0.3); g.lineTo(x + w, gy - h * 0.3); }, lw * 0.5);
    for (const [px, ww] of [[0.15, 0.14], [0.45, 0.14], [0.75, 0.14]]) fs(g, g => g.rect(x + w * px, top + h * 0.3, w * ww, h * (px === 0.45 ? 0.7 : 0.32)), o.lit ? '#f0b860' : '#2a1c12', lw * 0.6);
    const eg = g.createLinearGradient(0, top, 0, top + h * 0.35); eg.addColorStop(0, 'rgba(20,10,0,0.45)'); eg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = eg; g.fillRect(x, top, w, h); });
  const ov = w * 0.1, A = [x - ov, top + h * 0.05], B = [x + w + ov, top + h * 0.05], ry = top + dy / 2 - h * 0.55, R1 = [x + dx / 2 - ov * 0.3, ry], R2 = [x + w + dx / 2 + ov * 0.3, ry];
  const sl = g => { g.moveTo(...A); g.lineTo(...B); g.lineTo(...R2); g.lineTo(...R1); g.closePath(); };
  fs(g, sl, tile, lw); clipTo(g, sl, () => { for (let r = 0; r < 8; r++) { const y = ry + (A[1] - ry) * (r + 0.5) / 8; let xx = x - ov - R() * 0.1; while (xx < x + w + dx) { const tw = 0.1 * s + R() * 0.04 * s; fs(g, g => { g.moveTo(xx, y - 0.02 * s); g.quadraticCurveTo(xx + tw / 2, y + 0.05 * s, xx + tw, y - 0.02 * s); }, mix(tile, R() < 0.5 ? '#ffffff' : '#000000', R() * 0.18), lw * 0.3); xx += tw; } }
    if (!T.dark) { g.fillStyle = T.warm + '0.2)'; g.fillRect(x - 1, ry - 1, w + 3, h); } });
  so(g, g => { g.moveTo(...R1); g.lineTo(...R2); }, lw * 2, D('#7a3a22', t));
}
function palui(g, x, gy, s, t) { // straw stack on a post platform
  const lw = inkW(s), straw = D('#c8aa6a', t);
  for (const px of [-0.45, -0.15, 0.15, 0.45]) fs(g, g => g.rect(x + px * s - 0.03 * s, gy - 0.6 * s, 0.06 * s, 0.6 * s), D('#5a4430', t), lw * 0.7);
  fs(g, g => g.rect(x - 0.62 * s, gy - 0.66 * s, 1.24 * s, 0.08 * s), D('#6a5038', t), lw * 0.7);
  const st = g => { g.moveTo(x - 0.75 * s, gy - 0.62 * s); g.bezierCurveTo(x - 0.8 * s, gy - 1.3 * s, x - 0.3 * s, gy - 1.55 * s, x, gy - 1.56 * s); g.bezierCurveTo(x + 0.3 * s, gy - 1.55 * s, x + 0.8 * s, gy - 1.3 * s, x + 0.75 * s, gy - 0.62 * s); g.closePath(); };
  fs(g, st, straw, lw);
  clipTo(g, st, () => { const R = rng(Math.round(x * 9)); for (let i = 0; i < 160 * s; i++) { const px = x + (R() - 0.5) * 1.5 * s, py = gy - 0.62 * s - R() * 0.95 * s; so(g, g => { g.moveTo(px, py); g.lineTo(px + (R() - 0.5) * 0.12 * s, py + 0.1 * s); }, lw * 0.35, R() < 0.5 ? 'rgba(110,80,30,0.5)' : 'rgba(250,230,170,0.45)'); }
    g.fillStyle = 'rgba(30,20,10,0.25)'; g.fillRect(x + 0.1 * s, gy - 2 * s, s, 2 * s); });
  so(g, g => { g.moveTo(x, gy - 1.56 * s); g.lineTo(x, gy - 1.75 * s); }, lw * 1.2, D('#5a4430', t));
}
function cow(g, x, gy, s, dir = 1) {
  g.save(); g.translate(x, gy); g.scale(dir * s, s); const body = C('#ece6da'), bodyD = C('#c8beae'), lw = 0.022;
  const leg = (lx, c) => { fs(g, g => g.roundRect(lx - 0.045, -0.6, 0.09, 0.6, 0.03), c, lw * 0.7); fs(g, g => g.rect(lx - 0.045, -0.06, 0.09, 0.06), '#2a2018', lw * 0.5); };
  leg(-0.36, bodyD); leg(0.3, bodyD);
  fs(g, g => { g.moveTo(-0.52, -0.98); g.bezierCurveTo(-0.66, -0.9, -0.64, -0.62, -0.5, -0.56); g.bezierCurveTo(-0.3, -0.5, -0.1, -0.44, 0.12, -0.5); g.bezierCurveTo(0.32, -0.54, 0.44, -0.6, 0.48, -0.74); g.lineTo(0.5, -0.98); g.quadraticCurveTo(0.44, -1.16, 0.3, -1.12); g.bezierCurveTo(0.1, -1.02, -0.3, -1.06, -0.52, -0.98); g.closePath(); }, body, lw);
  fs(g, g => { g.moveTo(0.26, -1.1); g.quadraticCurveTo(0.4, -1.3, 0.5, -1.06); g.closePath(); }, body, lw * 0.7); // zebu hump
  fs(g, g => { g.moveTo(0.42, -0.78); g.quadraticCurveTo(0.52, -0.42, 0.62, -0.5); g.lineTo(0.6, -0.82); g.closePath(); }, bodyD, lw * 0.6); // dewlap
  // head: long face angled down-forward (zebu), dark muzzle, ear out sideways, two upturned horns - reads as COW, not sheep
  fs(g, g => { g.moveTo(0.5, -1.02); g.bezierCurveTo(0.62, -1.12, 0.74, -1.08, 0.8, -0.98); g.lineTo(0.98, -0.66); g.quadraticCurveTo(1.0, -0.56, 0.9, -0.56); g.bezierCurveTo(0.8, -0.62, 0.62, -0.74, 0.5, -0.8); g.closePath(); }, body, lw * 0.7);
  fs(g, g => { g.moveTo(0.9, -0.76); g.lineTo(0.99, -0.64); g.quadraticCurveTo(1.0, -0.55, 0.9, -0.56); g.quadraticCurveTo(0.84, -0.6, 0.86, -0.7); g.closePath(); }, C('#3a3028'), lw * 0.5); // muzzle
  fs(g, g => { g.moveTo(0.6, -1.0); g.quadraticCurveTo(0.44, -1.04, 0.38, -0.96); g.quadraticCurveTo(0.48, -0.92, 0.6, -0.95); g.closePath(); }, bodyD, lw * 0.5); // ear
  so(g, g => { g.moveTo(0.66, -1.07); g.quadraticCurveTo(0.62, -1.22, 0.7, -1.3); }, 0.035, C('#6a5a44'));
  so(g, g => { g.moveTo(0.74, -1.06); g.quadraticCurveTo(0.76, -1.2, 0.86, -1.24); }, 0.035, C('#6a5a44'));
  g.fillStyle = '#100a08'; P(g, g => g.arc(0.78, -0.95, 0.018, 0, TAU)); g.fill();
  leg(-0.26, body); leg(0.4, body);
  so(g, g => { g.moveTo(-0.6, -0.92); g.quadraticCurveTo(-0.7, -0.6, -0.66, -0.3); }, 0.02, bodyD); fs(g, g => g.ellipse(-0.66, -0.27, 0.03, 0.07, 0, 0, TAU), C('#3a3028'), 0.006);
  g.restore();
}
function tulsiMancha(g, x, gy, s) { const lw = inkW(s);
  fs(g, g => g.rect(x - 0.3 * s, gy - 0.18 * s, 0.6 * s, 0.18 * s), C('#d8c8a8'), lw);
  fs(g, g => { g.moveTo(x - 0.2 * s, gy - 0.18 * s); g.lineTo(x - 0.16 * s, gy - 0.62 * s); g.lineTo(x + 0.16 * s, gy - 0.62 * s); g.lineTo(x + 0.2 * s, gy - 0.18 * s); g.closePath(); }, C('#e8dcc4'), lw);
  fs(g, g => g.rect(x - 0.22 * s, gy - 0.68 * s, 0.44 * s, 0.07 * s), C('#b8482e'), lw * 0.7);
  fs(g, g => g.rect(x - 0.05 * s, gy - 0.45 * s, 0.1 * s, 0.12 * s), '#1a120c', lw * 0.5); g.fillStyle = '#ffcc55'; P(g, g => g.arc(x, gy - 0.38 * s, 0.025 * s, 0, TAU)); g.fill();
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.28; so(g, g => { g.moveTo(x, gy - 0.68 * s); g.lineTo(x + Math.cos(a) * 0.3 * s, gy - 0.68 * s + Math.sin(a) * 0.34 * s); }, lw * 0.6, C('#3e6a30')); g.fillStyle = C('#4e8a3a'); P(g, g => g.arc(x + Math.cos(a) * 0.3 * s, gy - 0.68 * s + Math.sin(a) * 0.34 * s, 0.05 * s, 0, TAU)); g.fill(); }
}
function clothes(g, x0, x1, y, s) { const lw = inkW(s);
  so(g, g => { g.moveTo(x0, y); g.quadraticCurveTo((x0 + x1) / 2, y + 0.1 * s, x1, y); }, lw * 0.6, '#2a2018');
  for (const px of [x0, x1]) so(g, g => { g.moveTo(px, y - 0.05); g.lineTo(px, y + 1.2 * s); }, lw * 1.3, C('#6a5a3a'));
  let xx = x0 + 0.08 * s; for (const [c, w, h] of [['#f2ece0', 0.5, 0.62], ['#c0242a', 0.24, 0.46], ['#2e6a4a', 0.22, 0.36], ['#e8b030', 0.26, 0.44]]) { const sag = Math.sin((xx - x0) / (x1 - x0) * Math.PI) * 0.1 * s;
    fs(g, g => { g.moveTo(xx, y + sag); g.lineTo(xx + w * s, y + sag); g.lineTo(xx + w * s * 0.95, y + sag + h * s); g.quadraticCurveTo(xx + w * s * 0.5, y + sag + h * s * 1.05, xx + w * s * 0.05, y + sag + h * s); g.closePath(); }, C(c), lw * 0.6);
    if (c === '#f2ece0') so(g, g => { g.moveTo(xx, y + sag + h * s * 0.85); g.lineTo(xx + w * s, y + sag + h * s * 0.85); }, lw * 1.4, C('#c0242a')); // red-border saree
    xx += w * s + 0.05 * s; }
}

// ---------------- ground pieces ----------------
function courtyard(g, R) { // packed-earth uthon behind the pond, raised bank
  const f = g => { g.moveTo(-0.5, HZ + 0.25); g.quadraticCurveTo(8, HZ + 0.15, 16.5, HZ + 0.3); g.lineTo(16.5, 9.6); g.lineTo(-0.5, 9.6); g.closePath(); };
  fs(g, f, D('#7c9c48', 0.12), 0);
  clipTo(g, f, () => { for (let i = 0; i < 2600; i++) { const x = R() * 16, y = HZ + 0.2 + R() * 4.4, s = Math.min(1, (y - HZ) / 3.5);
    so(g, g => { g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 0.03, y - 0.015 - s * 0.05); }, 0.003 + s * 0.006, D(R() < 0.5 ? '#5e7e34' : '#9cbc5a', 0.15 * (1 - s))); }
    // swept earth uthon in front of the huts
    g.fillStyle = D('#c8aa82', 0.1); P(g, g => g.ellipse(6.0, 6.05, 4.2, 0.36, -0.02, 0, TAU)); g.fill(); so(g, g => g.ellipse(6.0, 6.05, 4.2, 0.36, -0.02, 0, TAU), 0.01, 'rgba(90,70,40,0.35)');
    for (let i = 0; i < 40; i++) so(g, g => { const x = 2 + R() * 8, y = 5.75 + R() * 0.4; g.moveTo(x, y); g.lineTo(x + 0.4, y + 0.01); }, 0.006, 'rgba(120,90,60,0.25)'); });
}
export const pondShape = g => { g.moveTo(4.6, WL + 0.05); g.quadraticCurveTo(10, WL - 0.04, 16.5, WL); g.lineTo(16.5, 8.3); g.bezierCurveTo(13.5, 8.75, 9.5, 8.9, 7.2, 8.4); g.bezierCurveTo(5.6, 8.0, 4.4, 7.0, 4.6, WL + 0.05); g.closePath(); };
function pond(g, R) {
  // shape: far edge = WL across the right two-thirds, near edge swings down toward the viewer
  const shape = pondShape;
  // 1) reflection: copy what is already drawn above the waterline, flipped, into the pond
  const cv = g.canvas, m = g.getTransform(), ppu = m.a;
  const snap = document.createElement('canvas'); snap.width = cv.width; snap.height = cv.height; snap.getContext('2d').drawImage(cv, 0, 0);
  clipTo(g, shape, () => {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const wl = WL * ppu, depth = (9.0 - WL) * ppu;
    g.globalAlpha = 0.62; g.filter = 'blur(1.5px)'; g.translate(0, wl * 2); g.scale(1, -1);
    for (let y = 0; y < depth; y += 3) { const off = Math.sin(y * 0.09) * 2.5 * (y / depth + 0.2); g.drawImage(snap, 0, wl - y - 3, cv.width, 3, off, wl - y - 3, cv.width, 3); } // rippled rows
    g.restore();
    // water tint: sky colour near, darker green toward the far bank shade
    const wt = g.createLinearGradient(0, WL, 0, 9); wt.addColorStop(0, T.dark ? 'rgba(10,20,40,0.45)' : 'rgba(40,70,60,0.42)'); wt.addColorStop(1, T.dark ? 'rgba(10,15,30,0.6)' : 'rgba(60,90,80,0.25)'); g.fillStyle = wt; g.fillRect(4, WL, 13, 3);
    // ripple lines (shorter + closer far away)
    for (let i = 0; i < 160; i++) { const y = WL + Math.pow(R(), 1.6) * 2.6, s = (y - WL) / 2.6, x = 4.5 + R() * 12, L = 0.1 + s * 0.6;
      so(g, g => { g.moveTo(x - L, y); g.lineTo(x + L, y); }, 0.005 + s * 0.01, T.dark ? 'rgba(200,215,255,0.22)' : 'rgba(255,255,245,0.35)'); }
    // duckweed skin along the left and near edges + kochuripana (water hyacinth) clumps
    for (let i = 0; i < 700; i++) { const a = R(), x = 4.6 + a * 4.5, y = WL + 0.1 + R() * 2.4; if ((x - 4.6) + (8.6 - y) * 0.8 > 2.2 + R() * 0.8) continue; g.fillStyle = D(R() < 0.5 ? '#8ab83a' : '#a8cc4a', 0); P(g, g => g.arc(x, y, 0.02 + (y - WL) * 0.012, 0, TAU)); g.fill(); }
    for (const [x, y, s] of [[12.4, 6.55, 0.4], [14.6, 6.75, 0.5], [9.2, 8.3, 0.8], [6.0, 7.7, 0.7]]) for (let k = 0; k < 6; k++) { const px = x + (k - 2.5) * 0.18 * s, py = y + (k % 2) * 0.05 * s;
      fs(g, g => g.ellipse(px, py, 0.12 * s, 0.07 * s, 0, 0, TAU), C(k % 2 ? '#4e8a34' : '#5e9a3e'), inkW(s) * 0.6); if (k === 2) fs(g, g => g.arc(px, py - 0.12 * s, 0.05 * s, 0, TAU), C('#b08ad8'), inkW(s) * 0.4); }
    if (T.dark) { const gl = g.createRadialGradient(T.sunX, WL + (WL - T.sunY) * 0.6, 0, T.sunX, WL + (WL - T.sunY) * 0.6, 1.2); gl.addColorStop(0, 'rgba(230,236,255,0.6)'); gl.addColorStop(1, 'rgba(230,236,255,0)'); g.fillStyle = gl; g.fillRect(T.sunX - 2, WL, 4, 3); }
  });
  // bank edge: mud lip, ink
  so(g, shape, 0.02, 'rgba(40,30,20,0.85)');
  so(g, g => { g.moveTo(4.6, WL + 0.08); g.quadraticCurveTo(10, WL + 0.0, 16.5, WL + 0.05); }, 0.05, D('#7a6040', 0.1));
  return shape;
}
function ghat(g, x, y, s) { // brick steps from the uthon edge down into the pond; lower steps under water
  const lw = inkW(s);
  fs(g, g => g.rect(x - 0.62 * s, y - 0.1 * s, 1.24 * s, 0.12 * s), C('#9a5236'), lw * 0.7); // landing flush with the bank
  for (let k = 0; k < 5; k++) { const w = (1.1 - k * 0.04) * s, yy = y + 0.02 * s + k * 0.1 * s;
    fs(g, g => g.rect(x - w / 2, yy, w, 0.1 * s), C(k % 2 ? '#a85a3a' : '#b8663e'), lw * 0.6);
    fs(g, g => g.rect(x - w / 2, yy + 0.07 * s, w, 0.03 * s), C('#6a3422'), 0);
    for (let b = 1; b < 7; b++) so(g, g => { g.moveTo(x - w / 2 + b * w / 7 + (k % 2) * w / 14, yy); g.lineTo(x - w / 2 + b * w / 7 + (k % 2) * w / 14, yy + 0.07 * s); }, lw * 0.25, 'rgba(60,30,20,0.5)'); }
  for (const sx of [-1, 1]) fs(g, g => { g.moveTo(x + sx * 0.62 * s, y - 0.1 * s); g.lineTo(x + sx * 0.72 * s, y + 0.5 * s); g.lineTo(x + sx * 0.55 * s, y + 0.5 * s); g.lineTo(x + sx * 0.5 * s, y - 0.1 * s); g.closePath(); }, C('#8a4a30'), lw * 0.6); // side walls
  const wt = g.createLinearGradient(0, y + 0.18 * s, 0, y + 0.55 * s); wt.addColorStop(0, T.dark ? 'rgba(15,25,45,0.0)' : 'rgba(60,95,80,0.0)'); wt.addColorStop(0.3, T.dark ? 'rgba(15,25,45,0.6)' : 'rgba(60,95,80,0.6)'); wt.addColorStop(1, T.dark ? 'rgba(15,25,45,0.9)' : 'rgba(60,95,80,0.9)');
  g.fillStyle = wt; g.fillRect(x - 0.8 * s, y + 0.18 * s, 1.6 * s, 0.4 * s);
  so(g, g => { g.moveTo(x - 0.6 * s, y + 0.25 * s); g.lineTo(x + 0.6 * s, y + 0.25 * s); }, lw * 0.5, 'rgba(255,255,245,0.5)'); // waterline glint
}
function bankTuft(g, x, y, s) { const R = rng(Math.round(x * 17)); for (let i = 0; i < 18; i++) { const px = x + (R() - 0.5) * 0.7 * s, h = (0.15 + R() * 0.3) * s; fs(g, g => { g.moveTo(px - 0.02, y); g.quadraticCurveTo(px, y - h * 0.6, px + (R() - 0.5) * 0.12, y - h); g.quadraticCurveTo(px + 0.01, y - h * 0.6, px + 0.02, y); g.closePath(); }, C(R() < 0.5 ? '#3a5a28' : '#5a7a3a'), 0.008); } }
// ---------------- life: ducks on the pond, egrets in the paddy, lantern ----------------
function duck(g, x, y, s, dir = 1) { g.save(); g.translate(x, y); g.scale(dir * s, s);
  so(g, g => g.ellipse(0, 0.02, 0.32, 0.05, 0, 0, TAU), 0.012, 'rgba(255,255,245,0.45)');
  fs(g, g => { g.moveTo(-0.2, 0); g.quadraticCurveTo(-0.22, -0.14, 0.02, -0.12); g.quadraticCurveTo(0.12, -0.12, 0.14, -0.06); g.lineTo(0.16, 0); g.closePath(); }, C('#f2eee4'), 0.014);
  fs(g, g => { g.moveTo(0.1, -0.08); g.quadraticCurveTo(0.1, -0.24, 0.18, -0.24); g.quadraticCurveTo(0.24, -0.22, 0.2, -0.16); g.quadraticCurveTo(0.16, -0.12, 0.15, -0.06); g.closePath(); }, C('#f2eee4'), 0.012);
  fs(g, g => { g.moveTo(0.22, -0.21); g.lineTo(0.3, -0.19); g.lineTo(0.22, -0.18); g.closePath(); }, C('#e89a30'), 0.006); g.fillStyle = '#111'; P(g, g => g.arc(0.19, -0.21, 0.01, 0, TAU)); g.fill();
  g.fillStyle = 'rgba(0,0,0,0.12)'; P(g, g => g.ellipse(-0.04, -0.06, 0.12, 0.04, 0, 0, TAU)); g.fill(); g.restore(); }
function egret(g, x, y, s) { so(g, g => { g.moveTo(x, y); g.lineTo(x - 0.02 * s, y + 0.18 * s); g.moveTo(x + 0.03 * s, y); g.lineTo(x + 0.04 * s, y + 0.18 * s); }, 0.006, '#222');
  fs(g, g => { g.moveTo(x - 0.12 * s, y - 0.02 * s); g.quadraticCurveTo(x, y + 0.04 * s, x + 0.1 * s, y - 0.04 * s); g.quadraticCurveTo(x + 0.08 * s, y - 0.14 * s, x - 0.12 * s, y - 0.02 * s); g.closePath(); }, C('#fbfaf4'), 0.008);
  so(g, g => { g.moveTo(x + 0.08 * s, y - 0.06 * s); g.quadraticCurveTo(x + 0.16 * s, y - 0.14 * s, x + 0.1 * s, y - 0.22 * s); }, 0.016 * s + 0.004, C('#fbfaf4')); so(g, g => { g.moveTo(x + 0.1 * s, y - 0.22 * s); g.lineTo(x + 0.18 * s, y - 0.21 * s); }, 0.008, '#d8a030'); }
function lantern(g, x, y, s) { so(g, g => { g.moveTo(x, y - 0.2 * s); g.lineTo(x, y - 0.32 * s); }, 0.01, '#222');
  fs(g, g => g.roundRect(x - 0.06 * s, y - 0.2 * s, 0.12 * s, 0.2 * s, 0.03 * s), T.dark ? '#ffd27a' : C('#c8b080'), 0.01); fs(g, g => g.rect(x - 0.08 * s, y - 0.03 * s, 0.16 * s, 0.05 * s), C('#8a2a1e'), 0.008);
  if (T.dark) { const gl = g.createRadialGradient(x, y - 0.1 * s, 0, x, y - 0.1 * s, 1.4 * s); gl.addColorStop(0, 'rgba(255,190,100,0.55)'); gl.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = gl; g.fillRect(x - 1.5 * s, y - 1.6 * s, 3 * s, 3 * s); } }
export const pathC = v => [0.9 + 3.6 * v + 0.6 * Math.sin(v * Math.PI), 9.6 - 3.6 * Math.pow(v, 0.85)], pathW = v => 1.25 * Math.pow(1 - v, 1.5) + 0.14;
// fisherman props (user 7 Dec 2026, step 6): jaal = cast net hung to dry from a bamboo pole (cone of mesh, lead-weight rim);
// khalui = bamboo fish basket, round belly + narrow neck + flared mouth, tied with a jute cord. Village fishermen keep both by the pond.
export function jaal(g, x, gy, s) { const lw = inkW(s) * 0.8, top = gy - 1.15 * s, w = 0.36 * s, rim = gy - 0.16 * s;
  so(g, g => { g.moveTo(x, gy); g.lineTo(x + 0.02 * s, top - 0.12 * s); }, lw * 2.4, C('#6a5430')); // bamboo pole
  for (let k = 1; k < 5; k++) so(g, g => { const y = gy - k * 0.27 * s; g.moveTo(x - 0.025 * s, y); g.lineTo(x + 0.03 * s, y); }, lw, C('#3a2a14'));
  const cone = g => { g.moveTo(x + 0.02 * s, top); g.bezierCurveTo(x - w * 0.5, top + 0.4 * s, x - w, rim - 0.2 * s, x - w, rim); g.quadraticCurveTo(x, rim + 0.08 * s, x + w, rim); g.bezierCurveTo(x + w, rim - 0.2 * s, x + w * 0.5, top + 0.4 * s, x + 0.02 * s, top); g.closePath(); };
  g.fillStyle = T.dark ? 'rgba(20,24,30,0.35)' : 'rgba(70,72,62,0.22)'; P(g, cone); g.fill();
  clipTo(g, cone, () => { const ink = T.dark ? 'rgba(150,160,170,0.45)' : 'rgba(40,40,32,0.55)';
    for (let i = -8; i <= 8; i++) so(g, g => { g.moveTo(x + 0.02 * s, top); g.quadraticCurveTo(x + i * w * 0.06, top + 0.5 * s, x + i * w / 8, rim + 0.05 * s); }, lw * 0.35, ink);
    for (let k = 1; k < 9; k++) { const t = k / 9, y = top + (rim - top) * t, hw = w * Math.pow(t, 0.7); so(g, g => { g.moveTo(x - hw, y); g.quadraticCurveTo(x, y + 0.05 * s * t, x + hw, y); }, lw * 0.35, ink); } });
  so(g, cone, lw * 0.6, C('#2a2620'));
  for (let i = 0; i <= 12; i++) { const t = i / 12, px = x - w + 2 * w * t, py = rim + Math.sin(t * Math.PI) * 0.04 * s; fs(g, g => g.ellipse(px, py, 0.016 * s, 0.022 * s, 0, 0, TAU), C('#4a4a50'), lw * 0.4); } // lead weights
}
export function khalui(g, x, gy, h) { const lw = inkW(h) * 0.9, w = h * 0.42;
  g.fillStyle = T.shadow; P(g, g => g.ellipse(x + 0.04 * h, gy, w * 1.1, 0.07 * h, 0, 0, TAU)); g.fill();
  const b = g => { g.moveTo(x - w * 0.34, gy - h * 0.98); g.quadraticCurveTo(x - w * 0.22, gy - h * 0.82, x - w * 0.26, gy - h * 0.72); g.bezierCurveTo(x - w * 1.05, gy - h * 0.6, x - w * 1.08, gy - h * 0.06, x - w * 0.5, gy);
    g.lineTo(x + w * 0.5, gy); g.bezierCurveTo(x + w * 1.08, gy - h * 0.06, x + w * 1.05, gy - h * 0.6, x + w * 0.26, gy - h * 0.72); g.quadraticCurveTo(x + w * 0.22, gy - h * 0.82, x + w * 0.34, gy - h * 0.98); g.closePath(); };
  fs(g, b, C('#b8955a'), lw);
  clipTo(g, b, () => { for (let i = -10; i <= 10; i++) { so(g, g => { g.moveTo(x + i * w * 0.18, gy); g.lineTo(x + i * w * 0.18 + h * 0.9, gy - h); }, lw * 0.35, 'rgba(70,45,15,0.5)'); so(g, g => { g.moveTo(x + i * w * 0.18, gy); g.lineTo(x + i * w * 0.18 - h * 0.9, gy - h); }, lw * 0.35, 'rgba(70,45,15,0.5)'); }
    g.fillStyle = 'rgba(60,35,10,0.28)'; P(g, g => g.ellipse(x + w * 0.7, gy - h * 0.35, w * 0.55, h * 0.5, 0, 0, TAU)); g.fill();
    for (const y of [0.72, 0.4]) so(g, g => { g.moveTo(x - w, gy - h * y); g.quadraticCurveTo(x, gy - h * (y - 0.05), x + w, gy - h * y); }, lw * 0.8, C('#7a5a2a')); });
  fs(g, g => g.ellipse(x, gy - h * 0.98, w * 0.34, h * 0.05, 0, 0, TAU), C('#5a3e1a'), lw * 0.8); // dark mouth
  so(g, g => { g.moveTo(x - w * 0.27, gy - h * 0.76); g.quadraticCurveTo(x - w * 1.2, gy - h * 1.15, x - w * 0.9, gy - h * 0.45); }, lw * 0.9, C('#8a6a3a')); // jute cord loop
}
function brickPath(g, R) { // herringbone-ish brick path from the viewer along the pond's left bank to the courtyard
  const c = pathC, w = pathW;
  const L = [], Rr = []; for (let i = 0; i <= 40; i++) { const v = i / 40, [x, y] = c(v); L.push([x - w(v), y]); Rr.push([x + w(v) * 0.85, y]); }
  const f = g => { g.moveTo(...L[0]); for (const p of L) g.lineTo(...p); for (let i = Rr.length - 1; i >= 0; i--) g.lineTo(...Rr[i]); g.closePath(); };
  fs(g, f, C('#9a5a3e'), 0.02);
  clipTo(g, f, () => { for (let i = 0; i < 70; i++) { const v = Math.pow(i / 70, 1.0), [x, y] = c(v), ww = w(v), bh = 0.025 + (1 - v) * 0.09, bw = bh * 2.2;
      for (let xx = x - ww - bw * (i % 2) * 0.5; xx < x + ww; xx += bw) fs(g, g => g.rect(xx, y - bh, bw * 0.94, bh * 0.85), C(mix('#b0603e', R() < 0.5 ? '#ffffff' : '#000000', R() * 0.2)), 0.003 + (1 - v) * 0.006); }
    g.fillStyle = 'rgba(40,60,20,0.12)'; for (let i = 0; i < 120; i++) { const v = R(), [x, y] = c(v); P(g, g => g.arc(x + (R() - 0.5) * w(v) * 1.6, y, 0.02 + (1 - v) * 0.04, 0, TAU)); g.fill(); } // moss
    if (!T.dark) { const lg = g.createLinearGradient(0, 6, 4, 9.6); lg.addColorStop(0, T.warm + '0.2)'); lg.addColorStop(1, 'rgba(0,0,0,0.1)'); g.fillStyle = lg; g.fillRect(0, 5, 8, 5); } });
}

// ---------------- near frame ----------------
function frame(g, R) {
  // big banana plant in the near-left corner, leaves crossing the top-left
  // near-left corner: the path enters here, so NO big plant (a leaf lying across the walkway reads wrong). Only low grass along the path edges.
  for (let i = 0; i < 60; i++) { const v = R() * 0.35, [px, py] = pathC(v), side = R() < 0.5 ? -1 : 1, x = px + side * (pathW(v) * (side < 0 ? 1 : 0.85) + 0.05 + R() * 0.5), h = (0.12 + R() * 0.3) * (1 - v * 1.5);
    if (x < -0.3) continue; fs(g, g => { g.moveTo(x - 0.03, py); g.quadraticCurveTo(x, py - h * 0.6, x + (R() - 0.5) * 0.15, py - h); g.quadraticCurveTo(x + 0.01, py - h * 0.6, x + 0.03, py); g.closePath(); }, C(R() < 0.5 ? '#3a5a28' : '#5a7a3a'), 0.008); }
  // kochu (taro) leaves + grass along the bottom right
  for (const [x, y, s] of [[13.2, 9.6, 1.1], [14.4, 9.5, 1.3], [15.6, 9.65, 1.0], [11.8, 9.7, 0.8]]) { so(g, g => { g.moveTo(x, y); g.quadraticCurveTo(x + 0.05, y - 0.5 * s, x + 0.1 * s, y - 0.85 * s); }, 0.035, C('#5a8a3a'));
    const cx = x + 0.1 * s, cy = y - 0.8 * s; const lf = g => { g.moveTo(cx, cy - 0.12 * s); g.bezierCurveTo(cx - 0.25 * s, cy - 0.5 * s, cx - 0.75 * s, cy - 0.2 * s, cx - 0.5 * s, cy + 0.25 * s); g.quadraticCurveTo(cx - 0.25 * s, cy + 0.55 * s, cx + 0.05 * s, cy + 0.75 * s); g.quadraticCurveTo(cx + 0.35 * s, cy + 0.5 * s, cx + 0.55 * s, cy + 0.2 * s); g.bezierCurveTo(cx + 0.75 * s, cy - 0.25 * s, cx + 0.25 * s, cy - 0.5 * s, cx, cy - 0.12 * s); g.closePath(); };
    fs(g, lf, C('#3e7a30'), 0.022); clipTo(g, lf, () => { g.fillStyle = C('#2e5e24'); g.fillRect(x + 0.1 * s, y - 2 * s, s, 2 * s); for (let k = 0; k < 7; k++) so(g, g => { g.moveTo(cx, cy - 0.05 * s); g.lineTo(cx + Math.cos(0.3 + k * 0.42) * 0.55 * s, cy - 0.05 * s + Math.sin(0.3 + k * 0.42) * 0.6 * s); }, 0.008, 'rgba(200,230,150,0.5)'); }); }
  for (let i = 0; i < 70; i++) { const x = 7 + R() * 9, h = 0.2 + R() * 0.5; fs(g, g => { g.moveTo(x - 0.03, 9.6); g.quadraticCurveTo(x, 9.6 - h * 0.6, x + (R() - 0.5) * 0.2, 9.6 - h); g.quadraticCurveTo(x + 0.01, 9.6 - h * 0.6, x + 0.03, 9.6); g.closePath(); }, C(R() < 0.5 ? '#3a5a28' : '#5a7a3a'), 0.008); }
}
function fireflies(g, R) { for (let i = 0; i < 40; i++) { const x = R() * 16, y = 4.6 + R() * 3.6, r = 0.08 + R() * 0.06; const gl = g.createRadialGradient(x, y, 0, x, y, r); gl.addColorStop(0, 'rgba(230,255,140,0.9)'); gl.addColorStop(1, 'rgba(230,255,140,0)'); g.fillStyle = gl; g.fillRect(x - r, y - r, r * 2, r * 2); } }
function smoke(g, x, y, s) { for (let i = 0; i < 9; i++) { const k = i / 8, px = x + k * 1.4 * s, py = y - k * 1.4 * s, r = (0.08 + k * 0.3) * s; const gr = g.createRadialGradient(px, py, 0, px, py, r); const a = 0.35 * (1 - k); gr.addColorStop(0, T.dark ? `rgba(120,130,160,${a})` : `rgba(240,236,230,${a})`); gr.addColorStop(1, 'rgba(240,236,230,0)'); g.fillStyle = gr; P(g, g => g.arc(px, py, r, 0, TAU)); g.fill(); } }

// ================= plate =================
export function drawBangla(g, o = {}) {
  T = TIMES[o.time || 'bikel']; g.lineJoin = g.lineCap = 'round';
  const R = rng(9);
  sky(g);
  farLine(g, R);
  courtyard(g, R);
  // far bank, back to front
  bigTree(g, 12.9, 5.45, 1.1, 0.25, 4);
  bigTree(g, 4.6, 5.3, 1.0, 0.3, 14); bigTree(g, 15.6, 5.5, 0.8, 0.3, 15);
  shrub(g, 1.2, 5.9, 2.2, 0.8, 0.1, 31); shrub(g, 15.0, 5.95, 2.6, 0.8, 0.1, 32); shrub(g, 11.4, 5.75, 1.0, 0.6, 0.2, 33);
  bamboo(g, 1.4, 5.85, 1.0, 0.1, 3);
  tileHouse(g, 10.2, 5.62, 2.1, 1.0, 0.9, 0.5, { seed: 2, fade: 0.2, lit: T.dark });
  palui(g, 8.7, 5.95, 0.72, 0.1);
  g.fillStyle = T.shadow; P(g, g => { g.moveTo(3.3, 6.05); g.lineTo(7.4, 6.05); g.lineTo(8.3, 6.3); g.lineTo(4.2, 6.3); g.closePath(); }); g.fill(); // hut shadow to the right
  chalaHut(g, 3.3, 6.05, 3.4, 1.5, 1.3, 0.85, { seed: 7, lit: T.dark, open: o.open });
  if (!T.dark && !o.live) smoke(g, 6.4, 3.5, 0.7); /* live: ambient.js puffs it instead */
  if (o.fisher !== false) { jaal(g, 8.15, 6.12, 0.62); khalui(g, 6.35, 6.24, 0.3); } // fisherman's net + basket by the hut (reflect in the pond)
  tulsiMancha(g, 7.6, 6.15, 0.55); lantern(g, 5.55, 5.3, 0.9); o.mark?.('door'); // after the wall lantern: its night GLOW is light, not an obstruction
  for (const [x, y] of [[13.3, 5.25], [13.75, 5.2], [9.35, 5.3]]) egret(g, x, y, 0.5);
  clothes(g, 12.0, 13.6, 5.0, 0.5);
  cow(g, 9.9, 6.2, 0.5, -1);
  banana(g, 15.4, 6.4, 0.9, 0.05, 5, -1);
  banana(g, 2.7, 6.3, 0.75, 0.05, 8, -1); mocha(g, 2.72, 5.62, 0.55, 0.05);
  // the pond reflects everything drawn so far
  shrub(g, 12.6, 6.32, 2.4, 0.7, 0.05, 34); shrub(g, 8.4, 6.33, 1.1, 0.6, 0.05, 35); // greenery on the far bank (reflects too)
  pond(g, R);
  ghat(g, 5.45, 6.3, 0.75); o.mark?.('ghat');
  if (!o.live) for (const [x, y, s, d] of [[9.6, 7.3, 0.55, -1], [10.3, 7.45, 0.6, -1], [11.0, 7.25, 0.5, 1], [8.9, 7.6, 0.62, -1]]) duck(g, x, y, s, d); /* live: swimming ducks */
  // coconut leaning out over the water from the right bank (drawn after the pond so it stands in front of its reflection)
  coconut(g, 15.95, 8.95, 11.6, 2.6, 1.2, 0, 11); bankTuft(g, 15.95, 8.97, 1.0);
  brickPath(g, R); o.mark?.('walkway');
  if (!o.live) banana(g, 2.45, 7.4, 1.0, 0, 13, -1); /* live: its own swaying layer */ // left of the path, leaves fall onto the grass, not the bricks
  frame(g, R);
  o.mark?.('end'); // keep-clear QC compares here, before light/vignette/fireflies
  if (T.dark) fireflies(g, R);
  light(g);
}
function light(g) {
  if (!T.dark) { const gl = g.createRadialGradient(T.sunX, T.sunY, 0.5, T.sunX, T.sunY, 13); gl.addColorStop(0, T.warm + '0.16)'); gl.addColorStop(1, T.warm + '0)'); g.fillStyle = gl; g.fillRect(-2, -2, 20, 13); }
  const vg = g.createRadialGradient(8, 4.8, 5, 8, 4.8, 10.5); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, T.dark ? 'rgba(0,0,10,0.55)' : 'rgba(30,20,10,0.3)'); g.fillStyle = vg; g.fillRect(-2, -2, 20, 13);
}
// LIVE PARTS (user 8 Dec 2026: "background me duck and all kuch running nahi he"): what drawBangla({ live: true }) leaves out, drawn alone so
// ambient.js can move it. Plate coordinates; 'banana' gets the plate's own light + vignette (source-atop) so it does not look pasted on.
export function drawBanglaPart(g, part, o = {}) {
  T = TIMES[o.time || 'bikel']; g.lineJoin = g.lineCap = 'round';
  if (part === 'banana') { banana(g, 2.45, 7.4, 1.0, 0, 13, -1); g.save(); g.globalCompositeOperation = 'source-atop'; light(g); g.restore(); }
  if (part === 'duck') duck(g, o.x ?? 0, o.y ?? 0, o.s ?? 1, o.dir ?? 1);
}
export const BANGLA_LIVE = { banana: { x: 2.45, y: 7.4, box: [-1, 3, 6, 9] }, smoke: { x: 6.4, y: 3.5, s: 0.7 },
  ducks: [{ x: 7.6, y: 7.05, s: 0.6, A: 0.9, P: 34, ph: 0.3 }, { x: 8.5, y: 7.55, s: 0.62, A: 1.0, P: 40, ph: 2.2 }, { x: 10.4, y: 7.35, s: 0.56, A: 1.1, P: 30, ph: 4.0 }, { x: 11.6, y: 7.2, s: 0.5, A: 1.2, P: 44, ph: 1.0 }],
  sky: [3.6, 4.4], dark: () => !!T.dark };

// ---------------- stage: where people may stand + how tall they are ----------------
// personH(y): adult height (plate units) for feet at ground y. Calibrated on the hero hut: an adult at the door (y 6.05) ~ 1.0.
export const BANGLA_STAGE = {
  horizon: HZ,
  personH: y => 0.95 * (y - HZ),
  ground: g => { g.moveTo(-0.5, HZ + 0.35); g.lineTo(16.5, HZ + 0.4); g.lineTo(16.5, 9.6); g.lineTo(-0.5, 9.6); g.closePath(); },
  water: pondShape,
  // camera framings (cx, cy = view centre, zoom 1 = whole plate). medium/close are where dialogue happens.
  shots: { wide: { cx: 8, cy: 4.5, zoom: 1 }, medium: { cx: 4.9, cy: 6.27, zoom: 1.65 }, aangan: { cx: 4.7, cy: 5.65, zoom: 2.75 } },
  path: pathC,
  // KEEP-CLEAR zones: nothing may be painted on these after they are laid (see stage.js clearZoneQC)
  clear: {
    walkway: g => { for (let i = 0; i <= 40; i++) { const v = i / 40, [x, y] = pathC(v); i ? g.lineTo(x - pathW(v) * 0.9, y) : g.moveTo(x - pathW(v) * 0.9, y); } for (let i = 40; i >= 0; i--) { const v = i / 40, [x, y] = pathC(v); g.lineTo(x + pathW(v) * 0.75, y); } g.closePath(); },
    door: g => g.rect(3.3 + 3.4 * 0.42 + 0.03, 6.05 - 1.5 * 0.62 + 0.03, 3.4 * 0.17 - 0.06, 1.5 * 0.62 - 0.06),
    ghat: g => g.rect(5.45 - 0.42, 6.3 - 0.06, 0.84, 0.36),
  },
};
