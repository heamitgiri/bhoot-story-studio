// Background sets in the flat vector night look. Every set returns a THREE.Group of layered planes.
import * as THREE from 'three';
import { TAU, rng, canvasTex, plane, glowTex, dotTex } from './lib.js';
import { K, LW, fillStroke, strokeOnly, clipTo, hatch } from './bust.js';

const P = (g, f) => { g.beginPath(); f(g); };
const shade = (hex, k) => '#' + new THREE.Color(hex).multiplyScalar(k).getHexString();
export function layer(w, h, ppu, draw, px = w / 2, py = h, o = {}) { return plane(canvasTex(w, h, ppu, draw), w, h, px, py, o); }
export function glowPlane(size, color, opacity = 1) { return plane(glowTex, size, size, size / 2, size / 2, { additive: true, glow: true, color, opacity }); }
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };

export const PAL = {
  night: { skyTop: '#0b1322', skyBot: '#1f2c44', cloud: '#16213a', cloud2: '#24314d', moon: '#e9ebe3', ground: '#121822', ground2: '#1a222e', wall: '#6d6a66', wallSh: '#4e4c4c', roof: '#4a2c24', roofSh: '#2e1a16', stone: '#59606a', stoneSh: '#3a4048', stoneLine: '#252a31', wood: '#4a3424', tree: '#0c141c', win: '#e7a04e' },
  dawn: { skyTop: '#3a3a5a', skyBot: '#b98a86', cloud: '#5a4a64', cloud2: '#7a6074', moon: '#f0e0d0', ground: '#4a4048', ground2: '#5a4e54', wall: '#9a8a80', wallSh: '#6e6060', roof: '#6a3c30', roofSh: '#4a2a22', stone: '#8a8484', stoneSh: '#625c5e', stoneLine: '#3a3436', wood: '#5a4030', tree: '#2a2230', win: '#e7a04e' },
};

// ---------- sky ----------
export function sky(w, h, pal, o = {}) {
  const g0 = new THREE.Group();
  g0.add(layer(w, h, 30, g => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, pal.skyTop); gr.addColorStop(1, pal.skyBot); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    if (o.stars !== false) { const R = rng(5); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(230,235,255,${0.25 + R() * 0.6})`; const r = 0.015 + R() * 0.035; P(g, g => g.arc(R() * w, R() * h * 0.75, r, 0, TAU)); g.fill(); } }
  }, w / 2, h / 2));
  if (o.moon) {
    const m = layer(2.4, 2.4, 160, g => {
      fillStroke(g, g => g.arc(1.2, 1.2, 1.0, 0, TAU), pal.moon, 0);
      g.fillStyle = 'rgba(150,150,150,0.35)'; [[0.9, 0.9, 0.18], [1.45, 1.35, 0.22], [1.5, 0.8, 0.12], [0.8, 1.5, 0.1], [1.15, 1.7, 0.08]].forEach(([x, y, r]) => { P(g, g => g.arc(x, y, r, 0, TAU)); g.fill(); });
      g.fillStyle = 'rgba(0,0,0,0.12)'; P(g, g => g.arc(1.35, 1.25, 1.0, 0, TAU)); g.fill();
    }, 1.2, 1.2, { glow: true });
    g0.add(at(m, o.moon[0], o.moon[1], 0.05));
    g0.add(at(glowPlane(9, '#9fb0d8', 0.45), o.moon[0], o.moon[1], 0.04));
  }
  return g0;
}
export function cloudBand(w, pal, seed, o = {}) {
  return layer(w, 2.4, 40, g => {
    const R = rng(seed);
    for (let i = 0; i < (o.n || 7); i++) {
      const x = R() * w, y = 0.5 + R() * 1.4, len = 2 + R() * 4, th = 0.18 + R() * 0.2;
      g.fillStyle = R() < 0.5 ? pal.cloud : pal.cloud2;
      P(g, g => { g.moveTo(x, y); g.lineTo(x + len, y); g.quadraticCurveTo(x + len + th, y + th / 2, x + len, y + th); g.lineTo(x, y + th); g.quadraticCurveTo(x - th, y + th / 2, x, y); }); g.fill();
    }
  }, w / 2, 1.2, { opacity: o.opacity ?? 0.9 });
}

// ---------- village pieces ----------
export function hut(g, x, base, w, h, pal, R, lit) {
  const roofH = h * 0.55, top = base - h;
  // wall
  fillStroke(g, g => g.rect(x, top + roofH * 0.45, w, h - roofH * 0.45), pal.wall, LW * 1.2);
  g.fillStyle = pal.wallSh; g.fillRect(x + w * 0.7, top + roofH * 0.45, w * 0.3, h - roofH * 0.45);
  clipTo(g, g => g.rect(x, top + roofH * 0.45, w, h - roofH * 0.45), () => {
    for (let y = top + roofH * 0.5; y < base - 0.28; y += 0.13) for (let bx = x + ((Math.round(y * 10) % 2) * 0.12); bx < x + w; bx += 0.24) strokeOnly(g, g => { g.moveTo(bx, y); g.lineTo(bx + 0.2, y); g.moveTo(bx + 0.2, y); g.lineTo(bx + 0.2, y + 0.13); }, LW * 0.35, 'rgba(0,0,0,0.18)');
    g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(x, top + roofH * 0.45, w, 0.12); });
  { const wx = x + w * (R() < 0.5 ? 0.12 : 0.66), wy = base - h * 0.62, ws = w * 0.16; const wl = R() < 0.4;
    if (wl) { const gr = g.createRadialGradient(wx + ws / 2, wy + ws / 2, 0.01, wx + ws / 2, wy + ws / 2, ws * 2.2); gr.addColorStop(0, 'rgba(255,190,100,0.35)'); gr.addColorStop(1, 'rgba(255,190,100,0)'); g.fillStyle = gr; g.fillRect(wx - ws * 2, wy - ws * 2, ws * 5, ws * 5); }
    fillStroke(g, g => g.rect(wx - 0.03, wy - 0.03, ws + 0.06, ws + 0.06), pal.wood, LW * 0.8); fillStroke(g, g => g.rect(wx, wy, ws, ws), wl ? '#e7a04e' : '#14100e', LW * 0.6);
    strokeOnly(g, g => { g.moveTo(wx + ws / 2, wy); g.lineTo(wx + ws / 2, wy + ws); g.moveTo(wx, wy + ws / 2); g.lineTo(wx + ws, wy + ws / 2); }, LW * 0.5, pal.wood); }
  // red plinth band + white triangles (folk motif)
  g.fillStyle = '#8a2a20'; g.fillRect(x, base - 0.28, w, 0.28);
  g.fillStyle = '#d8d0c0'; for (let k = 0; k < Math.floor(w / 0.22); k++) { const tx = x + 0.12 + k * 0.22; P(g, g => { g.moveTo(tx, base - 0.06); g.lineTo(tx + 0.06, base - 0.2); g.lineTo(tx + 0.12, base - 0.06); g.closePath(); }); g.fill(); }
  strokeOnly(g, g => g.rect(x, base - 0.28, w, 0.28), LW);
  // door / window
  const dw = w * 0.22, dx = x + w * (0.2 + R() * 0.4);
  fillStroke(g, g => g.rect(dx - 0.05, base - h * 0.42 - 0.05, dw + 0.1, h * 0.42 - 0.23), pal.wood, LW);
  fillStroke(g, g => g.rect(dx, base - h * 0.42, dw, h * 0.42 - 0.28), lit ? '#c98a3e' : '#1e1612', LW);
  if (lit) { g.fillStyle = 'rgba(255,190,100,0.35)'; P(g, g => g.rect(dx + dw * 0.1, base - h * 0.4, dw * 0.8, h * 0.4 - 0.3)); g.fill(); }
  // tiled roof (trapezoid with tile rows)
  const rf = g => { g.moveTo(x - 0.18, top + roofH); g.lineTo(x + w * 0.12, top); g.lineTo(x + w * 0.88, top); g.lineTo(x + w + 0.18, top + roofH); g.closePath(); };
  fillStroke(g, rf, pal.roof, LW * 1.2);
  clipTo(g, rf, () => {
    for (let r = 0; r < 7; r++) { const y = top + (r + 1) * roofH / 7; g.strokeStyle = pal.roofSh; g.lineWidth = LW * 0.8; P(g, g => { for (let k = -1; k < w / 0.12 + 3; k++) { const tx = x - 0.2 + k * 0.12; g.moveTo(tx, y); g.quadraticCurveTo(tx + 0.06, y + 0.05, tx + 0.12, y); } }); g.stroke(); }
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + w * 0.6, top, w, roofH);
  });
}
export function hutRow(pal, seed, scale, litP, len = 26) {
  return layer(len, 4, 80, g => {
    const R = rng(seed); let x = 0.2;
    while (x < len - 1) { const w = (1.5 + R() * 0.8) * scale, h = (1.6 + R() * 0.5) * scale; hut(g, x, 4, w, h, pal, R, R() < litP);
      if (R() < 0.5) tulsi(g, x + w + 0.2, 4, scale); x += w + 0.4 + R() * 0.9; }
  }, len / 2, 4);
}
export function tulsi(g, x, base, sc) { // small tulsi planter / pot with plant
  const w = 0.22 * sc, h = 0.3 * sc;
  fillStroke(g, g => g.rect(x - w / 2, base - h, w, h), '#7a3a2a', LW);
  g.fillStyle = '#d8d0c0'; g.fillRect(x - w / 2, base - h * 0.6, w, h * 0.12);
  for (let k = -3; k <= 3; k++) fillStroke(g, g => g.ellipse(x + k * 0.03 * sc, base - h - 0.08 * sc - Math.abs(3 - Math.abs(k)) * 0.03 * sc, 0.04 * sc, 0.06 * sc, k * 0.3, 0, TAU), '#2c4a30', LW * 0.4);
}
export function bigTree(pal, w = 5, h = 6, seed = 2) { // banyan / peepal silhouette with leaf clusters
  return layer(w, h, 70, g => {
    const R = rng(seed), cx = w / 2;
    fillStroke(g, g => { g.moveTo(cx - 0.35, h); g.bezierCurveTo(cx - 0.2, h - 1.2, cx - 0.25, h - 2.2, cx - 0.1, h - 2.8); g.lineTo(cx + 0.15, h - 2.8); g.bezierCurveTo(cx + 0.2, h - 2.0, cx + 0.15, h - 1.0, cx + 0.4, h); g.closePath(); }, shade(pal.tree, 1.6), LW * 1.5);
    for (const [a, l] of [[2.3, 1.5], [0.8, 1.4], [1.7, 1.1]]) strokeOnly(g, g => { g.moveTo(cx, h - 2.6); g.quadraticCurveTo(cx + Math.cos(a) * l * 0.5, h - 2.6 - Math.sin(a) * l * 0.7, cx + Math.cos(a) * l, h - 2.6 - Math.sin(a) * l); }, 0.1, shade(pal.tree, 1.6));
    for (let i = 0; i < 6; i++) strokeOnly(g, g => { const x = cx - 1.2 + i * 0.5; g.moveTo(x, h - 3.0); g.lineTo(x + 0.05, h - 3.0 + 1 + R() * 1.2); }, LW * 0.8, shade(pal.tree, 1.4)); // aerial roots
    for (let i = 0; i < 26; i++) { const a = R() * Math.PI, r = 0.6 + R() * 1.4; const x = cx + Math.cos(a) * r * 1.2, y = h - 3.2 - Math.sin(a) * r * 1.1, rr = 0.45 + R() * 0.4;
      fillStroke(g, g => g.arc(x, y, rr, 0, TAU), shade(pal.tree, 1.2 + R() * 0.6), LW * 1.2); }
    for (let i = 0; i < 40; i++) { const x = cx + (R() - 0.5) * 3.6, y = h - 3.3 - R() * 2.2; strokeOnly(g, g => { g.arc(x, y, 0.12, 0.3, 2.6); }, LW * 0.6, 'rgba(255,255,255,0.06)'); }
  }, w / 2, h);
}
export function village(pal, o = {}) {
  const g0 = new THREE.Group();
  g0.add(at(sky(40, 26, pal, { moon: null }), 0, 6, -30));
  { const mm = sky(4, 4, pal, { moon: [0, 0], stars: false }); mm.children[0].visible = false; g0.add(at(mm, 1.4, 7.6, -24)); }
  const c1 = cloudBand(40, pal, 3); g0.add(at(c1, 0, 8.5, -28)); g0.userData.clouds = [c1];
  const c2 = cloudBand(40, pal, 8, { opacity: 0.7 }); g0.add(at(c2, 3, 6.8, -27)); g0.userData.clouds.push(c2);
  // far tree line + temple + water
  g0.add(at(layer(30, 5, 60, g => {
    g.fillStyle = '#16233a'; g.fillRect(0, 3.2, 30, 1.8);
    for (let i = 0; i < 40; i++) { const x = i * 0.8 + 0.2, h = 1.2 + (i * 37 % 7) * 0.08; g.fillStyle = pal.tree; P(g, g => { g.ellipse(x, 3.3 - h, 0.42, 0.28, 0, 0, TAU); }); g.fill(); g.fillRect(x - 0.03, 3.3 - h, 0.06, h); }
    // temple shikhara
    const tx = 11.2; fillStroke(g, g => { g.moveTo(tx - 0.7, 3.25); g.lineTo(tx - 0.5, 1.6); g.quadraticCurveTo(tx, 0.6, tx + 0.5, 1.6); g.lineTo(tx + 0.7, 3.25); g.closePath(); }, '#8a8e96', LW * 1.5);
    g.fillStyle = 'rgba(0,0,0,0.3)'; P(g, g => { g.moveTo(tx, 0.85); g.quadraticCurveTo(tx + 0.5, 1.6, tx + 0.7, 3.25); g.lineTo(tx, 3.25); g.closePath(); }); g.fill();
    strokeOnly(g, g => { g.moveTo(tx, 0.82); g.lineTo(tx, 0.35); }, LW * 1.4);
    fillStroke(g, g => { g.moveTo(tx, 0.35); g.lineTo(tx + 0.35, 0.45); g.lineTo(tx, 0.55); g.closePath(); }, '#c22a20', LW * 0.6);
    fillStroke(g, g => g.rect(tx - 1.0, 3.2, 2.0, 0.12), '#7a7e86', LW);
    // water with moon glints
    g.fillStyle = '#1c2e4a'; g.fillRect(0, 3.32, 30, 1.7); const R = rng(4);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(160,180,220,${0.15 + R() * 0.3})`; g.fillRect(R() * 30, 3.4 + R() * 1.5, 0.15 + R() * 0.3, 0.012); }
  }, 15, 5), 0, 0.2, -16));
  // hut rows
  const row = (seed, base, z, scale, litP) => hutRow(pal, seed, scale, litP);
  g0.add(at(row(11, 0, 0, 0.75, 0.35), 0, 0, -11));
  g0.add(at(row(17, 0, 0, 0.9, 0.4), 1.5, 0, -7.5));
  g0.add(at(ground(40, 28, pal), 0, 0, -10));
  return g0;
}
export function ground(w, d, pal) {
  const tex = canvasTex(4, 4, 60, g => {
    g.fillStyle = pal.ground; g.fillRect(0, 0, 4, 4); const R = rng(8);
    for (let i = 0; i < 300; i++) { g.fillStyle = R() < 0.5 ? pal.ground2 : 'rgba(0,0,0,0.25)'; P(g, g => g.ellipse(R() * 4, R() * 4, 0.03 + R() * 0.06, 0.015 + R() * 0.02, 0, 0, TAU)); g.fill(); }
    for (let i = 0; i < 30; i++) { const x = R() * 4, y = R() * 4; for (let k = -2; k <= 2; k++) strokeOnly(g, g => { g.moveTo(x, y); g.lineTo(x + k * 0.025, y - 0.08 - R() * 0.06); }, LW * 0.6, '#2a3a2e'); }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(w / 4, d / 4);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex }));
  m.rotation.x = -Math.PI / 2; m.position.z = d / 2 - 3;
  const g0 = new THREE.Group(); g0.add(m); return g0;
}

// ---------- the well (detailed): back layer (frame, pulley, back rim, opening) + front layer (front rim, stone body, platform) ----------
// point on the middle of the rim slab ring (back-right) where the bucket stands
function bucketSpot(cx, top, rw, ry, slab) { const th = -0.45, rx = rw - slab / 2 + 0.12, rr = ry - 0.04; return { bx: cx + rx * Math.cos(th), by: top + rr * Math.sin(th), k: 0.85 }; }
export function wellFront(pal, o = {}) { // centred at x=0, base y=0. Returns a group; userData.back / front / mouthY
  const W = 4.6, H = 4.6, cx = 2.3, base = 4.45, top = 3.0, rw = 1.3, ry = 0.36, rimT = 0.16, slab = 0.3;
  const back = layer(W, H, 230, g => {
    // wooden posts with grain + forked tops
    for (const s of [-1, 1]) {
      const x0 = cx + s * 1.16;
      const post = g => { g.moveTo(x0 - 0.09, top + 0.1); g.lineTo(x0 - 0.075, 0.55); g.lineTo(x0 - 0.13, 0.32); g.lineTo(x0 - 0.05, 0.4); g.lineTo(x0, 0.5); g.lineTo(x0 + 0.05, 0.4); g.lineTo(x0 + 0.13, 0.32); g.lineTo(x0 + 0.075, 0.55); g.lineTo(x0 + 0.09, top + 0.1); g.closePath(); };
      fillStroke(g, post, pal.wood, LW * 1.3);
      clipTo(g, post, () => { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x0 + 0.02, 0, 0.2, 4); const R = rng(7 + s);
        for (let k = 0; k < 5; k++) { const xx = x0 - 0.06 + k * 0.03; strokeOnly(g, g => { g.moveTo(xx, 0.6); g.bezierCurveTo(xx + 0.01, 1.4, xx - 0.01, 2.2, xx + (R() - 0.5) * 0.02, top); }, LW * 0.35, 'rgba(0,0,0,0.35)'); }
        for (let k = 0; k < 3; k++) { const y = 1.0 + k * 0.6 + R() * 0.3; fillStroke(g, g => g.ellipse(x0 - 0.02, y, 0.025, 0.05, 0, 0, TAU), shade(pal.wood, 0.6), LW * 0.3); } });
    }
    // cross beam resting in the forks, rope lashings
    const beam = g => g.roundRect(cx - 1.38, 0.36, 2.76, 0.15, 0.05);
    fillStroke(g, beam, shade(pal.wood, 1.1), LW * 1.3);
    clipTo(g, beam, () => { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(cx - 1.4, 0.45, 2.8, 0.1); for (let k = 0; k < 3; k++) strokeOnly(g, g => { g.moveTo(cx - 1.35, 0.39 + k * 0.035); g.lineTo(cx + 1.35, 0.39 + k * 0.035 + (k - 1) * 0.01); }, LW * 0.3, 'rgba(0,0,0,0.3)'); });
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) strokeOnly(g, g => { const x = cx + s * 1.16 - 0.08 + k * 0.035; g.moveTo(x, 0.33); g.lineTo(x + 0.03, 0.54); }, LW * 0.7, '#a08a60');
    // pulley wheel (spokes) hanging from the beam
    strokeOnly(g, g => { g.moveTo(cx - 0.12, 0.5); g.lineTo(cx - 0.05, 0.78); g.moveTo(cx + 0.12, 0.5); g.lineTo(cx + 0.05, 0.78); }, LW * 1.4, '#2a2420');
    fillStroke(g, g => g.arc(cx, 0.8, 0.24, 0, TAU), shade(pal.wood, 0.75), LW * 1.3);
    fillStroke(g, g => g.arc(cx, 0.8, 0.18, 0, TAU), shade(pal.wood, 0.5), LW * 0.8);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; strokeOnly(g, g => { g.moveTo(cx, 0.8); g.lineTo(cx + Math.cos(a) * 0.18, 0.8 + Math.sin(a) * 0.18); }, LW * 0.9, shade(pal.wood, 1.1)); }
    fillStroke(g, g => g.arc(cx, 0.8, 0.045, 0, TAU), '#8a8070', LW * 0.7);
    // ropes: one down into the well, one to the bucket on the rim
    strokeOnly(g, g => { g.moveTo(cx - 0.235, 0.82); g.bezierCurveTo(cx - 0.24, 1.6, cx - 0.22, 2.4, cx - 0.2, top + 0.05); }, LW * 1.6, '#9a8a62');
    if (o.bucket !== false) { const { bx, by, k } = bucketSpot(cx, top, rw, ry, slab); strokeOnly(g, g => { g.moveTo(cx + 0.235, 0.82); g.bezierCurveTo(cx + 0.3, 1.5, bx - 0.05, 2.0, bx, by - 0.49 * k); }, LW * 1.6, '#9a8a62'); }
    // rim top surface: ring of cap slabs (full ellipse ring)
    const ring = g => { g.ellipse(cx, top, rw + 0.12, ry + 0.04, 0, 0, TAU); g.ellipse(cx, top, rw - slab + 0.12, ry - 0.12, 0, 0, TAU, true); };
    fillStroke(g, ring, shade(pal.stone, 1.18), LW * 1.3);
    clipTo(g, ring, () => { const R = rng(31); let a = 0; while (a < TAU) { const da = 0.32 + R() * 0.2; const a2 = a + da;
      strokeOnly(g, g => { g.moveTo(cx + Math.cos(a2) * (rw - slab + 0.12), top + Math.sin(a2) * (ry - 0.12)); g.lineTo(cx + Math.cos(a2) * (rw + 0.12), top + Math.sin(a2) * (ry + 0.04)); }, LW * 0.8, pal.stoneLine);
      if (R() < 0.5) { g.fillStyle = 'rgba(0,0,0,0.12)'; P(g, g => { g.moveTo(cx, top); g.arc(cx, top, rw + 0.2, a, a2); g.closePath(); }); g.save(); g.scale(1, 1); g.fill(); g.restore(); }
      a = a2; }
      g.fillStyle = 'rgba(255,255,255,0.08)'; P(g, g => g.ellipse(cx - 0.3, top - 0.25, 0.8, 0.12, 0, 0, TAU)); g.fill();
      });
    // opening: inner wall (back half visible) fading to black
    const hole = g => g.ellipse(cx, top, rw - slab + 0.12, ry - 0.12, 0, 0, TAU);
    fillStroke(g, hole, o.inside || '#05070a', LW * 1.2);
    clipTo(g, hole, () => {
      const gr = g.createLinearGradient(0, top - ry, 0, top + 0.1); gr.addColorStop(0, shade(pal.stone, 0.55)); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(cx - rw, top - ry, rw * 2, ry + 0.12);
      for (let r = 0; r < 3; r++) strokeOnly(g, g => g.ellipse(cx, top + 0.04 + r * 0.07, rw - slab + 0.1, ry - 0.12, 0, Math.PI, TAU), LW * 0.6, 'rgba(0,0,0,0.6)');
      for (let k = 0; k < 9; k++) { const x = cx - 0.85 + k * 0.21; strokeOnly(g, g => { g.moveTo(x, top - 0.25 + Math.abs(x - cx) * 0.1); g.lineTo(x, top - 0.18 + Math.abs(x - cx) * 0.1); }, LW * 0.5, 'rgba(0,0,0,0.5)'); }
    });
  }, cx, base + 0.18);
  const front = layer(W, H, 230, g => {
    // stone platform (chabutra) around the base
    const plat = g => { g.ellipse(cx, base - 0.08, rw + 0.45, 0.26, 0, 0, Math.PI); g.lineTo(cx - rw - 0.45, base - 0.2); g.ellipse(cx, base - 0.2, rw + 0.45, 0.26, 0, Math.PI, 0, true); g.closePath(); };
    fillStroke(g, g => g.ellipse(cx, base - 0.2, rw + 0.45, 0.26, 0, 0, TAU), shade(pal.stone, 0.95), LW * 1.2);
    fillStroke(g, g => { g.moveTo(cx - rw - 0.45, base - 0.2); g.lineTo(cx - rw - 0.45, base - 0.08); g.ellipse(cx, base - 0.08, rw + 0.45, 0.26, 0, Math.PI, 0, true); g.lineTo(cx + rw + 0.45, base - 0.2); g.ellipse(cx, base - 0.2, rw + 0.45, 0.26, 0, 0, Math.PI); g.closePath(); }, shade(pal.stone, 0.7), LW * 1.2);
    for (let k = 0; k < 10; k++) { const a = 0.15 + k * 0.29; strokeOnly(g, g => { g.moveTo(cx + Math.cos(a) * (rw + 0.45), base - 0.2 + Math.sin(a) * 0.26); g.lineTo(cx + Math.cos(a) * (rw + 0.45), base - 0.08 + Math.sin(a) * 0.26); }, LW * 0.6, pal.stoneLine); }
    // cylinder body made of irregular stones
    const body = g => { g.moveTo(cx + rw, top); g.ellipse(cx, top, rw, ry, 0, 0, Math.PI, false); g.lineTo(cx - rw, base - 0.2); g.ellipse(cx, base - 0.2, rw, ry * 0.75, 0, Math.PI, 0, true); g.closePath(); };
    fillStroke(g, body, pal.stone, LW * 1.4);
    clipTo(g, body, () => {
      const R = rng(41), rowH = 0.21; const rows = Math.ceil((base - top) / rowH) + 1;
      const yAt = (th, y) => y + Math.cos(th) * ry * 0.75; // th: -pi/2..pi/2 across the front
      for (let r = 0; r < rows; r++) {
        const y0 = top + 0.06 + r * rowH; let th = -Math.PI / 2 - R() * 0.2;
        while (th < Math.PI / 2) {
          const dth = 0.22 + R() * 0.2, t2 = Math.min(th + dth, Math.PI / 2 + 0.05);
          const x1 = cx + Math.sin(th) * rw, x2 = cx + Math.sin(t2) * rw;
          const lit = 1.12 - 0.42 * (Math.sin((th + t2) / 2) + 1) / 2 + (R() - 0.5) * 0.14;
          const st = g => { g.moveTo(x1 + 0.012, yAt(th, y0) + 0.012); g.lineTo(x2 - 0.012, yAt(t2, y0) + 0.012); g.lineTo(x2 - 0.012, yAt(t2, y0 + rowH) - 0.012); g.lineTo(x1 + 0.012, yAt(th, y0 + rowH) - 0.012); g.closePath(); };
          g.lineJoin = 'round'; fillStroke(g, st, shade(pal.stone, lit), LW * 0.75, pal.stoneLine);
          strokeOnly(g, g => { g.moveTo(x1 + 0.03, yAt(th, y0) + 0.03); g.lineTo(x2 - 0.03, yAt(t2, y0) + 0.03); }, LW * 0.45, 'rgba(255,255,255,0.12)');
          if (R() < 0.18) { g.fillStyle = 'rgba(0,0,0,0.25)'; P(g, g => g.ellipse((x1 + x2) / 2, yAt((th + t2) / 2, y0 + rowH * 0.5), 0.02, 0.015, 0, 0, TAU)); g.fill(); }
          th = t2;
        }
      }
      // cylinder shadow + horizontal hatching on the right
      const gr = g.createLinearGradient(cx - rw, 0, cx + rw, 0); gr.addColorStop(0, 'rgba(0,0,0,0.12)'); gr.addColorStop(0.35, 'rgba(0,0,0,0)'); gr.addColorStop(0.7, 'rgba(0,0,0,0.25)'); gr.addColorStop(1, 'rgba(0,0,0,0.5)');
      g.fillStyle = gr; g.fillRect(cx - rw, top, rw * 2, base - top);
      hatch(g, [cx + rw * 0.45, top, rw * 0.6, base - top], { angle: Math.PI / 2, gap: 0.035, lw: 0.006, col: 'rgba(0,0,0,0.28)' });
      g.fillStyle = 'rgba(0,0,0,0.35)'; P(g, g => g.ellipse(cx, top + 0.1, rw * 1.1, 0.22, 0, 0, TAU)); g.fill(); // shadow under the rim
      // moss streaks + drips, cracks, a weed
      { const RM = rng(66); for (const [x, y, w] of [[cx - 0.95, base - 0.4, 0.22], [cx - 0.25, base - 0.32, 0.26], [cx + 0.7, base - 0.45, 0.16], [cx - 0.62, top + 0.3, 0.1]]) for (let k = 0; k < 14; k++) { g.fillStyle = RM() < 0.5 ? 'rgba(45,75,48,0.55)' : 'rgba(70,100,60,0.45)'; P(g, g => g.ellipse(x + (RM() - 0.5) * w * 2, y + (RM() - 0.5) * 0.12, 0.02 + RM() * 0.04, 0.012 + RM() * 0.02, 0, 0, TAU)); g.fill(); } }
      for (const x of [cx - 0.62, cx - 0.55, cx + 0.2]) strokeOnly(g, g => { g.moveTo(x, top + 0.2); g.lineTo(x + 0.005, top + 0.55 + (x - cx) * 0.1); }, LW * 0.6, 'rgba(55,90,55,0.6)');
      strokeOnly(g, g => { g.moveTo(cx - 0.35, top + 0.25); g.lineTo(cx - 0.28, top + 0.5); g.lineTo(cx - 0.4, top + 0.72); g.lineTo(cx - 0.33, top + 0.95); }, LW * 0.8, '#15181c');
      strokeOnly(g, g => { g.moveTo(cx + 0.5, top + 0.6); g.lineTo(cx + 0.58, top + 0.8); g.lineTo(cx + 0.52, top + 1.0); }, LW * 0.7, '#15181c');
    });
    // front half of the rim: ring top (front) + thickness band
    const band = g => { g.moveTo(cx + rw + 0.12, top); g.ellipse(cx, top, rw + 0.12, ry + 0.04, 0, 0, Math.PI, false); g.lineTo(cx - rw - 0.12, top + rimT); g.ellipse(cx, top + rimT, rw + 0.12, ry + 0.04, 0, Math.PI, 0, true); g.closePath(); };
    fillStroke(g, band, shade(pal.stone, 0.85), LW * 1.2);
    clipTo(g, band, () => { for (let k = 0; k < 9; k++) { const a = 0.2 + k * 0.34; strokeOnly(g, g => { g.moveTo(cx + Math.cos(a) * (rw + 0.12), top + Math.sin(a) * (ry + 0.04)); g.lineTo(cx + Math.cos(a) * (rw + 0.12), top + rimT + Math.sin(a) * (ry + 0.04)); }, LW * 0.7, pal.stoneLine); }
      const gr = g.createLinearGradient(cx - rw, 0, cx + rw, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.4)'); g.fillStyle = gr; g.fillRect(cx - rw - 0.2, top, rw * 2 + 0.4, 1); });
    const ringF = g => { g.moveTo(cx + rw + 0.12, top); g.ellipse(cx, top, rw + 0.12, ry + 0.04, 0, 0, Math.PI, false); g.lineTo(cx - rw + slab - 0.12, top); g.ellipse(cx, top, rw - slab + 0.12, ry - 0.12, 0, Math.PI, 0, true); g.closePath(); };
    fillStroke(g, ringF, shade(pal.stone, 1.18), LW * 1.2);
    clipTo(g, ringF, () => { const R = rng(31); let a = 0; while (a < TAU) { const a2 = a + 0.32 + R() * 0.2; strokeOnly(g, g => { g.moveTo(cx + Math.cos(a2) * (rw - slab + 0.12), top + Math.sin(a2) * (ry - 0.12)); g.lineTo(cx + Math.cos(a2) * (rw + 0.12), top + Math.sin(a2) * (ry + 0.04)); }, LW * 0.8, pal.stoneLine); a = a2; }
      g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(cx + 0.5, top - 0.1, 1.2, 0.6); });
    // brass bucket standing ON the back-right rim slab (never over the opening), with contact shadow
    if (o.bucket !== false) {
      const { bx, by, k } = bucketSpot(cx, top, rw, ry, slab);
      g.fillStyle = 'rgba(0,0,0,0.35)'; P(g, g => g.ellipse(bx + 0.03, by + 0.005, 0.2 * k, 0.045 * k, 0, 0, TAU)); g.fill();
      const bk = g => { g.moveTo(bx - 0.2 * k, by - 0.36 * k); g.quadraticCurveTo(bx - 0.25 * k, by - 0.15 * k, bx - 0.15 * k, by - 0.02 * k); g.ellipse(bx, by - 0.02 * k, 0.15 * k, 0.04 * k, 0, Math.PI, 0, true); g.quadraticCurveTo(bx + 0.25 * k, by - 0.15 * k, bx + 0.2 * k, by - 0.36 * k); g.closePath(); };
      fillStroke(g, bk, o.bucketCol || '#8a6a3a', LW * 1.1);
      clipTo(g, bk, () => { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(bx + 0.05 * k, by - 0.4 * k, 0.3 * k, 0.45 * k); g.fillStyle = 'rgba(255,230,180,0.25)'; g.fillRect(bx - 0.14 * k, by - 0.34 * k, 0.04 * k, 0.3 * k);
        for (const yy of [0.24, 0.1]) strokeOnly(g, g => { g.moveTo(bx - 0.23 * k, by - yy * k); g.quadraticCurveTo(bx, by - (yy - 0.035) * k, bx + 0.23 * k, by - yy * k); }, LW * 0.7, 'rgba(0,0,0,0.4)'); });
      fillStroke(g, g => g.ellipse(bx, by - 0.36 * k, 0.2 * k, 0.05 * k, 0, 0, TAU), '#3a2c1c', LW * 0.9);
      for (const sx of [-1, 1]) fillStroke(g, g => g.arc(bx + sx * 0.2 * k, by - 0.34 * k, 0.018, 0, TAU), '#4a4038', LW * 0.5); // handle lugs
      strokeOnly(g, g => { g.moveTo(bx - 0.2 * k, by - 0.34 * k); g.quadraticCurveTo(bx, by - 0.64 * k, bx + 0.2 * k, by - 0.34 * k); }, LW * 0.9, '#4a4038');
      fillStroke(g, g => g.ellipse(bx, by - 0.49 * k, 0.03, 0.022, 0, 0, TAU), '#9a8a62', LW * 0.5); // rope knot on the handle
    }
    // grass tufts + pebbles at the base
    const R = rng(55); for (let i = 0; i < 14; i++) { const x = cx - rw - 0.7 + R() * (rw * 2 + 1.4), y = base + 0.1 + R() * 0.06;
      for (let k = -3; k <= 3; k++) strokeOnly(g, g => { g.moveTo(x, y); g.quadraticCurveTo(x + k * 0.02, y - 0.08, x + k * 0.035, y - 0.12 - R() * 0.08); }, LW * 0.6, R() < 0.5 ? '#2c4030' : '#3a5038'); }
    for (let i = 0; i < 10; i++) fillStroke(g, g => g.ellipse(cx - 1.8 + R() * 3.6, base + 0.12, 0.04 + R() * 0.03, 0.025, 0, 0, TAU), shade(pal.stone, 0.8), LW * 0.5);
  }, cx, base + 0.18);
  const g0 = new THREE.Group(); g0.add(back); front.position.z = 0.002; g0.add(front);
  g0.userData = { back, front, mouthY: base - top, rw };
  return g0;
}

export function deadTree(pal) {
  return layer(3, 5, 80, g => {
    g.strokeStyle = pal.tree; g.lineCap = 'round';
    const br = (x, y, a, len, w, d) => { if (d > 6 || len < 0.08) return; const x2 = x + Math.cos(a) * len, y2 = y - Math.sin(a) * len; g.lineWidth = w; P(g, g => { g.moveTo(x, y); g.lineTo(x2, y2); }); g.stroke(); br(x2, y2, a + 0.45, len * 0.7, w * 0.65, d + 1); br(x2, y2, a - 0.38, len * 0.72, w * 0.65, d + 1); };
    br(1.5, 5, Math.PI / 2, 1.6, 0.22, 0);
  }, 1.5, 5);
}
export function wellScene(pal, o = {}) {
  const g0 = new THREE.Group();
  g0.add(at(sky(40, 26, pal, { moon: o.moon ?? [1.8, 3.4], stars: o.stars }), 0, 6, -30));
  const c1 = cloudBand(40, pal, 5); g0.add(at(c1, 0, 8.0, -28)); g0.userData.clouds = [c1];
  g0.add(at(layer(30, 3, 60, g => { g.fillStyle = pal.tree; for (let i = 0; i < 40; i++) { const x = i * 0.8, h = 0.9 + (i * 53 % 9) * 0.07; P(g, g => g.ellipse(x, 3 - h, 0.5, 0.3, 0, 0, TAU)); g.fill(); g.fillRect(x - 0.03, 3 - h, 0.06, h); } g.fillRect(0, 2.7, 30, 0.3); }, 15, 3), 0, 0, -14));
  g0.add(at(hutRow(pal, 23, 0.8, 0.3, 30), 0, 0, -9));
  g0.add(at(bigTree(pal, 5, 6, 4), 3.4, 0, -4.5));
  g0.add(at(ground(40, 28, pal), 0, 0, -10));
  g0.add(at(deadTree(pal), -2.2, 0, -1.8));
  // path stones + bushes in front of the well
  g0.add(at(layer(8, 1.2, 120, g => { const R = rng(9);
    for (const bx of [0.6, 7.2]) for (let k = 0; k < 7; k++) fillStroke(g, g => g.ellipse(bx + (R() - 0.5) * 0.8, 0.6 - R() * 0.4, 0.22, 0.16, 0, 0, TAU), shade(pal.tree, 1.5 + R() * 0.5), LW * 0.8);
  }, 4, 1.2), 0.2, 0, 0.2));
  const w = wellFront(pal, o); w.scale.setScalar(o.wellScale ?? 0.82); g0.add(at(w, 0.2, 0, -0.5)); g0.userData.well = w;
  return g0;
}

// ---------- top-down: looking into the well ----------
export function wellTopRing(pal) { // stone shaft (looking straight down) with a transparent hole in the middle
  return layer(6, 6, 200, g => {
    const c = 3, R = rng(17); g.fillStyle = '#000'; g.fillRect(0, 0, 6, 6);
    for (let r = 0; r < 9; r++) {
      const R0 = 2.9 - r * 0.22, R1 = R0 - 0.22, sh = 1.15 - r * 0.09;
      g.fillStyle = '#05070a'; P(g, g => { g.arc(c, c, R0, 0, TAU); g.arc(c, c, R1, 0, TAU, true); }); g.fill();
      let a = R() * 0.3; const n = 20 - r;
      while (a < TAU + 0.01) { const da = TAU / n * (0.7 + R() * 0.6), a2 = Math.min(a + da, TAU + 0.3);
        const k = sh * (0.8 + R() * 0.35) * (0.75 + 0.25 * Math.cos((a + a2) / 2 + 2.2)); // light from upper-left
        const st = g => { g.arc(c, c, R0 - 0.015, a + 0.012, a2 - 0.012); g.arc(c, c, R1 + 0.015, a2 - 0.012, a + 0.012, true); g.closePath(); };
        g.lineJoin = 'round'; fillStroke(g, st, shade(pal.stone, k), LW * 0.6, pal.stoneLine);
        strokeOnly(g, g => g.arc(c, c, R0 - 0.035, a + 0.03, a2 - 0.03), LW * 0.4, 'rgba(255,255,255,0.1)');
        a = a2; }
    }
    // inner shadow towards the water (depth), wet streaks, moss, hanging ferns
    const gr = g.createRadialGradient(c, c, 0.9, c, c, 2.9); gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 6, 6);
    for (let k = 0; k < 40; k++) { const a = R() * TAU, r0 = 1.0 + R() * 1.8; g.fillStyle = R() < 0.5 ? 'rgba(45,80,50,0.5)' : 'rgba(70,100,60,0.4)'; P(g, g => g.ellipse(c + Math.cos(a) * r0, c + Math.sin(a) * r0, 0.05 + R() * 0.08, 0.02 + R() * 0.03, a + 1.57, 0, TAU)); g.fill(); }
    for (let k = 0; k < 14; k++) { const a = R() * TAU, r0 = 1.3 + R() * 1.4; for (let l = -2; l <= 2; l++) strokeOnly(g, g => { const x = c + Math.cos(a) * r0, y = c + Math.sin(a) * r0; g.moveTo(x, y); g.quadraticCurveTo(x - Math.cos(a + l * 0.3) * 0.12, y - Math.sin(a + l * 0.3) * 0.12, x - Math.cos(a + l * 0.35) * 0.25, y - Math.sin(a + l * 0.35) * 0.25); }, LW * 0.8, '#2c4a30'); }
    for (let k = 0; k < 30; k++) { const a = R() * TAU, r0 = 1.0 + R() * 1.6; strokeOnly(g, g => { g.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0); g.lineTo(c + Math.cos(a) * (r0 - 0.2), c + Math.sin(a) * (r0 - 0.2)); }, LW * 0.5, 'rgba(160,190,210,0.18)'); }
    g.globalCompositeOperation = 'destination-out'; P(g, g => g.arc(c, c, 0.92, 0, TAU)); g.fill(); g.globalCompositeOperation = 'source-over';
    strokeOnly(g, g => g.arc(c, c, 0.92, 0, TAU), LW * 1.2, '#05070a');
  }, 3, 3);
}
export function waterDisc(col = '#0c1a22') {
  return layer(2.2, 2.2, 260, g => {
    const gr = g.createRadialGradient(1.1, 1.1, 0.1, 1.1, 1.1, 1.1); gr.addColorStop(0, '#1a3038'); gr.addColorStop(1, col); g.fillStyle = gr; g.fillRect(0, 0, 2.2, 2.2);
  }, 1.1, 1.1);
}
export function rippleTex() {
  return canvasTex(2, 2, 256, g => { for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(200,220,240,${0.5 - i * 0.1})`; g.lineWidth = 0.02; P(g, g => g.arc(1, 1, 0.3 + i * 0.2, 0, TAU)); g.stroke(); } });
}

// ---------- interiors (camera sees roughly canvas x 4.3..7.7, y 2.2..7.5 of the 12x9 backdrop; the bust covers the centre) ----------
const archP = (x, y, w, h) => g => { g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, TAU); g.lineTo(x + w, y + h); g.closePath(); };
function wallBase(g, col, colDark, seed) {
  const gr = g.createLinearGradient(0, 0, 0, 9); gr.addColorStop(0, colDark); gr.addColorStop(0.35, col); gr.addColorStop(1, colDark); g.fillStyle = gr; g.fillRect(0, 0, 12, 9);
  const R = rng(seed); for (let i = 0; i < 90; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,240,220,0.04)'; P(g, g => g.ellipse(R() * 12, R() * 9, 0.2 + R() * 0.7, 0.1 + R() * 0.3, R(), 0, TAU)); g.fill(); }
  hatch(g, [0, 0, 12, 9], { angle: Math.PI / 2, gap: 0.06, lw: 0.006, col: 'rgba(40,20,10,0.06)' });
}
function frieze(g, y, h, base, motif, dot) {
  fillStroke(g, g => g.rect(-0.1, y, 12.2, h), base, LW * 1.2);
  strokeOnly(g, g => { g.moveTo(-0.1, y + 0.06); g.lineTo(12.1, y + 0.06); g.moveTo(-0.1, y + h - 0.06); g.lineTo(12.1, y + h - 0.06); }, LW * 0.6, motif);
  for (let x = 0.15; x < 12; x += 0.42) { fillStroke(g, g => { g.moveTo(x, y + h / 2); g.lineTo(x + 0.1, y + 0.1); g.lineTo(x + 0.2, y + h / 2); g.lineTo(x + 0.1, y + h - 0.1); g.closePath(); }, motif, LW * 0.5); g.fillStyle = dot; P(g, g => g.arc(x + 0.31, y + h / 2, 0.03, 0, TAU)); g.fill(); }
}
function elephantPainting(g, x, y, w, h, dim = 1) {
  fillStroke(g, g => g.rect(x - 0.06, y - 0.06, w + 0.12, h + 0.12), '#6a4a22', LW * 1.2);
  fillStroke(g, g => g.rect(x, y, w, h), shade('#d9c49a', dim), LW);
  strokeOnly(g, g => g.rect(x + 0.05, y + 0.05, w - 0.1, h - 0.1), LW * 0.5, '#8a6a3a');
  const ex = x + w * 0.5, ey = y + h * 0.62, s = w * 0.32;
  const ec = shade('#5a6a86', dim);
  fillStroke(g, g => g.ellipse(ex, ey, s, s * 0.6, 0, 0, TAU), ec, LW * 0.7);
  for (const dx of [-0.6, -0.25, 0.25, 0.6]) fillStroke(g, g => g.rect(ex + dx * s - s * 0.1, ey + s * 0.3, s * 0.2, s * 0.55), ec, LW * 0.6);
  fillStroke(g, g => g.arc(ex + s * 0.9, ey - s * 0.25, s * 0.38, 0, TAU), ec, LW * 0.7);
  strokeOnly(g, g => { g.moveTo(ex + s * 1.2, ey - s * 0.1); g.quadraticCurveTo(ex + s * 1.45, ey + s * 0.4, ex + s * 1.25, ey + s * 0.75); }, s * 0.16, ec);
  fillStroke(g, g => g.rect(ex - s * 0.5, ey - s * 0.75, s * 0.8, s * 0.22), shade('#b02a20', dim), LW * 0.5);
  fillStroke(g, g => g.arc(ex - s * 0.1, ey - s * 1.0, s * 0.16, 0, TAU), shade('#c48a60', dim), LW * 0.5);
  fillStroke(g, g => g.rect(ex - s * 0.25, ey - s * 0.9, s * 0.3, s * 0.2), shade('#c22a20', dim), LW * 0.5);
  strokeOnly(g, g => { g.moveTo(ex - s * 0.05, ey - s * 1.15); g.lineTo(ex - s * 0.05, ey - s * 1.6); }, LW * 0.6, '#3a2a1a');
  fillStroke(g, g => g.arc(ex - s * 0.05, ey - s * 1.6, s * 0.25, Math.PI, TAU), shade('#e2a83a', dim), LW * 0.5);
}
function niche(g, x, y, w, h, wall, pots) {
  fillStroke(g, archP(x - 0.06, y - 0.06, w + 0.12, h + 0.12), shade(wall, 1.15), LW * 1.1);
  fillStroke(g, archP(x, y, w, h), shade(wall, 0.35), LW * 1.1);
  g.fillStyle = 'rgba(0,0,0,0.3)'; P(g, archP(x, y, w * 0.35, h)); g.fill();
  fillStroke(g, g => g.rect(x - 0.1, y + h, w + 0.2, 0.08), shade(wall, 0.8), LW);
  for (const [dx, col, r] of pots) { const px = x + w * dx, py = y + h; fillStroke(g, g => { g.moveTo(px - r * 0.5, py); g.bezierCurveTo(px - r * 1.3, py - r * 0.3, px - r * 1.1, py - r * 1.6, px - r * 0.35, py - r * 1.7); g.lineTo(px + r * 0.35, py - r * 1.7); g.bezierCurveTo(px + r * 1.1, py - r * 1.6, px + r * 1.3, py - r * 0.3, px + r * 0.5, py); g.closePath(); }, col, LW * 0.7);
    g.fillStyle = 'rgba(255,240,200,0.3)'; P(g, g => g.ellipse(px - r * 0.45, py - r * 1.0, r * 0.15, r * 0.3, 0, 0, TAU)); g.fill(); fillStroke(g, g => g.ellipse(px, py - r * 1.7, r * 0.38, r * 0.1, 0, 0, TAU), shade(col, 0.6), LW * 0.5); }
}
function hangingLamp(g, x, yTop, yLamp, lit) {
  for (let y = yTop; y < yLamp - 0.4; y += 0.08) strokeOnly(g, g => g.ellipse(x, y, 0.015, 0.035, 0, 0, TAU), LW * 0.6, '#2a2018');
  for (const s of [-1, 0, 1]) strokeOnly(g, g => { g.moveTo(x, yLamp - 0.42); g.lineTo(x + s * 0.3, yLamp - 0.05); }, LW * 0.7, '#2a2018');
  if (lit) { const gr = g.createRadialGradient(x, yLamp + 0.2, 0.05, x, yLamp + 0.2, 2.2); gr.addColorStop(0, 'rgba(255,200,120,0.45)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(x - 2.5, yLamp - 2, 5, 4.5); }
  fillStroke(g, g => { g.moveTo(x - 0.42, yLamp + 0.08); g.lineTo(x + 0.42, yLamp + 0.08); g.lineTo(x + 0.26, yLamp - 0.12); g.lineTo(x - 0.26, yLamp - 0.12); g.closePath(); }, '#3a2a1c', LW);
  strokeOnly(g, g => { g.moveTo(x - 0.4, yLamp + 0.04); g.lineTo(x + 0.4, yLamp + 0.04); }, LW * 0.6, '#c9963a');
  if (lit) fillStroke(g, g => g.ellipse(x, yLamp + 0.12, 0.2, 0.05, 0, 0, TAU), '#ffd890', 0);
}
function wallSconce(g, x, y, lit) {
  fillStroke(g, g => g.rect(x - 0.05, y + 0.25, 0.1, 0.2), '#3a2a1c', LW * 0.8);
  if (lit) { const gr = g.createRadialGradient(x, y, 0.02, x, y, 0.9); gr.addColorStop(0, 'rgba(255,200,120,0.5)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(x - 1, y - 1, 2, 2); }
  fillStroke(g, g => { g.moveTo(x - 0.14, y + 0.25); g.lineTo(x - 0.1, y - 0.15); g.lineTo(x + 0.1, y - 0.15); g.lineTo(x + 0.14, y + 0.25); g.closePath(); }, lit ? 'rgba(255,210,140,0.85)' : '#4a5260', LW);
  strokeOnly(g, g => { g.moveTo(x - 0.16, y - 0.15); g.lineTo(x + 0.16, y - 0.15); g.moveTo(x, y - 0.15); g.lineTo(x, y - 0.3); }, LW, '#2a2018');
  if (lit) fillStroke(g, g => { g.moveTo(x, y - 0.02); g.quadraticCurveTo(x + 0.04, y + 0.08, x, y + 0.14); g.quadraticCurveTo(x - 0.04, y + 0.08, x, y - 0.02); }, '#fff2b0', 0);
}
function ceilingBeams(g, col, y) {
  fillStroke(g, g => g.rect(-0.1, -0.1, 12.2, y + 0.1), shade(col, 0.7), LW * 1.2);
  for (let x = 0.3; x < 12; x += 0.7) { fillStroke(g, g => g.rect(x, y - 0.18, 0.3, 0.2), col, LW * 0.8); strokeOnly(g, g => { g.moveTo(x + 0.05, y - 0.1); g.lineTo(x + 0.25, y - 0.1); }, LW * 0.4, 'rgba(0,0,0,0.3)'); }
}
export function havelWarm() { // warm haveli interior for the flashback
  return at(layer(12, 9, 110, g => {
    const wall = '#b08550';
    wallBase(g, wall, '#7a5530', 3);
    ceilingBeams(g, '#5a3a20', 2.0);
    frieze(g, 2.05, 0.42, '#6a4426', '#e2b25a', '#f0e0b0');
    hangingLamp(g, 6.0, 0, 3.0, true);
    elephantPainting(g, 4.15, 3.0, 0.95, 0.75); elephantPainting(g, 6.95, 3.0, 0.95, 0.75);
    niche(g, 4.2, 4.6, 0.65, 0.95, wall, [[0.35, '#c9963a', 0.12], [0.7, '#8a4a2a', 0.1]]);
    niche(g, 7.15, 4.6, 0.65, 0.95, wall, [[0.5, '#c9963a', 0.13]]);
    wallSconce(g, 7.6, 3.95, true); wallSconce(g, 4.4, 3.95, true);
    frieze(g, 6.1, 0.3, '#7a2a20', '#e2b25a', '#f0e0b0');
    fillStroke(g, g => g.rect(-0.1, 6.4, 12.2, 2.7), '#6a4a2c', LW);
    for (let x = -0.2; x < 12; x += 0.6) strokeOnly(g, g => { g.moveTo(x, 6.4); g.lineTo(x + (x - 6) * 0.15, 9); }, LW * 0.6, 'rgba(0,0,0,0.3)');
    for (const y of [6.8, 7.4, 8.2]) strokeOnly(g, g => { g.moveTo(-0.1, y); g.lineTo(12.1, y); }, LW * 0.6, 'rgba(0,0,0,0.3)');
    // brass thali + diya on a low stool at the right
    fillStroke(g, g => g.rect(7.0, 6.15, 0.8, 0.25), '#5a3a20', LW); fillStroke(g, g => g.ellipse(7.4, 6.12, 0.42, 0.06, 0, 0, TAU), '#d8a840', LW * 0.8);
    const vg = g.createRadialGradient(6, 4.5, 2, 6, 4.5, 7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(30,15,5,0.45)'); g.fillStyle = vg; g.fillRect(0, 0, 12, 9);
  }, 6, 4.5), 0, 2.8, -3);
}
export function roomNight() { // Mohan's room at night: moonlit barred window, peg with shawl, niche with an unlit diya
  const g0 = new THREE.Group();
  g0.add(at(layer(12, 9, 110, g => {
    const wall = '#2c323e';
    wallBase(g, wall, '#151820', 7);
    ceilingBeams(g, '#1e1a18', 1.9);
    frieze(g, 1.95, 0.32, '#1c1e26', '#4a5266', '#6a7286');
    // barred arched window, moon + stars outside
    const wx = 6.85, wy = 2.9, ww = 0.95, wh = 1.6;
    fillStroke(g, archP(wx - 0.1, wy - 0.1, ww + 0.2, wh + 0.2), '#3a4252', LW * 1.4);
    fillStroke(g, archP(wx, wy, ww, wh), '#1a2a48', LW * 1.2);
    clipTo(g, archP(wx, wy, ww, wh), () => { fillStroke(g, g => g.arc(wx + 0.65, wy + 0.4, 0.2, 0, TAU), '#e9ebe3', 0); g.fillStyle = 'rgba(230,235,255,0.8)'; const R = rng(3); for (let i = 0; i < 12; i++) { P(g, g => g.arc(wx + R() * ww, wy + R() * wh * 0.6, 0.012, 0, TAU)); g.fill(); }
      g.fillStyle = '#0c141c'; for (let i = 0; i < 4; i++) { P(g, g => g.ellipse(wx + i * 0.3, wy + wh - 0.1, 0.25, 0.18, 0, 0, TAU)); g.fill(); } });
    for (let k = 1; k < 4; k++) strokeOnly(g, g => { g.moveTo(wx + k * ww / 4, wy + 0.05); g.lineTo(wx + k * ww / 4, wy + wh); }, LW * 1.6, '#151820');
    fillStroke(g, g => g.rect(wx - 0.15, wy + wh, ww + 0.3, 0.1), '#3a4252', LW);
    // peg + hanging shawl, wall photo frame
    fillStroke(g, g => g.arc(4.6, 3.0, 0.04, 0, TAU), '#4a3a2a', LW * 0.7);
    fillStroke(g, g => { g.moveTo(4.45, 3.02); g.quadraticCurveTo(4.6, 2.95, 4.75, 3.02); g.lineTo(4.85, 4.5); g.lineTo(4.62, 4.4); g.lineTo(4.4, 4.55); g.closePath(); }, '#3a2a2e', LW);
    for (let k = 0; k < 3; k++) strokeOnly(g, g => { g.moveTo(4.5 + k * 0.1, 3.1); g.lineTo(4.48 + k * 0.13, 4.45); }, LW * 0.4, 'rgba(255,255,255,0.1)');
    fillStroke(g, g => g.rect(5.1, 2.7, 0.5, 0.62), '#4a3a28', LW); fillStroke(g, g => g.rect(5.16, 2.76, 0.38, 0.5), '#5a5a62', LW * 0.5); fillStroke(g, g => g.arc(5.35, 2.95, 0.08, 0, TAU), '#3a3a42', 0);
    niche(g, 4.15, 4.9, 0.6, 0.85, wall, [[0.5, '#6a4a32', 0.1]]);
    niche(g, 7.25, 4.9, 0.6, 0.85, wall, [[0.3, '#5a5a62', 0.09], [0.7, '#6a4a32', 0.11]]);
    // cracks + damp patches
    strokeOnly(g, g => { g.moveTo(5.8, 2.3); g.lineTo(5.9, 2.7); g.lineTo(5.78, 3.1); g.lineTo(5.95, 3.5); g.moveTo(5.9, 2.7); g.lineTo(6.1, 2.85); }, LW * 0.8, '#0a0b0e');
    g.fillStyle = 'rgba(10,20,15,0.3)'; for (const [x, y] of [[4.6, 6.0], [7.6, 5.9], [6.3, 2.6]]) { P(g, g => g.ellipse(x, y, 0.4, 0.25, 0, 0, TAU)); g.fill(); }
    fillStroke(g, g => g.rect(-0.1, 6.3, 12.2, 2.8), '#15171c', LW * 1.2);
    // charpai edge
    fillStroke(g, g => g.rect(3.6, 6.0, 1.8, 0.14), '#3a2a1c', LW); for (let x = 3.7; x < 5.4; x += 0.1) strokeOnly(g, g => { g.moveTo(x, 6.14); g.lineTo(x + 0.05, 6.4); }, LW * 0.4, '#5a4a3a');
    const vg = g.createRadialGradient(6, 4.5, 2, 6, 4.5, 7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = vg; g.fillRect(0, 0, 12, 9);
  }, 6, 4.5), 0, 2.8, -3));
  const beam = layer(3, 7, 30, g => { const gr = g.createLinearGradient(0, 0, 0, 7); gr.addColorStop(0, 'rgba(160,185,230,0.3)'); gr.addColorStop(1, 'rgba(160,185,230,0)'); g.fillStyle = gr; P(g, g => { g.moveTo(1.0, 0); g.lineTo(2.0, 0); g.lineTo(3, 7); g.lineTo(0, 7); g.closePath(); }); g.fill(); }, 1.5, 0, { additive: true, glow: true });
  beam.rotation.z = -0.55; beam.scale.set(0.7, 0.8, 1); g0.add(at(beam, 1.3, 3.8, -2.5)); // from the window down-left into the room
  return g0;
}
export function dayStreet() { // bright lane: ochre houses with jharokha + arched windows, temple and tree behind
  return at(layer(12, 9, 110, g => {
    const gr = g.createLinearGradient(0, 0, 0, 4); gr.addColorStop(0, '#8fb8d8'); gr.addColorStop(1, '#e8dcc0'); g.fillStyle = gr; g.fillRect(0, 0, 12, 5);
    g.fillStyle = 'rgba(255,255,255,0.8)'; for (const [x, y, w] of [[4.6, 2.3, 0.8], [6.9, 2.0, 1.0], [5.6, 1.6, 0.6]]) { P(g, g => { g.ellipse(x, y, w, 0.12, 0, 0, TAU); g.ellipse(x + w * 0.3, y - 0.1, w * 0.5, 0.14, 0, 0, TAU); }); g.fill(); }
    // temple shikhara + tree in the gap behind the head
    fillStroke(g, g => { g.moveTo(5.55, 4.4); g.lineTo(5.7, 3.3); g.quadraticCurveTo(6.0, 2.6, 6.3, 3.3); g.lineTo(6.45, 4.4); g.closePath(); }, '#e6d2b0', LW * 1.2);
    for (let k = 0; k < 4; k++) strokeOnly(g, g => { const y = 3.4 + k * 0.25; g.moveTo(5.72 - k * 0.04, y); g.lineTo(6.28 + k * 0.04, y); }, LW * 0.5, 'rgba(0,0,0,0.25)');
    strokeOnly(g, g => { g.moveTo(6.0, 2.75); g.lineTo(6.0, 2.4); }, LW * 1.2); fillStroke(g, g => { g.moveTo(6.0, 2.4); g.lineTo(6.28, 2.48); g.lineTo(6.0, 2.56); g.closePath(); }, '#e0702a', LW * 0.5);
    for (const [x, y, r] of [[6.9, 3.4, 0.45], [7.2, 3.0, 0.4], [6.6, 3.0, 0.35]]) fillStroke(g, g => g.arc(x, y, r, 0, TAU), '#6a8a40', LW);
    // left house (arched windows, shutters, flower pots)
    const hL = '#d8b07a';
    fillStroke(g, g => g.rect(-0.1, 2.6, 5.5, 6.5), hL, LW * 1.4);
    fillStroke(g, g => g.rect(-0.2, 2.45, 5.75, 0.2), '#b88a50', LW); for (let x = 0; x < 5.5; x += 0.3) fillStroke(g, g => g.rect(x, 2.25, 0.18, 0.2), '#c99a60', LW * 0.6);
    for (const [x, y] of [[4.2, 3.1], [4.2, 4.9]]) { fillStroke(g, archP(x - 0.06, y - 0.06, 0.82, 1.22), '#f0dcb0', LW); fillStroke(g, archP(x, y, 0.7, 1.1), '#3a2a1e', LW); for (const s of [0, 1]) fillStroke(g, g => g.rect(x + (s ? 0.72 : -0.32), y + 0.3, 0.3, 0.8), '#3a6a6a', LW * 0.8); fillStroke(g, g => g.rect(x - 0.1, y + 1.1, 0.9, 0.08), '#b88a50', LW * 0.8); fillStroke(g, g => g.rect(x + 0.25, y + 0.92, 0.2, 0.18), '#a04a2a', LW * 0.6); fillStroke(g, g => g.arc(x + 0.35, y + 0.86, 0.12, 0, TAU), '#4a7a3a', LW * 0.6); }
    g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(4.9, 2.6, 0.5, 6.5);
    // right house with jharokha balcony
    const hR = '#c99a60';
    fillStroke(g, g => g.rect(6.6, 2.9, 5.6, 6.2), hR, LW * 1.4); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(9, 2.9, 3.2, 6.2);
    const jx = 6.95, jy = 3.3;
    fillStroke(g, g => { g.moveTo(jx - 0.1, jy + 0.1); g.quadraticCurveTo(jx + 0.6, jy - 0.35, jx + 1.3, jy + 0.1); g.closePath(); }, '#a06a3a', LW);
    fillStroke(g, g => g.rect(jx, jy + 0.1, 1.2, 0.9), '#e8c890', LW);
    for (let k = 0; k < 3; k++) fillStroke(g, archP(jx + 0.08 + k * 0.38, jy + 0.22, 0.28, 0.7), '#3a2a1e', LW * 0.7);
    fillStroke(g, g => { g.moveTo(jx - 0.1, jy + 1.0); g.lineTo(jx + 1.3, jy + 1.0); g.lineTo(jx + 1.1, jy + 1.3); g.lineTo(jx + 0.1, jy + 1.3); g.closePath(); }, '#a06a3a', LW);
    fillStroke(g, archP(7.1, 5.0, 0.9, 1.6), '#5a3a22', LW * 1.2); for (let k = 1; k < 3; k++) strokeOnly(g, g => { g.moveTo(7.1 + k * 0.3, 5.45); g.lineTo(7.1 + k * 0.3, 6.6); }, LW * 0.6, '#2a1a10');
    // red plinth with white triangles, lane
    g.fillStyle = '#8a2a20'; g.fillRect(0, 6.6, 12, 0.35); g.fillStyle = '#efe6d4'; for (let x = 0.1; x < 12; x += 0.3) { P(g, g => { g.moveTo(x, 6.9); g.lineTo(x + 0.08, 6.7); g.lineTo(x + 0.16, 6.9); g.closePath(); }); g.fill(); }
    fillStroke(g, g => g.rect(-0.1, 6.95, 12.2, 2.1), '#b8a080', LW);
    // string of marigold flags across the top
    strokeOnly(g, g => { g.moveTo(4.0, 2.2); g.quadraticCurveTo(6.0, 2.9, 8.0, 2.4); }, LW * 0.6, '#3a2a1e');
    for (let k = 0; k < 12; k++) { const t = k / 11, x = 4.0 + t * 4, y = (1 - t) * (1 - t) * 2.2 + 2 * (1 - t) * t * 2.9 + t * t * 2.4; fillStroke(g, g => { g.moveTo(x - 0.08, y); g.lineTo(x + 0.08, y); g.lineTo(x, y + 0.18); g.closePath(); }, k % 2 ? '#e0702a' : '#e8c03a', LW * 0.4); }
  }, 6, 4.5), 0, 2.8, -3);
}
export function doorWarm() { // mother at the hut door at night: warm lit room behind, toran on top, mud wall with folk motifs
  return at(layer(12, 9, 110, g => {
    const wall = '#3a3e4a';
    wallBase(g, wall, '#1a1c24', 11);
    // folk mandana motifs on the outer wall
    g.strokeStyle = 'rgba(220,214,200,0.55)'; g.lineWidth = LW * 0.8;
    for (const [x, y] of [[3.9, 3.4], [8.1, 3.4], [3.9, 5.2], [8.1, 5.2]]) { P(g, g => { for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 0.3, y + Math.sin(a) * 0.3); } g.moveTo(x + 0.18, y); g.arc(x, y, 0.18, 0, TAU); }); g.stroke(); }
    // door opening with warm room inside
    const dx = 4.5, dw = 3.0, dy = 2.3;
    const room = g => g.rect(dx, dy, dw, 6.8);
    const gr = g.createRadialGradient(6, 4.2, 0.3, 6, 4.5, 3.6); gr.addColorStop(0, '#f2b868'); gr.addColorStop(0.6, '#a8642a'); gr.addColorStop(1, '#4a2a14'); g.fillStyle = gr; P(g, room); g.fill();
    clipTo(g, room, () => {
      fillStroke(g, g => g.rect(dx + 0.2, 3.5, 2.6, 0.08), '#5a3a20', LW); // shelf
      for (const [x, c, r] of [[4.95, '#c9963a', 0.14], [5.4, '#8a4a2a', 0.11], [7.3, '#c9963a', 0.12], [7.0, '#6a3a20', 0.1]]) fillStroke(g, g => g.ellipse(x, 3.5 - r, r, r, 0, 0, TAU), c, LW * 0.7);
      fillStroke(g, archP(dx + 0.3, 4.3, 0.5, 0.8), '#6a3a18', LW * 0.8); fillStroke(g, archP(dx + 2.2, 4.3, 0.5, 0.8), '#6a3a18', LW * 0.8);
      fillStroke(g, g => g.ellipse(dx + 2.45, 5.08, 0.08, 0.03, 0, 0, TAU), '#c9963a', LW * 0.5);
      fillStroke(g, g => { g.moveTo(dx + 2.45, 4.92); g.quadraticCurveTo(dx + 2.49, 5.0, dx + 2.45, 5.06); g.quadraticCurveTo(dx + 2.41, 5.0, dx + 2.45, 4.92); }, '#fff2b0', 0);
      hatch(g, [dx, dy, dw, 6.8], { angle: Math.PI / 2, gap: 0.05, lw: 0.005, col: 'rgba(80,30,10,0.12)' });
    });
    // carved wooden frame + threshold
    for (const x of [dx - 0.35, dx + dw]) { fillStroke(g, g => g.rect(x, dy - 0.3, 0.35, 7), '#4a2c18', LW * 1.4); for (let y = dy; y < 7; y += 0.4) fillStroke(g, g => { g.moveTo(x + 0.175, y); g.lineTo(x + 0.3, y + 0.2); g.lineTo(x + 0.175, y + 0.4); g.lineTo(x + 0.05, y + 0.2); g.closePath(); }, '#6a4428', LW * 0.5); }
    fillStroke(g, g => g.rect(dx - 0.5, dy - 0.5, dw + 1.0, 0.3), '#4a2c18', LW * 1.4);
    // toran: mango leaves + marigolds
    strokeOnly(g, g => { g.moveTo(dx - 0.3, dy - 0.15); g.lineTo(dx + dw + 0.3, dy - 0.15); }, LW * 0.8, '#3a2a1e');
    for (let k = 0; k < 14; k++) { const x = dx - 0.2 + k * (dw + 0.4) / 13; fillStroke(g, g => { g.moveTo(x, dy - 0.15); g.quadraticCurveTo(x + 0.09, dy + 0.1, x, dy + 0.3); g.quadraticCurveTo(x - 0.09, dy + 0.1, x, dy - 0.15); }, '#3a6a30', LW * 0.5); if (k % 2) fillStroke(g, g => g.arc(x + 0.1, dy - 0.05, 0.05, 0, TAU), '#e8902a', LW * 0.4); }
    // red plinth with white triangles
    g.fillStyle = '#6a2a20'; g.fillRect(0, 6.5, dx - 0.35, 0.4); g.fillRect(dx + dw + 0.35, 6.5, 12, 0.4); g.fillStyle = '#d8d0c0';
    for (let x = 0.1; x < 12; x += 0.3) { if (x > dx - 0.5 && x < dx + dw + 0.4) continue; P(g, g => { g.moveTo(x, 6.85); g.lineTo(x + 0.08, 6.6); g.lineTo(x + 0.16, 6.85); g.closePath(); }); g.fill(); }
    const vg = g.createRadialGradient(6, 4.5, 2, 6, 4.5, 7); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = vg; g.fillRect(0, 0, 12, 9);
  }, 6, 4.5), 0, 2.8, -3);
}
export function darkStone() { // inside-the-well wall for ghost close-ups
  return at(layer(12, 10, 70, g => {
    g.fillStyle = '#14181c'; g.fillRect(0, 0, 12, 10); const R = rng(9);
    for (let r = 0; r < 18; r++) for (let k = 0; k < 9; k++) { const x = k * 1.4 + (r % 2) * 0.7 - 0.5, y = r * 0.6; const c = 18 + Math.floor(R() * 14); fillStroke(g, g => g.rect(x + 0.04, y + 0.04, 1.32, 0.52), `rgb(${c},${c + 3},${c + 6})`, LW * 0.8, '#07090b'); }
    g.fillStyle = 'rgba(30,60,50,0.25)'; for (let i = 0; i < 30; i++) { P(g, g => g.ellipse(R() * 12, R() * 10, 0.6, 0.08, 0, 0, TAU)); g.fill(); }
    for (let i = 0; i < 40; i++) { const x = R() * 12, y = R() * 10; strokeOnly(g, g => { g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 0.1, y + 0.6 + R()); }, LW * 0.6, 'rgba(120,150,170,0.15)'); }
  }, 6, 5), 0, 2.8, -3);
}
export function footprintGround() {
  return layer(6, 14, 140, g => {
    g.fillStyle = '#5a5048'; g.fillRect(0, 0, 6, 14); const R = rng(14);
    for (let i = 0; i < 1500; i++) { g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.12)' : 'rgba(255,240,220,0.06)'; P(g, g => g.ellipse(R() * 6, R() * 14, 0.02 + R() * 0.05, 0.01 + R() * 0.03, R() * 3, 0, TAU)); g.fill(); }
    for (let i = 0; i < 40; i++) { const x = R() * 6, y = R() * 14; fillStroke(g, g => g.ellipse(x, y, 0.06, 0.04, 0, 0, TAU), '#6e645a', LW * 0.6); }
    // wet footprints going up (towards the well at the top)
    const foot = (x, y, s) => { g.save(); g.translate(x, y); g.scale(1.7, 1.7); g.translate(-x, -y);
      // sole: wide ball, arch cut-in on the inner side, narrow heel
      const f = g => { g.moveTo(x - 0.02 * s, y - 0.27); g.bezierCurveTo(x + 0.08 * s, y - 0.29, x + 0.13 * s, y - 0.22, x + 0.12 * s, y - 0.12);
        g.bezierCurveTo(x + 0.11 * s, y - 0.02, x + 0.07 * s, y + 0.06, x + 0.075 * s, y + 0.14); g.bezierCurveTo(x + 0.08 * s, y + 0.24, x - 0.06 * s, y + 0.26, x - 0.065 * s, y + 0.15);
        g.bezierCurveTo(x - 0.07 * s, y + 0.06, x - 0.02 * s, y + 0.0, x - 0.05 * s, y - 0.1); g.bezierCurveTo(x - 0.08 * s, y - 0.2, x - 0.08 * s, y - 0.26, x - 0.02 * s, y - 0.27); g.closePath(); };
      fillStroke(g, f, 'rgba(32,27,24,0.78)', LW * 0.5, 'rgba(20,16,14,0.85)');
      const toes = [[-0.055, -0.345, 0.034], [0.0, -0.36, 0.026], [0.042, -0.35, 0.022], [0.077, -0.33, 0.019], [0.105, -0.3, 0.016]];
      for (const [dx, dy, r] of toes) fillStroke(g, g => g.ellipse(x + dx * s, y + dy, r, r * 1.2, 0, 0, TAU), 'rgba(32,27,24,0.78)', LW * 0.4, 'rgba(20,16,14,0.85)');
      g.fillStyle = 'rgba(180,200,220,0.25)'; P(g, g => g.ellipse(x - 0.03 * s, y - 0.15, 0.03, 0.06, 0, 0, TAU)); g.fill();
      g.fillStyle = 'rgba(30,26,24,0.3)'; for (let k = 0; k < 6; k++) { P(g, g => g.arc(x + (R() - 0.5) * 0.4, y + (R() - 0.5) * 0.5, 0.015 + R() * 0.02, 0, TAU)); g.fill(); }
      g.restore();
    };
    for (let i = 0; i < 10; i++) foot(3 + (i % 2 ? 0.4 : -0.4), 13.0 - i * 1.25, i % 2 ? 1 : -1);
    // well rim at top
    fillStroke(g, g => g.ellipse(3, 0.2, 2.6, 0.9, 0, 0, TAU), '#7a7474', LW * 2);
    for (let k = 0; k < 16; k++) { const a = Math.PI * k / 15; strokeOnly(g, g => { g.moveTo(3 + Math.cos(a) * 2.0, 0.2 + Math.sin(a) * 0.62); g.lineTo(3 + Math.cos(a) * 2.6, 0.2 + Math.sin(a) * 0.9); }, LW, '#3a3436'); }
    fillStroke(g, g => g.ellipse(3, 0.2, 2.0, 0.62, 0, 0, TAU), '#050608', LW * 1.5);
  }, 3, 7);
}
// lying broken lantern
export function lanternSprite(lit = true, broken = false, top = false) { // hurricane lantern: wire bail, vented hood, side tubes, bulging glass globe with wire guards, burner, fuel tank
  return layer(0.7, 1.0, 400, g => {
    const metal = '#5e6068', metalS = '#3e4048', brass = '#a8843a';
    // wire bail: flat top (hidden in the fist) then down to the hood sides
    strokeOnly(g, g => { g.moveTo(0.15, 0.33); g.bezierCurveTo(0.15, 0.2, 0.24, 0.1, 0.27, 0.035); g.lineTo(0.43, 0.035); g.bezierCurveTo(0.46, 0.1, 0.55, 0.2, 0.55, 0.33); }, 0.024, '#1a1a1e');
    strokeOnly(g, g => { g.moveTo(0.15, 0.33); g.bezierCurveTo(0.15, 0.2, 0.24, 0.1, 0.27, 0.035); g.lineTo(0.43, 0.035); g.bezierCurveTo(0.46, 0.1, 0.55, 0.2, 0.55, 0.33); }, 0.01, '#8a8c94');
    // side tubes
    for (const x of [0.12, 0.58]) { fillStroke(g, g => g.roundRect(x - 0.022, 0.32, 0.044, 0.54, 0.02), metal, LW * 0.8); }
    // glass globe
    const glass = g => { g.moveTo(0.23, 0.37); g.bezierCurveTo(0.1, 0.46, 0.1, 0.71, 0.23, 0.8); g.lineTo(0.47, 0.8); g.bezierCurveTo(0.6, 0.71, 0.6, 0.46, 0.47, 0.37); g.closePath(); };
    if (lit) { const gr = g.createRadialGradient(0.35, 0.62, 0.02, 0.35, 0.6, 0.26); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(0.5, '#ffc870'); gr.addColorStop(1, '#e08a30'); fillStroke(g, glass, gr, LW); }
    else fillStroke(g, glass, 'rgba(190,200,210,0.75)', LW);
    clipTo(g, glass, () => { g.fillStyle = 'rgba(255,255,255,0.45)'; P(g, g => g.ellipse(0.2, 0.55, 0.025, 0.12, 0.1, 0, TAU)); g.fill(); });
    if (lit) { fillStroke(g, g => { g.moveTo(0.35, 0.5); g.quadraticCurveTo(0.42, 0.62, 0.35, 0.72); g.quadraticCurveTo(0.28, 0.62, 0.35, 0.5); }, '#fffbe0', LW * 0.3, '#f0a030'); fillStroke(g, g => g.ellipse(0.35, 0.66, 0.018, 0.035, 0, 0, TAU), '#ffffff', 0); }
    strokeOnly(g, g => { g.moveTo(0.35, 0.72); g.lineTo(0.35, 0.79); }, 0.012, '#3a2a20'); // wick
    if (broken) { strokeOnly(g, g => { g.moveTo(0.25, 0.42); g.lineTo(0.32, 0.54); g.lineTo(0.27, 0.64); g.moveTo(0.32, 0.54); g.lineTo(0.42, 0.52); }, LW * 0.8, '#e8f0f8'); }
    // wire guards over the glass
    for (const [x0, bow] of [[0.24, -0.07], [0.35, 0], [0.46, 0.07]]) strokeOnly(g, g => { g.moveTo(x0, 0.37); g.quadraticCurveTo(x0 + bow, 0.58, x0, 0.8); }, 0.011, '#2a2a30');
    strokeOnly(g, g => { g.moveTo(0.14, 0.59); g.quadraticCurveTo(0.35, 0.64, 0.56, 0.59); }, 0.011, '#2a2a30');
    // vented hood + top cap
    const hood = g => { g.moveTo(0.16, 0.38); g.quadraticCurveTo(0.18, 0.26, 0.29, 0.22); g.lineTo(0.41, 0.22); g.quadraticCurveTo(0.52, 0.26, 0.54, 0.38); g.closePath(); };
    fillStroke(g, hood, metal, LW); clipTo(g, hood, () => { g.fillStyle = metalS; g.fillRect(0.4, 0.2, 0.2, 0.2); for (let i = 0; i < 5; i++) fillStroke(g, g => g.arc(0.24 + i * 0.055, 0.32, 0.01, 0, TAU), '#141418', 0); });
    fillStroke(g, g => g.roundRect(0.28, 0.17, 0.14, 0.055, 0.015), metalS, LW * 0.8);
    // burner collar + fuel tank
    fillStroke(g, g => g.rect(0.22, 0.8, 0.26, 0.04), brass, LW * 0.8);
    const tank = g => { g.moveTo(0.1, 0.85); g.lineTo(0.6, 0.85); g.bezierCurveTo(0.66, 0.88, 0.64, 0.95, 0.58, 0.96); g.lineTo(0.12, 0.96); g.bezierCurveTo(0.06, 0.95, 0.04, 0.88, 0.1, 0.85); g.closePath(); };
    fillStroke(g, tank, metal, LW); clipTo(g, tank, () => { g.fillStyle = metalS; g.fillRect(0.42, 0.84, 0.3, 0.14); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0.14, 0.87, 0.14, 0.012); });
    fillStroke(g, g => g.rect(0.47, 0.835, 0.04, 0.02), brass, LW * 0.5); // wick knob
  }, 0.35, top ? 0.03 : 0.92);
}
// mist: soft noise sheet
export function mistLayer(w, h, opacity = 0.25, seed = 1, col = '#a8b8d0') {
  const tex = canvasTex(w, h, 24, g => {
    const R = rng(seed);
    for (let i = 0; i < 70; i++) { const x = R() * w, y = h * 0.3 + R() * h * 0.7, r = 0.8 + R() * 2.2; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; P(g, g => g.ellipse(x, y, r * 1.8, r * 0.6, 0, 0, TAU)); g.fill(); }
    // soft top and bottom edges: no hard line where the mist sheet meets the ground
    g.globalCompositeOperation = 'destination-in'; const fe = g.createLinearGradient(0, 0, 0, h); fe.addColorStop(0, 'rgba(0,0,0,0)'); fe.addColorStop(0.25, 'rgba(0,0,0,1)'); fe.addColorStop(0.7, 'rgba(0,0,0,1)'); fe.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = fe; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
  });
  tex.wrapS = THREE.RepeatWrapping;
  const p = plane(tex, w, h, w / 2, h, { glow: true, color: col, opacity });
  p.userData.mesh.material.depthTest = true;
  return p;
}
export function dustMotes(n, box, col = '#cfd8e8', size = 0.04, seed = 3) {
  const R = rng(seed); const pos = new Float32Array(n * 3), base = [];
  for (let i = 0; i < n; i++) base.push([box[0] + R() * box[3], box[1] + R() * box[4], box[2] + R() * box[5], R() * TAU, 0.03 + R() * 0.08]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: dotTex, color: col, size, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false; pts.userData.glow = true;
  pts.userData.update = t => { for (let i = 0; i < n; i++) { const [x, y, z, ph, sp] = base[i]; pos[i * 3] = x + Math.sin(t * 0.5 + ph) * 0.25; pos[i * 3 + 1] = box[1] + ((y - box[1] + t * sp) % box[4]); pos[i * 3 + 2] = z; } geo.attributes.position.needsUpdate = true; };
  pts.userData.update(0); return pts;
}
