// Bengal village cast sheet (built from Wikimedia Commons refs): scene 0 = full-body lineup in the Bengal plate, scene 1 = faces + expressions
import * as THREE from 'three';
import { makeBust, CAST, faceQC } from './bust.js';
{ const r = faceQC(['thakuma', 'mamoni', 'haru', 'bablu']); console.log(r.length ? r.join('\n') : 'FACE QC: ok (every face differs from all earlier casts)'); }
import { drawFigure, FW, FH } from './figure.js';
import { canvasTex, plane } from './lib.js';
import { drawBangla } from './bangla.js';
import { clothesQC } from './clothesqc.js';
import { lineQC } from './lineqc.js';
clothesQC(['thakuma', 'mamoni']); // modesty gate: neckline, belly, shoulder gaps
lineQC(['thakuma', 'mamoni', 'haru', 'bablu']); // line-connection, ear, collar seam gate (4v)
import { BUILD_H } from './stage.js';
const W = window.innerWidth, H = window.innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);
const CASTS = [['thakuma', 'calm', ['smile', 'warn', 'shock', 'sad']], ['mamoni', 'smile', ['smile', 'worry', 'scared', 'talk']], ['haru', 'smile', ['laugh', 'grim', 'fear', 'doubt']], ['bablu', 'beam', ['beam', 'doubt', 'scared', 'oh']]];
const label = (txt, size, w = 4) => plane(canvasTex(w, 0.5, 160, g => { g.fillStyle = '#f4ead8'; g.font = `bold ${size}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, 0.27); }), w, 0.5, w / 2, 0.25);
const scenes = [];
{ // lineup: same ground line, height = BUILD_H (children shorter), plate behind softened
  const s = new THREE.Scene();
  const bg = plane(canvasTex(16, 9, 90, g => { g.save(); g.translate(8, 4.5); g.scale(1.6, 1.6); g.translate(-5.2, -5.4); drawBangla(g, { time: 'din' }); g.restore(); g.fillStyle = 'rgba(250,240,220,0.35)'; g.fillRect(0, 0, 16, 9);
    // everyone stands on a swept clay uthon (courtyard) - never on the pond or the path edge
    const R = (() => { let a = 7; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
    g.beginPath(); g.moveTo(0, 7.25); for (let x = 0; x <= 16; x += 0.5) g.lineTo(x, 7.25 + Math.sin(x * 1.3) * 0.06); g.lineTo(16, 9); g.lineTo(0, 9); g.closePath();
    const gr = g.createLinearGradient(0, 7.2, 0, 9); gr.addColorStop(0, '#cfa77c'); gr.addColorStop(1, '#b88a5e'); g.fillStyle = gr; g.fill(); g.lineWidth = 0.02; g.strokeStyle = '#1b1210'; g.stroke();
    g.fillStyle = 'rgba(90,60,30,0.18)'; for (let i = 0; i < 260; i++) g.fillRect(R() * 16, 7.35 + R() * 1.6, 0.06 + R() * 0.1, 0.01);
    for (let i = 0; i < 50; i++) { const x = R() * 16, h = 0.1 + R() * 0.18; g.beginPath(); g.moveTo(x - 0.02, 7.3); g.quadraticCurveTo(x, 7.3 - h * 0.6, x + (R() - 0.5) * 0.1, 7.3 - h); g.quadraticCurveTo(x + 0.01, 7.3 - h * 0.6, x + 0.02, 7.3); g.fillStyle = '#5a7a3a'; g.fill(); } }), 16, 9, 8, 4.5); bg.position.z = -1; s.add(bg);
  const gy = -4.2, adultH = 7.6; // world: soles at gy, a BUILD_H 1.0 adult is adultH tall (figure canvas soles at 11.25 of FH 11.5)
  CASTS.forEach(([k, ex], i) => { const h = adultH * BUILD_H[k], sc = h / 11.25; const p = plane(canvasTex(FW, FH, 300, g => drawFigure(g, CAST[k], 'front', ex)), FW, FH, FW / 2, 0); p.scale.setScalar(sc); p.position.set(-5.4 + i * 3.6, gy + 11.25 * sc, 0); s.add(p);
    const sh = plane(canvasTex(2, 0.4, 100, g => { const gr = g.createRadialGradient(1, 0.2, 0, 1, 0.2, 1); gr.addColorStop(0, 'rgba(0,0,0,0.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.setTransform(100, 0, 0, 20, 0, 0); g.beginPath(); g.arc(1, 1, 1, 0, Math.PI * 2); g.fillStyle = gr; g.fill(); }), 2, 0.4, 1, 0.2); sh.position.set(-5.4 + i * 3.6, gy, -0.5); s.add(sh); });
  scenes.push(s);
}
{ // faces: big talking bust + 4 expressions each
  const s = new THREE.Scene(); s.background = new THREE.Color('#3a2e2a');
  CASTS.forEach(([k, ex, exprs], i) => { const x = -6 + i * 4; const b = makeBust(CAST[k], ['talk']); b.grp.scale.setScalar(0.95); b.grp.position.set(x, 0.6, 0); s.add(b.grp);
    exprs.forEach((e, j) => { const m = makeBust(CAST[k], [e]); m.grp.scale.setScalar(0.42); m.grp.position.set(x - 1.35 + (j % 2) * 2.7 * 0.5 + (j % 2) * 0.0, -1.6 - Math.floor(j / 2) * 1.55, 0); m.grp.position.x = x - 0.7 + (j % 2) * 1.4; s.add(m.grp); });
  });
  scenes.push(s);
}
{ // before/after: earlier casts (one default face) vs the new Bengal faces
  const s = new THREE.Scene(); s.background = new THREE.Color('#2e2624');
  ['tara', 'sunanda', 'aama', 'bhuvan', 'dhan'].forEach((k, i) => { const b = makeBust(CAST[k], ['neutral']); b.grp.scale.setScalar(0.95); b.grp.position.set(-6.4 + i * 3.2, 0.25, 0); s.add(b.grp); });
  ['mamoni', 'thakuma', 'haru', 'bablu'].forEach((k, i) => { const b = makeBust(CAST[k], ['neutral']); b.grp.scale.setScalar(0.95); b.grp.position.set(-4.8 + i * 3.2, -4.3, 0); s.add(b.grp); });
  scenes.push(s);
}
const cam = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 50); cam.position.z = 10;
window.INFO = { duration: scenes.length };
window.renderAt = t => renderer.render(scenes[Math.min(scenes.length - 1, Math.floor(t))], cam);
window.READY = true;
