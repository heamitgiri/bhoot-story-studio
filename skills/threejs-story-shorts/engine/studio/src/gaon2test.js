import * as THREE from 'three';
import { drawGaon, GAON2_STAGE as ST } from './gaon2.js';
import { checkPlacement, placeFigure, clampShot, clearZoneQC } from './stage.js';
import { CAST } from './bust.js';
import { drawFigure, FW, FH } from './figure.js';
import { canvasTex, plane } from './lib.js';
for (const tm of ['shaam', 'raat']) { const r = clearZoneQC(drawGaon, ST, { opts: { time: tm } }); console.log(r.length ? r.map(x => `[${tm}] ` + x).join('\n') : `CLEAR QC (${tm}): ok`); }
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight); renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);
const q = new URLSearchParams(location.search), time = q.get('time') || 'shaam', shotName = q.get('shot') || 'wide', shot = clampShot(ST.shots[shotName]);
const stage = shotName === 'teela' ? { ...ST, ...ST.teela, water: null } : ST;
const hw = 8 / shot.zoom, hh = 4.5 / shot.zoom, x0 = shot.cx - hw, y0 = shot.cy - hh;
// zoomed shots: paint ONLY the visible crop of the plate, at screen resolution
const ppu = Math.ceil(innerHeight / (2 * hh) * 1.05);
const s = new THREE.Scene(), bg = plane(canvasTex(2 * hw, 2 * hh, ppu, g => { g.translate(-x0, -y0); drawGaon(g, { time, ...(shot.opts || {}) }); }), 2 * hw, 2 * hh, 0, 0); bg.position.set(x0 - 8, 4.5 - y0, 0); s.add(bg);
const P = (v, dx) => { const [x, y] = ST.path(v); return [+(x + dx).toFixed(2), +y.toFixed(2)]; };
const PEOPLE = { wide: [], // establishing only: anyone here would be tiny (size QC fails)
  aangan: [{ key: 'aama', view: 'front', expr: 'warn', feet: [13.0, 8.2] }, { key: 'tara', view: 'left', expr: 'worry', feet: [13.75, 8.21] }],
  raasta: [{ key: 'tara', view: 'front', expr: 'worry', feet: P(0.131, -0.25) }, { key: 'bhuvan', view: 'front', expr: 'smile', feet: P(0.131, 0.32) }],
  teela: [{ key: 'tara', view: 'right', expr: 'worry', feet: [2.9, 8.55] }, { key: 'bhuvan', view: 'right', expr: 'smile', feet: [4.45, 8.6] }] }[shotName];
const probs = checkPlacement(stage, PEOPLE, shot);
probs.forEach(p => console.error('QC FAIL: STAGE: ' + p)); if (!probs.length) console.log(`STAGE QC (${shotName}): ok`);
PEOPLE.forEach((p, i) => { const { h, sc, bot } = placeFigure(stage, p), [x, y] = p.feet, fp = Math.min(900, Math.ceil(ppu * sc * 1.1));
  const sh = plane(canvasTex(2, 0.4, 100, g => { const gr = g.createRadialGradient(1, 0.2, 0, 1, 0.2, 1); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.setTransform(100, 0, 0, 20, 0, 0); g.beginPath(); g.arc(1, 1, 1, 0, Math.PI * 2); g.fillStyle = gr; g.fill(); }), 2, 0.4, 1, 0.2);
  sh.scale.setScalar(h * 0.32); sh.position.set(x - 8, 4.5 - y, 0.1 + i * 0.01); s.add(sh);
  const pl = plane(canvasTex(FW, FH, Math.max(120, fp), g => drawFigure(g, CAST[p.key], p.view, p.expr)), FW, FH, FW / 2, 0); pl.scale.setScalar(sc); pl.position.set(x - 8, 4.5 - y + bot * sc, 0.2 + (y / 10) + i * 0.001); s.add(pl); });
const cx = shot.cx - 8, cy = 4.5 - shot.cy;
const cam = new THREE.OrthographicCamera(cx - hw, cx + hw, cy + hh, cy - hh, 0.1, 50); cam.position.z = 10;
window.INFO = { duration: 1 }; window.renderAt = () => renderer.render(s, cam); window.READY = true;
