// environment approval sheets: one plate per scene, locked characters placed for scale
import * as THREE from 'three';
import { CAST } from './bust.js';
import { drawFigure, FW, FH } from './figure.js';
import { canvasTex, plane, applyTint } from './lib.js';
import { ENV, sepia as sepiaF } from './shaadiSets.js';
const W = window.innerWidth, H = window.innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);
const FOOT = 11.25; // figure canvas y of the soles
// [env, title, [ [cast, view, expr, x(plate units), footY(plate units), height(units)] ], sepia]
const SHEETS = [
  ['aangan', 'JAGAH 1: Haveli ka aangan + mandap', [['kamla', 'front', 'smile', 2.6, 8.5, 4.4], ['raju', 'left', 'smile', 13.5, 8.6, 4.7]], false],
  ['stage', 'JAGAH 2: Photo stage', [['vikram', 'front', 'smile', 9.6, 6.6, 4.9], ['pooja', 'front', 'shy', 6.4, 6.6, 4.5]], false],
  ['chhat', 'JAGAH 3: Haveli ki chhat (flashback, sepia)', [['shantiYoung', 'left', 'smile', 9.4, 8.3, 5.3]], true],
  ['store', 'JAGAH 4: Store room + sandook', [['kamla', 'right', 'worry', 5.6, 8.4, 5.4]], false],
];
const label = (txt, size, w = 12) => plane(canvasTex(w, 0.6, 160, g => { g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(0, 0, w, 0.6); g.fillStyle = '#f4ead8'; g.font = `bold ${size}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, 0.31); }), w, 0.6, w / 2, 0.3);
const scenes = SHEETS.map(([env, title, people, sepia]) => {
  const s = new THREE.Scene(); s.background = new THREE.Color('#000');
  const bg = plane(canvasTex(16, 9, 240, g => { ENV[env](g); if (sepia) sepiaF(g); }), 16, 9, 8, 4.5); bg.position.z = -1; s.add(bg);
  people.forEach(([k, view, expr, x, fy, h], i) => {
    const sc = h / FOOT; const c = CAST[k] || CAST.shanti;
    const sh = plane(canvasTex(2, 0.4, 100, g => { const gr = g.createRadialGradient(1, 0.2, 0, 1, 0.2, 1); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.setTransform(100, 0, 0, 20, 0, 0); g.beginPath(); g.arc(1, 1, 1, 0, Math.PI * 2); g.fillStyle = gr; g.fill(); }), 2, 0.4, 1, 0.2);
    sh.scale.setScalar(h * 0.32); sh.position.set(x - 8, 4.5 - fy, -0.5 + i * 0.01); s.add(sh);
    const p = plane(canvasTex(FW, FH, 200, g => { drawFigure(g, c, view, expr); if (sepia) sepiaF(g); }), FW, FH, FW / 2, 0); p.scale.setScalar(sc); p.position.set(x - 8, 4.5 - fy + FOOT * sc, -0.4 + i * 0.01); s.add(p);
  });
  const lt = label(title, 0.34, 12); lt.position.set(0, 4.12, 0.5); s.add(lt);
  return s;
});
const cam = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 50); cam.position.z = 10;
window.INFO = { duration: SHEETS.length };
window.renderAt = t => renderer.render(scenes[Math.min(scenes.length - 1, Math.floor(t))], cam);
window.READY = true;
