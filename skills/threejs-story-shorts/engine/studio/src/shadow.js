// ANDHERE WALA: a tall thin shadow with no face, only several human mouths; long jointed fingers; the lower body breaks into smoke.
// Ink style kept: dark body, fine blue hatching, a cold rim light on one edge. Modes: shut | whisper | open | scream | burn
import { fillStroke, strokeOnly, clipTo, hatch, K } from './bust.js';
import { TAU, rng } from './lib.js';
const P = (g, f) => { g.beginPath(); f(g); };
export const SH = { body: '#0a0a11', body2: '#141624', rim: 'rgba(140,160,210,0.75)', hatch: 'rgba(70,85,130,0.35)', lip: '#7a2030', lipD: '#4a0e18', inside: '#120206', teeth: '#d9cdb2', gum: '#5a1420' };
let LW = 0.011;
// one mouth: centre, half-width, tilt, openness (0 = pressed lips)
function mouth(g, x, y, w, a, open, mode) {
  g.save(); g.translate(x, y); g.rotate(a);
  const h = open * w * 0.9;
  // soft dark crease round the mouth so it sits IN the skin-less face
  g.fillStyle = 'rgba(0,0,0,0.6)'; P(g, g => g.ellipse(0, h * 0.3, w * 1.35, w * 0.45 + h * 0.6, 0, 0, TAU)); g.fill();
  if (open < 0.05) { // pressed lips, slightly smiling: the creepiest when still
    fillStroke(g, g => { g.moveTo(-w, 0); g.quadraticCurveTo(-w * 0.5, -w * 0.32, 0, -w * 0.18); g.quadraticCurveTo(w * 0.5, -w * 0.32, w, 0); g.quadraticCurveTo(0, -w * 0.05, -w, 0); g.closePath(); }, SH.lipD, LW * 0.5);
    fillStroke(g, g => { g.moveTo(-w * 0.95, 0.005); g.quadraticCurveTo(0, w * 0.42, w * 0.95, 0.005); g.quadraticCurveTo(0, w * 0.08, -w * 0.95, 0.005); g.closePath(); }, SH.lip, LW * 0.5);
    strokeOnly(g, g => { g.moveTo(-w * 1.05, -w * 0.06); g.quadraticCurveTo(0, w * 0.1, w * 1.05, -w * 0.06); }, LW * 1.1);
    g.fillStyle = 'rgba(255,220,220,0.22)'; P(g, g => g.ellipse(-w * 0.15, w * 0.22, w * 0.3, w * 0.06, 0, 0, TAU)); g.fill();
  } else {
    const mo = g => { g.moveTo(-w, 0); g.bezierCurveTo(-w * 0.7, -w * 0.3 - h * 0.25, w * 0.7, -w * 0.3 - h * 0.25, w, 0); g.bezierCurveTo(w * 0.8, h * 1.2, -w * 0.8, h * 1.2, -w, 0); g.closePath(); };
    fillStroke(g, mo, SH.inside, LW);
    clipTo(g, mo, () => { // two rows of human teeth, a little too many
      g.fillStyle = SH.gum; g.fillRect(-w, -w * 0.5 - h * 0.25, w * 2, w * 0.2 + h * 0.08);
      const n = 9; for (let i = 0; i < n; i++) { const tx = -w * 0.85 + i * (w * 1.7 / (n - 1)), tw = w * 0.11; fillStroke(g, g => g.roundRect(tx - tw, -w * 0.32 - h * 0.18, tw * 2, w * 0.22 + h * 0.1, tw * 0.5), SH.teeth, LW * 0.4); }
      for (let i = 0; i < n - 1; i++) { const tx = -w * 0.78 + i * (w * 1.56 / (n - 2)), tw = w * 0.1, ty = h * 0.95; fillStroke(g, g => g.roundRect(tx - tw, ty - w * 0.18 - h * 0.05, tw * 2, w * 0.18 + h * 0.05, tw * 0.5), SH.teeth, LW * 0.4); }
      g.fillStyle = '#3a0a12'; P(g, g => g.ellipse(0, h * 0.62, w * 0.45, h * 0.18 + 0.01, 0, 0, TAU)); g.fill(); // tongue in the dark
    });
    strokeOnly(g, g => { g.moveTo(-w * 1.04, 0); g.bezierCurveTo(-w * 0.7, -w * 0.36 - h * 0.25, w * 0.7, -w * 0.36 - h * 0.25, w * 1.04, 0); }, LW * 2.2, SH.lip);
    strokeOnly(g, g => { g.moveTo(-w * 0.9, h * 0.55); g.bezierCurveTo(-w * 0.6, h * 1.25, w * 0.6, h * 1.25, w * 0.9, h * 0.55); }, LW * 2.2, SH.lip);
    strokeOnly(g, mo, LW * 0.9);
  }
  g.restore();
}
const MOUTHS = [ // x, y (bust space, CX = 1.5), half-width, tilt
  [1.5, 1.66, 0.22, 0.0], [1.66, 0.84, 0.13, 0.45], [1.2, 1.16, 0.14, -0.4], [1.82, 1.3, 0.13, 0.35], [1.36, 2.08, 0.1, -0.15], [1.24, 0.58, 0.09, -0.6],
];
const OPEN = { shut: [0, 0, 0, 0, 0, 0], whisper: [0.25, 0, 0.12, 0, 0, 0], open: [0.55, 0.35, 0.5, 0.4, 0.3, 0.2], scream: [1.25, 0.9, 1.0, 1.1, 0.8, 0.7], burn: [1.3, 1.0, 1.1, 1.2, 0.9, 0.8] };
function headPath(g) { g.moveTo(1.5, 0.22); g.bezierCurveTo(1.98, 0.22, 2.06, 0.9, 2.02, 1.4); g.bezierCurveTo(1.98, 1.95, 1.8, 2.3, 1.5, 2.34); g.bezierCurveTo(1.2, 2.3, 1.02, 1.95, 0.98, 1.4); g.bezierCurveTo(0.94, 0.9, 1.02, 0.22, 1.5, 0.22); g.closePath(); }
function bodyTex(g, box, seed) { // dark body: deep fill, a lighter cold edge, fine hatching that gives it 'paper ink' texture
  g.fillStyle = SH.body2; g.fillRect(...box);
  hatch(g, box, { angle: 0.9, gap: 0.03, lw: 0.005, col: SH.hatch, seed });
  hatch(g, box, { angle: -0.6, gap: 0.05, lw: 0.004, col: 'rgba(40,50,80,0.3)', seed: seed + 1 });
}
function smokeWisps(g, x0, y0, w, h, seed, n = 9, lw = LW) { // ragged smoke trailing off the shape (tendrils with fading alpha)
  const R = rng(seed);
  for (let i = 0; i < n; i++) { const x = x0 + (R() - 0.5) * w, l = h * (0.35 + R() * 0.65), cw = 0.09 + R() * 0.12, sway = (R() - 0.5) * 0.9;
    const yt = y0 - 0.5, gr = g.createLinearGradient(0, yt, 0, y0 + l); gr.addColorStop(0, 'rgba(20,22,36,0)'); gr.addColorStop(0.5 / (l + 0.5), 'rgba(20,22,36,0.95)'); gr.addColorStop(0.75, 'rgba(14,15,26,0.55)'); gr.addColorStop(1, 'rgba(10,10,17,0)');
    g.fillStyle = gr; P(g, g => { g.moveTo(x - cw, yt); g.bezierCurveTo(x - cw + sway * 0.3, y0 + l * 0.4, x + sway - cw * 0.3, y0 + l * 0.7, x + sway, y0 + l); g.bezierCurveTo(x + sway + cw * 0.2, y0 + l * 0.7, x + cw + sway * 0.3, y0 + l * 0.4, x + cw, yt); g.closePath(); }); g.fill(); }
}
export function drawShadowBust(g, mode = 'shut') {
  LW = 0.011; g.lineJoin = 'round'; g.lineCap = 'round';
  // shoulders: narrow, sloping, too high
  const body = g => { g.moveTo(1.36, 2.1); g.bezierCurveTo(1.2, 2.6, 0.7, 2.62, 0.42, 2.9); g.bezierCurveTo(0.2, 3.1, 0.12, 3.4, 0.08, 3.75); g.lineTo(2.92, 3.75); g.bezierCurveTo(2.88, 3.4, 2.8, 3.1, 2.58, 2.9); g.bezierCurveTo(2.3, 2.62, 1.8, 2.6, 1.64, 2.1); g.closePath(); };
  fillStroke(g, body, SH.body, LW * 1.2);
  clipTo(g, body, () => { bodyTex(g, [0, 2, 3, 2], 4); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(1.7, 2, 1.5, 2); strokeOnly(g, g => { g.moveTo(1.3, 2.3); g.bezierCurveTo(1.1, 2.62, 0.62, 2.66, 0.4, 2.95); g.bezierCurveTo(0.24, 3.15, 0.18, 3.4, 0.14, 3.75); }, LW * 2.4, SH.rim); });
  // head
  fillStroke(g, headPath, SH.body, LW * 1.3);
  clipTo(g, headPath, () => { bodyTex(g, [0.9, 0.2, 1.2, 2.2], 7); g.fillStyle = 'rgba(0,0,0,0.5)'; P(g, g => { g.moveTo(1.62, 0.2); g.bezierCurveTo(1.82, 0.9, 1.82, 1.6, 1.6, 2.4); g.lineTo(2.2, 2.4); g.lineTo(2.2, 0.2); g.closePath(); }); g.fill();
    strokeOnly(g, g => { g.moveTo(1.4, 0.26); g.bezierCurveTo(1.06, 0.35, 1.0, 0.9, 1.03, 1.4); g.bezierCurveTo(1.06, 1.9, 1.22, 2.22, 1.45, 2.3); }, LW * 2.6, SH.rim);
    if (mode === 'burn') { const R = rng(5); g.strokeStyle = 'rgba(255,150,50,0.85)'; g.lineWidth = LW * 1.2; for (let i = 0; i < 14; i++) { let x = 1.0 + R() * 1.0, y = 0.3 + R() * 2.0; P(g, g => { g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (R() - 0.5) * 0.18; y += (R() - 0.3) * 0.15; g.lineTo(x, y); } }); g.stroke(); } }
    const op = OPEN[mode] || OPEN.shut; MOUTHS.forEach(([x, y, w, a], i) => mouth(g, x, y, w, a, op[i], mode));
  });
  strokeOnly(g, headPath, LW * 1.3);
  // smoke curling off the top of the head
  smokeWispsUp(g, 1.5, 0.3, 0.7, 0.35, 11);
  if (mode === 'burn') { g.fillStyle = 'rgba(255,170,60,0.25)'; P(g, g => g.ellipse(1.5, 1.3, 0.75, 1.2, 0, 0, TAU)); g.fill(); }
}
function smokeWispsUp(g, x0, y0, w, h, seed) { const R = rng(seed); for (let i = 0; i < 7; i++) { const x = x0 + (R() - 0.5) * w, l = h * (0.5 + R() * 0.6), cw = 0.03 + R() * 0.04, sway = (R() - 0.5) * 0.3;
  const gr = g.createLinearGradient(0, y0, 0, y0 - l); gr.addColorStop(0, SH.body); gr.addColorStop(1, 'rgba(10,10,17,0)'); g.fillStyle = gr;
  P(g, g => { g.moveTo(x - cw, y0); g.quadraticCurveTo(x + sway, y0 - l * 0.6, x + sway * 1.4, y0 - l); g.quadraticCurveTo(x + sway + cw, y0 - l * 0.5, x + cw, y0); g.closePath(); }); g.fill(); } }
// ---- full figure on a 4 x 13 canvas: head top ~0.35, the smoke reaches the ground line at 12.75
export const SFW = 4, SFH = 13;
function finger(g, x, y, ang, len, w) { // long jointed finger, knuckle bumps
  g.save(); g.translate(x, y); g.rotate(ang);
  const f = g => { g.moveTo(-w, 0); g.lineTo(-w * 0.9, len * 0.33); g.lineTo(-w * 1.1, len * 0.38); g.lineTo(-w * 0.8, len * 0.66); g.lineTo(-w * 1.0, len * 0.7); g.lineTo(-w * 0.55, len * 0.97); g.quadraticCurveTo(0, len * 1.06, w * 0.55, len * 0.97); g.lineTo(w * 1.0, len * 0.7); g.lineTo(w * 0.8, len * 0.66); g.lineTo(w * 1.1, len * 0.38); g.lineTo(w * 0.9, len * 0.33); g.lineTo(w, 0); g.closePath(); };
  fillStroke(g, f, SH.body, LW * 0.8); strokeOnly(g, g => { g.moveTo(-w * 0.8, len * 0.05); g.lineTo(-w * 0.7, len * 0.9); }, LW * 1.2, SH.rim);
  fillStroke(g, g => g.ellipse(0, len * 0.93, w * 0.5, w * 0.7, 0, 0, TAU), '#2a2a34', LW * 0.4); // dull nail
  g.restore();
}
export function drawShadowHand(g, x, y, s, ang = 0, lw = 0.018) { // palm + five long fingers hanging down from wrist (x,y)
  const oL = LW; LW = lw; g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, 1);
  const palm = g => { g.moveTo(-0.1, 0); g.bezierCurveTo(-0.16, 0.1, -0.17, 0.25, -0.15, 0.36); g.lineTo(0.15, 0.36); g.bezierCurveTo(0.17, 0.25, 0.16, 0.1, 0.1, 0); g.closePath(); };
  [[-0.11, 0.32, 0.12, 0.62], [-0.04, 0.35, 0.03, 0.78], [0.04, 0.35, -0.02, 0.82], [0.11, 0.33, -0.08, 0.7]].forEach(([fx, fy, a, l]) => finger(g, fx, fy, a, l, 0.042));
  fillStroke(g, palm, SH.body, LW); clipTo(g, palm, () => bodyTex(g, [-0.2, 0, 0.4, 0.4], 3));
  finger(g, -0.13, 0.12, 0.55, 0.52, 0.045); // thumb
  g.restore(); LW = oL;
}
export function drawShadowFig(g, view = 'front', mode = 'shut') {
  LW = 0.018; g.lineJoin = 'round'; g.lineCap = 'round'; const X = d => 2 + d;
  const side = view === 'left' || view === 'right';
  g.save(); if (view === 'left') { g.translate(4, 0); g.scale(-1, 1); }
  // smoke skirt first (behind the arms)
  const wB = side ? 0.42 : 0.62;
  const robe = g => { g.moveTo(X(-0.36), 5.8); g.bezierCurveTo(X(-0.4), 7.2, X(-wB), 8.6, X(-wB - 0.1), 10.4); g.lineTo(X(wB + 0.1), 10.4); g.bezierCurveTo(X(wB), 8.6, X(0.4), 7.2, X(0.36), 5.8); g.closePath(); };
  g.save(); P(g, g => g.rect(-1, 0, 6, 9.5)); g.clip(); fillStroke(g, robe, SH.body, LW); clipTo(g, robe, () => bodyTex(g, [X(-1), 5.6, 2, 4.8], 21)); g.restore();
  clipTo(g, robe, () => { const gr = g.createLinearGradient(0, 9.45, 0, 10.4); gr.addColorStop(0, 'rgba(20,22,36,1)'); gr.addColorStop(1, 'rgba(20,22,36,0)'); g.fillStyle = gr; g.fillRect(X(-1.5), 9.45, 3, 1.0); });
  smokeWisps(g, X(0), 9.7, (wB + 0.1) * 2.1, 3.0, 31, 18, LW);
  // torso: long, thin, ribs pressing through the dark
  const tw = side ? 0.32 : 0.62;
  const tor = g => { g.moveTo(X(-0.1), 2.55); g.bezierCurveTo(X(-0.3), 2.9, X(-tw - 0.15), 2.95, X(-tw - 0.2), 3.2); g.bezierCurveTo(X(-tw - 0.1), 4.2, X(-0.42), 5.0, X(-0.36), 6.0); g.lineTo(X(0.36), 6.0); g.bezierCurveTo(X(0.42), 5.0, X(tw + 0.1), 4.2, X(tw + 0.2), 3.2); g.bezierCurveTo(X(tw + 0.15), 2.95, X(0.3), 2.9, X(0.1), 2.55); g.closePath(); };
  fillStroke(g, tor, SH.body, LW);
  clipTo(g, tor, () => { bodyTex(g, [X(-1), 2.4, 2, 3.8], 13); if (!side && view !== 'back') for (let i = 0; i < 5; i++) for (const s of [-1, 1]) strokeOnly(g, g => { const y = 3.6 + i * 0.22; g.moveTo(X(s * 0.05), y); g.quadraticCurveTo(X(s * 0.3), y - 0.06, X(s * 0.5), y + 0.12); }, LW * 0.6, 'rgba(110,125,170,0.35)');
    if (view === 'back') { strokeOnly(g, g => { g.moveTo(X(0), 2.7); g.lineTo(X(0), 5.9); }, LW * 0.8, 'rgba(110,125,170,0.35)'); for (let i = 0; i < 9; i++) strokeOnly(g, g => { g.moveTo(X(-0.04), 2.9 + i * 0.33); g.lineTo(X(0.04), 2.9 + i * 0.33); }, LW * 1.2, 'rgba(110,125,170,0.35)'); }
    strokeOnly(g, g => { g.moveTo(X(-tw - 0.16), 3.25); g.bezierCurveTo(X(-tw - 0.06), 4.2, X(-0.38), 5.0, X(-0.32), 6.0); }, LW * 2.2, SH.rim); });
  // neck + head
  const neck = g => { g.moveTo(X(-0.15), 2.0); g.quadraticCurveTo(X(-0.08), 2.4, X(-0.16), 2.8); g.lineTo(X(0.16), 2.8); g.quadraticCurveTo(X(0.08), 2.4, X(0.15), 2.0); g.closePath(); }; fillStroke(g, neck, SH.body, LW); clipTo(g, neck, () => bodyTex(g, [X(-0.3), 2, 0.6, 0.9], 2));
  g.save(); g.translate(X(0), 2.1); g.rotate(side ? 0 : 0.09); g.translate(-X(0), -2.1); g.translate(X(0) - 1.5 * 0.92, 0.18); g.scale(0.92, 0.92);
  if (side) { const hp = g => { g.moveTo(1.6, 0.22); g.bezierCurveTo(2.0, 0.3, 2.06, 0.9, 2.02, 1.4); g.bezierCurveTo(2.0, 1.9, 1.86, 2.3, 1.58, 2.34); g.bezierCurveTo(1.3, 2.3, 1.08, 1.95, 1.04, 1.4); g.bezierCurveTo(1.0, 0.8, 1.2, 0.2, 1.6, 0.22); g.closePath(); };
    fillStroke(g, hp, SH.body, LW * 1.2); clipTo(g, hp, () => { bodyTex(g, [1, 0.2, 1.1, 2.2], 8); const op = OPEN[mode] || OPEN.shut; mouth(g, 1.94, 1.62, 0.12, -1.2, op[0] * 0.8, mode); mouth(g, 1.92, 0.95, 0.07, -1.1, op[1], mode); mouth(g, 1.7, 1.25, 0.08, 0.2, op[3], mode); strokeOnly(g, g => { g.moveTo(1.5, 0.3); g.bezierCurveTo(1.15, 0.4, 1.06, 1.0, 1.08, 1.4); }, LW * 2.4, SH.rim); });
    strokeOnly(g, hp, LW * 1.2); }
  else if (view === 'back') { fillStroke(g, headPath, SH.body, LW * 1.2); clipTo(g, headPath, () => { bodyTex(g, [0.9, 0.2, 1.2, 2.2], 9); strokeOnly(g, g => { g.moveTo(1.4, 0.26); g.bezierCurveTo(1.06, 0.35, 1.0, 0.9, 1.03, 1.4); }, LW * 2.4, SH.rim); }); strokeOnly(g, headPath, LW * 1.2); }
  else { fillStroke(g, headPath, SH.body, LW * 1.2); clipTo(g, headPath, () => { bodyTex(g, [0.9, 0.2, 1.2, 2.2], 7); g.fillStyle = 'rgba(0,0,0,0.45)'; P(g, g => { g.moveTo(1.62, 0.2); g.bezierCurveTo(1.82, 0.9, 1.82, 1.6, 1.6, 2.4); g.lineTo(2.2, 2.4); g.lineTo(2.2, 0.2); g.closePath(); }); g.fill();
      strokeOnly(g, g => { g.moveTo(1.4, 0.26); g.bezierCurveTo(1.06, 0.35, 1.0, 0.9, 1.03, 1.4); g.bezierCurveTo(1.06, 1.9, 1.22, 2.22, 1.45, 2.3); }, LW * 2.4, SH.rim);
      const op = OPEN[mode] || OPEN.shut; const oL = LW; LW = 0.014; MOUTHS.forEach(([x, y, w, a], i) => mouth(g, x, y, w, a, op[i], mode)); LW = oL; });
    strokeOnly(g, headPath, LW * 1.2); }
  smokeWispsUp(g, 1.5, 0.3, 0.7, 0.4, 11);
  g.restore();
  // arms: far too long, elbows low, hands hanging below the knees with long fingers
  const armsS = side ? [0] : [-1, 1];
  for (const s of armsS) { const sx = v => X(s * v + (side ? 0.05 : 0));
    const up = g => { g.moveTo(sx(side ? -0.1 : 0.62), 2.95); g.bezierCurveTo(sx(side ? 0.15 : 0.95), 2.95, sx(side ? 0.2 : 0.98), 3.3, sx(side ? 0.18 : 0.96), 3.7); g.lineTo(sx(side ? 0.16 : 0.92), 6.0); g.lineTo(sx(side ? -0.04 : 0.78), 6.0); g.lineTo(sx(side ? -0.08 : 0.74), 3.6); g.closePath(); };
    fillStroke(g, up, SH.body, LW); clipTo(g, up, () => bodyTex(g, [X(-2), 2.8, 4, 3.4], 40 + s));
    if (!side) fillStroke(g, g => g.ellipse(sx(0.85), 6.05, 0.11, 0.13, 0, 0, TAU), SH.body, LW); // knobby elbow
    else strokeOnly(g, g => { g.moveTo(sx(0.16), 3.4); g.lineTo(sx(0.15), 6.0); }, LW * 1.6, SH.rim);
    const lo = g => { g.moveTo(sx(side ? 0.16 : 0.95), 6.05); g.lineTo(sx(side ? 0.12 : 0.91), 8.9); g.lineTo(sx(side ? 0.01 : 0.8), 8.9); g.lineTo(sx(side ? -0.04 : 0.75), 6.05); g.closePath(); };
    fillStroke(g, lo, SH.body, LW); clipTo(g, lo, () => { bodyTex(g, [X(-2), 6, 4, 3], 50 + s); strokeOnly(g, g => { g.moveTo(sx(side ? -0.01 : 0.79), 6.1); g.lineTo(sx(side ? 0.02 : 0.81), 8.85); }, LW * 1.6, SH.rim); });
    drawShadowHand(g, sx(side ? 0.065 : 0.855), 8.85, s || 1, 0, LW);
  }
  g.restore();
}
