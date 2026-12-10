// CLOTHES / MODESTY GATE (user, 7 Dec 2026: deep blouse neck "India me bahut apmaanjanak", a skin gap on the shoulder, bare belly in a saree).
// Draws every woman with her skin painted a marker colour, then counts marker pixels where a decently dressed Indian village woman shows
// NO skin: below the blouse neckline, the belly/midriff, the shoulder between blouse, sleeve and pallu. Fails print "QC FAIL: CLOTHES:" so
// render.mjs exits 3. Run it on every cast page: clothesQC(['key', ...]).
import { CAST, drawBustLayer } from './bust.js';
import { drawFigure, FIG, FW, FH } from './figure.js';
const MK = '#ff00ff', PPU = 120;
const isMark = (d, i) => d[i + 3] > 200 && d[i] > 235 && d[i + 2] > 235 && d[i + 1] < 25;
function count(cv, x0, y0, x1, y1) { // units -> pixels, returns [marker px, zone px]
  const g = cv.getContext('2d', { willReadFrequently: true }); const X0 = Math.round(Math.min(x0, x1) * PPU), Y0 = Math.round(y0 * PPU), w = Math.max(1, Math.round(Math.abs(x1 - x0) * PPU)), h = Math.max(1, Math.round((y1 - y0) * PPU));
  const d = g.getImageData(X0, Y0, w, h).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (isMark(d, i)) n++; return [n, w * h];
}
const marked = c => ({ ...c, skin: MK, skinShade: MK, build: 'none', blush: 'rgba(0,0,0,0)' });
export function clothesQC(keys, tol = 0.004) {
  const bad = [];
  for (const k of keys) {
    const c0 = CAST[k], F = FIG[c0?.fig || k];
    if (!c0 || !F || F.kind !== 'woman' || F.child) continue;
    const c = marked(c0);
    // 1) bust (close-ups, front & 3/4): canvas 3.0 x 3.7, head centre x 1.5
    for (const ex of ['neutral', 'neutral+qright']) {
      const cv = document.createElement('canvas'); cv.width = 3 * PPU; cv.height = 3.7 * PPU; const g = cv.getContext('2d', { willReadFrequently: true }); g.scale(PPU, PPU); drawBustLayer(g, c, ex);
      const zones = [['chest below the neckline', 1.5 - 0.72, 2.8, 1.5 + 0.72, 3.65], ['shoulder gap (left)', 1.5 - 0.9, 2.55, 1.5 - 0.45, 2.76], ['shoulder gap (right)', 1.5 + 0.45, 2.55, 1.5 + 0.9, 2.76]];
      for (const [name, ...z] of zones) { const [n, a] = count(cv, ...z); if (n / a > tol) bad.push(`QC FAIL: CLOTHES: ${k} close-up (${ex}) - bare skin at the ${name} (${(100 * n / a).toFixed(1)}%)`); }
    }
    // 2) full body, front + 3/4 + both sides (unwarped: build 'none', canvas x = FW/2 + v)
    const CX = FW / 2;
    for (const view of ['front', 'qleft', 'qright', 'left', 'right']) {
      const cv = document.createElement('canvas'); cv.width = FW * PPU; cv.height = FH * PPU; const g = cv.getContext('2d', { willReadFrequently: true }); g.scale(PPU, PPU); drawFigure(g, c, view, 'neutral');
      if (view === 'front') {
        for (const [name, ...z] of [['chest below the neckline', CX - 0.8, 2.8, CX + 0.8, 4.0], ['belly / midriff', CX - 0.75, 4.0, CX + 0.75, 5.2]]) { const [n, a] = count(cv, ...z); if (n / a > tol) bad.push(`QC FAIL: CLOTHES: ${k} front - bare skin at the ${name} (${(100 * n / a).toFixed(1)}%)`); }
      } else { // which way does she face? the face's marker pixels sit on the nose side
        const [l] = count(cv, CX - 0.8, 0.8, CX, 1.7), [r] = count(cv, CX, 0.8, CX + 0.8, 1.7), s = r >= l ? 1 : -1;
        const isQ = view.startsWith('q');
        if (globalThis.CLOTHES_DEBUG) { window.DBG = window.DBG || []; window.DBG.push(cv); console.log('dbg', k, view, l, r); }
        { const [n, a] = count(cv, CX + s * (isQ ? 0.14 : 0.34), 2.85, CX + s * (isQ ? 0.44 : 0.68), 4.8); if (n / a > tol) bad.push(`QC FAIL: CLOTHES: ${k} ${view} side - bare chest/belly in front (${(100 * n / a).toFixed(1)}%)`); }
        { const [n, a] = count(cv, CX - s * 0.32, 4.15, CX - s * 0.56, 4.6); if (n / a > tol) bad.push(`QC FAIL: CLOTHES: ${k} ${view} side - bare waist behind the arm (${(100 * n / a).toFixed(1)}%)`); } // the arm itself is skin, so the zone stops at it
      }
    }
  }
  for (const b of bad) console.log(b);
  if (!bad.length) console.log(`CLOTHES QC: ok (${keys.join(', ')})`);
  return bad;
}
