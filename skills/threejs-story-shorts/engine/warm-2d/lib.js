import * as THREE from 'three';

export const TAU = Math.PI * 2;
export const INK = '#3a2314';
export const LW = 0.032;
export const PPU = 260;

// ---------- math ----------
export const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const seg = (t, a, b) => ease((t - a) / (b - a));
export const lerp = (a, b, k) => a + (b - a) * k;
export const bump = (t, a, b) => { const k = clamp((t - a) / (b - a)); return Math.sin(k * Math.PI); };
// piecewise keyframes [[t,v],...] eased
export function keys(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) return lerp(ks[i - 1][1], ks[i][1], ease((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0])));
  return ks[ks.length - 1][1];
}

export function shadeCol(hex, amt) {
  const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, clamp(hsl.l + amt)); return '#' + c.getHexString();
}

// ---------- canvas drawing ----------
let speckSeed = 1;
function speckle(g, [x, y, w, h], dens = 900) {
  const R = rng(speckSeed++);
  const n = Math.min(4000, Math.floor(w * h * dens));
  for (let i = 0; i < n; i++) {
    g.fillStyle = R() < 0.6 ? `rgba(60,30,12,${0.05 + R() * 0.07})` : `rgba(255,240,210,${0.04 + R() * 0.06})`;
    const r = 0.002 + R() * 0.006;
    g.fillRect(x + R() * w, y + R() * h, r, r);
  }
}
// fill a path, add brush shading + paper speckle inside, stroke outline
export function shape(g, path, fill, o = {}) {
  g.beginPath(); path(g); g.fillStyle = fill; g.fill();
  if (o.box && o.shade !== false) {
    g.save(); g.clip();
    const [x, y, w, h] = o.box;
    const gr = g.createLinearGradient(x, y + h, x + w * 0.8, y);
    gr.addColorStop(0, 'rgba(70,32,12,0.30)'); gr.addColorStop(0.5, 'rgba(70,32,12,0.0)');
    gr.addColorStop(0.85, 'rgba(255,235,200,0.0)'); gr.addColorStop(1, 'rgba(255,235,200,0.18)');
    g.fillStyle = gr; g.fillRect(x, y, w, h);
    speckle(g, o.box, o.dens);
    g.restore();
  }
  if (o.line !== false) { g.beginPath(); path(g); g.lineWidth = o.lw || LW; g.strokeStyle = o.ink || INK; g.stroke(); }
}
export function line(g, pts, lw = LW, col = INK) {
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.lineWidth = lw; g.strokeStyle = col; g.stroke();
}

export function canvasTex(wU, hU, ppu, draw) {
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.round(wU * ppu)); c.height = Math.max(2, Math.round(hU * ppu));
  const g = c.getContext('2d'); g.scale(c.width / wU, c.height / hU);
  g.lineJoin = 'round'; g.lineCap = 'round';
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
// plane whose pivot (px,py measured from top-left, in units) sits at the group origin
export function plane(tex, wU, hU, px, py, o = {}) {
  const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: o.opacity ?? 1 });
  if (o.additive) { m.blending = THREE.AdditiveBlending; }
  if (o.color) m.color.set(o.color);
  const geo = new THREE.PlaneGeometry(wU, hU); geo.translate(wU / 2 - px, py - hU / 2, 0);
  const mesh = new THREE.Mesh(geo, m);
  if (o.glow) mesh.userData.glow = true;
  const p = new THREE.Group(); p.add(mesh); p.userData.mesh = mesh;
  return p;
}
export function part(wU, hU, px, py, draw, ppu = PPU, o) { return plane(canvasTex(wU, hU, ppu, draw), wU, hU, px, py, o); }
export function dim(group, k) { group.traverse(m => { if (m.material) m.userData.dim = k; }); }

// tint all non-glow materials of a scene by color (multiplies stored base color)
export function applyTint(root, tint) {
  root.traverse(m => {
    if (!m.material || m.userData.glow) return;
    for (const mat of [].concat(m.material)) {
      if (!mat.color) continue;
      if (!mat.userData.base) mat.userData.base = mat.color.clone();
      mat.color.copy(mat.userData.base).multiply(tint);
      if (m.userData.dim) mat.color.multiplyScalar(m.userData.dim);
    }
  });
}

// ---------- shared textures ----------
export const glowTex = canvasTex(1, 1, 128, g => {
  const gr = g.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  gr.addColorStop(0.6, 'rgba(255,255,255,0.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 1, 1);
});
glowTex.colorSpace = THREE.NoColorSpace;
export function glow(size, color, opacity = 1) {
  const p = plane(glowTex, size, size, size / 2, size / 2, { additive: true, glow: true, color, opacity });
  return p;
}
export const dotTex = canvasTex(1, 1, 64, g => {
  const gr = g.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 1, 1);
});

// ---------- characters ----------
function drawHead(g, c, ex) {
  const S = c.skin, SD = shadeCol(S, -0.1);
  const browCol = c.brow || '#2a1a10';
  shape(g, g => g.rect(0.29, 0.64, 0.15, 0.24), S, { box: [0.29, 0.64, 0.15, 0.24] });
  if (c.head === 'hair') shape(g, g => g.ellipse(0.33, 0.40, 0.26, 0.27, 0, 0, TAU), c.headColor, { box: [0.07, 0.13, 0.52, 0.54] });
  shape(g, g => g.ellipse(0.15, 0.48, 0.05, 0.075, 0, 0, TAU), S);
  shape(g, g => g.ellipse(0.36, 0.46, 0.23, 0.28, 0, 0, TAU), S, { box: [0.13, 0.18, 0.46, 0.56] });
  // cheek blush
  g.fillStyle = 'rgba(200,80,60,0.18)'; g.beginPath(); g.ellipse(0.40, 0.56, 0.06, 0.035, 0, 0, TAU); g.fill();
  if (c.beard) {
    shape(g, g => { g.moveTo(0.17, 0.46); g.quadraticCurveTo(0.15, 0.80, 0.36, 0.95); g.quadraticCurveTo(0.44, 0.90, 0.48, 0.80); g.quadraticCurveTo(0.60, 0.74, 0.60, 0.58); g.quadraticCurveTo(0.42, 0.72, 0.30, 0.62); g.quadraticCurveTo(0.24, 0.55, 0.22, 0.47); g.closePath(); }, c.beard, { box: [0.15, 0.46, 0.46, 0.5] });
    g.strokeStyle = 'rgba(58,35,20,0.35)'; g.lineWidth = LW * 0.5;
    for (let i = 0; i < 6; i++) { const x = 0.22 + i * 0.05; line(g, [[x, 0.62], [x + 0.03, 0.82]], LW * 0.45, 'rgba(58,35,20,0.35)'); }
  }
  // eyes
  const lookX = c.lookX ?? 1, lookY = ex === 'sad' || ex === 'cry' ? 1 : 0;
  const eye = (x, y, r) => {
    if (ex === 'happy' || ex === 'laugh') { g.beginPath(); g.arc(x, y + r * 0.45, r * 0.85, Math.PI * 1.15, Math.PI * 1.85); g.lineWidth = LW * 1.1; g.strokeStyle = INK; g.stroke(); return; }
    if (ex === 'cry') { g.beginPath(); g.moveTo(x - r, y - r * 0.1); g.quadraticCurveTo(x, y + r * 0.7, x + r, y - r * 0.1); g.lineWidth = LW * 1.1; g.strokeStyle = INK; g.stroke(); return; }
    const rr = ex === 'shock' ? r * 1.25 : r;
    shape(g, g => g.ellipse(x, y, rr * 0.8, rr, 0, 0, TAU), '#fbf4e4', { lw: LW * 0.75 });
    const pr = ex === 'shock' ? rr * 0.32 : rr * 0.48;
    const px = x + lookX * rr * 0.3, py = y + lookY * rr * 0.38;
    g.beginPath(); g.arc(px, py, pr, 0, TAU); g.fillStyle = INK; g.fill();
    g.beginPath(); g.arc(px + pr * 0.35, py - pr * 0.4, pr * 0.3, 0, TAU); g.fillStyle = '#fff'; g.fill();
    if (ex === 'sad') {
      g.save(); g.beginPath(); g.ellipse(x, y, rr * 0.8, rr, 0, 0, TAU); g.clip();
      g.fillStyle = SD; g.fillRect(x - rr, y - rr * 1.1, rr * 2, rr * 0.8); g.restore();
      line(g, [[x - rr * 0.8, y - rr * 0.3], [x + rr * 0.8, y - rr * 0.35]], LW * 0.8);
    }
  };
  eye(0.40, 0.42, 0.048); eye(0.535, 0.41, 0.04);
  // brows
  const brow = (x, r, inner) => {
    let a = [x - r, 0.35], b = [x + r, 0.345];
    if (ex === 'sad' || ex === 'cry') { a = [x - r, 0.36]; b = [x + r, 0.32]; }
    if (ex === 'laugh') { a = [x - r, 0.33]; b = [x + r, 0.355]; }
    if (ex === 'shock') { a = [x - r, 0.32]; b = [x + r, 0.31]; }
    if (ex === 'happy') { a = [x - r, 0.335]; b = [x + r, 0.33]; }
    line(g, [a, b], LW * 1.5, browCol);
  };
  brow(0.40, 0.05); brow(0.54, 0.04);
  // nose
  shape(g, g => { g.moveTo(0.53, 0.40); g.quadraticCurveTo(0.74, 0.50, 0.69, 0.58); g.quadraticCurveTo(0.63, 0.63, 0.53, 0.59); g.closePath(); }, SD, { box: [0.53, 0.4, 0.2, 0.23] });
  // mouth
  const mx = 0.50, my = 0.695;
  if (ex === 'neutral') line(g, [[mx - 0.04, my], [mx + 0.04, my - 0.005]], LW);
  if (ex === 'happy') shape(g, g => { g.moveTo(mx - 0.06, my - 0.015); g.quadraticCurveTo(mx, my + 0.07, mx + 0.06, my - 0.02); g.closePath(); }, '#5a1e14');
  if (ex === 'sad') { g.beginPath(); g.arc(mx, my + 0.04, 0.045, Math.PI * 1.2, Math.PI * 1.8); g.lineWidth = LW; g.strokeStyle = INK; g.stroke(); }
  if (ex === 'cry') shape(g, g => { g.moveTo(mx - 0.06, my + 0.03); g.quadraticCurveTo(mx - 0.03, my - 0.03, mx, my - 0.01); g.quadraticCurveTo(mx + 0.03, my - 0.035, mx + 0.06, my + 0.02); g.quadraticCurveTo(mx, my + 0.05, mx - 0.06, my + 0.03); }, '#5a1e14');
  if (ex === 'laugh') { shape(g, g => { g.moveTo(mx - 0.07, my - 0.03); g.quadraticCurveTo(mx, my - 0.02, mx + 0.07, my - 0.035); g.quadraticCurveTo(mx + 0.05, my + 0.1, mx - 0.07, my - 0.03); }, '#5a1e14'); g.fillStyle = '#d8604a'; g.beginPath(); g.ellipse(mx, my + 0.04, 0.03, 0.015, 0, 0, TAU); g.fill(); }
  if (ex === 'shock') shape(g, g => g.ellipse(mx, my + 0.01, 0.025, 0.035, 0, 0, TAU), '#5a1e14');
  if (ex === 'cry') { // tear streams
    g.fillStyle = 'rgba(120,190,230,0.85)';
    for (const [x, y] of [[0.40, 0.45], [0.535, 0.44]]) { g.beginPath(); g.moveTo(x - 0.01, y); g.quadraticCurveTo(x - 0.02, y + 0.12, x - 0.005, y + 0.2); g.lineTo(x + 0.012, y + 0.2); g.quadraticCurveTo(x + 0.004, y + 0.1, x + 0.01, y); g.fill(); }
  }
  if (c.mustache) shape(g, g => { g.moveTo(0.43, 0.65); g.quadraticCurveTo(0.47, 0.60, 0.55, 0.625); g.quadraticCurveTo(0.62, 0.60, 0.66, 0.64); g.quadraticCurveTo(0.68, 0.68, 0.64, 0.665); g.quadraticCurveTo(0.56, 0.65, 0.53, 0.66); g.quadraticCurveTo(0.46, 0.70, 0.43, 0.65); }, c.mustache, { lw: LW * 0.8 });
  // headwear
  const H = c.headColor;
  if (c.head === 'turban') {
    shape(g, g => g.ellipse(0.34, 0.22, 0.28, 0.17, -0.08, 0, TAU), H, { box: [0.06, 0.04, 0.56, 0.36] });
    g.lineWidth = LW * 0.6; g.strokeStyle = 'rgba(58,35,20,0.5)';
    for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0.30 + i * 0.03, 0.42 + i * 0.02, 0.28, Math.PI * 1.25, Math.PI * 1.7); g.stroke(); }
    shape(g, g => { g.moveTo(0.08, 0.30); g.quadraticCurveTo(0.34, 0.22, 0.62, 0.26); g.lineTo(0.61, 0.35); g.quadraticCurveTo(0.34, 0.32, 0.11, 0.40); g.closePath(); }, shadeCol(H, -0.08), { box: [0.08, 0.22, 0.54, 0.18] });
    if (c.jewel) shape(g, g => g.ellipse(0.50, 0.24, 0.035, 0.05, 0, 0, TAU), c.jewel, { lw: LW * 0.7 });
  } else if (c.head === 'cap') {
    shape(g, g => { g.ellipse(0.36, 0.27, 0.22, 0.15, 0, Math.PI, TAU); g.closePath(); }, H, { box: [0.14, 0.12, 0.44, 0.15] });
    shape(g, g => { g.moveTo(0.13, 0.26); g.lineTo(0.59, 0.26); g.lineTo(0.59, 0.32); g.lineTo(0.13, 0.33); g.closePath(); }, c.capBand || shadeCol(H, -0.12));
    g.fillStyle = 'rgba(255,220,120,0.9)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(0.18 + i * 0.075, 0.295, 0.011, 0, TAU); g.fill(); }
  } else if (c.head === 'hair') {
    shape(g, g => { g.moveTo(0.11, 0.48); g.quadraticCurveTo(0.08, 0.18, 0.34, 0.15); g.quadraticCurveTo(0.58, 0.14, 0.62, 0.33); g.quadraticCurveTo(0.55, 0.28, 0.50, 0.31); g.quadraticCurveTo(0.44, 0.26, 0.38, 0.31); g.quadraticCurveTo(0.30, 0.27, 0.26, 0.33); g.quadraticCurveTo(0.20, 0.36, 0.21, 0.47); g.closePath(); }, H, { box: [0.08, 0.14, 0.54, 0.34] });
  }
}

function drawTorso(g, c) { // canvas .9 x 1.5, hip pivot (.45,.88)
  const K = c.kurta;
  const body = g => { g.moveTo(0.27, 0.08); g.quadraticCurveTo(0.45, 0.03, 0.63, 0.08); g.quadraticCurveTo(0.71, 0.12, 0.70, 0.30); g.lineTo(0.67, 0.86); g.quadraticCurveTo(0.80, 1.15, 0.86, 1.42); g.quadraticCurveTo(0.45, 1.48, 0.04, 1.42); g.quadraticCurveTo(0.10, 1.15, 0.23, 0.86); g.lineTo(0.20, 0.30); g.quadraticCurveTo(0.19, 0.12, 0.27, 0.08); g.closePath(); };
  shape(g, body, K, { box: [0.04, 0.03, 0.82, 1.45] });
  if (c.pattern) { g.save(); g.beginPath(); body(g); g.clip(); g.fillStyle = c.pattern; for (let y = 0.95; y < 1.45; y += 0.09) for (let x = 0.05 + (y * 7 % 2) * 0.04; x < 0.9; x += 0.09) { g.beginPath(); g.arc(x, y, 0.012, 0, TAU); g.fill(); } g.restore(); }
  for (const x of [0.30, 0.45, 0.60]) line(g, [[x, 0.95], [x + (x - 0.45) * 0.6, 1.42]], LW * 0.55, 'rgba(58,35,20,0.45)');
  if (c.vest) {
    shape(g, g => { g.moveTo(0.27, 0.09); g.quadraticCurveTo(0.40, 0.05, 0.47, 0.08); g.lineTo(0.50, 0.86); g.lineTo(0.23, 0.86); g.lineTo(0.20, 0.30); g.quadraticCurveTo(0.20, 0.12, 0.27, 0.09); }, c.vest, { box: [0.2, 0.05, 0.3, 0.81] });
    shape(g, g => { g.moveTo(0.58, 0.08); g.quadraticCurveTo(0.66, 0.09, 0.70, 0.30); g.lineTo(0.67, 0.86); g.lineTo(0.60, 0.86); g.closePath(); }, c.vest, { box: [0.58, 0.08, 0.12, 0.78] });
    if (c.trim) { line(g, [[0.47, 0.09], [0.50, 0.86]], LW * 0.9, c.trim); line(g, [[0.58, 0.09], [0.60, 0.86]], LW * 0.9, c.trim); }
  }
  line(g, [[0.535, 0.1], [0.545, 0.84]], LW * 0.6);
  g.fillStyle = '#e8c35a'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0.54, 0.2 + i * 0.13, 0.014, 0, TAU); g.fill(); g.lineWidth = LW * 0.4; g.strokeStyle = INK; g.stroke(); }
  if (c.sash) shape(g, g => { g.moveTo(0.21, 0.80); g.lineTo(0.69, 0.79); g.lineTo(0.69, 0.89); g.lineTo(0.22, 0.90); g.closePath(); }, c.sash, { box: [0.21, 0.79, 0.48, 0.11] });
}
function drawLeg(g, c) { // .28 x 1.08, pivot (.14,.05)
  shape(g, g => { g.moveTo(0.05, 0.02); g.lineTo(0.23, 0.02); g.lineTo(0.21, 0.92); g.lineTo(0.07, 0.92); g.closePath(); }, c.pajama || '#efe6d2', { box: [0.05, 0.02, 0.18, 0.9] });
  shape(g, g => { g.moveTo(0.05, 0.9); g.quadraticCurveTo(0.06, 1.04, 0.16, 1.04); g.lineTo(0.27, 1.04); g.quadraticCurveTo(0.28, 0.95, 0.20, 0.92); g.closePath(); }, c.shoe || '#5a3520');
}
function drawArm(g, c) { // .26 x .98, pivot (.13,.07)
  shape(g, g => { g.moveTo(0.05, 0.08); g.quadraticCurveTo(0.13, -0.01, 0.21, 0.08); g.lineTo(0.22, 0.78); g.lineTo(0.04, 0.78); g.closePath(); }, c.sleeve || c.kurta, { box: [0.04, 0.0, 0.18, 0.78] });
  line(g, [[0.04, 0.72], [0.22, 0.72]], LW * 0.7);
  shape(g, g => g.ellipse(0.13, 0.86, 0.075, 0.09, 0, 0, TAU), c.skin, { box: [0.05, 0.77, 0.16, 0.18] });
}
function drawLap(g, c) { // 1.0 x .5, pivot (.5,.25)
  shape(g, g => { g.moveTo(0.04, 0.42); g.quadraticCurveTo(0.0, 0.12, 0.30, 0.10); g.quadraticCurveTo(0.55, 0.06, 0.90, 0.16); g.quadraticCurveTo(1.0, 0.30, 0.92, 0.44); g.quadraticCurveTo(0.5, 0.50, 0.04, 0.42); }, c.pajama || '#efe6d2', { box: [0, 0.06, 1, 0.44] });
  line(g, [[0.35, 0.16], [0.55, 0.42]], LW * 0.6, 'rgba(58,35,20,0.5)');
  shape(g, g => g.ellipse(0.82, 0.40, 0.12, 0.06, 0.2, 0, TAU), c.shoe || '#5a3520');
  shape(g, g => g.ellipse(0.22, 0.43, 0.11, 0.055, -0.1, 0, TAU), shadeCol(c.shoe || '#5a3520', -0.05));
}

const EXPR = ['neutral', 'happy', 'sad', 'cry', 'laugh', 'shock'];
export function makeChar(c) {
  const root = new THREE.Group();
  const body = new THREE.Group(); body.scale.setScalar(c.s || 1); root.add(body);
  const hip = new THREE.Group(); hip.position.y = 1.03; body.add(hip);
  const legB = part(0.28, 1.08, 0.14, 0.05, g => drawLeg(g, c)); legB.position.set(-0.07, 0, -0.03); dim(legB, 0.8);
  const legF = part(0.28, 1.08, 0.14, 0.05, g => drawLeg(g, c)); legF.position.set(0.06, 0, -0.02);
  const torso = part(0.9, 1.5, 0.45, 0.88, g => drawTorso(g, c));
  const lap = part(1.0, 0.5, 0.5, 0.25, g => drawLap(g, c)); lap.position.set(0.12, -0.2, 0.012); lap.visible = false;
  const armB = part(0.26, 0.98, 0.13, 0.07, g => drawArm(g, c)); armB.position.set(-0.06, 0.73, -0.04); dim(armB, 0.78);
  const armF = part(0.26, 0.98, 0.13, 0.07, g => drawArm(g, c)); armF.position.set(0.04, 0.73, 0.03);
  const head = new THREE.Group(); head.position.set(0.02, 0.76 - (c.headScale ? 0.06 : 0), 0.02); head.scale.setScalar(c.headScale || 1);
  const faces = {};
  for (const e of EXPR) { const f = part(0.8, 0.98, 0.36, 0.86, g => drawHead(g, c, e)); f.visible = e === 'neutral'; head.add(f); faces[e] = f; }
  hip.add(legB, legF, torso, lap); torso.add(armB, armF, head);
  const ch = {
    root, body, hip, torso, head, armF, armB, legF, legB, lap, faces, s: c.s || 1,
    face(e) { for (const k in faces) faces[k].visible = k === e; },
    facing(dir) { root.scale.x = dir; },
    sit(on = true) { lap.visible = on; legF.visible = legB.visible = !on; hip.position.y = on ? 0.45 : 1.03; },
    rest() { for (const p of [armF, armB, legF, legB, head, torso]) p.rotation.z = 0; hip.position.y = lap.visible ? 0.45 : 1.03; },
    walk(t, freq = 1.4, amp = 0.42) {
      const p = t * freq * TAU;
      legF.rotation.z = amp * Math.sin(p); legB.rotation.z = -amp * Math.sin(p);
      armF.rotation.z = -amp * 0.75 * Math.sin(p); armB.rotation.z = amp * 0.75 * Math.sin(p);
      hip.position.y = 1.03 + 0.035 * Math.abs(Math.cos(p));
      torso.rotation.z = -0.04;
    },
    hand(front = true) { const a = front ? armF : armB; return a.localToWorld(new THREE.Vector3(0, -0.86, 0.02)); },
  };
  return ch;
}

// ---------- props ----------
const diyaTex = canvasTex(0.4, 0.22, PPU, g => {
  shape(g, g => { g.moveTo(0.03, 0.08); g.quadraticCurveTo(0.06, 0.205, 0.19, 0.205); g.quadraticCurveTo(0.31, 0.205, 0.34, 0.09); g.lineTo(0.385, 0.055); g.lineTo(0.32, 0.06); g.quadraticCurveTo(0.18, 0.05, 0.03, 0.08); }, '#b5562f', { box: [0.03, 0.05, 0.36, 0.16], lw: LW * 0.8 });
  shape(g, g => g.ellipse(0.18, 0.075, 0.14, 0.03, 0, 0, TAU), '#6b2e17', { lw: LW * 0.6 });
  g.fillStyle = '#f2d9a8'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(0.09 + i * 0.045, 0.15, 0.009, 0, TAU); g.fill(); }
});
const shardTex = canvasTex(0.4, 0.14, PPU, g => {
  shape(g, g => { g.moveTo(0.02, 0.12); g.lineTo(0.06, 0.05); g.lineTo(0.12, 0.09); g.lineTo(0.16, 0.03); g.lineTo(0.2, 0.12); g.closePath(); }, '#a24b28', { lw: LW * 0.7 });
  shape(g, g => { g.moveTo(0.23, 0.12); g.lineTo(0.27, 0.06); g.lineTo(0.31, 0.08); g.lineTo(0.37, 0.12); g.closePath(); }, '#b5562f', { lw: LW * 0.7 });
  shape(g, g => { g.moveTo(0.14, 0.13); g.lineTo(0.17, 0.10); g.lineTo(0.22, 0.13); g.closePath(); }, '#8e3c1e', { lw: LW * 0.6 });
});
const flameTex = canvasTex(0.16, 0.3, PPU, g => {
  shape(g, g => { g.moveTo(0.08, 0.01); g.quadraticCurveTo(0.17, 0.17, 0.13, 0.25); g.quadraticCurveTo(0.08, 0.31, 0.03, 0.25); g.quadraticCurveTo(-0.01, 0.17, 0.08, 0.01); }, '#ff9a2e', { lw: LW * 0.5, ink: '#8a3a10' });
  shape(g, g => { g.moveTo(0.08, 0.10); g.quadraticCurveTo(0.13, 0.19, 0.11, 0.24); g.quadraticCurveTo(0.08, 0.27, 0.05, 0.24); g.quadraticCurveTo(0.03, 0.19, 0.08, 0.10); }, '#ffe68a', { line: false });
});
export function makeFlame(scale = 1) {
  const f = plane(flameTex, 0.16 * scale, 0.3 * scale, 0.08 * scale, 0.3 * scale, { glow: true });
  return f;
}
export function makeDiya(lit = false, seed = 0) {
  const g = new THREE.Group();
  const base = plane(diyaTex, 0.4, 0.22, 0.2, 0.22); g.add(base);
  const shard = plane(shardTex, 0.4, 0.14, 0.2, 0.14); shard.visible = false; g.add(shard);
  const flame = makeFlame(); flame.position.set(0.13, 0.055, 0.01); g.add(flame);
  const halo = glow(0.9, '#ffb560', 0.9); halo.position.set(0.13, 0.15, 0.02); g.add(halo);
  const pool = glow(3.6, '#ff8a30', 0.26); pool.position.set(0.13, 0.15, 0.3); g.add(pool);
  const d = {
    g, base, shard, flame, halo, pool, lit, seed,
    setLit(on, k = 1) { flame.visible = halo.visible = on && k > 0.01; pool.visible = on && k > 0.01 && d.pooled !== false; flame.scale.setScalar(Math.max(0.01, k)); halo.scale.setScalar(Math.max(0.01, k)); pool.scale.setScalar(Math.max(0.01, k)); },
    broken(on) { base.visible = !on; shard.visible = on; if (on) d.setLit(false); },
    update(t) {
      if (!flame.visible) return;
      const f = 1 + 0.12 * Math.sin(t * 17 + seed * 3.1) + 0.07 * Math.sin(t * 29 + seed);
      flame.scale.y *= 1; flame.children[0].scale.set(1 - 0.05 * Math.sin(t * 23 + seed), f, 1);
      halo.children[0].material.opacity = (d.haloK ?? 0.9) * (0.85 + 0.15 * Math.sin(t * 13 + seed * 2));
    },
  };
  d.setLit(lit);
  return d;
}
export const basketTex = canvasTex(0.9, 0.5, PPU, g => {
  // diyas peeking
  for (let i = 0; i < 4; i++) shape(g, g => g.ellipse(0.2 + i * 0.17, 0.14, 0.09, 0.05, 0, 0, TAU), '#b5562f', { lw: LW * 0.7 });
  shape(g, g => { g.moveTo(0.04, 0.14); g.lineTo(0.86, 0.14); g.lineTo(0.76, 0.46); g.lineTo(0.14, 0.46); g.closePath(); }, '#c8954f', { box: [0.04, 0.14, 0.82, 0.32] });
  g.save(); g.beginPath(); g.moveTo(0.04, 0.14); g.lineTo(0.86, 0.14); g.lineTo(0.76, 0.46); g.lineTo(0.14, 0.46); g.closePath(); g.clip();
  for (let x = -0.4; x < 1.2; x += 0.06) { line(g, [[x, 0.14], [x + 0.32, 0.46]], LW * 0.4, 'rgba(90,50,20,0.55)'); line(g, [[x + 0.32, 0.14], [x, 0.46]], LW * 0.4, 'rgba(90,50,20,0.55)'); }
  g.restore();
  shape(g, g => { g.moveTo(0.02, 0.11); g.lineTo(0.88, 0.11); g.lineTo(0.88, 0.18); g.lineTo(0.02, 0.18); g.closePath(); }, '#a87638');
});

// ---------- environment pieces ----------
export function skyPlane(w, h, stops, o = {}) {
  return part(w, h, w / 2, h / 2, g => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    stops.forEach(([k, c]) => gr.addColorStop(k, c));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (o.clouds) { const R = rng(o.seed || 3); for (let i = 0; i < o.clouds; i++) { const x = R() * w, y = h * (0.15 + R() * 0.35), s = 1 + R() * 2; g.fillStyle = o.cloudCol || 'rgba(255,220,170,0.35)'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + k * s * 0.5, y + Math.sin(k) * 0.1 * s, s * 0.6, s * 0.18, 0, 0, TAU); g.fill(); } } }
    if (o.stars) { const R = rng(9); for (let i = 0; i < o.stars; i++) { g.fillStyle = `rgba(255,250,230,${0.3 + R() * 0.7})`; const r = 0.02 + R() * 0.05; g.beginPath(); g.arc(R() * w, R() * h * 0.7, r, 0, TAU); g.fill(); } }
    speckle(g, [0, 0, w, h], 60);
  }, o.ppu || 40);
}
export function hills(w, h, col, seed, o = {}) {
  return part(w, h, w / 2, h, g => {
    const R = rng(seed); const pts = []; const n = 8;
    for (let i = 0; i <= n; i++) pts.push([i / n * w, h * (o.top ?? 0.35) + R() * h * (o.var ?? 0.3)]);
    const path = g => { g.moveTo(0, h); g.lineTo(pts[0][0], pts[0][1]); for (let i = 1; i <= n; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; g.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - h * 0.1, x1, y1); } g.lineTo(w, h); g.closePath(); };
    shape(g, path, col, { box: [0, 0, w, h], line: o.line ?? false, dens: 120, lw: LW * 2 });
    if (o.grass) { const Rg = rng(seed + 5); for (let i = 0; i < o.grass; i++) { const x = Rg() * w, y = h * 0.6 + Rg() * h * 0.35; for (let k = -2; k <= 2; k++) line(g, [[x, y], [x + k * 0.05, y - 0.12 - Rg() * 0.1]], LW * 0.9, shadeCol(col, -0.18)); } }
  }, o.ppu || 50);
}
export function houses(W, H, o = {}) {
  const walls = o.walls || ['#e1b277', '#d9a465', '#e8c08a', '#cf9a5c'];
  return part(W, H + 0.05, W / 2, H, g => {
    const R = rng(o.seed || 7); let x = -0.3;
    while (x < W) {
      const w = 1.5 + R() * 1.7, h = H * (0.5 + R() * 0.5), top = H - h, col = walls[Math.floor(R() * walls.length)];
      shape(g, g => g.rect(x, top, w, h + 0.1), col, { box: [x, top, w, h], dens: 300, lw: LW * 1.4 });
      shape(g, g => g.rect(x - 0.06, top - 0.14, w + 0.12, 0.16), shadeCol(col, -0.1), { box: [x - 0.06, top - 0.14, w + 0.12, 0.16], lw: LW * 1.2 });
      for (let k = 0; k < Math.floor(w / 0.5); k++) shape(g, g => g.rect(x + 0.2 + k * 0.5, top + 0.12, 0.09, 0.12), '#6b3f22', { lw: LW * 0.7 });
      if (R() < 0.75) { // arched door
        const dw = 0.6, dh = Math.min(1.25, h * 0.6), dx = x + 0.25 + R() * (w - 0.9);
        const door = g => { g.moveTo(dx, H); g.lineTo(dx, H - dh + dw / 2); g.arc(dx + dw / 2, H - dh + dw / 2, dw / 2, Math.PI, TAU); g.lineTo(dx + dw, H); g.closePath(); };
        shape(g, door, o.door || '#7a4626', { box: [dx, H - dh, dw, dh], lw: LW * 1.2 });
        line(g, [[dx + dw / 2, H - dh + 0.05], [dx + dw / 2, H]], LW * 0.8);
        g.fillStyle = '#d8b25a'; for (let r = 0; r < 4; r++) for (const sx of [0.15, 0.45]) { g.beginPath(); g.arc(dx + dw * (sx === 0.15 ? 0.2 : 0.8), H - dh * (0.25 + r * 0.17), 0.018, 0, TAU); g.fill(); }
      }
      if (h > 1.8 && R() < 0.8) { // jali window
        const wx = x + 0.3 + R() * (w - 0.8), wy = top + 0.45, ws = 0.4;
        shape(g, g => g.rect(wx, wy, ws, ws), o.win || '#5a3520', { lw: LW });
        for (let k = 1; k < 4; k++) { line(g, [[wx + k * ws / 4, wy], [wx + k * ws / 4, wy + ws]], LW * 0.5, '#c79a5a'); line(g, [[wx, wy + k * ws / 4], [wx + ws, wy + k * ws / 4]], LW * 0.5, '#c79a5a'); }
      }
      x += w - 0.02;
    }
  }, o.ppu || 90);
}
export function tree(o = {}) {
  const w = 3.2, h = 4.4;
  return part(w, h, w / 2, h, g => {
    shape(g, g => { g.moveTo(1.45, h); g.quadraticCurveTo(1.55, 3.0, 1.35, 2.2); g.lineTo(1.6, 2.1); g.quadraticCurveTo(1.85, 3.0, 1.85, h); g.closePath(); }, '#6e4527', { box: [1.3, 2, 0.6, 2.4] });
    line(g, [[1.5, 2.6], [1.0, 2.0]], LW * 3, '#6e4527');
    const R = rng(o.seed || 11);
    const blobs = [[1.6, 1.3, 1.1], [0.9, 1.6, 0.75], [2.3, 1.6, 0.75], [1.2, 0.8, 0.7], [2.0, 0.85, 0.7], [1.6, 0.55, 0.6]];
    for (const [x, y, r] of blobs) shape(g, g => g.arc(x, y, r, 0, TAU), o.leaf || '#62813b', { box: [x - r, y - r, 2 * r, 2 * r], lw: LW * 1.3 });
    for (let i = 0; i < 160; i++) { const a = R() * TAU, rr = R() * 1.3; g.fillStyle = R() < 0.5 ? 'rgba(40,70,25,0.35)' : 'rgba(170,200,90,0.35)'; g.beginPath(); g.ellipse(1.6 + Math.cos(a) * rr, 1.15 + Math.sin(a) * rr * 0.7, 0.07, 0.035, a, 0, TAU); g.fill(); }
  }, 80);
}
export function groundPlane(size, col, o = {}) {
  const tex = canvasTex(4, 4, 70, g => {
    g.fillStyle = col; g.fillRect(0, 0, 4, 4);
    const R = rng(o.seed || 21);
    for (let i = 0; i < 1400; i++) { g.fillStyle = R() < 0.6 ? 'rgba(80,40,15,0.13)' : 'rgba(255,235,190,0.12)'; const r = 0.01 + R() * 0.03; g.beginPath(); g.ellipse(R() * 4, R() * 4, r * 1.6, r, 0, 0, TAU); g.fill(); }
    for (let i = 0; i < 25; i++) { const x = R() * 4, y = R() * 4; shape(g, g => g.ellipse(x, y, 0.05, 0.03, 0, 0, TAU), shadeCol(col, -0.12), { lw: LW * 0.4 }); }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(size / 4, size / 4);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex }));
  m.rotation.x = -Math.PI / 2; m.position.z = -size / 2 + 6;
  return m;
}
export function dust(n, box, col = '#ffe2b0', size = 0.05, seed = 5) {
  const R = rng(seed); const pos = new Float32Array(n * 3), base = [];
  for (let i = 0; i < n; i++) base.push([box[0] + R() * box[3], box[1] + R() * box[4], box[2] + R() * box[5], R() * TAU, 0.05 + R() * 0.12]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: dotTex, color: col, size, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(geo, mat); pts.userData.glow = true; pts.frustumCulled = false;
  pts.userData.update = t => {
    for (let i = 0; i < n; i++) { const [x, y, z, ph, sp] = base[i]; pos[i * 3] = x + Math.sin(t * 0.4 + ph) * 0.3 + t * sp; pos[i * 3 + 1] = box[1] + ((y - box[1] + t * sp * 0.5) % box[4]); pos[i * 3 + 2] = z; }
    geo.attributes.position.needsUpdate = true;
  };
  pts.userData.update(0);
  return pts;
}
export function textPlane(lines, w, h) {
  return part(w, h, w / 2, h / 2, g => {
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const L of lines) {
      g.font = `${L.weight || 700} ${L.size}px "Kohinoor Devanagari", "Devanagari Sangam MN", "Noto Sans Devanagari", sans-serif`;
      g.lineJoin = 'round'; g.lineWidth = L.size * 0.16; g.strokeStyle = 'rgba(40,20,8,0.9)'; g.strokeText(L.text, w / 2, L.y);
      g.fillStyle = L.color || '#ffe7b0'; g.fillText(L.text, w / 2, L.y);
    }
  }, 300);
}
