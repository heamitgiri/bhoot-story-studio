// Full-body turnaround figures (front / side / back) in the same ink + cel-shade + hatch look as the busts.
// FRONT re-uses the approved bust for head + chest (so the face/clothes never drift), and continues the body below it.
// SIDE + BACK are drawn new from the same colours, jewellery and headwear.
import { drawBustLayer, fillStroke, strokeOnly, clipTo, hatch as hatchRaw, K, setLW, braid, ribbonBow, CHILD_K, CHILD_AY, checkCloth } from './bust.js';
import { TAU, rng } from './lib.js';

export const FW = 4.0, FH = 11.5; const X0 = 2.0; // canvas units; head centre x
const SEAM = 3.72;                                  // bust is clipped here, the body continues below
let L = 0.018;                                      // body ink width at full-body scale
const P = (g, f) => { g.beginPath(); f(g); };
const fs = (g, f, fill, lw = L) => fillStroke(g, f, fill, lw);
const so = (g, f, lw = L, ink = K) => strokeOnly(g, f, lw, ink);
const X = d => X0 + d;
const hatch = (g, box, o) => clipTo(g, gg => gg.rect(...box), () => hatchRaw(g, box, o));
function fillNoStroke(g, f, fill) { P(g, f); g.fillStyle = fill; g.fill(); }
// stroke a closed shape but leave out its top edge band (used where a shape continues a bust shape)
function strokeExceptTop(g, f, y0 = SEAM - 0.045, y1 = SEAM + 0.005, lw = L) { g.save(); P(g, g => { g.rect(-1, -1, FW + 2, FH + 2); g.rect(-1, y0, FW + 2, y1 - y0); }); g.clip('evenodd'); so(g, f, lw); g.restore(); }

// ---------------- costumes ----------------
export const FIG = {
  raju:   { kind: 'man', top: 'vest', legs: 'trousers', trouser: '#3e4452', trouserS: '#2a2f3a', shoe: '#5a3a24', shoeS: '#3c2616' },
  vikram: { kind: 'man', top: 'sherwani', legs: 'churidar', churi: '#f2ead8', churiS: '#cfc4a8', shoe: '#d8aa4a', shoeS: '#a87e2a' },
  pooja:  { kind: 'woman', bottom: 'lehenga', bangle: 'chooda', mehendi: true, payal: true },
  kamla:  { kind: 'woman', bottom: 'saree', bangle: 'glass' },
  shanti: { kind: 'woman', bottom: 'saree', bangle: 'old', payal: true },
  meena:  { kind: 'woman', bottom: 'salwar', bangle: 'glass' },
  maa:    { kind: 'woman', bottom: 'saree', bangle: 'red' },
  dadi:   { kind: 'woman', bottom: 'saree' },
  bansi:  { kind: 'man', top: 'shirt', legs: 'trousers', foot: 'chappal', trouser: '#4a4038', trouserS: '#342c26', shoe: '#3a2a1e', shoeS: '#2a1e14' },
  chhotu: { kind: 'man', child: true, niker: '#a8915e', nikerS: '#86723f' },
};
FIG.chhotuFake = FIG.chhotu;
FIG.ramu = { kind: 'man', top: 'shirt', plain: true, legs: 'trousers', trouser: '#e2dccc', trouserS: '#bfb7a4', foot: 'chappal', churi: '#e2dccc', churiS: '#bfb7a4', shoe: '#3a2a1e', shoeS: '#2a1e14' };
FIG.bittu = { kind: 'man', child: true, niker: '#4a4a58', nikerS: '#34343e' };
const figOf = c => FIG[c.fig || c.name] || FIG[c.name.replace(/Veil|Young/, '')];
const dark = (c) => 'rgba(0,0,0,0.25)';

// ---------------- hands ----------------
// relaxed hanging hand seen from the front/back: palm towards the thigh, thumb forward. s = +1 viewer-right hand.
function hand(g, c, x, y, s, F, thumbFront = true) {
  // relaxed hanging hand seen from the front: the thumb side faces us, fingers curl gently towards the body.
  // u = outward (away from the body) offset, y = down from the wrist
  const U = (u, v) => [x + s * u, y + v];
  const sk = s > 0 ? c.skinShade : c.skin, sk2 = s > 0 ? c.skinDeep : c.skinShade;
  const path = pts => g => { g.moveTo(...U(...pts[0])); for (let i = 1; i < pts.length; i += 3) g.bezierCurveTo(...U(...pts[i]), ...U(...pts[i + 1]), ...U(...pts[i + 2])); g.closePath(); };
  // back fingers (middle, ring, little) as one curled mass behind
  const back = path([[0.11, 0], [0.14, 0.12], [0.15, 0.3], [0.13, 0.46], [0.11, 0.58], [0.06, 0.66], [0.01, 0.64], [-0.03, 0.62], [-0.05, 0.5], [-0.05, 0.36], [-0.06, 0.22], [-0.09, 0.08], [-0.1, 0]]);
  fs(g, back, sk);
  clipTo(g, back, () => { g.fillStyle = 'rgba(0,0,0,0.13)'; P(g, g => { g.moveTo(...U(0.06, 0)); g.lineTo(...U(0.3, 0)); g.lineTo(...U(0.3, 0.8)); g.lineTo(...U(0.04, 0.8)); g.closePath(); }); g.fill();
    for (const u of [0.035, 0.085]) so(g, g => { g.moveTo(...U(u, 0.44)); g.quadraticCurveTo(...U(u + 0.01, 0.53), ...U(u - 0.005, 0.62)); }, L * 0.55, c.skinDeep);
    if (F.mehendi) { g.fillStyle = 'rgba(120,30,20,0.6)'; for (let i = 0; i < 10; i++) { P(g, g => g.arc(...U(0.06 + Math.cos(i * 0.63) * 0.04, 0.2 + Math.sin(i * 0.63) * 0.05), 0.008, 0, TAU)); g.fill(); } } });
  if (!thumbFront) { so(g, g => { g.moveTo(...U(-0.07, 0.36)); g.quadraticCurveTo(...U(0.03, 0.4), ...U(0.13, 0.36)); }, L * 0.45, c.skinDeep); return; }
  // index finger in front, slightly curled
  const idx = path([[-0.04, 0.3], [-0.09, 0.34], [-0.11, 0.44], [-0.1, 0.52], [-0.09, 0.6], [-0.05, 0.65], [-0.01, 0.62], [0.01, 0.6], [0.0, 0.52], [-0.01, 0.45], [-0.01, 0.38], [0.0, 0.32], [-0.04, 0.3]]);
  fs(g, idx, s > 0 ? c.skinShade : c.skin);
  so(g, g => { g.moveTo(...U(-0.1, 0.47)); g.quadraticCurveTo(...U(-0.06, 0.49), ...U(-0.01, 0.47)); }, L * 0.4, c.skinDeep); // finger joint
  fs(g, path([[-0.065, 0.585], [-0.05, 0.575], [-0.02, 0.58], [-0.01, 0.6], [-0.02, 0.625], [-0.05, 0.63], [-0.065, 0.585]]), c.skin === sk ? '#e8c0a0' : 'rgba(255,220,200,0.5)', L * 0.3); // nail
  // thumb lying along the front, tip near the index knuckle
  const th = path([[-0.09, 0.04], [-0.15, 0.1], [-0.18, 0.22], [-0.16, 0.32], [-0.15, 0.38], [-0.12, 0.42], [-0.09, 0.4], [-0.07, 0.38], [-0.07, 0.3], [-0.06, 0.22], [-0.05, 0.14], [-0.03, 0.08], [-0.09, 0.04]]);
  fs(g, th, s > 0 ? c.skinShade : c.skin);
  so(g, g => { g.moveTo(...U(-0.155, 0.36)); g.quadraticCurveTo(...U(-0.12, 0.385), ...U(-0.09, 0.37)); }, L * 0.4, c.skinDeep);
  if (F.mehendi) { g.fillStyle = 'rgba(120,30,20,0.7)'; for (let i = 0; i < 3; i++) { P(g, g => g.arc(...U(-0.055, 0.4 + i * 0.06), 0.008, 0, TAU)); g.fill(); P(g, g => g.arc(...U(-0.115, 0.2 + i * 0.05), 0.008, 0, TAU)); g.fill(); } }
}
function bangles(g, c, x, y, w, F, s) { // stacked bangles on the wrist, y = wrist line (bangles sit just above the hand)
  if (!F.bangle) return;
  const sets = { chooda: ['#b0142a', '#f4efe2', '#b0142a', '#b0142a', '#f4efe2', '#b0142a', '#e6b040'], glass: ['#2e8a4a', '#e2b040', '#2e8a4a', '#2e8a4a'], red: ['#b0142a', '#e2b040', '#b0142a', '#b0142a'], old: ['#5e1a20', '#8a7a44', '#5e1a20', '#8a7a44'] }[F.bangle];
  const h = F.bangle === 'chooda' ? 0.055 : 0.04;
  sets.forEach((col, i) => { const yy = y - 0.02 - i * h; fs(g, g => g.ellipse(x, yy, w, h * 0.62, 0, 0, TAU), col, L * 0.6);
    if (s > 0) { g.fillStyle = 'rgba(0,0,0,0.22)'; P(g, g => g.ellipse(x + w * 0.45, yy, w * 0.55, h * 0.55, 0, 0, TAU)); g.fill(); } });
}

// ---------------- FRONT ----------------
function armFront(g, c, s, sleeve, sleeveS, cuffY, F, opts = {}) {
  // full arm (sleeve from the shoulder down to cuffY, then skin forearm/wrist to 6.05, then the hand)
  const sx = v => X(s * v);
  const top = 2.47; const clipTop = opts.top; if (clipTop) { g.save(); P(g, g => g.rect(-1, clipTop, FW + 2, FH)); g.clip(); }
  const arm = g => { g.moveTo(sx(0.9), top); g.bezierCurveTo(sx(1.0), top - 0.02, sx(1.1), 2.52, sx(1.16), 2.64); g.bezierCurveTo(sx(1.33), 2.9, sx(1.42), 3.4, sx(1.44), 3.9);
    g.bezierCurveTo(sx(1.46), 4.4, sx(1.45), 4.75, sx(1.42), 5.0); g.bezierCurveTo(sx(1.38), 5.5, sx(1.33), 5.8, sx(1.3), 6.05);
    g.lineTo(sx(1.06), 6.05); g.bezierCurveTo(sx(1.06), 5.6, sx(1.06), 5.2, sx(1.08), 4.75); g.bezierCurveTo(sx(1.06), 4.2, sx(1.02), 3.7, sx(1.0), 3.35);
    g.bezierCurveTo(sx(0.97), 3.0, sx(0.93), 2.7, sx(0.9), top); g.closePath(); };
  // skin first (whole arm), sleeve on top down to cuffY
  fs(g, arm, s > 0 ? c.skinShade : c.skin);
  if (sleeve) {
    clipTo(g, arm, () => { const sl = g => g.rect(X(-3), 0, 6, cuffY); fillNoStroke(g, sl, s > 0 ? (sleeveS || sleeve) : sleeve);
      if (opts.pattern) opts.pattern(g, s);
      g.fillStyle = 'rgba(0,0,0,0.1)'; P(g, g => { g.moveTo(sx(1.25), 2.6); g.quadraticCurveTo(sx(1.36), 4.0, sx(1.3), cuffY); g.lineTo(sx(1.6), cuffY); g.lineTo(sx(1.6), 2.6); g.closePath(); }); g.fill();
      so(g, g => { g.moveTo(X(-3), cuffY); g.lineTo(X(3), cuffY); }, L);
      if (opts.cuff) { fillNoStroke(g, g => g.rect(X(-3), cuffY - 0.12, 6, 0.12), opts.cuff); so(g, g => { g.moveTo(X(-3), cuffY - 0.12); g.lineTo(X(3), cuffY - 0.12); }, L * 0.7); }
      so(g, g => { g.moveTo(sx(1.1), 4.72); g.quadraticCurveTo(sx(1.25), 4.8, sx(1.38), 4.74); }, L * 0.6, 'rgba(0,0,0,0.35)'); // elbow fold
    });
    so(g, arm);
  }
  bangles(g, c, X(s * 1.18), 6.05, 0.15, F, s);
  hand(g, c, X(s * 1.18), 6.0, s, F, true);
  if (clipTop) g.restore();
}
function frontFigure(g, c, F, expr) {
  const isMan = F.kind === 'man';
  // ---- below-seam body first (so the bust's lower edge sits on top of it cleanly)
  if (isMan) {
    // legs
    if (F.legs === 'trousers') {
      for (const s of [-1, 1]) { const leg = g => { g.moveTo(X(s * 0.9), 5.3); g.bezierCurveTo(X(s * 0.92), 6.4, X(s * 0.84), 7.6, X(s * 0.76), 8.4); g.bezierCurveTo(X(s * 0.7), 9.3, X(s * 0.64), 10.2, X(s * 0.62), 10.8);
          g.lineTo(X(s * 0.2), 10.8); g.bezierCurveTo(X(s * 0.18), 10.0, X(s * 0.17), 9.0, X(s * 0.16), 8.4); g.bezierCurveTo(X(s * 0.12), 7.4, X(s * 0.06), 6.6, X(0), 6.15); g.lineTo(X(0), 5.3); g.closePath(); };
        fs(g, leg, s > 0 ? F.trouserS : F.trouser);
        clipTo(g, leg, () => { so(g, g => { g.moveTo(X(s * 0.47), 6.2); g.quadraticCurveTo(X(s * 0.46), 8.5, X(s * 0.41), 10.8); }, L * 0.5, 'rgba(255,255,255,0.18)');
          for (const [y, w] of [[8.3, 0.12], [10.3, 0.2], [10.55, 0.25]]) so(g, g => { g.moveTo(X(s * (0.45 - w)), y); g.quadraticCurveTo(X(s * 0.45), y + 0.06, X(s * (0.45 + w)), y - 0.02); }, L * 0.5, 'rgba(0,0,0,0.35)');
          if (s > 0) hatch(g, [X(0.5), 5.4, 0.5, 5.4], { angle: Math.PI / 2, gap: 0.05, lw: 0.008, col: 'rgba(0,0,0,0.18)' }); });
        // shoe
        const sh = g => { g.moveTo(X(s * 0.66), 10.72); g.bezierCurveTo(X(s * 0.72), 10.95, X(s * 0.68), 11.18, X(s * 0.42), 11.2); g.bezierCurveTo(X(s * 0.18), 11.2, X(s * 0.12), 11.0, X(s * 0.17), 10.72); g.closePath(); };
        fs(g, sh, s > 0 ? F.shoeS : F.shoe); clipTo(g, sh, () => { so(g, g => { g.moveTo(X(s * 0.2), 10.95); g.quadraticCurveTo(X(s * 0.42), 10.86, X(s * 0.64), 10.95); }, L * 0.5, 'rgba(0,0,0,0.5)'); g.fillStyle = 'rgba(255,255,255,0.2)'; P(g, g => g.ellipse(X(s * 0.36), 11.06, 0.08, 0.03, 0, 0, TAU)); g.fill(); });
        fs(g, g => g.rect(X(s * 0.68) - (s > 0 ? 0.53 : 0), 11.17, 0.53, 0.05), '#1e1610', L * 0.6);
      }
      so(g, g => { g.moveTo(X(0.02), 5.4); g.quadraticCurveTo(X(0.1), 5.8, X(0.02), 6.05); }, L * 0.6); // fly
    } else { // churidar + mojari, below the knee-length sherwani
      for (const s of [-1, 1]) { const leg = g => { g.moveTo(X(s * 0.62), 7.9); g.bezierCurveTo(X(s * 0.6), 8.8, X(s * 0.52), 9.8, X(s * 0.46), 10.8); g.lineTo(X(s * 0.2), 10.8); g.bezierCurveTo(X(s * 0.18), 9.8, X(s * 0.12), 8.8, X(s * 0.08), 7.9); g.closePath(); };
        fs(g, leg, s > 0 ? F.churiS : F.churi);
        clipTo(g, leg, () => { for (let i = 0; i < 8; i++) { const y = 9.9 + i * 0.11; so(g, g => { g.moveTo(X(s * 0.12), y); g.quadraticCurveTo(X(s * 0.33), y + 0.06, X(s * 0.55), y - 0.01); }, L * 0.5, 'rgba(90,70,40,0.6)'); } }); // churi gathers
        const sh = g => { g.moveTo(X(s * 0.5), 10.75); g.bezierCurveTo(X(s * 0.58), 10.95, X(s * 0.5), 11.15, X(s * 0.34), 11.2); g.bezierCurveTo(X(s * 0.18), 11.15, X(s * 0.12), 10.95, X(s * 0.17), 10.75); g.closePath(); };
        fs(g, sh, s > 0 ? F.shoeS : F.shoe); clipTo(g, sh, () => { g.fillStyle = '#b8141e'; for (let i = 0; i < 3; i++) { P(g, g => g.arc(X(s * (0.26 + i * 0.08)), 10.92, 0.022, 0, TAU)); g.fill(); } });
        fs(g, g => { g.moveTo(X(s * 0.3), 11.1); g.quadraticCurveTo(X(s * 0.34), 10.98, X(s * 0.38), 11.1); }, null, L * 0.6); // curled toe hint
      }
    }
  } else {
    // ---- woman: skirt (saree with pleats / lehenga with kalis), midriff, blouse hem
    const sk = c.skirt || c.odhni, bord = c.odhniBorder || '#e2a83a';
    const leh = F.bottom === 'lehenga';
    const hemW = leh ? 1.62 : 1.05;
    const skirt = g => { g.moveTo(X(-0.76), 4.5); g.lineTo(X(0.76), 4.5); g.bezierCurveTo(X(0.92), 5.0, X(1.0), 5.5, X(1.0), 5.9); g.bezierCurveTo(X(hemW * 0.95), 8, X(hemW), 10, X(hemW), 11.05);
      g.quadraticCurveTo(X(0), 11.18, X(-hemW), 11.05); g.bezierCurveTo(X(-hemW), 10, X(-hemW * 0.95), 8, X(-1.0), 5.9); g.bezierCurveTo(X(-1.0), 5.5, X(-0.92), 5.0, X(-0.76), 4.5); g.closePath(); };
    // feet peeking under the hem
    if (!leh) for (const s of [-1, 1]) { const ft = g => { g.moveTo(X(s * 0.12), 11.0); g.bezierCurveTo(X(s * 0.12), 11.22, X(s * 0.46), 11.24, X(s * 0.48), 11.02); g.closePath(); }; fs(g, ft, s > 0 ? c.skinShade : c.skin); so(g, g => { g.moveTo(X(s * 0.14), 11.16); g.quadraticCurveTo(X(s * 0.3), 11.24, X(s * 0.46), 11.12); }, L * 0.9, '#b8141e'); }
    fs(g, skirt, sk);
    clipTo(g, skirt, () => {
      if (leh) { // kalis (panels), booti, two gold bands
        for (let i = -6; i <= 6; i++) so(g, g => { g.moveTo(X(i * 0.12), 4.6); g.quadraticCurveTo(X(i * 0.2), 8, X(i * 0.27), 11.1); }, L * 0.5, 'rgba(60,0,10,0.45)');
        const R = rng(12); g.fillStyle = '#e6b040'; for (let i = 0; i < 140; i++) { const y = 5 + R() * 4.6, w = 0.76 + (y - 4.5) / 6.5 * (hemW - 0.76); const x = X((R() * 2 - 1) * w * 0.95); P(g, g => { g.moveTo(x, y - 0.035); g.lineTo(x + 0.025, y); g.lineTo(x, y + 0.035); g.lineTo(x - 0.025, y); g.closePath(); }); g.fill(); }
        for (const [y, h] of [[10.45, 0.62], [9.7, 0.14]]) { fs(g, g => g.rect(X(-2), y, 4, h), bord, L * 0.7); g.fillStyle = 'rgba(120,60,0,0.5)'; for (let x = -1.7; x < 1.7; x += 0.12) { P(g, g => g.arc(X(x), y + h / 2, h * 0.22, 0, TAU)); g.fill(); } }
      } else { // saree: pleat fan at front centre, border at hem and along the pleats
        for (let i = 0; i < 9; i++) { const x0 = -0.12 + i * 0.045, x1 = -0.5 + i * 0.13; so(g, g => { g.moveTo(X(x0), 4.55); g.bezierCurveTo(X(x0), 6.5, X(x1), 8.5, X(x1), 11.1); }, L * 0.6, 'rgba(0,0,0,0.4)'); }
        fs(g, g => { g.moveTo(X(-2), 10.82); g.lineTo(X(2), 10.82); g.lineTo(X(2), 11.3); g.lineTo(X(-2), 11.3); g.closePath(); }, bord, L * 0.7);
        
      }
      g.fillStyle = 'rgba(0,0,0,0.24)'; P(g, g => { g.moveTo(X(0.5), 4.4); g.bezierCurveTo(X(0.62), 6, X(hemW * 0.55), 9, X(hemW * 0.58), 11.3); g.lineTo(X(2), 11.3); g.lineTo(X(2), 4.4); g.closePath(); }); g.fill();
      hatch(g, [X(0.55), 4.6, 1.2, 6.5], { angle: Math.PI / 2, gap: 0.03, lw: 0.005, col: 'rgba(0,0,0,0.14)' });
    });
    if (F.payal && !leh) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) fs(g, g => g.arc(X(s * (0.16 + i * 0.055)), 11.0, 0.016, 0, TAU), '#d8d8d0', L * 0.3);
  }
  if (!isMan) for (const s of [-1, 1]) {
    // forearm comes out from under the drape: arm drawn from 4.3 down so its top is hidden by the drape
    const sx = v => X(s * v);
    const fa = g => { g.moveTo(sx(1.42), 4.3); g.bezierCurveTo(sx(1.44), 4.6, sx(1.42), 4.8, sx(1.4), 5.0); g.bezierCurveTo(sx(1.36), 5.5, sx(1.32), 5.8, sx(1.3), 6.05); g.lineTo(sx(1.06), 6.05);
      g.bezierCurveTo(sx(1.06), 5.6, sx(1.06), 5.2, sx(1.07), 4.75); g.lineTo(sx(1.06), 4.3); g.closePath(); };
    fs(g, fa, s > 0 ? c.skinShade : c.skin);
    clipTo(g, fa, () => { so(g, g => { g.moveTo(sx(1.1), 4.75); g.quadraticCurveTo(sx(1.22), 4.82, sx(1.36), 4.76); }, L * 0.5, c.skinDeep); });
    bangles(g, c, X(s * 1.18), 6.05, 0.15, F, s);
    hand(g, c, X(s * 1.18), 6.0, s, F, true);
  }
  // ---- Vikram's dupatta-side arm goes UNDER the dupatta: draw it before the bust
  if (isMan && F.top === 'sherwani') armFront(g, c, -1, c.cloth, c.clothShade, 5.92, F, { cuff: c.gold, top: 3.3 });
  // ---- the approved bust in full-body mode: its clothes run on down in ONE shape (no seam, no mismatched lines)
  g.save(); g.translate(X0 - 1.5, 0); drawBustLayer(g, { ...c, full: true }, expr); g.restore();
  if (isMan) {
    if (F.top === 'vest') { fs(g, g => g.rect(X(-0.9), 5.3, 1.8, 0.13), '#3a2616', L * 0.7); fs(g, g => g.rect(X(-0.07), 5.28, 0.14, 0.17), '#c8b070', L * 0.6); }
    // sleeves from the shoulder over the bust's shoulder area
    const check = (g) => { g.strokeStyle = 'rgba(40,60,90,0.35)'; g.lineWidth = 0.012; for (let x = X0 - 2; x < X0 + 2; x += 0.14) { P(g, g => { g.moveTo(x, 2.4); g.lineTo(x, 6); }); g.stroke(); } for (let y = 2.5; y < 6; y += 0.14) { P(g, g => { g.moveTo(X(-2), y); g.lineTo(X(2), y); }); g.stroke(); } };
    if (F.top === 'vest') for (const s of [-1, 1]) armFront(g, c, s, c.cloth, '#9fb4c6', 5.92, F, { pattern: check });
    else armFront(g, c, 1, c.cloth, c.clothShade, 5.92, F, { cuff: c.gold, pattern: () => { const R = rng(5); g.fillStyle = 'rgba(190,150,70,0.35)'; for (let i = 0; i < 40; i++) { const x = X(1.0 + R() * 0.5), y = 2.7 + R() * 3.2; P(g, g => { g.moveTo(x, y - 0.03); g.lineTo(x + 0.02, y); g.lineTo(x, y + 0.03); g.lineTo(x - 0.02, y); g.closePath(); }); g.fill(); } } });
  } else {
  }
}
// ---------------- SIDE (faces +x; mirrored for the other side) ----------------
function profileHead(g, c, F) {
  const head = g => { g.moveTo(X(0.2), 0.52); g.bezierCurveTo(X(0.44), 0.75, X(0.5), 1.0, X(0.47), 1.17); g.bezierCurveTo(X(0.45), 1.24, X(0.46), 1.3, X(0.5), 1.38);
    g.bezierCurveTo(X(0.56), 1.48, X(0.62), 1.58, X(0.62), 1.63); g.bezierCurveTo(X(0.62), 1.68, X(0.56), 1.7, X(0.5), 1.69); g.bezierCurveTo(X(0.49), 1.73, X(0.52), 1.77, X(0.52), 1.81);
    g.bezierCurveTo(X(0.5), 1.84, X(0.47), 1.85, X(0.48), 1.87); g.bezierCurveTo(X(0.51), 1.9, X(0.5), 1.95, X(0.46), 1.98); g.bezierCurveTo(X(0.43), 2.0, X(0.44), 2.04, X(0.47), 2.08);
    g.bezierCurveTo(X(0.47), 2.16, X(0.38), 2.2, X(0.26), 2.2); g.bezierCurveTo(X(0.18), 2.21, X(0.16), 2.3, X(0.17), 2.45); g.lineTo(X(0.2), 2.85); g.lineTo(X(-0.3), 2.85);
    g.bezierCurveTo(X(-0.3), 2.45, X(-0.35), 2.15, X(-0.45), 1.95); g.bezierCurveTo(X(-0.66), 1.7, X(-0.72), 1.1, X(-0.55), 0.75); g.bezierCurveTo(X(-0.38), 0.5, X(-0.05), 0.42, X(0.2), 0.52); g.closePath(); };
  fs(g, head, c.skin, L * 1.1);
  clipTo(g, head, () => {
    // neck + under-jaw shadow, back of head shade
    const jaw = g => { g.moveTo(X(-0.15), 1.62); g.bezierCurveTo(X(-0.05), 1.95, X(0.12), 2.12, X(0.3), 2.2); g.lineTo(X(0.3), 3); g.lineTo(X(-0.6), 3); g.lineTo(X(-0.6), 1.62); g.closePath(); };
    clipTo(g, jaw, () => { g.fillStyle = c.skinShade; g.fillRect(X(-0.6), 1.6, 1, 1.4); hatch(g, [X(-0.4), 2.0, 0.65, 0.9], { angle: Math.PI / 2, gap: 0.026, lw: 0.0045, col: c.hatch, seed: 5 }); });
    g.fillStyle = c.skinShade; P(g, g => { g.moveTo(X(-0.25), 0.4); g.bezierCurveTo(X(-0.3), 1.0, X(-0.3), 1.4, X(-0.2), 1.7); g.lineTo(X(-0.9), 1.7); g.lineTo(X(-0.9), 0.4); g.closePath(); }); g.fill();
    g.fillStyle = c.blush || 'rgba(200,90,70,0.16)'; P(g, g => g.ellipse(X(0.27), 1.58, 0.11, 0.07, 0, 0, TAU)); g.fill();
    if (c.stubble) { const R = rng(4); g.fillStyle = 'rgba(30,20,15,0.25)'; for (let i = 0; i < 500; i++) { const x = X(-0.05 + R() * 0.55), y = 1.65 + R() * 0.55; if (y > 1.6 + (x - X0) * 0.1) g.fillRect(x, y, 0.006, 0.006); } }
    if (c.age) { for (let i = 0; i < 3; i++) so(g, g => { g.moveTo(X(0.3), 0.86 + i * 0.05); g.quadraticCurveTo(X(0.4), 0.84 + i * 0.05, X(0.47), 0.88 + i * 0.05); }, L * 0.4, c.skinDeep);
      so(g, g => { g.moveTo(X(0.46), 1.66); g.quadraticCurveTo(X(0.36), 1.74, X(0.4), 1.86); }, L * 0.5, c.skinDeep); so(g, g => { g.moveTo(X(0.3), 1.4); g.quadraticCurveTo(X(0.37), 1.43, X(0.44), 1.4); }, L * 0.4, c.skinDeep); so(g, g => { g.moveTo(X(0.23), 1.3); g.lineTo(X(0.29), 1.27); g.moveTo(X(0.23), 1.34); g.lineTo(X(0.29), 1.33); }, L * 0.35, c.skinDeep); }
  });
  // ear
  const ear = g => { g.moveTo(X(-0.02), 1.2); g.bezierCurveTo(X(-0.2), 1.1, X(-0.26), 1.5, X(-0.06), 1.56); g.bezierCurveTo(X(-0.02), 1.5, X(0.0), 1.3, X(-0.02), 1.2); g.closePath(); };
  fs(g, ear, c.skin, L * 0.8); so(g, g => { g.moveTo(X(-0.06), 1.24); g.bezierCurveTo(X(-0.17), 1.22, X(-0.18), 1.44, X(-0.08), 1.48); }, L * 0.5, c.skinDeep);
  // eye, brow, lashes, nostril, lips, jaw line
  const eye = g => { g.moveTo(X(0.31), 1.32); g.quadraticCurveTo(X(0.4), 1.25, X(0.45), 1.31); g.quadraticCurveTo(X(0.41), 1.37, X(0.31), 1.32); g.closePath(); };
  fs(g, eye, '#f6efe4', L * 0.5); clipTo(g, eye, () => { g.fillStyle = c.iris || '#3a2414'; P(g, g => g.ellipse(X(0.41), 1.315, 0.028, 0.04, 0, 0, TAU)); g.fill(); g.fillStyle = '#100a08'; P(g, g => g.arc(X(0.42), 1.315, 0.014, 0, TAU)); g.fill(); });
  so(g, g => { g.moveTo(X(0.3), 1.31); g.quadraticCurveTo(X(0.4), 1.24, X(0.46), 1.3); }, L * 1.2);
  if (c.lashes || c.kohl) for (let i = 0; i < 3; i++) so(g, g => { g.moveTo(X(0.38 + i * 0.03), 1.27); g.lineTo(X(0.4 + i * 0.035), 1.235); }, L * 0.5);
  so(g, g => { g.moveTo(X(0.27), 1.18); g.quadraticCurveTo(X(0.38), 1.12, X(0.47), 1.16); }, (c.browT || 0.04) * 0.9, c.browCol || c.hairCol);
  so(g, g => { g.moveTo(X(0.47), 1.64); g.quadraticCurveTo(X(0.5), 1.6, X(0.55), 1.645); }, L * 0.6, c.skinDeep);
  fs(g, g => { g.moveTo(X(0.5), 1.78); g.lineTo(X(0.52), 1.81); g.bezierCurveTo(X(0.5), 1.84, X(0.47), 1.85, X(0.48), 1.87); g.bezierCurveTo(X(0.51), 1.9, X(0.5), 1.95, X(0.46), 1.98); g.quadraticCurveTo(X(0.42), 1.9, X(0.43), 1.86); g.closePath(); }, c.lip || '#8a4a3a', L * 0.4);
  so(g, g => { g.moveTo(X(0.43), 1.86); g.lineTo(X(0.48), 1.865); }, L * 0.6, c.lipD || '#5a2e22');
  if (c.mustache) fs(g, g => { g.moveTo(X(0.5), 1.71); g.quadraticCurveTo(X(0.56), 1.74, X(0.53), 1.8); g.quadraticCurveTo(X(0.46), 1.79, X(0.4), 1.82); g.quadraticCurveTo(X(0.44), 1.74, X(0.5), 1.71); g.closePath(); }, c.mustache, L * 0.5);
  if (c.mole) fs(g, g => g.arc(X(0.36), 1.95, 0.02, 0, TAU), '#2a1810', 0);
}
function profileHair(g, c, F, front) {
  if ((c.hair === 'male' && (!c.headCloth || c.gam)) || c.hair === 'plaits') {
    const h = g => { g.moveTo(X(0.36), 0.72); g.bezierCurveTo(X(0.3), 0.42, X(0.0), 0.33, X(-0.3), 0.4); g.bezierCurveTo(X(-0.66), 0.5, X(-0.76), 0.95, X(-0.72), 1.4); g.bezierCurveTo(X(-0.7), 1.7, X(-0.6), 1.85, X(-0.48), 1.92);
      g.lineTo(X(-0.4), 1.85); g.bezierCurveTo(X(-0.3), 1.65, X(-0.24), 1.45, X(-0.2), 1.22); g.lineTo(X(0.0), 1.18); g.lineTo(X(0.02), 1.36); g.lineTo(X(0.08), 1.36); g.bezierCurveTo(X(0.1), 1.1, X(0.2), 0.9, X(0.36), 0.72); g.closePath(); };
    fs(g, h, c.hairCol, L);
    clipTo(g, h, () => { if (c.hair === 'plaits') { for (let r = 0; r < 12; r++) so(g, g => { const y = 0.42 + r * 0.12; g.moveTo(X(0.4), y - 0.1); g.bezierCurveTo(X(0.1), y - 0.12, X(-0.4), y, X(-0.66), y + 0.25 + r * 0.03); }, L * 0.45, 'rgba(255,255,255,0.14)'); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X(-0.9), 0, 0.4, 2); return; } for (let r = 0; r < 9; r++) so(g, g => { const y = 0.48 + r * 0.16; g.moveTo(X(0.4), y); for (let k = 0; k < 14; k++) g.quadraticCurveTo(X(0.36 - k * 0.08), y - 0.04 + (k % 2) * 0.08 + k * 0.012, X(0.32 - k * 0.08), y + k * 0.015); }, L * 0.45, 'rgba(255,255,255,0.16)'); });
  }
  if (c.gam) { // gamchha in profile: low wrapped cap, knot + short tail behind the ear
    const tail = g => { g.moveTo(X(-0.52), 0.92); g.bezierCurveTo(X(-0.72), 1.05, X(-0.76), 1.35, X(-0.72), 1.6); g.lineTo(X(-0.58), 1.58); g.bezierCurveTo(X(-0.6), 1.35, X(-0.56), 1.1, X(-0.42), 1.0); g.closePath(); };
    fs(g, tail, c.gam); clipTo(g, tail, () => { checkCloth(g, X(-0.8), 0.7, 0.6, 0.9, c.gam, 0.8); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(X(-0.8), 0.7, 0.25, 0.9); }); so(g, tail);
    const m = g => { g.moveTo(X(0.47), 0.95); g.bezierCurveTo(X(0.5), 0.45, X(0.25), 0.17, X(-0.15), 0.15); g.bezierCurveTo(X(-0.6), 0.17, X(-0.8), 0.55, X(-0.74), 1.05); g.bezierCurveTo(X(-0.4), 1.0, X(0.1), 0.92, X(0.47), 0.95); g.closePath(); };
    fs(g, m, c.gam, L * 1.1); clipTo(g, m, () => { checkCloth(g, X(-0.9), 0.1, 1.5, 1.0, c.gam); for (let i = 0; i < 3; i++) { const y = 1.0 - i * 0.24, t = i % 2 ? 0.12 : -0.1; so(g, g => { g.moveTo(X(-0.9), y + t); g.quadraticCurveTo(X(0), y - 0.08, X(0.6), y - t); }, L * 0.9); }
      g.fillStyle = 'rgba(40,0,0,0.3)'; g.fillRect(X(-0.9), 0, 0.5, 1.2); }); so(g, m, L * 1.1);
    { const kn = g => g.ellipse(X(-0.5), 0.92, 0.11, 0.09, 0.3, 0, TAU); fs(g, kn, c.gam, L); clipTo(g, kn, () => checkCloth(g, X(-0.65), 0.8, 0.3, 0.25, c.gam, 0.6)); so(g, kn, L); }
  }
  if (c.headCloth && !c.gam) { // safa in profile: dome bigger at the back, diagonal wraps, kalgi at the front, tail down the back
    const tail = g => { g.moveTo(X(-0.62), 0.95); g.bezierCurveTo(X(-0.9), 1.4, X(-0.95), 2.2, X(-0.85), 3.1); g.lineTo(X(-0.62), 3.05); g.bezierCurveTo(X(-0.7), 2.3, X(-0.62), 1.5, X(-0.45), 1.05); g.closePath(); };
    fs(g, tail, c.safaS); clipTo(g, tail, () => { for (let i = 0; i < 3; i++) so(g, g => { g.moveTo(X(-0.55 - i * 0.07), 1.05); g.quadraticCurveTo(X(-0.85), 2.0, X(-0.7 - i * 0.05), 3.05); }, L * 0.5, 'rgba(0,0,0,0.3)'); });
    const m = g => { g.moveTo(X(0.5), 1.0); g.bezierCurveTo(X(0.62), 0.55, X(0.38), 0.08, X(-0.15), 0.05); g.bezierCurveTo(X(-0.7), 0.08, X(-0.88), 0.6, X(-0.72), 1.12); g.bezierCurveTo(X(-0.4), 1.05, X(0.1), 0.98, X(0.5), 1.0); g.closePath(); };
    fs(g, m, c.safaS, L * 1.1);
    clipTo(g, m, () => { for (let i = 0; i < 7; i++) { const y = 1.05 - i * 0.15, t = i % 2 ? 0.16 : -0.12; const b = g => { g.moveTo(X(-1), y + t); g.quadraticCurveTo(X(0), y - 0.08, X(0.8), y - t); g.lineTo(X(0.8), y - t - 0.18); g.quadraticCurveTo(X(0), y - 0.26, X(-1), y + t - 0.18); g.closePath(); };
        fs(g, b, i % 2 ? c.safa : c.safa2, L); clipTo(g, b, () => { const R = rng(40 + i); g.fillStyle = 'rgba(255,240,200,0.7)'; for (let k = 0; k < 22; k++) { P(g, g => g.arc(X(-0.8 + R() * 1.4), y - 0.25 + R() * 0.3, 0.009, 0, TAU)); g.fill(); } }); }
      g.fillStyle = 'rgba(40,0,0,0.3)'; P(g, g => { g.moveTo(X(-0.3), 0); g.bezierCurveTo(X(-0.45), 0.4, X(-0.45), 0.8, X(-0.4), 1.2); g.lineTo(X(-1), 1.2); g.lineTo(X(-1), 0); g.closePath(); }); g.fill(); });
    so(g, m, L * 1.1);
    so(g, g => { g.moveTo(X(0.38), 0.5); g.bezierCurveTo(X(0.42), 0.28, X(0.5), 0.1, X(0.58), -0.02); }, L * 0.9, c.gold);
    const R = rng(9); for (let i = 0; i < 24; i++) { const t = i / 23, x = X(0.4 + t * 0.2), y = 0.44 - t * 0.48, Ln = 0.06 + Math.sin(t * Math.PI) * 0.05; for (const sd of [-1, 1]) so(g, g => { g.moveTo(x, y); g.quadraticCurveTo(x + sd * Ln * 0.6, y - 0.02, x + sd * Ln, y + 0.03 + R() * 0.02); }, L * 0.4, i % 3 ? '#f4efe2' : '#d8d0c0'); }
    fs(g, g => g.ellipse(X(0.5), 0.6, 0.06, 0.1, 0, 0, TAU), c.gold, L * 0.7); fs(g, g => g.ellipse(X(0.51), 0.6, 0.03, 0.055, 0, 0, TAU), '#b8141e', L * 0.4);
  }
  if (c.hair === 'odhni') {
    const bord = c.odhniBorder || '#e2a83a';
    // hair strip in front of the ear (centre parting seen from the side), bun under the odhni at the back
    if (!c.veil) fs(g, g => { g.moveTo(X(0.42), 0.68); g.bezierCurveTo(X(0.34), 0.86, X(0.24), 1.0, X(0.12), 1.1); g.lineTo(X(-0.1), 1.15); g.lineTo(X(-0.2), 0.75); g.closePath(); }, c.hairCol, L * 0.8);
    if (c.veil) { // ghoonghat pulled forward over the face to the upper lip
      const v = g => { g.moveTo(X(0.42), 0.55); g.bezierCurveTo(X(0.66), 0.75, X(0.78), 1.1, X(0.76), 1.5); g.quadraticCurveTo(X(0.75), 1.68, X(0.7), 1.8); g.bezierCurveTo(X(0.4), 1.84, X(0.05), 1.95, X(-0.25), 2.35);
        g.bezierCurveTo(X(-0.4), 3.0, X(-0.5), 4.2, X(-0.58), 5.4); g.lineTo(X(-1.0), 5.2); g.bezierCurveTo(X(-1.0), 4.0, X(-0.95), 2.6, X(-0.95), 1.6); g.bezierCurveTo(X(-0.98), 0.9, X(-0.7), 0.35, X(-0.2), 0.25); g.bezierCurveTo(X(0.1), 0.25, X(0.3), 0.4, X(0.42), 0.55); g.closePath(); };
      g.save(); g.globalAlpha = 0.92; fs(g, v, c.odhni); g.restore();
      clipTo(g, v, () => { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X(-1.2), 0, 0.8, 7); for (let i = 0; i < 8; i++) so(g, g => { g.moveTo(X(0.3 - i * 0.14), 0.4); g.quadraticCurveTo(X(0.35 - i * 0.16), 1.2, X(0.2 - i * 0.2), 2.4); }, L * 0.5, 'rgba(0,0,0,0.3)'); });
      so(g, g => { g.moveTo(X(0.7), 1.8); g.bezierCurveTo(X(0.4), 1.84, X(0.05), 1.95, X(-0.25), 2.35); }, 0.05, bord);
      g.fillStyle = '#d8c890'; for (let i = 0; i < 12; i++) { const t = i / 11; P(g, g => g.arc(X(0.68 - t * 0.9), 1.84 + t * t * 0.4, 0.011, 0, TAU)); g.fill(); }
      return;
    }
    const o = g => { g.moveTo(X(0.42), 0.62); g.bezierCurveTo(X(0.3), 0.3, X(-0.3), 0.15, X(-0.66), 0.48); g.bezierCurveTo(X(-0.98), 0.85, X(-1.0), 1.5, X(-0.86), 2.0);
      g.bezierCurveTo(X(-0.9), 3.0, X(-0.95), 4.2, X(-1.0), 5.2); g.lineTo(X(-0.58), 5.4); g.bezierCurveTo(X(-0.5), 4.6, X(-0.42), 3.6, X(-0.36), 2.4);
      g.bezierCurveTo(X(-0.34), 2.0, X(-0.3), 1.6, X(-0.24), 1.28); g.bezierCurveTo(X(-0.1), 1.0, X(0.15), 0.8, X(0.42), 0.62); g.closePath(); };
    fs(g, o, c.odhni);
    clipTo(g, o, () => { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(X(-1.2), 0, 0.55, 7); hatch(g, [X(-1.1), 0.2, 0.7, 5.4], { angle: 0.15, gap: 0.035, col: 'rgba(0,0,0,0.18)' });
      so(g, g => { g.moveTo(X(0.4), 0.64); g.bezierCurveTo(X(0.13), 0.82, X(-0.1), 1.02, X(-0.22), 1.3); g.bezierCurveTo(X(-0.28), 1.6, X(-0.32), 2.0, X(-0.34), 2.4); g.bezierCurveTo(X(-0.4), 3.6, X(-0.48), 4.6, X(-0.58), 5.38); }, 0.05, bord); so(g, g => { g.moveTo(X(-1.0), 5.2); g.lineTo(X(-0.58), 5.4); }, 0.05, bord);
      const R = rng(3); g.fillStyle = '#fff3c8'; for (let i = 0; i < 30; i++) { const t = i / 29; P(g, g => g.arc(X(0.36 - t * 0.6), 0.68 + t * 0.62, 0.011, 0, TAU)); g.fill(); } });
    
  }
}
function profileJewels(g, c, F) {
  const gold = c.goldJ || '#e2b04a', gem = c.gem || '#c22a20';
  if (c.earrings) { fs(g, g => g.arc(X(-0.1), 1.58, 0.03, 0, TAU), gold, L * 0.5); fs(g, g => { g.moveTo(X(-0.17), 1.74); g.quadraticCurveTo(X(-0.1), 1.6, X(-0.03), 1.74); g.closePath(); }, gold, L * 0.5); for (let i = 0; i < 4; i++) fs(g, g => g.arc(X(-0.15 + i * 0.033), 1.77, 0.012, 0, TAU), '#f6efe0', L * 0.3); }
  if (c.nath && !c.veil) { so(g, g => g.arc(X(0.5), 1.78, 0.1, -1.4, 2.6), L * 1.3, gold); fs(g, g => g.arc(X(0.58), 1.84, 0.02, 0, TAU), gem, L * 0.4); so(g, g => { g.moveTo(X(0.44), 1.72); g.quadraticCurveTo(X(0.2), 1.55, X(-0.06), 1.5); }, L * 0.5, gold); }
  if (c.bigTikka && !c.veil) { fs(g, g => { g.moveTo(X(0.44), 0.78); g.quadraticCurveTo(X(0.52), 0.86, X(0.46), 0.98); g.quadraticCurveTo(X(0.4), 0.86, X(0.44), 0.78); }, gold, L * 0.5); }
  if (c.bindi && !c.veil) fs(g, g => g.ellipse(X(0.48), 1.07, 0.012, 0.025, 0, 0, TAU), '#b8201a', 0);
  if (c.glasses) { fs(g, g => g.roundRect(X(0.33), 1.21, 0.16, 0.2, 0.04), 'rgba(255,255,255,0.08)', L * 1.1); so(g, g => { g.moveTo(X(0.33), 1.27); g.lineTo(X(-0.06), 1.27); }, L * 1.1, '#1e1a18'); }
}
function sideFigure(g, c, F, expr) {
  const isMan = F.kind === 'man';
  const sk = c.skirt || c.odhni, bord = c.odhniBorder || '#e2a83a';
  // far leg / far arm hints behind, then body, then near arm
  if (isMan) {
    for (const far of [1, 0]) { const dx = far ? -0.14 : 0, col = F.legs === 'trousers' ? (far ? F.trouserS : F.trouser) : (far ? F.churiS : F.churi);
      const top = F.legs === 'trousers' ? 5.3 : 7.9;
      const leg = g => { g.moveTo(X(0.48 + dx), top); g.bezierCurveTo(X(0.47 + dx), 6.6, X(0.36 + dx), 7.6, X(0.32 + dx), 8.3); g.bezierCurveTo(X(0.28 + dx), 9.4, X(0.24 + dx), 10.2, X(0.2 + dx), 10.8);
        g.lineTo(X(-0.14 + dx), 10.8); g.bezierCurveTo(X(-0.2 + dx), 10.0, X(-0.36 + dx), 9.3, X(-0.32 + dx), 8.6); g.bezierCurveTo(X(-0.3 + dx), 7.8, X(-0.52 + dx), 6.6, X(-0.58 + dx), top); g.closePath(); };
      fs(g, leg, col);
      clipTo(g, leg, () => { if (F.legs === 'churidar') for (let i = 0; i < 8; i++) so(g, g => { g.moveTo(X(-0.3 + dx), 9.9 + i * 0.11); g.quadraticCurveTo(X(0.0 + dx), 9.95 + i * 0.11, X(0.3 + dx), 9.88 + i * 0.11); }, L * 0.5, 'rgba(90,70,40,0.6)');
        else { so(g, g => { g.moveTo(X(-0.2 + dx), 8.25); g.quadraticCurveTo(X(0.05 + dx), 8.35, X(0.3 + dx), 8.2); }, L * 0.5, 'rgba(0,0,0,0.35)'); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(X(-0.7 + dx), top, 0.4, 6); } });
      const shoe = F.legs === 'trousers'
        ? g => { g.moveTo(X(-0.18 + dx), 10.72); g.lineTo(X(-0.2 + dx), 11.18); g.lineTo(X(0.64 + dx), 11.18); g.bezierCurveTo(X(0.66 + dx), 11.0, X(0.5 + dx), 10.9, X(0.22 + dx), 10.72); g.closePath(); }
        : g => { g.moveTo(X(-0.16 + dx), 10.75); g.lineTo(X(-0.18 + dx), 11.16); g.lineTo(X(0.6 + dx), 11.16); g.quadraticCurveTo(X(0.78 + dx), 11.1, X(0.74 + dx), 10.95); g.quadraticCurveTo(X(0.6 + dx), 11.05, X(0.2 + dx), 10.82); g.closePath(); };
      if (F.foot === 'chappal') chappalSide(g, c, X(-0.18 + dx), X(0.6 + dx), 11.2, far);
      else { fs(g, shoe, far ? F.shoeS : F.shoe);
      if (F.legs === 'trousers') fs(g, g => g.rect(X(-0.2 + dx), 11.14, 0.86, 0.06), '#1e1610', L * 0.6); }
    }
    // torso
    if (F.top === 'shirt') {
      const sh = g => { g.moveTo(X(0.18), 2.42); g.bezierCurveTo(X(0.52), 2.9, X(0.66), 3.4, X(0.64), 3.9); g.bezierCurveTo(X(0.6), 4.5, X(0.56), 5.0, X(0.58), 5.5); g.lineTo(X(-0.62), 5.5); g.bezierCurveTo(X(-0.54), 4.6, X(-0.52), 3.8, X(-0.58), 3.2); g.bezierCurveTo(X(-0.5), 2.85, X(-0.4), 2.62, X(-0.3), 2.32); g.closePath(); };
      fs(g, sh, c.cloth); clipTo(g, sh, () => { g.fillStyle = c.clothShade; g.fillRect(X(-0.9), 2.2, 0.42, 3.4); so(g, g => { g.moveTo(X(-0.62), 5.38); g.lineTo(X(0.58), 5.38); }, L * 0.5, 'rgba(0,0,0,0.35)');
        if (!F.plain) { fs(g, g => g.rect(X(0.22), 2.95, 0.36, 0.5), c.cloth, L * 0.6); fs(g, g => { g.moveTo(X(0.2), 2.92); g.lineTo(X(0.6), 2.92); g.lineTo(X(0.6), 3.06); g.lineTo(X(0.2), 3.06); g.closePath(); }, c.cloth, L * 0.6); fs(g, g => g.roundRect(X(0.3), 2.78, 0.05, 0.24, 0.02), '#2a4aa0', L * 0.5); } });
      fs(g, g => { g.moveTo(X(0.18), 2.42); g.lineTo(X(0.46), 2.75); g.lineTo(X(0.06), 2.68); g.closePath(); }, c.cloth, L * 0.8); // collar point
      if (!F.plain) fs(g, g => { g.moveTo(X(-0.36), 2.36); g.quadraticCurveTo(X(-0.1), 2.4, X(0.1), 2.46); g.lineTo(X(0.08), 2.58); g.quadraticCurveTo(X(-0.12), 2.52, X(-0.36), 2.5); g.closePath(); }, c.clothShade, L * 0.7); // epaulette
    } else if (F.top === 'vest') {
      const sh = g => { g.moveTo(X(0.18), 2.42); g.bezierCurveTo(X(0.5), 2.9, X(0.62), 3.4, X(0.6), 3.9); g.bezierCurveTo(X(0.56), 4.5, X(0.5), 5.0, X(0.5), 5.35); g.lineTo(X(-0.58), 5.35); g.bezierCurveTo(X(-0.5), 4.6, X(-0.5), 3.8, X(-0.56), 3.2); g.bezierCurveTo(X(-0.5), 2.85, X(-0.4), 2.62, X(-0.3), 2.32); g.closePath(); };
      fs(g, sh, c.cloth);
      const v = g => { g.moveTo(X(0.32), 2.85); g.bezierCurveTo(X(0.55), 3.1, X(0.62), 3.5, X(0.6), 3.9); g.bezierCurveTo(X(0.56), 4.5, X(0.52), 5.0, X(0.52), 5.4); g.lineTo(X(-0.6), 5.4); g.bezierCurveTo(X(-0.52), 4.6, X(-0.52), 3.8, X(-0.58), 3.2); g.bezierCurveTo(X(-0.52), 2.95, X(-0.42), 2.82, X(-0.3), 2.78); g.closePath(); };
      fs(g, v, c.vest); clipTo(g, v, () => { g.fillStyle = c.vestS; g.fillRect(X(-0.8), 2.6, 0.4, 3); fs(g, g => g.rect(X(0.12), 4.4, 0.42, 0.6), c.vest, L * 0.7); fs(g, g => g.rect(X(0.1), 4.36, 0.46, 0.13), c.vest, L * 0.7); });
      // camera hanging in front of the chest on its strap
      so(g, g => { g.moveTo(X(0.08), 2.5); g.bezierCurveTo(X(0.3), 2.8, X(0.5), 3.1, X(0.62), 3.3); }, 0.05, '#1e1e22');
      fs(g, g => g.roundRect(X(0.56), 3.25, 0.24, 0.46, 0.05), '#26262a', L); fs(g, g => g.roundRect(X(0.8), 3.34, 0.15, 0.3, 0.04), '#121214', L * 0.8); fs(g, g => g.rect(X(0.6), 3.2, 0.12, 0.06), '#26262a', L * 0.6);
      fs(g, g => g.rect(X(-0.6), 5.24, 1.12, 0.14), '#3a2616', L * 0.7);
    } else {
      const sw = g => { g.moveTo(X(0.18), 2.42); g.bezierCurveTo(X(0.5), 2.9, X(0.64), 3.4, X(0.62), 3.9); g.bezierCurveTo(X(0.58), 4.5, X(0.52), 5.0, X(0.55), 5.5); g.bezierCurveTo(X(0.6), 6.6, X(0.64), 7.4, X(0.68), 8.0);
        g.lineTo(X(-0.72), 8.0); g.bezierCurveTo(X(-0.68), 7.2, X(-0.62), 6.2, X(-0.6), 5.5); g.bezierCurveTo(X(-0.52), 4.6, X(-0.52), 3.8, X(-0.56), 3.2); g.bezierCurveTo(X(-0.5), 2.85, X(-0.4), 2.62, X(-0.3), 2.32); g.closePath(); };
      fs(g, sw, c.cloth); clipTo(g, sw, () => { const R = rng(33); g.fillStyle = 'rgba(190,150,70,0.35)'; for (let i = 0; i < 70; i++) { const x = X(-0.7 + R() * 1.4), y = 2.8 + R() * 5.2; P(g, g => { g.moveTo(x, y - 0.03); g.lineTo(x + 0.02, y); g.lineTo(x, y + 0.03); g.lineTo(x - 0.02, y); g.closePath(); }); g.fill(); }
        g.fillStyle = c.clothShade; g.fillRect(X(-0.9), 2.6, 0.45, 5.5); fs(g, g => g.rect(X(-1), 7.86, 2, 0.14), c.gold, L * 0.6); so(g, g => { g.moveTo(X(0.58), 3.0); g.lineTo(X(0.58), 7.86); }, L * 0.6, c.gold); });
      fs(g, g => { g.moveTo(X(-0.32), 2.62); g.lineTo(X(0.2), 2.62); g.lineTo(X(0.22), 2.82); g.lineTo(X(-0.32), 2.84); g.closePath(); }, c.gold, L * 0.8); // band collar
      // mala seen from the side: hangs in front of the chest
      for (let i = 0; i <= 12; i++) { const t = i / 12, x = X(0.1 + t * 0.5 - t * t * 0.05), y = 2.8 + t * 1.0; fs(g, g => g.arc(x, y, 0.055, 0, TAU), i % 4 === 2 ? '#b0182a' : (i % 2 ? '#f0a020' : '#e88a14'), L * 0.5); }
      // dupatta over the far shoulder shows as a band down the back
      fs(g, g => { g.moveTo(X(-0.3), 2.78); g.bezierCurveTo(X(-0.6), 3.0, X(-0.66), 5.0, X(-0.7), 7.7); g.lineTo(X(-0.5), 7.7); g.bezierCurveTo(X(-0.46), 5.0, X(-0.4), 3.4, X(-0.12), 2.84); g.closePath(); }, c.dupatta, L);
    }
  } else {
    const leh = F.bottom === 'lehenga'; const fr = leh ? 1.2 : 0.66, bk = leh ? -1.25 : -0.62;
    const skirt = g => { g.moveTo(X(0.43), 4.55); g.bezierCurveTo(X(0.52), 5.0, X(0.58), 5.6, X(0.58), 6.0); g.bezierCurveTo(X(fr * 0.95), 8.0, X(fr), 10.0, X(fr), 11.05); g.quadraticCurveTo(X(0), 11.15, X(bk), 11.05);
      g.bezierCurveTo(X(bk), 10, X(bk * 0.95), 8, X(-0.62), 6.0); g.bezierCurveTo(X(-0.64), 5.4, X(-0.5), 4.9, X(-0.42), 4.55); g.closePath(); };
    if (!leh) { const ft = g => { g.moveTo(X(0.3), 10.98); g.bezierCurveTo(X(0.5), 10.98, X(0.8), 11.05, X(0.82), 11.17); g.lineTo(X(0.3), 11.2); g.closePath(); }; fs(g, ft, c.skin); so(g, g => { g.moveTo(X(0.32), 11.19); g.lineTo(X(0.8), 11.18); }, L * 0.9, '#b8141e'); }
    fs(g, skirt, sk);
    clipTo(g, skirt, () => { g.fillStyle = 'rgba(0,0,0,0.2)'; P(g, g => { g.moveTo(X(-0.2), 4.5); g.bezierCurveTo(X(-0.25), 7, X(bk * 0.5), 9, X(bk * 0.55), 11.2); g.lineTo(X(-2), 11.2); g.lineTo(X(-2), 4.5); g.closePath(); }); g.fill();
      if (leh) { for (let i = -5; i <= 5; i++) so(g, g => { g.moveTo(X(i * 0.08), 4.6); g.quadraticCurveTo(X(i * 0.15), 8, X(i * 0.22), 11.1); }, L * 0.5, 'rgba(60,0,10,0.45)');
        const R = rng(12); g.fillStyle = '#e6b040'; for (let i = 0; i < 90; i++) { const y = 5 + R() * 4.6; const x = X(-0.6 + R() * 1.4 * (0.6 + (y - 5) / 6)); P(g, g => { g.moveTo(x, y - 0.035); g.lineTo(x + 0.025, y); g.lineTo(x, y + 0.035); g.lineTo(x - 0.025, y); g.closePath(); }); g.fill(); }
        for (const [y, h] of [[10.45, 0.62], [9.7, 0.14]]) fs(g, g => g.rect(X(-2), y, 4, h), bord, L * 0.7); }
      else { for (let i = 0; i < 5; i++) so(g, g => { g.moveTo(X(0.3 - i * 0.02), 4.6); g.bezierCurveTo(X(0.35), 6.5, X(0.4 + i * 0.05), 8.5, X(0.4 + i * 0.06), 11.1); }, L * 0.6, 'rgba(0,0,0,0.4)'); fs(g, g => g.rect(X(-2), 10.82, 4, 0.5), bord, L * 0.7); }
      hatch(g, [X(-1.3), 4.6, 1.1, 6.5], { angle: Math.PI / 2, gap: 0.03, lw: 0.005, col: 'rgba(0,0,0,0.14)' }); });
    if (F.payal && !leh) for (let i = 0; i < 5; i++) fs(g, g => g.arc(X(0.25 + i * 0.05), 10.98, 0.016, 0, TAU), '#d8d8d0', L * 0.3);
    // torso: blouse, midriff, pallu band across the chest
    const tor = g => { g.moveTo(X(0.18), 2.42); g.bezierCurveTo(X(0.48), 2.9, X(0.62), 3.3, X(0.6), 3.7); g.bezierCurveTo(X(0.56), 4.0, X(0.42), 4.2, X(0.43), 4.6); g.lineTo(X(-0.43), 4.6); g.bezierCurveTo(X(-0.46), 4.0, X(-0.5), 3.5, X(-0.55), 3.2); g.bezierCurveTo(X(-0.5), 2.85, X(-0.4), 2.62, X(-0.3), 2.32); g.closePath(); };
    fs(g, tor, c.skin); clipTo(g, tor, () => { g.fillStyle = c.skinShade; g.fillRect(X(-0.7), 2.6, 0.45, 2); fillNoStroke(g, g => { g.moveTo(X(-1), 3.2); g.lineTo(X(1), 3.05); g.lineTo(X(1), 4.18); g.quadraticCurveTo(X(0), 4.22, X(-1), 4.18); g.closePath(); }, c.blouse); so(g, g => { g.moveTo(X(-1), 4.18); g.quadraticCurveTo(X(0), 4.22, X(1), 4.18); }, L * 0.8); so(g, g => { g.moveTo(X(-1), 3.2); g.lineTo(X(1), 3.05); }, L * 0.6);
      fillNoStroke(g, g => { g.moveTo(X(-0.15), 2.5); g.lineTo(X(0.28), 2.5); g.bezierCurveTo(X(0.7), 3.3, X(0.7), 3.9, X(0.45), 4.6); g.lineTo(X(0.0), 4.6); g.bezierCurveTo(X(0.25), 3.9, X(0.2), 3.3, X(-0.15), 2.5); g.closePath(); }, c.odhni);
      so(g, g => { g.moveTo(X(0.0), 4.6); g.bezierCurveTo(X(0.25), 3.9, X(0.2), 3.3, X(-0.15), 2.5); }, L * 0.8); so(g, g => { g.moveTo(X(0.04), 4.58); g.bezierCurveTo(X(0.28), 3.9, X(0.24), 3.3, X(-0.1), 2.52); }, 0.04, bord); });
    if (c.haar) { so(g, g => { g.moveTo(X(0.18), 2.6); g.quadraticCurveTo(X(0.42), 2.7, X(0.55), 3.1); }, L * 2, c.goldJ || '#e2b04a'); }
    if (c.mangalsutra) so(g, g => { g.moveTo(X(0.18), 2.6); g.quadraticCurveTo(X(0.42), 2.8, X(0.5), 3.15); }, L * 1.2, '#141414');
  }
  // head on top of the torso
  profileHead(g, c, F);
  if (c.veil) profileJewels(g, c, F); // under the ghoonghat
  profileHair(g, c, F);
  if (!c.veil) profileJewels(g, c, F);
  // near arm (hangs at the side, in front of the torso)
  const sleeve = isMan ? c.cloth : null;
  const arm = g => { g.moveTo(X(0.0), 2.45); g.bezierCurveTo(X(0.22), 2.47, X(0.3), 2.95, X(0.26), 3.3); g.bezierCurveTo(X(0.22), 3.9, X(0.16), 4.4, X(0.16), 4.75); g.bezierCurveTo(X(0.2), 5.3, X(0.26), 5.7, X(0.27), 6.05);
    g.lineTo(X(0.0), 6.08); g.bezierCurveTo(X(-0.04), 5.6, X(-0.14), 5.2, X(-0.2), 4.78); g.bezierCurveTo(X(-0.26), 4.2, X(-0.3), 3.6, X(-0.3), 3.1); g.bezierCurveTo(X(-0.3), 2.75, X(-0.18), 2.45, X(0.0), 2.45); g.closePath(); };
  fs(g, arm, c.skin);
  clipTo(g, arm, () => { if (sleeve && F.top === 'shirt') { fillNoStroke(g, g => g.rect(X(-1), 2, 2, 2.85), sleeve); fillNoStroke(g, g => g.rect(X(-1), 4.7, 2, 0.15), c.cuff); so(g, g => { g.moveTo(X(-1), 4.85); g.lineTo(X(1), 4.85); }, L); so(g, g => { g.moveTo(X(-1), 4.7); g.lineTo(X(1), 4.7); }, L * 0.6); }
    else if (sleeve) { fillNoStroke(g, g => g.rect(X(-1), 2, 2, 3.92), sleeve); if (F.top === 'vest') { g.strokeStyle = 'rgba(40,60,90,0.35)'; g.lineWidth = 0.012; for (let x = X0 - 1; x < X0 + 1; x += 0.14) { P(g, g => { g.moveTo(x, 2.6); g.lineTo(x, 6); }); g.stroke(); } for (let y = 2.7; y < 6; y += 0.14) { P(g, g => { g.moveTo(X(-1), y); g.lineTo(X(1), y); }); g.stroke(); } }
      else { fillNoStroke(g, g => g.rect(X(-1), 5.8, 2, 0.12), c.gold); } so(g, g => { g.moveTo(X(-1), 5.92); g.lineTo(X(1), 5.92); }, L); }
    else { fillNoStroke(g, g => g.rect(X(-1), 2, 2, 1.25), c.blouse); so(g, g => { g.moveTo(X(-1), 3.25); g.lineTo(X(1), 3.25); }, L * 0.8); }
    g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(X(-0.45), 2.6, 0.28, 3.5); so(g, g => { g.moveTo(X(-0.18), 4.72); g.quadraticCurveTo(X(0), 4.78, X(0.14), 4.72); }, L * 0.5, 'rgba(0,0,0,0.35)'); });
  so(g, arm);
  if (!isMan) { // odhni falls over the near shoulder too (covers the upper arm like in front view)
    const bord = c.odhniBorder || '#e2a83a';
    if (!c.veil) { const d = g => { g.moveTo(X(-0.34), 2.4); g.bezierCurveTo(X(0.0), 2.55, X(0.36), 2.7, X(0.38), 3.2); g.bezierCurveTo(X(0.4), 3.9, X(0.38), 4.5, X(0.34), 4.9); g.quadraticCurveTo(X(0.05), 5.1, X(-0.28), 5.0); g.bezierCurveTo(X(-0.34), 4.4, X(-0.36), 3.6, X(-0.36), 2.6); g.closePath(); };
      fs(g, d, c.odhni); clipTo(g, d, () => { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(X(-0.5), 2.3, 0.3, 3.4); hatch(g, [X(-0.4), 2.3, 0.85, 3.0], { angle: 0.2, gap: 0.035, col: 'rgba(0,0,0,0.16)' }); so(g, g => { g.moveTo(X(0.34), 4.88); g.quadraticCurveTo(X(0.05), 5.08, X(-0.28), 4.98); }, 0.045, bord); }); }
    else { const d = g => { g.moveTo(X(-0.3), 2.3); g.bezierCurveTo(X(0.1), 2.5, X(0.36), 2.7, X(0.38), 3.2); g.bezierCurveTo(X(0.4), 3.9, X(0.38), 4.5, X(0.34), 4.9); g.quadraticCurveTo(X(0.05), 5.1, X(-0.28), 5.0); g.bezierCurveTo(X(-0.34), 4.4, X(-0.36), 3.6, X(-0.36), 2.6); g.closePath(); };
      g.save(); g.globalAlpha = 0.95; fs(g, d, c.odhni); g.restore(); clipTo(g, d, () => so(g, g => { g.moveTo(X(0.34), 4.88); g.quadraticCurveTo(X(0.05), 5.08, X(-0.28), 4.98); }, 0.045, bord)); }
  }
  // hand seen from the side: back of hand outward, thumb in front
  const hx = X(0.13), hy = 6.02;
  if (F.bangle) for (let i = 0; i < 5; i++) fs(g, g => g.ellipse(hx, hy - 0.02 - i * 0.05, 0.15, 0.035, 0, 0, TAU), ['#b0142a', '#f4efe2', '#e6b040', '#2e8a4a', '#8a7a44'][({ chooda: [0, 1, 0, 1, 2], glass: [3, 2, 3, 3, 2], old: [4, 4, 4, 4, 4], red: [0, 2, 0, 0, 2] }[F.bangle])[i]], L * 0.5);
  // back of the hand faces us: fingers together and gently curled forward, only the thumb's edge shows at the front
  const hp = g => { g.moveTo(hx - 0.12, hy); g.lineTo(hx + 0.12, hy); g.bezierCurveTo(hx + 0.14, hy + 0.14, hx + 0.15, hy + 0.3, hx + 0.16, hy + 0.42);
    g.bezierCurveTo(hx + 0.17, hy + 0.54, hx + 0.13, hy + 0.64, hx + 0.06, hy + 0.65); g.bezierCurveTo(hx + 0.0, hy + 0.65, hx - 0.06, hy + 0.58, hx - 0.09, hy + 0.48);
    g.bezierCurveTo(hx - 0.12, hy + 0.36, hx - 0.14, hy + 0.18, hx - 0.12, hy); g.closePath(); };
  fs(g, hp, c.skin);
  clipTo(g, hp, () => { g.fillStyle = c.skinShade; g.fillRect(hx - 0.2, hy, 0.1, 0.7);
    so(g, g => { g.moveTo(hx - 0.1, hy + 0.34); g.quadraticCurveTo(hx + 0.02, hy + 0.38, hx + 0.15, hy + 0.33); }, L * 0.45, c.skinDeep); // knuckles
    for (const k of [-0.02, 0.04]) so(g, g => { g.moveTo(hx + k, hy + 0.42); g.quadraticCurveTo(hx + k + 0.02, hy + 0.52, hx + k + 0.04, hy + 0.62); }, L * 0.5, c.skinDeep);
    if (F.mehendi) { g.fillStyle = 'rgba(120,30,20,0.7)'; P(g, g => g.arc(hx, hy + 0.18, 0.04, 0, TAU)); g.fill(); } });
  const th = g => { g.moveTo(hx + 0.12, hy + 0.08); g.bezierCurveTo(hx + 0.18, hy + 0.16, hx + 0.2, hy + 0.3, hx + 0.17, hy + 0.38); g.bezierCurveTo(hx + 0.15, hy + 0.41, hx + 0.12, hy + 0.4, hx + 0.12, hy + 0.36); };
  fs(g, th, c.skin);
}

// ---------------- BACK ----------------
function backFigure(g, c, F) {
  const isMan = F.kind === 'man';
  const sk = c.skirt || c.odhni, bord = c.odhniBorder || '#e2a83a';
  // lower body
  if (isMan) {
    for (const s of [-1, 1]) {
      const col = F.legs === 'trousers' ? (s > 0 ? F.trouserS : F.trouser) : (s > 0 ? F.churiS : F.churi); const top = F.legs === 'trousers' ? 5.3 : 7.9;
      const leg = g => { g.moveTo(X(s * (F.legs === 'trousers' ? 0.9 : 0.62)), top); g.bezierCurveTo(X(s * 0.86), 6.6, X(s * 0.78), 7.6, X(s * 0.72), 8.4); g.bezierCurveTo(X(s * 0.7), 9.3, X(s * 0.64), 10.2, X(s * 0.6), 10.8); g.lineTo(X(s * 0.2), 10.8);
        g.bezierCurveTo(X(s * 0.18), 10.0, X(s * 0.17), 9.0, X(s * 0.16), 8.4); g.bezierCurveTo(X(s * 0.12), 7.4, X(s * 0.06), 6.6, X(0), 6.15); g.lineTo(X(0), top); g.closePath(); };
      fs(g, leg, col);
      clipTo(g, leg, () => { if (F.legs === 'trousers') { fs(g, g => g.rect(X(s * 0.25) - (s < 0 ? 0.38 : 0), 5.55, 0.38, 0.42), col, L * 0.6); so(g, g => { g.moveTo(X(s * 0.2), 8.4); g.quadraticCurveTo(X(s * 0.45), 8.5, X(s * 0.7), 8.38); }, L * 0.5, 'rgba(0,0,0,0.35)'); }
        else for (let i = 0; i < 8; i++) so(g, g => { g.moveTo(X(s * 0.12), 9.9 + i * 0.11); g.quadraticCurveTo(X(s * 0.35), 9.96 + i * 0.11, X(s * 0.6), 9.89 + i * 0.11); }, L * 0.5, 'rgba(90,70,40,0.6)'); });
      if (F.foot === 'chappal') { fs(g, g => g.ellipse(X(s * 0.4), 11.18, 0.2, 0.05, 0, 0, TAU), '#4a3426', L * 0.6); fs(g, g => { g.moveTo(X(s * 0.24), 11.16); g.bezierCurveTo(X(s * 0.23), 10.86, X(s * 0.56), 10.86, X(s * 0.56), 11.16); g.closePath(); }, s > 0 ? c.skinShade : c.skin, L * 0.8); }
      else fs(g, g => { g.moveTo(X(s * 0.62), 10.74); g.bezierCurveTo(X(s * 0.66), 11.0, X(s * 0.6), 11.2, X(s * 0.4), 11.2); g.bezierCurveTo(X(s * 0.2), 11.2, X(s * 0.15), 11.0, X(s * 0.18), 10.74); g.closePath(); }, s > 0 ? F.shoeS : F.shoe);
    }
  } else {
    const leh = F.bottom === 'lehenga'; const hemW = leh ? 1.62 : 1.05;
    const skirt = g => { g.moveTo(X(-0.76), 4.5); g.lineTo(X(0.76), 4.5); g.bezierCurveTo(X(0.92), 5.0, X(1.02), 5.5, X(1.02), 5.9); g.bezierCurveTo(X(hemW * 0.95), 8, X(hemW), 10, X(hemW), 11.05); g.quadraticCurveTo(X(0), 11.16, X(-hemW), 11.05); g.bezierCurveTo(X(-hemW), 10, X(-hemW * 0.95), 8, X(-1.02), 5.9); g.bezierCurveTo(X(-1.02), 5.5, X(-0.92), 5.0, X(-0.76), 4.5); g.closePath(); };
    fs(g, skirt, sk);
    clipTo(g, skirt, () => { if (leh) { for (let i = -6; i <= 6; i++) so(g, g => { g.moveTo(X(i * 0.12), 4.6); g.quadraticCurveTo(X(i * 0.2), 8, X(i * 0.27), 11.1); }, L * 0.5, 'rgba(60,0,10,0.45)'); for (const [y, h] of [[10.45, 0.62], [9.7, 0.14]]) fs(g, g => g.rect(X(-2), y, 4, h), bord, L * 0.7); }
      else { fs(g, g => g.rect(X(-2), 10.82, 4, 0.5), bord, L * 0.7); }
      g.fillStyle = 'rgba(0,0,0,0.22)'; P(g, g => { g.moveTo(X(0.5), 4.4); g.bezierCurveTo(X(0.62), 6, X(hemW * 0.55), 9, X(hemW * 0.58), 11.3); g.lineTo(X(2), 11.3); g.lineTo(X(2), 4.4); g.closePath(); }); g.fill(); });
  }
  // arms + hands (back of hand view: thumb towards the body front -> hidden behind palm, so no thumb lobe)
  for (const s of [-1, 1]) {
    const sx = v => X(s * v);
    const arm = g => { g.moveTo(sx(0.9), 2.47); g.bezierCurveTo(sx(1.0), 2.45, sx(1.1), 2.52, sx(1.16), 2.64); g.bezierCurveTo(sx(1.33), 2.9, sx(1.42), 3.4, sx(1.44), 3.9); g.bezierCurveTo(sx(1.46), 4.4, sx(1.45), 4.75, sx(1.42), 5.0); g.bezierCurveTo(sx(1.38), 5.5, sx(1.33), 5.8, sx(1.3), 6.05);
      g.lineTo(sx(1.06), 6.05); g.bezierCurveTo(sx(1.06), 5.6, sx(1.06), 5.2, sx(1.08), 4.75); g.bezierCurveTo(sx(1.06), 4.2, sx(1.02), 3.7, sx(1.0), 3.35); g.bezierCurveTo(sx(0.97), 3.0, sx(0.93), 2.7, sx(0.9), 2.47); g.closePath(); };
    fs(g, arm, s > 0 ? c.skinShade : c.skin);
    clipTo(g, arm, () => { const sl = isMan ? c.cloth : c.blouse, cuffY = isMan ? (F.top === 'shirt' ? 4.85 : 5.92) : 3.55; fillNoStroke(g, g => g.rect(X(-3), 0, 6, cuffY), s > 0 ? (isMan ? (F.top === 'vest' ? '#9fb4c6' : c.clothShade) : c.blouse) : sl);
      if (isMan && F.top === 'sherwani') fillNoStroke(g, g => g.rect(X(-3), 5.8, 6, 0.12), c.gold); if (F.top === 'shirt') { fillNoStroke(g, g => g.rect(X(-3), 4.7, 6, 0.15), c.cuff); so(g, g => { g.moveTo(X(-3), 4.7); g.lineTo(X(3), 4.7); }, L * 0.6); } so(g, g => { g.moveTo(X(-3), cuffY); g.lineTo(X(3), cuffY); }, L); so(g, g => { g.moveTo(sx(1.1), 4.72); g.quadraticCurveTo(sx(1.25), 4.8, sx(1.38), 4.74); }, L * 0.6, 'rgba(0,0,0,0.35)'); });
    bangles(g, c, X(s * 1.18), 6.05, 0.15, F, s);
    hand(g, c, X(s * 1.18), 6.0, s, { ...F, mehendi: false }, false);
  }
  // torso back
  if (isMan) {
    const t = g => { g.moveTo(X(-0.27), 2.3); g.bezierCurveTo(X(-0.6), 2.4, X(-0.8), 2.45, X(-0.92), 2.5); g.bezierCurveTo(X(-0.96), 3.0, X(-1.0), 3.4, X(-1.0), 3.7); g.bezierCurveTo(X(-0.9), 4.4, X(-0.86), 4.9, X(-0.9), 5.35);
      g.lineTo(X(0.9), 5.35); g.bezierCurveTo(X(0.86), 4.9, X(0.9), 4.4, X(1.0), 3.7); g.bezierCurveTo(X(1.0), 3.4, X(0.96), 3.0, X(0.92), 2.5); g.bezierCurveTo(X(0.8), 2.45, X(0.6), 2.4, X(0.27), 2.3); g.closePath(); };
    if (F.top === 'shirt') { const t3 = g => { g.moveTo(X(-0.27), 2.3); g.bezierCurveTo(X(-0.6), 2.4, X(-0.8), 2.45, X(-0.92), 2.5); g.bezierCurveTo(X(-0.96), 3.0, X(-1.0), 3.4, X(-1.0), 3.7); g.bezierCurveTo(X(-0.92), 4.4, X(-0.9), 4.9, X(-0.94), 5.5); g.lineTo(X(0.94), 5.5); g.bezierCurveTo(X(0.9), 4.9, X(0.92), 4.4, X(1.0), 3.7); g.bezierCurveTo(X(1.0), 3.4, X(0.96), 3.0, X(0.92), 2.5); g.bezierCurveTo(X(0.8), 2.45, X(0.6), 2.4, X(0.27), 2.3); g.closePath(); };
      fs(g, t3, c.cloth); clipTo(g, t3, () => { g.fillStyle = c.clothShade; g.fillRect(X(0.5), 2, 1, 4); so(g, g => { g.moveTo(X(-1), 2.95); g.quadraticCurveTo(X(0), 3.05, X(1), 2.95); }, L * 0.6); so(g, g => { g.moveTo(X(-1), 5.38); g.lineTo(X(1), 5.38); }, L * 0.5, 'rgba(0,0,0,0.35)'); for (const x of [-0.5, 0.45]) so(g, g => { g.moveTo(X(x), 3.2); g.quadraticCurveTo(X(x + 0.05), 4.3, X(x - 0.02), 5.4); }, L * 0.5, 'rgba(60,40,10,0.4)'); });
      if (!F.plain) for (const s2 of [-1, 1]) fs(g, g => { g.moveTo(X(s2 * 0.42), 2.33); g.quadraticCurveTo(X(s2 * 0.75), 2.38, X(s2 * 1.0), 2.5); g.lineTo(X(s2 * 0.98), 2.62); g.quadraticCurveTo(X(s2 * 0.74), 2.5, X(s2 * 0.44), 2.45); g.closePath(); }, s2 > 0 ? c.clothShade : c.cloth, L * 0.7);
      fs(g, g => { g.moveTo(X(-0.3), 2.2); g.quadraticCurveTo(X(0), 2.3, X(0.3), 2.2); g.lineTo(X(0.32), 2.38); g.quadraticCurveTo(X(0), 2.48, X(-0.32), 2.38); g.closePath(); }, c.cloth, L * 0.8); }
    else if (F.top === 'vest') { fs(g, t, c.vest); clipTo(g, t, () => { g.fillStyle = c.vestS; g.fillRect(X(0.5), 2, 1, 4); fs(g, g => g.rect(X(-0.9), 2.5, 1.8, 0.5), shade(c.vest), L * 0.7); hatch(g, [X(-0.9), 2.5, 1.8, 0.5], { angle: 0.8, gap: 0.04, col: 'rgba(0,0,0,0.25)' }); });
      so(g, g => { g.moveTo(X(-0.45), 2.38); g.quadraticCurveTo(X(0), 2.55, X(0.45), 2.38); }, 0.05, '#1e1e22'); fs(g, g => g.rect(X(-0.95), 5.24, 1.9, 0.14), '#3a2616', L * 0.7); }
    else { const t2 = g => { t(g); }; const sw = g => { g.moveTo(X(-0.27), 2.3); g.bezierCurveTo(X(-0.6), 2.4, X(-0.8), 2.45, X(-0.92), 2.5); g.bezierCurveTo(X(-0.96), 3.0, X(-1.0), 3.4, X(-1.0), 3.7); g.bezierCurveTo(X(-0.9), 4.4, X(-0.86), 4.9, X(-0.92), 5.4); g.bezierCurveTo(X(-0.98), 6.4, X(-1.04), 7.3, X(-1.08), 8.0);
        g.lineTo(X(1.08), 8.0); g.bezierCurveTo(X(1.04), 7.3, X(0.98), 6.4, X(0.92), 5.4); g.bezierCurveTo(X(0.86), 4.9, X(0.9), 4.4, X(1.0), 3.7); g.bezierCurveTo(X(1.0), 3.4, X(0.96), 3.0, X(0.92), 2.5); g.bezierCurveTo(X(0.8), 2.45, X(0.6), 2.4, X(0.27), 2.3); g.closePath(); };
      fs(g, sw, c.cloth); clipTo(g, sw, () => { const R = rng(34); g.fillStyle = 'rgba(190,150,70,0.35)'; for (let i = 0; i < 160; i++) { const x = X(-1.1 + R() * 2.2), y = 2.4 + R() * 5.6; P(g, g => { g.moveTo(x, y - 0.03); g.lineTo(x + 0.02, y); g.lineTo(x, y + 0.03); g.lineTo(x - 0.02, y); g.closePath(); }); g.fill(); }
        g.fillStyle = c.clothShade; g.fillRect(X(0.55), 2, 1, 6.2); fs(g, g => g.rect(X(-1.2), 7.86, 2.4, 0.14), c.gold, L * 0.6); so(g, g => { g.moveTo(X(0), 5.6); g.lineTo(X(0), 7.86); }, L * 0.7); }); // back vent
      fs(g, g => { g.moveTo(X(-0.29), 2.2); g.quadraticCurveTo(X(0), 2.3, X(0.29), 2.2); g.lineTo(X(0.3), 2.36); g.quadraticCurveTo(X(0), 2.46, X(-0.3), 2.36); g.closePath(); }, c.gold, L * 0.8);
      // dupatta: over the right shoulder (viewer-right from the back), hanging down the back
      fs(g, g => { g.moveTo(X(0.35), 2.32); g.bezierCurveTo(X(0.9), 2.3, X(1.0), 2.5, X(0.95), 3.2); g.bezierCurveTo(X(0.9), 4.5, X(0.85), 6.0, X(0.8), 7.7); g.lineTo(X(0.42), 7.7); g.bezierCurveTo(X(0.45), 6.0, X(0.42), 4.0, X(0.3), 2.5); g.closePath(); }, c.dupatta, L); }
  } else {
    const t = g => { g.moveTo(X(-0.27), 2.3); g.bezierCurveTo(X(-0.6), 2.4, X(-0.8), 2.45, X(-0.92), 2.5); g.bezierCurveTo(X(-0.96), 3.0, X(-1.0), 3.4, X(-0.95), 3.7); g.bezierCurveTo(X(-0.8), 4.1, X(-0.76), 4.3, X(-0.77), 4.55);
      g.lineTo(X(0.77), 4.55); g.bezierCurveTo(X(0.76), 4.3, X(0.8), 4.1, X(0.95), 3.7); g.bezierCurveTo(X(1.0), 3.4, X(0.96), 3.0, X(0.92), 2.5); g.bezierCurveTo(X(0.8), 2.45, X(0.6), 2.4, X(0.27), 2.3); g.closePath(); };
    fs(g, t, c.skin); clipTo(g, t, () => { g.fillStyle = c.skinShade; g.fillRect(X(0.4), 2, 1, 3); fillNoStroke(g, g => { g.moveTo(X(-1), 2.75); g.quadraticCurveTo(X(0), 3.05, X(1), 2.75); g.lineTo(X(1), 3.85); g.lineTo(X(-1), 3.85); g.closePath(); }, c.blouse); so(g, g => { g.moveTo(X(-1), 2.75); g.quadraticCurveTo(X(0), 3.05, X(1), 2.75); }, L * 0.8); so(g, g => { g.moveTo(X(-1), 3.85); g.lineTo(X(1), 3.85); }, L * 0.8);
      for (const s of [-1, 1]) so(g, g => { g.moveTo(X(s * 0.06), 3.35); g.quadraticCurveTo(X(s * 0.12), 3.6, X(s * 0.08), 3.85); }, L * 0.5, '#e6b040'); }); // blouse tie
  }
  // head back
  const neck = g => { g.moveTo(X(-0.25), 1.7); g.lineTo(X(-0.27), 2.4); g.lineTo(X(0.27), 2.4); g.lineTo(X(0.25), 1.7); g.closePath(); };
  fs(g, neck, c.skin); clipTo(g, neck, () => { g.fillStyle = c.skinShade; g.fillRect(X(0.08), 1.6, 0.4, 1); });
  for (const s of [-1, 1]) { const x = X(s * 0.56); fs(g, g => { g.moveTo(x, 1.2); g.bezierCurveTo(x + s * 0.12, 1.13, x + s * 0.14, 1.4, x + s * 0.04, 1.53); g.lineTo(x - s * 0.02, 1.5); g.closePath(); }, s > 0 ? c.skinShade : c.skin, L * 0.8); }
  if (c.hair === 'male' && !c.headCloth) { const h = g => { g.moveTo(X(-0.58), 1.45); g.bezierCurveTo(X(-0.66), 0.7, X(-0.4), 0.4, X(0), 0.38); g.bezierCurveTo(X(0.4), 0.4, X(0.66), 0.7, X(0.58), 1.45); g.bezierCurveTo(X(0.5), 1.75, X(0.3), 1.9, X(0), 1.92); g.bezierCurveTo(X(-0.3), 1.9, X(-0.5), 1.75, X(-0.58), 1.45); g.closePath(); };
    fs(g, h, c.hairCol, L); clipTo(g, h, () => { for (let i = -8; i <= 8; i++) so(g, g => { g.moveTo(X(i * 0.03), 0.5); g.quadraticCurveTo(X(i * 0.07), 1.2, X(i * 0.06), 1.9); }, L * 0.4, 'rgba(255,255,255,0.13)'); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X(0.25), 0.3, 1, 2); });
    if (c.glasses) for (const s of [-1, 1]) so(g, g => { g.moveTo(X(s * 0.56), 1.26); g.lineTo(X(s * 0.62), 1.28); }, L * 1.1, '#1e1a18'); }
  if (c.gam) { const hb = g => { g.moveTo(X(-0.58), 1.0); g.bezierCurveTo(X(-0.56), 1.5, X(-0.4), 1.74, X(0), 1.78); g.bezierCurveTo(X(0.4), 1.74, X(0.56), 1.5, X(0.58), 1.0); g.closePath(); }; fs(g, hb, c.hairCol, L);
    clipTo(g, hb, () => { for (let i = -8; i <= 8; i++) so(g, g => { g.moveTo(X(i * 0.06), 1.0); g.quadraticCurveTo(X(i * 0.065), 1.4, X(i * 0.05), 1.8); }, L * 0.4, 'rgba(255,255,255,0.13)'); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X(0.25), 1, 1, 1); });
    const tail = g => { g.moveTo(X(0.42), 0.8); g.bezierCurveTo(X(0.72), 0.9, X(0.78), 1.25, X(0.72), 1.52); g.lineTo(X(0.58), 1.5); g.bezierCurveTo(X(0.6), 1.25, X(0.56), 1.0, X(0.4), 0.92); g.closePath(); }; // knot side seen from the back = viewer-right
    fs(g, tail, c.gam); clipTo(g, tail, () => checkCloth(g, X(0.3), 0.7, 0.6, 0.9, c.gam, 0.8)); so(g, tail);
    const m = g => { g.moveTo(X(-0.63), 1.02); g.bezierCurveTo(X(-0.72), 0.5, X(-0.46), 0.17, X(0), 0.16); g.bezierCurveTo(X(0.46), 0.17, X(0.72), 0.5, X(0.63), 1.02); g.quadraticCurveTo(X(0), 1.16, X(-0.63), 1.02); g.closePath(); };
    fs(g, m, c.gam, L * 1.1); clipTo(g, m, () => { checkCloth(g, X(-0.8), 0.1, 1.6, 1.1, c.gam); for (let i = 0; i < 3; i++) { const y = 1.05 - i * 0.24, t = i % 2 ? -0.12 : 0.1; so(g, g => { g.moveTo(X(-0.8), y + t); g.quadraticCurveTo(X(0), y - 0.06, X(0.8), y - t); }, L * 0.9); } g.fillStyle = 'rgba(40,0,0,0.3)'; g.fillRect(X(0.3), 0, 1, 1.3); }); so(g, m, L * 1.1);
    fs(g, g => g.ellipse(X(0.52), 0.84, 0.11, 0.09, 0.4, 0, TAU), c.gam, L);
  }
  if (c.headCloth && !c.gam) { const hb = g => { g.moveTo(X(-0.56), 1.12); g.bezierCurveTo(X(-0.54), 1.5, X(-0.4), 1.72, X(0), 1.76); g.bezierCurveTo(X(0.4), 1.72, X(0.54), 1.5, X(0.56), 1.12); g.closePath(); }; fs(g, hb, c.hairCol, L); clipTo(g, hb, () => { for (let i = -8; i <= 8; i++) so(g, g => { g.moveTo(X(i * 0.06), 1.12); g.quadraticCurveTo(X(i * 0.065), 1.4, X(i * 0.05), 1.78); }, L * 0.4, 'rgba(255,255,255,0.13)'); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X(0.25), 1, 1, 1); });
    const tail = g => { g.moveTo(X(-0.2), 0.95); g.bezierCurveTo(X(-0.3), 1.6, X(-0.28), 2.6, X(-0.22), 3.6); g.lineTo(X(0.22), 3.6); g.bezierCurveTo(X(0.28), 2.6, X(0.3), 1.6, X(0.2), 0.95); g.closePath(); };
    fs(g, tail, c.safaS); clipTo(g, tail, () => { for (let i = 0; i < 3; i++) so(g, g => { g.moveTo(X(-0.1 + i * 0.1), 1.0); g.lineTo(X(-0.12 + i * 0.12), 3.6); }, L * 0.5, 'rgba(0,0,0,0.3)'); }); for (let i = 0; i < 7; i++) so(g, g => { g.moveTo(X(-0.2 + i * 0.066), 3.6); g.lineTo(X(-0.2 + i * 0.066), 3.75); }, L * 0.8, c.safa2);
    const m = g => { g.moveTo(X(-0.65), 1.05); g.bezierCurveTo(X(-0.76), 0.5, X(-0.48), 0.1, X(0), 0.08); g.bezierCurveTo(X(0.48), 0.1, X(0.76), 0.5, X(0.67), 1.05); g.quadraticCurveTo(X(0), 1.18, X(-0.65), 1.05); g.closePath(); };
    fs(g, m, c.safaS, L * 1.1); clipTo(g, m, () => { for (let i = 0; i < 7; i++) { const y = 1.12 - i * 0.15, t = i % 2 ? -0.18 : 0.15; const b = g => { g.moveTo(X(-0.9), y + t); g.quadraticCurveTo(X(0), y - 0.04, X(0.9), y - t); g.lineTo(X(0.9), y - t - 0.18); g.quadraticCurveTo(X(0), y - 0.22, X(-0.9), y + t - 0.18); g.closePath(); }; fs(g, b, i % 2 ? c.safa : c.safa2, L); }
      g.fillStyle = 'rgba(40,0,0,0.3)'; g.fillRect(X(0.3), 0, 1, 1.3); }); so(g, m, L * 1.1);
    fs(g, g => { g.moveTo(X(-0.25), 0.98); g.quadraticCurveTo(X(0), 1.2, X(0.25), 0.98); g.lineTo(X(0.2), 1.25); g.quadraticCurveTo(X(0), 1.35, X(-0.2), 1.25); g.closePath(); }, c.safaS, L * 0.8); // knot
  }

  if (c.hair === 'odhni') { // odhni covers the head and hangs down the back to below the hips, border all round, tassels
    const o = g => { g.moveTo(X(0), 0.25); g.bezierCurveTo(X(0.6), 0.28, X(0.86), 0.8, X(0.88), 1.6); g.bezierCurveTo(X(0.92), 2.2, X(1.1), 2.5, X(1.25), 2.75); g.bezierCurveTo(X(1.5), 3.2, X(1.54), 4.2, X(1.53), 4.95); g.quadraticCurveTo(X(1.22), 5.3, X(0.9), 5.35);
      g.quadraticCurveTo(X(0), 5.55, X(-0.9), 5.35); g.quadraticCurveTo(X(-1.22), 5.3, X(-1.53), 4.95); g.bezierCurveTo(X(-1.54), 4.2, X(-1.5), 3.2, X(-1.25), 2.75); g.bezierCurveTo(X(-1.1), 2.5, X(-0.92), 2.2, X(-0.88), 1.6); g.bezierCurveTo(X(-0.86), 0.8, X(-0.6), 0.28, X(0), 0.25); g.closePath(); };
    fs(g, o, c.odhni);
    clipTo(g, o, () => { g.fillStyle = 'rgba(0,0,0,0.24)'; g.fillRect(X(0.3), 0, 2, 7.5); for (let i = -8; i <= 8; i++) so(g, g => { g.moveTo(X(i * 0.06), 0.4); g.quadraticCurveTo(X(i * 0.12), 3.5, X(i * 0.15), 5.6); }, L * 0.45, 'rgba(0,0,0,0.22)');
      so(g, g => { g.moveTo(X(-1.53), 4.88); g.quadraticCurveTo(X(-1.22), 5.22, X(-0.9), 5.27); g.quadraticCurveTo(X(0), 5.47, X(0.9), 5.27); g.quadraticCurveTo(X(1.22), 5.22, X(1.53), 4.88); }, 0.08, bord);
      const R = rng(22); g.fillStyle = bord; for (let i = 0; i < 45; i++) { const x = X(-1.2 + R() * 2.4), y = 1.0 + R() * 3.9; P(g, g => g.arc(x, y, 0.018, 0, TAU)); g.fill(); } }); // booti
    for (let i = 0; i < 9; i++) { const x = -1.0 + i * 0.25, y = 5.36 + Math.sin(i / 8 * Math.PI) * 0.1; so(g, g => { g.moveTo(X(x), y - 0.05); g.lineTo(X(x), y + 0.08); }, L * 0.7, bord); fs(g, g => g.arc(X(x), y + 0.11, 0.03, 0, TAU), bord, L * 0.4); }
  }
}
const shade = hex => hex; // vest yoke uses the vest colour + hatch


// ================= Bijli Jaane Ke Baad: salwar-kurta girl, shirt + chappal man, child =================
function chappalFront(g, c, s, x, y, strap = '#2a2a2a', sole = '#4a3426', k = 1) { // bare foot from the front on a thin chappal, x = foot centre, y = sole line
  if (k !== 1) { g.save(); g.translate(x, y); g.scale(k, k); g.translate(-x, -y); chappalFront(g, c, s, x, y, strap, sole); g.restore(); return; }
  fs(g, g => g.ellipse(x, y - 0.015, 0.2, 0.05, 0, 0, TAU), sole, L * 0.7);
  const ft = g => { g.moveTo(x - 0.15, y - 0.03); g.bezierCurveTo(x - 0.17, y - 0.2, x - 0.1, y - 0.3, x, y - 0.3); g.bezierCurveTo(x + 0.1, y - 0.3, x + 0.17, y - 0.2, x + 0.15, y - 0.03); g.closePath(); };
  fs(g, ft, s > 0 ? c.skinShade : c.skin, L * 0.8);
  for (let i = 0; i < 4; i++) so(g, g => { const tx = x - 0.09 + i * 0.06; g.moveTo(tx, y - 0.04); g.lineTo(tx, y - 0.09); }, L * 0.35, c.skinDeep);
  so(g, g => { g.moveTo(x - 0.15, y - 0.12); g.quadraticCurveTo(x - 0.02, y - 0.02, x - 0.04, y - 0.06); g.moveTo(x + 0.15, y - 0.12); g.quadraticCurveTo(x + 0.02, y - 0.02, x - 0.04, y - 0.06); }, 0.035, strap);
}
function chappalSide(g, c, x0, x1, y, far, strap = '#2a2a2a', sole = '#4a3426', k = 1) { // side foot (heel x0 -> toe x1) on a chappal
  if (k !== 1) { g.save(); g.translate(x0, y); g.scale(k, k); g.translate(-x0, -y); chappalSide(g, c, x0, x0 + (x1 - x0), y, far, strap, sole); g.restore(); return; }
  fs(g, g => g.rect(x0 - 0.03, y - 0.05, x1 - x0 + 0.08, 0.05), sole, L * 0.6);
  const ft = g => { g.moveTo(x0, y - 0.05); g.bezierCurveTo(x0 - 0.04, y - 0.2, x0 + 0.04, y - 0.3, x0 + 0.14, y - 0.3); g.bezierCurveTo(x0 + 0.3, y - 0.26, x1 - 0.12, y - 0.16, x1, y - 0.09); g.quadraticCurveTo(x1 + 0.03, y - 0.05, x1 - 0.02, y - 0.05); g.closePath(); };
  fs(g, ft, far ? c.skinShade : c.skin, L * 0.8);
  so(g, g => { g.moveTo(x0 + 0.25, y - 0.25); g.quadraticCurveTo(x0 + 0.35, y - 0.12, x1 - 0.16, y - 0.06); }, 0.035, strap);
}
function salwarLegsFront(g, c, top = 7.6) {
  for (const s of [-1, 1]) { const leg = g => { g.moveTo(X(s * 0.02), top); g.lineTo(X(s * 0.98), top); g.bezierCurveTo(X(s * 0.95), 9.0, X(s * 0.72), 10.2, X(s * 0.48), 10.74); g.lineTo(X(s * 0.16), 10.74); g.bezierCurveTo(X(s * 0.1), 10.0, X(s * 0.05), 9.0, X(s * 0.02), top); g.closePath(); };
    fs(g, leg, s > 0 ? c.salwarS : c.salwar);
    clipTo(g, leg, () => { for (let i = 0; i < 4; i++) so(g, g => { g.moveTo(X(s * (0.3 + i * 0.15)), top + 0.2); g.quadraticCurveTo(X(s * (0.35 + i * 0.1)), 9.6, X(s * (0.24 + i * 0.07)), 10.6); }, L * 0.5, 'rgba(0,20,10,0.35)');
      for (let i = 0; i < 5; i++) so(g, g => { g.moveTo(X(s * 0.16), 10.3 + i * 0.07); g.quadraticCurveTo(X(s * 0.32), 10.36 + i * 0.07, X(s * 0.52), 10.28 + i * 0.07); }, L * 0.45, 'rgba(0,20,10,0.45)'); }); // ankle gathers
    fs(g, g => g.rect(X(s * 0.5) - (s > 0 ? 0.36 : 0), 10.68, 0.36, 0.1), c.trim, L * 0.6);
    chappalFront(g, c, s, X(s * 0.32), 11.2, '#7a2a1e', '#5a3a26');
  }
}
function frontSalwar(g, c, F, expr) {
  salwarLegsFront(g, c);
  g.save(); g.translate(X0 - 1.5, 0); drawBustLayer(g, { ...c, full: true }, expr); g.restore();
  for (const s of [-1, 1]) armFront(g, c, s, c.cloth, c.clothShade, 5.92, F, { top: 2.62, cuff: c.trim, pattern: (g, sd) => { const R = rng(60 + s); g.fillStyle = c.print; for (let i = 0; i < 40; i++) { const x = X(s * (1.0 + R() * 0.45)), y = 2.7 + R() * 3.1; for (let k = 0; k < 3; k++) { P(g, g => g.arc(x + Math.cos(k * 2.1) * 0.018, y + Math.sin(k * 2.1) * 0.018, 0.013, 0, TAU)); g.fill(); } } } });
}
function sideSalwar(g, c, F, expr) {
  const bord = c.dupattaB;
  // dupatta end hanging down the back (behind everything)
  const de = g => { g.moveTo(X(-0.05), 2.4); g.bezierCurveTo(X(-0.5), 2.5, X(-0.72), 2.9, X(-0.74), 3.6); g.lineTo(X(-0.8), 5.7); g.lineTo(X(-0.42), 5.78); g.lineTo(X(-0.4), 3.6); g.bezierCurveTo(X(-0.38), 3.0, X(-0.22), 2.7, X(0.05), 2.55); g.closePath(); };
  fs(g, de, c.dupattaS); clipTo(g, de, () => { so(g, g => { g.moveTo(X(-0.8), 5.66); g.lineTo(X(-0.42), 5.74); }, 0.045, bord); for (let i = 0; i < 3; i++) so(g, g => { g.moveTo(X(-0.45 - i * 0.1), 3.0); g.lineTo(X(-0.5 - i * 0.1), 5.7); }, L * 0.5, 'rgba(0,0,0,0.3)'); });
  // salwar legs (far one darker)
  for (const far of [1, 0]) { const dx = far ? -0.12 : 0;
    const leg = g => { g.moveTo(X(0.5 + dx), 7.6); g.bezierCurveTo(X(0.62 + dx), 8.6, X(0.5 + dx), 10.0, X(0.32 + dx), 10.74); g.lineTo(X(-0.12 + dx), 10.74); g.bezierCurveTo(X(-0.3 + dx), 10.0, X(-0.56 + dx), 8.8, X(-0.56 + dx), 7.6); g.closePath(); };
    fs(g, leg, far ? c.salwarS : c.salwar);
    clipTo(g, leg, () => { for (let i = 0; i < 5; i++) so(g, g => { g.moveTo(X(-0.12 + dx), 10.3 + i * 0.07); g.quadraticCurveTo(X(0.1 + dx), 10.35 + i * 0.07, X(0.34 + dx), 10.28 + i * 0.07); }, L * 0.45, 'rgba(0,20,10,0.45)'); so(g, g => { g.moveTo(X(0.2 + dx), 7.8); g.quadraticCurveTo(X(0.3 + dx), 9.2, X(0.1 + dx), 10.6); }, L * 0.5, 'rgba(0,20,10,0.35)'); });
    fs(g, g => g.rect(X(-0.14 + dx), 10.68, 0.48, 0.1), c.trim, L * 0.6);
    chappalSide(g, c, X(-0.12 + dx), X(0.62 + dx), 11.2, far, '#7a2a1e', '#5a3a26');
  }
  // kurta to the knee
  const sw = g => { g.moveTo(X(0.18), 2.42); g.bezierCurveTo(X(0.5), 2.9, X(0.64), 3.4, X(0.6), 3.9); g.bezierCurveTo(X(0.54), 4.5, X(0.46), 5.0, X(0.5), 5.5); g.bezierCurveTo(X(0.56), 6.6, X(0.62), 7.4, X(0.66), 8.0);
    g.lineTo(X(-0.7), 8.0); g.bezierCurveTo(X(-0.66), 7.2, X(-0.6), 6.2, X(-0.56), 5.5); g.bezierCurveTo(X(-0.5), 4.6, X(-0.52), 3.8, X(-0.56), 3.2); g.bezierCurveTo(X(-0.5), 2.85, X(-0.4), 2.62, X(-0.3), 2.32); g.closePath(); };
  fs(g, sw, c.cloth);
  clipTo(g, sw, () => { const R = rng(52); g.fillStyle = c.print; for (let i = 0; i < 120; i++) { const x = X(-0.7 + R() * 1.4), y = 2.5 + R() * 5.5; for (let k = 0; k < 3; k++) { P(g, g => g.arc(x + Math.cos(k * 2.1) * 0.018, y + Math.sin(k * 2.1) * 0.018, 0.013, 0, TAU)); g.fill(); } }
    g.fillStyle = c.clothShade; g.fillRect(X(-0.9), 2.6, 0.42, 5.5); so(g, g => { g.moveTo(X(-0.1), 6.7); g.lineTo(X(-0.1), 8.0); }, L * 0.7); // side slit
    fs(g, g => g.rect(X(-1), 7.86, 2, 0.16), c.trim, L * 0.6); });
  // dupatta across the chest front (U seen from the side)
  const df = g => { g.moveTo(X(0.0), 2.4); g.bezierCurveTo(X(0.3), 2.5, X(0.56), 2.9, X(0.62), 3.42); g.lineTo(X(0.5), 3.5); g.bezierCurveTo(X(0.36), 3.1, X(0.12), 2.75, X(-0.12), 2.6); g.closePath(); };
  fs(g, df, c.dupatta); clipTo(g, df, () => so(g, g => { g.moveTo(X(0.62), 3.42); g.lineTo(X(0.5), 3.5); }, 0.05, bord));
  profileHead(g, c, F); profileHair(g, c, F); profileJewels(g, c, F);
  // near arm: full sleeve, green cuff
  const arm = g => { g.moveTo(X(0.0), 2.45); g.bezierCurveTo(X(0.22), 2.47, X(0.3), 2.95, X(0.26), 3.3); g.bezierCurveTo(X(0.22), 3.9, X(0.16), 4.4, X(0.16), 4.75); g.bezierCurveTo(X(0.2), 5.3, X(0.26), 5.7, X(0.27), 6.05);
    g.lineTo(X(0.0), 6.08); g.bezierCurveTo(X(-0.04), 5.6, X(-0.14), 5.2, X(-0.2), 4.78); g.bezierCurveTo(X(-0.26), 4.2, X(-0.3), 3.6, X(-0.3), 3.1); g.bezierCurveTo(X(-0.3), 2.75, X(-0.18), 2.45, X(0.0), 2.45); g.closePath(); };
  fs(g, arm, c.skin); clipTo(g, arm, () => { fillNoStroke(g, g => g.rect(X(-1), 2, 2, 3.92), c.cloth); fillNoStroke(g, g => g.rect(X(-1), 5.8, 2, 0.12), c.trim); so(g, g => { g.moveTo(X(-1), 5.92); g.lineTo(X(1), 5.92); }, L);
    g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(X(-0.45), 2.6, 0.28, 3.5); so(g, g => { g.moveTo(X(-0.18), 4.72); g.quadraticCurveTo(X(0), 4.78, X(0.14), 4.72); }, L * 0.5, 'rgba(0,0,0,0.35)'); });
  so(g, arm);
  sideHand(g, c, F);
  // the near plait hangs in front of the shoulder, ribbon at the end
  braid(g, c, [[X(-0.12), 1.7], [X(0.0), 2.1], [X(0.32), 2.5], [X(0.38), 3.3]], 0.17, 0.11, 12, L);
  ribbonBow(g, c, X(0.38), 3.32, 0.85, L);
}
function sideHand(g, c, F) { // hand seen from the side (copied shape of sideFigure's)
  const hx = X(0.13), hy = 6.02;
  if (F.bangle) for (let i = 0; i < 4; i++) fs(g, g => g.ellipse(hx, hy - 0.02 - i * 0.05, 0.15, 0.035, 0, 0, TAU), ['#2e8a4a', '#c81e2e', '#2e8a4a', '#c81e2e'][i], L * 0.5);
  const hp = g => { g.moveTo(hx - 0.12, hy); g.lineTo(hx + 0.12, hy); g.bezierCurveTo(hx + 0.14, hy + 0.14, hx + 0.15, hy + 0.3, hx + 0.16, hy + 0.42); g.bezierCurveTo(hx + 0.17, hy + 0.54, hx + 0.13, hy + 0.64, hx + 0.06, hy + 0.65); g.bezierCurveTo(hx + 0.0, hy + 0.65, hx - 0.06, hy + 0.58, hx - 0.09, hy + 0.48); g.bezierCurveTo(hx - 0.12, hy + 0.36, hx - 0.14, hy + 0.18, hx - 0.12, hy); g.closePath(); };
  fs(g, hp, c.skin);
  clipTo(g, hp, () => { g.fillStyle = c.skinShade; g.fillRect(hx - 0.2, hy, 0.1, 0.7); so(g, g => { g.moveTo(hx - 0.1, hy + 0.34); g.quadraticCurveTo(hx + 0.02, hy + 0.38, hx + 0.15, hy + 0.33); }, L * 0.45, c.skinDeep); for (const k of [-0.02, 0.04]) so(g, g => { g.moveTo(hx + k, hy + 0.42); g.quadraticCurveTo(hx + k + 0.02, hy + 0.52, hx + k + 0.04, hy + 0.62); }, L * 0.5, c.skinDeep); });
  fs(g, g => { g.moveTo(hx + 0.12, hy + 0.08); g.bezierCurveTo(hx + 0.18, hy + 0.16, hx + 0.2, hy + 0.3, hx + 0.17, hy + 0.38); g.bezierCurveTo(hx + 0.15, hy + 0.41, hx + 0.12, hy + 0.4, hx + 0.12, hy + 0.36); }, c.skin);
}
function backSalwar(g, c, F) {
  const bord = c.dupattaB;
  for (const s of [-1, 1]) { const leg = g => { g.moveTo(X(s * 0.02), 7.6); g.lineTo(X(s * 0.98), 7.6); g.bezierCurveTo(X(s * 0.95), 9.0, X(s * 0.72), 10.2, X(s * 0.48), 10.74); g.lineTo(X(s * 0.16), 10.74); g.bezierCurveTo(X(s * 0.1), 10.0, X(s * 0.05), 9.0, X(s * 0.02), 7.6); g.closePath(); };
    fs(g, leg, s > 0 ? c.salwarS : c.salwar); clipTo(g, leg, () => { for (let i = 0; i < 5; i++) so(g, g => { g.moveTo(X(s * 0.16), 10.3 + i * 0.07); g.quadraticCurveTo(X(s * 0.32), 10.36 + i * 0.07, X(s * 0.52), 10.28 + i * 0.07); }, L * 0.45, 'rgba(0,20,10,0.45)'); });
    fs(g, g => g.rect(X(s * 0.5) - (s > 0 ? 0.36 : 0), 10.68, 0.36, 0.1), c.trim, L * 0.6);
    fs(g, g => g.ellipse(X(s * 0.32), 11.18, 0.19, 0.05, 0, 0, TAU), '#5a3a26', L * 0.6); fs(g, g => { g.moveTo(X(s * 0.18), 11.16); g.bezierCurveTo(X(s * 0.17), 10.9, X(s * 0.46), 10.9, X(s * 0.46), 11.16); g.closePath(); }, s > 0 ? c.skinShade : c.skin, L * 0.8); }
  // arms with full sleeves
  for (const s of [-1, 1]) { const sx = v => X(s * v);
    const arm = g => { g.moveTo(sx(0.9), 2.47); g.bezierCurveTo(sx(1.0), 2.45, sx(1.1), 2.52, sx(1.16), 2.64); g.bezierCurveTo(sx(1.33), 2.9, sx(1.42), 3.4, sx(1.44), 3.9); g.bezierCurveTo(sx(1.46), 4.4, sx(1.45), 4.75, sx(1.42), 5.0); g.bezierCurveTo(sx(1.38), 5.5, sx(1.33), 5.8, sx(1.3), 6.05);
      g.lineTo(sx(1.06), 6.05); g.bezierCurveTo(sx(1.06), 5.6, sx(1.06), 5.2, sx(1.08), 4.75); g.bezierCurveTo(sx(1.06), 4.2, sx(1.02), 3.7, sx(1.0), 3.35); g.bezierCurveTo(sx(0.97), 3.0, sx(0.93), 2.7, sx(0.9), 2.47); g.closePath(); };
    fs(g, arm, s > 0 ? c.skinShade : c.skin);
    clipTo(g, arm, () => { fillNoStroke(g, g => g.rect(X(-3), 0, 6, 5.92), s > 0 ? c.clothShade : c.cloth); fillNoStroke(g, g => g.rect(X(-3), 5.8, 6, 0.12), c.trim); so(g, g => { g.moveTo(X(-3), 5.92); g.lineTo(X(3), 5.92); }, L); so(g, g => { g.moveTo(sx(1.1), 4.72); g.quadraticCurveTo(sx(1.25), 4.8, sx(1.38), 4.74); }, L * 0.6, 'rgba(0,0,0,0.35)'); });
    so(g, arm); bangles(g, c, X(s * 1.18), 6.05, 0.15, { bangle: 'glass' }, s); hand(g, c, X(s * 1.18), 6.0, s, F, false); }
  // kurta back
  const sw = g => { g.moveTo(X(-0.27), 2.3); g.bezierCurveTo(X(-0.6), 2.4, X(-0.8), 2.45, X(-0.92), 2.5); g.bezierCurveTo(X(-0.96), 3.0, X(-1.0), 3.4, X(-0.98), 3.7); g.bezierCurveTo(X(-0.88), 4.4, X(-0.84), 4.9, X(-0.9), 5.4); g.bezierCurveTo(X(-0.96), 6.4, X(-1.02), 7.3, X(-1.06), 8.0);
    g.lineTo(X(1.06), 8.0); g.bezierCurveTo(X(1.02), 7.3, X(0.96), 6.4, X(0.9), 5.4); g.bezierCurveTo(X(0.84), 4.9, X(0.88), 4.4, X(0.98), 3.7); g.bezierCurveTo(X(1.0), 3.4, X(0.96), 3.0, X(0.92), 2.5); g.bezierCurveTo(X(0.8), 2.45, X(0.6), 2.4, X(0.27), 2.3); g.closePath(); };
  fs(g, sw, c.cloth);
  clipTo(g, sw, () => { const R = rng(53); g.fillStyle = c.print; for (let i = 0; i < 200; i++) { const x = X(-1.05 + R() * 2.1), y = 2.4 + R() * 5.6; for (let k = 0; k < 3; k++) { P(g, g => g.arc(x + Math.cos(k * 2.1) * 0.018, y + Math.sin(k * 2.1) * 0.018, 0.013, 0, TAU)); g.fill(); } }
    g.fillStyle = c.clothShade; g.fillRect(X(0.5), 2, 1, 6.2); fs(g, g => g.rect(X(-1.2), 7.86, 2.4, 0.16), c.trim, L * 0.6);
    for (const s of [-1, 1]) fs(g, g => { g.moveTo(X(s * 0.95), 6.7); g.lineTo(X(s * 1.07), 8.02); g.lineTo(X(s * 0.9), 8.02); g.closePath(); }, s > 0 ? c.salwarS : c.salwar, L * 0.8); });
  // two dupatta ends hanging down the back from the shoulders
  for (const s of [-1, 1]) { const d = g => { g.moveTo(X(s * 0.3), 2.34); g.bezierCurveTo(X(s * 0.7), 2.36, X(s * 0.95), 2.45, X(s * 0.96), 2.7); g.lineTo(X(s * 0.9), 5.5); g.lineTo(X(s * 0.36), 5.56); g.bezierCurveTo(X(s * 0.36), 4.0, X(s * 0.32), 3.0, X(s * 0.3), 2.34); g.closePath(); };
    fs(g, d, s > 0 ? c.dupattaS : c.dupatta);
    clipTo(g, d, () => { const R = rng(70 + s); g.fillStyle = 'rgba(255,250,230,0.55)'; for (let i = 0; i < 40; i++) { P(g, g => g.arc(X(s * (0.35 + R() * 0.6)), 2.4 + R() * 3.1, 0.011, 0, TAU)); g.fill(); }
      so(g, g => { g.moveTo(X(s * 0.9), 5.46); g.lineTo(X(s * 0.36), 5.52); }, 0.05, c.dupattaB); for (let i = 0; i < 3; i++) so(g, g => { g.moveTo(X(s * (0.45 + i * 0.14)), 2.6); g.lineTo(X(s * (0.44 + i * 0.13)), 5.5); }, L * 0.5, 'rgba(0,30,10,0.35)'); }); }
  // head: neck, ears, hair, plaits from the nape over both shoulders
  const neck = g => { g.moveTo(X(-0.25), 1.7); g.lineTo(X(-0.27), 2.4); g.lineTo(X(0.27), 2.4); g.lineTo(X(0.25), 1.7); g.closePath(); };
  fs(g, neck, c.skin); clipTo(g, neck, () => { g.fillStyle = c.skinShade; g.fillRect(X(0.08), 1.6, 0.4, 1); });
  for (const s of [-1, 1]) { const x = X(s * 0.56); fs(g, g => { g.moveTo(x, 1.2); g.bezierCurveTo(x + s * 0.12, 1.13, x + s * 0.14, 1.4, x + s * 0.04, 1.53); g.lineTo(x - s * 0.02, 1.5); g.closePath(); }, s > 0 ? c.skinShade : c.skin, L * 0.8); }
  for (const s of [-1, 1]) braid(g, c, [[X(s * 0.08), 1.82], [X(s * 0.3), 2.0], [X(s * 0.5), 2.2], [X(s * 0.64), 2.52]], 0.17, 0.16, 5, L);
  const h = g => { g.moveTo(X(-0.6), 1.3); g.bezierCurveTo(X(-0.66), 0.6, X(-0.4), 0.3, X(0), 0.3); g.bezierCurveTo(X(0.4), 0.3, X(0.66), 0.6, X(0.6), 1.3); g.bezierCurveTo(X(0.56), 1.62, X(0.36), 1.84, X(0.08), 1.9); g.lineTo(X(-0.08), 1.9); g.bezierCurveTo(X(-0.36), 1.84, X(-0.56), 1.62, X(-0.6), 1.3); g.closePath(); };
  fs(g, h, c.hairCol); clipTo(g, h, () => { for (let i = -9; i <= 9; i++) so(g, g => { g.moveTo(X(i * 0.06), 0.32); g.quadraticCurveTo(X(i * 0.05), 1.2, X(i * 0.012), 1.9); }, L * 0.4, 'rgba(255,255,255,0.13)'); so(g, g => { g.moveTo(X(0), 0.35); g.lineTo(X(0), 1.9); }, L * 0.6, 'rgba(0,0,0,0.6)'); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X(0.25), 0.3, 1, 2); });
}
// ---- shirt + trousers man (lineman), chappals
function frontShirtMan(g, c, F, expr) {
  for (const s of [-1, 1]) { const leg = g => { g.moveTo(X(s * 0.9), 5.3); g.bezierCurveTo(X(s * 0.92), 6.4, X(s * 0.84), 7.6, X(s * 0.76), 8.4); g.bezierCurveTo(X(s * 0.7), 9.3, X(s * 0.64), 10.2, X(s * 0.62), 10.85);
      g.lineTo(X(s * 0.2), 10.85); g.bezierCurveTo(X(s * 0.18), 10.0, X(s * 0.17), 9.0, X(s * 0.16), 8.4); g.bezierCurveTo(X(s * 0.12), 7.4, X(s * 0.06), 6.6, X(0), 6.15); g.lineTo(X(0), 5.3); g.closePath(); };
    fs(g, leg, s > 0 ? F.trouserS : F.trouser);
    clipTo(g, leg, () => { so(g, g => { g.moveTo(X(s * 0.47), 6.2); g.quadraticCurveTo(X(s * 0.46), 8.5, X(s * 0.41), 10.8); }, L * 0.5, 'rgba(255,255,255,0.14)'); for (const [y, w] of [[8.3, 0.12], [10.3, 0.2], [10.6, 0.25]]) so(g, g => { g.moveTo(X(s * (0.45 - w)), y); g.quadraticCurveTo(X(s * 0.45), y + 0.06, X(s * (0.45 + w)), y - 0.02); }, L * 0.5, 'rgba(0,0,0,0.35)');
      if (s > 0) hatch(g, [X(0.5), 5.4, 0.5, 5.4], { angle: Math.PI / 2, gap: 0.05, lw: 0.008, col: 'rgba(0,0,0,0.18)' }); fs(g, g => g.rect(X(-2), 10.72, 4, 0.14), s > 0 ? F.trouserS : F.trouser, L * 0.6); });
    chappalFront(g, c, s, X(s * 0.42), 11.2);
  }
  g.save(); g.translate(X0 - 1.5, 0); drawBustLayer(g, { ...c, full: true }, expr); g.restore();
  for (const s of [-1, 1]) armFront(g, c, s, c.cloth, c.clothShade, 4.85, F, { cuff: c.cuff });
}
// ---- the child: big head on a 0.8-scale body, short legs, the whole figure set down by CHILD_D so the soles stay on the ground line
export const CHILD_D = 3.05;
function bodyFrame(g) { g.translate(X0, CHILD_AY); g.scale(CHILD_K, CHILD_K); g.translate(-X0, -1.7); L = 0.018 / CHILD_K; }
function nikerLegsFront(g, c, F) { // in body frame: khaki niker to above the knee, bare legs, hawai chappals
  for (const s of [-1, 1]) {
    const leg = g => { g.moveTo(X(s * 0.3), 6.8); g.bezierCurveTo(X(s * 0.66), 6.8, X(s * 0.8), 7.2, X(s * 0.78), 7.85); g.bezierCurveTo(X(s * 0.76), 8.4, X(s * 0.64), 8.9, X(s * 0.62), 9.45); g.lineTo(X(s * 0.26), 9.45); g.bezierCurveTo(X(s * 0.24), 8.9, X(s * 0.28), 8.4, X(s * 0.32), 7.95); g.bezierCurveTo(X(s * 0.26), 7.4, X(s * 0.1), 7.1, X(s * 0.08), 6.8); g.closePath(); };
    fs(g, leg, s > 0 ? c.skinShade : c.skin);
    clipTo(g, leg, () => { so(g, g => { g.moveTo(X(s * 0.42), 7.8); g.quadraticCurveTo(X(s * 0.55), 7.9, X(s * 0.68), 7.8); }, L * 0.5, c.skinDeep); so(g, g => { g.moveTo(X(s * 0.46), 8.0); g.quadraticCurveTo(X(s * 0.55), 8.05, X(s * 0.64), 7.99); }, L * 0.4, c.skinDeep); });
    chappalFront(g, c, s, X(s * 0.45), 9.82, '#2a5ab0', '#e8e4dc', 1.45);
  }
  const nk = g => { g.moveTo(X(-1.0), 5.2); g.lineTo(X(1.0), 5.2); g.bezierCurveTo(X(1.04), 5.8, X(1.08), 6.6, X(1.06), 7.25); g.lineTo(X(0.1), 7.25); g.lineTo(X(0.04), 6.2); g.lineTo(X(-0.04), 6.2); g.lineTo(X(-0.1), 7.25); g.lineTo(X(-1.06), 7.25); g.bezierCurveTo(X(-1.08), 6.6, X(-1.04), 5.8, X(-1.0), 5.2); g.closePath(); };
  fs(g, nk, F.niker);
  clipTo(g, nk, () => { g.fillStyle = F.nikerS; g.fillRect(X(0.5), 5.1, 1, 2); so(g, g => { g.moveTo(X(0.02), 5.3); g.quadraticCurveTo(X(0.1), 5.7, X(0.02), 6.0); }, L * 0.6); for (const s of [-1, 1]) so(g, g => { g.moveTo(X(s * 0.13), 7.15); g.lineTo(X(s * 1.06), 7.15); }, L * 0.5, 'rgba(0,0,0,0.35)');
    so(g, g => { g.moveTo(X(-0.7), 5.55); g.quadraticCurveTo(X(-0.55), 5.8, X(-0.6), 6.1); }, L * 0.5, 'rgba(0,0,0,0.35)'); });
}
function childFront(g, c, F, expr) {
  g.save(); g.translate(0, CHILD_D);
  g.save(); bodyFrame(g); nikerLegsFront(g, c, F); g.restore(); L = 0.018;
  g.save(); g.translate(X0 - 1.5, 0); drawBustLayer(g, { ...c, full: true }, expr); g.restore();
  g.save(); bodyFrame(g); for (const s of [-1, 1]) armFront(g, c, s, c.cloth, c.clothShade, 3.85, F, {}); g.restore(); L = 0.018;
  g.restore();
}
function childSide(g, c, F, expr) {
  g.save(); g.translate(0, CHILD_D);
  g.save(); bodyFrame(g);
  for (const far of [1, 0]) { const dx = far ? -0.12 : 0; // legs
    const leg = g => { g.moveTo(X(0.36 + dx), 6.8); g.bezierCurveTo(X(0.42 + dx), 7.4, X(0.36 + dx), 7.8, X(0.3 + dx), 8.25); g.bezierCurveTo(X(0.24 + dx), 8.7, X(0.2 + dx), 9.1, X(0.16 + dx), 9.45); g.lineTo(X(-0.16 + dx), 9.45); g.bezierCurveTo(X(-0.2 + dx), 9.0, X(-0.28 + dx), 8.5, X(-0.24 + dx), 8.05); g.bezierCurveTo(X(-0.2 + dx), 7.6, X(-0.32 + dx), 7.1, X(-0.36 + dx), 6.8); g.closePath(); };
    fs(g, leg, far ? c.skinShade : c.skin); so(g, g => { g.moveTo(X(0.22 + dx), 7.92); g.quadraticCurveTo(X(0.3 + dx), 8.0, X(0.36 + dx), 7.92); }, L * 0.5, c.skinDeep);
    chappalSide(g, c, X(-0.2 + dx), X(0.42 + dx), 9.82, far, '#2a5ab0', '#e8e4dc', 1.3); }
  const nk = g => { g.moveTo(X(0.62), 5.2); g.bezierCurveTo(X(0.66), 5.8, X(0.68), 6.6, X(0.66), 7.25); g.lineTo(X(-0.7), 7.25); g.bezierCurveTo(X(-0.72), 6.5, X(-0.72), 5.7, X(-0.66), 5.2); g.closePath(); };
  fs(g, nk, F.niker); clipTo(g, nk, () => { g.fillStyle = F.nikerS; g.fillRect(X(-0.9), 5, 0.4, 2); so(g, g => { g.moveTo(X(-0.7), 7.15); g.lineTo(X(0.66), 7.15); }, L * 0.5, 'rgba(0,0,0,0.35)'); });
  const neck = g => { g.moveTo(X(0.12), 1.5); g.lineTo(X(0.16), 2.7); g.lineTo(X(-0.3), 2.7); g.lineTo(X(-0.28), 1.5); g.closePath(); }; fs(g, neck, c.skin); clipTo(g, neck, () => { g.fillStyle = c.skinShade; g.fillRect(X(-0.4), 1.5, 0.2, 1.3); });
  const sh = g => { g.moveTo(X(0.18), 2.42); g.bezierCurveTo(X(0.55), 2.9, X(0.68), 3.4, X(0.7), 3.9); g.bezierCurveTo(X(0.74), 4.5, X(0.72), 5.0, X(0.68), 5.45); g.lineTo(X(-0.72), 5.45); g.bezierCurveTo(X(-0.7), 4.6, X(-0.64), 3.8, X(-0.6), 3.2); g.bezierCurveTo(X(-0.5), 2.85, X(-0.4), 2.62, X(-0.3), 2.32); g.closePath(); };
  fs(g, sh, c.cloth); clipTo(g, sh, () => { g.fillStyle = c.clothShade; g.fillRect(X(-0.9), 2.2, 0.4, 3.4); so(g, g => { g.moveTo(X(-0.62), 5.28); g.lineTo(X(0.56), 5.28); }, L * 0.5, 'rgba(0,0,0,0.35)'); });
  fs(g, g => { g.moveTo(X(0.18), 2.42); g.lineTo(X(0.42), 2.72); g.lineTo(X(0.06), 2.66); g.closePath(); }, c.cloth, L * 0.8); // collar point
  so(g, g => { g.moveTo(X(0.1), 2.4); g.quadraticCurveTo(X(0.32), 2.75, X(0.36), 2.9); }, L * 1.8, '#0e0c0c'); fs(g, g => g.roundRect(X(0.32), 2.88, 0.08, 0.15, 0.03), '#9aa0a8', L * 0.6); // thread + tabeez
  const arm = g => { g.moveTo(X(0.0), 2.45); g.bezierCurveTo(X(0.22), 2.47, X(0.3), 2.95, X(0.26), 3.3); g.bezierCurveTo(X(0.22), 3.9, X(0.16), 4.4, X(0.16), 4.75); g.bezierCurveTo(X(0.2), 5.3, X(0.26), 5.7, X(0.27), 6.05);
    g.lineTo(X(0.0), 6.08); g.bezierCurveTo(X(-0.04), 5.6, X(-0.14), 5.2, X(-0.2), 4.78); g.bezierCurveTo(X(-0.26), 4.2, X(-0.3), 3.6, X(-0.3), 3.1); g.bezierCurveTo(X(-0.3), 2.75, X(-0.18), 2.45, X(0.0), 2.45); g.closePath(); };
  fs(g, arm, c.skin); clipTo(g, arm, () => { fillNoStroke(g, g => g.rect(X(-1), 2, 2, 1.85), c.cloth); so(g, g => { g.moveTo(X(-1), 3.85); g.lineTo(X(1), 3.85); }, L); g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(X(-0.45), 2.6, 0.28, 3.5); so(g, g => { g.moveTo(X(-0.18), 4.72); g.quadraticCurveTo(X(0), 4.78, X(0.14), 4.72); }, L * 0.5, 'rgba(0,0,0,0.35)'); });
  so(g, arm); sideHand(g, c, {});
  g.restore(); L = 0.018;
  g.save(); P(g, g => g.rect(-5, -5, 20, 7.2)); g.clip(); profileHead(g, c, F); g.restore();
  profileHair(g, c, F);
  for (const [x, y, a, l] of [[0.0, 0.36, -1.7, 0.12], [-0.25, 0.4, -2.2, 0.13], [0.2, 0.42, -1.1, 0.09]]) fs(g, g => { g.moveTo(X(x - 0.05), y + 0.04); g.quadraticCurveTo(X(x + Math.cos(a) * l * 0.4), y + Math.sin(a) * l * 0.6, X(x + Math.cos(a) * l), y + Math.sin(a) * l); g.quadraticCurveTo(X(x + Math.cos(a) * l * 0.2 + 0.03), y + Math.sin(a) * l * 0.2, X(x + 0.05), y + 0.04); g.closePath(); }, c.hairCol, L * 0.8);
  g.restore();
}
function childBack(g, c, F) {
  g.save(); g.translate(0, CHILD_D);
  g.save(); bodyFrame(g);
  for (const s of [-1, 1]) { const leg = g => { g.moveTo(X(s * 0.3), 6.8); g.bezierCurveTo(X(s * 0.66), 6.8, X(s * 0.8), 7.2, X(s * 0.78), 7.85); g.bezierCurveTo(X(s * 0.76), 8.4, X(s * 0.64), 8.9, X(s * 0.62), 9.45); g.lineTo(X(s * 0.26), 9.45); g.bezierCurveTo(X(s * 0.24), 8.9, X(s * 0.28), 8.4, X(s * 0.32), 7.95); g.bezierCurveTo(X(s * 0.26), 7.4, X(s * 0.1), 7.1, X(s * 0.08), 6.8); g.closePath(); };
    fs(g, leg, s > 0 ? c.skinShade : c.skin); so(g, g => { g.moveTo(X(s * 0.42), 7.95); g.quadraticCurveTo(X(s * 0.55), 7.87, X(s * 0.68), 7.95); }, L * 0.5, c.skinDeep);
    fs(g, g => g.ellipse(X(s * 0.45), 9.8, 0.28, 0.07, 0, 0, TAU), '#e8e4dc', L * 0.6); fs(g, g => { g.moveTo(X(s * 0.24), 9.78); g.bezierCurveTo(X(s * 0.23), 9.4, X(s * 0.66), 9.4, X(s * 0.66), 9.78); g.closePath(); }, s > 0 ? c.skinShade : c.skin, L * 0.8); }
  const nk = g => { g.moveTo(X(-1.0), 5.2); g.lineTo(X(1.0), 5.2); g.bezierCurveTo(X(1.04), 5.8, X(1.08), 6.6, X(1.06), 7.25); g.lineTo(X(0.1), 7.25); g.lineTo(X(0.04), 6.2); g.lineTo(X(-0.04), 6.2); g.lineTo(X(-0.1), 7.25); g.lineTo(X(-1.06), 7.25); g.bezierCurveTo(X(-1.08), 6.6, X(-1.04), 5.8, X(-1.0), 5.2); g.closePath(); };
  fs(g, nk, F.niker); clipTo(g, nk, () => { g.fillStyle = F.nikerS; g.fillRect(X(0.5), 5.1, 1, 2); for (const s of [-1, 1]) fs(g, g => g.rect(X(s * 0.3) - (s < 0 ? 0.36 : 0), 5.5, 0.36, 0.4), s > 0 ? F.nikerS : F.niker, L * 0.6); });
  for (const s of [-1, 1]) { const sx = v => X(s * v);
    const arm = g => { g.moveTo(sx(0.9), 2.47); g.bezierCurveTo(sx(1.0), 2.45, sx(1.1), 2.52, sx(1.16), 2.64); g.bezierCurveTo(sx(1.33), 2.9, sx(1.42), 3.4, sx(1.44), 3.9); g.bezierCurveTo(sx(1.46), 4.4, sx(1.45), 4.75, sx(1.42), 5.0); g.bezierCurveTo(sx(1.38), 5.5, sx(1.33), 5.8, sx(1.3), 6.05);
      g.lineTo(sx(1.06), 6.05); g.bezierCurveTo(sx(1.06), 5.6, sx(1.06), 5.2, sx(1.08), 4.75); g.bezierCurveTo(sx(1.06), 4.2, sx(1.02), 3.7, sx(1.0), 3.35); g.bezierCurveTo(sx(0.97), 3.0, sx(0.93), 2.7, sx(0.9), 2.47); g.closePath(); };
    fs(g, arm, s > 0 ? c.skinShade : c.skin); clipTo(g, arm, () => { fillNoStroke(g, g => g.rect(X(-3), 0, 6, 3.85), s > 0 ? c.clothShade : c.cloth); so(g, g => { g.moveTo(X(-3), 3.85); g.lineTo(X(3), 3.85); }, L); so(g, g => { g.moveTo(sx(1.1), 4.72); g.quadraticCurveTo(sx(1.25), 4.8, sx(1.38), 4.74); }, L * 0.6, 'rgba(0,0,0,0.35)'); });
    so(g, arm); hand(g, c, X(s * 1.18), 6.0, s, F, false); }
  const t = g => { g.moveTo(X(-0.27), 2.3); g.bezierCurveTo(X(-0.6), 2.38, X(-0.85), 2.44, X(-0.98), 2.52); g.bezierCurveTo(X(-1.04), 2.9, X(-1.02), 3.3, X(-0.98), 3.6); g.lineTo(X(-1.0), 5.35); g.lineTo(X(1.0), 5.35); g.lineTo(X(0.98), 3.6); g.bezierCurveTo(X(1.02), 3.3, X(1.04), 2.9, X(0.98), 2.52); g.bezierCurveTo(X(0.85), 2.44, X(0.6), 2.38, X(0.27), 2.3); g.closePath(); };
  fs(g, t, c.cloth); clipTo(g, t, () => { g.fillStyle = c.clothShade; g.fillRect(X(0.5), 2, 1, 3.5); so(g, g => { g.moveTo(X(-1), 2.85); g.quadraticCurveTo(X(0), 2.95, X(1), 2.85); }, L * 0.6); so(g, g => { g.moveTo(X(0), 2.9); g.lineTo(X(0), 3.15); }, L * 0.5, 'rgba(0,0,0,0.35)'); so(g, g => { g.moveTo(X(-1), 5.25); g.lineTo(X(1), 5.25); }, L * 0.5, 'rgba(0,0,0,0.35)'); });
  fs(g, g => { g.moveTo(X(-0.3), 2.2); g.quadraticCurveTo(X(0), 2.3, X(0.3), 2.2); g.lineTo(X(0.32), 2.38); g.quadraticCurveTo(X(0), 2.48, X(-0.32), 2.38); g.closePath(); }, c.cloth, L * 0.8); // collar
  const neck = g => { g.moveTo(X(-0.22), 1.3); g.lineTo(X(-0.24), 2.3); g.lineTo(X(0.24), 2.3); g.lineTo(X(0.22), 1.3); g.closePath(); };
  fs(g, neck, c.skin); clipTo(g, neck, () => { g.fillStyle = c.skinShade; g.fillRect(X(0.08), 1.3, 0.4, 1.1); }); so(g, g => { g.moveTo(X(-0.23), 2.0); g.quadraticCurveTo(X(0), 2.08, X(0.23), 2.0); }, L * 1.8, '#0e0c0c'); // thread round the neck
  g.restore(); L = 0.018;
  for (const s of [-1, 1]) { const x = X(s * 0.56 * 1.07); fs(g, g => { g.moveTo(x, 1.2); g.bezierCurveTo(x + s * 0.12, 1.13, x + s * 0.14, 1.4, x + s * 0.04, 1.53); g.lineTo(x - s * 0.02, 1.5); g.closePath(); }, s > 0 ? c.skinShade : c.skin, L * 0.8); }
  const h = g => { g.moveTo(X(-0.62), 1.45); g.bezierCurveTo(X(-0.7), 0.7, X(-0.42), 0.38, X(0), 0.36); g.bezierCurveTo(X(0.42), 0.38, X(0.7), 0.7, X(0.62), 1.45); g.bezierCurveTo(X(0.52), 1.72, X(0.3), 1.84, X(0), 1.86); g.bezierCurveTo(X(-0.3), 1.84, X(-0.52), 1.72, X(-0.62), 1.45); g.closePath(); };
  fs(g, h, c.hairCol); clipTo(g, h, () => { for (let i = -8; i <= 8; i++) so(g, g => { g.moveTo(X(i * 0.03), 0.5); g.quadraticCurveTo(X(i * 0.07), 1.2, X(i * 0.06), 1.9); }, L * 0.4, 'rgba(255,255,255,0.13)'); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X(0.25), 0.3, 1, 2); });
  for (const [x, a, l] of [[-0.1, -1.6, 0.13], [0.15, -1.2, 0.15], [0.35, -0.8, 0.09]]) fs(g, g => { const y = 0.4; g.moveTo(X(x - 0.05), y + 0.04); g.quadraticCurveTo(X(x + Math.cos(a) * l * 0.4), y + Math.sin(a) * l * 0.6, X(x + Math.cos(a) * l), y + Math.sin(a) * l); g.quadraticCurveTo(X(x + Math.cos(a) * l * 0.2 + 0.03), y + Math.sin(a) * l * 0.2, X(x + 0.05), y + 0.04); g.closePath(); }, c.hairCol, L * 0.8);
  g.restore();
}

// ---------------- entry ----------------
export function drawFigure(g, c, view, expr = 'neutral') {
  const F = figOf(c); const oldLW = setLW(0.018); L = 0.018;
  g.lineJoin = 'round'; g.lineCap = 'round';
  const [fFront, fSide, fBack] = F.child ? [childFront, childSide, childBack] : F.bottom === 'salwar' ? [frontSalwar, sideSalwar, backSalwar] : F.top === 'shirt' ? [frontShirtMan, sideFigure, backFigure] : [frontFigure, sideFigure, backFigure];
  if (view === 'front') fFront(g, c, F, expr);
  else if (view === 'back') fBack(g, c, F);
  else { g.save(); if (view === 'left') { g.translate(2 * X0, 0); g.scale(-1, 1); } fSide(g, c, F, expr); g.restore(); }
  L = 0.018;
  setLW(oldLW);
}
