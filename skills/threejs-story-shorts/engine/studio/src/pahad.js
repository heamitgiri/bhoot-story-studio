// Garhwal hill village, drawn as PARALLAX LAYERS (each layer its own canvas, LW units wide x 9 high).
// Layers far -> near: sky, peaks, ridges (forest + terraces), village (koti-banal stone-and-timber houses), ground (aangan, path), fg (grass/rocks).
// A shot moves each layer at its own speed, so a camera move shows depth instead of sliding one flat picture.
import { fillStroke, strokeOnly, clipTo, hatch as hatchRaw, K } from './bust.js';
import { TAU, rng } from './lib.js';
import { tibari, tulsi, lootha, mandir, pole, wires, cow, clothesLine, gagar, terrace, buransh, okhal, kandi, pula } from './gaon.js';

export const LW = 24; // layer width in plate units (wider than the 16-unit frame so the camera can travel)
let L = 0.022;
const P = (g, f) => { g.beginPath(); f(g); };
const fs = (g, f, fill, lw = L) => fillStroke(g, f, fill, lw);
const so = (g, f, lw = L, ink = K) => strokeOnly(g, f, lw, ink);
const hatch = (g, box, o) => clipTo(g, gg => gg.rect(...box), () => hatchRaw(g, box, o));
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const TIME = {
  day:   { skyT: '#8db3d6', skyB: '#f1e2c8', haze: '#dfe6ea', light: 1 },
  dusk:  { skyT: '#3e4f7a', skyB: '#f0a46c', haze: '#c9a08a', light: 0.8 },
  night: { skyT: '#0c1426', skyB: '#26385a', haze: '#2a3a58', light: 0.35 },
};

// ---------- sky ----------
export function sky(g, o = {}) {
  const T = TIME[o.time || 'day'];
  const gr = g.createLinearGradient(0, 0, 0, 6.5); gr.addColorStop(0, T.skyT); gr.addColorStop(1, T.skyB); g.fillStyle = gr; g.fillRect(0, 0, LW, 9);
  if (o.time === 'night') { const R = rng(5); for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,250,235,${0.3 + R() * 0.6})`; P(g, g => g.arc(R() * LW, R() * 5, 0.01 + R() * 0.02, 0, TAU)); g.fill(); }
    const mx = o.moonX ?? 17, my = o.moonY ?? 1.4; const gl = g.createRadialGradient(mx, my, 0.2, mx, my, 2.4); gl.addColorStop(0, 'rgba(220,230,255,0.45)'); gl.addColorStop(1, 'rgba(220,230,255,0)'); g.fillStyle = gl; g.fillRect(mx - 3, my - 3, 6, 6);
    fs(g, g => g.arc(mx, my, 0.42, 0, TAU), '#f4f0e0', 0.012); }
  else { const R = rng(9), dusk = o.time === 'dusk';
    // long flat cloud streaks (hill sky), not round cartoon puffs: each = a few overlapping thin lens shapes, lit top, grey belly
    for (let i = 0; i < 5; i++) { const cx = 1 + i * 5.2 + R() * 2.5, cy = 0.8 + R() * 1.9, w = 2.2 + R() * 2.6;
      for (let k = 0; k < 4; k++) { const x = cx + (R() - 0.5) * w * 0.7, y = cy + k * 0.09 + (R() - 0.5) * 0.08, ww = w * (0.45 + R() * 0.4), hh = 0.07 + R() * 0.09;
        const lens = g => { g.moveTo(x - ww, y); g.bezierCurveTo(x - ww * 0.4, y - hh * 2.2, x + ww * 0.4, y - hh * 2.2, x + ww, y); g.bezierCurveTo(x + ww * 0.4, y + hh * 0.5, x - ww * 0.4, y + hh * 0.5, x - ww, y); g.closePath(); };
        P(g, lens); g.fillStyle = dusk ? 'rgba(248,206,176,0.85)' : 'rgba(252,252,250,0.82)'; g.fill();
        clipTo(g, lens, () => { g.fillStyle = dusk ? 'rgba(150,100,120,0.3)' : 'rgba(150,165,190,0.32)'; g.fillRect(x - ww, y - hh * 0.2, ww * 2, hh * 2); }); } }
    // two cheel (kites) circling
    for (const [bx, by, bs] of [[6.2, 1.5, 0.16], [7.0, 1.8, 0.12], [18.5, 1.2, 0.14]]) so(g, g => { g.moveTo(bx - bs, by - bs * 0.15); g.quadraticCurveTo(bx - bs * 0.5, by - bs * 0.45, bx, by); g.quadraticCurveTo(bx + bs * 0.5, by - bs * 0.45, bx + bs, by - bs * 0.15); }, 0.016, 'rgba(40,40,50,0.7)'); }
}

// ---------- snow peaks: two ranges of massifs (shoulders + sub-peaks), snow only on the upper part, rock and haze below ----------
function range(g, R, base, hmax, step, cols, o) {
  const pts = []; let x = -1.5;
  while (x < LW + 2) { const H = hmax * (0.62 + R() * 0.38), w = 5.2 + R() * 3.6; // broad Himalayan massifs, not a row of teeth // one massif = shoulder, sub-peak, summit, sub-peak, shoulder
    const k = [[0, 0.15], [0.2, 0.45 + R() * 0.1], [0.32, 0.38], [0.48, 1], [0.6, 0.62], [0.72, 0.7 + R() * 0.1], [0.86, 0.35], [1, 0.12]];
    for (const [fx, fh] of k) pts.push([x + fx * w, base - fh * H - R() * 0.12]); x += w * (0.75 + R() * 0.2); }
  for (let it = 0; it < 3; it++) { const nx = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], d = Math.hypot(bx - ax, by - ay);
    nx.push([(ax + bx) / 2 + (R() - 0.5) * d * 0.18, (ay + by) / 2 + (R() - 0.45) * d * 0.22], pts[i]); } pts.splice(0, pts.length, ...nx); } // rocky, uneven Himalayan crest
  const prof = g => { g.moveTo(-2, 8); for (const p of pts) g.lineTo(...p); g.lineTo(LW + 2, 8); g.closePath(); };
  fs(g, prof, cols.rock, 0.013);
  clipTo(g, prof, () => {
    // snow cap: follows the profile down by a ragged amount (thicker on the summits)
    const snow = g => { g.moveTo(-2, 0); for (const [px, py] of pts) g.lineTo(px, py); for (let k = pts.length - 1; k >= 0; k--) { const [px, py] = pts[k]; const depth = Math.max(0.12, (base - py) * (0.42 + 0.18 * Math.sin(k * 2.7))); g.lineTo(px + 0.08 * Math.sin(k * 5.1), py + depth); } g.closePath(); };
    P(g, snow); g.fillStyle = cols.snow; g.fill();
    for (let k = 1; k < pts.length - 1; k++) { const [px, py] = pts[k], [nx, ny] = pts[k + 1]; if (ny <= py) continue; // light from the left: faces that go DOWN to the right are in shade
      g.fillStyle = cols.shade; P(g, g => { g.moveTo(px, py); g.lineTo(nx, ny); g.lineTo(nx - 0.15, 8); g.lineTo(px - 0.05, 8); g.closePath(); }); g.fill();
      hatch(g, [px - 0.1, py, nx - px + 0.2, 8 - py], { angle: Math.PI / 2, gap: 0.055, col: 'rgba(40,50,80,0.16)', lw: 0.008 }); }
    for (let k = 0; k < pts.length * 2; k++) { const [px, py] = pts[Math.floor(k / 2)]; const sx = px + (R() - 0.5) * 0.8, sy = py + 0.25 + R() * 0.8; so(g, g => { g.moveTo(sx, sy); g.lineTo(sx + 0.06 + R() * 0.1, sy + 0.25 + R() * 0.35); }, 0.011, cols.streak); } // gullies
    const hz = g.createLinearGradient(0, base - hmax * 0.35, 0, base + 0.3); hz.addColorStop(0, 'rgba(0,0,0,0)'); hz.addColorStop(1, o.haze); g.fillStyle = hz; g.fillRect(-2, base - hmax, LW + 4, hmax + 3); });
}
export function peaks(g, o = {}) {
  const T = TIME[o.time || 'day'], R = rng(21), n = o.time === 'night', d = o.time === 'dusk';
  range(g, R, 3.85, 2.5, 0, { rock: n ? '#3a4868' : d ? '#8a7a94' : '#9eb0c4', snow: n ? '#9aaccc' : d ? '#f6d4c0' : '#f2f5f8', shade: n ? '#56688e' : d ? '#a690b0' : '#c2d0de', streak: 'rgba(70,85,115,0.3)' }, { haze: T.haze });
  range(g, R, 4.25, 1.2, 0, { rock: n ? '#2c3a54' : d ? '#6e6478' : '#7f93a8', snow: n ? '#8496b8' : d ? '#e8c2b0' : '#e2e9ef', shade: n ? '#44547a' : d ? '#8a7896' : '#a8b8ca', streak: 'rgba(50,60,90,0.35)' }, { haze: T.haze });
}

// ---------- forest ridges + terraced fields ----------
function deodar(g, x, y, h, col, colD) { // layered cedar: tiers of drooping boughs, ink outline, dark side
  const w = h * 0.34;
  const t = g => { g.moveTo(x, y - h); for (let i = 0; i < 4; i++) { const yy = y - h + (h * (i + 1)) / 4.3, ww = w * (0.35 + i * 0.22); g.quadraticCurveTo(x + ww * 0.5, yy - h * 0.08, x + ww, yy); g.lineTo(x + ww * 0.55, yy - h * 0.03); }
    g.lineTo(x + 0.04, y); g.lineTo(x - 0.04, y);
    for (let i = 3; i >= 0; i--) { const yy = y - h + (h * (i + 1)) / 4.3, ww = w * (0.35 + i * 0.22); g.lineTo(x - ww * 0.55, yy - h * 0.03); g.lineTo(x - ww, yy); g.quadraticCurveTo(x - ww * 0.5, yy - h * 0.08, x, y - h + (h * i) / 4.3); } g.closePath(); };
  fs(g, t, col, L * 0.7); clipTo(g, t, () => { g.fillStyle = colD; g.fillRect(x, y - h, w, h); });
}
export function ridges(g, o = {}) {
  const T = TIME[o.time || 'day'], R = rng(33), night = o.time === 'night';
  const far = night ? '#24324a' : '#7e9a8c', farD = night ? '#1a2638' : '#6a8578', near = night ? '#1c2a34' : '#5d7c58', nearD = night ? '#141e26' : '#4a6646';
  // far ridge with a fringe of tiny cedars
  const r1 = g => { g.moveTo(-1, 9); g.lineTo(-1, 4.1); for (let x = -1; x <= LW + 1; x += 0.5) g.lineTo(x, 3.95 - Math.sin(x * 0.35) * 0.45 - Math.sin(x * 0.9 + 1) * 0.15); g.lineTo(LW + 1, 9); g.closePath(); };
  fs(g, r1, far, 0.012);
  clipTo(g, r1, () => { for (let x = -0.5; x < LW + 0.5; x += 0.22 + R() * 0.2) { const y = 4.0 - Math.sin(x * 0.35) * 0.45 - Math.sin(x * 0.9 + 1) * 0.15 + 0.15; deodar(g, x, y + R() * 0.25, 0.35 + R() * 0.25, farD, mix(farD, '#000000', 0.2)); } });
  // kohra: a band of valley mist lying on the far ridge's foot
  for (let k = 0; k < 3; k++) { const my = 4.25 + k * 0.18, gr = g.createLinearGradient(0, my - 0.35, 0, my + 0.35);
    const c = night ? '60,75,105' : '236,240,242'; gr.addColorStop(0, `rgba(${c},0)`); gr.addColorStop(0.5, `rgba(${c},${0.5 - k * 0.12})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; P(g, g => { g.moveTo(-1, my - 0.35); for (let x = -1; x <= LW + 1; x += 0.5) g.lineTo(x, my - 0.3 + Math.sin(x * 0.5 + k * 2) * 0.12); g.lineTo(LW + 1, my + 0.4); g.lineTo(-1, my + 0.4); g.closePath(); }); g.fill(); }
  // near hillside: terraces (curved steps, alternating crop colours, stone risers) + cedar clumps
  const hy = x => 4.45 - Math.sin(x * 0.22 + 0.6) * 0.55;
  const r2 = g => { g.moveTo(-1, 9); g.lineTo(-1, hy(-1)); for (let x = -1; x <= LW + 1; x += 0.4) g.lineTo(x, hy(x)); g.lineTo(LW + 1, 9); g.closePath(); };
  fs(g, r2, near, L * 0.8);
  clipTo(g, r2, () => {
    const crops = night ? ['#26363a', '#2c3c34', '#30382c'] : ['#9aa85a', '#c4a24e', '#7e9a4a', '#b8b064'];
    for (let k = 0; k < 15; k++) { const off = 0.22 + k * 0.3;
      const band = g => { g.moveTo(-1, 9); for (let x = -1; x <= LW + 1; x += 0.4) g.lineTo(x, hy(x) + off + Math.sin(x * 0.7 + k) * 0.05); g.lineTo(LW + 1, 9); g.closePath(); };
      P(g, band); g.fillStyle = crops[k % crops.length]; g.fill();
      so(g, g => { for (let x = -1; x <= LW + 1; x += 0.4) { const y = hy(x) + off + Math.sin(x * 0.7 + k) * 0.05; x === -1 ? g.moveTo(x, y) : g.lineTo(x, y); } }, 0.016, night ? 'rgba(0,0,0,0.5)' : 'rgba(70,60,40,0.7)');
      so(g, g => { for (let x = -1; x <= LW + 1; x += 0.4) { const y = hy(x) + off + 0.04 + Math.sin(x * 0.7 + k) * 0.05; x === -1 ? g.moveTo(x, y) : g.lineTo(x, y); } }, 0.03, night ? 'rgba(0,0,0,0.25)' : 'rgba(150,135,110,0.55)'); } // stone riser
    for (const [cx, n] of [[2.5, 7], [9.5, 5], [19.5, 8]]) for (let i = 0; i < n; i++) { const x = cx + (R() - 0.5) * 2.4; deodar(g, x, hy(x) + 0.4 + R() * 0.6, 0.9 + R() * 0.6, nearD, mix(nearD, '#000000', 0.25)); }
    const hz = g.createLinearGradient(0, 4.2, 0, 6.5); hz.addColorStop(0, night ? 'rgba(20,30,50,0.35)' : 'rgba(220,228,232,0.35)'); hz.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = hz; g.fillRect(-1, 4.2, LW + 2, 2.3); });
}

// ---------- Garhwali koti-banal house: alternating courses of stone and timber, slate roof, carved door, wooden chhajja ----------
export function house(g, x, gy, w, h, o = {}) {
  const R = rng(o.seed || 3), night = o.time === 'night';
  const stone = night ? '#4a4c58' : '#b5a68e', stoneD = night ? '#363844' : '#93856e', wood = night ? '#2c2018' : '#6a4426', woodD = night ? '#1e160f' : '#4a2e18';
  const slate = night ? '#3a3e48' : '#6d7278', slateD = night ? '#2a2e36' : '#53585e';
  const roofH = h * 0.3, wallTop = gy - h + roofH, sideW = 0;
  // front wall: stone with timber bands (koti banal)
  const front = g => g.rect(x, wallTop, w, gy - wallTop);
  fs(g, front, stone);
  clipTo(g, front, () => {
    for (let y = wallTop; y < gy; y += 0.19) { let xx = x - R() * 0.3; while (xx < x + w) { const sw = 0.25 + R() * 0.3; // irregular dressed stones, each a little different
      g.fillStyle = mix(stone, R() < 0.5 ? '#ffffff' : '#000000', R() * 0.12); g.fillRect(xx + 0.015, y + 0.015, sw - 0.03, 0.16);
      so(g, g => g.rect(xx + 0.015, y + 0.015, sw - 0.03, 0.16), 0.008, 'rgba(60,45,30,0.45)'); xx += sw; } }
    const bands = o.bands ?? 3; for (let i = 1; i <= bands; i++) { const by = wallTop + ((gy - wallTop) * i) / (bands + 1); // timber courses with peg dots
      fs(g, g => g.rect(x - 0.05, by - 0.07, w + 0.1, 0.14), wood, L * 0.7); for (let px = x + 0.2; px < x + w; px += 0.45) { g.fillStyle = woodD; P(g, g => g.arc(px, by, 0.018, 0, TAU)); g.fill(); } }
    g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(x + w * 0.75, wallTop, w * 0.25, gy - wallTop); });
  // carved door (ground floor) with a lintel and a small toran of leaves
  const dw = w * 0.22, dh = (gy - wallTop) * 0.45, dx = x + w * (o.doorAt ?? 0.38);
  fs(g, g => g.rect(dx - 0.08, gy - dh - 0.12, dw + 0.16, dh + 0.12), wood);
  const door = g => { g.moveTo(dx, gy); g.lineTo(dx, gy - dh + 0.12); g.quadraticCurveTo(dx + dw / 2, gy - dh - 0.05, dx + dw, gy - dh + 0.12); g.lineTo(dx + dw, gy); g.closePath(); };
  fs(g, door, o.open ? '#1a120c' : woodD);
  if (!o.open) clipTo(g, door, () => { so(g, g => { g.moveTo(dx + dw / 2, gy); g.lineTo(dx + dw / 2, gy - dh); }, L * 0.6); for (let k = 0; k < 3; k++) for (const s of [0.25, 0.75]) so(g, g => g.rect(dx + dw * s - 0.07, gy - dh * (0.25 + k * 0.25) - 0.05, 0.14, 0.12), 0.008, 'rgba(255,220,170,0.25)'); });
  for (let k = 0; k < 7; k++) { const lx = dx - 0.02 + (k * (dw + 0.04)) / 6; fs(g, g => { g.moveTo(lx, gy - dh - 0.1); g.quadraticCurveTo(lx + 0.05, gy - dh + 0.02, lx, gy - dh + 0.08); g.quadraticCurveTo(lx - 0.05, gy - dh + 0.02, lx, gy - dh - 0.1); }, night ? '#2a3a20' : '#5a8a3a', 0.008); }
  // small lattice windows
  for (const wxp of o.windows ?? [0.12, 0.72]) { const wx0 = x + w * wxp, wy0 = wallTop + (gy - wallTop) * 0.52;
    fs(g, g => g.rect(wx0 - 0.04, wy0 - 0.04, 0.38, 0.4), wood); const win = g => g.rect(wx0, wy0, 0.3, 0.32);
    fs(g, win, o.lit ? '#f0b860' : '#1c140e', L * 0.6); clipTo(g, win, () => { for (let k = 1; k < 4; k++) { so(g, g => { g.moveTo(wx0 + k * 0.075, wy0); g.lineTo(wx0 + k * 0.075, wy0 + 0.32); }, 0.012, wood); so(g, g => { g.moveTo(wx0, wy0 + k * 0.08); g.lineTo(wx0 + 0.3, wy0 + k * 0.08); }, 0.012, wood); } }); }
  // upper-floor wooden chhajja (balcony) with turned balusters
  if (o.balcony !== false) { const by = wallTop + (gy - wallTop) * 0.34;
    fs(g, g => g.rect(x - 0.15, by, w + 0.3, 0.1), wood); fs(g, g => g.rect(x - 0.15, by - 0.42, w + 0.3, 0.06), wood);
    for (let bx = x - 0.08; bx < x + w + 0.15; bx += 0.16) fs(g, g => { g.moveTo(bx - 0.025, by); g.quadraticCurveTo(bx - 0.05, by - 0.2, bx - 0.02, by - 0.36); g.lineTo(bx + 0.02, by - 0.36); g.quadraticCurveTo(bx + 0.05, by - 0.2, bx + 0.025, by); g.closePath(); }, woodD, 0.008);
    g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x, by + 0.1, w, 0.12); }
  // slate roof seen from the front: one sloping plane (eave below, ridge above), overhanging both ends, rows of grey slabs, dark eave shadow on the wall
  const ov = 0.32, ridgeY = gy - h, eave = wallTop + 0.06;
  const roof = g => { g.moveTo(x - ov, eave); g.lineTo(x - ov * 0.4, ridgeY); g.lineTo(x + w + ov * 0.4, ridgeY); g.lineTo(x + w + ov, eave); g.lineTo(x + w + ov, eave + 0.1); g.lineTo(x - ov, eave + 0.1); g.closePath(); };
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, eave + 0.1, w, 0.16); // eave shadow
  fs(g, roof, slate);
  clipTo(g, roof, () => { const rows = 7; for (let r = 1; r <= rows; r++) { const y = ridgeY + ((eave - ridgeY) * r) / rows; let xx = x - ov - R() * 0.2;
      while (xx < x + w + ov) { const sw = 0.2 + R() * 0.18; fs(g, g => { g.moveTo(xx, y - 0.02); g.quadraticCurveTo(xx + sw / 2, y + 0.06, xx + sw, y - 0.02); }, mix(slate, R() < 0.5 ? '#ffffff' : '#000000', R() * 0.12), 0.008); xx += sw; } }
    g.fillStyle = 'rgba(0,0,0,0.18)'; P(g, g => { g.moveTo(x + w * 0.7, ridgeY); g.lineTo(x + w + ov * 0.4, ridgeY); g.lineTo(x + w + ov, eave + 0.1); g.lineTo(x + w * 0.62, eave + 0.1); g.closePath(); }); g.fill(); });
  fs(g, g => g.rect(x - ov * 0.45, ridgeY - 0.07, w + ov * 0.9, 0.09), slateD, L * 0.7); // ridge slabs
  if (o.maize !== false) for (let k = 0; k < 6; k++) { const mx = x + 0.2 + k * 0.14, my = wallTop + 0.22; so(g, g => { g.moveTo(mx, wallTop + 0.18); g.lineTo(mx, my); }, 0.008, '#3a2a18');
    fs(g, g => g.ellipse(mx, my + 0.13, 0.045, 0.12, 0, 0, TAU), night ? '#6a5420' : '#e2a630', 0.008); }
  // contact shadow at the base
  const sh = g.createLinearGradient(0, gy - 0.05, 0, gy + 0.3); sh.addColorStop(0, 'rgba(0,0,0,0.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(x - 0.3, gy - 0.02, w + 0.6, 0.3);
}
export function village(g, o = {}) {
  const t = o.time || 'day', lit = t !== 'day', night = t === 'night', T = o.t || 0;
  // the village climbs the slope in seedhi khet: upper terraces (sarson / gehun / mandua) with far houses and the mandir on them
  terrace(g, -1.5, 7.2, 5.05, 0.32, { crop: 'sarson', seed: 2, night }); terrace(g, 9.0, 16.0, 4.85, 0.3, { crop: 'sarson', seed: 5, night });
  terrace(g, 10.6, 25.5, 5.25, 0.3, { crop: 'gehun', seed: 3, night });
  terrace(g, 6.6, 11.2, 5.5, 0.28, { crop: 'mandua', seed: 6, night });
  for (const [x, y] of [[0.4, 5.12], [22.6, 5.3]]) for (let i = 0; i < 3; i++) deodar(g, x + i * 0.45, y + (i % 2) * 0.06, 1.3 + (i % 2) * 0.4, night ? '#16241e' : '#3f5e3c', night ? '#0e1a14' : '#2e4a2c');
  mandir(g, 4.2, 5.12, 0.75, night, T);
  for (const [x, y, w, sd] of [[5.15, 5.12, 1.15, 21], [12.9, 4.92, 1.1, 22], [19.0, 5.32, 0.95, 23], [6.6, 5.56, 1.0, 25]]) {
    g.save(); g.globalAlpha = 0.72; tibari(g, x, y, w, w * 0.9, { time: t, seed: sd, stair: false, bays: 3, maize: false, quilt: false, windows: [0.06], doors: [0.3], lit }); g.restore(); }
  g.save(); g.globalAlpha = 0.8; lootha(g, 7.85, 5.56, 1.1, night); lootha(g, 15.4, 5.32, 1.1, night); g.restore();
  // middle terraces: the neighbours' houses stand on their own pusta walls, one step above the path
  terrace(g, -1.5, 4.0, 6.05, 0.5, { crop: 'parti', seed: 8, night, depth: 0.12 });
  terrace(g, 15.4, 19.2, 5.92, 0.55, { crop: 'parti', seed: 9, night, depth: 0.12 });
  terrace(g, 19.2, 25.5, 6.08, 0.5, { crop: 'parti', seed: 10, night, depth: 0.12 });
  tibari(g, 0.3, 6.14, 3.0, 2.7, { time: t, seed: 4, stair: false, lime: '#e8dcc4', paint: '#4a7a5a', dish: true, lit });
  tibari(g, 16.0, 6.01, 2.4, 2.2, { time: t, seed: 9, stair: false, bays: 3, windows: [0.82], lit, lime: '#efe8d8', geru: '#9a4e34' });
  tibari(g, 20.1, 6.17, 3.2, 2.9, { time: t, seed: 12, stair: false, paint: '#7a3a5a', windows: [0.06], lit: false, smoke: !night });
  buransh(g, 14.75, 6.75, 2.4, night, 4); // red-flowered rhododendron between Aama's house and the lootha
  lootha(g, 15.7, 6.9, 1.9, night);
  if (o.aamaHouse !== false) tibari(g, o.hx ?? 8.4, 7.05, 4.6, 4.0, { time: t, seed: 7, stair: 'left', open: o.open, smoke: !night, lit });
  clothesLine(g, 4.6, 7.0, 5.95, night, T); // saree + dhoti + kurta drying in front of the left terrace
  const p1 = pole(g, 3.9, 7.0, 3.4, night), p2 = pole(g, 13.6, 6.95, 3.4, night), p3 = pole(g, 23.6, 6.95, 3.4, night);
  wires(g, [[-1, 3.7], [-1, 3.7], [-1, 3.7]], p1, 0.3); wires(g, p1, p2, 0.55); wires(g, p2, p3, 0.5);
}

// ---------- ground: slate aangan, stone path, dry-stone wall, grass, firewood ----------
export function ground(g, o = {}) {
  const R = rng(55), night = o.time === 'night', N = c => night ? mix(c, '#1a2440', 0.68) : c;
  const mitti = N('#b8946a'), mittiD = N('#9a7852'), path = N('#a0805a'), hx = o.hx ?? 8.4;
  const gnd = g => { g.moveTo(-1, 9.6); g.lineTo(-1, 6.45); g.quadraticCurveTo(LW / 2, 6.3, LW + 1, 6.5); g.lineTo(LW + 1, 9.6); g.closePath(); };
  fs(g, gnd, mitti, 0.012); // gobar-mitti leeped earth, not a lawn
  clipTo(g, gnd, () => {
    for (let i = 0; i < 260; i++) { const x = R() * LW, y = 6.45 + R() * 1.0; fs(g, g => g.ellipse(x, y, 0.02 + R() * 0.05, 0.012 + R() * 0.02, 0, 0, TAU), mix(mitti, R() < 0.5 ? '#ffffff' : '#000000', 0.08 + R() * 0.1), 0.004); }
    for (let k = 0; k < 6; k++) { const y = 6.55 + k * 0.14; so(g, g => { g.moveTo(-1, y); for (let x = -1; x <= LW + 1; x += 0.6) g.lineTo(x, y + Math.sin(x * 1.3 + k) * 0.03); }, 0.012, 'rgba(110,80,50,0.18)'); } // broom/leep strokes
    // patal: the slate-slab aangan in front of Aama's house
    const ang = g => g.roundRect(hx - 0.6, 6.42, 5.9, 0.95, 0.2);
    fs(g, ang, N('#8e9096'), 0.012);
    clipTo(g, ang, () => { for (let r = 0; r < 4; r++) { let xx = hx - 0.8 + R() * 0.2; const y = 6.42 + r * 0.24; while (xx < hx + 5.4) { const sw = 0.45 + R() * 0.45;
      fs(g, g => { g.moveTo(xx + 0.02, y + 0.02); g.lineTo(xx + sw - 0.03, y + 0.02 + (R() - 0.5) * 0.03); g.lineTo(xx + sw - 0.02 + (R() - 0.5) * 0.06, y + 0.22); g.lineTo(xx + 0.03, y + 0.22); g.closePath(); }, mix(N('#8e9096'), R() < 0.5 ? '#ffffff' : '#20242c', R() * 0.18), 0.008); xx += sw; } } });
    okhal(g, hx + 3.8, 6.95, 0.9, night);
    // grass only where feet don't go: tufts along the edges and the wall foot
    for (let i = 0; i < 380; i++) { const x = R() * LW, y = 7.1 + R() * 0.35; if (x > hx - 0.7 && x < hx + 5.4) continue; so(g, g => { g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 0.06, y - 0.05 - R() * 0.08); }, 0.01, N(R() < 0.5 ? '#6e8a46' : '#94a85e')); }
    // the kachcha path: trodden earth with stones pressed in, wheel-less, footworn
    const pth = g => { g.moveTo(-1, 7.7); g.quadraticCurveTo(LW / 2, 7.45, LW + 1, 7.8); g.lineTo(LW + 1, 8.75); g.quadraticCurveTo(LW / 2, 8.45, -1, 8.7); g.closePath(); };
    fs(g, pth, path, L * 0.7);
    clipTo(g, pth, () => { for (let k = 0; k < 70; k++) { const x = R() * LW, y = 7.6 + R() * 1.05, w = 0.12 + R() * 0.3, h = 0.06 + R() * 0.06;
        fs(g, g => g.ellipse(x, y, w / 2, h / 2, (R() - 0.5) * 0.3, 0, TAU), mix(N('#a49a8a'), R() < 0.5 ? '#ffffff' : '#000000', R() * 0.15), 0.008); }
      for (let k = 0; k < 400; k++) { const x = R() * LW, y = 7.55 + R() * 1.15; g.fillStyle = R() < 0.5 ? 'rgba(80,55,30,0.25)' : 'rgba(230,210,170,0.25)'; g.fillRect(x, y, 0.025, 0.012); }
      const sh = g.createLinearGradient(0, 7.45, 0, 7.9); sh.addColorStop(0, 'rgba(0,0,0,0.25)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(-1, 7.4, LW + 2, 0.5); });
    tulsi(g, hx + 2.3, 7.2, 0.95, night); gagar(g, hx + 0.6, 7.18, 0.9, night); gagar(g, hx + 0.95, 7.2, 0.75, night);
    kandi(g, hx + 3.15, 7.24, 0.9, night); pula(g, 2.2, 7.08, 0.9, night);
    cow(g, 18.3, 7.22, 0.95, -1, night); // drawn before the dry-stone wall so the wall hides their feet a little
    // dry-stone wall at the back edge of the path
    for (let x = -0.5; x < LW + 0.5; x += 0.26) { const y = 7.42 + Math.sin(x * 0.13) * 0.06; fs(g, g => g.roundRect(x, y - 0.22 - R() * 0.06, 0.24, 0.2, 0.05), mix(N('#a09682'), '#000000', R() * 0.2), 0.009);
      fs(g, g => g.roundRect(x + 0.12, y - 0.4 - R() * 0.06, 0.24, 0.19, 0.05), mix(N('#a89e8a'), '#000000', R() * 0.2), 0.009); }
    // below the path the hill drops: the path's outer pusta edge, then the next field down (gehun with sarson patches)
    const lowF = g => { g.moveTo(-1, 8.82); g.quadraticCurveTo(LW / 2, 8.55, LW + 1, 8.85); g.lineTo(LW + 1, 9.6); g.lineTo(-1, 9.6); g.closePath(); };
    fs(g, lowF, N('#86a24a'), 0.012);
    clipTo(g, lowF, () => { for (let i = 0; i < 900; i++) { const x = R() * LW, y = 8.6 + R() * 1.0, mus = Math.sin(x * 0.6) > 0.35;
      if (mus) { g.fillStyle = N(R() < 0.6 ? '#e2c23a' : '#f4dc60'); P(g, g => g.arc(x, y, 0.025, 0, TAU)); g.fill(); }
      else so(g, g => { g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 0.04, y - 0.07); }, 0.01, N(R() < 0.5 ? '#6a8a3a' : '#a6be62')); } });
    so(g, g => { g.moveTo(-1, 8.8); g.quadraticCurveTo(LW / 2, 8.52, LW + 1, 8.83); }, 0.05, N('#8a7e6a'));
    so(g, g => { g.moveTo(-1, 8.8); g.quadraticCurveTo(LW / 2, 8.52, LW + 1, 8.83); }, 0.014);
    // firewood stack by Aama's door
    const fx = hx + 4.9; for (let r = 0; r < 4; r++) for (let k = 0; k < 6 - r; k++) fs(g, g => g.ellipse(fx + k * 0.17 + r * 0.085, 7.15 - r * 0.14, 0.085, 0.07, 0, 0, TAU), N('#a87a4a'), 0.008); });
}

// ---------- foreground: big dark grass tufts and a rock at the corners (out of focus) ----------
export function foreground(g, o = {}) {
  const R = rng(77), night = o.time === 'night', col = night ? '#0c120e' : '#34472a', colL = night ? '#18221a' : '#4e6638';
  const blade = (x, h, lean, wd) => fs(g, g => { g.moveTo(x - wd, 9.4); g.quadraticCurveTo(x - wd * 0.6 + lean * 0.3, 9.4 - h * 0.6, x + lean, 9.4 - h); g.quadraticCurveTo(x + wd * 0.6 + lean * 0.3, 9.4 - h * 0.6, x + wd, 9.4); g.closePath(); }, R() < 0.5 ? col : colL, 0.012);
  for (const [cx, n, s] of [[0.4, 22, 1.25], [23.4, 22, 1.25], [12.0, 8, 0.6]]) for (let i = 0; i < n; i++) blade(cx + (R() - 0.5) * 2.4 * s, (0.7 + R() * 1.0) * s, (R() - 0.5) * 0.9 * s, 0.06 * s);
}

export const PAHAD = { sky, peaks, ridges, village, ground, foreground };
