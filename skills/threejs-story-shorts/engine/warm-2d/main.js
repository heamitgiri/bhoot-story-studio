import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  TAU, INK, LW, rng, clamp, ease, seg, lerp, bump, keys, shadeCol, shape, line, canvasTex, plane, part, applyTint,
  glow, makeChar, makeDiya, makeFlame, basketTex, skyPlane, hills, houses, tree, groundPlane, dust, textPlane,
} from './lib.js';

const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

// ---------- cast ----------
const CAST = {
  dada: { skin: '#c98d5f', kurta: '#efe6d2', vest: '#7a4a2c', trim: '#d9a23a', sash: '#a8432c', head: 'turban', headColor: '#f1ead8', beard: '#efeee8', mustache: '#efeee8', brow: '#e8e4dc', pajama: '#e9dfc8', shoe: '#5a3520', jewel: '#c9483a' },
  chotu: { s: 0.68, headScale: 1.38, skin: '#b97a4c', kurta: '#d8692f', sash: '#f0c24e', head: 'hair', headColor: '#24170f', pajama: '#efe6d2', shoe: '#6b3f22', pattern: 'rgba(255,220,150,0.6)' },
  raju: { s: 0.7, headScale: 1.32, skin: '#dba37a', kurta: '#f2e2b8', vest: '#2f7a5a', trim: '#e8c35a', head: 'cap', headColor: '#c9302c', capBand: '#e2a83a', pajama: '#f6efe0', shoe: '#7a2a1c' },
  seth: { skin: '#c4885a', kurta: '#8e2f25', vest: '#5a2a1e', trim: '#e8c35a', sash: '#e2a83a', head: 'turban', headColor: '#d9a23a', mustache: '#2a1a10', pajama: '#efe6d2', shoe: '#3e2414', jewel: '#2f7a5a' },
  man1: { skin: '#b9804f', kurta: '#c79a3d', head: 'turban', headColor: '#b03a2e', mustache: '#2a1a10', pajama: '#e8dcc0', sash: '#6b3f22' },
  man2: { skin: '#a8703f', kurta: '#3f6f8a', vest: '#6b4a2c', head: 'cap', headColor: '#efe6d2', beard: '#3a2a1c', pajama: '#e8dcc0' },
};

// ---------- builders ----------
function newScene(bg) { const s = new THREE.Scene(); s.background = new THREE.Color(bg || '#000'); return s; }
function cam() { const c = new THREE.PerspectiveCamera(28, W / H, 0.1, 300); return c; }
function look(c, x, y, z, lx, ly, lz = 0) { c.position.set(x, y, z); c.lookAt(lx, ly, lz); }
const add = (s, o, x = 0, y = 0, z = 0) => { o.position.set(x, y, z); s.add(o); return o; };

function streetSet(s, o = {}) {
  add(s, skyPlane(60, 30, o.sky || [[0, '#e9a35b'], [0.6, '#f3c98b'], [1, '#f6d9a2']], { clouds: 6 }), 0, 8, -40);
  add(s, houses(40, 3.6, { seed: 4, walls: o.farWalls || ['#e7c08a', '#e2b57a', '#edcb97'] }), 0, 0, -10);
  add(s, houses(30, 3.0, { seed: o.seed || 8 }), 6, 0, -4);
  add(s, tree({ seed: 2 }), -3.5, 0, -2.6);
  add(s, tree({ seed: 6, leaf: '#6d8a40' }), 9, 0, -2.8);
  s.add(groundPlane(80, o.ground || '#d9a466'));
}
function pot(scale = 1, col = '#b5562f') {
  return part(0.7 * scale, 0.75 * scale, 0.35 * scale, 0.75 * scale, g => {
    g.scale(scale, scale);
    shape(g, g => { g.moveTo(0.22, 0.06); g.lineTo(0.48, 0.06); g.lineTo(0.45, 0.14); g.quadraticCurveTo(0.68, 0.30, 0.6, 0.55); g.quadraticCurveTo(0.52, 0.73, 0.35, 0.73); g.quadraticCurveTo(0.18, 0.73, 0.1, 0.55); g.quadraticCurveTo(0.02, 0.30, 0.25, 0.14); g.closePath(); }, col, { box: [0.02, 0.06, 0.66, 0.67] });
    line(g, [[0.12, 0.38], [0.58, 0.38]], LW * 0.6, '#f2d9a8'); line(g, [[0.1, 0.44], [0.6, 0.44]], LW * 0.6, '#f2d9a8');
  }, 200);
}
function courtyardSet(s, night = false) {
  add(s, skyPlane(40, 20, night ? [[0, '#0d1430'], [1, '#2a2f55']] : [[0, '#f0b26a'], [1, '#f6d6a0']], { stars: night ? 200 : 0 }), 0, 8, -30);
  // back wall
  add(s, part(16, 4.2, 8, 4.2, g => {
    shape(g, g => g.rect(0, 0.3, 16, 3.95), '#dca86c', { box: [0, 0.3, 16, 3.95], dens: 200, lw: LW * 1.5 });
    shape(g, g => g.rect(-0.1, 0.12, 16.2, 0.22), '#c08850', { lw: LW * 1.3 });
    shape(g, g => g.rect(0, 3.15, 16, 1.05), '#b97f48', { box: [0, 3.15, 16, 1.05], lw: LW * 1.3 });
    for (let x = 0.3; x < 16; x += 0.5) shape(g, g => { g.moveTo(x, 3.45); g.lineTo(x + 0.12, 3.6); g.lineTo(x, 3.75); g.lineTo(x - 0.12, 3.6); g.closePath(); }, '#e9c46a', { lw: LW * 0.5 });
    // niche
    const nx = 9.4; shape(g, g => { g.moveTo(nx, 2.4); g.lineTo(nx, 1.75); g.arc(nx + 0.35, 1.75, 0.35, Math.PI, TAU); g.lineTo(nx + 0.7, 2.4); g.closePath(); }, '#8a5a34', { lw: LW });
    // door
    const dx = 4.2, dw = 1.3, dh = 2.6;
    shape(g, g => { g.moveTo(dx, 4.2); g.lineTo(dx, 4.2 - dh + dw / 2); g.arc(dx + dw / 2, 4.2 - dh + dw / 2, dw / 2, Math.PI, TAU); g.lineTo(dx + dw, 4.2); g.closePath(); }, '#7a4626', { box: [dx, 1.6, dw, dh], lw: LW * 1.4 });
    line(g, [[dx + dw / 2, 1.65], [dx + dw / 2, 4.2]], LW);
    g.fillStyle = '#d8b25a'; for (let r = 0; r < 5; r++) for (const k of [0.2, 0.8]) { g.beginPath(); g.arc(dx + dw * k, 2.3 + r * 0.38, 0.03, 0, TAU); g.fill(); }
    // shelf with pots
    shape(g, g => g.rect(10.6, 1.9, 2.4, 0.1), '#6b3f22', { lw: LW });
    // marigold garland
    for (let i = 0; i < 60; i++) { const x = 3 + i * 0.17, y = 0.45 + Math.sin(i / 59 * Math.PI * 3) * -0.0 + 0.25 * Math.abs(Math.sin(i / 59 * Math.PI * 3)); g.fillStyle = i % 2 ? '#f39a1e' : '#f2c230'; g.beginPath(); g.arc(x, y, 0.07, 0, TAU); g.fill(); g.lineWidth = LW * 0.4; g.strokeStyle = INK; g.stroke(); }
  }, 90), 0, 0, -3);
  add(s, pot(1, '#a8502c'), 2.7, 2.31, -2.95); add(s, pot(0.8, '#c06a3a'), 3.3, 2.31, -2.95); add(s, pot(0.9, '#9c4a28'), 3.85, 2.31, -2.95);
  add(s, pot(1.2, '#a8502c'), -3.2, 0, -2.4); add(s, pot(0.9, '#b8613a'), -2.5, 0, -2.2);
  s.add(groundPlane(60, '#c9945c', { seed: 4 }));
  // red rug
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.4), new THREE.MeshBasicMaterial({ map: canvasTex(4.2, 2.4, 80, g => { g.fillStyle = '#9c2f24'; g.fillRect(0, 0, 4.2, 2.4); g.strokeStyle = '#e9b44c'; g.lineWidth = 0.06; g.strokeRect(0.15, 0.15, 3.9, 2.1); for (let x = 0.5; x < 4; x += 0.45) { g.fillStyle = (x * 10 | 0) % 2 ? '#f0e2c0' : '#2f8a8a'; g.beginPath(); g.moveTo(x, 1.05); g.lineTo(x + 0.1, 1.2); g.lineTo(x, 1.35); g.lineTo(x - 0.1, 1.2); g.closePath(); g.fill(); } }) }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(0.4, 0.004, 0.2); s.add(rug);
}
function nichelamp(s) { const d = makeDiya(true, 9); d.g.scale.setScalar(0.9); add(s, d.g, 1.55, 1.82, -2.95); d.pool.visible = false; return d; }

// toon pottery wheel + growing pot (real 3D)
function wheelAndPot(s) {
  const grad = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat); grad.needsUpdate = true; grad.minFilter = grad.magFilter = THREE.NearestFilter;
  const grp = new THREE.Group(); s.add(grp);
  const ringTex = canvasTex(1, 1, 256, g => { g.fillStyle = '#7a5a3c'; g.fillRect(0, 0, 1, 1); g.strokeStyle = '#4e3622'; g.lineWidth = 0.02; for (let r = 0.1; r < 0.5; r += 0.08) { g.beginPath(); g.arc(0.5, 0.5, r, 0, TAU); g.stroke(); } g.fillStyle = '#c99a5f'; for (let i = 0; i < 6; i++) { g.save(); g.translate(0.5, 0.5); g.rotate(i * TAU / 6); g.fillRect(0.1, -0.02, 0.38, 0.04); g.restore(); } });
  const wheelMat = [new THREE.MeshToonMaterial({ color: '#6b4a2e', gradientMap: grad }), new THREE.MeshToonMaterial({ map: ringTex, gradientMap: grad }), new THREE.MeshToonMaterial({ color: '#6b4a2e', gradientMap: grad })];
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.14, 48), wheelMat); wheel.position.y = 0.07; grp.add(wheel);
  const wo = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.63, 0.17, 48), new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })); wo.position.y = 0.07; grp.add(wo);
  const clayTex = canvasTex(1, 1, 128, g => { g.fillStyle = '#b5562f'; g.fillRect(0, 0, 1, 1); g.strokeStyle = 'rgba(80,30,10,0.35)'; g.lineWidth = 0.012; for (let y = 0.05; y < 1; y += 0.07) { g.beginPath(); g.moveTo(0, y); g.lineTo(1, y + 0.02); g.stroke(); } g.fillStyle = 'rgba(255,200,150,0.3)'; g.fillRect(0.1, 0, 0.06, 1); });
  clayTex.wrapS = THREE.RepeatWrapping;
  const potMat = new THREE.MeshToonMaterial({ map: clayTex, gradientMap: grad });
  const potMesh = new THREE.Mesh(new THREE.BufferGeometry(), potMat); potMesh.position.y = 0.14; grp.add(potMesh);
  const potOut = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })); potOut.position.y = 0.14; grp.add(potOut);
  const amb = new THREE.AmbientLight('#ffe6c8', 1.4); const dl = new THREE.DirectionalLight('#fff2dc', 2.2); dl.position.set(-3, 5, 4); s.add(amb, dl);
  return {
    grp, wheel,
    set(t, grow) {
      wheel.rotation.y = t * 7; potMesh.rotation.y = t * 7;
      const h = lerp(0.12, 0.62, grow), bulge = lerp(0.24, 0.3, grow), neck = lerp(0.24, 0.12, grow);
      const pts = [];
      for (let i = 0; i <= 18; i++) { const k = i / 18; let r = bulge * Math.sin(Math.PI * (0.15 + 0.75 * k)) * (1 - k) + neck * k * 1.0; r = Math.max(0.05, lerp(0.2, r, 1)); if (k > 0.85) r = lerp(neck, neck * 1.35, (k - 0.85) / 0.15); pts.push(new THREE.Vector2(r, k * h)); }
      const geo = new THREE.LatheGeometry(pts, 40);
      potMesh.geometry.dispose(); potMesh.geometry = geo;
      const geo2 = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p.x + 0.022, p.y)), 40);
      potOut.geometry.dispose(); potOut.geometry = geo2;
    },
  };
}
function camelSprite(pose) {
  return part(2.2, 2.0, 1.1, 2.0, g => {
    g.fillStyle = '#4a2a18'; g.strokeStyle = '#4a2a18'; g.lineCap = 'round';
    g.beginPath(); g.ellipse(1.0, 0.95, 0.55, 0.28, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(1.0, 0.68, 0.26, 0.2, 0, 0, TAU); g.fill();
    g.lineWidth = 0.13; g.beginPath(); g.moveTo(1.45, 0.9); g.quadraticCurveTo(1.75, 0.85, 1.75, 0.45); g.stroke();
    g.beginPath(); g.ellipse(1.88, 0.42, 0.16, 0.08, 0.2, 0, TAU); g.fill();
    g.lineWidth = 0.08; const L = pose ? [0.15, -0.1, -0.12, 0.14] : [-0.12, 0.14, 0.15, -0.1];
    [[0.65, L[0]], [0.8, L[1]], [1.25, L[2]], [1.38, L[3]]].forEach(([x, d]) => { g.beginPath(); g.moveTo(x, 1.1); g.lineTo(x + d, 1.98); g.stroke(); });
    g.lineWidth = 0.05; g.beginPath(); g.moveTo(0.45, 0.95); g.quadraticCurveTo(0.35, 1.1, 0.4, 1.3); g.stroke();
  }, 60);
}
function walkerSilhouette(pose) {
  return part(0.8, 1.9, 0.4, 1.9, g => {
    g.fillStyle = '#4a2a18'; g.strokeStyle = '#4a2a18';
    g.beginPath(); g.arc(0.42, 0.22, 0.13, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(0.4, 0.12, 0.17, 0.08, 0, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(0.3, 0.38); g.lineTo(0.52, 0.38); g.lineTo(0.62, 1.2); g.lineTo(0.2, 1.2); g.closePath(); g.fill();
    g.lineWidth = 0.09; g.lineCap = 'round'; const d = pose ? 0.15 : -0.15;
    g.beginPath(); g.moveTo(0.38, 1.15); g.lineTo(0.38 + d, 1.85); g.stroke(); g.beginPath(); g.moveTo(0.44, 1.15); g.lineTo(0.44 - d, 1.85); g.stroke();
    g.beginPath(); g.moveTo(0.5, 0.45); g.lineTo(0.78, 0.7); g.stroke();
  }, 60);
}
function stalls(W) {
  return part(W, 3.2, W / 2, 3.2, g => {
    const R = rng(31); const cols = [['#b8392c', '#f1e2bc'], ['#d99a2b', '#f6e7c4'], ['#2f7a72', '#f1e2bc'], ['#8a3a7a', '#f3dfb5']];
    for (let x = 0.2; x < W; x += 2.6) {
      const [a, b] = cols[Math.floor(R() * cols.length)];
      line(g, [[x + 0.1, 0.9], [x + 0.1, 3.2]], LW * 3, '#6b3f22'); line(g, [[x + 2.3, 0.9], [x + 2.3, 3.2]], LW * 3, '#6b3f22');
      shape(g, g => g.rect(x, 2.2, 2.4, 1.0), '#8a5a34', { box: [x, 2.2, 2.4, 1], lw: LW * 1.2 });
      for (let k = 0; k < 4; k++) { const px = x + 0.3 + k * 0.5, py = 2.2; const c = ['#c06a3a', '#e3b04b', '#7a9a3a', '#b8392c'][Math.floor(R() * 4)]; shape(g, g => g.ellipse(px, py - 0.15, 0.2, 0.17, 0, 0, TAU), c, { lw: LW }); }
      const aw = g => { g.moveTo(x - 0.1, 0.55); g.lineTo(x + 2.5, 0.55); g.lineTo(x + 2.7, 1.1); g.lineTo(x - 0.3, 1.1); g.closePath(); };
      shape(g, aw, a, { box: [x - 0.3, 0.55, 3, 0.55], lw: LW * 1.2 });
      g.save(); g.beginPath(); aw(g); g.clip(); g.fillStyle = b; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(x - 0.1 + k * 0.4, 0.55); g.lineTo(x + 0.1 + k * 0.4, 0.55); g.lineTo(x + 0.05 + k * 0.42, 1.1); g.lineTo(x - 0.2 + k * 0.42, 1.1); g.closePath(); g.fill(); } g.restore();
      aw(g); g.beginPath(); aw(g); g.lineWidth = LW * 1.2; g.strokeStyle = INK; g.stroke();
      for (let k = 0; k < 9; k++) shape(g, g => g.arc(x - 0.2 + k * 0.35, 1.12, 0.1, 0, Math.PI), a, { lw: LW * 0.7 });
    }
  }, 80);
}
function crowd(W, seed) {
  return part(W, 2.2, W / 2, 2.2, g => {
    const R = rng(seed);
    for (let x = 0.2; x < W; x += 0.45 + R() * 0.4) {
      const c = ['#a8503c', '#c79a3d', '#5a7a8a', '#8a6a4a', '#b07a5a', '#6a5a8a'][Math.floor(R() * 6)], s = 0.85 + R() * 0.25;
      const y0 = 2.2 - 1.9 * s;
      shape(g, g => { g.moveTo(x - 0.2 * s, 2.2); g.lineTo(x - 0.17 * s, y0 + 0.55 * s); g.quadraticCurveTo(x, y0 + 0.45 * s, x + 0.17 * s, y0 + 0.55 * s); g.lineTo(x + 0.2 * s, 2.2); g.closePath(); }, c, { lw: LW * 0.8, ink: 'rgba(58,35,20,0.6)' });
      shape(g, g => g.arc(x, y0 + 0.3 * s, 0.15 * s, 0, TAU), '#b9804f', { lw: LW * 0.8, ink: 'rgba(58,35,20,0.6)' });
      shape(g, g => g.ellipse(x, y0 + 0.18 * s, 0.17 * s, 0.1 * s, 0, 0, TAU), ['#efe6d2', '#b03a2e', '#d9a23a', '#2f7a72'][Math.floor(R() * 4)], { lw: LW * 0.8, ink: 'rgba(58,35,20,0.6)' });
    }
  }, 70);
}
function shrine() {
  return part(1.1, 1.9, 0.55, 1.9, g => {
    shape(g, g => g.rect(0.05, 1.05, 1.0, 0.85), '#e9dcc0', { box: [0.05, 1.05, 1, 0.85] });
    shape(g, g => g.rect(0.12, 0.45, 0.86, 0.62), '#efe4cc', { box: [0.12, 0.45, 0.86, 0.62] });
    shape(g, g => { g.moveTo(0.3, 1.07); g.lineTo(0.3, 0.75); g.arc(0.55, 0.75, 0.25, Math.PI, TAU); g.lineTo(0.8, 1.07); g.closePath(); }, '#7a3a24', { lw: LW });
    shape(g, g => { g.moveTo(0.1, 0.47); g.quadraticCurveTo(0.55, -0.15, 1.0, 0.47); g.closePath(); }, '#e2d2b2', { box: [0.1, 0.05, 0.9, 0.42] });
    line(g, [[0.55, 0.12], [0.55, -0.05]], LW, INK);
    shape(g, g => { g.moveTo(0.55, -0.05); g.lineTo(0.75, 0.0); g.lineTo(0.55, 0.05); g.closePath(); }, '#e86a2a', { lw: LW * 0.6 });
    g.fillStyle = '#c9483a'; g.beginPath(); g.arc(0.55, 0.62, 0.05, 0, TAU); g.fill();
  }, 160);
}
function alleySet(s) {
  add(s, skyPlane(50, 26, [[0, '#0b1230'], [0.7, '#27325e'], [1, '#3a4270']], { stars: 260 }), 0, 9, -40);
  const moon = part(2, 2, 1, 1, g => { shape(g, g => g.arc(1, 1, 0.8, 0, TAU), '#f4ecd0', { box: [0.2, 0.2, 1.6, 1.6], line: false }); g.fillStyle = 'rgba(180,170,140,0.4)'; [[0.8, 0.8, 0.15], [1.2, 1.2, 0.2], [1.25, 0.7, 0.1]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }); }, 100, { glow: true });
  add(s, moon, -1.6, 7.2, -30); add(s, glow(9, '#8fa0d0', 0.5), -1.6, 7.2, -30.5);
  add(s, houses(40, 4.0, { seed: 15, walls: ['#cfa577', '#c49a6c', '#d6b084'] }), 0, 0, -9);
  add(s, houses(30, 3.3, { seed: 23, walls: ['#d9a465', '#cf9a5c', '#e1b277'] }), 4, 0, -2.4);
  s.add(groundPlane(80, '#c99a62', { seed: 9 }));
}

// ---------- shots ----------
const shots = [];
function shot(len, build) { const start = shots.length ? shots[shots.length - 1].end : 0; shots.push({ start, end: start + len, build }); }
const NIGHT = new THREE.Color(0.06, 0.08, 0.2);

// S1 — desert sunset with caravan
shot(5, () => {
  const s = newScene('#e08a44'), c = cam();
  add(s, skyPlane(34, 40, [[0, '#c96a35'], [0.45, '#ec9b52'], [0.75, '#f6c47c'], [1, '#f8d79a']], { clouds: 5, cloudCol: 'rgba(255,200,140,0.35)' }), 0, 4, -40);
  add(s, part(6, 6, 3, 3, g => { shape(g, g => g.arc(3, 3, 2.2, 0, TAU), '#fbd88e', { line: false, box: [0.8, 0.8, 4.4, 4.4] }); }, 60, { glow: true }), 0, 2.2, -38);
  add(s, glow(18, '#ffb060', 0.6), 0, 2.2, -38.5);
  add(s, hills(60, 6, '#c47d45', 3, { top: 0.4 }), 0, 0.5, -30);
  add(s, hills(50, 5, '#b06a3a', 5, { top: 0.45 }), 0, 0, -18);
  add(s, houses(16, 2.4, { seed: 2, walls: ['#8a4f2c', '#7e4626', '#91552f'], door: '#5a3018', win: '#5a3018' }), 3, 0, -13);
  add(s, tree({ leaf: '#6a4a2a' }), -2.5, 0, -12.5);
  const camels = [];
  for (let i = 0; i < 4; i++) { const a = camelSprite(0), b = camelSprite(1); const gq = new THREE.Group(); gq.add(a, b); add(s, gq, 0, 0.0, -9); camels.push({ gq, a, b, off: i * 2.1 }); }
  const walker = new THREE.Group(); const wa = walkerSilhouette(0), wb = walkerSilhouette(1); walker.add(wa, wb); add(s, walker, 0, 0, -9);
  add(s, hills(30, 6, '#9a5a32', 9, { top: 0.387, var: 0.08, grass: 30, line: true }), 0, -3.5, -4);
  const birds = [];
  for (let i = 0; i < 5; i++) { const b = part(0.5, 0.2, 0.25, 0.1, g => { g.beginPath(); g.moveTo(0.02, 0.05); g.quadraticCurveTo(0.12, 0.0, 0.25, 0.12); g.quadraticCurveTo(0.38, 0.0, 0.48, 0.05); g.lineWidth = 0.035; g.strokeStyle = '#4a2a18'; g.stroke(); }, 120); s.add(b); birds.push(b); }
  const motes = dust(60, [-5, 0, -6, 10, 7, 8], '#ffd9a0', 0.06); s.add(motes);
  return {
    s, c, update(t) {
      look(c, lerp(-0.3, 0.3, t / 5), lerp(2.2, 2.6, ease(t / 5)), lerp(15, 11.5, ease(t / 5)), 0, 2.2, -10);
      camels.forEach((k, i) => { const x = -7 + k.off + t * 0.9; k.gq.position.x = x - 2.5; const p = Math.floor(t * 4 + i) % 2; k.a.visible = !p; k.b.visible = !!p; k.gq.position.y = 0.04 * Math.abs(Math.sin(t * 6 + i)); });
      walker.position.x = 1.6 + t * 0.9 - 2.5 + 0.3; const wp = Math.floor(t * 4) % 2; wa.visible = !wp; wb.visible = !!wp;
      birds.forEach((b, i) => { b.position.set(-3 + i * 0.6 + t * 0.8, 4.6 + Math.sin(i * 2.3) * 0.4 + t * 0.08, -8 - i * 0.3); b.scale.y = 0.6 + 0.4 * Math.sin(t * 9 + i); });
      motes.userData.update(t);
    },
  };
});

// S2 — courtyard: Dada at the wheel, Chotu watching
shot(7, () => {
  const s = newScene(), c = cam();
  courtyardSet(s); const lamp = nichelamp(s);
  const beam = part(4, 8, 2, 0, g => { const gr = g.createLinearGradient(0, 0, 0, 8); gr.addColorStop(0, 'rgba(255,240,200,0.45)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(1.2, 0); g.lineTo(2.2, 0); g.lineTo(4, 8); g.lineTo(0, 8); g.closePath(); g.fill(); }, 30, { additive: true, glow: true });
  add(s, beam, -2.2, 4.6, -1.5); beam.rotation.z = 0.35;
  const plank = part(2.2, 0.3, 1.1, 0.15, g => shape(g, g => g.rect(0.02, 0.05, 2.16, 0.18), '#7a4a2c', { box: [0, 0.05, 2.2, 0.2] }), 150); add(s, plank, 2.5, 0.12, -1.6);
  const drying = []; for (let i = 0; i < 6; i++) { const d = makeDiya(false); add(s, d.g, 1.65 + i * 0.34, 0.24, -1.58); drying.push(d); }
  const dada = makeChar(CAST.dada); dada.sit(); add(s, dada.root, -0.75, 0, -0.1);
  const wp = wheelAndPot(s); wp.grp.position.set(0.32, 0, 0.25);
  const chotu = makeChar(CAST.chotu); chotu.sit(); chotu.facing(-1); add(s, chotu.root, 1.55, 0, -0.35);
  const motes = dust(80, [-3, 0.5, -1.5, 3, 4, 2], '#fff0c8', 0.04); s.add(motes);
  return {
    s, c, update(t) {
      { const cx = keys(t, [[0, -0.25], [4.4, 0.0], [5.6, 0.45], [7, 0.45]]), cz = keys(t, [[0, 8.2], [4.4, 6.9], [5.6, 8.6], [7, 8.9]]), cy = keys(t, [[0, 1.4], [4.4, 1.15], [5.6, 1.3], [7, 1.3]]);
        look(c, cx, cy, cz, cx, 0.85); }
      wp.set(t, seg(t, 0.2, 4.6));
      dada.rest(); dada.sit();
      dada.armF.rotation.z = 1.25 + 0.06 * Math.sin(t * 5); dada.armB.rotation.z = 1.05 + 0.06 * Math.sin(t * 5 + 1);
      dada.torso.rotation.z = -0.12; dada.head.rotation.z = -0.15 + 0.02 * Math.sin(t * 1.3);
      dada.face(t > 4.8 ? 'happy' : 'neutral');
      if (t > 4.8) { dada.head.rotation.z = lerp(-0.15, 0.05, seg(t, 4.8, 5.4)); dada.torso.rotation.z = lerp(-0.12, 0.02, seg(t, 4.8, 5.4)); }
      chotu.rest(); chotu.sit();
      const clap = t > 5.0 && t < 6.6;
      chotu.armF.rotation.z = clap ? 1.35 + 0.28 * Math.abs(Math.sin(t * 11)) : 0.25;
      chotu.armB.rotation.z = clap ? 1.15 - 0.22 * Math.abs(Math.sin(t * 11)) : 0.15;
      chotu.face(t > 4.9 ? 'happy' : (t > 2.5 ? 'shock' : 'neutral'));
      chotu.head.rotation.z = t > 2.5 && t < 4.9 ? -0.12 : 0.05 * Math.sin(t * 2);
      chotu.hip.position.y = 0.45 + (clap ? 0.02 * Math.abs(Math.sin(t * 11)) : 0);
      lamp.update(t); motes.userData.update(t);
    },
  };
});

// S3 — Chotu walks with basket on head
shot(5, () => {
  const s = newScene(), c = cam();
  streetSet(s);
  const chotu = makeChar(CAST.chotu); add(s, chotu.root, 0, 0, 0);
  const basket = plane(basketTex, 0.9, 0.5, 0.45, 0.46); basket.position.set(0.05, 0.62, 0.05); chotu.head.add(basket);
  const fg = []; [[-0.2, '#a8502c', 1.0], [3.0, '#b8613a', 0.8], [5.8, '#9c4a28', 1.1]].forEach(([x, col, sc]) => { const p = pot(sc, col); add(s, p, x, 0, 3.2); fg.push(p); });
  const motes = dust(60, [-4, 0, -2, 14, 3, 4]); s.add(motes);
  return {
    s, c, update(t) {
      const x = -1.2 + t * 0.95; chotu.root.position.x = x;
      chotu.rest(); chotu.walk(t, 1.25, 0.45);
      chotu.armF.rotation.z = Math.PI - 0.35; chotu.face('happy');
      chotu.head.rotation.z = 0.03 * Math.sin(t * 7.8);
      look(c, x + 0.4, 1.25, 7.6, x + 0.4, 1.0);
      motes.userData.update(t);
    },
  };
});

// S4 — market: nobody buys, the rich boy kicks the diyas
shot(10, () => {
  const s = newScene(), c = cam();
  add(s, skyPlane(50, 26, [[0, '#eaa45c'], [1, '#f6d9a2']], { clouds: 5 }), 0, 8, -40);
  add(s, houses(40, 4.0, { seed: 12, walls: ['#e7c08a', '#e2b57a', '#edcb97'] }), 0, 0, -10);
  add(s, crowd(24, 3), 0, 0, -5.2);
  add(s, stalls(26), 0, 0, -3.4);
  s.add(groundPlane(80, '#d6a063', { seed: 13 }));
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.2), new THREE.MeshBasicMaterial({ map: canvasTex(2.2, 1.2, 100, g => { g.fillStyle = '#a63a2a'; g.fillRect(0, 0, 2.2, 1.2); g.strokeStyle = '#efc65a'; g.lineWidth = 0.05; g.strokeRect(0.1, 0.1, 2.0, 1.0); for (let x = 0.3; x < 2; x += 0.3) { g.fillStyle = '#f2e2bc'; g.beginPath(); g.arc(x, 0.6, 0.05, 0, TAU); g.fill(); } }) }));
  mat.rotation.x = -Math.PI / 2; mat.position.set(0.55, 0.004, 0.35); s.add(mat);
  const chotu = makeChar(CAST.chotu); chotu.sit(); add(s, chotu.root, -0.55, 0, 0.0);
  const diyas = []; const R = rng(77);
  for (let i = 0; i < 6; i++) { const d = makeDiya(false, i); const x0 = 0.15 + (i % 3) * 0.38 + (i > 2 ? 0.18 : 0), z0 = i > 2 ? 0.65 : 0.25; add(s, d.g, x0, 0.004, z0); diyas.push({ d, x0, z0, vx: -(0.6 + R() * 1.6), vy: 1.6 + R() * 1.4, spin: (R() - 0.5) * 14, vz: (R() - 0.2) * 0.8 }); }
  const keep = diyas[1]; keep.vx = -0.55; keep.vy = 1.2; keep.vz = 0.2;
  const p1 = makeChar(CAST.man1); add(s, p1.root, 0, 0, -1.3);
  const p2 = makeChar(CAST.man2); p2.facing(-1); add(s, p2.root, 0, 0, -0.9);
  const raju = makeChar(CAST.raju); raju.facing(-1); add(s, raju.root, 3, 0, 0.45);
  const tears = []; for (let i = 0; i < 4; i++) { const tt = part(0.06, 0.09, 0.03, 0.045, g => { g.fillStyle = '#9fd3f0'; g.beginPath(); g.moveTo(0.03, 0); g.quadraticCurveTo(0.06, 0.06, 0.03, 0.088); g.quadraticCurveTo(0, 0.06, 0.03, 0); g.fill(); }, 300, { glow: true }); s.add(tt); tears.push(tt); }
  const TK = 6.0; // kick time
  return {
    s, c, update(t) {
      // camera
      const shake = t > TK && t < TK + 0.4 ? Math.sin(t * 90) * 0.04 * (1 - (t - TK) / 0.4) : 0;
      const k = seg(t, 6.6, 9.8);
      look(c, lerp(0.45, -0.42, k) + shake, lerp(1.35, 0.95, k), lerp(9.2, 5.0, k), lerp(0.45, -0.45, k), lerp(0.9, 0.72, k));
      // passersby
      p1.rest(); p1.root.position.x = -3.2 + (t - 0.2) * 1.15; p1.walk(t, 1.0); p1.face('neutral');
      p2.rest(); p2.root.position.x = 3.6 - (t - 1.4) * 1.15; p2.walk(t + 0.3, 1.0); p2.face('neutral');
      p1.root.visible = t > 0.2 && t < 6; p2.root.visible = t > 1.4 && t < 7;
      // chotu
      chotu.rest(); chotu.sit();
      let face = 'neutral';
      if (t > 0.7 && t < 1.8) face = 'happy'; else if (t > 2.4 && t < 3.6) face = 'happy'; else if (t > 3.8) face = 'sad';
      if (t > TK + 0.05) face = 'shock'; if (t > TK + 1.0) face = 'cry';
      chotu.face(face);
      chotu.armF.rotation.z = (t > 0.7 && t < 1.8) || (t > 2.4 && t < 3.6) ? 1.1 : 0.3;
      if (t > TK + 0.05 && t < TK + 1.0) chotu.armF.rotation.z = 2.2;
      if (t > TK + 1.0) { chotu.armF.rotation.z = 0.4; chotu.hip.position.y = 0.45 + 0.012 * Math.sin(t * 16); chotu.head.rotation.z = -0.1; }
      const pick = seg(t, 8.4, 9.0) - seg(t, 9.2, 9.8);
      if (t > 8.4) chotu.armF.rotation.z = lerp(0.4, 1.0, seg(t, 8.4, 9.0)) - (t > 9.2 ? lerp(0, 0.1, seg(t, 9.2, 9.8)) : 0);
      chotu.head.rotation.z = (t < 4 ? 0.08 * Math.sin(t * 2) : chotu.head.rotation.z);
      // raju
      raju.rest();
      if (t < 3.6) raju.root.visible = false;
      else if (t < 5.0) { raju.root.visible = true; raju.facing(-1); raju.root.position.x = 3.2 - (t - 3.6) * 1.3; raju.walk(t, 1.4); raju.face('neutral'); }
      else if (t < TK + 0.45) { raju.facing(-1); raju.root.position.x = 3.2 - 1.4 * 1.3; raju.face('laugh'); raju.hip.position.y = 1.03 + 0.02 * Math.abs(Math.sin(t * 18)); raju.armF.rotation.z = 0.5; raju.legF.rotation.z = 1.3 * bump(t, TK - 0.12, TK + 0.4); raju.legB.rotation.z = -0.15 * bump(t, TK - 0.12, TK + 0.4); }
      else if (t < 7.1) { raju.facing(-1); raju.root.position.x = 3.2 - 1.4 * 1.3; raju.face('laugh'); raju.hip.position.y = 1.03 + 0.02 * Math.abs(Math.sin(t * 18)); raju.armB.rotation.z = -0.3; }
      else { raju.facing(1); raju.root.position.x = 3.2 - 1.4 * 1.3 + (t - 7.1) * 1.4; raju.walk(t, 1.4); raju.face('laugh'); }
      // diyas
      s.updateMatrixWorld(true);
      for (const D of diyas) {
        const tau = t - TK - 0.05;
        if (tau <= 0) { D.d.g.position.set(D.x0, 0.004, D.z0); D.d.g.rotation.z = 0; D.d.broken(false); continue; }
        const tl = (2 * D.vy) / 9.8;
        if (D === keep && t > 9.0) { const h = chotu.hand(); D.d.g.position.set(h.x - 0.12, h.y - 0.12, h.z + 0.05); D.d.g.rotation.z = 0; continue; }
        if (tau < tl) { D.d.g.position.set(D.x0 + D.vx * tau, 0.004 + D.vy * tau - 4.9 * tau * tau, D.z0 + D.vz * tau); D.d.g.rotation.z = D.spin * tau; }
        else { D.d.g.position.set(D.x0 + D.vx * tl, 0.004, D.z0 + D.vz * tl); D.d.g.rotation.z = 0; D.d.broken(D !== keep); }
      }
      // tears falling
      tears.forEach((tt, i) => { const ph = ((t - TK - 1) * 1.4 + i * 0.25) % 1; tt.visible = t > TK + 1.0; const hp = chotu.head.localToWorld(new THREE.Vector3(i % 2 ? 0.40 : 0.53, -0.25, 0.05)); tt.position.set(hp.x + 0.0, hp.y - ph * 0.5, hp.z + 0.05); tt.children[0].material.opacity = 1 - ph; });
    },
  };
});

// S5 — dusk: Chotu lights his diya at a roadside shrine
shot(4, () => {
  const s = newScene(), c = cam();
  streetSet(s, { sky: [[0, '#5a3a6a'], [0.5, '#c8645a'], [1, '#f2a060']], seed: 19 });
  const sh = shrine(); add(s, sh, 1.75, 0, -0.5);
  const shrineLamp = makeDiya(true, 3); shrineLamp.g.scale.setScalar(0.8); add(s, shrineLamp.g, 1.7, 0.86, -0.45);
  const chotu = makeChar(CAST.chotu); add(s, chotu.root, 0, 0, 0);
  const diya = makeDiya(false, 5); s.add(diya.g);
  const tint0 = new THREE.Color(0.98, 0.78, 0.7), tint1 = new THREE.Color(0.32, 0.25, 0.38);
  return {
    s, c, update(t) {
      applyTint(s, tint0.clone().lerp(tint1, t / 4));
      let x;
      if (t < 2.0) x = -0.2 + t * 0.55; else if (t < 3.0) x = 0.9; else x = 0.9 + (t - 3.0) * 0.55;
      chotu.root.position.x = x; chotu.rest();
      if (t < 2.0 || t >= 3.0) chotu.walk(t, 0.9, 0.3);
      chotu.armF.rotation.z = t > 1.9 && t < 3.0 ? lerp(0.9, 1.4, seg(t, 1.9, 2.3)) : 0.9;
      chotu.head.rotation.z = t < 2.4 ? -0.18 : -0.02;
      chotu.face(t > 2.6 ? 'happy' : 'sad');
      s.updateMatrixWorld(true);
      const h = chotu.hand(); diya.g.position.set(h.x - 0.1, h.y - 0.1, h.z + 0.05);
      diya.setLit(t > 2.45, seg(t, 2.45, 2.8)); diya.update(t); shrineLamp.update(t);
      look(c, x + 0.6, 1.1, 7.0, x + 0.6, 0.9);
    },
  };
});

// S6 — night alley: Chotu gives his diya to the crying rich boy
shot(8, () => {
  const s = newScene(), c = cam();
  alleySet(s);
  const raju = makeChar(CAST.raju); raju.sit(); raju.facing(-1); add(s, raju.root, 1.3, 0, -0.2);
  const chotu = makeChar(CAST.chotu); add(s, chotu.root, -2, 0, 0.1);
  const diya = makeDiya(true, 2); s.add(diya.g); diya.pool.children[0].material.opacity = 0.3; diya.pool.scale.setScalar(1.15);
  applyTint(s, NIGHT);
  const motes = dust(40, [-3, 0, -1, 6, 3, 2], '#ffcf8a', 0.035); s.add(motes);
  return {
    s, c, update(t) {
      const k = seg(t, 3.0, 7.5);
      look(c, lerp(-0.1, 0.75, k), lerp(1.3, 0.95, k), lerp(9.0, 5.4, k), lerp(-0.1, 0.75, k), lerp(1.0, 0.75, k));
      // chotu walks in
      chotu.rest(); let x = t < 2.6 ? -2.6 + t * 1.1 : 0.26; chotu.root.position.x = x;
      if (t < 2.6) chotu.walk(t, 1.2, 0.38);
      chotu.armF.rotation.z = t < 3.4 ? 0.9 : lerp(0.9, 1.45, seg(t, 3.4, 4.3));
      if (t > 5.4) chotu.armF.rotation.z = lerp(1.45, 0.2, seg(t, 5.4, 6.0));
      chotu.face(t > 6.2 ? 'happy' : (t > 2.6 ? 'sad' : 'neutral'));
      // raju crying, looks up, takes diya
      raju.rest(); raju.sit();
      raju.face(t < 4.0 ? 'cry' : (t < 6.0 ? 'shock' : 'happy'));
      raju.head.rotation.z = t < 4.0 ? -0.3 : lerp(-0.3, 0.1, seg(t, 4.0, 4.5));
      raju.torso.rotation.z = t < 4.0 ? -0.25 : lerp(-0.25, 0, seg(t, 4.0, 4.5));
      raju.hip.position.y = 0.45 + (t < 4 ? 0.012 * Math.sin(t * 15) : 0);
      raju.armF.rotation.z = t < 4.4 ? 0.7 : lerp(0.7, 1.35, seg(t, 4.4, 5.1));
      if (t > 5.4) raju.armF.rotation.z = lerp(1.35, 0.9, seg(t, 5.4, 6.2));
      raju.armB.rotation.z = 0.6;
      s.updateMatrixWorld(true);
      const owner = t < 5.2 ? chotu : raju;
      const h = owner.hand(); diya.g.position.set(h.x + (owner === raju ? 0.1 : -0.1), h.y - 0.1, h.z + 0.06);
      diya.update(t); motes.userData.update(t);
    },
  };
});

// S7 — the father arrives with a torch
shot(5, () => {
  const s = newScene(), c = cam();
  alleySet(s);
  const chotu = makeChar(CAST.chotu); add(s, chotu.root, 0.25, 0, 0.1);
  const raju = makeChar(CAST.raju); add(s, raju.root, 1.3, 0, 0.0);
  const seth = makeChar(CAST.seth); seth.facing(-1); add(s, seth.root, 3.8, 0, -0.25);
  const diya = makeDiya(true, 4); s.add(diya.g); diya.pool.scale.setScalar(1.1);
  const torch = new THREE.Group();
  torch.add(part(0.12, 1.0, 0.06, 0.0, g => { shape(g, g => g.rect(0.02, 0.05, 0.08, 0.95), '#6b3f22', { lw: LW * 0.7 }); shape(g, g => g.rect(0.0, 0.0, 0.12, 0.16), '#3a2a1c', { lw: LW * 0.6 }); }, 200));
  const tf = makeFlame(2.4); tf.position.y = 0.05; torch.add(tf);
  const tg = glow(1.4, '#ffaa50', 0.7); tg.position.y = 0.4; torch.add(tg);
  const tpool = glow(6, '#ff8a30', 0.32); tpool.position.set(0, 0.2, 0.4); torch.add(tpool);
  s.add(torch);
  applyTint(s, NIGHT);
  return {
    s, c, update(t) {
      look(c, lerp(1.4, 0.95, ease(t / 5)), lerp(1.35, 1.25, ease(t / 5)), lerp(9.0, 7.8, ease(t / 5)), lerp(1.4, 0.95, ease(t / 5)), 1.0);
      seth.rest();
      let sx = t < 1.6 ? 3.8 - t * 1.0 : 2.2; if (t > 2.6) sx = lerp(2.2, 1.15, seg(t, 2.6, 3.4));
      seth.root.position.x = sx;
      if (t < 1.6 || (t > 2.6 && t < 3.4)) seth.walk(t, 1.1, 0.35);
      seth.armB.rotation.z = -2.6 + 0.03 * Math.sin(t * 3);
      seth.armF.rotation.z = t > 1.7 && t < 2.6 ? 0.9 : (t > 3.4 ? lerp(0.2, 1.95, seg(t, 3.5, 4.1)) : 0.2);
      seth.face(t < 1.2 ? 'shock' : 'happy');
      raju.rest();
      let rx = 1.3; if (t > 1.1) rx = lerp(1.3, 1.85, seg(t, 1.1, 1.7)); if (t > 2.5) rx = lerp(1.85, 2.15, seg(t, 2.5, 3.2));
      raju.root.position.x = rx; raju.root.position.z = t > 2.5 ? lerp(0, -0.5, seg(t, 2.5, 3.2)) : 0;
      raju.facing(t > 1.0 && t < 3.0 ? 1 : -1);
      if (t > 1.1 && t < 1.7) raju.walk(t, 1.6, 0.4);
      raju.armF.rotation.z = t > 1.6 && t < 2.7 ? 1.4 : 0.9; raju.face('happy');
      chotu.rest(); chotu.face(t > 3.9 ? 'happy' : (t > 1.2 ? 'shock' : 'neutral')); chotu.head.rotation.z = t > 3.9 ? 0.12 : 0.05;
      s.updateMatrixWorld(true);
      const th = seth.hand(false); torch.position.set(th.x, th.y - 0.1, th.z + 0.05); torch.rotation.z = 0.0;
      tf.children[0].scale.set(1 - 0.06 * Math.sin(t * 19), 1 + 0.12 * Math.sin(t * 13) + 0.06 * Math.sin(t * 31), 1);
      tg.children[0].material.opacity = 0.8 + 0.1 * Math.sin(t * 11);
      const rh = raju.hand(); diya.g.position.set(rh.x + (raju.root.scale.x < 0 ? 0.1 : -0.1), rh.y - 0.1, rh.z + 0.06); diya.update(t);
    },
  };
});

// S8 — Diwali: the courtyard full of diyas
shot(8.5, () => {
  const s = newScene(), c = cam();
  courtyardSet(s, true); const lamp = nichelamp(s);
  const lamps = [lamp]; const R = rng(5);
  for (let i = 0; i < 18; i++) { const d = makeDiya(true, i); d.pooled = false; d.setLit(true); add(s, d.g, -4 + i * 0.5, 4.22, -2.96); lamps.push(d); }
  for (let i = 0; i < 14; i++) { const d = makeDiya(true, i + 30); d.pooled = i % 4 === 1; d.setLit(true); d.haloK = 0.45; add(s, d.g, -3.0 + i * 0.5 + R() * 0.1, 0.004, 1.3 + R() * 0.3); lamps.push(d); }
  for (let i = 0; i < 9; i++) { const d = makeDiya(true, i + 60); d.pooled = false; d.setLit(true); add(s, d.g, 1.7 + i * 0.3, 0.004, -1.9); lamps.push(d); }
  const wp = wheelAndPot(s); wp.grp.position.set(-2.3, 0, -0.9); wp.set(0, 1);
  const dada = makeChar(CAST.dada); add(s, dada.root, -0.55, 0, 0.1);
  const chotu = makeChar(CAST.chotu); chotu.facing(-1); add(s, chotu.root, -0.05, 0, 0.25);
  const raju = makeChar(CAST.raju); raju.facing(-1); add(s, raju.root, 1.0, 0, 0.0);
  const seth = makeChar(CAST.seth); seth.facing(-1); add(s, seth.root, 1.9, 0, -0.35);
  const rd = makeDiya(true, 99); s.add(rd.g); lamps.push(rd);
  // fireworks
  const NB = 5, NP = 70; const fpos = new Float32Array(NB * NP * 3), fcol = new Float32Array(NB * NP * 3);
  const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.BufferAttribute(fpos, 3)); fgeo.setAttribute('color', new THREE.BufferAttribute(fcol, 3));
  const fw = new THREE.Points(fgeo, new THREE.PointsMaterial({ size: 0.35, map: (() => { const t = canvasTex(1, 1, 64, g => { const gr = g.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5); gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 1, 1); }); return t; })(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  fw.userData.glow = true; fw.frustumCulled = false; s.add(fw);
  const bursts = [[1.2, -2.5, 5.6, '#ffcf5a'], [2.4, 2.8, 6.2, '#ff6a8a'], [3.6, 0.2, 6.8, '#8ad0ff'], [5.0, -1.5, 6.3, '#ffd27a'], [6.2, 2.0, 5.8, '#b6ff8a']];
  const dirs = []; const Rd = rng(8); for (let i = 0; i < NP; i++) { const a = Rd() * TAU, b = Math.acos(2 * Rd() - 1); dirs.push([Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a) * 0.3, 0.8 + Rd() * 0.4]); }
  const text = textPlane([{ text: 'एक दिया', size: 0.62, y: 0.55 }, { text: 'हज़ार रोशनी', size: 0.5, y: 1.35, color: '#ffd27a' }], 4, 1.9);
  text.children[0].userData.glow = true; c.add(text); text.position.set(0, 1.5, -9); s.add(c);
  applyTint(s, new THREE.Color(0.2, 0.16, 0.3));
  return {
    s, c, update(t) {
      const k = ease(t / 8.5);
      look(c, lerp(0.4, 0.45, k), lerp(1.3, 2.2, k), lerp(7.6, 11.8, k), lerp(0.4, 0.45, k), lerp(1.0, 1.85, k), 0);
      dada.rest(); dada.face('happy'); dada.armF.rotation.z = 1.0 + 0.04 * Math.sin(t * 2); dada.armB.rotation.z = 0.8; dada.torso.rotation.z = -0.05; dada.head.rotation.z = -0.1;
      chotu.rest(); chotu.face('happy'); chotu.armF.rotation.z = 0.9; chotu.armB.rotation.z = 0.7; chotu.torso.rotation.z = 0.06;
      raju.rest(); raju.face('happy'); raju.armF.rotation.z = 0.95;
      seth.rest(); seth.face('happy'); seth.armF.rotation.z = 0.25; seth.head.rotation.z = 0.04 * Math.sin(t);
      s.updateMatrixWorld(true);
      const rh = raju.hand(); rd.g.position.set(rh.x + 0.1, rh.y - 0.1, rh.z + 0.06);
      lamps.forEach(d => d.update(t));
      // fireworks
      let n = 0;
      bursts.forEach(([t0, bx, by, col], bi) => {
        const cc = new THREE.Color(col); const age = t - t0;
        for (let i = 0; i < NP; i++, n++) {
          const [dx, dy, dz, sp] = dirs[(i + bi * 13) % NP];
          if (age < 0 || age > 2.2) { fpos.set([0, -50, 0], n * 3); fcol.set([0, 0, 0], n * 3); continue; }
          const r = 2.2 * sp * (1 - Math.exp(-age * 2.2));
          fpos.set([bx + dx * r, by + dy * r - 0.5 * age * age * 0.6, -14 + dz * r], n * 3);
          const f = Math.max(0, 1 - age / 2.2) * (0.7 + 0.3 * Math.sin(age * 40 + i));
          fcol.set([cc.r * f, cc.g * f, cc.b * f], n * 3);
        }
      });
      fgeo.attributes.position.needsUpdate = true; fgeo.attributes.color.needsUpdate = true;
      const op = seg(t, 3.6, 4.6);
      text.children[0].material.opacity = op; text.position.y = 1.5 + (1 - op) * -0.15;
    },
  };
});

// ---------- post ----------
const PostShader = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, fade: { value: 1 }, grain: { value: 0.07 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float time, fade, grain; varying vec2 vUv;
    float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 col = c.rgb;
      col = mix(col, col * vec3(1.04, 0.98, 0.86), 0.55);              // warm sepia grade
      float l = dot(col, vec3(0.299,0.587,0.114)); col = mix(vec3(l), col, 0.92);
      float paper = vnoise(vUv * vec2(9.0, 16.0)) * 0.5 + vnoise(vUv * vec2(40.0, 70.0)) * 0.5;
      col *= 0.93 + 0.08 * paper;                                       // paper fibre
      float g = hash(floor(vUv * vec2(540.0, 960.0)) + vec2(mod(floor(time * 12.0), 64.0) * 17.0, 3.0)) - 0.5;
      col += g * grain;                                                 // grain at 12 fps
      float d = distance(vUv, vec2(0.5)); col *= 1.0 - 0.45 * smoothstep(0.35, 0.85, d);
      gl_FragColor = vec4(col * fade, 1.0);
    }`,
};
const composer = new EffectComposer(renderer);
const rp = new RenderPass(new THREE.Scene(), cam()); composer.addPass(rp);
const bloom = new UnrealBloomPass(new THREE.Vector2(W / 2, H / 2), 0.55, 0.6, 0.82); composer.addPass(bloom);
composer.addPass(new OutputPass());
const post = new ShaderPass(PostShader); composer.addPass(post);

for (const sh of shots) sh.inst = sh.build();
const DURATION = shots[shots.length - 1].end;

window.renderAt = (t) => {
  const sh = shots.find(s => t >= s.start && t < s.end) || shots[shots.length - 1];
  const lt = t - sh.start;
  sh.inst.update(lt);
  rp.scene = sh.inst.s; rp.camera = sh.inst.c;
  let fade = 1;
  fade *= seg(t, 0, 0.8);                                   // open
  fade *= 1 - bump(t, 30.75, 31.25);                         // dusk -> night dip
  fade *= 1 - seg(t, DURATION - 1.0, DURATION - 0.05);      // close
  post.uniforms.fade.value = fade; post.uniforms.time.value = t;
  bloom.strength = sh.start >= 31 ? 0.85 : 0.45;
  composer.render();
};
document.fonts.ready.then(() => {
  window.INFO = { duration: DURATION, shots: shots.map(s => [s.start, s.end]) };
  window.renderAt(0);
  window.READY = true;
});
