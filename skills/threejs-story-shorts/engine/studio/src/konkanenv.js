import { drawKonkan, KONKAN_STAGE } from './konkan.js';
import { clearZoneQC, placeFigure } from './stage.js';
import { drawFigure } from './figure.js';
import { CAST } from './bust.js';
import { envRichnessQC } from './lineqc.js';

for (const time of ['din', 'sandhya', 'raat']) {
  const probs = clearZoneQC(drawKonkan, KONKAN_STAGE, { opts: { time } });
  probs.forEach(p => console.error(p));
  if (!probs.length) console.log(`CLEAR QC (${time}): ok`);
}
envRichnessQC(drawKonkan, { time: 'sandhya', name: 'konkan' });

const W = 1920, H = 1080, cv = document.getElementById('c');
cv.width = W; cv.height = H;
const g = cv.getContext('2d');
const times = ['sandhya', 'raat', 'din', 'scale'];

window.INFO = { duration: times.length };
window.renderAt = t => {
  const idx = Math.max(0, Math.min(times.length - 1, Math.floor(t + 0.001)));
  const mode = times[idx];
  g.save();
  g.setTransform(W / 16, 0, 0, H / 9, 0, 0);
  drawKonkan(g, { time: mode === 'scale' ? 'sandhya' : mode, open: true });
  if (mode === 'scale') {
    const cast = [
      { key: 'aaji', view: 'qright', expr: 'warn', feet: [4.2, 8.45] },
      { key: 'omkar', view: 'qleft', expr: 'smile', feet: [6.4, 8.45] },
      { key: 'gopu', view: 'qright', expr: 'shock', feet: [8.4, 8.45] },
      { key: 'munjya', view: 'qleft', expr: 'laugh', feet: [10.4, 8.45] },
    ];
    for (const p of cast) {
      const pf = placeFigure(KONKAN_STAGE, p);
      g.save();
      g.translate(p.feet[0] - 3 * pf.sc, p.feet[1] - pf.bot * pf.sc);
      g.scale(pf.sc, pf.sc);
      drawFigure(g, CAST[p.key], p.view, p.expr);
      g.restore();
    }
  }
  g.restore();
};
window.renderAt(0);
window.READY = true;
