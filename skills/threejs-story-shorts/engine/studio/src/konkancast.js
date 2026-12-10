import { CAST, faceQC } from './bust.js';
import { drawFigure } from './figure.js';
import { drawKonkan, KONKAN_STAGE } from './konkan.js';
import { placeFigure } from './stage.js';
import { clothesQC } from './clothesqc.js';
import { lineQC, postureQC } from './lineqc.js';
import { ageQC } from './ageqc.js';

const newKeys = ['omkar', 'aaji', 'gopu', 'munjya', 'vilkaka', 'vilbai'];
const fBad = faceQC(newKeys, 4);
fBad.forEach(p => console.error(p));
if (!fBad.length) console.log('FACE QC: ok (every Konkan face differs >=4 features from all casts)');

clothesQC(['aaji', 'vilbai', 'munjya']);
lineQC(newKeys);
ageQC(newKeys);
postureQC(['omkar', 'aaji', 'gopu', 'munjya']);

const W = 1600, H = 900, cv = document.getElementById('c');
cv.width = W; cv.height = H;
const g = cv.getContext('2d');

window.INFO = { duration: 1 };
window.renderAt = () => {
  g.save();
  g.setTransform(W / 16, 0, 0, H / 9, 0, 0);
  drawKonkan(g, { time: 'sandhya' });
  const lineup = [
    { key: 'aaji', view: 'qright', expr: 'warn', feet: [3.2, 8.55] },
    { key: 'omkar', view: 'front', expr: 'smile', feet: [5.4, 8.55] },
    { key: 'gopu', view: 'qright', expr: 'laugh', feet: [7.6, 8.55] },
    { key: 'munjya', view: 'qleft', expr: 'shock', feet: [9.6, 8.55] },
    { key: 'vilkaka', view: 'qleft', expr: 'neutral', feet: [11.6, 8.55] },
    { key: 'vilbai', view: 'qleft', expr: 'smile', feet: [13.5, 8.55] },
  ];
  for (const p of lineup) {
    const pf = placeFigure(KONKAN_STAGE, p);
    g.save();
    g.translate(p.feet[0] - 3 * pf.sc, p.feet[1] - pf.bot * pf.sc);
    g.scale(pf.sc, pf.sc);
    drawFigure(g, CAST[p.key], p.view, p.expr);
    g.restore();
  }
  g.restore();
};
window.renderAt(0);
window.READY = true;
