// KONKAN VILLAGE PLATE (Maharashtra Coast, 9 Dec 2026)
// Built from 17 Wikimedia Commons CC photos (data/regions/konkan.md):
//   Orange-ochre plastered Konkan house over red jambha laterite stone plinth + sloped Mangalore tile roof + marigold toran,
//   circular Peepal chabutara (par) wrapped in red sacred kalava thread, roadside yellow-white Gramdevta shrine, coconut & mango groves,
//   and tambdi-mati (red laterite) village bazaar road.
import { TAU, rng } from './lib.js';
export const HZ = 5.35, WL = 6.25;
let T = {};
const P = (g, f) => { g.beginPath(); f(g); };
const K = '#1b1210';

function mix(a, b, t) {
  const h = x => parseInt(x, 16), p = c => [h(c.slice(1, 3)), h(c.slice(3, 5)), h(c.slice(5, 7))];
  const [r1, g1, b1] = p(a), [r2, g2, b2] = p(b), f = (u, v) => Math.round(u + (v - u) * t);
  return `rgb(${f(r1, r2)},${f(g1, g2)},${f(b1, b2)})`;
}
const D = (col, t) => mix(col, T.haze, Math.max(0, Math.min(0.82, t)));
function fs(g, f, fill, lw = 0.022, ink = K) { P(g, f); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { P(g, f); g.lineWidth = lw; g.strokeStyle = ink; g.stroke(); } }
function so(g, f, lw = 0.02, ink = K) { P(g, f); g.lineWidth = lw; g.strokeStyle = ink; g.stroke(); }
function clipTo(g, f, fn) { g.save(); P(g, f); g.clip(); fn(); g.restore(); }

const TIMES = {
  din:     { sky: ['#68a5d6', '#b8d9ec', '#f0e7cf'], sunX: 12.2, sunY: 1.8, warm: 'rgba(255,244,205,', haze: '#c2d8e4', hill: '#5d7a72', tree: '#2f5a2c', field: '#5a8e36', field2: '#467428', soil: '#b96944', soil2: '#964e2e', jambha: '#8b4128', shadow: 'rgba(28,20,16,0.28)', dark: false },
  sandhya: { sky: ['#496494', '#ba7e70', '#f4b876'], sunX: 12.9, sunY: 4.3, warm: 'rgba(255,172,82,', haze: '#cfa58c', hill: '#4d546a', tree: '#274426', field: '#4d7332', field2: '#395a24', soil: '#a85a3a', soil2: '#824026', jambha: '#7c3620', shadow: 'rgba(32,16,20,0.34)', dark: false },
  raat:    { sky: ['#0a1024', '#162448', '#273c64'], sunX: 12.6, sunY: 1.5, warm: 'rgba(170,200,255,', haze: '#1a2a48', hill: '#142038', tree: '#112218', field: '#162b1f', field2: '#0f1e15', soil: '#392620', soil2: '#241612', jambha: '#2b1612', shadow: 'rgba(0,0,12,0.54)', dark: true },
};

// ---------------- Sky + Sahyadri Ghats ----------------
function sky(g) {
  const gr = g.createLinearGradient(0, 0, 0, HZ + 0.25);
  gr.addColorStop(0, T.sky[0]); gr.addColorStop(0.55, T.sky[1]); gr.addColorStop(1, T.sky[2]);
  g.fillStyle = gr; g.fillRect(-1, -1, 18, HZ + 1.5);
  if (T.dark) {
    const R = rng(19); g.fillStyle = 'rgba(235,245,255,0.75)';
    for (let i = 0; i < 60; i++) { P(g, g => g.arc(R() * 16, R() * 3.8, 0.012 + R() * 0.014, 0, TAU)); g.fill(); }
    const mx = T.sunX, my = T.sunY;
    const mg = g.createRadialGradient(mx, my, 0.1, mx, my, 2.2);
    mg.addColorStop(0, 'rgba(235,245,255,0.46)'); mg.addColorStop(1, 'rgba(120,160,220,0)');
    g.fillStyle = mg; P(g, g => g.arc(mx, my, 2.2, 0, TAU)); g.fill();
    fs(g, g => g.arc(mx, my, 0.35, 0, TAU), '#eef4ff', 0);
  } else {
    const sg = g.createRadialGradient(T.sunX, T.sunY, 0.1, T.sunX, T.sunY, 4.2);
    sg.addColorStop(0, T.warm + '0.42)'); sg.addColorStop(1, T.warm + '0)');
    g.fillStyle = sg; g.fillRect(0, 0, 16, HZ + 0.5);
  }
  // Smooth painterly merged clouds (zero overlapping oval rings)
  for (const [cx, cy, s] of [[2.8, 1.5, 1.15], [7.6, 1.15, 0.95], [11.8, 1.95, 1.18], [14.8, 1.3, 0.85]]) {
    const cp = g => {
      g.moveTo(cx - 1.15 * s, cy + 0.16 * s);
      g.bezierCurveTo(cx - 1.25 * s, cy - 0.04 * s, cx - 0.88 * s, cy - 0.16 * s, cx - 0.56 * s, cy - 0.12 * s);
      g.bezierCurveTo(cx - 0.42 * s, cy - 0.34 * s, cx + 0.12 * s, cy - 0.36 * s, cx + 0.34 * s, cy - 0.16 * s);
      g.bezierCurveTo(cx + 0.72 * s, cy - 0.22 * s, cx + 1.18 * s, cy - 0.04 * s, cx + 1.12 * s, cy + 0.16 * s);
      g.bezierCurveTo(cx + 0.65 * s, cy + 0.24 * s, cx - 0.65 * s, cy + 0.24 * s, cx - 1.15 * s, cy + 0.16 * s);
      g.closePath();
    };
    const cg = g.createLinearGradient(0, cy - 0.36 * s, 0, cy + 0.24 * s);
    if (T.dark) {
      cg.addColorStop(0, 'rgba(148,172,218,0.20)'); cg.addColorStop(0.65, 'rgba(90,115,165,0.10)'); cg.addColorStop(1, 'rgba(50,70,115,0.0)');
    } else {
      cg.addColorStop(0, 'rgba(255,232,202,0.58)'); cg.addColorStop(0.62, 'rgba(235,182,154,0.32)'); cg.addColorStop(1, 'rgba(210,152,135,0.0)');
    }
    P(g, cp); g.fillStyle = cg; g.fill();
  }
  // Smooth Sahyadri hills ridge
  P(g, g => {
    g.moveTo(-0.5, HZ + 0.1);
    g.bezierCurveTo(2.4, 4.35, 5.1, 4.60, 7.6, 4.82);
    g.bezierCurveTo(10.2, 4.44, 13.0, 4.24, 16.5, 4.65);
    g.lineTo(16.5, HZ + 0.2); g.closePath();
  });
  g.fillStyle = D(T.hill, 0.56); g.fill();
}

function coconutFar(g, x, y, s, lean, R) {
  const tx = x + lean * s, ty = y - 1.8 * s;
  so(g, g => { g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.35 * s, y - 0.9 * s, tx, ty); }, 0.06 * s, D('#52463c', 0.45));
  for (let i = 0; i < 6; i++) {
    const a = -2.7 + i * 0.55 + (R() - 0.5) * 0.15, L = (0.45 + R() * 0.15) * s;
    so(g, g => { g.moveTo(tx, ty); g.quadraticCurveTo(tx + Math.cos(a) * L * 0.6, ty + Math.sin(a) * L * 0.4, tx + Math.cos(a) * L, ty + Math.sin(a) * L + 0.14 * s); }, 0.044 * s, D(T.tree, 0.4));
  }
}

function farLine(g, R) {
  // Smooth Konkan mango & coconut treeline behind village
  P(g, g => {
    g.moveTo(-0.5, HZ + 0.05);
    for (let x = -0.5; x <= 16.5; x += 0.8) {
      const h = HZ - 0.38 - Math.sin(x * 0.95) * 0.13 - Math.cos(x * 2.1) * 0.07;
      g.quadraticCurveTo(x + 0.4, h - 0.11, x + 0.8, h);
    }
    g.lineTo(16.5, HZ + 0.2); g.closePath();
  });
  g.fillStyle = D(T.tree, 0.45); g.fill();
  for (let i = 0; i < 15; i++) coconutFar(g, 0.5 + i * 1.05 + R() * 0.3, HZ - 0.1, 0.56 + R() * 0.28, (R() - 0.4) * 0.45, R);
  // Green orchard strip cleanly behind laterite plaza
  const fg = g.createLinearGradient(0, HZ, 0, 6.2);
  fg.addColorStop(0, T.field); fg.addColorStop(1, T.field2);
  g.fillStyle = fg; g.fillRect(-0.5, HZ, 17, 0.95);
  // Subtle rounded earth bund
  fs(g, g => {
    g.moveTo(-0.5, 5.75);
    for (let x = 0; x <= 16.5; x += 1.5) g.lineTo(x, 5.75 + Math.sin(x * 0.6) * 0.02);
    g.lineTo(16.5, 5.81); g.lineTo(-0.5, 5.81); g.closePath();
  }, D('#86593c', 0.25), 0);
}

function groundBase(g, R) {
  // Warm undulating red laterite tambdi-mati ground (subtle soft stone flecks, no heavy dark polka ovals)
  const gg = g.createLinearGradient(0, 6.08, 0, 9.2);
  gg.addColorStop(0, T.soil); gg.addColorStop(1, T.soil2);
  g.fillStyle = gg; g.fillRect(-0.5, 6.08, 17, 3.2);
  g.fillStyle = T.dark ? 'rgba(0,0,0,0.20)' : 'rgba(110,48,24,0.13)';
  for (let i = 0; i < 42; i++) { P(g, g => g.ellipse(R() * 16, 6.45 + R() * 2.4, 0.14 + R() * 0.28, 0.025 + R() * 0.025, 0, 0, TAU)); g.fill(); }
}

// Laterite village bazaar path (right -> centre -> house courtyard)
export function pathC(v) { return [15.5 - v * 12.6, 8.65 - v * 2.0 + Math.sin(v * 3.2) * 0.14]; }
const pathW = v => 0.46 + (1 - v) * 0.52;

function lateriteRoad(g, R) {
  const lp = g => {
    for (let i = 0; i <= 40; i++) { const v = i / 40, [x, y] = pathC(v); i ? g.lineTo(x - pathW(v), y) : g.moveTo(x - pathW(v), y); }
    for (let i = 40; i >= 0; i--) { const v = i / 40, [x, y] = pathC(v); g.lineTo(x + pathW(v), y); }
    g.closePath();
  };
  const rg = g.createLinearGradient(0, 6.4, 0, 9.0);
  rg.addColorStop(0, T.dark ? '#38251f' : '#c06d44'); rg.addColorStop(1, T.dark ? '#281813' : '#9c5231');
  fs(g, lp, rg, 0);
  clipTo(g, lp, () => {
    g.fillStyle = T.dark ? 'rgba(0,0,0,0.22)' : 'rgba(105,46,24,0.26)';
    for (let i = 0; i < 70; i++) { const v = R(), [px, py] = pathC(v); P(g, g => g.ellipse(px + (R() - 0.5) * pathW(v) * 1.4, py + (R() - 0.5) * 0.16, 0.12 + R() * 0.26, 0.035, 0, 0, TAU)); g.fill(); }
  });
}

// ---------------- Konkan Mangalore-Tiled House with Red Jambha Plinth & Marigold Toran (r01/r02/r05) ----------------
function konkanHouse(g, x, y, w, h, { lit = false, open = false, wedding = true } = {}) {
  const wall = T.dark ? '#443530' : '#df9b62', wallS = T.dark ? '#302420' : '#bc7744';
  const jambha = T.jambha, roof = T.dark ? '#2b1b18' : '#7b3324', roofD = T.dark ? '#1c110f' : '#582016';
  fs(g, g => g.ellipse(x + w * 0.5, y + 0.06, w * 0.62, 0.16, 0, 0, TAU), T.shadow, 0);
  // Warm verandah interior backdrop
  fs(g, g => g.roundRect(x + 0.04, y - h, w - 0.08, h, 0.06), wall);
  // Red Jambha laterite stone lower plinth
  fs(g, g => g.roundRect(x - 0.14, y - h * 0.28, w + 0.28, h * 0.28 + 0.05, 0.05), jambha);
  for (let bx = x; bx < x + w; bx += 0.42) so(g, g => { g.moveTo(bx, y - h * 0.28); g.lineTo(bx, y + 0.04); }, 0.012, 'rgba(30,12,8,0.45)');
  so(g, g => { g.moveTo(x - 0.12, y - h * 0.14); g.lineTo(x + w + 0.12, y - h * 0.14); }, 0.012, 'rgba(30,12,8,0.45)');
  // Oata verandah steps (left clear for door)
  const dx = x + w * 0.55;
  fs(g, g => g.roundRect(dx - 0.36, y - 0.14, 0.72, 0.14, 0.04), T.dark ? '#3b241d' : '#964c34');
  fs(g, g => g.roundRect(dx - 0.42, y - 0.04, 0.84, 0.09, 0.04), T.dark ? '#2b1812' : '#7a3c28');
  // Main doorway & glowing teak window
  fs(g, g => g.roundRect(dx - 0.22, y - h * 0.82, 0.44, h * 0.68, 0.03), open ? '#221410' : '#4e2c1c');
  if (open && lit) {
    const gl = g.createRadialGradient(dx, y - h * 0.48, 0.02, dx, y - h * 0.48, 0.85);
    gl.addColorStop(0, 'rgba(255,212,115,0.65)'); gl.addColorStop(1, 'rgba(255,165,65,0)');
    g.fillStyle = gl; P(g, g => g.arc(dx, y - h * 0.48, 0.85, 0, TAU)); g.fill();
  }
  if (wedding) { // Marigold orange-yellow toran festival arch over door
    for (let i = 0; i < 9; i++) {
      const mx = dx - 0.24 + i * 0.06, my = y - h * 0.80 + Math.sin(i / 8 * Math.PI) * 0.06;
      fs(g, g => g.arc(mx, my, 0.032, 0, TAU), i % 2 ? '#e88e20' : '#f4c030', 0.008);
    }
  }
  const wx = x + w * 0.22, wy = y - h * 0.76;
  fs(g, g => g.roundRect(wx - 0.18, wy, 0.38, 0.46, 0.03), lit ? '#e5ae52' : '#4a3226');
  for (let b = 1; b < 4; b++) so(g, g => { g.moveTo(wx - 0.18 + b * 0.095, wy); g.lineTo(wx - 0.18 + b * 0.095, wy + 0.46); }, 0.012, '#3a2218');
  // Slim wooden verandah posts cleanly framing (no window overlap)
  for (const px of [x + 0.06, x + w * 0.40, x + w * 0.76, x + w - 0.06]) {
    fs(g, g => g.roundRect(px - 0.032, y - h, 0.064, h - h * 0.25, 0.02), '#4e2e1e');
  }
  // Hipped Mangalore tiled roof
  const rf = g => {
    g.moveTo(x - 0.36, y - h + 0.06);
    g.lineTo(x + 0.35, y - h - 0.82);
    g.lineTo(x + w - 0.35, y - h - 0.82);
    g.lineTo(x + w + 0.36, y - h + 0.06);
    g.quadraticCurveTo(x + w * 0.5, y - h + 0.14, x - 0.36, y - h + 0.06);
    g.closePath();
  };
  fs(g, rf, roof);
  clipTo(g, rf, () => {
    g.fillStyle = roofD; g.fillRect(x + w * 0.52, y - h - 1, w, 1.2);
    for (let ry = y - h - 0.72; ry < y - h + 0.1; ry += 0.13) so(g, g => { g.moveTo(x - 0.4, ry); g.lineTo(x + w + 0.4, ry); }, 0.010, 'rgba(20,8,4,0.38)');
    for (let rx = x - 0.25; rx < x + w + 0.35; rx += 0.22) so(g, g => { g.moveTo(rx, y - h - 0.84); g.lineTo(rx - 0.08, y - h + 0.12); }, 0.008, 'rgba(20,8,4,0.32)');
  });
  // Shadow wall side + lived-in Konkan verandah props (brass/clay water pots, parked rustic cycle wheel, drying cloth line)
  g.fillStyle = wallS; P(g, g => { g.rect(x + w * 0.78, y - h + 0.04, w * 0.20, h * 0.68); }); g.fill();
  // Earthen matka + brass kalash sitting on left jambha plinth corner
  fs(g, g => g.ellipse(x + 0.38, y - h * 0.28 - 0.14, 0.14, 0.15, 0, 0, TAU), T.dark ? '#482a20' : '#a84e32', 0.014);
  fs(g, g => g.ellipse(x + 0.38, y - h * 0.28 - 0.29, 0.07, 0.03, 0, 0, TAU), T.dark ? '#5a3628' : '#b85c3a', 0.012);
  fs(g, g => g.ellipse(x + 0.60, y - h * 0.28 - 0.10, 0.095, 0.10, 0, 0, TAU), T.dark ? '#6a5220' : '#d6a036', 0.012);
  // Subtle threshold rangoli dots on front bottom step
  if (wedding) {
    for (let i = -2; i <= 2; i++) fs(g, g => g.arc(dx + i * 0.09, y + 0.08, 0.018, 0, TAU), i % 2 ? '#e85038' : '#f4eedc', 0);
  }
  // Parked village bicycle & stacked wicker tokri basket along right wall outside step clear-zone
  const cy = y - 0.02, cx0 = x + w * 0.85, cx1 = cx0 + 0.56;
  for (const bx of [cx0, cx1]) {
    so(g, g => g.arc(bx, cy - 0.18, 0.18, 0, TAU), 0.024, T.dark ? '#18181c' : '#2e343d');
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; so(g, g => { g.moveTo(bx - Math.cos(a) * 0.16, cy - 0.18 - Math.sin(a) * 0.16); g.lineTo(bx + Math.cos(a) * 0.16, cy - 0.18 + Math.sin(a) * 0.16); }, 0.008, 'rgba(180,190,200,0.45)'); }
  }
  so(g, g => { g.moveTo(cx0, cy - 0.18); g.lineTo(cx0 + 0.24, cy - 0.42); g.lineTo(cx1 - 0.08, cy - 0.42); g.lineTo(cx0 + 0.26, cy - 0.18); g.closePath(); }, 0.024, T.dark ? '#1b3b30' : '#25604d');
  so(g, g => { g.moveTo(cx1 - 0.10, cy - 0.50); g.lineTo(cx1, cy - 0.18); }, 0.022, '#22242a');
}

// ---------------- Hero Ancient Peepal Tree + Circular Chabutara Par + Sacred Red Kalava Thread (r13) ----------------
function peepalChabutara(g, x, y, s = 1) {
  const stone = T.dark ? '#383d46' : '#afa69a', stoneD = T.dark ? '#252930' : '#857d72';
  const bark = T.dark ? '#281f1a' : '#5e4638', barkD = T.dark ? '#18120e' : '#3d2c22';
  const leaf = T.dark ? '#173620' : '#3f7e34', leafL = T.dark ? '#244d2e' : '#60a648';
  fs(g, g => g.ellipse(x, y + 0.12 * s, 1.55 * s, 0.34 * s, 0, 0, TAU), T.shadow, 0);
  // Circular masonry par platform (2 tiers cleanly behind path)
  fs(g, g => g.ellipse(x, y, 1.38 * s, 0.32 * s, 0, 0, TAU), stoneD);
  fs(g, g => { g.moveTo(x - 1.38 * s, y); g.lineTo(x - 1.38 * s, y - 0.34 * s); g.lineTo(x + 1.38 * s, y - 0.34 * s); g.lineTo(x + 1.38 * s, y); g.closePath(); }, stone);
  fs(g, g => g.ellipse(x, y - 0.34 * s, 1.38 * s, 0.28 * s, 0, 0, TAU), T.dark ? '#48505c' : '#c4bbb0');
  // Small front step
  fs(g, g => g.roundRect(x - 0.32 * s, y - 0.16 * s, 0.64 * s, 0.22 * s, 0.04), stoneD);
  // Gnarled Peepal trunk + spreading roots
  const tr = g => {
    g.moveTo(x - 0.44 * s, y - 0.30 * s);
    g.bezierCurveTo(x - 0.32 * s, y - 0.8 * s, x - 0.26 * s, y - 1.6 * s, x - 0.36 * s, y - 2.35 * s);
    g.lineTo(x + 0.36 * s, y - 2.35 * s);
    g.bezierCurveTo(x + 0.28 * s, y - 1.6 * s, x + 0.34 * s, y - 0.8 * s, x + 0.48 * s, y - 0.30 * s);
    g.quadraticCurveTo(x, y - 0.22 * s, x - 0.44 * s, y - 0.30 * s);
    g.closePath();
  };
  fs(g, tr, bark);
  clipTo(g, tr, () => {
    g.fillStyle = barkD; g.fillRect(x + 0.08 * s, y - 2.4 * s, 0.5 * s, 2.2 * s);
    for (let i = -3; i <= 3; i++) so(g, g => { g.moveTo(x + i * 0.09 * s, y - 2.3 * s); g.quadraticCurveTo(x + i * 0.06 * s, y - 1.2 * s, x + i * 0.11 * s, y - 0.34 * s); }, 0.012 * s, 'rgba(20,10,6,0.45)');
  });
  // Sacred red Kalava thread wound around Peepal trunk (prop tie-in!)
  for (let k = 0; k < 4; k++) {
    const ty = y - (1.02 + k * 0.06) * s;
    so(g, g => { g.moveTo(x - 0.30 * s, ty); g.quadraticCurveTo(x, ty + 0.06 * s, x + 0.31 * s, ty - 0.01 * s); }, 0.028 * s, '#c82020');
  }
  // Tiny vermilion stone niche at tree base
  fs(g, g => g.roundRect(x - 0.12 * s, y - 0.52 * s, 0.24 * s, 0.20 * s, 0.03), T.dark ? '#5a221c' : '#d84e2a');
  // Wide rounded heart-leaf Peepal canopy
  for (const [bx, by, rx, ry, col] of [
    [x - 1.05 * s, y - 2.55 * s, 0.92 * s, 0.55 * s, leaf],
    [x + 1.02 * s, y - 2.50 * s, 0.95 * s, 0.56 * s, leaf],
    [x - 0.48 * s, y - 3.12 * s, 0.98 * s, 0.60 * s, leafL],
    [x + 0.52 * s, y - 3.06 * s, 0.95 * s, 0.58 * s, leaf],
    [x,            y - 2.72 * s, 1.15 * s, 0.62 * s, leafL],
  ]) {
    fs(g, g => g.ellipse(bx, by, rx, ry, 0, 0, TAU), col, 0.020 * s);
  }
  // Hanging aerial tendrils + leaf clusters
  const R = rng(47);
  for (let i = 0; i < 48; i++) {
    const lx = x + (R() - 0.5) * 3.1 * s, ly = y - (2.15 + R() * 1.4) * s;
    fs(g, g => { g.moveTo(lx, ly - 0.06 * s); g.quadraticCurveTo(lx + 0.06 * s, ly, lx, ly + 0.07 * s); g.quadraticCurveTo(lx - 0.06 * s, ly, lx, ly - 0.06 * s); g.closePath(); }, R() < 0.4 ? leafL : leaf, 0.008 * s);
  }
}

// Small Konkan Roadside Gramdevta Shrine (r17)
function shrine(g, x, y, s = 1) {
  const w = 0.72 * s, h = 0.85 * s;
  fs(g, g => g.ellipse(x, y + 0.04 * s, 0.5 * s, 0.11 * s, 0, 0, TAU), T.shadow, 0);
  fs(g, g => g.roundRect(x - w * 0.5, y - h, w, h, 0.03), T.dark ? '#484844' : '#ece4cf');
  fs(g, g => { g.moveTo(x - w * 0.58, y - h); g.quadraticCurveTo(x, y - h - 0.55 * s, x + w * 0.58, y - h); g.closePath(); }, T.dark ? '#5a4e1e' : '#eab634');
  fs(g, g => g.roundRect(x - 0.14 * s, y - h * 0.58, 0.28 * s, h * 0.58, 0.08 * s), '#261812');
  so(g, g => { g.moveTo(x, y - h - 0.55 * s); g.lineTo(x, y - h - 0.85 * s); }, 0.02 * s, '#c82020');
  fs(g, g => { g.moveTo(x, y - h - 0.85 * s); g.lineTo(x + 0.24 * s, y - h - 0.76 * s); g.lineTo(x, y - h - 0.68 * s); g.closePath(); }, '#e85222', 0.01);
}

// Curving pinnate coconut palms + lush tropical banana clump
function coconut(g, x, y, tx, ty, s = 1, seed = 1) {
  const R = rng(seed);
  so(g, g => { g.moveTo(x, y); g.quadraticCurveTo((x + tx) * 0.45, (y + ty) * 0.5, tx, ty); }, 0.13 * s, T.dark ? '#2c221c' : '#6c5242');
  for (let k = 0; k < 3; k++) fs(g, g => g.arc(tx + (k - 1) * 0.06 * s, ty + 0.08 * s, 0.055 * s, 0, TAU), T.dark ? '#28361c' : '#5e7e34', 0.01 * s);
  for (let i = 0; i < 7; i++) {
    const a = -2.85 + i * 0.52 + (R() - 0.5) * 0.12, L = (1.15 + R() * 0.28) * s;
    const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L + 0.32 * s;
    const cx = (tx + ex) * 0.5, cy = ty + Math.sin(a) * L * 0.28 - 0.08 * s;
    so(g, g => { g.moveTo(tx, ty); g.quadraticCurveTo(cx, cy, ex, ey); }, 0.045 * s, T.dark ? '#17361c' : '#356a28');
    for (let j = 1; j <= 8; j++) {
      const u = j / 9, bx = (1 - u) * (1 - u) * tx + 2 * (1 - u) * u * cx + u * u * ex, by = (1 - u) * (1 - u) * ty + 2 * (1 - u) * u * cy + u * u * ey;
      const dx = Math.cos(a) * 0.16 * s, dy = (0.22 - u * 0.08) * s;
      so(g, g => { g.moveTo(bx, by); g.quadraticCurveTo(bx + dx * 0.3, by + dy * 0.4, bx + dx * 0.4, by + dy); }, 0.022 * s, T.dark ? '#1e4222' : '#427c30');
    }
  }
}

function banana(g, x, y, s = 1, seed = 21) {
  fs(g, g => g.ellipse(x, y + 0.04 * s, 0.48 * s, 0.11 * s, 0, 0, TAU), T.shadow, 0);
  const fronds = [
    [-2.55, 1.15, -1], [-2.05, 1.35, -1], [-1.55, 1.40, 1], [-1.05, 1.28, 1], [-0.55, 1.05, 1]
  ];
  for (const [ang, L, side] of fronds) {
    const sy = y - 0.52 * s, lx = x + Math.cos(ang) * L * s, ly = sy + Math.sin(ang) * L * s + 0.18 * s;
    const cx = x + Math.cos(ang) * L * 0.55 * s, cy = sy + Math.sin(ang) * L * 0.38 * s - 0.22 * s;
    const blade = g => {
      g.moveTo(x, sy);
      g.quadraticCurveTo(cx - side * 0.18 * s, cy - 0.14 * s, lx, ly);
      g.quadraticCurveTo(cx + side * 0.20 * s, cy + 0.16 * s, x, sy + 0.06 * s);
      g.closePath();
    };
    fs(g, blade, T.dark ? '#1b4022' : '#4a8e32', 0.016 * s);
    so(g, g => { g.moveTo(x, sy); g.quadraticCurveTo(cx, cy, lx, ly); }, 0.014 * s, T.dark ? '#2b5e34' : '#74b448');
  }
  fs(g, g => g.roundRect(x - 0.09 * s, y - 0.60 * s, 0.18 * s, 0.62 * s, 0.05), T.dark ? '#243a1c' : '#58823c');
}

function smoke(g, x, y, s) {
  for (let i = 0; i < 8; i++) {
    const k = i / 7, px = x + k * 1.2 * s, py = y - k * 1.4 * s, r = (0.08 + k * 0.28) * s;
    const gr = g.createRadialGradient(px, py, 0, px, py, r);
    gr.addColorStop(0, `rgba(175,170,164,${0.30 * (1 - k)})`); gr.addColorStop(1, 'rgba(175,170,164,0)');
    g.fillStyle = gr; P(g, g => g.arc(px, py, r, 0, TAU)); g.fill();
  }
}

function light(g) {
  if (!T.dark) {
    const gl = g.createRadialGradient(T.sunX, T.sunY, 0.5, T.sunX, T.sunY, 13);
    gl.addColorStop(0, T.warm + '0.16)'); gl.addColorStop(1, T.warm + '0)');
    g.fillStyle = gl; g.fillRect(-2, -2, 20, 13);
  }
  const vg = g.createRadialGradient(8, 4.8, 5, 8, 4.8, 10.5);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, T.dark ? 'rgba(0,0,10,0.56)' : 'rgba(30,20,10,0.28)');
  g.fillStyle = vg; g.fillRect(-2, -2, 20, 13);
}

export function drawKonkan(g, o = {}) {
  T = TIMES[o.time || 'sandhya']; g.lineJoin = g.lineCap = 'round';
  const R = rng(28);
  sky(g);
  farLine(g, R);
  groundBase(g, R);
  coconut(g, 0.85, 6.08, 0.35, 2.55, 0.9, 1);
  coconut(g, 5.9, 6.06, 6.45, 2.75, 0.86, 2);
  coconut(g, 13.8, 6.10, 14.35, 2.65, 0.92, 3);
  // Konkan roadside yellow-white shrine (right-far background)
  shrine(g, 12.6, 6.20, 0.95);
  // Konkan Jambha + Mangalore tiled wedding house (left)
  konkanHouse(g, 1.7, 6.22, 3.6, 1.38, { lit: T.dark || o.time === 'sandhya', open: o.open, wedding: true });
  if (!T.dark && !o.live) smoke(g, 2.4, 3.65, 0.72);
  o.mark?.('door');
  // Hero Peepal Tree + circular Chabutara Par + sacred red kalava (right-centre behind road)
  peepalChabutara(g, 8.75, 6.22, 0.98);
  lateriteRoad(g, R);
  o.mark?.('walkway');
  // Banana clump safely left of road
  if (!o.live) banana(g, 0.75, 7.80, 0.96, 21);
  o.mark?.('end');
  light(g);
}

export function drawKonkanPart(g, part, o = {}) {
  T = TIMES[o.time || 'sandhya']; g.lineJoin = g.lineCap = 'round';
  if (part === 'banana') { banana(g, 0.75, 7.80, 0.96, 21); g.save(); g.globalCompositeOperation = 'source-atop'; light(g); g.restore(); }
}

export const KONKAN_LIVE = {
  banana: { x: 0.75, y: 7.80, box: [-0.8, 4.5, 2.8, 8.5] },
  smoke: { x: 2.4, y: 3.65, s: 0.72 },
  lamp: { x: 3.68, y: 5.75, r: 1.0 },
  sky: [2.4, 3.8],
  dark: () => !!T.dark,
};

export const KONKAN_STAGE = {
  horizon: HZ,
  personH: y => 1.05 * (y - HZ),
  ground: g => { g.moveTo(-0.5, HZ + 0.55); g.lineTo(16.5, HZ + 0.55); g.lineTo(16.5, 9.5); g.lineTo(-0.5, 9.5); g.closePath(); },
  water: null,
  shots: {
    wide: { cx: 8.0, cy: 4.5, zoom: 1.0 },
    chowk: { cx: 4.4, cy: 6.25, zoom: 1.85 },
    peepal: { cx: 8.2, cy: 6.25, zoom: 1.85 },
    close: { cx: 8.2, cy: 6.2, zoom: 2.2 },
  },
  path: pathC,
  clear: {
    walkway: g => {
      for (let i = 0; i <= 40; i++) { const v = i / 40, [x, y] = pathC(v); i ? g.lineTo(x - pathW(v) * 0.85, y) : g.moveTo(x - pathW(v) * 0.85, y); }
      for (let i = 40; i >= 0; i--) { const v = i / 40, [x, y] = pathC(v); g.lineTo(x + pathW(v) * 0.78, y); }
      g.closePath();
    },
    door: g => g.rect(1.7 + 3.6 * 0.55 - 0.22, 6.22 - 1.38 * 0.82, 0.44, 1.38 * 0.68),
  },
};
