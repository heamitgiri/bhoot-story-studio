import * as THREE from 'three';
import { drawBangla, BANGLA_STAGE as ST } from './bangla.js';
import { checkPlacement, placeFigure, clampShot, clearZoneQC } from './stage.js';
for (const tm of ['din', 'raat']) { const r = clearZoneQC(drawBangla, ST, { opts: { time: tm } }); console.log(r.length ? r.map(x => `[${tm}] ` + x).join('\n') : `CLEAR QC (${tm}): ok`); }
import { CAST } from './bust.js';
import { drawFigure, FW, FH } from './figure.js';
import { canvasTex, plane } from './lib.js';
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight); renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);
const q = new URLSearchParams(location.search), time = q.get('time') || 'bikel', shot = ST.shots[q.get('shot') || 'wide'];
const s = new THREE.Scene(); s.add(plane(canvasTex(16, 9, shot.zoom > 1 ? 260 : 120, g => drawBangla(g, { time })), 16, 9, 8, 4.5));
const FOOT = 11.25;
// people by FEET position: on the brick path (near camera) and Aama coming down the path behind them
const P = (v, dx) => { const [x, y] = ST.path(v); return [+(x + dx).toFixed(2), +y.toFixed(2)]; };
const PEOPLE = { medium: [{ key: 'tara', view: 'front', expr: 'worry', feet: P(0.25, 0.45) }, { key: 'bhuvan', view: 'front', expr: 'smile', feet: P(0.21, 1.6) }],
  wide: [], // establishing only: people in the wide are tiny (size QC fails)
  aangan: [{ key: 'aama', view: 'front', expr: 'warn', feet: P(0.65, 0.15) }] }[q.get('shot') || 'wide'];
if (q.get('cast')) {
  const probs = checkPlacement(ST, PEOPLE, shot);
  probs.forEach(p => console.error('QC FAIL: STAGE: ' + p)); if (!probs.length) console.log('STAGE QC: ok');
  PEOPLE.forEach((p, i) => { const { h, sc, bot } = placeFigure(ST, p), [x, y] = p.feet;
    const sh = plane(canvasTex(2, 0.4, 100, g => { const gr = g.createRadialGradient(1, 0.2, 0, 1, 0.2, 1); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.setTransform(100, 0, 0, 20, 0, 0); g.beginPath(); g.arc(1, 1, 1, 0, Math.PI * 2); g.fillStyle = gr; g.fill(); }), 2, 0.4, 1, 0.2);
    sh.scale.setScalar(h * 0.32); sh.position.set(x - 8, 4.5 - y, 0.1 + i * 0.01); s.add(sh);
    const pl = plane(canvasTex(FW, FH, 260, g => drawFigure(g, CAST[p.key], p.view, p.expr)), FW, FH, FW / 2, 0); pl.scale.setScalar(sc); pl.position.set(x - 8, 4.5 - y + bot * sc, 0.2 + (y / 10) + i * 0.001); s.add(pl); });
}
const cs = clampShot(shot), hw = 8 / cs.zoom, hh = 4.5 / cs.zoom, cx = cs.cx - 8, cy = 4.5 - cs.cy;
const cam = new THREE.OrthographicCamera(cx - hw, cx + hw, cy + hh, cy - hh, 0.1, 50); cam.position.z = 10;
window.INFO = { duration: 1 }; window.renderAt = () => renderer.render(s, cam); window.READY = true;
