// Full 2D Character Rig Sheet: 16 Hand Poses + 8 Lip-Sync Mouths + 4-Angle Feet/Legs + FRONT / 3/4 / BACK Turnaround
import { CAST, drawBustLayer } from './bust.js';
import { drawFigure, drawHandPose, HAND_POSES, FW, FH, figOf } from './figure.js';
import { clothesQC } from './clothesqc.js';
import { lineQC, sheetQC } from './lineqc.js';
import { ageQC } from './ageqc.js';

const q = new URLSearchParams(location.search);
const keys = (q.get('k') || 'karthik,ammachi,neeli,bhuvan,tara,dhan').split(',').filter(k => CAST[k]);
const views = [['front', 'FRONT'], ['qright', '3/4'], ['back', 'BACK']];
sheetQC(views);
clothesQC(keys);
lineQC(keys);
ageQC(keys);

const W = 1920, H = 1080, cv = document.getElementById('c');
cv.width = W; cv.height = H;
const g = cv.getContext('2d');

const HAND_LABELS = {
  rest: 'REST', open: 'OPEN', reach: 'REACH', point: 'POINT',
  pointDown: 'POINT DN', fist: 'FIST', thumbsUp: 'THUMB UP', cup: 'CUP',
  pinch: 'PINCH', offer: 'OFFER', stop: 'STOP', wave: 'WAVE',
  count2: 'COUNT 2', snap: 'SNAP', claw: 'CLAW', backHand: 'BACK',
};

const MOUTHS = [
  ['neutral', 'M / B / P'],
  ['smile', 'SMILE'],
  ['neutral+FV', 'F / V'],
  ['neutral+U', 'U / OO'],
  ['neutral+E', 'E / EE'],
  ['neutral+O', 'O / OH'],
  ['neutral+A', 'A / AA'],
  ['sad+sad_open', 'SAD / GASP'],
];

function drawPanel(k) {
  const c = CAST[k], F = figOf(c);
  const bg = g.createRadialGradient(W * 0.65, H * 0.48, 80, W * 0.55, H * 0.5, 1180);
  bg.addColorStop(0, '#503d34'); bg.addColorStop(1, '#261c18');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);

  // Header
  g.fillStyle = '#f6ebd6'; g.font = 'bold 28px sans-serif'; g.textAlign = 'left';
  g.fillText(`CHARACTER RIG SHEET — ${k.toUpperCase()}`, 28, 42);
  g.fillStyle = '#d4b483'; g.font = '18px sans-serif';
  g.fillText('16-Pose Hand Kit  |  8 Lip-Sync Mouths  |  FRONT / 3/4 / BACK (Leg & Foot Anatomy)', 28, 70);

  // 1) Left 4x4 Grid: 16 Hand Poses
  g.fillStyle = 'rgba(20,14,12,0.45)';
  g.beginPath(); g.roundRect(22, 88, 560, 968, 16); g.fill();
  g.strokeStyle = 'rgba(220,190,140,0.22)'; g.lineWidth = 1.5; g.stroke();
  g.fillStyle = '#f2c864'; g.font = 'bold 17px sans-serif'; g.textAlign = 'center';
  g.fillText('HAND POSES (16 MODULAR SWAPS)', 302, 114);

  HAND_POSES.forEach((hp, i) => {
    const col = i % 4, row = (i / 4) | 0;
    const bx = 36 + col * 134, by = 128 + row * 228;
    g.fillStyle = 'rgba(255,244,225,0.06)';
    g.beginPath(); g.roundRect(bx, by, 124, 214, 10); g.fill();
    g.save();
    const sc = 195;
    g.scale(sc, sc);
    drawHandPose(g, c, hp, (bx + 54) / sc, (by + 42) / sc, 0.92);
    g.restore();
    g.fillStyle = '#f2dec0'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center';
    g.fillText(HAND_LABELS[hp] || hp.toUpperCase(), bx + 62, by + 204);
  });

  // 2) Mid Column: 8 Mouth Phonemes (top) + Foot Close-Up Panel (bottom)
  g.fillStyle = 'rgba(20,14,12,0.45)';
  g.beginPath(); g.roundRect(598, 88, 250, 620, 16); g.fill();
  g.strokeStyle = 'rgba(220,190,140,0.22)'; g.lineWidth = 1.5; g.stroke();
  g.fillStyle = '#f2c864'; g.font = 'bold 16px sans-serif'; g.textAlign = 'center';
  g.fillText('LIP-SYNC MOUTHS', 723, 114);

  MOUTHS.forEach(([ex, lab], i) => {
    const col = i % 2, row = (i / 2) | 0;
    const mx = 610 + col * 116, my = 128 + row * 140;
    g.fillStyle = 'rgba(255,244,225,0.06)';
    g.beginPath(); g.roundRect(mx, my, 108, 130, 8); g.fill();
    g.save();
    g.translate(mx + 6, my + 8);
    g.scale(100, 100);
    g.translate(-1.05, -1.32);
    g.beginPath(); g.rect(1.05, 1.32, 0.96, 0.92); g.clip();
    drawBustLayer(g, c, `${ex}+qright`);
    g.restore();
    g.fillStyle = '#e8d8c0'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center';
    g.fillText(lab, mx + 54, my + 122);
  });

  // Foot Close-up Strip (lower mid-left: FRONT / 3-4 / SIDE / BACK zoomed feet!)
  g.fillStyle = 'rgba(20,14,12,0.52)';
  g.beginPath(); g.roundRect(598, 724, 250, 332, 16); g.fill();
  g.strokeStyle = 'rgba(220,190,140,0.25)'; g.lineWidth = 1.5; g.stroke();
  g.fillStyle = '#f2c864'; g.font = 'bold 16px sans-serif'; g.textAlign = 'center';
  g.fillText('FEET & ANKLES ZOOM', 723, 750);

  const fViews = [['front', 'FRONT'], ['qright', '3/4'], ['right', 'SIDE'], ['back', 'BACK']];
  fViews.forEach(([fv, flab], i) => {
    const col = i % 2, row = (i / 2) | 0;
    const fx = 610 + col * 116, fy = 766 + row * 142;
    g.fillStyle = 'rgba(255,244,225,0.05)';
    g.beginPath(); g.roundRect(fx, fy, 108, 132, 8); g.fill();
    g.save();
    g.beginPath(); g.rect(fx + 2, fy + 2, 104, 108); g.clip();
    const sc = F.child ? 40 : 38;
    const yBase = fy + 102 - 11.25 * sc;
    g.strokeStyle = 'rgba(220,190,140,0.28)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(fx + 10, fy + 102); g.lineTo(fx + 98, fy + 102); g.stroke();
    g.translate(fx + 54 - (FW / 2) * sc, yBase);
    g.scale(sc, sc);
    drawFigure(g, c, fv, 'neutral');
    g.restore();
    g.fillStyle = '#e8d8c0'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center';
    g.fillText(flab, fx + 54, fy + 125);
  });

  // 3) Main Right Area: FRONT / 3/4 / BACK Turnaround
  g.fillStyle = 'rgba(20,14,12,0.38)';
  g.beginPath(); g.roundRect(866, 88, 1030, 968, 18); g.fill();
  g.strokeStyle = 'rgba(220,190,140,0.24)'; g.lineWidth = 1.5; g.stroke();

  // Floor baseline
  const floorY = 980;
  g.strokeStyle = 'rgba(220,190,140,0.35)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(896, floorY); g.lineTo(1866, floorY); g.stroke();

  const figSc = 75;
  views.forEach(([v, vlab], i) => {
    const cx = 1040 + i * 338;
    const yTop = floorY - 11.20 * figSc;
    g.save();
    g.translate(cx - (FW / 2) * figSc, yTop);
    g.scale(figSc, figSc);
    drawFigure(g, c, v, v === 'back' ? 'neutral' : 'smile');
    g.restore();
    g.fillStyle = '#f6ebd6'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center';
    g.fillText(vlab, cx, floorY + 42);
  });
}

let curIdx = -1;
window.INFO = { duration: Math.max(1, keys.length) };
window.renderAt = t => {
  const idx = Math.max(0, Math.min(keys.length - 1, Math.floor(t + 0.001)));
  drawPanel(keys[idx]);
  curIdx = idx;
};
window.renderAt(0);
window.READY = true;
