// character turnaround sheets: front / left / right / back full body + close-up talking + expression row
import * as THREE from 'three';
import { makeBust, CAST } from './bust.js';
import { drawFigure, FW, FH } from './figure.js';
import { canvasTex, plane, applyTint } from './lib.js';
import { drawShadowBust, drawShadowFig, SFW, SFH } from './shadow.js';
const W = window.innerWidth, H = window.innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);
const SHEETS = [
  ['meena', 'MEENA — 16 saal (hero)', 'smile', ['smile', 'worry', 'gasp', 'fear']],
  ['chhotu', 'CHHOTU — 8 saal, chhota bhai', 'beam', ['beam', 'doubt', 'scared', 'terror']],
  ['chhotuFake', 'NAKLI CHHOTU — andar wala (palak nahi jhapakta)', 'stare', [['chhotuFake', 'stare', 'ghoorna'], ['chhotuFake', 'creep', 'thandi muskaan'], ['chhotuFake', 'stare+L', 'bagal mein'], ['chhotu', 'smile', 'asli Chhotu']]],
  ['maa', 'MAA (SUSHILA) — 40 saal', 'worry', ['smile', 'worry', 'scared', 'sad']],
  ['dadi', 'DADI — 72 saal', 'calm', ['smile', 'warn', 'shock', 'sad']],
  ['bansi', 'BANSI KAKA — lineman, 45 saal', 'smile', ['beam', 'doubt', 'shock', 'fear']],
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
  exprs.forEach((e, i) => { const [k, ex, lab] = Array.isArray(e) ? e : [key, e]; const b = makeBust(CAST[k], [ex]); b.grp.scale.setScalar(0.5); b.grp.position.set(2.75 + i * 1.5, -3.6, 0); s.add(b.grp);
    const l = label(lab || ex, 0.2, 2); l.position.set(2.75 + i * 1.5, -3.85, 0.5); s.add(l); });
  const lt = label(title, 0.36, 12); lt.position.set(0, 4.1, 0.5); s.add(lt);
  return s;
});
// ANDHERE WALA sheet: own canvases (taller than the people), night-blue backdrop so the dark shape reads
{ const s = new THREE.Scene(); const bg = plane(canvasTex(16, 9, 60, g => { const gr = g.createRadialGradient(4, 4.5, 1, 4, 4.5, 11); gr.addColorStop(0, '#3a4258'); gr.addColorStop(1, '#141822'); g.fillStyle = gr; g.fillRect(0, 0, 16, 9); }), 16, 9, 8, 4.5); bg.position.z = -1; s.add(bg);
  // scale so its smoke reaches the same ground line as the people (people: canvas 11.5 at 0.66, soles at 11.25)
  const k = 0.6, gy = 3.75 - 11.25 * 0.66; // world y of the ground line
  [['front', 'FRONT'], ['left', 'LEFT'], ['right', 'RIGHT'], ['back', 'BACK']].forEach(([v, lab], i) => { const p = plane(canvasTex(SFW, SFH, 230, g => drawShadowFig(g, v, 'shut')), SFW, SFH, SFW / 2, 0); p.scale.setScalar(k); p.position.set(-6.4 + i * 2.45, gy + 12.75 * k, 0); s.add(p);
    const l = label(lab, 0.26); l.position.set(-6.4 + i * 2.45, -4.22, 0.5); s.add(l); });
  const cu = plane(canvasTex(3, 3.7, 600, g => drawShadowBust(g, 'open')), 3, 3.7, 1.5, 3.7); cu.scale.setScalar(1.15); cu.position.set(5.0, -0.65, 0); s.add(cu);
  const l1 = label('CLOSE-UP — sab munh ek saath bolte hain', 0.24, 7); l1.position.set(5.0, -0.9, 0.5); s.add(l1);
  ['shut', 'whisper', 'open', 'scream'].forEach((m, i) => { const b = plane(canvasTex(3, 3.7, 300, g => drawShadowBust(g, m)), 3, 3.7, 1.5, 3.7); b.scale.setScalar(0.5); b.position.set(2.75 + i * 1.5, -3.6, 0); s.add(b);
    const l = label({ shut: 'chup (band munh)', whisper: 'fusfusana', open: 'bulana', scream: 'cheekh' }[m], 0.2, 2.4); l.position.set(2.75 + i * 1.5, -3.85, 0.5); s.add(l); });
  const lt = label('ANDHERE WALA — sirf andhere mein (chehra nahi, kai munh)', 0.36, 14); lt.position.set(0, 4.1, 0.5); s.add(lt);
  scenes.push(s); }
const cam = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 50); cam.position.z = 10;
window.INFO = { duration: SHEETS.length };
window.renderAt = t => renderer.render(scenes[Math.min(scenes.length - 1, Math.floor(t))], cam);
window.READY = true;
