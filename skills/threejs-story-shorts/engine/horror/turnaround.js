// character turnaround sheets: front / left / right / back full body + close-up talking + expression row
import * as THREE from 'three';
import { makeBust, CAST } from './bust.js';
import { drawFigure, FW, FH } from './figure.js';
import { canvasTex, plane, applyTint } from './lib.js';
const W = window.innerWidth, H = window.innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);
const SHEETS = [
  ['raju', 'RAJU — photographer', 'smile', ['smile', 'worry', 'scared', 'shock']],
  ['vikram', 'VIKRAM — dulha', 'smile', ['smile', 'worry', 'shock', 'terror']],
  ['pooja', 'POOJA — dulhan', 'shy', ['shy', 'listen', 'scared', 'terror']],
  ['kamla', 'KAMLA — Pooja ki maa', 'smile', ['smile', 'worry', 'shock', 'sad']],
  ['shantiVeil', 'SHANTI — ghoonghat wali / bhoot', 'stare', [['shanti', 'stare'], ['shanti', 'creep'], ['shanti', 'ghostScream'], ['shantiYoung', 'smile', true]]],
];
const label = (txt, size, w = 4) => plane(canvasTex(w, 0.5, 160, g => { g.fillStyle = '#f4ead8'; g.font = `bold ${size}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, 0.27); }), w, 0.5, w / 2, 0.25);
const K = 0.66;
const scenes = SHEETS.map(([key, title, figExpr, exprs]) => {
  const c = CAST[key];
  const s = new THREE.Scene(); s.background = new THREE.Color('#3a2e2a');
  const bg = plane(canvasTex(16, 9, 60, g => { const gr = g.createRadialGradient(8, 4.5, 1, 8, 4.5, 10); gr.addColorStop(0, '#6a4e3e'); gr.addColorStop(1, '#2a201c'); g.fillStyle = gr; g.fillRect(0, 0, 16, 9); }), 16, 9, 8, 4.5); bg.position.z = -1; s.add(bg);
  const views = [['front', 'FRONT'], ['left', 'LEFT'], ['right', 'RIGHT'], ['back', 'BACK']];
  views.forEach(([v, lab], i) => { const p = plane(canvasTex(FW, FH, 260, g => drawFigure(g, c, v, figExpr)), FW, FH, FW / 2, 0); p.scale.setScalar(K); p.position.set(-6.4 + i * 2.45, 3.75, 0); s.add(p);
    const l = label(lab, 0.26); l.position.set(-6.4 + i * 2.45, -4.22, 0.5); s.add(l); });
  // close-up talking
  const cu = makeBust(c, ['talk']); cu.grp.scale.setScalar(1.15); cu.grp.position.set(5.0, -0.65, 0); s.add(cu.grp);
  const l1 = label('CLOSE-UP — baat karte hue', 0.24, 6); l1.position.set(5.0, -0.9, 0.5); s.add(l1);
  exprs.forEach((e, i) => { const [k, ex, sepia] = Array.isArray(e) ? e : [key, e]; const b = makeBust(CAST[k], [ex]); b.grp.scale.setScalar(0.5); b.grp.position.set(2.75 + i * 1.5, -3.6, 0); s.add(b.grp);
    if (sepia) applyTint(b.grp, new THREE.Color(1.0, 0.86, 0.66));
    const l = label(sepia ? 'flashback' : ex, 0.2, 2); l.position.set(2.75 + i * 1.5, -3.85, 0.5); s.add(l); });
  const lt = label(title, 0.36, 12); lt.position.set(0, 4.1, 0.5); s.add(lt);
  return s;
});
const cam = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 50); cam.position.z = 10;
window.INFO = { duration: SHEETS.length };
window.renderAt = t => renderer.render(scenes[Math.min(scenes.length - 1, Math.floor(t))], cam);
window.READY = true;
