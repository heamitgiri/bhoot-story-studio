import { CAST } from './bust.js';
import { drawFigure, FW, FH } from './figure.js';
import * as M from './motion.js';
const q = new URLSearchParams(location.search), k = q.get('k') || 'tara', ph = +(q.get('p') || 0), build = q.get('b');
const c = document.createElement('canvas'); c.width = innerWidth; c.height = innerHeight; document.body.appendChild(c);
const g = c.getContext('2d'); g.fillStyle = '#556'; g.fillRect(0, 0, c.width, c.height);
const ppu = c.height / FH; const cc = build ? { ...CAST[k], build } : CAST[k];
for (let i = 0; i < 4; i++) { g.save(); g.translate(i * FW * ppu * 0.9, 0); g.scale(ppu, ppu); drawFigure(g, cc, q.get('v') || 'right', 'neutral', q.get('gest') ? (i ? { arm: { ...M.GESTURES[(q.get('gest') === '1' ? ['point', 'chest', 'offer'] : q.get('gest').split(','))[i - 1]], w: 1 } } : null) : i ? { walk: ph + (i - 1) * 0.25 } : null); g.restore(); }
g.fillStyle = '#ff0'; g.fillRect(0, 11.2 * ppu, c.width, 2);
console.log('ang', JSON.stringify(M.anglesAt(ph, 0, 0.8)), 'gs', M.groundShift(M.legGeom({}), ph, 0.8));
window.INFO = { duration: 1 }; window.renderAt = () => {}; window.READY = true;
