// Indian (Garhwali) village pieces for the parallax layers: tibari house, tulsi chaura, lootha (hay round a tree),
// small stone mandir with a saffron flag, cement bijli pole + sagging wires, pahadi cow, clothes line, brass gagar.
// All front-on, ink outline + flat shade + hatching, in layer units (1 unit = 120 px when the layer is shown at scale 1).
import { fillStroke, strokeOnly, clipTo, hatch as hatchRaw, K } from './bust.js';
import { TAU, rng } from './lib.js';

let L = 0.022;
const P = (g, f) => { g.beginPath(); f(g); };
const fs = (g, f, fill, lw = L) => fillStroke(g, f, fill, lw);
const so = (g, f, lw = L, ink = K) => strokeOnly(g, f, lw, ink);
const hatch = (g, box, o) => clipTo(g, gg => gg.rect(...box), () => hatchRaw(g, box, o));
export const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const nightK = (col, night) => night ? mix(col, '#1a2440', 0.68) : col;

// marigold toran: a garland of orange/yellow flowers swagging across + mango leaves
function toran(g, x0, x1, y, night) {
  const n = Math.max(5, Math.round((x1 - x0) / 0.09));
  for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, yy = y + Math.sin(t * Math.PI) * 0.1;
    g.fillStyle = nightK(i % 2 ? '#f0a020' : '#e8661a', night); P(g, g => g.arc(x, yy, 0.038, 0, TAU)); g.fill(); }
  for (let i = 0; i < 6; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / 6, yy = y + Math.sin(((i + 0.5) / 6) * Math.PI) * 0.1;
    fs(g, g => { g.moveTo(x, yy); g.quadraticCurveTo(x + 0.05, yy + 0.1, x, yy + 0.2); g.quadraticCurveTo(x - 0.05, yy + 0.1, x, yy); g.closePath(); }, nightK('#4a7a2a', night), 0.008); }
}
// red swastik painted beside a door (very common on Garhwali / North Indian village doors)
function swastik(g, x, y, s, night) { const c = nightK('#b8241e', night); so(g, g => { g.moveTo(x, y - s); g.lineTo(x, y + s); g.moveTo(x - s, y); g.lineTo(x + s, y);
  g.moveTo(x, y - s); g.lineTo(x + s, y - s); g.moveTo(x + s, y); g.lineTo(x + s, y + s); g.moveTo(x, y + s); g.lineTo(x - s, y + s); g.moveTo(x - s, y); g.lineTo(x - s, y - s); }, s * 0.28, c);
  g.fillStyle = c; for (const [dx, dy] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) { P(g, g => g.arc(x + dx * s, y + dy * s, s * 0.14, 0, TAU)); g.fill(); } }

// ---------- Garhwali tibari house ----------
// ground floor: stone plinth, geru (red-ochre) mud band, limewash, low goth (cattle) doors; upper floor: carved wooden TIBARI
// (arched verandah on pillars) painted blue/brown; low hipped slate (pathal) roof of big irregular slabs; outside stone stair.
export function tibari(g, x, gy, w, h, o = {}) {
  const R = rng(o.seed || 3), night = o.time === 'night', N = c => nightK(c, night);
  const lime = N(o.lime || '#ece4d2'), limeD = N(mix(o.lime || '#ece4d2', '#7a6a50', 0.25)), geru = N(o.geru || '#a8583a'), geruD = N(mix(o.geru || '#a8583a', '#000000', 0.25));
  const wood = N('#6a3e22'), woodD = N('#43260f'), paint = N(o.paint || '#3e6e9a'), stone = N('#9c907c'), stoneD = N('#7a6e5c');
  const slate = N('#7a7c80'), slateD = N('#55585e');
  const roofH = h * 0.28, wallTop = gy - h + roofH, plinth = 0.2, fl = wallTop + (gy - wallTop) * 0.5; // fl = floor line between storeys
  // outside stone stair to the upper floor (left or right end)
  const sl = o.stair ?? 'left', sx = sl === 'left' ? x - 0.05 : x + w + 0.05, sd = sl === 'left' ? -1 : 1;
  if (o.stair !== false) { const n = 7; for (let i = 0; i < n; i++) { const t = i / n, yy = gy - t * (gy - fl), xx = sx + sd * (1 - t) * 0.95;
      fs(g, g => g.rect(Math.min(xx, xx + sd * 0.36), yy - (gy - fl) / n, 0.36, (gy - fl) / n + 0.02), mix(stone, '#000000', i % 2 ? 0.08 : 0), 0.01); }
    so(g, g => { g.moveTo(sx + sd * 0.95, gy); g.lineTo(sx, fl); }, 0.014, 'rgba(40,30,20,0.6)'); }
  // walls
  const wall = g => g.rect(x, wallTop, w, gy - wallTop);
  fs(g, wall, lime);
  clipTo(g, wall, () => {
    g.fillStyle = geru; g.fillRect(x, fl + (gy - fl) * 0.22, w, gy); // geru (red-ochre mud) on most of the ground floor
    so(g, g => { g.moveTo(x, fl + (gy - fl) * 0.22); g.lineTo(x + w, fl + (gy - fl) * 0.22); }, 0.012, geruD);
    for (let k = 0; k < 9; k++) { const px = x + R() * w, py = wallTop + R() * (fl - wallTop); // limewash worn through to the stone in patches
      const pw = 0.2 + R() * 0.35; P(g, g => g.ellipse(px, py, pw, pw * 0.4, 0, 0, TAU)); g.fillStyle = mix(lime, '#b8a888', 0.45); g.fill();
      for (let j = 0; j < 3; j++) so(g, g => { g.moveTo(px - pw * 0.6 + j * 0.12, py - 0.04 + j * 0.03); g.lineTo(px - pw * 0.3 + j * 0.12, py - 0.04 + j * 0.03); }, 0.006, 'rgba(90,70,50,0.4)'); }
    g.fillStyle = 'rgba(0,0,0,0.1)'; g.fillRect(x + w * 0.78, wallTop, w * 0.22, gy - wallTop); // shade side
    hatch(g, [x + w * 0.78, wallTop, w * 0.22, gy - wallTop], { angle: Math.PI / 2, gap: 0.05, lw: 0.006, col: 'rgba(60,40,20,0.18)' });
    fs(g, g => g.rect(x - 0.05, fl - 0.05, w + 0.1, 0.1), wood, L * 0.6); // floor beam
    fs(g, g => g.rect(x - 0.05, gy - plinth, w + 0.1, plinth), stone, L * 0.7); // plinth
    for (let px = x; px < x + w; px += 0.3 + R() * 0.15) so(g, g => { g.moveTo(px, gy - plinth); g.lineTo(px, gy); }, 0.008, stoneD);
  });
  // ground floor: two low dark goth doors with plain frames, blue-painted chaukhat on the main one
  const gd = o.doors ?? [0.18, 0.62];
  gd.forEach((dp, i) => { const dw = w * 0.17, dh = (gy - fl) * 0.66, dx = x + w * dp, dy = gy - plinth - dh;
    fs(g, g => g.rect(dx - 0.07, dy - 0.07, dw + 0.14, dh + 0.07), i === 0 ? paint : wood, L * 0.7);
    fs(g, g => g.rect(dx, dy, dw, dh), o.open && i === 0 ? '#120c08' : woodD, L * 0.6);
    if (!(o.open && i === 0)) { so(g, g => { g.moveTo(dx + dw / 2, dy); g.lineTo(dx + dw / 2, dy + dh); }, L * 0.5); for (const s of [0.25, 0.75]) { g.fillStyle = N('#c8a040'); P(g, g => g.arc(dx + dw * s, dy + dh * 0.5, 0.018, 0, TAU)); g.fill(); } }
    if (i === 0) { toran(g, dx - 0.05, dx + dw + 0.05, dy - 0.04, night); swastik(g, dx - 0.2, dy + 0.25, 0.07, night); swastik(g, dx + dw + 0.2, dy + 0.25, 0.07, night); } });
  // upper floor: the tibari (carved arched verandah) across the middle, small blue-shuttered windows either side
  const tb0 = x + w * (o.tibAt ?? 0.22), tbw = w * (o.tibW ?? 0.56), bays = o.bays ?? 4, ty0 = wallTop + 0.12, ty1 = fl - 0.06, bw = tbw / bays;
  fs(g, g => g.rect(tb0 - 0.06, ty0 - 0.06, tbw + 0.12, ty1 - ty0 + 0.1), wood, L * 0.8);
  fs(g, g => g.rect(tb0, ty0, tbw, ty1 - ty0), N(o.lit ? '#6a4020' : '#1e140c'), 0);
  if (o.lit) { g.fillStyle = 'rgba(255,170,80,0.45)'; g.fillRect(tb0, ty0, tbw, ty1 - ty0); }
  for (let b = 0; b < bays; b++) { const bx = tb0 + b * bw, top = ty0 + 0.02, spring = ty0 + (ty1 - ty0) * 0.42; // cusped arch in each bay
    const arch = g => { g.moveTo(bx, top); g.lineTo(bx + bw, top); g.lineTo(bx + bw, ty1); g.lineTo(bx + bw - 0.06, ty1); g.lineTo(bx + bw - 0.06, spring);
      for (let k = 3; k >= 0; k--) { const a0 = (k + 1) / 4, a1 = k / 4; const ax = t => bx + 0.06 + (bw - 0.12) * (1 - (Math.cos(t * Math.PI) + 1) / 2), ay = t => spring - Math.sin(t * Math.PI) * (spring - top - 0.06);
        g.quadraticCurveTo((ax(a0) + ax(a1)) / 2, (ay(a0) + ay(a1)) / 2 + 0.035, ax(a1), ay(a1)); }
      g.lineTo(bx + 0.06, ty1); g.lineTo(bx, ty1); g.closePath(); };
    fs(g, arch, wood, L * 0.6);
    clipTo(g, arch, () => { g.fillStyle = paint; g.fillRect(bx, top, bw, 0.05); so(g, g => { g.moveTo(bx + 0.03, spring); g.lineTo(bx + 0.03, ty1); }, 0.012, woodD); });
    // pillar: base, shaft with rings, bulb capital
    fs(g, g => g.ellipse(bx, spring - 0.03, 0.05, 0.035, 0, 0, TAU), N('#8a5430'), 0.008); for (let r = 0; r < 3; r++) so(g, g => { g.moveTo(bx - 0.04, spring + 0.1 + r * 0.16); g.lineTo(bx + 0.04, spring + 0.1 + r * 0.16); }, 0.012, woodD); }
  so(g, g => { g.moveTo(tb0 + tbw, ty0); g.lineTo(tb0 + tbw, ty1); }, 0.03, wood);
  // railing + a couple of things on the ledge (brass lota, folded quilt) and maize cobs hanging from the beam
  fs(g, g => g.rect(tb0 - 0.04, ty1 - 0.22, tbw + 0.08, 0.05), wood, L * 0.5);
  for (let rx = tb0 + 0.06; rx < tb0 + tbw; rx += 0.1) so(g, g => { g.moveTo(rx, ty1 - 0.17); g.lineTo(rx, ty1); }, 0.014, woodD);
  if (o.quilt !== false) fs(g, g => g.roundRect(tb0 + bw * 0.2, ty1 - 0.36, bw * 0.9, 0.15, 0.04), N(['#c43a3a', '#d89a2a', '#3a7a5a'][(o.seed || 0) % 3]), 0.01);
  if (o.maize !== false) for (let k = 0; k < 5; k++) { const mx = tb0 + tbw - bw * 0.9 + k * 0.1, my = ty0 + 0.12; so(g, g => { g.moveTo(mx, ty0); g.lineTo(mx, my); }, 0.008, '#3a2a18'); fs(g, g => g.ellipse(mx, my + 0.12, 0.04, 0.11, 0, 0, TAU), N('#e2a630'), 0.008); }
  for (const wp of o.windows ?? [0.07, 0.84]) { const wx0 = x + w * wp, wy0 = ty0 + 0.12, ww = 0.3, wh = 0.36;
    fs(g, g => g.rect(wx0 - 0.06, wy0 - 0.06, ww + 0.12, wh + 0.12), wood, L * 0.6);
    fs(g, g => g.rect(wx0, wy0, ww, wh), o.lit ? '#f0b060' : N('#1a120c'), 0.008);
    for (const s of [0, 1]) { const sx0 = s ? wx0 + ww : wx0 - ww * 0.42; fs(g, g => g.rect(sx0, wy0, ww * 0.42, wh), paint, 0.01); for (let k = 1; k < 4; k++) so(g, g => { g.moveTo(sx0, wy0 + k * wh / 4); g.lineTo(sx0 + ww * 0.42, wy0 + k * wh / 4); }, 0.006, 'rgba(0,0,0,0.35)'); } }
  // low hipped slate roof: big irregular slabs in staggered rows, deep eave, ridge capping
  const ov = 0.34, ridgeY = gy - h, eave = wallTop + 0.04;
  const roof = g => { g.moveTo(x - ov, eave); g.lineTo(x + w * 0.16, ridgeY); g.lineTo(x + w * 0.84, ridgeY); g.lineTo(x + w + ov, eave); g.lineTo(x + w + ov, eave + 0.09); g.lineTo(x - ov, eave + 0.09); g.closePath(); };
  g.fillStyle = 'rgba(0,0,0,0.32)'; g.fillRect(x, eave + 0.09, w, 0.18);
  fs(g, roof, slate);
  clipTo(g, roof, () => { const rows = 5; for (let r = 0; r < rows; r++) { const y0 = ridgeY + ((eave - ridgeY) * r) / rows, y1 = ridgeY + ((eave - ridgeY) * (r + 1)) / rows + 0.04; let xx = x - ov - R() * 0.3;
      while (xx < x + w + ov) { const sw = 0.32 + R() * 0.32, j = (R() - 0.5) * 0.04; // one rough slab: irregular quad, light top edge
        fs(g, g => { g.moveTo(xx, y0 + j); g.lineTo(xx + sw, y0 - j); g.lineTo(xx + sw + 0.02, y1); g.lineTo(xx - 0.02, y1 + j); g.closePath(); }, mix(slate, R() < 0.5 ? '#e8e8e0' : '#202428', R() * 0.22), 0.01);
        so(g, g => { g.moveTo(xx + 0.03, y0 + j + 0.02); g.lineTo(xx + sw - 0.03, y0 - j + 0.02); }, 0.008, 'rgba(255,255,255,0.25)'); xx += sw; } }
    g.fillStyle = 'rgba(0,0,0,0.2)'; P(g, g => { g.moveTo(x + w * 0.84, ridgeY); g.lineTo(x + w + ov, eave + 0.09); g.lineTo(x + w * 0.7, eave + 0.09); g.lineTo(x + w * 0.66, ridgeY); g.closePath(); }); g.fill(); });
  fs(g, g => g.rect(x + w * 0.14, ridgeY - 0.08, w * 0.72, 0.1), slateD, L * 0.7);
  for (const [px, k] of [[0.3, 0], [0.55, 1], [0.75, 2]]) fs(g, g => g.ellipse(x + w * px, ridgeY + 0.15 + k * 0.07, 0.08, 0.05, 0, 0, TAU), stoneD, 0.008); // stones holding slabs down
  if (o.smoke) for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(230,230,230,${0.35 - k * 0.07})`; P(g, g => g.ellipse(x + w * 0.62 + k * 0.12, ridgeY - 0.25 - k * 0.3, 0.14 + k * 0.06, 0.1 + k * 0.04, 0, 0, TAU)); g.fill(); }
  if (o.dish) { const dx = x + w * 0.8, dy = ridgeY + 0.3; fs(g, g => g.ellipse(dx, dy, 0.16, 0.2, -0.3, 0, TAU), N('#d8d8d8'), 0.01); so(g, g => { g.moveTo(dx, dy); g.lineTo(dx + 0.12, dy - 0.05); }, 0.012); } // dish antenna: today's village
  const sh = g.createLinearGradient(0, gy - 0.05, 0, gy + 0.3); sh.addColorStop(0, 'rgba(0,0,0,0.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(x - 0.3, gy - 0.02, w + 0.6, 0.3);
}

// ---------- tulsi chaura: stepped limewashed pedestal with geru trim, diya niche, bushy tulsi ----------
export function tulsi(g, x, gy, s = 1, night = false) {
  const N = c => nightK(c, night), w = 0.7 * s, h = 0.75 * s;
  fs(g, g => g.rect(x - w * 0.62, gy - 0.12 * s, w * 1.24, 0.12 * s), N('#ddd4c0'), 0.012);
  const body = g => { g.moveTo(x - w / 2, gy - 0.12 * s); g.lineTo(x - w * 0.42, gy - h); g.lineTo(x + w * 0.42, gy - h); g.lineTo(x + w / 2, gy - 0.12 * s); g.closePath(); };
  fs(g, body, N('#f0eadc'), 0.014);
  clipTo(g, body, () => { g.fillStyle = N('#b0503a'); g.fillRect(x - w, gy - h, w * 2, 0.07 * s); g.fillRect(x - w, gy - 0.22 * s, w * 2, 0.06 * s); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x + w * 0.15, gy - h, w, h); });
  fs(g, g => { g.moveTo(x - 0.09 * s, gy - 0.26 * s); g.lineTo(x - 0.09 * s, gy - 0.42 * s); g.quadraticCurveTo(x, gy - 0.52 * s, x + 0.09 * s, gy - 0.42 * s); g.lineTo(x + 0.09 * s, gy - 0.26 * s); g.closePath(); }, N('#3a2418'), 0.01);
  fs(g, g => g.ellipse(x, gy - 0.29 * s, 0.05 * s, 0.022 * s, 0, 0, TAU), N('#c88a3a'), 0.006); g.fillStyle = night ? '#ffd080' : '#ffb030'; P(g, g => g.ellipse(x, gy - 0.33 * s, 0.015 * s, 0.03 * s, 0, 0, TAU)); g.fill(); // diya
  swastik(g, x - w * 0.28, gy - h * 0.62, 0.035 * s, night);
  const R = rng(91); for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.2, l = (0.25 + R() * 0.3) * s, bx = x + (R() - 0.5) * 0.12 * s; // tulsi sprigs
    so(g, g => { g.moveTo(bx, gy - h); g.lineTo(bx + Math.cos(a) * l, gy - h + Math.sin(a) * l); }, 0.01 * s, N('#3a5a22'));
    fs(g, g => g.ellipse(bx + Math.cos(a) * l, gy - h + Math.sin(a) * l, 0.04 * s, 0.025 * s, a, 0, TAU), N(R() < 0.5 ? '#4e7a2e' : '#6a8a3a'), 0.005); }
}
// ---------- lootha / khadu: hay stacked round a tree trunk (typical Garhwal winter fodder store) ----------
export function lootha(g, x, gy, h = 2.2, night = false) {
  const N = c => nightK(c, night), w = h * 0.42;
  fs(g, g => { g.moveTo(x - 0.04, gy - h * 0.7); g.lineTo(x - 0.03, gy - h - 0.4); g.lineTo(x + 0.03, gy - h - 0.4); g.lineTo(x + 0.04, gy - h * 0.7); g.closePath(); }, N('#4a3020'), 0.012);
  for (const [a, l] of [[-2.4, 0.35], [-0.8, 0.3], [-1.9, 0.25]]) so(g, g => { g.moveTo(x, gy - h - 0.2); g.lineTo(x + Math.cos(a) * l, gy - h - 0.2 + Math.sin(a) * l); }, 0.018, N('#4a3020'));
  const cone = g => { g.moveTo(x - w * 0.5, gy - h * 0.12); g.bezierCurveTo(x - w * 0.6, gy - h * 0.5, x - w * 0.3, gy - h * 0.95, x, gy - h * 0.98); g.bezierCurveTo(x + w * 0.3, gy - h * 0.95, x + w * 0.6, gy - h * 0.5, x + w * 0.5, gy - h * 0.12); g.quadraticCurveTo(x, gy - h * 0.05, x - w * 0.5, gy - h * 0.12); g.closePath(); };
  fs(g, cone, N('#c8a050'), 0.016);
  clipTo(g, cone, () => { const R = rng(17); for (let i = 0; i < 140; i++) { const yy = gy - h * (0.1 + R() * 0.88), xx = x + (R() - 0.5) * w; so(g, g => { g.moveTo(xx, yy); g.lineTo(xx + (R() - 0.5) * 0.12, yy + 0.08); }, 0.006, R() < 0.5 ? N('#8a6a2a') : N('#e8c878')); }
    g.fillStyle = 'rgba(80,50,10,0.25)'; g.fillRect(x + w * 0.1, gy - h, w, h); for (let k = 1; k < 5; k++) so(g, g => { g.moveTo(x - w, gy - h * k * 0.2); g.quadraticCurveTo(x, gy - h * k * 0.2 + 0.06, x + w, gy - h * k * 0.2); }, 0.01, 'rgba(90,60,20,0.4)'); });
  fs(g, g => { g.moveTo(x - 0.06, gy - h * 0.12); g.lineTo(x - 0.06, gy); g.lineTo(x + 0.06, gy); g.lineTo(x + 0.06, gy - h * 0.12); g.closePath(); }, N('#4a3020'), 0.012);
}
// ---------- small Garhwali stone mandir: sanctum + curved shikhara, kalash, saffron flag, bell ----------
export function mandir(g, x, gy, s = 1, night = false, t = 0) {
  const N = c => nightK(c, night), w = 0.9 * s, hb = 0.7 * s, hs = 1.1 * s;
  fs(g, g => g.rect(x - w * 0.62, gy - 0.12 * s, w * 1.24, 0.12 * s), N('#9a8e7a'), 0.012);
  fs(g, g => g.rect(x - w / 2, gy - 0.12 * s - hb, w, hb), N('#c8bca4'), 0.014);
  fs(g, g => { g.moveTo(x - 0.14 * s, gy - 0.12 * s); g.lineTo(x - 0.14 * s, gy - 0.5 * s); g.quadraticCurveTo(x, gy - 0.66 * s, x + 0.14 * s, gy - 0.5 * s); g.lineTo(x + 0.14 * s, gy - 0.12 * s); g.closePath(); }, N('#2a1a10'), 0.012);
  g.fillStyle = night ? '#ffc070' : '#ff9a30'; P(g, g => g.arc(x, gy - 0.22 * s, 0.025 * s, 0, TAU)); g.fill();
  toran(g, x - 0.18 * s, x + 0.18 * s, gy - 0.6 * s, night);
  const top = gy - 0.12 * s - hb, sk = g => { g.moveTo(x - w * 0.48, top); g.bezierCurveTo(x - w * 0.46, top - hs * 0.5, x - w * 0.2, top - hs * 0.9, x, top - hs); g.bezierCurveTo(x + w * 0.2, top - hs * 0.9, x + w * 0.46, top - hs * 0.5, x + w * 0.48, top); g.closePath(); };
  fs(g, sk, N('#b8ac94'), 0.014);
  clipTo(g, sk, () => { for (let k = 1; k < 6; k++) so(g, g => { g.moveTo(x - w, top - hs * k / 6); g.lineTo(x + w, top - hs * k / 6); }, 0.012, N('#8a7e68')); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x + w * 0.08, top - hs, w, hs);
    so(g, g => { g.moveTo(x, top); g.lineTo(x, top - hs); }, 0.01, N('#8a7e68')); });
  fs(g, g => g.ellipse(x, top - hs - 0.06 * s, 0.12 * s, 0.05 * s, 0, 0, TAU), N('#9a8e7a'), 0.01);
  fs(g, g => { g.moveTo(x - 0.05 * s, top - hs - 0.1 * s); g.quadraticCurveTo(x - 0.08 * s, top - hs - 0.24 * s, x, top - hs - 0.3 * s); g.quadraticCurveTo(x + 0.08 * s, top - hs - 0.24 * s, x + 0.05 * s, top - hs - 0.1 * s); g.closePath(); }, N('#d8a83a'), 0.01); // kalash
  const fx = x + w * 0.42, ft = top - hs * 0.9; so(g, g => { g.moveTo(fx, top); g.lineTo(fx, ft - 0.5 * s); }, 0.02 * s, N('#5a3a20'));
  fs(g, g => { const wv = Math.sin(t * 4) * 0.05; g.moveTo(fx, ft - 0.5 * s); g.quadraticCurveTo(fx + 0.25 * s, ft - 0.45 * s + wv, fx + 0.5 * s, ft - 0.38 * s); g.quadraticCurveTo(fx + 0.25 * s, ft - 0.3 * s - wv, fx, ft - 0.22 * s); g.closePath(); }, N('#f07a18'), 0.01); // saffron flag
  so(g, g => { g.moveTo(x + w * 0.32, top + 0.05); g.lineTo(x + w * 0.32, top + 0.22 * s); }, 0.008); fs(g, g => { g.moveTo(x + w * 0.27, top + 0.32 * s); g.quadraticCurveTo(x + w * 0.32, top + 0.16 * s, x + w * 0.37, top + 0.32 * s); g.closePath(); }, N('#c8a040'), 0.008); // bell
}
// ---------- cement bijli pole (+ wires drawn by the caller between poles) ----------
export function pole(g, x, gy, h = 3.4, night = false) {
  const N = c => nightK(c, night);
  fs(g, g => { g.moveTo(x - 0.06, gy); g.lineTo(x - 0.035, gy - h); g.lineTo(x + 0.035, gy - h); g.lineTo(x + 0.06, gy); g.closePath(); }, N('#b4b0a8'), 0.012);
  g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x + 0.005, gy - h, 0.04, h);
  fs(g, g => g.rect(x - 0.32, gy - h + 0.15, 0.64, 0.05), N('#6a6a6a'), 0.01);
  for (const dx of [-0.28, 0, 0.28]) fs(g, g => g.rect(x + dx - 0.02, gy - h + 0.08, 0.04, 0.07), N('#e8e4dc'), 0.006);
  return [[x - 0.28, gy - h + 0.1], [x, gy - h + 0.1], [x + 0.28, gy - h + 0.1]];
}
export function wires(g, a, b, sag = 0.35) { for (let i = 0; i < Math.min(a.length, b.length); i++) so(g, g => { g.moveTo(...a[i]); g.quadraticCurveTo((a[i][0] + b[i][0]) / 2, (a[i][1] + b[i][1]) / 2 + sag, ...b[i]); }, 0.012, 'rgba(20,20,20,0.8)'); }
// ---------- pahadi cow (small red-brown hill breed), side view, facing dir ----------
export function cow(g, x, gy, s = 1, dir = 1, night = false) {
  const N = c => nightK(c, night); g.save(); g.translate(x, gy); g.scale(dir * s, s);
  const body = N('#5a3424'), bodyD = N('#3e2218'), hoof = N('#1e1410');
  const leg = (lx, far, back) => { const c = far ? bodyD : body; fs(g, g => { g.moveTo(lx - 0.06, -0.62); g.quadraticCurveTo(lx - (back ? 0.09 : 0.05), -0.38, lx - 0.035, -0.1); g.lineTo(lx - 0.035, -0.04); g.lineTo(lx + 0.035, -0.04); g.lineTo(lx + 0.035, -0.1); g.quadraticCurveTo(lx + (back ? 0.02 : 0.05), -0.38, lx + 0.06, -0.62); g.closePath(); }, c, 0.012);
    fs(g, g => g.roundRect(lx - 0.042, -0.06, 0.084, 0.06, 0.015), hoof, 0.008); };
  leg(-0.36, 1, 1); leg(0.3, 1, 0);
  const torso = g => { g.moveTo(-0.52, -0.98); g.bezierCurveTo(-0.66, -0.9, -0.64, -0.62, -0.5, -0.56); g.bezierCurveTo(-0.3, -0.5, -0.1, -0.44, 0.12, -0.5); g.bezierCurveTo(0.32, -0.54, 0.44, -0.6, 0.48, -0.74);
    g.lineTo(0.5, -0.98); g.quadraticCurveTo(0.44, -1.12, 0.32, -1.08); g.bezierCurveTo(0.1, -1.02, -0.3, -1.06, -0.52, -0.98); g.closePath(); };
  fs(g, torso, body, 0.014);
  clipTo(g, torso, () => { g.fillStyle = bodyD; P(g, g => g.ellipse(-0.05, -0.48, 0.6, 0.12, 0, 0, TAU)); g.fill(); g.fillStyle = N('#efe6d6'); P(g, g => g.ellipse(-0.18, -0.86, 0.14, 0.09, 0.3, 0, TAU)); g.fill(); });
  fs(g, g => { g.moveTo(0.3, -1.08); g.quadraticCurveTo(0.42, -1.22, 0.5, -1.06); g.closePath(); }, body, 0.012); // hump
  fs(g, g => { g.moveTo(0.44, -0.78); g.quadraticCurveTo(0.56, -0.58, 0.66, -0.66); g.lineTo(0.6, -0.86); g.closePath(); }, bodyD, 0.01); // dewlap
  const head = g => { g.moveTo(0.46, -1.0); g.bezierCurveTo(0.58, -1.1, 0.72, -1.04, 0.78, -0.92); g.lineTo(0.86, -0.72); g.quadraticCurveTo(0.86, -0.62, 0.76, -0.63); g.bezierCurveTo(0.68, -0.7, 0.58, -0.76, 0.48, -0.8); g.closePath(); };
  fs(g, head, body, 0.012); clipTo(g, head, () => { g.fillStyle = N('#efe6d6'); P(g, g => { g.moveTo(0.7, -1.05); g.quadraticCurveTo(0.8, -0.85, 0.82, -0.66); g.lineTo(0.88, -0.66); g.lineTo(0.8, -1.05); g.closePath(); }); g.fill(); }); // white blaze
  fs(g, g => g.ellipse(0.62, -1.0, 0.07, 0.03, -0.5, 0, TAU), bodyD, 0.008); // ear
  so(g, g => { g.moveTo(0.68, -1.04); g.quadraticCurveTo(0.66, -1.16, 0.74, -1.2); }, 0.026, N('#d8c8a8')); // horn
  g.fillStyle = '#100a08'; P(g, g => g.arc(0.72, -0.93, 0.016, 0, TAU)); g.fill(); P(g, g => g.arc(0.84, -0.68, 0.01, 0, TAU)); g.fill();
  leg(-0.26, 0, 1); leg(0.4, 0, 0);
  so(g, g => { g.moveTo(-0.6, -0.92); g.quadraticCurveTo(-0.7, -0.6, -0.66, -0.3); }, 0.018, bodyD); fs(g, g => g.ellipse(-0.66, -0.27, 0.03, 0.07, 0, 0, TAU), N('#1a100a'), 0.006); // tail
  so(g, g => { g.moveTo(0.54, -0.84); g.quadraticCurveTo(0.6, -0.76, 0.66, -0.8); }, 0.014, N('#c43a2a')); fs(g, g => g.arc(0.6, -0.72, 0.035, 0, TAU), N('#c8a040'), 0.008); // rope + bell
  g.restore();
}
// ---------- clothes line with a saree, dhoti and a kurta drying ----------
export function clothesLine(g, x0, x1, y, night = false, t = 0) {
  const N = c => nightK(c, night);
  for (const px of [x0, x1]) fs(g, g => g.rect(px - 0.03, y - 0.05, 0.06, 1.55), N('#5a3a22'), 0.01);
  const ly = f => y + Math.sin(f * Math.PI) * 0.15; // rope sag
  const items = [[0.08, 0.3, 0.95, '#d8343c', '#f0c040'], [0.43, 0.2, 0.62, '#f2ede0', '#c8b890'], [0.7, 0.2, 0.5, '#3a6aa8', '#e8e4dc']];
  for (const [f, wf, hh, col, bord] of items) { const xa = x0 + (x1 - x0) * f, xb = xa + (x1 - x0) * wf, sw = Math.sin(t * 2 + f * 5) * 0.03;
    // cloth folded over the rope: a short flap in front + the long hanging part with a wavy hem and folds
    const cl = g => { g.moveTo(xa, ly(f)); for (let k = 0; k <= 6; k++) { const xx = xa + (xb - xa) * k / 6; g.lineTo(xx, ly((xx - x0) / (x1 - x0))); }
      for (let k = 6; k >= 0; k--) { const xx = xa + (xb - xa) * k / 6; g.lineTo(xx + sw, ly((xx - x0) / (x1 - x0)) + hh + Math.sin(k * 1.7) * 0.03); } g.closePath(); };
    fs(g, cl, N(col), 0.012);
    clipTo(g, cl, () => { g.fillStyle = N(bord); g.fillRect(xa - 0.1, ly(f) + hh - 0.08, xb - xa + 0.3, 0.2); for (let k = 1; k < 5; k++) so(g, g => { const xx = xa + (xb - xa) * k / 5; g.moveTo(xx, ly(f) + 0.1); g.lineTo(xx + sw, ly(f) + hh); }, 0.008, 'rgba(0,0,0,0.28)');
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(xa - 0.1, ly(f), xb - xa + 0.3, 0.12); }); // shadow under the folded flap
    for (const xx of [xa + 0.04, xb - 0.04]) fs(g, g => g.rect(xx - 0.015, ly((xx - x0) / (x1 - x0)) - 0.05, 0.03, 0.09), N('#8a6a3a'), 0.006); } // wooden pegs
  so(g, g => { g.moveTo(x0, y); g.quadraticCurveTo((x0 + x1) / 2, y + 0.3, x1, y); }, 0.02, 'rgba(30,20,10,0.9)');
}
// ---------- brass gagar (water pot) and a copper lota ----------
export function gagar(g, x, gy, s = 1, night = false) {
  const N = c => nightK(c, night);
  const pot = g => { g.moveTo(x - 0.08 * s, gy - 0.4 * s); g.bezierCurveTo(x - 0.1 * s, gy - 0.32 * s, x - 0.22 * s, gy - 0.3 * s, x - 0.22 * s, gy - 0.16 * s); g.bezierCurveTo(x - 0.22 * s, gy - 0.02 * s, x - 0.1 * s, gy, x, gy); g.bezierCurveTo(x + 0.1 * s, gy, x + 0.22 * s, gy - 0.02 * s, x + 0.22 * s, gy - 0.16 * s); g.bezierCurveTo(x + 0.22 * s, gy - 0.3 * s, x + 0.1 * s, gy - 0.32 * s, x + 0.08 * s, gy - 0.4 * s); g.closePath(); };
  fs(g, pot, N('#d4a43a'), 0.01); clipTo(g, pot, () => { g.fillStyle = 'rgba(120,70,0,0.3)'; g.fillRect(x + 0.06 * s, gy - 0.5 * s, 0.3 * s, 0.5 * s); g.fillStyle = 'rgba(255,250,220,0.6)'; P(g, g => g.ellipse(x - 0.11 * s, gy - 0.18 * s, 0.03 * s, 0.07 * s, 0, 0, TAU)); g.fill(); });
  fs(g, g => g.ellipse(x, gy - 0.41 * s, 0.11 * s, 0.03 * s, 0, 0, TAU), N('#c09030'), 0.008);
}

// ---------- seedhi khet: one terrace step seen front-on — a thin field top (crop rows) over a dry-stone riser (pusta) ----------
export const CROPS = { sarson: ['#d8b832', '#f0d24a'], gehun: ['#86a24a', '#a6be62'], mandua: ['#9a5a3a', '#b8704a'], parti: ['#b49a6a', '#c8b080'], dhaan: ['#6e9a3e', '#92b858'] };
export function terrace(g, x0, x1, top, h, o = {}) {
  const night = !!o.night, sd = o.seed || 1, R = rng(sd), N = c => nightK(c, night);
  const [cA, cB] = CROPS[o.crop || 'gehun'], d = o.depth ?? 0.16, sl = h * 0.35;
  const ey = x => top + Math.sin(x * 0.8 + sd) * 0.035;
  const pts = []; for (let x = x0; x <= x1 + 0.001; x += 0.2) pts.push([x, ey(x)]);
  // field top
  const fld = g => { g.moveTo(x0 - sl * 0.3, ey(x0) + d); for (const [x, y] of pts) g.lineTo(x, y); g.lineTo(x1 + sl * 0.3, ey(x1) + d); g.closePath(); };
  fs(g, fld, N(cA), 0.012);
  clipTo(g, fld, () => { for (let k = 0; k < (x1 - x0) * 14; k++) { const x = x0 + R() * (x1 - x0), y = ey(x) + 0.03 + R() * (d - 0.04);
    if (o.crop === 'sarson') { g.fillStyle = N(R() < 0.5 ? cB : '#fff0a0'); P(g, g => g.arc(x, y, 0.02 + R() * 0.012, 0, TAU)); g.fill(); }
    else so(g, g => { g.moveTo(x, y + 0.02); g.lineTo(x + (R() - 0.5) * 0.03, y - 0.05); }, 0.009, N(R() < 0.5 ? cB : mix(cA, '#000000', 0.25))); } });
  // riser: dry-stone courses, darker toward the base, grass hanging over its lip
  const ris = g => { g.moveTo(x0 - sl * 0.3, ey(x0) + d); for (const [x, y] of pts) g.lineTo(x, y + d); g.lineTo(x1 + sl * 0.3, ey(x1) + d); g.lineTo(x1 + sl, ey(x1) + d + h); for (let k = pts.length - 1; k >= 0; k--) g.lineTo(pts[k][0], pts[k][1] + d + h); g.lineTo(x0 - sl, ey(x0) + d + h); g.closePath(); };
  const st = N(o.stone || '#a49884');
  fs(g, ris, st, 0.014);
  clipTo(g, ris, () => {
    for (let y = top + d; y < top + d + h + 0.1; y += 0.11) { let xx = x0 - sl - R() * 0.2; while (xx < x1 + sl) { const sw = 0.16 + R() * 0.22;
      fs(g, g => g.roundRect(xx + 0.01, y + 0.01, sw - 0.02, 0.09, 0.03), mix(st, R() < 0.5 ? '#ffffff' : '#000000', R() * 0.16), 0.007); xx += sw; } }
    const sh = g.createLinearGradient(0, top + d, 0, top + d + h); sh.addColorStop(0, 'rgba(0,0,0,0.05)'); sh.addColorStop(1, 'rgba(0,0,0,0.32)'); g.fillStyle = sh; g.fillRect(x0 - sl - 1, top, x1 - x0 + 2 * sl + 2, d + h + 0.2);
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x1 - (x1 - x0) * 0.18, top, (x1 - x0) * 0.18 + sl + 1, d + h + 0.2); });
  for (let x = x0; x < x1; x += 0.07 + R() * 0.08) { const y = ey(x) + d; so(g, g => { g.moveTo(x, y - 0.01); g.quadraticCurveTo(x + 0.02, y + 0.04, x + (R() - 0.3) * 0.05, y + 0.05 + R() * 0.07); }, 0.01, N(R() < 0.5 ? '#5e7a3a' : '#7c9a4a')); }
}

// ---------- buransh (rhododendron) tree: crooked trunk, dark leaf clumps, red flower clusters (spring in Garhwal) ----------
export function buransh(g, x, gy, h = 2.2, night = false, seed = 4) {
  const R = rng(seed), N = c => nightK(c, night);
  const trunk = N('#5a3e2a');
  fs(g, g => { g.moveTo(x - 0.09, gy); g.bezierCurveTo(x - 0.05, gy - h * 0.3, x - 0.16, gy - h * 0.45, x - 0.08, gy - h * 0.6); g.lineTo(x + 0.02, gy - h * 0.58); g.bezierCurveTo(x - 0.02, gy - h * 0.42, x + 0.1, gy - h * 0.3, x + 0.09, gy); g.closePath(); }, trunk, 0.014);
  for (const [a, b, c] of [[-0.06, -0.5, -0.45], [0.02, -0.45, 0.42], [-0.02, -0.55, 0.05]]) so(g, g => { g.moveTo(x + a, gy + h * b); g.quadraticCurveTo(x + c * h * 0.5, gy + h * (b - 0.12), x + c * h * 0.75, gy + h * (b - 0.25)); }, 0.04, trunk);
  const clumps = []; for (let i = 0; i < 9; i++) { const ang = Math.PI * (0.1 + 0.8 * i / 8), r = h * (0.3 + R() * 0.12); clumps.push([x - Math.cos(ang) * r * 1.15, gy - h * 0.62 - Math.sin(ang) * r * 0.75, h * (0.14 + R() * 0.06)]); }
  clumps.push([x, gy - h * 0.8, h * 0.2]);
  const leaf = N('#3e5a32'), leafD = N('#2c4424');
  for (const [cx, cy, r] of clumps) { fs(g, g => g.arc(cx, cy, r, 0, TAU), leaf, 0.014); clipTo(g, g => g.arc(cx, cy, r, 0, TAU), () => { g.fillStyle = leafD; P(g, g => g.arc(cx + r * 0.35, cy + r * 0.4, r * 0.8, 0, TAU)); g.fill(); }); }
  for (const [cx, cy, r] of clumps) for (let k = 0; k < 4; k++) { const fx = cx + (R() - 0.5) * r * 1.3, fy = cy + (R() - 0.6) * r * 1.1;
    for (let p = 0; p < 5; p++) { const a = -Math.PI / 2 + (p - 2) * 0.55, bx = fx + Math.cos(a) * 0.045, by = fy + Math.sin(a) * 0.03 + 0.03;
      fs(g, g => { g.moveTo(fx, fy); g.lineTo(bx - 0.018, by + 0.035); g.quadraticCurveTo(bx, by + 0.05, bx + 0.018, by + 0.035); g.closePath(); }, N(p % 2 ? '#d8262a' : '#b41a22'), 0.005); } }
}

// ---------- aangan props: okhal (stone mortar) + musal, ringaal kandi basket, pula (bundles of cut grass) ----------
export function okhal(g, x, gy, s = 1, night = false) { const N = c => nightK(c, night);
  fs(g, g => g.ellipse(x, gy, 0.32 * s, 0.09 * s, 0, 0, TAU), N('#8a8a86'), 0.012); fs(g, g => g.ellipse(x, gy - 0.005, 0.13 * s, 0.04 * s, 0, 0, TAU), N('#2a2622'), 0.01);
  fs(g, g => { g.moveTo(x + 0.02 * s, gy - 0.02); g.lineTo(x + 0.3 * s, gy - 1.25 * s); g.lineTo(x + 0.36 * s, gy - 1.24 * s); g.lineTo(x + 0.07 * s, gy - 0.01); g.closePath(); }, N('#8a5a32'), 0.012); // musal leaning on the wall
  fs(g, g => g.rect(x + 0.04 * s, gy - 0.12 * s, 0.07 * s, 0.05 * s), N('#9a9aa0'), 0.006); }
export function kandi(g, x, gy, s = 1, night = false) { const N = c => nightK(c, night);
  const b = g => { g.moveTo(x - 0.22 * s, gy - 0.5 * s); g.lineTo(x + 0.22 * s, gy - 0.5 * s); g.lineTo(x + 0.11 * s, gy); g.lineTo(x - 0.11 * s, gy); g.closePath(); };
  fs(g, b, N('#c8a466'), 0.012); clipTo(g, b, () => { for (let k = -6; k < 7; k++) { so(g, g => { g.moveTo(x + k * 0.05 * s, gy - 0.5 * s); g.lineTo(x + k * 0.05 * s + 0.15 * s, gy); }, 0.006, 'rgba(90,60,20,0.6)'); so(g, g => { g.moveTo(x + k * 0.05 * s, gy - 0.5 * s); g.lineTo(x + k * 0.05 * s - 0.15 * s, gy); }, 0.006, 'rgba(90,60,20,0.6)'); } });
  fs(g, g => g.ellipse(x, gy - 0.5 * s, 0.22 * s, 0.04 * s, 0, 0, TAU), N('#a88446'), 0.01); }
export function pula(g, x, gy, s = 1, night = false) { const N = c => nightK(c, night), R = rng(Math.round(x * 10));
  for (const [dx, dy] of [[-0.2, 0], [0.2, 0], [0, -0.26]]) { const cx = x + dx * s, cy = gy + dy * s;
    const bd = g => { g.moveTo(cx - 0.2 * s, cy); g.quadraticCurveTo(cx - 0.24 * s, cy - 0.24 * s, cx - 0.12 * s, cy - 0.34 * s); g.lineTo(cx + 0.12 * s, cy - 0.34 * s); g.quadraticCurveTo(cx + 0.24 * s, cy - 0.24 * s, cx + 0.2 * s, cy); g.closePath(); };
    fs(g, bd, N('#c2b062'), 0.011); clipTo(g, bd, () => { for (let k = 0; k < 14; k++) { const lx = cx + (R() - 0.5) * 0.4 * s; so(g, g => { g.moveTo(lx, cy); g.lineTo(lx + (R() - 0.5) * 0.06 * s, cy - 0.34 * s); }, 0.007, N(R() < 0.5 ? '#7e7e3a' : '#c8c070')); } });
    so(g, g => { g.moveTo(cx - 0.17 * s, cy - 0.16 * s); g.lineTo(cx + 0.17 * s, cy - 0.16 * s); }, 0.016, N('#6a4a2a')); } }
