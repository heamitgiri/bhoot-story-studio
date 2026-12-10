// ISOMETRIC 3D INK-STYLE VILLAGE AERIAL DRONE ENGINE (reusable across Indian regions).
// Renders a hand-inked 2.5D diorama village (clustered houses with terracotta roofs & warm glowing porches,
// curved organic paddy fields & red laterite footpaths, curving dusk backwater canal + boat, swaying coconut palms,
// blossoming Pala tree, rising chimney smoke, and flapping inked bird flocks against a dusk sky dome) driven by
// a smooth aerial drone swoop from high isometric wide into a zoomed-in hero compound framing.
import * as THREE from 'three';
import { canvasTex, rng, TAU } from './lib.js';

const INK = '#1b1210';

const addInkEdges = (mesh, threshold = 22, color = INK, opacity = 0.48) => {
  const geo = new THREE.EdgesGeometry(mesh.geometry, threshold);
  const mat = new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity });
  const lines = new THREE.LineSegments(geo, mat);
  lines.scale.setScalar(1.001);
  mesh.add(lines);
  return mesh;
};

function makeTileTex(baseA, baseB, rows = 8, cols = 10, hatching = true) {
  return canvasTex(2, 2, 180, g => {
    const gr = g.createLinearGradient(0, 0, 0, 2);
    gr.addColorStop(0, baseA); gr.addColorStop(1, baseB);
    g.fillStyle = gr; g.fillRect(0, 0, 2, 2);
    g.strokeStyle = 'rgba(27,18,16,0.48)'; g.lineWidth = 0.024;
    for (let r = 1; r < rows; r++) {
      const y = (r / rows) * 2;
      g.beginPath(); g.moveTo(0, y); g.lineTo(2, y); g.stroke();
    }
    g.strokeStyle = 'rgba(27,18,16,0.28)'; g.lineWidth = 0.018;
    for (let r = 0; r < rows; r++) {
      const y0 = (r / rows) * 2, y1 = ((r + 1) / rows) * 2, off = (r % 2) * (1 / cols);
      for (let c = 0; c <= cols; c++) {
        const x = (c / cols) * 2 + off;
        g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke();
      }
    }
    if (hatching) {
      g.strokeStyle = 'rgba(27,18,16,0.12)'; g.lineWidth = 0.012;
      for (let i = -4; i < 18; i++) {
        g.beginPath(); g.moveTo(i * 0.14, 0); g.lineTo(i * 0.14 - 0.5, 2); g.stroke();
      }
    }
  });
}

function makeWallTex(wallHex = '#f2e6d4', trimHex = '#963222') {
  return canvasTex(2, 1.2, 180, g => {
    const gr = g.createLinearGradient(0, 0, 0, 1.2);
    gr.addColorStop(0, wallHex); gr.addColorStop(0.78, '#dfd0b8'); gr.addColorStop(1, trimHex);
    g.fillStyle = gr; g.fillRect(0, 0, 2, 1.2);
    g.fillStyle = trimHex; g.fillRect(0, 0.92, 2, 0.28);
    // Warm lit barred windows & timber door
    for (const wx of [0.34, 1.38]) {
      g.fillStyle = '#4a2818'; g.fillRect(wx - 0.03, 0.26, 0.34, 0.42);
      g.fillStyle = '#ffd175'; g.fillRect(wx, 0.29, 0.28, 0.36);
      g.strokeStyle = INK; g.lineWidth = 0.022; g.strokeRect(wx - 0.03, 0.26, 0.34, 0.42);
      for (let b = 1; b <= 2; b++) {
        g.beginPath(); g.moveTo(wx + b * 0.09, 0.29); g.lineTo(wx + b * 0.09, 0.65); g.stroke();
      }
    }
    g.fillStyle = '#5a2e1a'; g.fillRect(0.84, 0.30, 0.32, 0.64);
    g.fillStyle = '#ffc75e'; g.fillRect(0.89, 0.35, 0.22, 0.48);
    g.strokeStyle = INK; g.lineWidth = 0.022; g.strokeRect(0.84, 0.30, 0.32, 0.64);
  });
}

function makeTerrainTex(palette) {
  return canvasTex(10, 10, 128, g => {
    const R = rng(42);
    // Rich dusk earth + green meadow wash extending seamlessly to horizon
    const bg = g.createRadialGradient(5, 5, 1.0, 5, 5, 5.2);
    bg.addColorStop(0, palette.soil); bg.addColorStop(0.55, '#5b432b'); bg.addColorStop(1, '#2f4528');
    g.fillStyle = bg; g.fillRect(0, 0, 10, 10);

    // Organic paddy plots with subtle rounded corners & emerald variation
    const plots = [
      [0.9, 0.9, 2.3, 1.9, palette.paddy], [3.5, 1.0, 2.1, 1.7, palette.paddy2],
      [1.0, 3.1, 2.0, 1.8, palette.paddy2], [1.1, 5.4, 2.4, 2.2, palette.paddy],
      [4.0, 6.0, 2.1, 2.1, palette.paddy2], [6.4, 6.2, 2.0, 2.1, palette.paddy],
      [6.1, 1.0, 2.2, 1.9, palette.paddy], [0.4, 7.8, 2.8, 1.8, palette.paddy2],
      [3.6, 8.3, 2.6, 1.4, palette.paddy], [6.8, 0.2, 2.7, 1.2, palette.paddy2],
    ];
    for (const [x, y, w, h, col] of plots) {
      g.fillStyle = col;
      g.beginPath(); g.roundRect(x, y, w, h, 0.18); g.fill();
      g.strokeStyle = palette.bund; g.lineWidth = 0.08; g.stroke();
      g.strokeStyle = 'rgba(27,18,16,0.34)'; g.lineWidth = 0.022; g.stroke();
      g.strokeStyle = 'rgba(255,235,190,0.14)'; g.lineWidth = 0.015;
      for (let i = 0; i < 16; i++) {
        const px = x + 0.14 + R() * (w - 0.28), py = y + 0.14 + R() * (h - 0.28);
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + 0.09, py - 0.03); g.stroke();
      }
    }

    // Curving sandy-red laterite village paths meeting smoothly at homestead
    const drawCurve = pts => {
      g.strokeStyle = INK; g.lineWidth = 0.40; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
        g.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
      g.stroke();
      g.strokeStyle = palette.road; g.lineWidth = 0.34; g.stroke();
      g.strokeStyle = 'rgba(255,215,175,0.22)'; g.lineWidth = 0.13; g.stroke();
    };
    drawCurve([[-0.5, 5.35], [2.8, 4.9], [4.8, 4.9], [6.4, 4.4], [8.5, 4.1], [10.5, 3.65]]);
    drawCurve([[4.5, -0.5], [4.9, 2.7], [4.8, 4.9], [4.7, 6.7], [4.1, 10.5]]);

    // Organic winding backwater canal (east side) carved directly + water bank border
    g.save();
    g.beginPath();
    g.moveTo(7.4, -0.2);
    g.bezierCurveTo(6.7, 2.4, 7.6, 5.2, 7.0, 10.2);
    g.lineTo(9.8, 10.2);
    g.bezierCurveTo(9.4, 5.5, 8.9, 2.5, 9.6, -0.2);
    g.closePath();
    const cg = g.createLinearGradient(6.8, 0, 9.6, 0);
    cg.addColorStop(0, '#223d46'); cg.addColorStop(0.5, '#3b6470'); cg.addColorStop(1, '#1d323c');
    g.fillStyle = cg; g.fill();
    g.strokeStyle = '#3f5f2e'; g.lineWidth = 0.16; g.stroke();
    g.strokeStyle = INK; g.lineWidth = 0.03; g.stroke();
    // Sunlit ripples in canal
    g.strokeStyle = 'rgba(255,215,155,0.34)'; g.lineWidth = 0.025;
    for (let y = 0.4; y < 9.7; y += 0.42) {
      const cx = 7.9 + 0.25 * Math.sin(y * 0.9);
      g.beginPath(); g.moveTo(cx - 0.55, y); g.quadraticCurveTo(cx, y + 0.05, cx + 0.55, y); g.stroke();
    }
    g.restore();

    // Warm golden glow spill around Karthik's homestead (x=4.8, y=4.9)
    const rg = g.createRadialGradient(4.8, 4.9, 0.15, 4.8, 4.9, 1.55);
    rg.addColorStop(0, 'rgba(255,195,110,0.42)'); rg.addColorStop(1, 'rgba(255,195,110,0)');
    g.fillStyle = rg; g.fillRect(3.0, 3.0, 3.6, 3.6);
    // Feathered meadow vignette around diorama perimeter so roads fade seamlessly into outer skirt & dusk mist
    const rimF = g.createRadialGradient(5, 5, 3.6, 5, 5, 5.15);
    rimF.addColorStop(0, 'rgba(51,77,40,0)'); rimF.addColorStop(1, 'rgba(51,77,40,1)');
    g.fillStyle = rimF; g.fillRect(0, 0, 10, 10);
  });
}

function buildMalabarHouse(roofTex, wallTex, scale = 1, rotY = 0, hero = false) {
  const g = new THREE.Group();
  const w = 2.4 * scale, d = 1.85 * scale, h = 1.05 * scale;
  const plinth = addInkEdges(new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.36 * scale, 0.24 * scale, d + 0.36 * scale),
    new THREE.MeshLambertMaterial({ color: '#912e21' })
  ));
  plinth.position.y = 0.12 * scale;
  g.add(plinth);
  const body = addInkEdges(new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ map: wallTex })
  ));
  body.position.y = 0.24 * scale + h / 2;
  g.add(body);
  const roof = addInkEdges(new THREE.Mesh(
    new THREE.ConeGeometry(Math.max(w, d) * 0.88, 0.96 * scale, 4),
    new THREE.MeshLambertMaterial({ map: roofTex })
  ), 15);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.07, 1, (d / w) * 1.09);
  roof.position.y = 0.24 * scale + h + 0.42 * scale;
  g.add(roof);
  if (hero) {
    // Hanging brass verandah lamp + warm amber point light pool
    const cord = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.24, 0.03), new THREE.MeshBasicMaterial({ color: INK }));
    cord.position.set(0, 1.15 * scale, d / 2 + 0.15 * scale);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffe599' }));
    bulb.position.set(0, 1.01 * scale, d / 2 + 0.15 * scale);
    const glow = new THREE.PointLight('#ffba59', 2.8, 6.2, 1.6);
    glow.position.set(0, 1.05 * scale, d / 2 + 0.45 * scale);
    g.add(cord, bulb, glow);
  }
  g.rotation.y = rotY;
  return g;
}

function buildPalmTree(frondTex, height = 3.2, leanX = 0.45, leanZ = 0.15, phase = 0) {
  const root = new THREE.Group();
  const segs = 5;
  let px = 0, py = 0, pz = 0;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs, t1 = (i + 1) / segs;
    const nx = leanX * t1 * t1, ny = height * t1, nz = leanZ * t1 * t1;
    const rBot = 0.11 * (1 - 0.55 * t0), rTop = 0.11 * (1 - 0.55 * t1);
    const dx = nx - px, dy = ny - py, dz = nz - pz, len = Math.hypot(dx, dy, dz);
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(rTop, rBot, len * 1.06, 6),
      new THREE.MeshLambertMaterial({ color: '#6b5140' })
    );
    cyl.position.set((px + nx) / 2, (py + ny) / 2, (pz + nz) / 2);
    cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
    addInkEdges(cyl, 38);
    root.add(cyl);
    px = nx; py = ny; pz = nz;
  }
  const crown = new THREE.Group();
  crown.position.set(px, py, pz);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + phase;
    const arm = new THREE.Group();
    arm.rotation.y = a;
    const leaf = new THREE.Mesh(
      new THREE.PlaneGeometry(1.62, 0.58),
      new THREE.MeshLambertMaterial({ map: frondTex, side: THREE.DoubleSide, transparent: true, alphaTest: 0.2 })
    );
    leaf.position.set(0.76, -0.10, 0);
    leaf.rotation.x = -Math.PI / 2 + 0.36;
    leaf.rotation.z = -0.26;
    arm.add(leaf);
    crown.add(arm);
  }
  root.add(crown);
  return { root, crown, phase };
}

function buildPalaTree(bloomTex, scale = 1.32) {
  const g = new THREE.Group();
  const trunk = addInkEdges(new THREE.Mesh(
    new THREE.CylinderGeometry(0.16 * scale, 0.32 * scale, 2.25 * scale, 7),
    new THREE.MeshLambertMaterial({ color: '#5c4a3e' })
  ), 35);
  trunk.position.y = 1.12 * scale;
  g.add(trunk);
  // Crisp green sunlit Pala foliage spheres + ink rim
  const blobs = [
    [0, 2.45, 0, 1.28, '#3f7b44'], [-0.92, 2.15, 0.42, 0.90, '#366c3c'], [0.95, 2.20, -0.30, 0.92, '#48884c'],
    [0.25, 2.30, 0.92, 0.86, '#3c7642'], [-0.38, 2.75, -0.52, 0.84, '#4d8e52'], [0.15, 3.05, 0.05, 0.78, '#589c5b']
  ];
  blobs.forEach(([x, y, z, r, col]) => {
    const m = addInkEdges(new THREE.Mesh(
      new THREE.DodecahedronGeometry(r * scale, 1),
      new THREE.MeshLambertMaterial({ map: bloomTex, color: col })
    ), 34, INK, 0.65);
    m.scale.set(1.18, 0.74, 1.15);
    m.position.set(x * scale, y * scale, z * scale);
    g.add(m);
  });
  // Delicate starry white Ezhilampala blossom clusters (soft floral glow + fine florets, zero oversized circles)
  const blossomMat = new THREE.SpriteMaterial({
    map: canvasTex(1, 1, 128, c => {
      const gr = c.createRadialGradient(0.5, 0.5, 0.05, 0.5, 0.5, 0.48);
      gr.addColorStop(0, 'rgba(220,250,195,0.48)');
      gr.addColorStop(0.55, 'rgba(200,240,180,0.16)');
      gr.addColorStop(1, 'rgba(200,240,180,0)');
      c.fillStyle = gr; c.fillRect(0, 0, 1, 1);
      const pts = [
        [0.50, 0.50, 0.055], [0.36, 0.44, 0.048], [0.64, 0.46, 0.048], [0.46, 0.64, 0.046],
        [0.56, 0.34, 0.045], [0.30, 0.58, 0.038], [0.70, 0.59, 0.040], [0.41, 0.32, 0.038],
        [0.62, 0.66, 0.038], [0.24, 0.46, 0.032], [0.76, 0.42, 0.032], [0.50, 0.76, 0.034]
      ];
      for (const [bx, by, r] of pts) {
        c.fillStyle = 'rgba(246,255,232,0.94)';
        c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fill();
        c.fillStyle = 'rgba(210,232,145,0.85)';
        c.beginPath(); c.arc(bx, by, r * 0.38, 0, TAU); c.fill();
      }
    }),
    transparent: true,
    depthWrite: false
  });
  for (const [x, y, z] of [
    [-1.42, 2.55, 1.18], [0.05, 2.70, 1.48], [1.38, 2.50, 0.80], [-0.42, 3.55, 0.82],
    [0.62, 3.62, 0.38], [1.50, 2.12, -0.32], [-1.30, 2.18, 0.14], [0.32, 3.75, -0.22],
    [-0.75, 3.25, 0.98], [1.02, 3.12, 0.88]
  ]) {
    const sp = new THREE.Sprite(blossomMat);
    sp.scale.setScalar(0.68 * scale);
    sp.position.set(x * scale, y * scale, z * scale);
    g.add(sp);
  }
  return g;
}

function buildBush(scale = 1, col = '#3b7338') {
  const g = new THREE.Group();
  for (const [ox, oy, oz, r, shade] of [
    [0, 0.24, 0, 0.38, col], [-0.26, 0.18, 0.14, 0.27, '#2f5f2e'], [0.24, 0.20, -0.10, 0.29, '#488440']
  ]) {
    const m = addInkEdges(new THREE.Mesh(
      new THREE.DodecahedronGeometry(r * scale, 1),
      new THREE.MeshLambertMaterial({ color: shade })
    ), 36, INK, 0.48);
    m.scale.set(1.22, 0.78, 1.15);
    m.position.set(ox * scale, oy * scale, oz * scale);
    g.add(m);
  }
  return g;
}

function buildBoat() {
  const g = new THREE.Group();
  const hull = addInkEdges(new THREE.Mesh(
    new THREE.ConeGeometry(0.24, 1.75, 5),
    new THREE.MeshLambertMaterial({ color: '#4d2d1d' })
  ), 25);
  hull.rotation.z = Math.PI / 2;
  hull.scale.set(0.55, 1, 1.35);
  hull.position.y = 0.08;
  g.add(hull);
  return g;
}

// Biome-specific 3D house & tree builders so every region looks architecturally unique
function buildHillHouse(roofTex, wallTex, scale = 1, rotY = 0, hero = false) {
  const g = new THREE.Group();
  const w = 2.5 * scale, d = 1.9 * scale, h = 1.25 * scale;
  const base = addInkEdges(new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.34 * scale, d + 0.3), new THREE.MeshLambertMaterial({ color: '#6b6764' })));
  base.position.y = 0.17 * scale; g.add(base);
  const body = addInkEdges(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ map: wallTex })));
  body.position.y = 0.34 * scale + h / 2; g.add(body);
  // Dark timber wrap-around upper balcony rail
  const balc = addInkEdges(new THREE.Mesh(new THREE.BoxGeometry(w + 0.28 * scale, 0.22 * scale, d + 0.28 * scale), new THREE.MeshLambertMaterial({ color: '#563622' })));
  balc.position.y = 0.34 * scale + h * 0.62; g.add(balc);
  // Pitched slate-stone double slope gable roof (extruded prism rotated along ridge)
  const sh = new THREE.Shape();
  sh.moveTo(-w * 0.64, 0); sh.lineTo(0, 0.88 * scale); sh.lineTo(w * 0.64, 0); sh.closePath();
  const roof = addInkEdges(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d * 1.18, bevelEnabled: false }), new THREE.MeshLambertMaterial({ map: roofTex })), 18);
  roof.position.set(0, 0.34 * scale + h, -d * 0.59);
  g.add(roof);
  if (hero) {
    const glow = new THREE.PointLight('#ffca74', 2.6, 6.2, 1.5);
    glow.position.set(0, 1.0 * scale, d * 0.65); g.add(glow);
  }
  g.rotation.y = rotY; return g;
}

function buildHaveli(wallHex = '#e6c38d', trimHex = '#a66238', scale = 1, rotY = 0, hero = false) {
  const g = new THREE.Group();
  const w = 2.8 * scale, d = 2.2 * scale, h = 1.55 * scale;
  const plinth = addInkEdges(new THREE.Mesh(new THREE.BoxGeometry(w + 0.35 * scale, 0.28 * scale, d + 0.35 * scale), new THREE.MeshLambertMaterial({ color: trimHex })));
  plinth.position.y = 0.14 * scale; g.add(plinth);
  const body = addInkEdges(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: wallHex })));
  body.position.y = 0.28 * scale + h / 2; g.add(body);
  // Flat crenelated parapet + twin carved jharokha domes
  const para = addInkEdges(new THREE.Mesh(new THREE.BoxGeometry(w + 0.14 * scale, 0.22 * scale, d + 0.14 * scale), new THREE.MeshLambertMaterial({ color: trimHex })));
  para.position.y = 0.28 * scale + h + 0.11 * scale; g.add(para);
  for (const cx of [-w * 0.36, w * 0.36]) {
    const dome = addInkEdges(new THREE.Mesh(new THREE.SphereGeometry(0.32 * scale, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshLambertMaterial({ color: '#d89b48' })), 22);
    dome.position.set(cx, 0.28 * scale + h + 0.22 * scale, d * 0.25); g.add(dome);
  }
  const arch = addInkEdges(new THREE.Mesh(new THREE.BoxGeometry(0.65 * scale, 0.88 * scale, 0.08 * scale), new THREE.MeshLambertMaterial({ color: '#ffb85c' })));
  arch.position.set(0, 0.28 * scale + 0.44 * scale, d / 2 + 0.02); g.add(arch);
  if (hero) {
    const glow = new THREE.PointLight('#ffb954', 2.8, 6.5, 1.5);
    glow.position.set(0, 1.1 * scale, d * 0.68); g.add(glow);
  }
  g.rotation.y = rotY; return g;
}

function buildPineTree(scale = 1) {
  const g = new THREE.Group();
  const trunk = addInkEdges(new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.15 * scale, 1.8 * scale, 6), new THREE.MeshLambertMaterial({ color: '#4c382a' })), 30);
  trunk.position.y = 0.9 * scale; g.add(trunk);
  for (let i = 0; i < 4; i++) {
    const r = (0.95 - i * 0.18) * scale, h = (1.15 - i * 0.12) * scale;
    const cone = addInkEdges(new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), new THREE.MeshLambertMaterial({ color: i % 2 ? '#1f4226' : '#295430' })), 32);
    cone.position.y = (1.35 + i * 0.62) * scale; g.add(cone);
  }
  return g;
}

const BIOME_SKIES = {
  dusk:        ['#3a5780', '#8d6e7b', '#df9c6e', '#f0bc7e', '#b68674', '#ffd0ac', '#394a30', '#ffbe78'],
  night:       ['#080e20', '#121f3d', '#1c3056', '#283e66', '#10182b', '#4d6ea8', '#141e26', '#9ab8ef'],
  misty_dawn:  ['#5b6f84', '#8ea0ad', '#c6ccd0', '#dfe2df', '#a9b3b8', '#e6edf2', '#364438', '#ffe4be'],
  golden_noon: ['#4682b4', '#82b4d9', '#d2cfa6', '#f2dbb0', '#c7b08a', '#fff1cc', '#6c5234', '#ffd98e'],
};

export function buildIsometricDrone(opts = {}) {
  const dur = opts.duration ?? 2.95;
  const biome = opts.biome || (opts.region === 'konkan' ? 'konkan_bazaar' : 'coastal');
  const camMode = opts.camMode || (biome === 'hills' ? 'orbit_reveal' : biome === 'desert' ? 'street_glide' : 'high_dive');
  const skyMood = opts.sky || (biome === 'desert' ? 'golden_noon' : 'dusk');
  const sk = BIOME_SKIES[skyMood] || BIOME_SKIES.dusk;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(sk[4]);
  scene.fog = new THREE.Fog(sk[4], biome === 'hills' ? 18 : 26, 74);

  const cam = new THREE.PerspectiveCamera(31, (opts.w || 1920) / (opts.h || 1080), 0.25, 220);

  scene.add(new THREE.HemisphereLight(sk[5], sk[6], skyMood === 'night' ? 0.72 : 1.12));
  const sun = new THREE.DirectionalLight(sk[7], skyMood === 'night' ? 0.85 : 1.55);
  sun.position.set(22, 24, -18);
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#7a9ad6', 0.55);
  rim.position.set(-20, 14, 18);
  scene.add(rim);

  // Seamless 360-degree sky cylinder tailored to mood (dusk/night/misty_dawn/golden_noon) + biome ridge silhouette
  const skyDomeTex = canvasTex(16, 6, 96, g => {
    const gr = g.createLinearGradient(0, 0, 0, 6);
    gr.addColorStop(0.00, sk[0]); gr.addColorStop(0.40, sk[1]);
    gr.addColorStop(0.68, sk[2]); gr.addColorStop(0.84, sk[3]); gr.addColorStop(1.00, '#5a6158');
    g.fillStyle = gr; g.fillRect(0, 0, 16, 6);
    const sg = g.createRadialGradient(10.5, skyMood === 'night' ? 2.4 : 4.1, 0.1, 10.5, skyMood === 'night' ? 2.4 : 4.1, 3.2);
    sg.addColorStop(0, skyMood === 'night' ? 'rgba(220,235,255,0.85)' : 'rgba(255,228,165,0.75)');
    sg.addColorStop(1, 'rgba(255,180,100,0)');
    g.fillStyle = sg; g.fillRect(5, 0, 11, 6);
    // Ridge silhouette: jagged Himalayan peaks for hills, low flat dunes for desert, rounded Ghats otherwise
    g.fillStyle = biome === 'desert' ? '#9e7c58' : '#47545a';
    g.beginPath(); g.moveTo(0, 6);
    for (let x = 0; x <= 16; x += 0.4) {
      const hy = biome === 'hills'
        ? 4.25 - 0.85 * Math.abs(Math.sin(x * 0.9)) - 0.35 * Math.cos(x * 2.1)
        : biome === 'desert'
          ? 4.85 - 0.22 * Math.sin(x * 0.65)
          : 4.65 - 0.35 * Math.sin(x * 0.78) - 0.2 * Math.cos(x * 1.57);
      g.lineTo(x, hy);
    }
    g.lineTo(16, 6); g.closePath(); g.fill();
  });
  const skyDome = new THREE.Mesh(
    new THREE.CylinderGeometry(75, 75, 58, 40, 1, true),
    new THREE.MeshBasicMaterial({ map: skyDomeTex, side: THREE.BackSide, fog: false })
  );
  skyDome.position.set(0, 16, 0);
  scene.add(skyDome);

  const skirtCol = biome === 'desert' ? '#c29963' : biome === 'hills' ? '#2c4228' : '#334d28';
  const skirt = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.MeshLambertMaterial({ color: skirtCol }));
  skirt.rotation.x = -Math.PI / 2; skirt.position.y = -0.02; scene.add(skirt);

  const terrainPal = biome === 'konkan_bazaar' ? { soil: '#9c4d30', paddy: '#4d7332', paddy2: '#395a24', bund: '#7c452b', road: '#be6f46' }
    : biome === 'hills'  ? { soil: '#6c5a44', paddy: '#3e6230', paddy2: '#2d4c24', bund: '#5e564c', road: '#8c7a62' }
    : biome === 'desert' ? { soil: '#c99f68', paddy: '#b48a54', paddy2: '#a47a46', bund: '#8e673e', road: '#d4ae76' }
    : biome === 'plains' ? { soil: '#886747', paddy: '#4e7c33', paddy2: '#3b6425', bund: '#6e5235', road: '#a68256' }
    : { soil: '#7c4c32', paddy: '#417630', paddy2: '#325f24', bund: '#66452e', road: '#a1603b' };
  const terrain = new THREE.Mesh(new THREE.PlaneGeometry(48, 48), new THREE.MeshLambertMaterial({ map: makeTerrainTex(terrainPal) }));
  terrain.rotation.x = -Math.PI / 2; scene.add(terrain);

  // Terraced hillside ledges for 'hills' biome OR stepped baori pit for 'desert'
  if (biome === 'hills') {
    for (let t = 0; t < 4; t++) {
      const ledge = addInkEdges(new THREE.Mesh(new THREE.BoxGeometry(36, 1.15, 6.2), new THREE.MeshLambertMaterial({ color: t % 2 ? '#5d554a' : '#4a5a3a' })));
      ledge.position.set(0, 0.58 + t * 1.12, -5.5 - t * 4.8);
      scene.add(ledge);
    }
  } else if (biome === 'desert') {
    const baori = addInkEdges(new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.28, 4.2), new THREE.MeshLambertMaterial({ color: '#9f6a42' })));
    baori.position.set(4.1, 0.14, -2.0); scene.add(baori);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshLambertMaterial({ color: '#274d59' }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(4.1, 0.29, -2.0); scene.add(pool);
  }

  const boat = buildBoat();
  boat.position.set(13.6, 0.06, 2.2); boat.rotation.y = 0.18;
  boat.visible = biome === 'coastal' || biome === 'plains';
  scene.add(boat);

  const roofTex = biome === 'hills' ? makeTileTex('#525b63', '#363e45', 8, 12) : makeTileTex('#ad4b2f', '#772b1b', 7, 10);
  const roofTex2 = biome === 'hills' ? makeTileTex('#454c54', '#2e343a', 8, 12) : makeTileTex('#964229', '#642416', 7, 10);
  const wallTex = biome === 'konkan_bazaar' ? makeWallTex('#e6a65d', '#8b4128')
    : biome === 'hills' ? makeWallTex('#e6dfd2', '#64594c')
    : makeWallTex('#f2e6d4', '#8f3022');
  const houses = [
    { x: -1.0, z: -0.5, s: 1.08, r: 0.04, hero: true, y: 0 },
    { x: -7.8, z: -6.0, s: 0.94, r: 0.42, y: biome === 'hills' ? 1.15 : 0 },
    { x: -9.2, z: 5.2,  s: 0.98, r: -0.22, y: 0 },
    { x: 3.2,  z: -9.4, s: 0.90, r: -0.35, y: biome === 'hills' ? 2.25 : 0 },
    { x: 1.4,  z: 8.2,  s: 0.92, r: 0.22, y: 0 },
    { x: -15.2, z: -0.6, s: 0.88, r: 0.14, y: 0 },
    { x: -5.4, z: -13.6, s: 0.88, r: 0.08, y: biome === 'hills' ? 3.40 : 0 },
  ];
  houses.forEach((h, i) => {
    const m = biome === 'hills' ? buildHillHouse(i % 2 ? roofTex2 : roofTex, wallTex, h.s, h.r, !!h.hero)
      : biome === 'desert' ? buildHaveli('#e6c38d', '#a66238', h.s, h.r, !!h.hero)
      : buildMalabarHouse(i % 2 ? roofTex2 : roofTex, wallTex, h.s, h.r, !!h.hero);
    m.position.set(h.x, h.y || 0, h.z); scene.add(m);
  });

  if (biome === 'coastal' || biome === 'konkan_bazaar') {
    const fenceMat = new THREE.MeshLambertMaterial({ color: '#78462c' });
    for (const [fx, fz, rw, rd] of [[-2.7, 1.3, 2.1, 0.09], [0.85, 1.3, 1.85, 0.09], [-3.7, -0.35, 0.09, 3.1]]) {
      const f = addInkEdges(new THREE.Mesh(new THREE.BoxGeometry(rw, 0.42, rd), fenceMat));
      f.position.set(fx, 0.21, fz); scene.add(f);
    }
  }

  const bloomTex = makeTileTex('#3c7840', '#29572d', 5, 6, true);
  const palaTree = buildPalaTree(bloomTex, 1.35);
  palaTree.position.set(4.1, 0, -2.0);
  palaTree.visible = biome !== 'desert';
  scene.add(palaTree);
  if (biome === 'konkan_bazaar') {
    const par = addInkEdges(new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.30, 0.38, 18), new THREE.MeshLambertMaterial({ color: '#c8bfb2' })), 28);
    par.position.set(4.1, 0.19, -2.0);
    const kalava = addInkEdges(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.40, 0.34, 12), new THREE.MeshLambertMaterial({ color: '#cc241c' })), 25);
    kalava.position.set(4.1, 1.18, -2.0);
    const shrineWall = addInkEdges(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.92, 0.95), new THREE.MeshLambertMaterial({ color: '#efe5d0' })));
    shrineWall.position.set(8.6, 0.46, -1.6);
    const shrineDome = addInkEdges(new THREE.Mesh(new THREE.ConeGeometry(0.74, 0.52, 6), new THREE.MeshLambertMaterial({ color: '#e6b834' })), 18);
    shrineDome.position.set(8.6, 1.18, -1.6);
    scene.add(par, kalava, shrineWall, shrineDome);
    for (let i = 0; i < 9; i++) {
      const lx = -2.1 + i * 0.28;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffae2b' : '#ffe375' }));
      bulb.position.set(lx, 1.48 - 0.10 * Math.sin((i / 8) * Math.PI), 0.72); scene.add(bulb);
    }
  } else if (biome === 'plains') {
    const shikhara = addInkEdges(new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.1, 8), new THREE.MeshLambertMaterial({ color: '#e68c44' })), 20);
    shikhara.position.set(8.8, 1.65, -2.2);
    const baseT = addInkEdges(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1.6), new THREE.MeshLambertMaterial({ color: '#f2e0c4' })));
    baseT.position.set(8.8, 0.55, -2.2); scene.add(baseT, shikhara);
  }

  // Tropical lush bushes scattered along bunds & banks
  for (const [bx, bz, bs, bc] of [
    [-3.4, 2.0, 0.9, '#3c7438'], [2.5, -3.5, 1.1, '#326330'], [6.4, -3.2, 1.2, '#3d763a'],
    [8.4, 1.2, 1.0, '#2e5c2c'], [-6.2, 3.4, 1.15, '#3b7338'], [2.8, 3.8, 1.05, '#356934'],
    [-11.2, -3.5, 1.3, '#2f5e2c'], [7.2, -9.2, 1.2, '#3c7438'],
  ]) {
    const b = buildBush(bs, bc);
    b.position.set(bx, 0, bz);
    scene.add(b);
  }

  // Palm leaf texture + coconut groves
  const frondTex = canvasTex(2, 0.8, 128, g => {
    g.strokeStyle = '#1b1210'; g.lineWidth = 0.04;
    g.beginPath(); g.moveTo(0, 0.4); g.quadraticCurveTo(1.0, 0.28, 1.98, 0.44); g.stroke();
    for (let i = 0; i < 14; i++) {
      const lx = 0.15 + i * 0.125;
      g.strokeStyle = i % 2 ? '#2c5a27' : '#3a7230'; g.lineWidth = 0.045;
      g.beginPath(); g.moveTo(lx, 0.37); g.quadraticCurveTo(lx + 0.08, 0.12, lx + 0.18, 0.04); g.stroke();
      g.beginPath(); g.moveTo(lx, 0.37); g.quadraticCurveTo(lx + 0.08, 0.66, lx + 0.18, 0.74); g.stroke();
    }
  });
  const palms = [
    [6.6, -0.5, 4.1, 0.7, 0.2, 0.2], [7.8, 3.8, 3.8, 0.65, -0.25, 1.4], [6.4, -6.4, 4.0, 0.8, 0.1, 2.1],
    [-4.2, 2.4, 3.6, -0.4, 0.3, 0.8], [-5.2, -3.2, 3.9, 0.35, -0.3, 1.9], [-9.8, -8.2, 4.2, -0.5, -0.2, 2.8],
    [16.2, -3.5, 4.2, -0.6, 0.2, 0.5], [16.5, 5.2, 4.0, -0.5, -0.1, 1.7], [-1.2, 9.8, 3.7, 0.45, 0.2, 2.4],
    [4.4, 9.2, 3.9, 0.6, -0.15, 0.9], [-12.0, 6.2, 4.0, -0.45, 0.2, 3.1], [-2.5, -10.5, 3.8, 0.35, 0.3, 1.2],
  ].map(([x, z, h, lx, lz, ph]) => {
    if (biome === 'hills') {
      const pine = buildPineTree(0.9 + (ph % 0.4));
      pine.position.set(x, z < -3 ? (z < -8 ? 2.2 : 1.1) : 0, z);
      scene.add(pine);
      return { root: pine, crown: pine, phase: ph };
    }
    if (biome === 'desert') {
      const dry = buildBush(0.85, '#6c6838');
      dry.position.set(x, 0, z);
      scene.add(dry);
      return { root: dry, crown: dry, phase: ph };
    }
    const p = buildPalmTree(frondTex, h, lx, lz, ph);
    p.root.position.set(x, 0, z);
    scene.add(p.root);
    return p;
  });

  // Chimney smoke puffs rising smoothly from village kitchens
  const puffTex = canvasTex(1, 1, 96, g => {
    const gr = g.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5);
    gr.addColorStop(0, 'rgba(238,228,218,0.52)'); gr.addColorStop(1, 'rgba(238,228,218,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 1, 1);
  });
  const smokes = [[-1.5, 2.25, -0.7], [-7.9, 2.0, -6.1]].flatMap(([sx, sy, sz]) =>
    Array.from({ length: 6 }, (_, i) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false }));
      scene.add(sp);
      return { sp, sx, sy, sz, i };
    })
  );

  // ---- FLOCKS OF FLYING BIRDS (silhouettes with tapered wingtips gliding against sunset sky) ----
  const wingTex = k => canvasTex(1.4, 0.8, 160, g => {
    const lift = [0.28, 0.02, -0.24][k];
    g.fillStyle = '#1b1312';
    g.beginPath();
    g.moveTo(0.06, 0.40 - lift);
    g.quadraticCurveTo(0.42, 0.16 - lift * 1.35, 0.70, 0.39);
    g.quadraticCurveTo(0.98, 0.16 - lift * 1.35, 1.34, 0.40 - lift);
    g.quadraticCurveTo(0.96, 0.25 - lift * 1.15, 0.70, 0.47);
    g.quadraticCurveTo(0.44, 0.25 - lift * 1.15, 0.06, 0.40 - lift);
    g.fill();
  });
  const wingFrames = [0, 1, 2].map(wingTex);
  const heroBirds = Array.from({ length: 7 }, (_, i) => {
    const mat = new THREE.SpriteMaterial({ map: wingFrames[0], transparent: true, depthWrite: false, fog: false });
    const sp = new THREE.Sprite(mat);
    scene.add(sp);
    return { sp, mat, i };
  });
  const skyBirds = Array.from({ length: 6 }, (_, i) => {
    const mat = new THREE.SpriteMaterial({ map: wingFrames[1], transparent: true, depthWrite: false, fog: false });
    const sp = new THREE.Sprite(mat);
    scene.add(sp);
    return { sp, mat, i };
  });

  const update = (T, W = 1920, H = 1080) => {
    if (Math.abs(cam.aspect - W / H) > 0.005) { cam.aspect = W / H; cam.updateProjectionMatrix(); }

    const u = Math.max(0, Math.min(1, T / dur));
    const k = u * u * (3 - 2 * u);
    const kZoom = Math.pow(u, 1.16);
    const kZoomE = kZoom * kZoom * (3 - 2 * kZoom);

    // 4 distinct camera choreography trajectories (never the exact same flight path twice!)
    if (camMode === 'street_glide') {
      cam.position.set(0.4 - 0.9 * kZoomE, 2.2 - 0.3 * kZoomE, 13.5 * (1 - kZoomE) + 4.4 * kZoomE);
      cam.lookAt(-0.4 + 1.2 * kZoomE, 1.45, -1.0);
    } else if (camMode === 'orbit_reveal') {
      const th = 0.95 - 1.30 * kZoomE, r = 13.2 * (1 - kZoomE) + 7.2 * kZoomE;
      cam.position.set(Math.sin(th) * r + 1.4, 7.8 - 4.4 * kZoomE, Math.cos(th) * r - 1.2);
      cam.lookAt(1.6, 1.5, -1.5);
    } else if (camMode === 'top_tilt') {
      cam.position.set(2.2 + 1.4 * kZoomE, 16.0 * (1 - kZoomE) + 2.9 * kZoomE, 5.2 + 1.4 * kZoomE);
      cam.lookAt(0.4, 1.35 * kZoomE, -1.0);
    } else {
      const cx = 17.8 * (1 - kZoomE) + 4.6 * kZoomE - 1.3 * Math.sin(k * Math.PI);
      const cy = 12.6 * (1 - kZoomE) + 3.35 * kZoomE;
      const cz = 19.2 * (1 - kZoomE) + 6.5 * kZoomE + 1.1 * Math.sin(k * Math.PI);
      cam.position.set(cx, cy, cz);
      cam.lookAt(-1.2 * (1 - kZoomE) + 0.85 * kZoomE, 1.4 * (1 - kZoomE) + 1.65 * kZoomE, -1.2 * (1 - kZoomE) - 1.15 * kZoomE);
    }

    boat.position.x = 13.6 + 0.25 * Math.sin(T * 0.7);
    boat.position.z = 2.2 - T * 0.24;
    boat.rotation.z = 0.03 * Math.sin(T * 2.1);

    for (const p of palms) {
      p.crown.rotation.z = 0.045 * Math.sin(T * 1.3 + p.phase);
      p.crown.rotation.x = 0.03 * Math.cos(T * 1.1 + p.phase * 1.3);
    }
    for (const s of smokes) {
      const age = ((T * 0.45 + s.i / 6) % 1);
      s.sp.position.set(s.sx + age * 1.1, s.sy + age * 1.7, s.sz - age * 0.8);
      s.sp.scale.setScalar(0.35 + age * 0.95);
      s.sp.material.opacity = 0.55 * Math.min(1, age * 5) * (1 - age);
    }

    // Foreground hero V-flock flying diagonally across warm dusk rooftops & treetops cleanly inside drone sightline
    heroBirds.forEach(({ sp, mat, i }) => {
      const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
      const flyT = T / dur;
      const bx = 9.5 - flyT * 14.5 + row * 0.75;
      const by = 6.2 - flyT * 2.5 + side * row * 0.20 + 0.15 * Math.sin(T * 2.8 + i);
      const bz = 4.2 - flyT * 7.8 + side * row * 0.55;
      sp.position.set(bx, by, bz);
      const sz = (1.02 - row * 0.08) * (0.95 + 0.15 * flyT);
      sp.scale.set(sz, sz * 0.58, 1);
      const f = Math.floor(((T * 8.5 + i * 0.41) % 3 + 3) % 3);
      if (mat.map !== wingFrames[f]) { mat.map = wingFrames[f]; mat.needsUpdate = true; }
    });
    // High dusk horizon flock gliding smoothly in sight across upper sky
    skyBirds.forEach(({ sp, mat, i }) => {
      const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1;
      const flyT = T / dur;
      const bx = -5.5 + flyT * 8.5 - row * 0.65;
      const by = 6.8 - flyT * 2.1 + side * row * 0.18 + 0.12 * Math.sin(T * 2.3 + i * 1.3);
      const bz = -6.5 + flyT * 1.2 + row * 0.48;
      sp.position.set(bx, by, bz);
      const sz = 0.88 - row * 0.05;
      sp.scale.set(sz, sz * 0.55, 1);
      const f = Math.floor(((T * 7.8 + i * 0.53 + 1) % 3 + 3) % 3);
      if (mat.map !== wingFrames[f]) { mat.map = wingFrames[f]; mat.needsUpdate = true; }
    });
  };

  return { scene, cam, update, palms, heroBirds, skyBirds };
}
