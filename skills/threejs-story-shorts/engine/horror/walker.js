// Side-view full-body walker (facing right) in the same ink + flat shade + horizontal hatching look as the busts.
// Jointed rig: hip -> thighs -> shins -> feet, hip -> torso -> head, torso -> upper arm -> forearm (fist) -> lantern.
import * as THREE from 'three';
import { TAU, rng } from './lib.js';
import { K, LW, fillStroke, strokeOnly, clipTo, hatch } from './bust.js';
import * as S from './sets.js';

const PPU = 520;
const C = {
  skin: '#b07a52', skinS: '#8e5c3a', skinD: '#6a3f26', hatch: 'rgba(70,35,15,0.38)',
  hair: '#1e1814', hairHi: 'rgba(255,255,255,0.2)', cloth: '#e6e0d4', clothS: '#b9b2a4', clothD: '#8f887c',
  pyj: '#d8d2c6', pyjS: '#aaa396', shawl: '#2e2e34', sole: '#3a2a1e', strap: '#6a4428',
};
const P = (g, f) => { g.beginPath(); f(g); };
const part = (w, h, px, py, draw, o) => S.layer(w, h, PPU, draw, px, py, o);

// ---------- head (profile, facing right). pivot = neck base ----------
function drawHead(g, e) {
  const head = g => {
    g.moveTo(0.27, 0.76);
    g.bezierCurveTo(0.27, 0.64, 0.24, 0.57, 0.2, 0.5);
    g.bezierCurveTo(0.08, 0.38, 0.1, 0.08, 0.34, 0.05);
    g.bezierCurveTo(0.48, 0.03, 0.56, 0.12, 0.56, 0.22);
    g.quadraticCurveTo(0.565, 0.26, 0.553, 0.283);
    g.quadraticCurveTo(0.58, 0.33, 0.625, 0.388);
    g.quadraticCurveTo(0.632, 0.413, 0.6, 0.418);
    g.quadraticCurveTo(0.583, 0.422, 0.576, 0.43);
    g.quadraticCurveTo(0.587, 0.448, 0.581, 0.463);
    g.lineTo(0.566, 0.47);
    g.quadraticCurveTo(0.581, 0.48, 0.576, 0.5);
    g.quadraticCurveTo(0.56, 0.513, 0.565, 0.532);
    g.quadraticCurveTo(0.572, 0.575, 0.522, 0.585);
    g.quadraticCurveTo(0.475, 0.592, 0.452, 0.602);
    g.quadraticCurveTo(0.448, 0.68, 0.462, 0.76);
    g.closePath();
  };
  fillStroke(g, head, C.skin, LW * 1.1);
  clipTo(g, head, () => {
    // shadow behind the jaw line + neck, with horizontal hatching
    const sh = g => { g.moveTo(0.15, 0.36); g.lineTo(0.33, 0.44); g.quadraticCurveTo(0.42, 0.53, 0.52, 0.585); g.lineTo(0.46, 0.8); g.lineTo(0.15, 0.8); g.closePath(); };
    g.fillStyle = C.skinS; P(g, sh); g.fill();
    clipTo(g, sh, () => hatch(g, [0.15, 0.42, 0.4, 0.38], { angle: Math.PI / 2, gap: 0.016, lw: 0.0035, col: C.hatch, seed: 4 }));
    // temple / cheek shading band
    clipTo(g, g => g.ellipse(0.43, 0.4, 0.06, 0.05, 0, 0, TAU), () => hatch(g, [0.36, 0.34, 0.14, 0.12], { angle: Math.PI / 2, gap: 0.014, lw: 0.003, col: C.hatch, seed: 7 }));
    // stubble on jaw + chin
    const R = rng(5); g.fillStyle = 'rgba(30,20,15,0.3)';
    for (let i = 0; i < 380; i++) { const x = 0.42 + R() * 0.16, y = 0.44 + R() * 0.15; if (y > 0.47 - (x - 0.42) * 0.2) g.fillRect(x, y, 0.004, 0.004); }
    // blush
    g.fillStyle = 'rgba(200,90,70,0.16)'; P(g, g => g.ellipse(0.5, 0.39, 0.04, 0.025, 0, 0, TAU)); g.fill();
  });
  strokeOnly(g, g => { g.moveTo(0.33, 0.44); g.quadraticCurveTo(0.42, 0.53, 0.51, 0.585); }, LW * 0.6, C.skinD);   // jaw
  strokeOnly(g, g => { g.moveTo(0.452, 0.63); g.quadraticCurveTo(0.443, 0.65, 0.452, 0.67); }, LW * 0.5, C.skinD); // adam's apple
  strokeOnly(g, g => { g.moveTo(0.556, 0.432); g.quadraticCurveTo(0.535, 0.455, 0.54, 0.485); }, LW * 0.5, C.skinD); // smile fold
  // hair: short crop with scalloped curls, sideburn, hair behind the ear
  const hair = g => {
    g.moveTo(0.21, 0.52);
    g.bezierCurveTo(0.055, 0.4, 0.065, 0.035, 0.34, 0.025);
    g.bezierCurveTo(0.455, 0.02, 0.525, 0.06, 0.525, 0.125);
    g.quadraticCurveTo(0.46, 0.13, 0.42, 0.17);
    g.quadraticCurveTo(0.39, 0.22, 0.386, 0.345);
    g.lineTo(0.362, 0.345);
    g.quadraticCurveTo(0.352, 0.275, 0.312, 0.272);
    g.quadraticCurveTo(0.262, 0.3, 0.252, 0.42);
    g.quadraticCurveTo(0.242, 0.48, 0.21, 0.52);
    g.closePath();
  };
  fillStroke(g, hair, C.hair, LW);
  clipTo(g, hair, () => {
    const R = rng(12);
    for (let row = 0; row < 10; row++) for (let x = 0.08 + (row % 2) * 0.02; x < 0.54; x += 0.04) {
      const y = 0.05 + row * 0.045 + (R() - 0.5) * 0.01;
      strokeOnly(g, g => { g.moveTo(x - 0.02, y); g.quadraticCurveTo(x, y - 0.02, x + 0.02, y); }, LW * 0.4, C.hairHi);
    }
    g.fillStyle = 'rgba(0,0,0,0.3)'; P(g, g => g.ellipse(0.2, 0.38, 0.1, 0.16, 0, 0, TAU)); g.fill();
  });
  { const R = rng(13); g.strokeStyle = C.hair; g.lineWidth = LW * 0.5; for (let i = 0; i < 14; i++) { const t = i / 13, x = 0.525 - t * 0.1, y = 0.125 + t * 0.045; P(g, g => { g.moveTo(x, y - 0.01); g.lineTo(x + 0.006, y + 0.012 + R() * 0.012); }); g.stroke(); } }
  // ear
  const ear = g => { g.moveTo(0.335, 0.3); g.bezierCurveTo(0.275, 0.27, 0.255, 0.42, 0.315, 0.435); g.quadraticCurveTo(0.34, 0.43, 0.345, 0.41); g.closePath(); };
  fillStroke(g, ear, C.skin, LW * 0.9);
  strokeOnly(g, g => { g.moveTo(0.33, 0.32); g.bezierCurveTo(0.29, 0.31, 0.285, 0.4, 0.32, 0.41); }, LW * 0.55, C.skinD);
  strokeOnly(g, g => { g.moveTo(0.322, 0.345); g.quadraticCurveTo(0.305, 0.37, 0.322, 0.39); }, LW * 0.45, C.skinD);
  // brow (hair strokes, worried = front end raised)
  { const R = rng(31); g.strokeStyle = C.hair; for (let k = 0; k < 16; k++) { const t = k / 15, x = 0.465 + t * 0.085, y = 0.243 - Math.sin(t * Math.PI) * 0.006 - t * e.brow * 0.012 + (R() - 0.5) * 0.004;
    g.lineWidth = LW * (0.45 + R() * 0.3); P(g, g => { g.moveTo(x - 0.004, y + 0.008); g.lineTo(x + 0.01, y - 0.008); }); g.stroke(); } }
  strokeOnly(g, g => { g.moveTo(0.5, 0.17); g.quadraticCurveTo(0.525, 0.165, 0.545, 0.172); g.moveTo(0.505, 0.195); g.quadraticCurveTo(0.53, 0.19, 0.55, 0.198); }, LW * 0.4, C.skinD);
  // eye (profile almond), crease, lids
  const eye = g => { g.moveTo(0.478, 0.288); g.quadraticCurveTo(0.505, 0.266, 0.538, 0.279); g.lineTo(0.53, 0.302); g.quadraticCurveTo(0.5, 0.306, 0.478, 0.288); g.closePath(); };
  if (e.closed) strokeOnly(g, g => { g.moveTo(0.48, 0.29); g.quadraticCurveTo(0.51, 0.3, 0.535, 0.29); }, LW * 1.4);
  else {
    fillStroke(g, eye, '#f3ede4', 0);
    clipTo(g, eye, () => { g.fillStyle = '#4a2a14'; P(g, g => g.ellipse(0.523, 0.288, 0.011, 0.015, 0, 0, TAU)); g.fill(); g.fillStyle = '#120a06'; P(g, g => g.ellipse(0.526, 0.288, 0.005, 0.008, 0, 0, TAU)); g.fill();
      g.fillStyle = '#fff'; P(g, g => g.arc(0.52, 0.283, 0.003, 0, TAU)); g.fill(); g.fillStyle = 'rgba(60,30,20,0.3)'; g.fillRect(0.47, 0.26, 0.08, 0.014); });
    strokeOnly(g, g => { g.moveTo(0.476, 0.29); g.quadraticCurveTo(0.505, 0.264, 0.541, 0.277); }, LW * 1.5);
    strokeOnly(g, g => { g.moveTo(0.53, 0.303); g.quadraticCurveTo(0.5, 0.308, 0.481, 0.293); }, LW * 0.45);
    strokeOnly(g, g => { g.moveTo(0.538, 0.278); g.lineTo(0.548, 0.272); }, LW * 0.7);
  }
  strokeOnly(g, g => { g.moveTo(0.478, 0.272); g.quadraticCurveTo(0.505, 0.252, 0.535, 0.262); }, LW * 0.5, C.skinD);
  strokeOnly(g, g => { g.moveTo(0.485, 0.318); g.quadraticCurveTo(0.505, 0.325, 0.525, 0.318); }, LW * 0.4, C.skinD);
  // nose wing + nostril, nose bridge shade
  strokeOnly(g, g => { g.moveTo(0.603, 0.402); g.bezierCurveTo(0.585, 0.388, 0.57, 0.405, 0.582, 0.421); }, LW * 0.75);
  g.fillStyle = 'rgba(40,15,10,0.8)'; P(g, g => g.ellipse(0.594, 0.418, 0.008, 0.004, 0.2, 0, TAU)); g.fill();
  g.fillStyle = 'rgba(255,240,225,0.25)'; P(g, g => g.ellipse(0.607, 0.382, 0.008, 0.012, -0.5, 0, TAU)); g.fill();
  // mouth: lip colour + worried down-turned line
  fillStroke(g, g => { g.moveTo(0.581, 0.463); g.lineTo(0.566, 0.47); g.quadraticCurveTo(0.581, 0.48, 0.576, 0.5); g.quadraticCurveTo(0.56, 0.49, 0.552, 0.477); g.closePath(); }, '#7a4434', 0);
  strokeOnly(g, g => { g.moveTo(0.568, 0.471); g.quadraticCurveTo(0.55, 0.474, 0.538, 0.483); }, LW * 0.8);
  // mustache (strand texture, drooping)
  const mu = g => { g.moveTo(0.588, 0.433); g.quadraticCurveTo(0.603, 0.452, 0.587, 0.47); g.quadraticCurveTo(0.56, 0.468, 0.532, 0.49); g.quadraticCurveTo(0.534, 0.452, 0.588, 0.433); g.closePath(); };
  fillStroke(g, mu, C.hair, LW * 0.5);
  clipTo(g, mu, () => { const R = rng(77); for (let i = 0; i < 26; i++) { const x = 0.535 + R() * 0.06; strokeOnly(g, g => { g.moveTo(x + 0.01, 0.435); g.lineTo(x - 0.008, 0.49); }, LW * 0.3, R() < 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.4)'); } });
  // sweat drop on the temple
  if (e.sweat) { strokeOnly(g, g => { g.moveTo(0.45, 0.16); g.lineTo(0.45, 0.2); }, LW * 0.4, 'rgba(230,240,250,0.6)');
    fillStroke(g, g => { g.moveTo(0.45, 0.2); g.quadraticCurveTo(0.462, 0.222, 0.45, 0.232); g.quadraticCurveTo(0.438, 0.222, 0.45, 0.2); }, 'rgba(230,240,250,0.9)', LW * 0.3, 'rgba(60,70,80,0.8)'); }
}

// ---------- torso: long kurta + shawl. pivot = hip ----------
function drawTorso(g) {
  const kurta = g => {
    g.moveTo(0.33, 0.06); g.quadraticCurveTo(0.42, 0.03, 0.54, 0.07);
    g.bezierCurveTo(0.66, 0.12, 0.7, 0.3, 0.68, 0.5);
    g.bezierCurveTo(0.67, 0.75, 0.7, 1.0, 0.76, 1.33);
    g.quadraticCurveTo(0.45, 1.37, 0.1, 1.31);
    g.bezierCurveTo(0.14, 1.0, 0.16, 0.8, 0.17, 0.55);
    g.bezierCurveTo(0.17, 0.3, 0.22, 0.1, 0.33, 0.06); g.closePath();
  };
  fillStroke(g, kurta, C.cloth, LW * 1.2);
  clipTo(g, kurta, () => {
    const sh = g => { g.moveTo(0.0, 0.0); g.lineTo(0.34, 0.0); g.bezierCurveTo(0.3, 0.4, 0.3, 0.9, 0.34, 1.4); g.lineTo(0.0, 1.4); g.closePath(); };
    g.fillStyle = C.clothS; P(g, sh); g.fill();
    clipTo(g, sh, () => hatch(g, [0.05, 0.6, 0.3, 0.8], { angle: Math.PI / 2, gap: 0.016, lw: 0.003, col: 'rgba(0,0,0,0.16)', seed: 3 }));
    for (const [x0, y0, x1, y1] of [[0.5, 0.88, 0.53, 1.33], [0.36, 0.85, 0.32, 1.3], [0.62, 0.95, 0.67, 1.33], [0.58, 0.5, 0.6, 0.8]])
      strokeOnly(g, g => { g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + 0.02, (y0 + y1) / 2, x1, y1); }, LW * 0.5, 'rgba(60,50,40,0.45)');
    strokeOnly(g, g => { g.moveTo(0.43, 1.05); g.lineTo(0.43, 1.36); }, LW * 0.6, 'rgba(40,30,20,0.6)'); // side slit
    // placket + buttons
    strokeOnly(g, g => { g.moveTo(0.555, 0.08); g.quadraticCurveTo(0.62, 0.2, 0.64, 0.38); }, LW * 0.5, 'rgba(60,50,40,0.5)');
    for (const [x, y] of [[0.6, 0.17], [0.625, 0.25], [0.638, 0.33]]) fillStroke(g, g => g.arc(x, y, 0.011, 0, TAU), '#d8d0c0', LW * 0.4);
    // hem shadow band
    g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, 1.26, 1, 0.1);
  });
  // stand collar
  fillStroke(g, g => { g.moveTo(0.33, 0.06); g.quadraticCurveTo(0.43, 0.02, 0.54, 0.07); g.lineTo(0.545, 0.105); g.quadraticCurveTo(0.43, 0.06, 0.335, 0.1); g.closePath(); }, C.clothS, LW * 0.7);
  // shawl: over the shoulders, long end down the back, short end down the chest
  const back = g => { g.moveTo(0.31, 0.06); g.quadraticCurveTo(0.45, 0.0, 0.58, 0.085); g.lineTo(0.5, 0.2); g.bezierCurveTo(0.38, 0.26, 0.3, 0.6, 0.27, 1.02); g.lineTo(0.13, 0.98); g.bezierCurveTo(0.15, 0.6, 0.18, 0.2, 0.31, 0.06); g.closePath(); };
  fillStroke(g, back, C.shawl, LW);
  clipTo(g, back, () => { for (let i = 0; i < 5; i++) strokeOnly(g, g => { g.moveTo(0.3 + i * 0.05, 0.08); g.bezierCurveTo(0.27 + i * 0.03, 0.4, 0.2 + i * 0.03, 0.7, 0.16 + i * 0.025, 1.0); }, LW * 0.4, 'rgba(255,255,255,0.12)'); });
  const front = g => { g.moveTo(0.555, 0.075); g.bezierCurveTo(0.66, 0.14, 0.685, 0.3, 0.675, 0.72); g.lineTo(0.585, 0.74); g.bezierCurveTo(0.59, 0.4, 0.57, 0.22, 0.5, 0.13); g.closePath(); };
  fillStroke(g, front, C.shawl, LW);
  clipTo(g, front, () => { for (let i = 0; i < 3; i++) strokeOnly(g, g => { g.moveTo(0.54 + i * 0.03, 0.12); g.quadraticCurveTo(0.6 + i * 0.025, 0.4, 0.6 + i * 0.025, 0.73); }, LW * 0.4, 'rgba(255,255,255,0.12)'); });
  // fringe
  for (let i = 0; i < 7; i++) { strokeOnly(g, g => { const x = 0.135 + i * 0.02, y = 0.98 + i * 0.006; g.moveTo(x, y); g.lineTo(x - 0.004, y + 0.04); }, LW * 0.45, C.shawl);
    if (i < 5) strokeOnly(g, g => { const x = 0.59 + i * 0.02, y = 0.74 - i * 0.004; g.moveTo(x, y); g.lineTo(x + 0.002, y + 0.04); }, LW * 0.45, C.shawl); }
}

// ---------- limbs ----------
function drawUpperArm(g) {
  const a = g => { g.moveTo(0.05, 0.09); g.arc(0.15, 0.09, 0.1, Math.PI, 0); g.lineTo(0.25, 0.47); g.arc(0.15, 0.47, 0.1, 0, Math.PI); g.closePath(); }; // rounded at BOTH ends: the elbow is a circle shared with the forearm cap (no box corner)
  fillStroke(g, a, C.cloth, LW * 1.1);
  clipTo(g, a, () => { g.fillStyle = C.clothS; g.fillRect(0, 0, 0.1, 0.6); hatch(g, [0.0, 0.2, 0.1, 0.35], { angle: Math.PI / 2, gap: 0.016, lw: 0.003, col: 'rgba(0,0,0,0.15)' });
    for (const y of [0.25, 0.36]) strokeOnly(g, g => { g.moveTo(0.1, y); g.quadraticCurveTo(0.16, y + 0.03, 0.22, y - 0.01); }, LW * 0.45, 'rgba(60,50,40,0.45)'); });
}
function drawForearm(g) {
  g.translate(0, 0.1); // room above y=0 so the round elbow cap is not clipped by the canvas edge
  // loose kurta sleeve with a ROUNDED elbow (no box corner at the joint) and fold creases
  const sl = g => { g.moveTo(0.05, 0.03); g.arc(0.15, 0.03, 0.1, Math.PI, 0); g.bezierCurveTo(0.25, 0.12, 0.24, 0.22, 0.232, 0.29); g.lineTo(0.068, 0.29); g.bezierCurveTo(0.06, 0.2, 0.05, 0.12, 0.05, 0.03); g.closePath(); };
  fillStroke(g, sl, C.cloth, LW * 1.1);
  clipTo(g, sl, () => { g.fillStyle = C.clothS; g.fillRect(0, -0.1, 0.1, 0.5); hatch(g, [0.0, 0.0, 0.1, 0.3], { angle: Math.PI / 2, gap: 0.016, lw: 0.003, col: 'rgba(0,0,0,0.15)' });
    for (const [y, d] of [[0.07, 0.03], [0.14, -0.02], [0.21, 0.025]]) strokeOnly(g, g => { g.moveTo(0.1, y); g.quadraticCurveTo(0.16, y + d, 0.225, y - 0.01); }, LW * 0.45, 'rgba(60,50,40,0.45)'); });
  // cuff + wrist
  // closed fist gripping the lantern bail: ONE rounded silhouette (fingers never stick out as stubs), scalloped finger edge on the palm side (-x), finger creases, thumb over the index finger
  const fist = g => { g.moveTo(0.1, 0.3); g.lineTo(0.2, 0.3); g.bezierCurveTo(0.205, 0.33, 0.205, 0.345, 0.205, 0.355); g.bezierCurveTo(0.235, 0.385, 0.24, 0.44, 0.222, 0.478); g.quadraticCurveTo(0.17, 0.5, 0.1, 0.482);
    for (let i = 3; i >= 0; i--) { const y = 0.37 + i * 0.028; g.quadraticCurveTo(0.068, y + 0.026, 0.074, y + 0.012); g.quadraticCurveTo(0.076, y, 0.09, y); } g.bezierCurveTo(0.095, 0.345, 0.098, 0.33, 0.1, 0.3); g.closePath(); }; // the hand grows out of the wrist (no separate wrist block)
  fillStroke(g, fist, C.skin, LW * 1.1);
  clipTo(g, fist, () => { g.fillStyle = C.skinS; P(g, g => { g.moveTo(0.06, 0.35); g.lineTo(0.12, 0.35); g.bezierCurveTo(0.135, 0.4, 0.135, 0.45, 0.12, 0.5); g.lineTo(0.06, 0.5); g.closePath(); }); g.fill(); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0.2, 0.34, 0.06, 0.16); });
  for (let i = 1; i < 4; i++) strokeOnly(g, g => { const y = 0.37 + i * 0.028; g.moveTo(0.078, y); g.quadraticCurveTo(0.1, y + 0.004, 0.118, y - 0.002); }, LW * 0.5, C.skinD); // gaps between curled fingers
  strokeOnly(g, g => { g.moveTo(0.122, 0.362); g.bezierCurveTo(0.138, 0.4, 0.138, 0.45, 0.124, 0.488); }, LW * 0.5, C.skinD); // knuckle ridge
  const th = g => { g.moveTo(0.205, 0.362); g.bezierCurveTo(0.175, 0.385, 0.145, 0.398, 0.112, 0.402); g.quadraticCurveTo(0.098, 0.41, 0.108, 0.422); g.quadraticCurveTo(0.16, 0.425, 0.21, 0.405); g.closePath(); };
  fillStroke(g, th, C.skin, LW * 0.6);
  fillStroke(g, g => g.ellipse(0.116, 0.411, 0.011, 0.007, -0.15, 0, TAU), '#e8d4c4', LW * 0.4); // thumbnail
  fillStroke(g, g => { g.moveTo(0.066, 0.27); g.lineTo(0.234, 0.27); g.lineTo(0.228, 0.322); g.quadraticCurveTo(0.15, 0.335, 0.072, 0.322); g.closePath(); }, C.clothS, LW * 0.8); // cuff over the wrist
}
function drawThigh(g) {
  const t = g => { g.moveTo(0.035, 0.02); g.lineTo(0.305, 0.02); g.quadraticCurveTo(0.29, 0.3, 0.26, 0.56); g.lineTo(0.08, 0.56); g.quadraticCurveTo(0.05, 0.3, 0.035, 0.02); g.closePath(); };
  fillStroke(g, t, C.pyj, LW * 1.1);
  clipTo(g, t, () => { g.fillStyle = C.pyjS; g.fillRect(0, 0, 0.1, 0.7); strokeOnly(g, g => { g.moveTo(0.2, 0.15); g.quadraticCurveTo(0.17, 0.35, 0.19, 0.52); }, LW * 0.45, 'rgba(60,50,40,0.4)'); });
}
function drawShin(g) {
  const s = g => { g.moveTo(0.06, 0.0); g.lineTo(0.24, 0.0); g.lineTo(0.225, 0.37); g.lineTo(0.245, 0.415); g.lineTo(0.06, 0.415); g.lineTo(0.08, 0.37); g.closePath(); };
  fillStroke(g, g => { g.moveTo(0.1, 0.4); g.lineTo(0.2, 0.4); g.lineTo(0.2, 0.5); g.lineTo(0.1, 0.5); g.closePath(); }, C.skin, LW);
  fillStroke(g, s, C.pyj, LW * 1.1);
  clipTo(g, s, () => { g.fillStyle = C.pyjS; g.fillRect(0, 0, 0.1, 0.5); for (const y of [0.3, 0.36]) strokeOnly(g, g => { g.moveTo(0.08, y); g.quadraticCurveTo(0.15, y + 0.02, 0.23, y - 0.005); }, LW * 0.45, 'rgba(60,50,40,0.4)'); });
}
function drawFoot(g) {
  fillStroke(g, g => g.roundRect(0.03, 0.112, 0.37, 0.034, 0.012), C.sole, LW);
  const f = g => { g.moveTo(0.06, 0.0); g.lineTo(0.175, 0.0); g.quadraticCurveTo(0.2, 0.06, 0.31, 0.075); g.quadraticCurveTo(0.385, 0.085, 0.38, 0.115); g.lineTo(0.05, 0.115); g.quadraticCurveTo(0.03, 0.06, 0.06, 0.0); g.closePath(); };
  fillStroke(g, f, C.skin, LW);
  clipTo(g, f, () => { g.fillStyle = C.skinS; g.fillRect(0.0, 0.085, 0.4, 0.04); });
  strokeOnly(g, g => { g.moveTo(0.16, 0.02); g.quadraticCurveTo(0.22, 0.05, 0.27, 0.112); }, 0.026, C.strap);
  strokeOnly(g, g => { g.moveTo(0.33, 0.085); g.lineTo(0.335, 0.11); g.moveTo(0.355, 0.09); g.lineTo(0.358, 0.112); }, LW * 0.4, C.skinD);
  strokeOnly(g, g => { g.moveTo(0.075, 0.03); g.quadraticCurveTo(0.09, 0.05, 0.08, 0.07); }, LW * 0.4, C.skinD); // ankle bone
}

const textures = {};
function mkHead(e, key) { return part(0.7, 0.8, 0.36, 0.74, g => drawHead(g, e)); }

export function walker(opt = {}) {
  const saveC = { ...C }; Object.assign(C, opt.colors || {});
  const g0 = new THREE.Group();
  const order = [];
  const ro = (o, n) => { o.traverse(m => { if (m.isMesh) m.renderOrder = n; }); return o; };
  const DARK = '#9a9aa4';
  const leg = (far) => {
    const o = far ? { color: DARK } : {};
    const thigh = new THREE.Group(), shin = new THREE.Group(), foot = new THREE.Group();
    thigh.add(part(0.34, 0.62, 0.17, 0.04, drawThigh, o)); shin.add(part(0.3, 0.52, 0.15, 0.03, drawShin, o)); foot.add(part(0.42, 0.16, 0.12, 0.03, drawFoot, o));
    shin.position.y = -0.5; foot.position.y = -0.44; foot.scale.setScalar(0.78); thigh.add(shin); shin.add(foot);
    ro(thigh, far ? 2 : 3); return { thigh, shin, foot };
  };
  const arm = (far) => {
    const o = far ? { color: DARK } : {};
    const up = new THREE.Group(), fore = new THREE.Group();
    up.add(part(0.3, 0.6, 0.15, 0.06, drawUpperArm, o)); fore.add(part(0.3, 0.6, 0.15, 0.14, drawForearm, o)); // canvases tall enough for both round elbow ends
    fore.position.y = -0.41; up.add(fore); ro(up, far ? 1 : 7); ro(fore, far ? 1.1 : 7.1); return { up, fore }; // forearm always over the upper arm -> one clean round elbow
  };
  // soft contact shadow under the feet (no depth test so the ground plane doesn't cut it)
  const shadow = part(1.4, 0.2, 0.7, 0.1, g => { const gr = g.createRadialGradient(0.7, 0.1, 0.02, 0.7, 0.1, 0.65); gr.addColorStop(0, 'rgba(0,0,0,0.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.save(); g.translate(0.7, 0.1); g.scale(1, 0.15); g.translate(-0.7, -0.1); g.beginPath(); g.arc(0.7, 0.1, 0.65, 0, TAU); g.fill(); g.restore(); });
  shadow.traverse(m => { if (m.isMesh) { m.renderOrder = 0.5; m.material.depthTest = false; } }); shadow.position.set(0.1, 0.035, -0.05); g0.add(shadow);
  const hip = new THREE.Group(); hip.position.y = 1.0; g0.add(hip);
  const LB = leg(true), LF = leg(false); LB.thigh.position.x = -0.03; LF.thigh.position.x = 0.03; hip.add(LB.thigh, LF.thigh);
  const torso = new THREE.Group(); torso.add(part(0.9, 1.45, 0.42, 0.78, drawTorso)); ro(torso, 5); hip.add(torso);
  const head = new THREE.Group(); const hOpen = mkHead({ brow: 1, sweat: true }), hBlink = mkHead({ brow: 1, sweat: true, closed: true });
  head.add(hOpen, hBlink); ro(head, 4); head.position.set(0.035, 0.645, 0); head.scale.setScalar(0.92); torso.add(head);
  const AB = arm(true), AF = arm(false); AB.up.position.set(-0.04, 0.63, 0); AF.up.position.set(0.0, 0.63, 0); torso.add(AB.up, AF.up);
  // lantern hangs from the near fist (pivot = top of the bail)
  const lant = S.lanternSprite(true, false, true); lant.scale.setScalar(0.5); ro(lant, 6.5); // drawn UNDER the arm so the fist covers the bail top = it is gripped
  lant.position.set(0, -0.38, 0); AF.fore.add(lant);
  const glow = S.glowPlane(3.2, '#ff9a40', 0.6); ro(glow, 9); glow.children[0].material.depthTest = false; g0.add(glow); // no depth test: the ground must not cut the glow into a hard line
  const v = new THREE.Vector3();
  Object.assign(C, saveC);
  return { g0, hip, torso, head, lant, glow,
  stand() { // relaxed standing pose: legs straight, arms down
    for (const L of [LF, LB]) { L.thigh.rotation.z = 0; L.shin.rotation.z = -0.04; L.foot.rotation.z = 0.04; }
    LF.thigh.position.x = 0.06; LB.thigh.position.x = -0.06; hip.position.y = 1.0; torso.rotation.z = -0.02;
    AF.up.rotation.z = 0.06; AF.fore.rotation.z = 0.12; AB.up.rotation.z = -0.04; AB.fore.rotation.z = 0.1; hOpen.visible = true; hBlink.visible = false;
  },
  update(t) {
    const p = t * 1.6 * TAU;
    const legPose = (L, ph) => { const sw = Math.sin(ph); L.thigh.rotation.z = 0.34 * sw; L.shin.rotation.z = -0.08 - 0.6 * Math.max(0, Math.sin(ph + 1.9)); L.foot.rotation.z = -(L.thigh.rotation.z + L.shin.rotation.z) * 0.85 + 0.12 * Math.max(0, -Math.cos(ph)); };
    legPose(LF, p); legPose(LB, p + Math.PI);
    hip.position.y = 1.0 + 0.025 * Math.abs(Math.cos(p));
    torso.rotation.z = -0.05 + 0.01 * Math.sin(p * 2);
    head.rotation.z = 0.04 + 0.015 * Math.sin(p * 2 + 0.6);
    const blink = ((t + 0.7) % 3.3) < 0.12; hOpen.visible = !blink; hBlink.visible = blink;
    AB.up.rotation.z = -0.3 * Math.sin(p); AB.fore.rotation.z = 0.3 + 0.12 * Math.max(0, -Math.sin(p));
    AF.up.rotation.z = 0.32 + 0.04 * Math.sin(p); AF.fore.rotation.z = 1.05 + 0.03 * Math.sin(p + 0.5);
    const armAng = torso.rotation.z + AF.up.rotation.z + AF.fore.rotation.z;
    lant.rotation.z = -armAng + 0.1 * Math.sin(p + 1.2);
    g0.updateMatrixWorld(true); lant.getWorldPosition(v); g0.worldToLocal(v);
    glow.position.set(v.x, v.y - 0.26, 0.3); glow.children[0].material.opacity = 0.5 + 0.08 * Math.sin(t * 17);
  } };
}
