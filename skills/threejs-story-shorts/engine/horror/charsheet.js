// character approval sheets: one 1920x1080 sheet per character, 3 expressions side by side + name
import * as THREE from 'three';
import { makeBust, CAST } from './bust.js';
import { canvasTex, plane, applyTint } from './lib.js';
const W = 1920, H = 1080;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);
const SHEETS = [
  ['raju', 'RAJU — photographer', ['smile', 'call', 'scared']],
  ['vikram', 'VIKRAM — dulha', ['smile', 'worry', 'terror']],
  ['pooja', 'POOJA — dulhan', ['shy', 'listen', 'scared']],
  ['kamla', 'KAMLA — Pooja ki maa', ['smile', 'shock', 'sad']],
  ['shantiVeil', 'SHANTI — ghoonghat wali (pehle 3 photo)', ['stare', 'stare', 'stare'], ['shantiVeil', 'shanti', 'shantiYoung']],
  ['shanti', 'SHANTI — bhoot (chehra)', ['stare', 'creep', 'ghostScream']],
];
const scenes = SHEETS.map(([key, title, exprs, keys]) => {
  const s = new THREE.Scene(); s.background = new THREE.Color('#3a2e2a');
  const bg = plane(canvasTex(16, 9, 60, g => { const gr = g.createRadialGradient(8, 4, 1, 8, 4, 10); gr.addColorStop(0, '#6a4e3e'); gr.addColorStop(1, '#2a201c'); g.fillStyle = gr; g.fillRect(0, 0, 16, 9); }), 16, 9, 8, 4.5); bg.position.z = -1; s.add(bg);
  exprs.forEach((ex, i) => { const c = CAST[keys ? keys[i] : key]; const b = makeBust(c, [ex]); b.grp.position.set((i - 1) * 5.0, -3.8, 0); b.grp.scale.setScalar(1.6); s.add(b.grp);
    if (keys && i === 2) applyTint(b.grp, new THREE.Color(1.0, 0.86, 0.66)); });
  const lab = plane(canvasTex(10, 0.8, 120, g => { g.fillStyle = '#f4ead8'; g.font = 'bold 0.5px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, 5, 0.42); }), 10, 0.8, 5, 0.4); lab.position.set(0, 3.95, 0.5); s.add(lab);
  return s;
});
const cam = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 50); cam.position.z = 10;
window.INFO = { duration: SHEETS.length };
window.renderAt = t => renderer.render(scenes[Math.min(scenes.length - 1, Math.floor(t))], cam);
window.READY = true;
