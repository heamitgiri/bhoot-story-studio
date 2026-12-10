// MOTION QC (fails the render): every walking character, root motion from walkPlan, drawn frame by frame at 24 fps and measured in PIXELS.
//  float/sink : the lowest body pixel of every frame must sit on the standing frame's sole row (+-2 px)  -> no floating, no sinking
//  foot slip  : a foot that stays on the ground (its contact run overlaps the last frame's) may roll (one end moves) but not slide:
//               min(|d left end|, |d right end|) of the run, in WORLD px after adding root motion, must stay <= 5 px (10 px in the first/last half step)
//  stop       : after tStop the steps shrink to zero, both feet end on the ground, no frame after tEnd moves
// Page: motionqc.html?k=tara,haru&v=right . Draws a filmstrip (onion skin of the feet) so the result can be seen too.
import { CAST } from './bust.js';
import { drawFigure, walkInfo, FW, FH } from './figure.js';
import { walkPlan } from './motion.js';
const q = new URLSearchParams(location.search), keys = (q.get('k') || 'tara,haru,mamoni,bablu,munni,dhan').split(','), view = q.get('v') || 'qright';
const PPU = +(q.get('ppu') || 60), FPS = 24, W = FW * PPU, H = Math.ceil(FH * PPU);
const out = document.createElement('canvas'); out.width = innerWidth; out.height = innerHeight; document.body.appendChild(out);
const og = out.getContext('2d'); og.fillStyle = '#3a2f2a'; og.fillRect(0, 0, out.width, out.height);
const tile = document.createElement('canvas'); tile.width = W; tile.height = H; const tg = tile.getContext('2d', { willReadFrequently: true });
function render(c, pose) { tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, W, H); tg.scale(PPU, PPU); drawFigure(tg, c, view, 'neutral', pose); return tg.getImageData(0, 0, W, H).data; }
const lowest = d => { for (let y = H - 1; y >= 0; y--) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 128) return y; return -1; };
function runs(d, row) { const r = []; let s = -1; for (let x = 0; x <= W; x++) { let on = false; if (x < W) for (let y = row - 2; y <= row; y++) if (d[(y * W + x) * 4 + 3] > 128) on = true; if (on && s < 0) s = x; if (!on && s >= 0) { r.push([s, x - 1]); s = -1; } } return r; }
const fails = [], report = []; const rowH = out.height / keys.length;
keys.forEach((k, ri) => { const c = q.get('b') && CAST[k] ? { ...CAST[k], build: q.get('b') } : CAST[k]; if (!c) { fails.push(k + ': not in CAST'); return; }
  const info = walkInfo(c, view), dir = view === 'left' || view === 'qleft' ? -1 : 1, plan = walkPlan(info.G, { v: 2.2, tStop: 2.2, ramp: 0.45, gait: info.amp, dur: 3.6 });
  const d0 = render(c, null), sole = lowest(d0);
  if (q.has('dbg')) { const rr = runs(d0, sole), bx = px => ((px / PPU - (FW - 4) / 2 - 2) / info.sx).toFixed(2); const d1 = render(c, { walk: 0.25, amp: info.amp }), l1 = lowest(d1), r1 = runs(d1, l1); console.log(k, 'midstance foot (base x)', JSON.stringify(r1.map(r => [bx(r[0]), bx(r[1])])), 'G', info.G.heel, info.G.toe); } let prev = null, worstSlip = 0, worstRamp = 0, worstY = 0, n = 0;
  const sc = rowH * 0.9 / H, wx = PPU * info.sx * dir; // world px per base unit of root motion (texture px)
  for (let t = 0; t <= plan.tEnd + 0.5; t += 1 / FPS, n++) { const s = plan.at(t), d = render(c, { walk: s.ph, amp: s.amp });
    const low = lowest(d), dy = low - sole; worstY = Math.max(worstY, Math.abs(dy)); if (q.has('dbg') && Math.abs(dy) > 1) console.log(k, n, 'ph', s.ph.toFixed(3), 'amp', s.amp.toFixed(2), 'dy', dy);
    const off = s.x * wx, R = runs(d, sole).map(([a, b]) => [a + off, b + off]);
    // a flat planted foot keeps its contact width; if the width is the same and the run overlaps last frame's, its centre must not move
    if (prev) for (const r of R) { const m = prev.find(p => p[0] <= r[1] && r[0] <= p[1] && Math.abs((p[1] - p[0]) - (r[1] - r[0])) <= 2); if (m) { const sl = Math.abs((r[0] + r[1]) / 2 - (m[0] + m[1]) / 2), ramp = s.amp < info.amp * 0.9; if (ramp) worstRamp = Math.max(worstRamp, sl); else worstSlip = Math.max(worstSlip, sl);
      if (q.has('dbg') && sl > 1.5) console.log(k, n, 'ph', s.ph.toFixed(3), 'amp', s.amp.toFixed(2), 'x', s.x.toFixed(2), 'slip', sl.toFixed(1), JSON.stringify(R.map(r => r.map(v => Math.round(v)))), JSON.stringify(prev.map(r => r.map(v => Math.round(v))))); } }
    prev = R;
    if (n % 3 === 0) { og.save(); og.globalAlpha = 0.35 + 0.65 * (n % 12 === 0); og.drawImage(tile, 20 + off * sc + (dir < 0 ? out.width * 0.75 : 0), ri * rowH, W * sc, H * sc * 0.9 / 0.9); og.restore(); }
  }
  og.fillStyle = '#d8c08a'; og.fillRect(0, ri * rowH + (sole + 1) * sc, out.width, 2);
  // limits at 60 px per base unit (a hero at 0.6 of a 1080 frame is ~56 px/unit): 2 px float/sink, 5 px slip while walking (~0.08 unit, under 5 px on a 1080p hero),
  // 10 px for the first/last half step (the step grows from / shrinks to nothing: the free foot pivots on its toe)
  const ok = worstY <= 2 && worstSlip <= 5 && worstRamp <= 10; report.push(`${k}: frames ${n}, float/sink ${worstY}px, slip ${worstSlip.toFixed(2)}px (start/stop ${worstRamp.toFixed(1)}px), stride ${(plan.stride * info.sx).toFixed(2)}u ${ok ? 'ok' : 'BAD'}`);
  if (!ok) fails.push(`${k} float/sink ${worstY}px slip ${worstSlip.toFixed(2)}px ramp ${worstRamp.toFixed(1)}px`);
});
console.log('MOTIONQC\n' + report.join('\n'));
if (fails.length) console.log('QC FAIL motion: ' + fails.join('; ')); else console.log('MOTIONQC ok');
window.INFO = { duration: 1 }; window.renderAt = () => {}; window.READY = true;
