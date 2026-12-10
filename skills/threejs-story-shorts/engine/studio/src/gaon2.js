// GAON v2 — a Garhwali hill village drawn as ONE composed 16x9 plate (rebuilt from scratch, 7 Dec 2026).
// Rules that make a background "feel" real (the v1 row-of-houses missed all of them):
//  1. DEPTH: near = big, dark, saturated, thick ink; far = small, pale, blue-ish, thin ink (atmospheric perspective + haze bands).
//  2. A PATH that leads the eye from the viewer's feet into the village (perspective: wide near, thin far).
//  3. LIGHT: one sun (low, upper right) -> lit side faces, shaded fronts, long shadows to the lower left, warm rim.
//  4. 3/4 VIEW houses at different heights on the slope (not front-on boxes in a row).
//  5. A FRAME: dark tree + grass in the near corners. Few elements, each detailed.
//  6. LIFE: chimney smoke, clothes drying, a cow, birds.
import { fillStroke, strokeOnly, clipTo, hatch as hatchRaw, K } from './bust.js';
import { TAU, rng } from './lib.js';

const P = (g, f) => { g.beginPath(); f(g); };
const fs = (g, f, fill, lw) => fillStroke(g, f, fill, lw);
const so = (g, f, lw, ink = K) => strokeOnly(g, f, lw, ink);
const hatch = (g, box, o) => clipTo(g, gg => gg.rect(...box), () => hatchRaw(g, box, o));
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };

// time-of-day palette: sky, haze (what far things fade into), sun colour, shadow tint, and how much to darken everything
const TIMES = {
  shaam: { skyT: '#6f93bd', skyM: '#c9c6c0', skyB: '#f4cf98', haze: '#e9d6bc', sun: '#ffe2a8', shadow: 'rgba(40,30,60,0.32)', dark: 0, sunX: 13.6, sunY: 2.3 },
  din:   { skyT: '#7aa6d2', skyM: '#b8d0e4', skyB: '#eae6da', haze: '#dfe6ea', sun: '#fff6dc', shadow: 'rgba(30,40,60,0.26)', dark: 0, sunX: 12.5, sunY: 0.8 },
  raat:  { skyT: '#0b1324', skyM: '#18264a', skyB: '#2c3c62', haze: '#2a3a5c', sun: '#dfe6ff', shadow: 'rgba(0,0,10,0.4)', dark: 0.62, sunX: 12.8, sunY: 1.3 },
};
let T = TIMES.shaam;
// colour through the night filter: at raat everything shifts toward deep blue
const C = c => T.dark ? mix(c, '#141c34', T.dark) : c;
// depth fade: t = 0 near .. 1 far -> blend toward haze
const D = (c, t) => mix(C(c), T.haze, t);
const inkW = s => 0.012 + 0.016 * s; // line weight by depth scale

// ---------------- sky ----------------
function sky(g, o) {
  const gr = g.createLinearGradient(0, 0, 0, 5.2); gr.addColorStop(0, T.skyT); gr.addColorStop(0.55, T.skyM); gr.addColorStop(1, T.skyB);
  g.fillStyle = gr; g.fillRect(0, 0, 16, 9);
  const R = rng(3);
  if (T.dark) { // stars + moon
    for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(255,250,235,${0.25 + R() * 0.6})`; P(g, g => g.arc(R() * 16, R() * 4.2, 0.006 + R() * 0.014, 0, TAU)); g.fill(); }
    const gl = g.createRadialGradient(T.sunX, T.sunY, 0.1, T.sunX, T.sunY, 2.2); gl.addColorStop(0, 'rgba(210,222,255,0.45)'); gl.addColorStop(1, 'rgba(210,222,255,0)'); g.fillStyle = gl; g.fillRect(T.sunX - 3, T.sunY - 3, 6, 6);
    fs(g, g => g.arc(T.sunX, T.sunY, 0.32, 0, TAU), '#f2eedc', 0.01);
    return;
  }
  const gl = g.createRadialGradient(T.sunX, T.sunY, 0.05, T.sunX, T.sunY, 5); gl.addColorStop(0, 'rgba(255,240,200,0.9)'); gl.addColorStop(0.15, 'rgba(255,225,170,0.45)'); gl.addColorStop(1, 'rgba(255,220,160,0)');
  g.fillStyle = gl; g.fillRect(0, 0, 16, 9);
  fs(g, g => g.arc(T.sunX, T.sunY, 0.26, 0, TAU), '#fff4d6', 0);
  // thin flat cloud streaks lit from below-right
  for (let i = 0; i < 6; i++) { const cx = R() * 16, cy = 0.5 + R() * 2.2, w = 1.2 + R() * 2.2;
    for (let k = 0; k < 3; k++) { const x = cx + (R() - 0.5) * w * 0.6, y = cy + k * 0.07, ww = w * (0.5 + R() * 0.4), hh = 0.05 + R() * 0.06;
      P(g, g => { g.moveTo(x - ww, y); g.bezierCurveTo(x - ww * 0.4, y - hh * 2.2, x + ww * 0.4, y - hh * 2.2, x + ww, y); g.bezierCurveTo(x + ww * 0.4, y + hh * 0.6, x - ww * 0.4, y + hh * 0.6, x - ww, y); });
      g.fillStyle = `rgba(255,${o.time === 'din' ? 255 : 236},${o.time === 'din' ? 255 : 214},0.75)`; g.fill(); } }
  for (const [bx, by, bs] of [[4.6, 1.6, 0.11], [5.1, 1.85, 0.08], [9.8, 1.2, 0.09]]) so(g, g => { g.moveTo(bx - bs, by - bs * 0.15); g.quadraticCurveTo(bx - bs * 0.5, by - bs * 0.45, bx, by); g.quadraticCurveTo(bx + bs * 0.5, by - bs * 0.45, bx + bs, by - bs * 0.15); }, 0.012, 'rgba(40,40,50,0.7)');
}

// ---------------- far snow range (pale, low contrast, thin ink) ----------------
function snowRange(g) {
  const R = rng(11); let pts = [[-0.5, 4.2]];
  const keys = [[0.6, 3.5], [1.6, 3.0], [2.4, 3.3], [3.3, 2.55], [4.1, 3.15], [5.0, 3.35], [6.2, 2.9], [7.0, 2.25], [7.7, 2.7], [8.6, 3.2], [9.6, 3.0], [10.6, 3.4], [11.6, 3.1], [12.6, 3.45], [13.8, 3.2], [15.0, 3.55], [16.5, 3.8]];
  pts.push(...keys);
  for (let it = 0; it < 3; it++) { const n = [pts[0]]; for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], d = Math.hypot(bx - ax, by - ay); n.push([(ax + bx) / 2 + (R() - 0.5) * d * 0.16, (ay + by) / 2 + (R() - 0.4) * d * 0.2], pts[i]); } pts = n; }
  const prof = g => { g.moveTo(-0.5, 5); for (const p of pts) g.lineTo(...p); g.lineTo(16.5, 5); g.closePath(); };
  fs(g, prof, D('#a9b6c8', 0.35), 0.009);
  clipTo(g, prof, () => {
    // snow: down from the crest by a ragged depth
    P(g, g => { g.moveTo(-0.5, 0); for (const [x, y] of pts) g.lineTo(x, y); for (let k = pts.length - 1; k >= 0; k--) { const [x, y] = pts[k]; g.lineTo(x, y + Math.max(0.12, (4.25 - y) * (0.62 + 0.08 * Math.sin(x * 2.1) + 0.05 * Math.sin(x * 5.3)))); } g.closePath(); });
    g.fillStyle = D(T.dark ? '#a8b8d8' : '#fbf6ee', 0.12); g.fill();
    // shade: a soft cool wash on the left (away from the sun) side of each summit, fading downward — no hard blocks
    for (let k = 1; k < pts.length - 1; k++) { const [px, py] = pts[k]; if (py > pts[k - 1][1] || py > pts[k + 1][1]) continue; // local summit
      const gr = g.createLinearGradient(px, 0, px - 0.9, 0); gr.addColorStop(0, T.dark ? 'rgba(20,30,70,0.3)' : 'rgba(120,135,175,0.28)'); gr.addColorStop(1, 'rgba(120,135,175,0)');
      g.fillStyle = gr; P(g, g => { g.moveTo(px, py); g.lineTo(px - 0.9, py + 0.9); g.lineTo(px - 0.9, 4.4); g.lineTo(px, 4.4); g.closePath(); }); g.fill(); }
    if (!T.dark) { g.fillStyle = 'rgba(255,200,150,0.18)'; g.fillRect(-1, 0, 18, 5); }
    for (let k = 0; k < 60; k++) { const [px, py] = pts[Math.floor(R() * pts.length)]; const sx = px + (R() - 0.5) * 0.3, sy = py + 0.15 + R() * 0.5; so(g, g => { g.moveTo(sx, sy); g.lineTo(sx + 0.03 + R() * 0.05, sy + 0.12 + R() * 0.25); }, 0.007, 'rgba(70,85,120,0.3)'); }
    const hz = g.createLinearGradient(0, 3.4, 0, 4.4); hz.addColorStop(0, 'rgba(0,0,0,0)'); hz.addColorStop(1, mix(T.haze, '#8090a8', 0.25)); g.fillStyle = hz; g.fillRect(-1, 3, 18, 2); });
}

// ---------------- mid forest ridges (blue-green, hazy) ----------------
function tree(g, x, y, h, col, colD, lw) { // small deodar silhouette
  const w = h * 0.32;
  const f = g => { g.moveTo(x, y - h); for (let i = 1; i <= 4; i++) { const yy = y - h + h * i / 4.4, ww = w * (0.3 + i * 0.18); g.lineTo(x + ww, yy); g.lineTo(x + ww * 0.45, yy - h * 0.04); } g.lineTo(x + 0.02, y); g.lineTo(x - 0.02, y);
    for (let i = 4; i >= 1; i--) { const yy = y - h + h * i / 4.4, ww = w * (0.3 + i * 0.18); g.lineTo(x - ww * 0.45, yy - h * 0.04); g.lineTo(x - ww, yy); } g.closePath(); };
  fs(g, f, col, lw); clipTo(g, f, () => { g.fillStyle = colD; g.fillRect(x - w * 1.2, y - h, w * 1.2, h); });
}
function ridge(g, base, amp, fr, ph, col, t, R, trees) {
  const yy = x => base - Math.sin(x * fr + ph) * amp - Math.sin(x * fr * 2.7 + ph * 2) * amp * 0.3;
  const f = g => { g.moveTo(-0.5, 9); for (let x = -0.5; x <= 16.5; x += 0.2) g.lineTo(x, yy(x)); g.lineTo(16.5, 9); g.closePath(); };
  fs(g, f, D(col, t), inkW(0.2) * (1 - t * 0.6));
  if (trees) clipTo(g, f, () => { for (let x = -0.3; x < 16.3; x += 0.05 + R() * 0.06) tree(g, x, yy(x) + 0.08 + R() * 0.7, trees * (0.7 + R() * 0.6), D(col, t * 0.9), D(mix(col, '#000000', 0.25), t * 0.9), 0.006); });
  return yy;
}
function hazeBand(g, y0, y1, a) { const gr = g.createLinearGradient(0, y0, 0, y1); const [r, gg, b] = hex(T.haze); gr.addColorStop(0, `rgba(${r},${gg},${b},${a})`); gr.addColorStop(1, `rgba(${r},${gg},${b},0)`); g.fillStyle = gr; g.fillRect(-1, y0, 18, y1 - y0); }

// ---------------- terraced valley slope (left, descending toward the viewer) ----------------
const CROP = [['#d9ba3a', '#efd35a'], ['#86a24a', '#a2bc5e'], ['#9c6a3c', '#b47e4c'], ['#7e9c44', '#9cb85a'], ['#c8aa62', '#dcc27a']];
function terraces(g, R) {
  // the slope occupies the left half, from the far ridge (y~4.9) down to the frame bottom; contours curve around a spur
  const N = 14, top = 4.75, bot = 9.6;
  const yAt = (k, x) => { const t = k / N, y0 = top + (bot - top) * Math.pow(t, 1.7); return y0 + Math.pow(Math.max(0, x - 2) / 7, 2) * (0.25 + t * 1.2) - 0.06 * Math.sin(x * 0.9 + k); };
  const region = g => { g.moveTo(-0.5, 9.6); g.lineTo(-0.5, top); for (let x = -0.5; x <= 9.5; x += 0.25) g.lineTo(x, yAt(0, x)); g.lineTo(9.5, 9.6); g.closePath(); };
  clipTo(g, region, () => {
    for (let k = 0; k < N; k++) {
      const t = 1 - k / N, s = 0.25 + (k / N) * 0.9; // depth fade t, scale s
      const fieldTop = x => yAt(k, x), riseTop = x => yAt(k, x) + (yAt(k + 1, x) - yAt(k, x)) * 0.62, nextTop = x => yAt(k + 1, x);
      const [cA, cB] = CROP[(k * 3 + 1) % CROP.length];
      const fld = g => { g.moveTo(-0.5, fieldTop(-0.5)); for (let x = -0.5; x <= 10; x += 0.2) g.lineTo(x, fieldTop(x)); for (let x = 10; x >= -0.5; x -= 0.2) g.lineTo(x, riseTop(x)); g.closePath(); };
      fs(g, fld, D(cA, t * 0.8), 0);
      clipTo(g, fld, () => { const n = Math.round(60 + k * 20); for (let i = 0; i < n; i++) { const x = R() * 10, y = fieldTop(x) + R() * (riseTop(x) - fieldTop(x));
        if (cA === '#d9ba3a') { g.fillStyle = D(R() < 0.5 ? cB : '#fff2a0', t * 0.8); P(g, g => g.arc(x, y, 0.008 + s * 0.02, 0, TAU)); g.fill(); }
        else so(g, g => { g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 0.02, y - s * 0.06); }, 0.004 + s * 0.006, D(R() < 0.5 ? cB : mix(cA, '#000000', 0.2), t * 0.8)); }
        // furrow lines following the contour
        for (let f = 1; f < 3; f++) so(g, g => { for (let x = -0.5; x <= 10; x += 0.3) { const y = fieldTop(x) + (riseTop(x) - fieldTop(x)) * f / 3; x === -0.5 ? g.moveTo(x, y) : g.lineTo(x, y); } }, 0.004 + s * 0.004, D('#5a4a30', t * 0.8) + '55'); });
      // riser (pusta): dry stone, in shade (faces the viewer, sun is behind-right)
      const ris = g => { g.moveTo(-0.5, riseTop(-0.5)); for (let x = -0.5; x <= 10; x += 0.2) g.lineTo(x, riseTop(x)); for (let x = 10; x >= -0.5; x -= 0.2) g.lineTo(x, nextTop(x)); g.closePath(); };
      fs(g, ris, D('#7a6e5e', t * 0.8), 0);
      clipTo(g, ris, () => { const sh = s * 0.11; for (let x = -0.5; x < 10; x += sh * (2.4 + R() * 2.5)) { const y = riseTop(x) + R() * (nextTop(x) - riseTop(x)) * 0.8;
        fs(g, g => g.roundRect(x, y, sh * (1.0 + R() * 1.4), sh * (0.5 + R() * 0.4), sh * 0.3), D(mix('#7a6e5e', R() < 0.6 ? '#ffffff' : '#000000', 0.06 + R() * 0.1), t * 0.8), 0.002 + s * 0.003); }
        g.fillStyle = 'rgba(30,25,40,0.18)'; g.fillRect(-1, 0, 12, 10); });
      so(g, g => { for (let x = -0.5; x <= 10; x += 0.2) { const y = riseTop(x); x === -0.5 ? g.moveTo(x, y) : g.lineTo(x, y); } }, 0.004 + s * 0.012, D('#3a2e22', t * 0.7));
      // grass lip over the riser
      for (let x = -0.5; x < 10; x += 0.03 + 0.05 * (1 - s)) { const y = riseTop(x); so(g, g => { g.moveTo(x, y - 0.005); g.lineTo(x + (R() - 0.3) * 0.03 * s, y + 0.02 + R() * 0.05 * s); }, 0.003 + s * 0.006, D(R() < 0.5 ? '#5e7a3a' : '#7c9a4a', t * 0.8)); }
    }
    // a few trees standing on the terraces, sized by depth
    for (const [x, k] of [[0.7, 3], [1.3, 3], [6.8, 5], [3.4, 7], [0.4, 9]]) { const s = 0.25 + (k / N) * 0.9, y = yAt(k, x) + 0.05; tree(g, x, y, 1.1 * s, D('#3e5a3a', 1 - k / N), D('#2a4028', 1 - k / N), 0.004 + s * 0.008); }
  });
  return yAt;
}

// ---------------- the hill the village sits on (right) ----------------
const hillY = x => 5.15 + Math.pow(Math.max(0, 9.6 - x), 1.6) * 0.09 - Math.sin(x * 0.5) * 0.12; // rises to the right
function hill(g, R) {
  const f = g => { g.moveTo(5.6, 9.6); g.bezierCurveTo(5.9, 8.4, 6.6, 6.6, 8.0, hillY(8.0)); for (let x = 8.0; x <= 16.5; x += 0.2) g.lineTo(x, hillY(x)); g.lineTo(16.5, 9.6); g.closePath(); };
  fs(g, f, D('#8a9a58', 0.25), inkW(0.4));
  clipTo(g, f, () => {
    for (let i = 0; i < 3200; i++) { const x = 5.6 + R() * 11, y = hillY(x) + R() * 4.5, s = Math.min(1, (y - 5) / 3.5);
      so(g, g => { g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 0.03, y - 0.02 - s * 0.05); }, 0.004 + s * 0.006, D(R() < 0.5 ? '#6e8444' : '#a2b066', 0.25 * (1 - s))); }
    // forest cap on the hill top behind the village
    for (let x = 11.5; x < 16.5; x += 0.12 + R() * 0.1) { const y = hillY(x) + 0.1 + R() * 0.15; tree(g, x, y, 0.55 + R() * 0.35, D('#3e5a3a', 0.35), D('#2a4028', 0.35), 0.007); }
    // evening light washing across from the right
    const lg = g.createLinearGradient(16, 0, 7, 0); lg.addColorStop(0, T.dark ? 'rgba(0,0,0,0)' : 'rgba(255,210,140,0.18)'); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.fillRect(7, 4, 10, 6);
  });
}

// ---------------- 3/4 view Garhwali house ----------------
// (x, gy) = bottom-left front corner; w front width, dp side depth (recedes up-right), h wall height, s depth scale (ink + detail)
function house(g, x, gy, w, dp, h, s, o = {}) {
  const R = rng(o.seed || 1), t = o.fade || 0, lw = inkW(s);
  const dx = dp * 0.75, dy = -dp * 0.42; // side face direction
  const geru = D(o.geru || '#a24a2e', t), lime = D(o.lime || '#efe4cc', t), wood = D('#5e3a22', t), woodD = D('#3e2414', t), slate = D('#6e7278', t);
  const gTop = gy - h * 0.42, top = gy - h; // geru band to gTop, limewash above
  // ---- side face (sunlit, right) ----
  const side = g => { g.moveTo(x + w, gy); g.lineTo(x + w + dx, gy + dy); g.lineTo(x + w + dx, top + dy); g.lineTo(x + w, top); g.closePath(); };
  fs(g, side, lime, lw);
  clipTo(g, side, () => {
    P(g, g => { g.moveTo(x + w, gy); g.lineTo(x + w + dx, gy + dy); g.lineTo(x + w + dx, gTop + dy); g.lineTo(x + w, gTop); g.closePath(); }); g.fillStyle = geru; g.fill();
    for (let k = 0; k < 18 * s; k++) { const u = R(), v = R(); const px = x + w + dx * u, py = gy + dy * u - (gy - gTop) * v; so(g, g => g.rect(px, py, 0.1 * s, 0.05 * s), 0.003 + 0.002 * s, 'rgba(60,25,15,0.15)'); } // stones showing through
    if (!T.dark) { g.fillStyle = 'rgba(255,214,150,0.22)'; g.fillRect(x + w - 1, top - 2, dx + 2, h + 4); } // warm sun on this face
    // one small window on the side
    const wx = x + w + dx * 0.45, wy = top + h * 0.3 + dy * 0.45; P(g, g => { g.moveTo(wx, wy); g.lineTo(wx + dx * 0.18, wy + dy * 0.18); g.lineTo(wx + dx * 0.18, wy + dy * 0.18 + h * 0.18); g.lineTo(wx, wy + h * 0.18); g.closePath(); });
    g.fillStyle = o.lit ? '#f2b860' : woodD; g.fill(); g.lineWidth = lw * 0.7; g.strokeStyle = K; g.stroke();
  });
  // ---- front face (in light shade) ----
  const front = g => g.rect(x, top, w, h);
  fs(g, front, lime, lw);
  clipTo(g, front, () => {
    g.fillStyle = geru; g.fillRect(x, gTop, w, gy - gTop);
    so(g, g => { g.moveTo(x, gTop); g.lineTo(x + w, gTop); }, lw * 0.8);
    // tibari: carved wooden verandah across the upper floor (3 arches)
    const tb = top + h * 0.12, th = h * 0.36, n = o.bays || 3;
    fs(g, g => g.rect(x + w * 0.08, tb, w * 0.84, th), wood, lw * 0.8);
    for (let i = 0; i < n; i++) { const bw = w * 0.84 / n, bx = x + w * 0.08 + bw * i;
      const arch = g => { g.moveTo(bx + bw * 0.14, tb + th * 0.92); g.lineTo(bx + bw * 0.14, tb + th * 0.42); g.quadraticCurveTo(bx + bw * 0.14, tb + th * 0.12, bx + bw * 0.5, tb + th * 0.1); g.quadraticCurveTo(bx + bw * 0.86, tb + th * 0.12, bx + bw * 0.86, tb + th * 0.42); g.lineTo(bx + bw * 0.86, tb + th * 0.92); g.closePath(); };
      fs(g, arch, o.lit ? '#e8a850' : '#1e140c', lw * 0.6); }
    fs(g, g => g.rect(x + w * 0.06, tb + th * 0.72, w * 0.88, th * 0.08), woodD, lw * 0.5); // railing
    if (s > 0.5) for (let bx = x + w * 0.1; bx < x + w * 0.92; bx += 0.09 * s) so(g, g => { g.moveTo(bx, tb + th * 0.8); g.lineTo(bx, tb + th * 0.95); }, lw * 0.5, woodD);
    // door with marigold toran + swastik, small windows
    const dw = w * 0.2, dh = (gy - gTop) * 0.78, ddx = x + w * (o.doorAt ?? 0.4);
    fs(g, g => g.rect(ddx - dw * 0.12, gy - dh - dw * 0.12, dw * 1.24, dh + dw * 0.12), wood, lw * 0.7);
    fs(g, g => g.rect(ddx, gy - dh, dw, dh), o.open ? '#120c08' : woodD, lw * 0.6);
    if (!o.open) so(g, g => { g.moveTo(ddx + dw / 2, gy - dh); g.lineTo(ddx + dw / 2, gy); }, lw * 0.5);
    if (s > 0.45) { for (let k = 0; k < 7; k++) { const fx = ddx - dw * 0.1 + k * dw * 1.2 / 6; g.fillStyle = D(k % 2 ? '#f0a020' : '#e86a10', t); P(g, g => g.arc(fx, gy - dh - dw * 0.1 + Math.sin(k / 6 * Math.PI) * dw * 0.12, dw * 0.08, 0, TAU)); g.fill(); }
      for (const sx of [ddx - dw * 0.45, ddx + dw * 1.45]) { const ss = dw * 0.12, sy = gy - dh * 0.6; so(g, g => { g.moveTo(sx, sy - ss); g.lineTo(sx, sy + ss); g.moveTo(sx - ss, sy); g.lineTo(sx + ss, sy); g.moveTo(sx, sy - ss); g.lineTo(sx + ss, sy - ss); g.moveTo(sx + ss, sy); g.lineTo(sx + ss, sy + ss); g.moveTo(sx, sy + ss); g.lineTo(sx - ss, sy + ss); g.moveTo(sx - ss, sy); g.lineTo(sx - ss, sy - ss); }, lw * 0.6, D('#b8241e', t)); } }
    for (const wxp of o.windows ?? [0.12, 0.76]) { const wx0 = x + w * wxp, wy0 = gTop + (gy - gTop) * 0.25, ww = w * 0.11, wh = (gy - gTop) * 0.35;
      fs(g, g => g.rect(wx0, wy0, ww, wh), o.lit ? '#f2b860' : woodD, lw * 0.6); fs(g, g => g.rect(wx0 - ww * 0.15, wy0 - ww * 0.15, ww * 1.3, ww * 0.15), wood, lw * 0.4); }
    // maize cobs hanging under the eave
    if (s > 0.5 && o.maize !== false) for (let k = 0; k < 6; k++) { const mx = x + w * 0.62 + k * w * 0.045; fs(g, g => g.ellipse(mx, top + h * 0.1, w * 0.016, h * 0.05, 0, 0, TAU), D('#e6a830', t), lw * 0.3); }
    g.fillStyle = 'rgba(40,30,60,0.16)'; g.fillRect(x, top, w, h); // the front is out of the sun
    const eg = g.createLinearGradient(0, top, 0, top + h * 0.25); eg.addColorStop(0, 'rgba(0,0,0,0.35)'); eg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = eg; g.fillRect(x, top, w, h * 0.25); // eave shadow
  });
  // ---- hipped slate roof in 3/4 ----
  const ov = w * 0.1, rh = h * 0.42;
  const A = [x - ov, top + ov * 0.25], B = [x + w + ov, top + ov * 0.25], Cc = [x + w + dx + ov * 0.6, top + dy - ov * 0.1], Dd = [x + dx - ov * 0.4, top + dy - ov * 0.1];
  const r1 = [x + w * 0.3 + dx * 0.5, top + dy * 0.5 - rh], r2 = [x + w * 0.7 + dx * 0.5, top + dy * 0.5 - rh];
  const frontSlope = g => { g.moveTo(...A); g.lineTo(...B); g.lineTo(...r2); g.lineTo(...r1); g.closePath(); };
  const sideSlope = g => { g.moveTo(...B); g.lineTo(...Cc); g.lineTo(...r2); g.closePath(); };
  const backL = g => { g.moveTo(...A); g.lineTo(...r1); g.lineTo(...Dd); g.closePath(); };
  fs(g, backL, D(mix('#6e7278', '#000000', 0.3), t), lw);
  const slab = (f, base, rows, lit) => { fs(g, f, base, lw); clipTo(g, f, () => { const yMin = Math.min(r1[1], r2[1]) - 0.1, yMax = Math.max(A[1], B[1], Cc[1]) + 0.1;
      for (let r = 1; r < rows; r++) { const y = yMin + (yMax - yMin) * r / rows; let xx = x - ov - R() * 0.2 * s;
        while (xx < x + w + dx + ov) { const sw = (0.12 + R() * 0.12) * s * 1.6; fs(g, g => { g.moveTo(xx, y - 0.01 * s); g.quadraticCurveTo(xx + sw / 2, y + 0.04 * s, xx + sw, y - 0.01 * s); }, mix(base, R() < 0.5 ? '#ffffff' : '#000000', R() * 0.15), 0.003 + 0.004 * s); xx += sw; } }
      if (lit && !T.dark) { g.fillStyle = 'rgba(255,205,140,0.25)'; g.fillRect(x - 2, top - 3, w + dx + 4, h + 4); } }); };
  slab(frontSlope, slate, Math.round(6 + 4 * s), false);
  slab(sideSlope, D('#7e8288', t), Math.round(5 + 3 * s), true);
  so(g, g => { g.moveTo(...r1); g.lineTo(...r2); g.moveTo(...B); g.lineTo(...r2); }, lw * 1.6, D('#3a3c40', t)); // ridge + hip slabs
  if (o.smoke) chimneySmoke(g, (r1[0] + r2[0]) / 2 - w * 0.1, r1[1] + rh * 0.3, s, o.smokeT || 0);
  return { x0: x, x1: x + w + dx, gy, gyR: gy + dy };
}
function castShadow(g, x0, x1, gy, len, s) { // long evening shadow to the lower-left on the ground
  g.fillStyle = T.shadow; P(g, g => { g.moveTo(x0, gy); g.lineTo(x1, gy); g.lineTo(x1 - len, gy + len * 0.22); g.lineTo(x0 - len * 1.1, gy + len * 0.22); g.closePath(); }); g.fill();
}
function chimneySmoke(g, x, y, s, tt) {
  for (let i = 0; i < 9; i++) { const k = i / 8, px = x - k * 1.6 * s - Math.sin(k * 4 + tt) * 0.1 * s, py = y - k * 1.6 * s, r = (0.08 + k * 0.32) * s;
    const gr = g.createRadialGradient(px, py, 0, px, py, r); const a = 0.38 * (1 - k); gr.addColorStop(0, T.dark ? `rgba(120,130,160,${a})` : `rgba(235,230,225,${a})`); gr.addColorStop(1, 'rgba(235,230,225,0)');
    g.fillStyle = gr; P(g, g => g.arc(px, py, r, 0, TAU)); g.fill(); }
}
function mandir(g, x, gy, s, t) { // small stone shikhara temple with saffron flag
  const lw = inkW(s), st = D('#d8ccb4', t);
  fs(g, g => g.rect(x - 0.5 * s, gy - 0.18 * s, 1.0 * s, 0.18 * s), D('#b0a48c', t), lw);
  fs(g, g => g.rect(x - 0.35 * s, gy - 0.8 * s, 0.7 * s, 0.62 * s), st, lw);
  fs(g, g => { g.moveTo(x - 0.4 * s, gy - 0.8 * s); g.bezierCurveTo(x - 0.38 * s, gy - 1.5 * s, x - 0.12 * s, gy - 1.85 * s, x, gy - 1.95 * s); g.bezierCurveTo(x + 0.12 * s, gy - 1.85 * s, x + 0.38 * s, gy - 1.5 * s, x + 0.4 * s, gy - 0.8 * s); g.closePath(); }, st, lw);
  clipTo(g, g => { g.moveTo(x - 0.4 * s, gy - 0.8 * s); g.bezierCurveTo(x - 0.38 * s, gy - 1.5 * s, x - 0.12 * s, gy - 1.85 * s, x, gy - 1.95 * s); g.bezierCurveTo(x + 0.12 * s, gy - 1.85 * s, x + 0.38 * s, gy - 1.5 * s, x + 0.4 * s, gy - 0.8 * s); g.closePath(); }, () => {
    for (let k = 1; k < 6; k++) so(g, g => { g.moveTo(x - 0.5 * s, gy - 0.8 * s - k * 0.2 * s); g.lineTo(x + 0.5 * s, gy - 0.8 * s - k * 0.2 * s); }, lw * 0.4, 'rgba(80,60,40,0.5)');
    g.fillStyle = 'rgba(40,30,60,0.22)'; g.fillRect(x - 0.5 * s, gy - 2 * s, 0.45 * s, 1.3 * s); });
  fs(g, g => { g.moveTo(x - 0.12 * s, gy - 0.18 * s); g.lineTo(x - 0.12 * s, gy - 0.5 * s); g.quadraticCurveTo(x, gy - 0.62 * s, x + 0.12 * s, gy - 0.5 * s); g.lineTo(x + 0.12 * s, gy - 0.18 * s); g.closePath(); }, '#1a120c', lw * 0.6);
  fs(g, g => g.arc(x, gy - 1.98 * s, 0.05 * s, 0, TAU), D('#d8a030', t), lw * 0.5);
  so(g, g => { g.moveTo(x, gy - 1.95 * s); g.lineTo(x, gy - 2.6 * s); }, lw * 0.6);
  fs(g, g => { g.moveTo(x, gy - 2.6 * s); g.lineTo(x - 0.45 * s, gy - 2.48 * s); g.lineTo(x, gy - 2.36 * s); g.closePath(); }, D('#f08a1c', t * 0.6), lw * 0.5);
}

// ---------------- the path: from the viewer's feet up into the village ----------------
// centre line + half-width as functions of v (0 = near/bottom, 1 = far/village)
const pathC = v => { const x = 6.3 + 3.2 * v - 1.1 * Math.sin(v * Math.PI * 1.1); const y = 9.6 - 3.55 * Math.pow(v, 0.8); return [x, y]; };
const pathW = v => 1.5 * Math.pow(1 - v, 1.4) + 0.12;
function path(g, R) {
  const L = [], Rr = []; for (let i = 0; i <= 40; i++) { const v = i / 40, [cx, cy] = pathC(v), w = pathW(v); L.push([cx - w, cy]); Rr.push([cx + w * 0.9, cy]); }
  const f = g => { g.moveTo(...L[0]); for (const p of L) g.lineTo(...p); for (let i = Rr.length - 1; i >= 0; i--) g.lineTo(...Rr[i]); g.closePath(); };
  fs(g, f, C('#b8946a'), 0);
  clipTo(g, f, () => {
    // flat stones set in the earth, shrinking with distance
    // flat stones set in the earth, shrinking with distance - packed WITHOUT overlap (overlapping outlines turned into bubbles in close-ups)
    const st = []; for (let k = 0; k < 6000 && st.length < 700; k++) { const v = Math.pow(R(), 1.3), [cx, cy] = pathC(v), w = pathW(v), x = cx + (R() - 0.5) * 1.9 * w, sc = 1 - v;
      const sw = (0.07 + R() * 0.12) * (0.2 + sc), sh = sw * 0.42, y = cy + (R() - 0.5) * 0.05, a = (R() - 0.5) * 0.3;
      if (st.some(o => { const dx = (x - o.x) / (sw + o.sw), dy = (y - o.y) / (sh + o.sh); return dx * dx + dy * dy < 0.62; })) continue;
      st.push({ x, y, sw, sh, a, v, sc, col: D(mix('#a49a8a', R() < 0.5 ? '#ffffff' : '#000000', R() * 0.18), v * 0.4) }); }
    st.sort((p, q) => p.y - q.y);
    for (const o of st) { fs(g, g => g.ellipse(o.x, o.y, o.sw, o.sh, o.a, 0, TAU), o.col, 0.002 + o.sc * 0.0045);
      g.fillStyle = 'rgba(255,245,225,0.18)'; P(g, g => g.ellipse(o.x - o.sw * 0.2, o.y - o.sh * 0.3, o.sw * 0.55, o.sh * 0.35, o.a, 0, TAU)); g.fill(); }
    // worn centre (lighter) and edges (darker)
    for (let i = 0; i < 40; i++) { const v = i / 40, [cx, cy] = pathC(v), w = pathW(v); g.fillStyle = 'rgba(255,235,200,0.06)'; g.fillRect(cx - w * 0.4, cy - 0.05, w * 0.8, 0.12); }
    if (!T.dark) { const lg = g.createLinearGradient(10, 6, 4, 9.6); lg.addColorStop(0, 'rgba(255,220,160,0.25)'); lg.addColorStop(1, 'rgba(0,0,0,0.12)'); g.fillStyle = lg; g.fillRect(0, 5, 16, 5); }
  });
  so(g, g => { g.moveTo(...L[0]); for (const p of L) g.lineTo(...p); }, 0.02, 'rgba(40,28,18,0.7)');
  so(g, g => { g.moveTo(...Rr[0]); for (const p of Rr) g.lineTo(...p); }, 0.02, 'rgba(40,28,18,0.7)');
  return { L, Rr };
}
function dryWall(g, pts, R, h0) { // dry-stone wall following a list of points (near = bigger stones)
  for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; const s = Math.max(0.15, (ay - 5.6) / 4), hh = h0 * s;
    for (let r = 0; r < 3; r++) { const u = R(); const x = ax + (bx - ax) * u, y = ay + (by - ay) * u - hh * (r + 0.5) / 3;
      fs(g, g => g.roundRect(x - hh * 0.35, y - hh * 0.16, hh * (0.55 + R() * 0.3), hh * 0.32, hh * 0.08), C(mix('#9c927e', R() < 0.5 ? '#ffffff' : '#000000', R() * 0.2)), 0.004 + s * 0.01); } }
}

// ---------------- props ----------------
function kyari(g, x, gy, w, d, s) { const R = rng(Math.round(x * 7));
  const f = g => { g.moveTo(x, gy + d * 0.5); g.lineTo(x + w, gy + d * 0.5); g.lineTo(x + w + d * 0.8, gy - d * 0.5); g.lineTo(x + d * 0.8, gy - d * 0.5); g.closePath(); };
  fs(g, f, C('#8a6a48'), inkW(s) * 0.6);
  clipTo(g, f, () => { for (let r = 0; r < 5; r++) { const yy = gy + d * 0.5 - (r + 0.5) * d / 5, xo = (r + 0.5) / 5 * d * 0.8;
    for (let k = 0; k < 14; k++) { const px = x + xo + k * w / 13; g.fillStyle = C(R() < 0.5 ? '#5e8a3a' : '#7aa64a'); P(g, g => g.ellipse(px, yy - 0.02 * s, 0.05 * s, 0.03 * s, 0, 0, TAU)); g.fill(); } } });
}
function patal(g, x, gy, w, d, s) { // slate-slab courtyard in perspective (front edge at gy+d*0.4)
  const R = rng(Math.round(x * 13)), f = g => { g.moveTo(x, gy + d * 0.5); g.lineTo(x + w, gy + d * 0.5); g.lineTo(x + w + d * 0.8, gy - d * 0.2); g.lineTo(x + d * 0.6, gy - d * 0.2); g.closePath(); };
  fs(g, f, C('#9a9a9c'), inkW(s) * 0.7);
  clipTo(g, f, () => { for (let r = 0; r < 4; r++) for (let k = 0; k < 9; k++) { const px = x + k * w / 8 + r * d * 0.18 + (R() - 0.5) * 0.1, py = gy + d * 0.5 - (r + 1) * d * 0.18;
    so(g, g => { g.moveTo(px, py); g.lineTo(px + w / 8 * (0.8 + R() * 0.3), py + (R() - 0.5) * 0.02); g.moveTo(px, py); g.lineTo(px + d * 0.14, py + d * 0.18); }, 0.003 + 0.004 * s, 'rgba(50,50,60,0.5)'); }
    if (!T.dark) { g.fillStyle = 'rgba(255,215,160,0.18)'; g.fillRect(x, gy - d, w + d, d * 2); } });
}
function footpath(g, pts) { // flat trodden ribbon [x, y, halfWidthInY] — lies ON the ground, so its width is mostly vertical
  const f = g => { g.moveTo(pts[0][0], pts[0][1] - pts[0][2]); for (const [x, y, w] of pts) g.lineTo(x, y - w); for (let i = pts.length - 1; i >= 0; i--) g.lineTo(pts[i][0], pts[i][1] + pts[i][2]); g.closePath(); };
  fs(g, f, C('#b49470'), 0.008); }
function bush(g, x, y, s) { const R = rng(Math.round(x * 31)); const cs = []; for (let i = 0; i < 5; i++) cs.push([x + (i - 2) * 0.16 * s + (R() - 0.5) * 0.1 * s, y - (0.12 + R() * 0.18) * s, (0.14 + R() * 0.08) * s]);
  for (const [cx, cy, r] of cs) so(g, g => g.arc(cx, cy, r, 0, TAU), inkW(s) * 1.6, K);
  P(g, g => { for (const [cx, cy, r] of cs) { g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, TAU); } }); g.fillStyle = C('#4a6634'); g.fill();
  clipTo(g, g => { for (const [cx, cy, r] of cs) { g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, TAU); } }, () => { g.fillStyle = C('#2e4422'); P(g, g => g.ellipse(x - 0.1 * s, y, 0.5 * s, 0.18 * s, 0, 0, TAU)); g.fill(); for (let i = 0; i < 30 * s; i++) { g.fillStyle = C(R() < 0.5 ? '#5e7e40' : '#3a5428'); P(g, g => g.ellipse(x + (R() - 0.5) * 0.8 * s, y - R() * 0.4 * s, 0.03 * s, 0.015 * s, R() * 3, 0, TAU)); g.fill(); } }); }
function cow(g, x, gy, s, dir = 1) {
  g.save(); g.translate(x, gy); g.scale(dir * s, s); const body = C('#5a3424'), bodyD = C('#3e2218'), lw = 0.02;
  const leg = (lx, c) => { fs(g, g => g.roundRect(lx - 0.045, -0.6, 0.09, 0.6, 0.03), c, lw * 0.7); fs(g, g => g.rect(lx - 0.045, -0.06, 0.09, 0.06), '#1e1410', lw * 0.5); };
  leg(-0.36, bodyD); leg(0.3, bodyD);
  fs(g, g => { g.moveTo(-0.52, -0.98); g.bezierCurveTo(-0.66, -0.9, -0.64, -0.62, -0.5, -0.56); g.bezierCurveTo(-0.3, -0.5, -0.1, -0.44, 0.12, -0.5); g.bezierCurveTo(0.32, -0.54, 0.44, -0.6, 0.48, -0.74); g.lineTo(0.5, -0.98); g.quadraticCurveTo(0.44, -1.12, 0.32, -1.08); g.bezierCurveTo(0.1, -1.02, -0.3, -1.06, -0.52, -0.98); g.closePath(); }, body, lw);
  fs(g, g => { g.moveTo(0.3, -1.08); g.quadraticCurveTo(0.42, -1.22, 0.5, -1.06); g.closePath(); }, body, lw * 0.7);
  fs(g, g => { g.moveTo(0.46, -1.0); g.bezierCurveTo(0.58, -1.1, 0.72, -1.04, 0.78, -0.92); g.lineTo(0.86, -0.72); g.quadraticCurveTo(0.86, -0.62, 0.76, -0.63); g.bezierCurveTo(0.68, -0.7, 0.58, -0.76, 0.48, -0.8); g.closePath(); }, body, lw * 0.7);
  fs(g, g => g.ellipse(-0.18, -0.86, 0.12, 0.08, 0.3, 0, TAU), C('#efe6d6'), 0);
  so(g, g => { g.moveTo(0.68, -1.04); g.quadraticCurveTo(0.66, -1.16, 0.74, -1.2); }, 0.03, C('#d8c8a8'));
  leg(-0.26, body); leg(0.4, body);
  so(g, g => { g.moveTo(-0.6, -0.92); g.quadraticCurveTo(-0.7, -0.6, -0.66, -0.3); }, 0.02, bodyD);
  g.restore();
}
function clothes(g, x0, x1, y, s) { const lw = inkW(s);
  so(g, g => { g.moveTo(x0, y); g.quadraticCurveTo((x0 + x1) / 2, y + 0.12 * s, x1, y); }, lw * 0.6, '#2a2018');
  so(g, g => { g.moveTo(x0, y - 0.05); g.lineTo(x0, y + 1.1 * s); g.moveTo(x1, y - 0.05); g.lineTo(x1, y + 1.1 * s); }, lw * 1.4, C('#5e3a22'));
  const items = [['#c0242a', 0.34, 0.55], ['#f2ece0', 0.22, 0.4], ['#2a5aa0', 0.22, 0.46], ['#e8a020', 0.18, 0.3]];
  let xx = x0 + 0.08 * s; for (const [c, w, h] of items) { const sag = Math.sin((xx - x0) / (x1 - x0) * Math.PI) * 0.12 * s;
    fs(g, g => { g.moveTo(xx, y + sag); g.lineTo(xx + w * s, y + sag); g.lineTo(xx + w * s * 0.95, y + sag + h * s); g.quadraticCurveTo(xx + w * s * 0.5, y + sag + h * s * 1.06, xx + w * s * 0.05, y + sag + h * s); g.closePath(); }, C(c), lw * 0.6);
    xx += w * s + 0.05 * s; }
}
function tulsi(g, x, gy, s) { const lw = inkW(s);
  fs(g, g => g.rect(x - 0.22 * s, gy - 0.5 * s, 0.44 * s, 0.5 * s), C('#efe4cc'), lw); fs(g, g => g.rect(x - 0.26 * s, gy - 0.56 * s, 0.52 * s, 0.07 * s), C('#a24a2e'), lw * 0.7);
  fs(g, g => g.rect(x - 0.06 * s, gy - 0.32 * s, 0.12 * s, 0.14 * s), '#1a120c', lw * 0.5); g.fillStyle = '#ffcc55'; P(g, g => g.arc(x, gy - 0.24 * s, 0.025 * s, 0, TAU)); g.fill();
  for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.28; so(g, g => { g.moveTo(x, gy - 0.56 * s); g.lineTo(x + Math.cos(a) * 0.3 * s, gy - 0.56 * s + Math.sin(a) * 0.36 * s); }, lw * 0.6, C('#3e6a30')); g.fillStyle = C('#4e8a3a'); P(g, g => g.arc(x + Math.cos(a) * 0.3 * s, gy - 0.56 * s + Math.sin(a) * 0.36 * s, 0.05 * s, 0, TAU)); g.fill(); }
}

// ---------------- near frame: a big banj oak on the left, grass + rocks along the bottom ----------------
const teelaShape = g => { g.moveTo(-0.5, 7.75); g.bezierCurveTo(1.6, 7.4, 4.6, 7.55, 6.5, 8.3); g.bezierCurveTo(7.3, 8.62, 7.8, 9.15, 8.0, 9.7); g.lineTo(-0.5, 9.7); g.closePath(); };
function teela(g) { // NEAR grassy knoll right in front of the camera (o.teela): people stand on it BIG and look out over the valley + village
  const R = rng(77); g.fillStyle = T.shadow; P(g, g => { g.moveTo(-0.5, 7.6); g.bezierCurveTo(1.6, 7.25, 4.6, 7.4, 6.7, 8.15); g.lineTo(6.5, 8.3); g.bezierCurveTo(4.6, 7.55, 1.6, 7.4, -0.5, 7.75); g.closePath(); }); g.fill();
  fs(g, teelaShape, C('#7b8c48'), 0);
  clipTo(g, teelaShape, () => { const gr = g.createLinearGradient(0, 7.5, 0, 9.7); gr.addColorStop(0, 'rgba(255,240,190,0.12)'); gr.addColorStop(1, 'rgba(20,30,10,0.35)'); g.fillStyle = gr; g.fillRect(-1, 7, 10, 3);
    for (let i = 0; i < 900; i++) { const x = -0.5 + R() * 8.6, y = 7.5 + R() * 2.3, l = 0.12 + R() * 0.22, a = -Math.PI / 2 + (R() - 0.5) * 0.7;
      so(g, g => { g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 0.03, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); }, 0.012, C(['#5e7236', '#8fa052', '#4c5e2a', '#a4ae5e'][i % 4])); }
    for (let i = 0; i < 60; i++) { const x = R() * 7.5, y = 7.8 + R() * 1.8; g.fillStyle = C(R() < 0.5 ? '#f2d24a' : '#f4efe2'); P(g, g => g.arc(x, y, 0.025 + R() * 0.02, 0, TAU)); g.fill(); }
    for (const [x, y, w] of [[0.9, 9.2, 0.7], [5.9, 9.35, 0.55], [6.9, 9.1, 0.35]]) { fs(g, g => { g.moveTo(x - w, y + 0.2); g.bezierCurveTo(x - w, y - w * 0.5, x - w * 0.3, y - w * 0.62, x + w * 0.2, y - w * 0.55); g.bezierCurveTo(x + w * 0.8, y - w * 0.45, x + w, y - w * 0.1, x + w, y + 0.2); g.closePath(); }, C('#8e877a'), 0.025);
      g.fillStyle = 'rgba(0,0,0,0.18)'; P(g, g => g.ellipse(x + w * 0.45, y, w * 0.45, w * 0.35, 0, 0, TAU)); g.fill(); } });
  so(g, g => { g.moveTo(-0.5, 7.75); g.bezierCurveTo(1.6, 7.4, 4.6, 7.55, 6.5, 8.3); g.bezierCurveTo(7.3, 8.62, 7.8, 9.15, 8.0, 9.7); }, 0.03, 'rgba(30,30,15,0.85)');
}
function frameTree(g, R) {
  const bark = C('#3a2a1e');
  const trunk = g => { g.moveTo(-0.5, 9.6); g.lineTo(0.95, 9.6); g.bezierCurveTo(0.8, 7.6, 1.0, 5.0, 0.9, 2.6); g.bezierCurveTo(0.85, 1.4, 1.0, 0.4, 1.2, -0.5); g.lineTo(-0.5, -0.5); g.closePath(); };
  so(g, g => { g.moveTo(0.9, 3.0); g.bezierCurveTo(1.6, 2.4, 2.5, 2.0, 3.6, 1.7); }, 0.11, K); so(g, g => { g.moveTo(0.9, 3.0); g.bezierCurveTo(1.6, 2.4, 2.5, 2.0, 3.6, 1.7); }, 0.07, bark);
  fs(g, trunk, bark, 0.03);
  clipTo(g, trunk, () => { for (let i = 0; i < 50; i++) { const y = R() * 9.6, x = R() * 1.1; so(g, g => { g.moveTo(x, y); g.quadraticCurveTo(x + 0.04, y + 0.2, x - 0.02, y + 0.4 + R() * 0.3); }, 0.012, 'rgba(0,0,0,0.4)'); }
    if (!T.dark) { const lg = g.createLinearGradient(0.5, 0, 1.0, 0); lg.addColorStop(0, 'rgba(255,190,120,0)'); lg.addColorStop(1, 'rgba(255,190,120,0.3)'); g.fillStyle = lg; g.fillRect(0, 0, 1.2, 9.6); } });
  // canopy: a union of round leaf masses across the top-left corner
  const cs = []; for (let i = 0; i < 26; i++) { const u = i / 25; cs.push([-0.4 + u * 5.0 + (R() - 0.5) * 0.4, -0.1 + Math.pow(u, 2) * 1.6 + (R() - 0.5) * 0.35 + (u < 0.3 ? R() * 1.4 : 0), 0.55 - u * 0.25 + R() * 0.15]); }
  cs.push([3.7, 1.55, 0.32], [3.2, 1.8, 0.26]);
  const uni = g => { for (const [x, y, r] of cs) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } };
  for (const [x, y, r] of cs) so(g, g => g.arc(x, y, r, 0, TAU), 0.05, K);
  P(g, uni); g.fillStyle = C('#2a3c24'); g.fill();
  clipTo(g, uni, () => { for (let i = 0; i < 700; i++) { const [x, y, r] = cs[Math.floor(R() * cs.length)], a = R() * TAU, d = Math.sqrt(R()) * r;
      fs(g, g => g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.06, 0.03, R() * 3, 0, TAU), C(R() < 0.5 ? '#3a5230' : '#1f2e1a'), 0.005); }
    if (!T.dark) { const lg = g.createLinearGradient(0, -0.5, 4.5, 2.5); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(255,190,110,0.16)'); g.fillStyle = lg; g.fillRect(-1, -1, 7, 4); } });
}
function fgGrass(g, R) {
  const blade = (x, base, h, lean, wd, col) => fs(g, g => { g.moveTo(x - wd, base); g.quadraticCurveTo(x - wd * 0.6 + lean * 0.3, base - h * 0.6, x + lean, base - h); g.quadraticCurveTo(x + wd * 0.6 + lean * 0.3, base - h * 0.6, x + wd, base); g.closePath(); }, col, 0.012);
  // near ground strips either side of the path
  for (const [cx, n, s, base] of [[2.0, 36, 1.2, 9.6], [14.4, 30, 1.1, 9.6], [9.2, 10, 0.55, 9.6]]) for (let i = 0; i < n; i++) blade(cx + (R() - 0.5) * 3.2 * s, base, (0.3 + R() * 0.7) * s, (R() - 0.5) * 0.5 * s, 0.035 * s, C(R() < 0.5 ? '#3a4e2a' : '#56703a'));
  // rocks
  for (const [x, y, r] of [[4.6, 9.3, 0.32], [11.4, 9.2, 0.4]]) { const f = g => { g.moveTo(x - r, y + r * 0.3); g.quadraticCurveTo(x - r * 0.9, y - r * 0.6, x - r * 0.1, y - r * 0.7); g.quadraticCurveTo(x + r * 0.8, y - r * 0.65, x + r, y + r * 0.3); g.closePath(); };
    fs(g, f, C('#8a8478'), 0.022); clipTo(g, f, () => { g.fillStyle = 'rgba(30,30,50,0.3)'; g.fillRect(x - r, y - r, r * 0.9, r * 2); if (!T.dark) { g.fillStyle = 'rgba(255,210,150,0.3)'; g.fillRect(x + r * 0.3, y - r, r, r * 2); } }); }
}

// ================= the whole plate =================
export function drawGaon(g, o = {}) {
  T = TIMES[o.time || 'shaam']; g.lineJoin = g.lineCap = 'round';
  const R = rng(7), tt = o.t || 0;
  sky(g, o);
  snowRange(g);
  ridge(g, 4.45, 0.35, 0.45, 1.2, '#5a7a68', 0.3, R, 0.22);
  hazeBand(g, 4.35, 5.0, 0.25);
  ridge(g, 4.9, 0.4, 0.6, 2.6, '#4e6e5e', 0.25, R, 0.32);
  hazeBand(g, 4.85, 5.4, 0.15);
  terraces(g, R);
  hill(g, R);
  // village, back to front (higher on the slope = further = smaller + hazier)
  mandir(g, 8.25, hillY(8.25) + 0.12, 0.42, 0.3);
  house(g, 8.75, 5.78, 0.85, 0.5, 0.58, 0.3, { seed: 2, fade: 0.42, lit: T.dark, maize: false });
  house(g, 10.25, 5.62, 0.95, 0.55, 0.64, 0.32, { seed: 3, fade: 0.4, geru: '#9a4e34', lit: T.dark, smoke: true, smokeT: tt });
  house(g, 13.1, 5.5, 1.0, 0.55, 0.66, 0.33, { seed: 4, fade: 0.38, lit: false });
  // patal aangan in front of the mid houses + footpaths branching off the main path
  patal(g, 8.9, 6.55, 2.0, 0.32, 0.5); patal(g, 11.3, 6.35, 2.1, 0.32, 0.52); patal(g, 12.2, 8.0, 3.6, 0.55, 0.95);
    kyari(g, 8.7, 8.55, 1.7, 0.45, 0.8); kyari(g, 13.9, 6.85, 1.1, 0.3, 0.55); // kitchen-garden plots (rows of mooli/palak)
  for (const [x, y, s2] of [[6.3, 8.3, 0.9], [6.8, 7.4, 0.7], [7.4, 6.6, 0.55], [7.9, 5.9, 0.45], [5.9, 9.2, 1.0]]) bush(g, x, y, s2);
  castShadow(g, 9.1, 11.0, 6.55, 0.8, 0.5);
  house(g, 9.1, 6.55, 1.35, 0.75, 0.95, 0.48, { seed: 5, fade: 0.22, lime: '#f2ead8', lit: T.dark });
  castShadow(g, 11.5, 13.6, 6.35, 0.9, 0.52);
  house(g, 11.5, 6.35, 1.45, 0.8, 1.0, 0.5, { seed: 6, fade: 0.2, geru: '#a85a32', lit: false, smoke: true, smokeT: tt + 2 });
  clothes(g, 10.3, 11.8, 6.85, 0.55);
  cow(g, 11.3, 7.55, 0.5, -1);
  // the hero house: nearest, right of the path (Aama's), partly cropped by the frame edge
  castShadow(g, 12.7, 16.5, 8.0, 2.0, 1);
  house(g, 12.7, 8.0, 2.4, 1.3, 1.85, 0.9, { seed: 7, open: o.open, lit: T.dark, smoke: true, smokeT: tt + 4, bays: 3, windows: [0.1] });
  tulsi(g, 12.2, 8.25, 0.7); o.mark?.('door');
  path(g, R); o.mark?.('walkway');
  // dry-stone wall along the outer (valley) edge of the path, near part
  const wallPts = []; for (let i = 0; i <= 30; i++) { const v = i / 30 * 0.75, [cx, cy] = pathC(v), w = pathW(v); wallPts.push([cx - w - 0.05, cy]); }
  dryWall(g, wallPts.concat([]).reverse(), R, 0.42);
  fgGrass(g, R);
  if (o.teela) teela(g);
  frameTree(g, R);
  o.mark?.('end'); // keep-clear QC compares here, before the global light/vignette
  // final unifying light: warm glow from the sun side + gentle vignette
  if (!T.dark) { const gl = g.createRadialGradient(T.sunX, T.sunY, 0.5, T.sunX, T.sunY, 12); gl.addColorStop(0, 'rgba(255,200,120,0.18)'); gl.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gl; g.fillRect(0, 0, 16, 9); }
  const vg = g.createRadialGradient(8, 4.8, 5, 8, 4.8, 10.5); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, T.dark ? 'rgba(0,0,10,0.55)' : 'rgba(30,15,10,0.35)'); g.fillStyle = vg; g.fillRect(0, 0, 16, 9);
}

// ---------------- stage: where people may stand + how tall they are (user, 7 Dec 2026, step 6) ----------------
// personH calibrated on TWO doors of this plate: hero house door (gy 8.0, 0.61 tall) and the mid house doors (gy 6.55, 0.31 tall);
// an adult is ~1.12 x a pahadi door -> both give 0.226 x (y - 5.0). (The old gaon2test put a 3.4-tall Tara at y 8.95 = taller than the
// two-storey hero house: giants.) People are small in the wide; dialogue shots zoom in a lot, so the test renders only the shot's crop of
// the plate at full resolution (see gaon2test.js).
const HERO = { x: 12.7, gy: 8.0, w: 2.4, h: 1.85 }, heroDoor = (() => { const gTop = HERO.gy - HERO.h * 0.42, dh = (HERO.gy - gTop) * 0.78, dw = HERO.w * 0.2, ddx = HERO.x + HERO.w * 0.4; return { x: ddx, y: HERO.gy - dh, w: dw, h: dh }; })();
export const GAON2_STAGE = {
  horizon: 5.0,
  personH: y => 0.226 * (y - 5.0),
  ground: g => { g.moveTo(5.6, 9.6); g.bezierCurveTo(5.9, 8.4, 6.6, 6.6, 8.0, hillY(8.0)); for (let x = 8.0; x <= 16.5; x += 0.2) g.lineTo(x, hillY(x)); g.lineTo(16.5, 9.6); g.closePath();
    for (let i = 0; i <= 40; i++) { const v = i / 40, [x, y] = pathC(v); i ? g.lineTo(x - pathW(v), y) : g.moveTo(x - pathW(v), y); } for (let i = 40; i >= 0; i--) { const v = i / 40, [x, y] = pathC(v); g.lineTo(x + pathW(v) * 0.9, y); } g.closePath(); },
  path: pathC, pathW, door: heroDoor,
  // camera framings (cx, cy = view centre, zoom 1 = whole plate)
  // wide = EMPTY establishing only (people there are <15% of the frame -> size QC fails). With people use: aangan / raasta (tight on them)
  // or teela (o.teela: a near knoll in front of the camera, people stand on it big, the valley + village stay visible behind them).
  shots: { wide: { cx: 8, cy: 4.5, zoom: 1 }, aangan: { cx: 13.4, cy: 7.78, zoom: 9.0 }, raasta: { cx: 6.5, cy: 8.36, zoom: 7.0 }, teela: { cx: 8, cy: 4.5, zoom: 1, opts: { teela: true } } },
  teela: { ground: teelaShape, personH: y => 5.6 + (y - 8.6) * 2.0 }, // near-camera ground: its own (much bigger) perspective
  clear: {
    walkway: g => { for (let i = 0; i <= 40; i++) { const v = i / 40, [x, y] = pathC(v); i ? g.lineTo(x - pathW(v) * 0.85, y) : g.moveTo(x - pathW(v) * 0.85, y); } for (let i = 40; i >= 0; i--) { const v = i / 40, [x, y] = pathC(v); g.lineTo(x + pathW(v) * 0.75, y); } g.closePath(); },
    door: g => g.rect(heroDoor.x + 0.03, heroDoor.y + 0.03, heroDoor.w - 0.06, heroDoor.h - 0.06),
  },
};
