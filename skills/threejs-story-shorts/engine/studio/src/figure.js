// Full-body turnaround figures (front / side / back) in the same ink + cel-shade + hatch look as the busts.
// FRONT re-uses the approved bust for head + chest (so the face/clothes never drift), and continues the body below it.
// SIDE + BACK are drawn new from the same colours, jewellery and headwear.
import { legGeom, gaitOf, fitAmp, anglesAt, armAngles, ARM, legPoint, groundShift } from './motion.js';
import { drawBustLayer, fillStroke, strokeOnly, clipTo, hatch as hatchRaw, K, setLW, braid, ribbonBow, CHILD_K, CHILD_AY, checkCloth, FROCK_W, frockPrint, puffSleeve, mapHead34, mapBody34, drawWarped34 } from './bust.js';
import { pahadiTopi, bobSide, bobRear } from './pahadi.js';
import { TAU, rng } from './lib.js';
// drapes built from refs (SKILL 4w): bengali (laal-paar), nivi (UP / Hindi belt / generic), garhwali (angra + patka + dhantu)
const NIVI = c => c.drape === 'bengali' || c.drape === 'nivi' || c.drape === 'garhwali';


export const FW = 6.0, FH = 11.5; /* 6 wide (was 5): a full stride + trailing saree fit inside the texture; the body line stays at FW/2 */ const X0 = 2.0; const PADX = (FW - 4.0) / 2; // canvas units; head centre x (drawn 0.5 in from the left: room for wider builds)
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
  munni:  { kind: 'girl', child: true, frock: true },
};
FIG.chhotuFake = FIG.chhotu;
FIG.ramu = { kind: 'man', top: 'shirt', plain: true, legs: 'trousers', trouser: '#e2dccc', trouserS: '#bfb7a4', foot: 'chappal', churi: '#e2dccc', churiS: '#bfb7a4', shoe: '#3a2a1e', shoeS: '#2a1e14' };
FIG.bittu = { kind: 'man', child: true, niker: '#4a4a58', nikerS: '#34343e' };
export const figOf = c => FIG[c.fig || c.name] || FIG[c.name.replace(/Veil|Young/, '')];
const dark = (c) => 'rgba(0,0,0,0.25)';

// ---------------- hands ----------------
// Proportional 2D animation hands (~0.74u wrist-to-middle-tip, palm wider than wrist, distinct separated thumb + rounded fingers: Mn3ZEHMDx1Q f_004/f_031)
function handFinger(g, x0, y0, x1, y1, r0, r1, bend, col, lw = L) { // clean parallel capsule finger extending organically from palm (soft round tip, never sharp claws)
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len; // normal perpendicular to finger axis
  const mx = (x0 + x1) * 0.5 + bend, my = (y0 + y1) * 0.5, rm = (r0 + r1) * 0.5;
  const ang = Math.atan2(dy, dx);
  const p = g => { g.moveTo(x0 - nx * r0, y0 - ny * r0); g.quadraticCurveTo(mx - nx * rm, my - ny * rm, x1 - nx * r1, y1 - ny * r1);
    g.arc(x1, y1, r1, ang - Math.PI / 2, ang + Math.PI / 2, false);
    g.quadraticCurveTo(mx + nx * rm, my + ny * rm, x0 + nx * r0, y0 + ny * r0); g.closePath(); };
  fillNoStroke(g, p, col);
  so(g, g => { g.moveTo(x0 - nx * r0, y0 - ny * r0); g.quadraticCurveTo(mx - nx * rm, my - ny * rm, x1 - nx * r1, y1 - ny * r1);
    g.arc(x1, y1, r1, ang - Math.PI / 2, ang + Math.PI / 2, false);
    g.quadraticCurveTo(mx + nx * rm, my + ny * rm, x0 + nx * r0, y0 + ny * r0); }, lw * 0.85);
}
function hand(g, c, x, y, s, F, thumbFront = true) {
  const U = (u, v) => [x + s * u, y + v];
  const sk = s > 0 ? c.skinShade : c.skin, skSh = s > 0 ? c.skinDeep : c.skinShade;
  // relaxed natural 5-finger splay clearly fanned apart in open air (inspired by 2D turnaround hand sheets)
  const fSpec = [
    [ 0.112, 0.30,  0.178, 0.56, 0.025, 0.020,  0.014, skSh],
    [ 0.056, 0.33,  0.095, 0.67, 0.028, 0.022,  0.012, skSh],
    [ 0.002, 0.34,  0.022, 0.74, 0.030, 0.024,  0.008, sk],
    [-0.054, 0.32, -0.052, 0.67, 0.028, 0.023,  0.004, sk],
  ];
  const df = ([u0, v0, u1, v1, r0, r1, b, col]) => handFinger(g, x + s * u0, y + v0, x + s * u1, y + v1, r0, r1, s * b, col);
  const palm = g => { g.moveTo(...U(-0.105, -0.01)); g.bezierCurveTo(...U(-0.132, 0.11), ...U(-0.138, 0.22), ...U(-0.092, 0.34));
    g.lineTo(...U(0.128, 0.32)); g.bezierCurveTo(...U(0.150, 0.20), ...U(0.142, 0.10), ...U(0.105, -0.01)); g.closePath(); };
  if (thumbFront) {
    df(fSpec[0]); df(fSpec[1]);
    fillNoStroke(g, palm, sk);
    clipTo(g, palm, () => { g.fillStyle = 'rgba(0,0,0,0.12)'; P(g, g => g.rect(x + s * 0.04, y - 0.02, s * 0.16, 0.4)); g.fill();
      if (F.mehendi) { g.fillStyle = 'rgba(120,30,20,0.65)'; P(g, g => g.arc(...U(-0.01, 0.20), 0.045, 0, TAU)); g.fill(); } });
    so(g, g => { g.moveTo(...U(0.105, -0.01)); g.bezierCurveTo(...U(0.142, 0.10), ...U(0.150, 0.20), ...U(0.128, 0.32)); });
    so(g, g => { g.moveTo(...U(-0.105, -0.01)); g.lineTo(...U(-0.122, 0.09)); });
    df(fSpec[2]); df(fSpec[3]);
    // clearly separated splayed thumb on body side with crisp U-gap
    const th = g => { g.moveTo(...U(-0.105, 0.06)); g.bezierCurveTo(...U(-0.205, 0.14), ...U(-0.225, 0.27), ...U(-0.185, 0.39));
      g.bezierCurveTo(...U(-0.160, 0.43), ...U(-0.118, 0.40), ...U(-0.115, 0.34)); g.bezierCurveTo(...U(-0.112, 0.27), ...U(-0.095, 0.19), ...U(-0.052, 0.14)); g.closePath(); };
    fillNoStroke(g, th, sk);
    so(g, g => { g.moveTo(...U(-0.112, 0.06)); g.bezierCurveTo(...U(-0.205, 0.14), ...U(-0.225, 0.27), ...U(-0.185, 0.39));
      g.bezierCurveTo(...U(-0.160, 0.43), ...U(-0.118, 0.40), ...U(-0.115, 0.34)); g.bezierCurveTo(...U(-0.112, 0.28), ...U(-0.100, 0.23), ...U(-0.090, 0.21)); }, L * 0.9);
  } else {
    const thBk = g => { g.moveTo(...U(-0.108, 0.08)); g.bezierCurveTo(...U(-0.188, 0.15), ...U(-0.205, 0.27), ...U(-0.165, 0.37)); g.bezierCurveTo(...U(-0.140, 0.40), ...U(-0.100, 0.37), ...U(-0.100, 0.30)); g.closePath(); };
    fs(g, thBk, skSh, L * 0.85);
    df(fSpec[0]); df(fSpec[1]); df(fSpec[2]); df(fSpec[3]);
    fillNoStroke(g, palm, sk);
    so(g, g => { g.moveTo(...U(0.105, -0.01)); g.bezierCurveTo(...U(0.142, 0.10), ...U(0.150, 0.20), ...U(0.128, 0.32)); });
    so(g, g => { g.moveTo(...U(-0.105, -0.01)); g.bezierCurveTo(...U(-0.132, 0.11), ...U(-0.138, 0.22), ...U(-0.092, 0.34)); });
  }
}
function bangles(g, c, x, y, w, F, s) { // stacked bangles on the wrist, y = wrist line (bangles sit just above the hand)
  if (!F.bangle) return;
  const sets = { chooda: ['#b0142a', '#f4efe2', '#b0142a', '#b0142a', '#f4efe2', '#b0142a', '#e6b040'], glass: ['#2e8a4a', '#e2b040', '#2e8a4a', '#2e8a4a'], red: ['#b0142a', '#e2b040', '#b0142a', '#b0142a'], old: ['#5e1a20', '#8a7a44', '#5e1a20', '#8a7a44'], shankhapola: ['#f4efe6', '#f4efe6', '#c4162a', '#f4efe6', '#3a3634'], shankha: ['#f4efe6', '#ece6da'] }[F.bangle];
  const hb = F.bangle === 'shankhapola' ? 0.05 : null;
  const h = hb || (F.bangle === 'chooda' ? 0.055 : 0.04);
  sets.forEach((col, i) => { const yy = y - 0.02 - i * h; fs(g, g => g.ellipse(x, yy, w, h * 0.62, 0, 0, TAU), col, L * 0.6);
    if (s > 0) { g.fillStyle = 'rgba(0,0,0,0.22)'; P(g, g => g.ellipse(x + w * 0.45, yy, w * 0.55, h * 0.55, 0, 0, TAU)); g.fill(); } });
}

// ---------------- FRONT ----------------
function armFront(g, c, s, sleeve, sleeveS, cuffY, F, opts = {}) {
  // full arm (sleeve from the shoulder down to cuffY, then skin forearm/wrist to 6.05, then the hand)
  const sx = v => X(s * v);
  const top = 2.53; const clipTop = opts.top; if (clipTop) { g.save(); P(g, g => g.rect(-1, clipTop, FW + 2, FH)); g.clip(); }
  const arm = g => { g.moveTo(sx(0.88), top); g.bezierCurveTo(sx(1.04), top + 0.04, sx(1.16), 2.66, sx(1.24), 2.86); g.bezierCurveTo(sx(1.36), 3.16, sx(1.42), 3.45, sx(1.44), 3.9);
    g.bezierCurveTo(sx(1.46), 4.4, sx(1.45), 4.75, sx(1.42), 5.0); g.bezierCurveTo(sx(1.38), 5.5, sx(1.33), 5.8, sx(1.29), 6.04);
    g.lineTo(sx(1.07), 6.04); g.bezierCurveTo(sx(1.06), 5.6, sx(1.06), 5.2, sx(1.08), 4.75); g.bezierCurveTo(sx(1.06), 4.2, sx(1.02), 3.7, sx(1.0), 3.35);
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
      for (const s of [-1, 1]) { const leg = g => { g.moveTo(X(s * 0.9), 5.3); g.bezierCurveTo(X(s * 0.92), 6.4, X(s * 0.84), 7.6, X(s * 0.76), 8.4); g.bezierCurveTo(X(s * 0.7), 9.3, X(s * 0.64), 10.2, X(s * 0.62), 10.74);
          g.quadraticCurveTo(X(s * 0.42), 10.86, X(s * 0.2), 10.76); g.bezierCurveTo(X(s * 0.18), 10.0, X(s * 0.17), 9.0, X(s * 0.16), 8.4); g.bezierCurveTo(X(s * 0.12), 7.4, X(s * 0.06), 6.6, X(0), 6.15); g.lineTo(X(0), 5.3); g.closePath(); };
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
    // saree (user refs): the wrap follows the body - waist, round hips, then a gentle taper to the ankles and a small flare at the hem
    const skirt = leh ? g => { g.moveTo(X(-0.76), 4.5); g.lineTo(X(0.76), 4.5); g.bezierCurveTo(X(0.92), 5.0, X(1.0), 5.5, X(1.0), 5.9); g.bezierCurveTo(X(hemW * 0.95), 8, X(hemW), 10, X(hemW), 10.95);
      g.quadraticCurveTo(X(hemW), 11.08, X(hemW - 0.12), 11.10); g.quadraticCurveTo(X(0), 11.2, X(-(hemW - 0.12)), 11.10); g.quadraticCurveTo(X(-hemW), 11.08, X(-hemW), 10.95); g.bezierCurveTo(X(-hemW), 10, X(-hemW * 0.95), 8, X(-1.0), 5.9); g.bezierCurveTo(X(-1.0), 5.5, X(-0.92), 5.0, X(-0.76), 4.5); g.closePath(); }
      : g => { g.moveTo(X(-0.76), 4.5); g.lineTo(X(0.76), 4.5); g.bezierCurveTo(X(0.94), 4.95, X(1.04), 5.4, X(1.04), 5.8); g.bezierCurveTo(X(1.02), 7.4, X(0.92), 9.2, X(0.9), 10.12); g.quadraticCurveTo(X(0.93), 10.28, X(0.95), 10.36);
      g.quadraticCurveTo(X(0.95), 10.43, X(0.82), 10.45); g.quadraticCurveTo(X(0), 10.52, X(-0.82), 10.45); g.quadraticCurveTo(X(-0.95), 10.43, X(-0.95), 10.36); g.quadraticCurveTo(X(-0.93), 10.28, X(-0.9), 10.12); g.bezierCurveTo(X(-0.92), 9.2, X(-1.02), 7.4, X(-1.04), 5.8); g.bezierCurveTo(X(-1.04), 5.4, X(-0.94), 4.95, X(-0.76), 4.5); g.closePath(); };
    // sculpted slender lower calves + ankles + 5-toe feet below the saree hem
    if (!leh) for (const s of [-1, 1]) {
      drawAnkleShin(g, c, X(s * 0.34), 10.15, 10.72, s > 0 ? c.skinShade : c.skin, 0.145, 0.112);
      chappalFront(g, c, s, X(s * 0.34), 11.2, null, null, 1, F.alta);
    }
    fs(g, skirt, sk);
    clipTo(g, skirt, () => {
      if (leh) { // kalis (panels), booti, two gold bands
        for (let i = -6; i <= 6; i++) so(g, g => { g.moveTo(X(i * 0.12), 4.6); g.quadraticCurveTo(X(i * 0.2), 8, X(i * 0.27), 11.1); }, L * 0.5, 'rgba(60,0,10,0.45)');
        const R = rng(12); g.fillStyle = '#e6b040'; for (let i = 0; i < 140; i++) { const y = 5 + R() * 4.6, w = 0.76 + (y - 4.5) / 6.5 * (hemW - 0.76); const x = X((R() * 2 - 1) * w * 0.95); P(g, g => { g.moveTo(x, y - 0.035); g.lineTo(x + 0.025, y); g.lineTo(x, y + 0.035); g.lineTo(x - 0.025, y); g.closePath(); }); g.fill(); }
        for (const [y, h] of [[10.45, 0.62], [9.7, 0.14]]) { fs(g, g => g.rect(X(-2), y, 4, h), bord, L * 0.7); g.fillStyle = 'rgba(120,60,0,0.5)'; for (let x = -1.7; x < 1.7; x += 0.12) { P(g, g => g.arc(X(x), y + h / 2, h * 0.22, 0, TAU)); g.fill(); } }
      } else if (NIVI(c)) { // user refs (7 Dec): pleats gathered at the front centre, fanning out a little to the hem; the wrap hugs
        // the hips and a soft diagonal fold runs from the right hip; broad border ONLY at the hem (no stripe down the front)
        const bw = c.borderW || 0.13;
        for (let i = 0; i < 7; i++) { const x0 = -0.2 + i * 0.05, x1 = -0.55 + i * 0.13; so(g, g => { g.moveTo(X(x0), 4.6); g.bezierCurveTo(X(x0), 6.6, X(x1), 8.6, X(x1), 11.1); }, L * 0.55, 'rgba(0,0,0,0.32)'); }
        g.fillStyle = 'rgba(0,0,0,0.1)'; P(g, g => { g.moveTo(X(-0.2), 4.6); g.bezierCurveTo(X(-0.2), 6.6, X(-0.55), 8.6, X(-0.55), 11.1); g.lineTo(X(-0.42), 11.1); g.bezierCurveTo(X(-0.42), 8.6, X(-0.15), 6.6, X(-0.15), 4.6); g.closePath(); }); g.fill();
        for (const [y0, y1] of [[5.2, 7.4], [5.9, 8.6]]) so(g, g => { g.moveTo(X(0.95), y0); g.quadraticCurveTo(X(0.6), (y0 + y1) / 2 - 0.3, X(0.25), y1); }, L * 0.5, 'rgba(0,0,0,0.25)');
        const hy = 11.0 - bw * 1.6;
        fs(g, g => { g.moveTo(X(-2), hy); g.quadraticCurveTo(X(0), hy + 0.1, X(2), hy); g.lineTo(X(2), 11.3); g.lineTo(X(-2), 11.3); g.closePath(); }, bord, L * 0.7);
        so(g, g => { g.moveTo(X(-2), hy + bw * 0.45); g.quadraticCurveTo(X(0), hy + 0.1 + bw * 0.45, X(2), hy + bw * 0.45); }, L * 0.45, 'rgba(0,0,0,0.35)');
      } else { // saree: pleat fan at front centre, border at hem and along the pleats
        for (let i = 0; i < 9; i++) { const x0 = -0.12 + i * 0.045, x1 = -0.5 + i * 0.13; so(g, g => { g.moveTo(X(x0), 4.55); g.bezierCurveTo(X(x0), 6.5, X(x1), 8.5, X(x1), 10.48); }, L * 0.6, 'rgba(0,0,0,0.4)'); }
        fs(g, g => { g.moveTo(X(-2), 10.16); g.lineTo(X(2), 10.16); g.lineTo(X(2), 10.66); g.lineTo(X(-2), 10.66); g.closePath(); }, bord, L * 0.7);
      }
      g.fillStyle = 'rgba(0,0,0,0.24)'; P(g, g => { g.moveTo(X(0.5), 4.4); g.bezierCurveTo(X(0.62), 6, X(hemW * 0.55), 9, X(hemW * 0.58), 11.3); g.lineTo(X(2), 11.3); g.lineTo(X(2), 4.4); g.closePath(); }); g.fill();
      hatch(g, [X(0.55), 4.6, 1.2, 6.5], { angle: Math.PI / 2, gap: 0.03, lw: 0.005, col: 'rgba(0,0,0,0.14)' });
    });
    if (F.payal && !leh) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) fs(g, g => g.arc(X(s * (0.24 + i * 0.04)), 10.60, 0.017, 0, TAU), '#e4c268', L * 0.3);
  }
  if (!isMan && !NIVI(c)) for (const s of [-1, 1]) {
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
  if (!isMan && NIVI(c)) for (const s of [-1, 1]) { bangles(g, c, X(s * 1.18), 6.05, 0.15, F, s); hand(g, c, X(s * 1.18), 6.0, s, F, true); } // arms are free (drawn whole in the bust): only wrists + hands here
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
    g.bezierCurveTo(X(0.47), 2.16, X(0.38), 2.2, X(0.26), 2.2); g.bezierCurveTo(X(0.16), 2.22, X(0.12), 2.32, X(0.13), 2.45); g.lineTo(X(0.17), 2.85); g.lineTo(X(-0.27), 2.85);
    g.bezierCurveTo(X(-0.26), 2.5, X(-0.27), 2.2, X(-0.4), 1.98); g.bezierCurveTo(X(-0.5), 1.9, X(-0.47), 1.92, X(-0.45), 1.95); g.bezierCurveTo(X(-0.66), 1.7, X(-0.72), 1.1, X(-0.55), 0.75); g.bezierCurveTo(X(-0.38), 0.5, X(-0.05), 0.42, X(0.2), 0.52); g.closePath(); };
  fs(g, head, c.skin, L * 1.1);
  clipTo(g, head, () => {
    // neck + under-jaw shadow, back of head shade
    // only a band of shadow under the jaw + the back of the neck (a fully shaded neck block read as a squashed face)
    const jaw = g => { g.moveTo(X(-0.15), 1.62); g.bezierCurveTo(X(-0.05), 1.95, X(0.12), 2.12, X(0.3), 2.2); g.lineTo(X(0.3), 2.42); g.bezierCurveTo(X(0.1), 2.36, X(-0.12), 2.2, X(-0.3), 1.95); g.closePath(); };
    clipTo(g, jaw, () => { g.fillStyle = c.skinShade; g.fillRect(X(-0.6), 1.6, 1, 1.4); hatch(g, [X(-0.3), 1.9, 0.6, 0.55], { angle: Math.PI / 2, gap: 0.026, lw: 0.0045, col: c.hatch, seed: 5 }); });
    g.fillStyle = c.skinShade; P(g, g => { g.moveTo(X(-0.4), 1.95); g.bezierCurveTo(X(-0.28), 2.2, X(-0.22), 2.5, X(-0.2), 2.9); g.lineTo(X(-0.5), 2.9); g.lineTo(X(-0.5), 1.95); g.closePath(); }); g.fill();
    g.fillStyle = c.skinShade; P(g, g => { g.moveTo(X(-0.25), 0.4); g.bezierCurveTo(X(-0.3), 1.0, X(-0.3), 1.4, X(-0.2), 1.7); g.lineTo(X(-0.9), 1.7); g.lineTo(X(-0.9), 0.4); g.closePath(); }); g.fill();
    g.fillStyle = c.blush || 'rgba(200,90,70,0.16)'; P(g, g => g.ellipse(X(0.27), 1.58, 0.11, 0.07, 0, 0, TAU)); g.fill();
    if (c.stubble) { const R = rng(4); g.fillStyle = 'rgba(30,20,15,0.25)'; for (let i = 0; i < 500; i++) { const x = X(-0.05 + R() * 0.55), y = 1.65 + R() * 0.55; if (y > 1.6 + (x - X0) * 0.1) g.fillRect(x, y, 0.006, 0.006); } }
    if (c.age) { for (let i = 0; i < 3; i++) so(g, g => { g.moveTo(X(0.3), 0.86 + i * 0.05); g.quadraticCurveTo(X(0.4), 0.84 + i * 0.05, X(0.47), 0.88 + i * 0.05); }, L * 0.4, c.skinDeep);
      so(g, g => { g.moveTo(X(0.46), 1.66); g.quadraticCurveTo(X(0.36), 1.74, X(0.4), 1.86); }, L * 0.5, c.skinDeep); so(g, g => { g.moveTo(X(0.3), 1.4); g.quadraticCurveTo(X(0.37), 1.43, X(0.44), 1.4); }, L * 0.4, c.skinDeep); so(g, g => { g.moveTo(X(0.23), 1.3); g.lineTo(X(0.29), 1.27); g.moveTo(X(0.23), 1.34); g.lineTo(X(0.29), 1.33); }, L * 0.35, c.skinDeep); }
  });
  // ear
  const ear = g => { g.moveTo(X(-0.02), 1.2); g.bezierCurveTo(X(-0.2), 1.1, X(-0.26), 1.5, X(-0.06), 1.56); g.bezierCurveTo(X(-0.02), 1.5, X(0.0), 1.3, X(-0.02), 1.2); g.closePath(); };
  so(g, g => { g.moveTo(X(-0.1), 1.6); g.bezierCurveTo(X(-0.02), 1.92, X(0.12), 2.1, X(0.28), 2.19); }, L * 0.55, c.skinDeep); // jawline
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
function profileHair0(g, c, F, front) {
  if (c.hair === 'bob') bobSide(g, X, c, L);
  if (c.hair === 'munjya') {
    so(g, g => { g.moveTo(X(0.28), 0.65); g.quadraticCurveTo(X(-0.15), 0.44, X(-0.56), 0.72); }, L * 0.5, 'rgba(30,25,22,0.45)');
    const tf = g => { g.moveTo(X(-0.24), 0.52); g.bezierCurveTo(X(-0.48), 0.36, X(-0.74), 0.20, X(-0.70), 0.44); g.bezierCurveTo(X(-0.68), 0.56, X(-0.44), 0.60, X(-0.22), 0.56); g.closePath(); };
    fs(g, tf, c.hairCol, L);
    so(g, g => { g.moveTo(X(-0.26), 0.49); g.lineTo(X(-0.26), 0.56); }, L * 1.1, '#c82424');
  }
  if (c.hair === 'keralaBun') {
    const h = g => { g.moveTo(X(0.36), 0.72); g.bezierCurveTo(X(0.3), 0.42, X(0.0), 0.34, X(-0.3), 0.4); g.bezierCurveTo(X(-0.66), 0.5, X(-0.76), 0.95, X(-0.72), 1.4); g.bezierCurveTo(X(-0.7), 1.68, X(-0.56), 1.88, X(-0.38), 1.94);
      g.lineTo(X(-0.24), 1.78); g.bezierCurveTo(X(-0.18), 1.55, X(-0.16), 1.38, X(-0.12), 1.2); g.lineTo(X(0.05), 1.16); g.bezierCurveTo(X(0.12), 0.96, X(0.24), 0.84, X(0.36), 0.72); g.closePath(); };
    fs(g, h, c.hairCol, L);
    fs(g, g => g.ellipse(X(-0.76), 1.55, 0.24, 0.22, -0.2, 0, TAU), c.hairCol, L);
    so(g, g => { g.moveTo(X(-0.86), 1.46); g.quadraticCurveTo(X(-0.76), 1.56, X(-0.66), 1.66); }, L * 0.5, 'rgba(0,0,0,0.3)');
  }
  if (c.hair === 'keralaLong') {
    const h = g => { g.moveTo(X(0.36), 0.72); g.bezierCurveTo(X(0.3), 0.42, X(0.0), 0.34, X(-0.32), 0.4); g.bezierCurveTo(X(-0.68), 0.5, X(-0.8), 1.0, X(-0.84), 1.9); g.bezierCurveTo(X(-0.88), 2.7, X(-0.9), 3.4, X(-0.82), 4.0);
      g.lineTo(X(-0.46), 4.0); g.bezierCurveTo(X(-0.42), 3.2, X(-0.38), 2.4, X(-0.28), 1.75); g.lineTo(X(-0.16), 1.22); g.lineTo(X(0.05), 1.16); g.bezierCurveTo(X(0.12), 0.96, X(0.24), 0.84, X(0.36), 0.72); g.closePath(); };
    fs(g, h, c.hairCol, L);
    clipTo(g, h, () => { for (let i = 0; i < 6; i++) so(g, g => { g.moveTo(X(-0.48 - i * 0.06), 0.7 + i * 0.06); g.quadraticCurveTo(X(-0.65 - i * 0.04), 2.2, X(-0.56 - i * 0.05), 3.95); }, L * 0.4, 'rgba(255,255,255,0.12)'); });
    for (const [fx, fy] of [[X(-0.52), 1.32], [X(-0.6), 1.45]]) fs(g, g => g.arc(fx, fy, 0.05, 0, TAU), '#f8f6ee', L * 0.4);
  }
  if (NIVI(c) && (c.hair === 'keralaBun' || c.hair === 'keralaLong')) {
    const bord = c.odhniBorder || '#c99632', bw = (c.borderW || 0.13) * 1.4;
    const pf = g => { g.moveTo(X(-0.12), 2.42); g.bezierCurveTo(X(-0.42), 2.55, X(-0.52), 3.2, X(-0.54), 4.0); g.lineTo(X(-0.6), 7.5); g.lineTo(X(-0.32), 7.55); g.lineTo(X(-0.22), 4.0); g.bezierCurveTo(X(-0.18), 3.2, X(-0.08), 2.7, X(0.05), 2.52); g.closePath(); };
    fs(g, pf, c.odhni);
    clipTo(g, pf, () => { so(g, g => { g.moveTo(X(-0.6), 7.45); g.lineTo(X(-0.32), 7.5); }, bw, bord); so(g, g => { g.moveTo(X(-0.54), 4.0); g.lineTo(X(-0.6), 7.5); }, bw * 0.7, bord); });
    so(g, pf, L);
  }
  if ((c.hair === 'male' && (!c.headCloth || c.gam)) || c.hair === 'plaits') {
    const h = g => { g.moveTo(X(0.36), 0.72); g.bezierCurveTo(X(0.3), 0.42, X(0.0), 0.33, X(-0.3), 0.4); g.bezierCurveTo(X(-0.66), 0.5, X(-0.76), 0.95, X(-0.72), 1.4); g.bezierCurveTo(X(-0.7), 1.7, X(-0.6), 1.85, X(-0.48), 1.92);
      g.lineTo(X(-0.4), 1.85); g.bezierCurveTo(X(-0.3), 1.65, X(-0.24), 1.45, X(-0.2), 1.22); g.lineTo(X(0.0), 1.18); g.lineTo(X(0.02), 1.36); g.lineTo(X(0.08), 1.36); g.bezierCurveTo(X(0.1), 1.1, X(0.2), 0.9, X(0.36), 0.72); g.closePath(); };
    fs(g, h, c.hairCol, L);
    if (c.hairStyle === 'receding' || c.hairStyle === 'bald') clipTo(g, h, () => { fillNoStroke(g, g => { g.moveTo(X(0.5), 0.2); g.lineTo(X(c.hairStyle === 'bald' ? -0.5 : -0.02), 0.2); g.quadraticCurveTo(X(0.02), 0.62, X(0.5), 0.9); g.closePath(); }, c.skin); so(g, g => { g.moveTo(X(-0.02), 0.32); g.quadraticCurveTo(X(0.04), 0.6, X(0.4), 0.8); }, L * 0.6); }); // same hairline as the front view
    clipTo(g, h, () => { if (c.hair === 'plaits') { for (let r = 0; r < 12; r++) so(g, g => { const y = 0.42 + r * 0.12; g.moveTo(X(0.4), y - 0.1); g.bezierCurveTo(X(0.1), y - 0.12, X(-0.4), y, X(-0.66), y + 0.25 + r * 0.03); }, L * 0.45, 'rgba(255,255,255,0.14)'); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X(-0.9), 0, 0.4, 2); return; } for (let r = 0; r < 9; r++) so(g, g => { const y = 0.48 + r * 0.16; g.moveTo(X(0.4), y); for (let k = 0; k < 14; k++) g.quadraticCurveTo(X(0.36 - k * 0.08), y - 0.04 + (k % 2) * 0.08 + k * 0.012, X(0.32 - k * 0.08), y + k * 0.015); }, L * 0.45, 'rgba(255,255,255,0.16)'); });
  }
  if (c.gam && !c.gamShoulder) { // gamchha in profile: low wrapped cap, knot + short tail behind the ear
    const tail = g => { g.moveTo(X(-0.52), 0.92); g.bezierCurveTo(X(-0.72), 1.05, X(-0.76), 1.35, X(-0.72), 1.6); g.lineTo(X(-0.58), 1.58); g.bezierCurveTo(X(-0.6), 1.35, X(-0.56), 1.1, X(-0.42), 1.0); g.closePath(); };
    fs(g, tail, c.gam); clipTo(g, tail, () => { checkCloth(g, X(-0.8), 0.7, 0.6, 0.9, c.gam, 0.8); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(X(-0.8), 0.7, 0.25, 0.9); }); so(g, tail);
    const m = g => { g.moveTo(X(0.47), 0.95); g.bezierCurveTo(X(0.5), 0.45, X(0.25), 0.17, X(-0.15), 0.15); g.bezierCurveTo(X(-0.6), 0.17, X(-0.8), 0.55, X(-0.74), 1.05); g.bezierCurveTo(X(-0.4), 1.0, X(0.1), 0.92, X(0.47), 0.95); g.closePath(); };
    fs(g, m, c.gam, L * 1.1); clipTo(g, m, () => { checkCloth(g, X(-0.9), 0.1, 1.5, 1.0, c.gam); for (let i = 0; i < 3; i++) { const y = 1.0 - i * 0.24, t = i % 2 ? 0.12 : -0.1; so(g, g => { g.moveTo(X(-0.9), y + t); g.quadraticCurveTo(X(0), y - 0.08, X(0.6), y - t); }, L * 0.9); }
      g.fillStyle = 'rgba(40,0,0,0.3)'; g.fillRect(X(-0.9), 0, 0.5, 1.2); }); so(g, m, L * 1.1);
    { const kn = g => g.ellipse(X(-0.5), 0.92, 0.11, 0.09, 0.3, 0, TAU); fs(g, kn, c.gam, L); clipTo(g, kn, () => checkCloth(g, X(-0.65), 0.8, 0.3, 0.25, c.gam, 0.6)); so(g, kn, L); }
  }
  if (c.headCloth && !(c.gam && !c.gamShoulder)) { // safa in profile: dome bigger at the back, diagonal wraps, kalgi at the front, tail down the back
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
    const bord = c.odhniBorder || '#e2a83a', obw = NIVI(c) ? (c.borderW || 0.13) * 2 : 0.05;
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
      if (NIVI(c)) { const e = c.drape === 'garhwali' ? 3.6 : 7.6; g.bezierCurveTo(X(-0.9), 3.0, X(-0.92), (2 + e) / 2 + 0.6, X(-0.88), e); g.lineTo(X(-0.5), e + 0.15); g.bezierCurveTo(X(-0.46), (2 + e) / 2, X(-0.42), 3.0, X(-0.36), 2.4); } // the pallu hangs down the back to the knee (user refs)
      else { g.bezierCurveTo(X(-0.9), 3.0, X(-0.95), 4.2, X(-1.0), 5.2); g.lineTo(X(-0.58), 5.4); g.bezierCurveTo(X(-0.5), 4.6, X(-0.42), 3.6, X(-0.36), 2.4); }
      g.bezierCurveTo(X(-0.34), 2.0, X(-0.3), 1.6, X(-0.24), 1.28); g.bezierCurveTo(X(-0.1), 1.0, X(0.15), 0.8, X(0.42), 0.62); g.closePath(); };
    fs(g, o, c.odhni);
    clipTo(g, o, () => { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(X(-1.2), 0, 0.55, 7); hatch(g, [X(-1.1), 0.2, 0.7, 5.4], { angle: 0.15, gap: 0.035, col: 'rgba(0,0,0,0.18)' });
      so(g, g => { g.moveTo(X(0.4), 0.64); g.bezierCurveTo(X(0.13), 0.82, X(-0.1), 1.02, X(-0.22), 1.3); g.bezierCurveTo(X(-0.28), 1.6, X(-0.32), 2.0, X(-0.34), 2.4); if (NIVI(c)) { const e = c.drape === 'garhwali' ? 3.6 : 7.6; g.bezierCurveTo(X(-0.4), 3.0, X(-0.46), (2 + e) / 2, X(-0.5), e + 0.15); } else g.bezierCurveTo(X(-0.4), 3.6, X(-0.48), 4.6, X(-0.58), 5.38); }, obw, bord); so(g, NIVI(c) ? g => { const e = c.drape === 'garhwali' ? 3.6 : 7.6; g.moveTo(X(-0.88), e); g.lineTo(X(-0.5), e + 0.15); } : g => { g.moveTo(X(-1.0), 5.2); g.lineTo(X(-0.58), 5.4); }, obw, bord);
      const R = rng(3); g.fillStyle = '#fff3c8'; for (let i = 0; i < 30; i++) { const t = i / 29; P(g, g => g.arc(X(0.36 - t * 0.6), 0.68 + t * 0.62, 0.011, 0, TAU)); g.fill(); } });
    
  }
}
function profileJewels(g, c, F) {
  const gold = c.goldJ || (c.goldJ || '#e2b04a'), gem = c.gem || '#c22a20';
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
  if (isMan) { // (bug till 8 Dec: the torso sat inside the non-lungi branch, so lungi men had no shirt body in side view)
    if (F.legs === 'lungi') lungiSide(g, c, F);
    else for (const far of [1, 0]) { rigLeg(g, far, (g) => { const dx = far ? -0.14 : 0, col = F.legs === 'trousers' ? (far ? F.trouserS : F.trouser) : (far ? F.churiS : F.churi);
      const top = F.legs === 'trousers' ? 5.3 : 7.9;
      const leg = g => { g.moveTo(X(0.48 + dx), top); g.bezierCurveTo(X(0.47 + dx), 6.6, X(0.36 + dx), 7.6, X(0.32 + dx), 8.3); g.bezierCurveTo(X(0.28 + dx), 9.4, X(0.24 + dx), 10.2, X(0.2 + dx), 10.8);
        g.lineTo(X(-0.14 + dx), 10.8); g.bezierCurveTo(X(-0.2 + dx), 10.0, X(-0.36 + dx), 9.3, X(-0.32 + dx), 8.6); g.bezierCurveTo(X(-0.3 + dx), 7.8, X(-0.52 + dx * 0.3), 6.6, X(-0.58), top); g.closePath(); }; // far leg tucked under the hip at the top (no strip behind the shirt)
      fs(g, leg, col);
      clipTo(g, leg, () => { if (F.legs === 'churidar') for (let i = 0; i < 8; i++) so(g, g => { g.moveTo(X(-0.3 + dx), 9.9 + i * 0.11); g.quadraticCurveTo(X(0.0 + dx), 9.95 + i * 0.11, X(0.3 + dx), 9.88 + i * 0.11); }, L * 0.5, 'rgba(90,70,40,0.6)');
        else { so(g, g => { g.moveTo(X(-0.2 + dx), 8.25); g.quadraticCurveTo(X(0.05 + dx), 8.35, X(0.3 + dx), 8.2); }, L * 0.5, 'rgba(0,0,0,0.35)'); g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(X(-0.7 + dx), top, 0.4, 6); } });
      const shoe = F.legs === 'trousers'
        ? g => { g.moveTo(X(-0.18 + dx), 10.72); g.lineTo(X(-0.2 + dx), 11.18); g.lineTo(X(0.64 + dx), 11.18); g.bezierCurveTo(X(0.66 + dx), 11.0, X(0.5 + dx), 10.9, X(0.22 + dx), 10.72); g.closePath(); }
        : g => { g.moveTo(X(-0.16 + dx), 10.75); g.lineTo(X(-0.18 + dx), 11.16); g.lineTo(X(0.6 + dx), 11.16); g.quadraticCurveTo(X(0.78 + dx), 11.1, X(0.74 + dx), 10.95); g.quadraticCurveTo(X(0.6 + dx), 11.05, X(0.2 + dx), 10.82); g.closePath(); };
      if (F.foot === 'chappal') chappalSide(g, c, X(-0.18 + dx), X(0.6 + dx), 11.2, far);
      else { fs(g, shoe, far ? F.shoeS : F.shoe);
      if (F.legs === 'trousers') fs(g, g => g.rect(X(-0.2 + dx), 11.14, 0.86, 0.06), '#1e1610', L * 0.6); }
     }, far ? -0.13 : 0); }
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
    const leh = F.bottom === 'lehenga'; const fr = leh ? 1.2 : 0.56, bk = leh ? -1.25 : -0.56; // saree: hips fuller than the hem (tapered column, user refs)
    const [fr2, bk2] = hemSpread(fr, bk, 10.55, [0.6, 0.8]); if (walking()) walkFeet(g, c, F, true);
    const skirt = g => { g.moveTo(X(0.43), 4.55); g.bezierCurveTo(X(0.52), 5.0, X(0.58), 5.6, X(0.58), 6.0); g.bezierCurveTo(X(fr * 0.95), 8.0, X(fr2), 9.6, X(fr2), 10.38); g.quadraticCurveTo(X((fr2 + bk2) / 2), 10.48, X(bk2), 10.38);
      g.bezierCurveTo(X(bk2 + 0.04), 10.1, X(bk * 0.95 + (bk2 - bk) * 0.55), 8.4, X(-0.62), 6.0); /* trailing hem: one smooth sweep, no wall */ g.bezierCurveTo(X(-0.64), 5.4, X(-0.5), 4.9, X(-0.42), 4.55); g.closePath(); };
    if (!leh && !walking()) {
      drawAnkleShin(g, c, X(0.05), 10.15, 10.72, c.skin, 0.145, 0.110);
      chappalSide(g, c, X(-0.08), X(0.76), 11.2, false, null, null, 1, true, F.alta);
    }
    fs(g, skirt, sk);
    clipTo(g, skirt, () => { g.fillStyle = 'rgba(0,0,0,0.2)'; P(g, g => { g.moveTo(X(-0.2), 4.5); g.bezierCurveTo(X(-0.25), 7, X(bk * 0.5), 9, X(bk * 0.55), 11.2); g.lineTo(X(-3), 11.2); g.lineTo(X(-3), 4.5); g.closePath(); }); g.fill();
      if (leh) { for (let i = -5; i <= 5; i++) so(g, g => { g.moveTo(X(i * 0.08), 4.6); g.quadraticCurveTo(X(i * 0.15), 8, X(i * 0.22), 11.1); }, L * 0.5, 'rgba(60,0,10,0.45)');
        const R = rng(12); g.fillStyle = '#e6b040'; for (let i = 0; i < 90; i++) { const y = 5 + R() * 4.6; const x = X(-0.6 + R() * 1.4 * (0.6 + (y - 5) / 6)); P(g, g => { g.moveTo(x, y - 0.035); g.lineTo(x + 0.025, y); g.lineTo(x, y + 0.035); g.lineTo(x - 0.025, y); g.closePath(); }); g.fill(); }
        for (const [y, h] of [[10.45, 0.62], [9.7, 0.14]]) fs(g, g => g.rect(X(-2), y, 4, h), bord, L * 0.7); }
      else if (NIVI(c)) { for (const [x0, x1] of [[0.25, 0.4], [-0.1, -0.25]]) so(g, g => { g.moveTo(X(x0), 4.9); g.bezierCurveTo(X(x0), 7, X(x1), 9, X(x1), 10.42); }, L * 0.5, 'rgba(0,0,0,0.25)'); fs(g, g => g.rect(X(-2), 10.36 - (c.borderW || 0.13) * 1.6, 4, 0.6), bord, L * 0.7); } // plain wrap, no pleats from the side either
      else { for (let i = 0; i < 5; i++) so(g, g => { g.moveTo(X(0.3 - i * 0.02), 4.6); g.bezierCurveTo(X(0.35), 6.5, X(0.4 + i * 0.05), 8.5, X(0.4 + i * 0.06), 10.46); }, L * 0.6, 'rgba(0,0,0,0.4)'); fs(g, g => g.rect(X(-2), 10.16, 4, 0.5), bord, L * 0.7); }
      hatch(g, [X(-1.3), 4.6, 1.1, 6.5], { angle: Math.PI / 2, gap: 0.03, lw: 0.005, col: 'rgba(0,0,0,0.14)' }); });
    if (F.payal && !leh && !walking()) for (let i = 0; i < 5; i++) fs(g, g => g.arc(X(-0.04 + i * 0.048), 10.60, 0.017, 0, TAU), '#e4c268', L * 0.3);
    // torso: blouse, midriff, pallu band across the chest
    const tor = g => { g.moveTo(X(0.18), 2.42); g.bezierCurveTo(X(0.48), 2.9, X(0.62), 3.3, X(0.6), 3.7); g.bezierCurveTo(X(0.56), 4.0, X(0.42), 4.2, X(0.43), 4.6); g.lineTo(X(-0.43), 4.6); g.bezierCurveTo(X(-0.46), 4.0, X(-0.5), 3.5, X(-0.55), 3.2); g.bezierCurveTo(X(-0.5), 2.85, X(-0.4), 2.62, X(-0.3), 2.32); g.closePath(); };
    fs(g, tor, c.skin); clipTo(g, tor, () => { g.fillStyle = c.skinShade; g.fillRect(X(-0.7), 2.6, 0.45, 2); fillNoStroke(g, g => { g.moveTo(X(-1), 2.85); g.lineTo(X(1), 2.72); g.lineTo(X(1), 4.18); g.quadraticCurveTo(X(0), 4.22, X(-1), 4.18); g.closePath(); }, c.blouse); so(g, g => { g.moveTo(X(-1), 4.18); g.quadraticCurveTo(X(0), 4.22, X(1), 4.18); }, L * 0.8); so(g, g => { g.moveTo(X(-1), 2.85); g.lineTo(X(1), 2.72); }, L * 0.6);
      fillNoStroke(g, g => { g.moveTo(X(-0.15), 2.5); g.lineTo(X(0.28), 2.5); g.bezierCurveTo(X(0.7), 3.3, X(0.7), 3.9, X(0.45), 4.6); g.lineTo(X(0.0), 4.6); g.bezierCurveTo(X(0.25), 3.9, X(0.2), 3.3, X(-0.15), 2.5); g.closePath(); }, c.odhni);
      so(g, g => { g.moveTo(X(0.0), 4.6); g.bezierCurveTo(X(0.25), 3.9, X(0.2), 3.3, X(-0.15), 2.5); }, L * 0.8); if (c.drape === 'garhwali') { fillNoStroke(g, g => { g.moveTo(X(-1), 2.85); g.lineTo(X(1), 2.72); g.lineTo(X(1), 4.75); g.lineTo(X(-1), 4.75); g.closePath(); }, c.blouse); fillNoStroke(g, g => g.rect(X(-1), 4.42, 2, 0.34), c.patka || '#ece6d6'); so(g, g => { g.moveTo(X(-1), 4.42); g.lineTo(X(1), 4.42); }, L * 0.6); so(g, g => { g.moveTo(X(-1), 4.76); g.lineTo(X(1), 4.76); }, L * 0.6); } // angra + patka from the side
      else if (NIVI(c)) { const bw2 = (c.borderW || 0.13) * 2; // Bengali: broad border on BOTH edges of the band; modest = cloth covers the midriff too
        if (c.modest !== false) { fillNoStroke(g, g => { g.moveTo(X(-1), 4.12); g.lineTo(X(0.3), 4.12); g.lineTo(X(0.5), 4.7); g.lineTo(X(-1), 4.7); g.closePath(); }, c.odhni); so(g, g => { g.moveTo(X(-1), 4.12); g.lineTo(X(0.12), 4.12); }, L * 0.6); }
        so(g, g => { g.moveTo(X(0.0), 4.6); g.bezierCurveTo(X(0.25), 3.9, X(0.2), 3.3, X(-0.15), 2.5); }, bw2, bord); so(g, g => { g.moveTo(X(0.28), 2.5); g.bezierCurveTo(X(0.7), 3.3, X(0.7), 3.9, X(0.45), 4.6); }, bw2, bord);
        so(g, g => { g.moveTo(X(0.0), 4.6); g.bezierCurveTo(X(0.25), 3.9, X(0.2), 3.3, X(-0.15), 2.5); }, L * 0.8); }
      else so(g, g => { g.moveTo(X(0.04), 4.58); g.bezierCurveTo(X(0.28), 3.9, X(0.24), 3.3, X(-0.1), 2.52); }, 0.04, bord); });
    if (c.haar) { so(g, g => { g.moveTo(X(0.18), 2.6); g.quadraticCurveTo(X(0.42), 2.7, X(0.55), 3.1); }, L * 2, c.goldJ || '#e2b04a'); }
    if (c.mangalsutra) so(g, g => { g.moveTo(X(0.18), 2.6); g.quadraticCurveTo(X(0.42), 2.8, X(0.5), 3.15); }, L * 1.2, '#141414');
  }
  // head on top of the torso
  profileHead(g, c, F);
  if (c.veil) profileJewels(g, c, F); // under the ghoonghat
  profileHair(g, c, F);
  if (!c.veil) profileJewels(g, c, F);
  // near arm (hangs at the side, in front of the torso)
  drawArmCapsuleRig(g, c, F, { isMan, ax: 0.02 });
  if (!isMan && !NIVI(c)) { // odhni falls over the near shoulder too (covers the upper arm like in front view)
    const bord = c.odhniBorder || '#e2a83a';
    if (!c.veil) { const d = g => { g.moveTo(X(-0.34), 2.4); g.bezierCurveTo(X(0.0), 2.55, X(0.36), 2.7, X(0.38), 3.2); g.bezierCurveTo(X(0.4), 3.9, X(0.38), 4.5, X(0.34), 4.9); g.quadraticCurveTo(X(0.05), 5.1, X(-0.28), 5.0); g.bezierCurveTo(X(-0.34), 4.4, X(-0.36), 3.6, X(-0.36), 2.6); g.closePath(); };
      fs(g, d, c.odhni); clipTo(g, d, () => { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(X(-0.5), 2.3, 0.3, 3.4); hatch(g, [X(-0.4), 2.3, 0.85, 3.0], { angle: 0.2, gap: 0.035, col: 'rgba(0,0,0,0.16)' }); so(g, g => { g.moveTo(X(0.34), 4.88); g.quadraticCurveTo(X(0.05), 5.08, X(-0.28), 4.98); }, 0.045, bord); }); }
    else { const d = g => { g.moveTo(X(-0.3), 2.3); g.bezierCurveTo(X(0.1), 2.5, X(0.36), 2.7, X(0.38), 3.2); g.bezierCurveTo(X(0.4), 3.9, X(0.38), 4.5, X(0.34), 4.9); g.quadraticCurveTo(X(0.05), 5.1, X(-0.28), 5.0); g.bezierCurveTo(X(-0.34), 4.4, X(-0.36), 3.6, X(-0.36), 2.6); g.closePath(); };
      g.save(); g.globalAlpha = 0.95; fs(g, d, c.odhni); g.restore(); clipTo(g, d, () => so(g, g => { g.moveTo(X(0.34), 4.88); g.quadraticCurveTo(X(0.05), 5.08, X(-0.28), 4.98); }, 0.045, bord)); }
  }
  if (c.gamShoulder && c.gam) { // gamchha or thorthu over the near shoulder: one end down the chest, one down the back (matches the front view)
    for (const [x0, x1, y1] of [[0.18, 0.42, 4.3], [-0.46, -0.22, 4.0]]) { const st = g => { g.moveTo(X(x0), 2.42); g.lineTo(X(x1), 2.5); g.lineTo(X(x1 + 0.02), y1); g.lineTo(X(x0 + 0.02), y1 - 0.04); g.closePath(); };
      fs(g, st, c.gam); clipTo(g, st, () => { if (c.thorthu) { so(g, g => { g.moveTo(X(x0), y1 - 0.15); g.lineTo(X(x1 + 0.02), y1 - 0.15); }, 0.035, c.gamStripe || '#b82a2a'); so(g, g => { g.moveTo(X(x0), y1 - 0.09); g.lineTo(X(x1 + 0.02), y1 - 0.09); }, 0.018, '#c99632'); } else checkCloth(g, X(x0 - 0.1), 2.3, 0.5, 2.2, c.gam, 0.8); }); so(g, st, L); for (let i = 0; i < 5; i++) so(g, g => { const x = X(x0 + 0.03 + i * 0.045); g.moveTo(x, y1 - 0.02); g.lineTo(x, y1 + 0.07); }, L * 0.6, '#efe6d6'); }
    const top = g => { g.moveTo(X(-0.46), 2.44); g.quadraticCurveTo(X(-0.1), 2.28, X(0.42), 2.48); g.lineTo(X(0.4), 2.62); g.quadraticCurveTo(X(-0.1), 2.44, X(-0.44), 2.58); g.closePath(); }; fs(g, top, c.gam); clipTo(g, top, () => { if (!c.thorthu) checkCloth(g, X(-0.5), 2.2, 1, 0.5, c.gam, 0.8); }); so(g, top, L);
  }
}

// ---------------- BACK ----------------
function backFigure(g, c, F) {
  const isMan = F.kind === 'man';
  const sk = c.skirt || c.odhni, bord = c.odhniBorder || '#e2a83a';
  // lower body
  if (isMan && F.legs === 'lungi') lungiBack(g, c, F);
  else if (isMan) {
    for (const s of [-1, 1]) {
      const col = F.legs === 'trousers' ? (s > 0 ? F.trouserS : F.trouser) : (s > 0 ? F.churiS : F.churi); const top = F.legs === 'trousers' ? 5.3 : 7.9;
      if (F.foot === 'chappal') backAnkleFoot(g, c, s, X(s * 0.4), 11.2);
      const leg = g => { g.moveTo(X(s * (F.legs === 'trousers' ? 0.9 : 0.62)), top); g.bezierCurveTo(X(s * 0.86), 6.6, X(s * 0.78), 7.6, X(s * 0.72), 8.4); g.bezierCurveTo(X(s * 0.7), 9.3, X(s * 0.64), 10.2, X(s * 0.6), 10.74); g.quadraticCurveTo(X(s * 0.4), 10.84, X(s * 0.2), 10.76);
        g.bezierCurveTo(X(s * 0.18), 10.0, X(s * 0.17), 9.0, X(s * 0.16), 8.4); g.bezierCurveTo(X(s * 0.12), 7.4, X(s * 0.06), 6.6, X(0), 6.15); g.lineTo(X(0), top); g.closePath(); };
      fs(g, leg, col);
      clipTo(g, leg, () => { if (F.legs === 'trousers') { fs(g, g => g.rect(X(s * 0.25) - (s < 0 ? 0.38 : 0), 5.55, 0.38, 0.42), col, L * 0.6); so(g, g => { g.moveTo(X(s * 0.2), 8.4); g.quadraticCurveTo(X(s * 0.45), 8.5, X(s * 0.7), 8.38); }, L * 0.5, 'rgba(0,0,0,0.35)'); }
        else for (let i = 0; i < 8; i++) so(g, g => { g.moveTo(X(s * 0.12), 9.9 + i * 0.11); g.quadraticCurveTo(X(s * 0.35), 9.96 + i * 0.11, X(s * 0.6), 9.89 + i * 0.11); }, L * 0.5, 'rgba(90,70,40,0.6)'); });
      if (F.foot !== 'chappal') fs(g, g => { g.moveTo(X(s * 0.62), 10.74); g.bezierCurveTo(X(s * 0.66), 11.0, X(s * 0.6), 11.2, X(s * 0.4), 11.2); g.bezierCurveTo(X(s * 0.2), 11.2, X(s * 0.15), 11.0, X(s * 0.18), 10.74); g.closePath(); }, s > 0 ? F.shoeS : F.shoe);
    }
  } else {
    const leh = F.bottom === 'lehenga'; const hemW = leh ? 1.62 : 1.05;
    const skirt = leh ? g => { g.moveTo(X(-0.76), 4.5); g.lineTo(X(0.76), 4.5); g.bezierCurveTo(X(0.92), 5.0, X(1.02), 5.5, X(1.02), 5.9); g.bezierCurveTo(X(hemW * 0.95), 8, X(hemW), 10, X(hemW), 10.95); g.quadraticCurveTo(X(hemW), 11.08, X(hemW - 0.12), 11.1); g.quadraticCurveTo(X(0), 11.2, X(-(hemW - 0.12)), 11.1); g.quadraticCurveTo(X(-hemW), 11.08, X(-hemW), 10.95); g.bezierCurveTo(X(-hemW), 10, X(-hemW * 0.95), 8, X(-1.02), 5.9); g.bezierCurveTo(X(-1.02), 5.5, X(-0.92), 5.0, X(-0.76), 4.5); g.closePath(); }
      : g => { g.moveTo(X(-0.76), 4.5); g.lineTo(X(0.76), 4.5); g.bezierCurveTo(X(0.94), 4.95, X(1.06), 5.4, X(1.06), 5.8); g.bezierCurveTo(X(1.04), 7.4, X(0.92), 9.2, X(0.9), 10.12); g.quadraticCurveTo(X(0.93), 10.28, X(0.95), 10.36); g.quadraticCurveTo(X(0.95), 10.43, X(0.82), 10.45); g.quadraticCurveTo(X(0), 10.52, X(-0.82), 10.45); g.quadraticCurveTo(X(-0.95), 10.43, X(-0.95), 10.36); g.quadraticCurveTo(X(-0.93), 10.28, X(-0.9), 10.12); g.bezierCurveTo(X(-0.92), 9.2, X(-1.04), 7.4, X(-1.06), 5.8); g.bezierCurveTo(X(-1.06), 5.4, X(-0.94), 4.95, X(-0.76), 4.5); g.closePath(); }; // saree back showing tapered calves, ankles & splayed heels
    if (!leh) for (const s of [-1, 1]) {
      drawAnkleShin(g, c, X(s * 0.34), 10.15, 10.72, s > 0 ? c.skinShade : c.skin, 0.145, 0.112);
      backAnkleFoot(g, c, s, X(s * 0.34), 11.2, null, 1, F.alta);
    }
    fs(g, skirt, sk);
    clipTo(g, skirt, () => { if (leh) { for (let i = -6; i <= 6; i++) so(g, g => { g.moveTo(X(i * 0.12), 4.6); g.quadraticCurveTo(X(i * 0.2), 8, X(i * 0.27), 11.1); }, L * 0.5, 'rgba(60,0,10,0.45)'); for (const [y, h] of [[10.45, 0.62], [9.7, 0.14]]) fs(g, g => g.rect(X(-2), y, 4, h), bord, L * 0.7); }
      else { fs(g, g => g.rect(X(-2), 10.16, 4, 0.5), bord, L * 0.7); }
      g.fillStyle = 'rgba(0,0,0,0.22)'; P(g, g => { g.moveTo(X(0.5), 4.4); g.bezierCurveTo(X(0.62), 6, X(hemW * 0.55), 9, X(hemW * 0.58), 11.3); g.lineTo(X(2), 11.3); g.lineTo(X(2), 4.4); g.closePath(); }); g.fill(); });
    if (F.payal && !leh) for (const s of [-1, 1]) for (let i = 0; i < 6; i++) fs(g, g => g.arc(X(s * (0.24 + i * 0.04)), 10.60, 0.017, 0, TAU), '#e4c268', L * 0.3);
  }
  // arms + hands (back of hand view: thumb towards the body front -> hidden behind palm, so no thumb lobe)
  for (const s of [-1, 1]) {
    const sx = v => X(s * v);
    const arm = g => { g.moveTo(sx(0.88), 2.48); g.bezierCurveTo(sx(1.02), 2.52, sx(1.12), 2.6, sx(1.18), 2.74); g.bezierCurveTo(sx(1.33), 2.98, sx(1.42), 3.4, sx(1.44), 3.9); g.bezierCurveTo(sx(1.46), 4.4, sx(1.45), 4.75, sx(1.42), 5.0); g.bezierCurveTo(sx(1.38), 5.5, sx(1.33), 5.8, sx(1.3), 6.05);
      g.lineTo(sx(1.06), 6.05); g.bezierCurveTo(sx(1.06), 5.6, sx(1.06), 5.2, sx(1.08), 4.75); g.bezierCurveTo(sx(1.06), 4.2, sx(1.02), 3.7, sx(1.0), 3.35); g.bezierCurveTo(sx(0.97), 3.0, sx(0.93), 2.7, sx(0.88), 2.48); g.closePath(); };
    fs(g, arm, s > 0 ? c.skinShade : c.skin);
    clipTo(g, arm, () => { const sl = isMan ? c.cloth : c.blouse, cuffY = isMan ? (F.top === 'shirt' ? 4.38 : 5.92) : (c.drape === 'garhwali' ? 5.92 : 3.55); fillNoStroke(g, g => g.rect(X(-3), 0, 6, cuffY), s > 0 ? (isMan ? (F.top === 'vest' ? '#9fb4c6' : c.clothShade) : c.blouse) : sl);
      if (isMan && F.top === 'sherwani') fillNoStroke(g, g => g.rect(X(-3), 5.8, 6, 0.12), c.gold); if (F.top === 'shirt') { fillNoStroke(g, g => g.rect(X(-3), 4.23, 6, 0.15), c.cuff); so(g, g => { g.moveTo(X(-3), 4.23); g.lineTo(X(3), 4.23); }, L * 0.6); } so(g, g => { g.moveTo(X(-3), cuffY); g.lineTo(X(3), cuffY); }, L); so(g, g => { g.moveTo(sx(1.1), 4.72); g.quadraticCurveTo(sx(1.25), 4.8, sx(1.38), 4.74); }, L * 0.6, 'rgba(0,0,0,0.35)'); });
    bangles(g, c, X(s * 1.18), 6.05, 0.15, F, s);
    hand(g, c, X(s * 1.18), 6.0, s, { ...F, mehendi: false }, false);
  }
  // torso back
  if (isMan) {
    const t = g => { g.moveTo(X(-0.27), 2.3); g.bezierCurveTo(X(-0.6), 2.4, X(-0.8), 2.45, X(-0.92), 2.52); g.bezierCurveTo(X(-0.96), 3.0, X(-0.98), 3.4, X(-0.98), 3.7); g.bezierCurveTo(X(-0.9), 4.4, X(-0.86), 4.9, X(-0.9), 5.26);
      g.quadraticCurveTo(X(-0.9), 5.36, X(-0.78), 5.37); g.quadraticCurveTo(X(0), 5.42, X(0.78), 5.37); g.quadraticCurveTo(X(0.9), 5.36, X(0.9), 5.26); g.bezierCurveTo(X(0.86), 4.9, X(0.9), 4.4, X(0.98), 3.7); g.bezierCurveTo(X(0.98), 3.4, X(0.96), 3.0, X(0.92), 2.52); g.bezierCurveTo(X(0.8), 2.45, X(0.6), 2.4, X(0.27), 2.3); g.closePath(); };
    if (F.top === 'shirt') { const t3 = g => { g.moveTo(X(-0.27), 2.3); g.bezierCurveTo(X(-0.6), 2.4, X(-0.8), 2.45, X(-0.92), 2.52); g.bezierCurveTo(X(-0.96), 3.0, X(-0.98), 3.4, X(-0.97), 3.7); g.bezierCurveTo(X(-0.92), 4.4, X(-0.9), 4.9, X(-0.93), 5.4); g.quadraticCurveTo(X(-0.93), 5.52, X(-0.8), 5.53); g.quadraticCurveTo(X(0), 5.59, X(0.8), 5.53); g.quadraticCurveTo(X(0.93), 5.52, X(0.93), 5.4); g.bezierCurveTo(X(0.9), 4.9, X(0.92), 4.4, X(0.97), 3.7); g.bezierCurveTo(X(0.98), 3.4, X(0.96), 3.0, X(0.92), 2.52); g.bezierCurveTo(X(0.8), 2.45, X(0.6), 2.4, X(0.27), 2.3); g.closePath(); };
      fs(g, t3, c.cloth); clipTo(g, t3, () => { g.fillStyle = c.clothShade; g.fillRect(X(0.5), 2, 1, 4); so(g, g => { g.moveTo(X(-1), 2.95); g.quadraticCurveTo(X(0), 3.05, X(1), 2.95); }, L * 0.6); so(g, g => { g.moveTo(X(-1), 5.4); g.quadraticCurveTo(X(0), 5.48, X(1), 5.4); }, L * 0.5, 'rgba(0,0,0,0.35)'); for (const x of [-0.5, 0.45]) so(g, g => { g.moveTo(X(x), 3.2); g.quadraticCurveTo(X(x + 0.05), 4.3, X(x - 0.02), 5.44); }, L * 0.5, 'rgba(60,40,10,0.4)'); });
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
    fs(g, t, c.skin); clipTo(g, t, () => { g.fillStyle = c.skinShade; g.fillRect(X(0.4), 2, 1, 3); fillNoStroke(g, g => { g.moveTo(X(-1), 2.75); g.quadraticCurveTo(X(0), 3.05, X(1), 2.75); g.lineTo(X(1), c.drape === 'garhwali' ? 4.75 : 3.85); g.lineTo(X(-1), c.drape === 'garhwali' ? 4.75 : 3.85); g.closePath(); }, c.blouse); so(g, g => { g.moveTo(X(-1), 2.75); g.quadraticCurveTo(X(0), 3.05, X(1), 2.75); }, L * 0.8); if (c.drape === 'garhwali') { fillNoStroke(g, g => g.rect(X(-1), 4.3, 2, 0.3), c.patka || '#ece6d6'); so(g, g => { g.moveTo(X(-1), 4.3); g.lineTo(X(1), 4.3); }, L * 0.6); } else so(g, g => { g.moveTo(X(-1), 3.85); g.lineTo(X(1), 3.85); }, L * 0.8);
      if (c.drape !== 'garhwali') for (const s of [-1, 1]) so(g, g => { g.moveTo(X(s * 0.06), 3.35); g.quadraticCurveTo(X(s * 0.12), 3.6, X(s * 0.08), 3.85); }, L * 0.5, '#e6b040'); }); // blouse tie
  }
  if (c.gamShoulder && c.gam) { // gamchha or thorthu seen from the back: over HIS left shoulder (viewer-left from behind), end hanging down the back
    const st = g => { g.moveTo(X(-0.82), 2.46); g.lineTo(X(-0.5), 2.4); g.lineTo(X(-0.46), 4.2); g.lineTo(X(-0.78), 4.24); g.closePath(); };
    fs(g, st, c.gam); clipTo(g, st, () => { if (c.thorthu) { so(g, g => { g.moveTo(X(-0.82), 4.05); g.lineTo(X(-0.46), 4.05); }, 0.038, c.gamStripe || '#b82a2a'); so(g, g => { g.moveTo(X(-0.82), 4.12); g.lineTo(X(-0.46), 4.12); }, 0.018, '#c99632'); } else checkCloth(g, X(-0.9), 2.3, 0.5, 2.0, c.gam, 0.8); }); so(g, st, L); for (let i = 0; i < 6; i++) so(g, g => { const x = X(-0.76 + i * 0.05); g.moveTo(x, 4.22); g.lineTo(x, 4.3); }, L * 0.6, '#efe6d6');
  }
  // head back
  const neck = g => { g.moveTo(X(-0.25), 1.7); g.lineTo(X(-0.27), 2.4); g.lineTo(X(0.27), 2.4); g.lineTo(X(0.25), 1.7); g.closePath(); };
  fs(g, neck, c.skin); clipTo(g, neck, () => { g.fillStyle = c.skinShade; g.fillRect(X(0.08), 1.6, 0.4, 1); });
  for (const s of [-1, 1]) { const x = X(s * 0.56); fs(g, g => { g.moveTo(x, 1.2); g.bezierCurveTo(x + s * 0.12, 1.13, x + s * 0.14, 1.4, x + s * 0.04, 1.53); g.lineTo(x - s * 0.02, 1.5); g.closePath(); }, s > 0 ? c.skinShade : c.skin, L * 0.8); }
  if (c.hair === 'male' && !c.headCloth) { const h = g => { g.moveTo(X(-0.58), 1.45); g.bezierCurveTo(X(-0.66), 0.7, X(-0.4), 0.4, X(0), 0.38); g.bezierCurveTo(X(0.4), 0.4, X(0.66), 0.7, X(0.58), 1.45); g.bezierCurveTo(X(0.5), 1.75, X(0.3), 1.9, X(0), 1.92); g.bezierCurveTo(X(-0.3), 1.9, X(-0.5), 1.75, X(-0.58), 1.45); g.closePath(); };
    fs(g, h, c.hairCol, L); clipTo(g, h, () => { for (let i = -8; i <= 8; i++) so(g, g => { g.moveTo(X(i * 0.03), 0.5); g.quadraticCurveTo(X(i * 0.07), 1.2, X(i * 0.06), 1.9); }, L * 0.4, 'rgba(255,255,255,0.13)'); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X(0.25), 0.3, 1, 2); });
    if (c.glasses) for (const s of [-1, 1]) so(g, g => { g.moveTo(X(s * 0.56), 1.26); g.lineTo(X(s * 0.62), 1.28); }, L * 1.1, '#1e1a18'); }
  if (c.topi) pahadiTopi(g, X(0), 'back', c, L);
  if (c.gam && !c.gamShoulder) { const hb = g => { g.moveTo(X(-0.58), 1.0); g.bezierCurveTo(X(-0.56), 1.5, X(-0.4), 1.74, X(0), 1.78); g.bezierCurveTo(X(0.4), 1.74, X(0.56), 1.5, X(0.58), 1.0); g.closePath(); }; fs(g, hb, c.hairCol, L);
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

  if (c.hair === 'keralaBun' || c.hair === 'keralaLong') {
    if (NIVI(c)) {
      const bw = (c.borderW || 0.13);
      const p = g => { g.moveTo(X(-0.86), 2.42); g.bezierCurveTo(X(-0.55), 2.36, X(-0.34), 2.4, X(-0.24), 2.55); g.bezierCurveTo(X(-0.2), 4.0, X(-0.18), 5.8, X(-0.2), 7.6); g.lineTo(X(-0.92), 7.55); g.bezierCurveTo(X(-0.94), 5.8, X(-0.92), 4.0, X(-0.86), 2.42); g.closePath(); };
      fs(g, p, c.odhni);
      clipTo(g, p, () => { for (let i = 0; i < 3; i++) so(g, g => { g.moveTo(X(-0.74 + i * 0.16), 2.5); g.lineTo(X(-0.76 + i * 0.18), 7.55); }, L * 0.45, 'rgba(0,0,0,0.2)');
        so(g, g => { g.moveTo(X(-0.94), 7.45); g.lineTo(X(-0.18), 7.5); }, bw * 2.2, bord); so(g, g => { g.moveTo(X(-0.86), 2.42); g.lineTo(X(-0.92), 7.55); }, bw * 1.6, bord); });
      so(g, p, L);
    }
    const h = g => { g.moveTo(X(-0.58), 1.35); g.bezierCurveTo(X(-0.64), 0.65, X(-0.4), 0.36, X(0), 0.34); g.bezierCurveTo(X(0.4), 0.36, X(0.64), 0.65, X(0.58), 1.35);
      if (c.hair === 'keralaLong') { g.bezierCurveTo(X(0.68), 2.2, X(0.76), 3.1, X(0.74), 4.0); g.quadraticCurveTo(X(0), 4.2, X(-0.74), 4.0); g.bezierCurveTo(X(-0.76), 3.1, X(-0.68), 2.2, X(-0.58), 1.35); }
      else { g.bezierCurveTo(X(0.52), 1.7, X(0.32), 1.88, X(0), 1.9); g.bezierCurveTo(X(-0.32), 1.88, X(-0.52), 1.7, X(-0.58), 1.35); } g.closePath(); };
    fs(g, h, c.hairCol);
    clipTo(g, h, () => { for (let i = -8; i <= 8; i++) so(g, g => { g.moveTo(X(i * 0.05), 0.4); g.quadraticCurveTo(X(i * 0.06), 1.5, X(i * 0.065), c.hair === 'keralaLong' ? 4.0 : 1.9); }, L * 0.4, 'rgba(255,255,255,0.12)'); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(X(0.24), 0.3, 1, 3.9); });
    if (c.hair === 'keralaBun') { fs(g, g => g.ellipse(X(0), 1.68, 0.28, 0.24, 0, 0, TAU), c.hairCol, L); so(g, g => { g.moveTo(X(-0.14), 1.62); g.quadraticCurveTo(X(0), 1.74, X(0.14), 1.62); }, L * 0.5, 'rgba(0,0,0,0.3)'); }
    else for (const [fx, fy] of [[X(-0.18), 1.38], [X(0.0), 1.34], [X(0.18), 1.38]]) fs(g, g => g.arc(fx, fy, 0.05, 0, TAU), '#f8f6ee', L * 0.4);
  }
  if (c.hair === 'odhni') { // odhni covers the head and hangs down the back to below the hips, border all round, tassels
    if (NIVI(c)) { // Bengali / user refs: one saree - over the head, down the back as a panel to the knee, arms stay free at the sides
      const bw = (c.borderW || 0.13), ey = c.drape === 'garhwali' ? 3.5 : 7.6; // garhwali dhantu tail ends at shoulder blades, softened corners
      const o = g => { g.moveTo(X(0), 0.25); g.bezierCurveTo(X(0.6), 0.28, X(0.86), 0.8, X(0.88), 1.6); g.bezierCurveTo(X(0.92), 2.2, X(1.0), 2.5, X(1.02), 2.75); g.bezierCurveTo(X(1.0), 2.75 + (ey - 2.75) * 0.3, X(0.94), 2.75 + (ey - 2.75) * 0.7, X(0.91), ey - 0.12); g.quadraticCurveTo(X(0.9), ey + 0.02, X(0.76), ey + 0.04); g.quadraticCurveTo(X(0), ey + 0.18, X(-0.76), ey + 0.04); g.quadraticCurveTo(X(-0.9), ey + 0.02, X(-0.91), ey - 0.12);
        g.bezierCurveTo(X(-0.94), 2.75 + (ey - 2.75) * 0.7, X(-1.0), 2.75 + (ey - 2.75) * 0.3, X(-1.02), 2.75); g.bezierCurveTo(X(-1.0), 2.5, X(-0.92), 2.2, X(-0.88), 1.6); g.bezierCurveTo(X(-0.86), 0.8, X(-0.6), 0.28, X(0), 0.25); g.closePath(); };
      fs(g, o, c.odhni);
      clipTo(g, o, () => { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(X(0.3), 0, 2, 8); for (let i = -6; i <= 6; i++) so(g, g => { g.moveTo(X(i * 0.06), 0.4); g.quadraticCurveTo(X(i * 0.12), 4, X(i * 0.14), 7.8); }, L * 0.45, 'rgba(0,0,0,0.2)');
        so(g, g => { g.moveTo(X(-1.1), ey - 0.05); g.quadraticCurveTo(X(0), ey + 0.13, X(1.1), ey - 0.05); }, bw * 2.4, bord); so(g, g => { g.moveTo(X(-1.02), 2.75); g.bezierCurveTo(X(-1.0), 2.75 + (ey - 2.75) * 0.3, X(-0.94), 2.75 + (ey - 2.75) * 0.7, X(-0.92), ey); }, bw * 2, bord); });
      so(g, o, L);
    }
    else {
    const o = g => { g.moveTo(X(0), 0.25); g.bezierCurveTo(X(0.6), 0.28, X(0.86), 0.8, X(0.88), 1.6); g.bezierCurveTo(X(0.92), 2.2, X(1.1), 2.5, X(1.25), 2.75); g.bezierCurveTo(X(1.5), 3.2, X(1.54), 4.2, X(1.53), 4.95); g.quadraticCurveTo(X(1.22), 5.3, X(0.9), 5.35);
      g.quadraticCurveTo(X(0), 5.55, X(-0.9), 5.35); g.quadraticCurveTo(X(-1.22), 5.3, X(-1.53), 4.95); g.bezierCurveTo(X(-1.54), 4.2, X(-1.5), 3.2, X(-1.25), 2.75); g.bezierCurveTo(X(-1.1), 2.5, X(-0.92), 2.2, X(-0.88), 1.6); g.bezierCurveTo(X(-0.86), 0.8, X(-0.6), 0.28, X(0), 0.25); g.closePath(); };
    fs(g, o, c.odhni);
    clipTo(g, o, () => { g.fillStyle = 'rgba(0,0,0,0.24)'; g.fillRect(X(0.3), 0, 2, 7.5); for (let i = -8; i <= 8; i++) so(g, g => { g.moveTo(X(i * 0.06), 0.4); g.quadraticCurveTo(X(i * 0.12), 3.5, X(i * 0.15), 5.6); }, L * 0.45, 'rgba(0,0,0,0.22)');
      so(g, g => { g.moveTo(X(-1.53), 4.88); g.quadraticCurveTo(X(-1.22), 5.22, X(-0.9), 5.27); g.quadraticCurveTo(X(0), 5.47, X(0.9), 5.27); g.quadraticCurveTo(X(1.22), 5.22, X(1.53), 4.88); }, NIVI(c) ? (c.borderW || 0.13) * 2.4 : 0.08, bord);
      if (!NIVI(c)) { const R = rng(22); g.fillStyle = bord; for (let i = 0; i < 45; i++) { const x = X(-1.2 + R() * 2.4), y = 1.0 + R() * 3.9; P(g, g => g.arc(x, y, 0.018, 0, TAU)); g.fill(); } } }); // booti (not on a plain Bengali laal-paar / widow white)
    if (!NIVI(c)) for (let i = 0; i < 9; i++) { const x = -1.0 + i * 0.25, y = 5.36 + Math.sin(i / 8 * Math.PI) * 0.1; so(g, g => { g.moveTo(X(x), y - 0.05); g.lineTo(X(x), y + 0.08); }, L * 0.7, bord); fs(g, g => g.arc(X(x), y + 0.11, 0.03, 0, TAU), bord, L * 0.4); }
    }
  }
}
const shade = hex => hex; // vest yoke uses the vest colour + hatch


// ================= Bijli Jaane Ke Baad: salwar-kurta girl, shirt + chappal man, child =================
function chappalFront(g, c, s, x, y, strap = '#2a2a2a', sole = '#4a3426', k = 1, alta = false) { // sculpted anatomical ankle + 5 cascading toes (bare or on chappal, zero instep cut)
  if (k !== 1) { g.save(); g.translate(x, y); g.scale(k, k); g.translate(-x, -y); chappalFront(g, c, s, x, y, strap, sole, 1, alta); g.restore(); return; }
  const bare = !strap && !sole, dir = -s, yb = !bare && sole ? y - 0.036 : y - 0.004;
  if (!bare && sole) fs(g, g => g.ellipse(x - dir * 0.018, y - 0.022, 0.245, 0.050, 0, 0, TAU), sole, L * 0.65);
  const ft = g => {
    g.moveTo(x + dir * 0.112, y - 0.54);
    g.bezierCurveTo(x + dir * 0.100, y - 0.36, x + dir * 0.128, y - 0.28, x + dir * 0.132, y - 0.24);
    g.bezierCurveTo(x + dir * 0.138, y - 0.16, x + dir * 0.175, y - 0.11, x + dir * 0.185, yb - 0.045);
    g.bezierCurveTo(x + dir * 0.195, yb + 0.010, x + dir * 0.110, yb + 0.018, x + dir * 0.082, yb - 0.014);
    g.quadraticCurveTo(x + dir * 0.045, yb + 0.016, x + dir * 0.008, yb - 0.014);
    g.quadraticCurveTo(x - dir * 0.028, yb + 0.008, x - dir * 0.064, yb - 0.020);
    g.quadraticCurveTo(x - dir * 0.098, yb - 0.003, x - dir * 0.134, yb - 0.030);
    g.bezierCurveTo(x - dir * 0.178, yb - 0.015, x - dir * 0.228, yb - 0.045, x - dir * 0.215, yb - 0.100);
    g.bezierCurveTo(x - dir * 0.200, y - 0.17, x - dir * 0.132, y - 0.19, x - dir * 0.130, y - 0.22);
    g.bezierCurveTo(x - dir * 0.128, y - 0.28, x - dir * 0.104, y - 0.37, x - dir * 0.112, y - 0.54);
    g.closePath();
  };
  const ftOut = g => {
    g.moveTo(x + dir * 0.112, y - 0.54);
    g.bezierCurveTo(x + dir * 0.100, y - 0.36, x + dir * 0.128, y - 0.28, x + dir * 0.132, y - 0.24);
    g.bezierCurveTo(x + dir * 0.138, y - 0.16, x + dir * 0.175, y - 0.11, x + dir * 0.185, yb - 0.045);
    g.bezierCurveTo(x + dir * 0.195, yb + 0.010, x + dir * 0.110, yb + 0.018, x + dir * 0.082, yb - 0.014);
    g.quadraticCurveTo(x + dir * 0.045, yb + 0.016, x + dir * 0.008, yb - 0.014);
    g.quadraticCurveTo(x - dir * 0.028, yb + 0.008, x - dir * 0.064, yb - 0.020);
    g.quadraticCurveTo(x - dir * 0.098, yb - 0.003, x - dir * 0.134, yb - 0.030);
    g.bezierCurveTo(x - dir * 0.178, yb - 0.015, x - dir * 0.228, yb - 0.045, x - dir * 0.215, yb - 0.100);
    g.bezierCurveTo(x - dir * 0.200, y - 0.17, x - dir * 0.132, y - 0.19, x - dir * 0.130, y - 0.22);
    g.bezierCurveTo(x - dir * 0.128, y - 0.28, x - dir * 0.104, y - 0.37, x - dir * 0.112, y - 0.54);
  };
  fillNoStroke(g, ft, s > 0 ? c.skinShade : c.skin);
  clipTo(g, ft, () => {
    g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(x - (dir > 0 ? 0.25 : 0.02), y - 0.54, 0.22, 0.58);
    if (alta) so(g, g => { g.moveTo(x - dir * 0.21, yb - 0.07); g.quadraticCurveTo(x, yb + 0.02, x + dir * 0.185, yb - 0.03); }, L * 0.9, '#b8141e');
  });
  so(g, ftOut, L * 0.78);
  so(g, g => { g.moveTo(x + dir * 0.072, y - 0.29); g.quadraticCurveTo(x + dir * 0.088, y - 0.25, x + dir * 0.072, y - 0.21); }, L * 0.32, c.skinDeep);
  so(g, g => { g.moveTo(x - dir * 0.072, y - 0.24); g.quadraticCurveTo(x - dir * 0.090, y - 0.21, x - dir * 0.074, y - 0.17); }, L * 0.32, c.skinDeep);
  for (const [tx, ty, h] of [[0.082, -0.014, 0.056], [0.008, -0.014, 0.052], [-0.064, -0.020, 0.048], [-0.134, -0.030, 0.042]]) {
    so(g, g => { g.moveTo(x + dir * tx, yb + ty); g.quadraticCurveTo(x + dir * (tx - 0.004), yb + ty - h * 0.55, x + dir * tx, yb + ty - h); }, L * 0.32, c.skinDeep);
  }
  for (const [nx, ny, rx, ry] of [[0.134, -0.030, 0.030, 0.018], [0.044, -0.026, 0.019, 0.013], [-0.028, -0.032, 0.017, 0.012], [-0.100, -0.042, 0.015, 0.011], [-0.172, -0.056, 0.013, 0.010]]) {
    so(g, g => g.ellipse(x + dir * nx, yb + ny, rx, ry, 0, 0, Math.PI), L * 0.22, c.skinDeep);
  }
  if (!bare && strap) so(g, g => {
    g.moveTo(x - dir * 0.165, y - 0.16); g.quadraticCurveTo(x - dir * 0.02, y - 0.09, x + dir * 0.080, yb - 0.024);
    g.moveTo(x + dir * 0.145, y - 0.14); g.quadraticCurveTo(x + dir * 0.11, y - 0.08, x + dir * 0.080, yb - 0.024);
  }, 0.032, strap);
}
function backAnkleFoot(g, c, s, x, y, sole = '#4a3426', k = 1, alta = false) { // sculpted Achilles -> malleolus -> rounded heel + outward splayed toes
  if (k !== 1) { g.save(); g.translate(x, y); g.scale(k, k); g.translate(-x, -y); backAnkleFoot(g, c, s, x, y, sole, 1, alta); g.restore(); return; }
  const dir = -s, yb = sole ? y - 0.036 : y - 0.004;
  if (sole) fs(g, g => g.ellipse(x - dir * 0.055, y - 0.022, 0.265, 0.048, 0, 0, TAU), sole, L * 0.65);
  const hl = g => {
    g.moveTo(x + dir * 0.112, y - 0.54);
    g.bezierCurveTo(x + dir * 0.095, y - 0.36, x + dir * 0.132, y - 0.28, x + dir * 0.132, y - 0.24);
    g.bezierCurveTo(x + dir * 0.118, y - 0.17, x + dir * 0.142, yb - 0.08, x + dir * 0.132, yb - 0.022);
    g.quadraticCurveTo(x + dir * 0.02, yb + 0.008, x - dir * 0.125, yb - 0.018);
    g.bezierCurveTo(x - dir * 0.175, yb - 0.008, x - dir * 0.235, yb - 0.015, x - dir * 0.268, yb - 0.048);
    g.bezierCurveTo(x - dir * 0.292, yb - 0.072, x - dir * 0.255, yb - 0.110, x - dir * 0.185, y - 0.145);
    g.bezierCurveTo(x - dir * 0.150, y - 0.17, x - dir * 0.136, y - 0.185, x - dir * 0.134, y - 0.21);
    g.bezierCurveTo(x - dir * 0.126, y - 0.28, x - dir * 0.098, y - 0.36, x - dir * 0.112, y - 0.54);
    g.closePath();
  };
  const hlOut = g => {
    g.moveTo(x + dir * 0.112, y - 0.54);
    g.bezierCurveTo(x + dir * 0.095, y - 0.36, x + dir * 0.132, y - 0.28, x + dir * 0.132, y - 0.24);
    g.bezierCurveTo(x + dir * 0.118, y - 0.17, x + dir * 0.142, yb - 0.08, x + dir * 0.132, yb - 0.022);
    g.quadraticCurveTo(x + dir * 0.02, yb + 0.008, x - dir * 0.125, yb - 0.018);
    g.bezierCurveTo(x - dir * 0.175, yb - 0.008, x - dir * 0.235, yb - 0.015, x - dir * 0.268, yb - 0.048);
    g.bezierCurveTo(x - dir * 0.292, yb - 0.072, x - dir * 0.255, yb - 0.110, x - dir * 0.185, y - 0.145);
    g.bezierCurveTo(x - dir * 0.150, y - 0.17, x - dir * 0.136, y - 0.185, x - dir * 0.134, y - 0.21);
    g.bezierCurveTo(x - dir * 0.126, y - 0.28, x - dir * 0.098, y - 0.36, x - dir * 0.112, y - 0.54);
  };
  fillNoStroke(g, hl, s > 0 ? c.skinShade : c.skin);
  clipTo(g, hl, () => {
    g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(x - (dir > 0 ? 0.30 : 0.02), y - 0.54, 0.28, 0.58);
    if (alta) so(g, g => { g.moveTo(x - dir * 0.26, yb - 0.05); g.quadraticCurveTo(x, yb + 0.015, x + dir * 0.135, yb - 0.025); }, L * 0.9, '#b8141e');
  });
  so(g, hlOut, L * 0.78);
  so(g, g => {
    g.moveTo(x + dir * 0.045, y - 0.40); g.quadraticCurveTo(x + dir * 0.030, y - 0.24, x + dir * 0.060, y - 0.14);
    g.moveTo(x - dir * 0.045, y - 0.38); g.quadraticCurveTo(x - dir * 0.030, y - 0.23, x - dir * 0.060, y - 0.14);
    g.moveTo(x - dir * 0.085, yb - 0.075); g.quadraticCurveTo(x, yb - 0.12, x + dir * 0.085, yb - 0.075);
    g.moveTo(x - dir * 0.205, yb - 0.022); g.quadraticCurveTo(x - dir * 0.200, yb - 0.055, x - dir * 0.180, yb - 0.082);
    g.moveTo(x - dir * 0.245, yb - 0.036); g.quadraticCurveTo(x - dir * 0.238, yb - 0.065, x - dir * 0.220, yb - 0.088);
  }, L * 0.34, c.skinDeep);
}
function drawAnkleShin(g, c, x, yTop, yBot, col, wTop = 0.148, wBot = 0.112) { // seamless calf->ankle connector tucked behind cloth hems (zero horizontal seam)
  const sh = g => {
    g.moveTo(x - wTop, yTop);
    g.lineTo(x + wTop, yTop);
    g.bezierCurveTo(x + wTop * 0.96, yTop + (yBot - yTop) * 0.45, x + wBot, yTop + (yBot - yTop) * 0.78, x + wBot, yBot);
    g.lineTo(x - wBot, yBot);
    g.bezierCurveTo(x - wBot, yTop + (yBot - yTop) * 0.78, x - wTop * 0.96, yTop + (yBot - yTop) * 0.45, x - wTop, yTop);
    g.closePath();
  };
  fillNoStroke(g, sh, col);
  so(g, g => {
    g.moveTo(x + wTop, yTop); g.bezierCurveTo(x + wTop * 0.96, yTop + (yBot - yTop) * 0.45, x + wBot, yTop + (yBot - yTop) * 0.78, x + wBot, yBot);
    g.moveTo(x - wTop, yTop); g.bezierCurveTo(x - wTop * 0.96, yTop + (yBot - yTop) * 0.45, x - wBot, yTop + (yBot - yTop) * 0.78, x - wBot, yBot);
  }, L * 0.78);
}
function chappalSide(g, c, x0, x1, y, far, strap = '#2a2a2a', sole = '#4a3426', k = 1, bare = false, alta = false) { // anatomical side ankle + Achilles + plantar arch + 5-toe forefoot
  if (k !== 1) { g.save(); g.translate(x0, y); g.scale(k, k); g.translate(-x0, -y); chappalSide(g, c, x0, x0 + Math.max(x1 - x0, 0.64), y, far, strap, sole, 1, bare, alta); g.restore(); return; }
  const len = Math.max(x1 - x0, 0.64), xR = x0 + len, yb = !bare && sole ? y - 0.048 : y;
  if (!bare && sole) fs(g, g => g.roundRect(x0 - 0.03, y - 0.05, len + 0.06, 0.05, 0.010), sole, L * 0.6);
  const ft = g => {
    g.moveTo(x0 + 0.04, y - 0.54);
    g.lineTo(x0 + 0.23, y - 0.54);
    g.bezierCurveTo(x0 + 0.245, y - 0.36, x0 + 0.275, y - 0.26, x0 + len * 0.52, y - 0.175);
    g.bezierCurveTo(x0 + len * 0.72, y - 0.13, xR - 0.09, yb - 0.075, xR - 0.02, yb - 0.048);
    g.bezierCurveTo(xR + 0.010, yb - 0.028, xR + 0.004, yb, xR - 0.04, yb);
    g.lineTo(x0 + len * 0.64, yb);
    g.quadraticCurveTo(x0 + len * 0.44, yb - (bare ? 0.042 : 0.018), x0 + len * 0.22, yb);
    g.lineTo(x0 + 0.04, yb);
    g.bezierCurveTo(x0 - 0.042, yb - 0.015, x0 - 0.045, y - 0.14, x0 - 0.012, y - 0.23);
    g.bezierCurveTo(x0 + 0.018, y - 0.32, x0 + 0.032, y - 0.43, x0 + 0.04, y - 0.54);
    g.closePath();
  };
  const ftOut = g => {
    g.moveTo(x0 + 0.23, y - 0.54);
    g.bezierCurveTo(x0 + 0.245, y - 0.36, x0 + 0.275, y - 0.26, x0 + len * 0.52, y - 0.175);
    g.bezierCurveTo(x0 + len * 0.72, y - 0.13, xR - 0.09, yb - 0.075, xR - 0.02, yb - 0.048);
    g.bezierCurveTo(xR + 0.010, yb - 0.028, xR + 0.004, yb, xR - 0.04, yb);
    g.lineTo(x0 + len * 0.64, yb);
    g.quadraticCurveTo(x0 + len * 0.44, yb - (bare ? 0.042 : 0.018), x0 + len * 0.22, yb);
    g.lineTo(x0 + 0.04, yb);
    g.bezierCurveTo(x0 - 0.042, yb - 0.015, x0 - 0.045, y - 0.14, x0 - 0.012, y - 0.23);
    g.bezierCurveTo(x0 + 0.018, y - 0.32, x0 + 0.032, y - 0.43, x0 + 0.04, y - 0.54);
  };
  fillNoStroke(g, ft, far ? c.skinShade : c.skin);
  clipTo(g, ft, () => {
    g.fillStyle = 'rgba(0,0,0,0.08)'; P(g, g => { g.moveTo(x0 - 0.05, yb - 0.09); g.lineTo(xR + 0.03, yb - 0.04); g.lineTo(xR + 0.03, yb + 0.02); g.lineTo(x0 - 0.05, yb + 0.02); g.closePath(); }); g.fill();
    if (alta) so(g, g => { g.moveTo(x0 - 0.02, yb - 0.01); g.lineTo(xR - 0.02, yb - 0.01); }, L * 0.9, '#b8141e');
  });
  so(g, ftOut, L * 0.78);
  so(g, g => {
    g.moveTo(x0 + 0.10, y - 0.27); g.quadraticCurveTo(x0 + 0.15, y - 0.21, x0 + 0.115, y - 0.16);
    g.moveTo(xR - 0.15, yb - 0.026); g.quadraticCurveTo(xR - 0.09, yb - 0.008, xR - 0.05, yb - 0.022);
    g.moveTo(xR - 0.068, yb - 0.045); g.quadraticCurveTo(xR - 0.042, yb - 0.052, xR - 0.018, yb - 0.040);
  }, L * 0.32, c.skinDeep);
  if (!bare && strap) so(g, g => { g.moveTo(x0 + 0.23, y - 0.25); g.quadraticCurveTo(x0 + len * 0.46, y - 0.12, xR - 0.16, yb - 0.015); }, 0.034, strap);
}
function salwarLegsFront(g, c, top = 7.6) {
  for (const s of [-1, 1]) {
    chappalFront(g, c, s, X(s * 0.32), 11.2, '#7a2a1e', '#5a3a26');
    const leg = g => { g.moveTo(X(s * 0.02), top); g.lineTo(X(s * 0.86), top); g.bezierCurveTo(X(s * 0.92), 9.0, X(s * 0.72), 10.2, X(s * 0.48), 10.74); g.lineTo(X(s * 0.16), 10.74); g.bezierCurveTo(X(s * 0.1), 10.0, X(s * 0.05), 9.0, X(s * 0.02), top); g.closePath(); };
    fs(g, leg, s > 0 ? c.salwarS : c.salwar);
    clipTo(g, leg, () => { for (let i = 0; i < 4; i++) so(g, g => { g.moveTo(X(s * (0.3 + i * 0.15)), top + 0.2); g.quadraticCurveTo(X(s * (0.35 + i * 0.1)), 9.6, X(s * (0.24 + i * 0.07)), 10.6); }, L * 0.5, 'rgba(0,20,10,0.35)');
      for (let i = 0; i < 5; i++) so(g, g => { g.moveTo(X(s * 0.16), 10.3 + i * 0.07); g.quadraticCurveTo(X(s * 0.32), 10.36 + i * 0.07, X(s * 0.52), 10.28 + i * 0.07); }, L * 0.45, 'rgba(0,20,10,0.45)'); });
    fs(g, g => g.rect(X(s * 0.5) - (s > 0 ? 0.36 : 0), 10.68, 0.36, 0.1), c.trim, L * 0.6);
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
  for (const far of [1, 0]) { rigLeg(g, far, (g) => { const dx = far ? -0.12 : 0;
    fs(g, g => g.roundRect(X(0.02 + dx), 10.55, 0.22, 0.45, 0.05), far ? c.skinShade : c.skin, L * 0.7); // ankle
    const leg = g => { g.moveTo(X(0.5 + dx), 7.6); g.bezierCurveTo(X(0.62 + dx), 8.6, X(0.5 + dx), 10.0, X(0.32 + dx), 10.74); g.lineTo(X(-0.12 + dx), 10.74); g.bezierCurveTo(X(-0.3 + dx), 10.0, X(-0.56 + dx), 8.8, X(-0.56 + dx), 7.6); g.closePath(); };
    fs(g, leg, far ? c.salwarS : c.salwar);
    clipTo(g, leg, () => { for (let i = 0; i < 5; i++) so(g, g => { g.moveTo(X(-0.12 + dx), 10.3 + i * 0.07); g.quadraticCurveTo(X(0.1 + dx), 10.35 + i * 0.07, X(0.34 + dx), 10.28 + i * 0.07); }, L * 0.45, 'rgba(0,20,10,0.45)'); so(g, g => { g.moveTo(X(0.2 + dx), 7.8); g.quadraticCurveTo(X(0.3 + dx), 9.2, X(0.1 + dx), 10.6); }, L * 0.5, 'rgba(0,20,10,0.35)'); });
    fs(g, g => g.rect(X(-0.14 + dx), 10.68, 0.48, 0.1), c.trim, L * 0.6);
    chappalSide(g, c, X(-0.12 + dx), X(0.62 + dx), 11.2, far, '#7a2a1e', '#5a3a26');
   }, far ? -0.13 : 0); }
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
  drawArmCapsuleRig(g, c, F, { isMan: false, ax: 0.02, cuffTrim: c.trim });
  // the near plait hangs in front of the shoulder, ribbon at the end
  if (c.hair !== 'bob') { braid(g, c, [[X(-0.12), 1.7], [X(0.0), 2.1], [X(0.32), 2.5], [X(0.38), 3.3]], 0.17, 0.11, 12, L);
  ribbonBow(g, c, X(0.38), 3.32, 0.85, L); }
}
function drawHeldProp(g, prop, hx, hy) { // hand-anchored story props (rest cleanly in palm/fingers in forearm coordinates)
  const px = hx + 0.135, py = hy + 0.38;
  if (prop === 'chunnambu') { // brass chunnambu dabbi (lime-paste pot) with opened lid & white lime paste inside
    g.save(); g.translate(px, py); g.rotate(-Math.PI / 2);
    fs(g, g => { g.moveTo(-0.13, -0.05); g.bezierCurveTo(-0.15, -0.18, -0.02, -0.22, 0.08, -0.12); g.lineTo(-0.10, -0.04); g.closePath(); }, '#b88628', L * 0.85);
    const bowl = g => { g.moveTo(-0.145, -0.03); g.lineTo(0.145, -0.03); g.bezierCurveTo(0.15, 0.11, 0.08, 0.15, 0, 0.15); g.bezierCurveTo(-0.08, 0.15, -0.15, 0.11, -0.145, -0.03); g.closePath(); };
    fs(g, bowl, '#d8a43a', L * 0.9);
    clipTo(g, bowl, () => { g.fillStyle = '#9c6e1c'; g.fillRect(-0.16, 0.04, 0.18, 0.14); g.fillStyle = 'rgba(255,245,200,0.45)'; P(g, g => g.ellipse(0.06, 0.03, 0.035, 0.055, 0.2, 0, TAU)); g.fill(); });
    so(g, bowl, L * 0.85);
    fs(g, g => g.ellipse(0, -0.03, 0.145, 0.052, 0, 0, TAU), '#8a6016', L * 0.8);
    fs(g, g => { g.ellipse(0, -0.045, 0.105, 0.042, 0, 0, TAU); }, '#f8f6ee', L * 0.65);
    g.restore();
  } else if (prop === 'diya') { // clay oil lamp with golden oil pool & warm glowing flame
    g.save(); g.translate(px + 0.02, py - 0.02); g.rotate(-Math.PI / 2);
    const gl = g.createRadialGradient(0.14, -0.16, 0.02, 0.14, -0.16, 0.36); gl.addColorStop(0, 'rgba(255,215,90,0.55)'); gl.addColorStop(1, 'rgba(255,150,20,0)');
    g.fillStyle = gl; P(g, g => g.arc(0.14, -0.16, 0.36, 0, TAU)); g.fill();
    fs(g, g => { g.moveTo(-0.16, -0.03); g.lineTo(0.18, -0.05); g.bezierCurveTo(0.17, 0.11, 0.09, 0.16, 0, 0.16); g.bezierCurveTo(-0.1, 0.16, -0.17, 0.10, -0.16, -0.03); g.closePath(); }, '#b55634', L * 0.9);
    fs(g, g => g.ellipse(-0.01, -0.03, 0.14, 0.045, 0, 0, TAU), '#4a2810', L * 0.7);
    fs(g, g => { g.moveTo(0.15, -0.05); g.quadraticCurveTo(0.24, -0.18, 0.16, -0.29); g.quadraticCurveTo(0.08, -0.17, 0.15, -0.05); g.closePath(); }, '#ff9e22', L * 0.65);
    fillNoStroke(g, g => { g.moveTo(0.15, -0.08); g.quadraticCurveTo(0.19, -0.17, 0.155, -0.23); g.quadraticCurveTo(0.12, -0.16, 0.15, -0.08); g.closePath(); }, '#fff4aa');
    g.restore();
  } else if (prop === 'lalten') { // hanging hurricane kerosene lantern
    g.save(); g.translate(px + 0.04, py + 0.02); g.rotate(-Math.PI / 2);
    const gl = g.createRadialGradient(0, 0.36, 0.04, 0, 0.36, 0.55); gl.addColorStop(0, 'rgba(255,205,80,0.48)'); gl.addColorStop(1, 'rgba(255,140,20,0)');
    g.fillStyle = gl; P(g, g => g.arc(0, 0.36, 0.55, 0, TAU)); g.fill();
    so(g, g => g.arc(0, 0.03, 0.12, Math.PI, TAU), L * 0.9, '#2a221c');
    fs(g, g => { g.roundRect(-0.12, 0.11, 0.24, 0.07, 0.03); }, '#3e3026', L * 0.8);
    fs(g, g => { g.moveTo(-0.13, 0.18); g.bezierCurveTo(-0.19, 0.30, -0.17, 0.44, -0.12, 0.50); g.lineTo(0.12, 0.50); g.bezierCurveTo(0.17, 0.44, 0.19, 0.30, 0.13, 0.18); g.closePath(); }, '#ffe8a4', L * 0.8);
    fillNoStroke(g, g => { g.moveTo(0, 0.26); g.quadraticCurveTo(0.05, 0.36, 0, 0.44); g.quadraticCurveTo(-0.05, 0.36, 0, 0.26); g.closePath(); }, '#fffbe0');
    fs(g, g => g.roundRect(-0.16, 0.50, 0.32, 0.12, 0.04), '#3a2a1e', L * 0.9);
    so(g, g => { g.moveTo(-0.12, 0.14); g.quadraticCurveTo(-0.22, 0.34, -0.14, 0.52); g.moveTo(0.12, 0.14); g.quadraticCurveTo(0.22, 0.34, 0.14, 0.52); }, L * 0.75, '#2a221c');
    g.restore();
  } else if (prop === 'patra') { // aged folded/rolled letter with red wax seal
    g.save(); g.translate(px, py); g.rotate(-Math.PI / 2 - 0.18);
    fs(g, g => g.roundRect(-0.20, -0.13, 0.40, 0.26, 0.02), '#ead8b2', L * 0.8);
    so(g, g => { g.moveTo(-0.20, -0.13); g.lineTo(0, 0.03); g.lineTo(0.20, -0.13); }, L * 0.65, '#8a7250');
    fs(g, g => g.arc(0, 0.02, 0.048, 0, TAU), '#a81e24', L * 0.55);
    g.restore();
  } else if (prop === 'chabi') { // heavy vintage brass/iron key
    g.save(); g.translate(px, py + 0.02); g.rotate(-Math.PI / 2);
    so(g, g => g.arc(-0.14, 0, 0.085, 0, TAU), L * 1.4, '#44382e');
    fs(g, g => g.roundRect(-0.06, -0.025, 0.32, 0.05, 0.02), '#5a4a3c', L * 0.7);
    fs(g, g => g.rect(0.16, 0.02, 0.10, 0.09), '#5a4a3c', L * 0.7);
    g.restore();
  } else if (prop === 'tabeez') { // silver/copper amulet cylinder on black sacred thread
    g.save(); g.translate(px, py); g.rotate(-Math.PI / 2);
    so(g, g => { g.moveTo(-0.20, -0.14); g.quadraticCurveTo(0, 0.02, 0.20, -0.14); }, L * 1.1, '#181414');
    fs(g, g => g.roundRect(-0.12, -0.05, 0.24, 0.10, 0.04), '#c4cad2', L * 0.8);
    so(g, g => { g.moveTo(-0.05, -0.05); g.lineTo(-0.05, 0.05); g.moveTo(0.05, -0.05); g.lineTo(0.05, 0.05); }, L * 0.5, '#782020');
    g.restore();
  } else if (prop === 'cup') { // terracotta kulhad / village tea cup
    g.save(); g.translate(px, py); g.rotate(-Math.PI / 2);
    fs(g, g => { g.moveTo(-0.11, -0.12); g.lineTo(0.11, -0.12); g.lineTo(0.08, 0.14); g.quadraticCurveTo(0, 0.17, -0.08, 0.14); g.closePath(); }, '#b85c38', L * 0.85);
    fs(g, g => g.ellipse(0, -0.12, 0.11, 0.036, 0, 0, TAU), '#d49a6a', L * 0.65);
    g.restore();
  } else if (prop === 'ladduBox') { // festive red-gold mithai box with golden boondi laddoos inside
    g.save(); g.translate(px + 0.02, py - 0.02); g.rotate(-Math.PI / 2);
    fs(g, g => g.roundRect(-0.20, -0.11, 0.40, 0.24, 0.03), '#b42228', L * 0.9);
    so(g, g => g.roundRect(-0.18, -0.09, 0.36, 0.20, 0.02), L * 0.65, '#e8be52');
    for (const [lx, ly] of [[-0.08, -0.08], [0, -0.10], [0.08, -0.08], [-0.04, -0.14], [0.05, -0.14]]) {
      fs(g, g => g.arc(lx, ly, 0.042, 0, TAU), '#f0a624', L * 0.55);
    }
    g.restore();
  } else if (prop === 'pujaThali') { // brass puja plate with kumkum bowl & tiny diya
    g.save(); g.translate(px + 0.03, py); g.rotate(-Math.PI / 2);
    fs(g, g => g.ellipse(0, 0.02, 0.24, 0.08, 0, 0, TAU), '#d8a83c', L * 0.9);
    fs(g, g => g.arc(-0.08, -0.02, 0.045, 0, TAU), '#c42424', L * 0.6);
    fs(g, g => g.arc(0.08, -0.02, 0.048, 0, TAU), '#e8b634', L * 0.6);
    fs(g, g => { g.moveTo(0.08, -0.04); g.quadraticCurveTo(0.13, -0.13, 0.08, -0.20); g.quadraticCurveTo(0.03, -0.12, 0.08, -0.04); }, '#ff9d22', L * 0.5);
    g.restore();
  } else if (prop === 'kalava') { // coiled sacred red cotton thread
    g.save(); g.translate(px, py); g.rotate(-Math.PI / 2);
    fs(g, g => g.ellipse(0, 0, 0.12, 0.09, 0.2, 0, TAU), '#c82020', L * 0.85);
    so(g, g => { g.moveTo(-0.08, -0.03); g.quadraticCurveTo(0, 0.04, 0.08, -0.03); g.moveTo(0.10, 0.02); g.quadraticCurveTo(0.22, 0.14, 0.30, 0.08); }, L * 0.75, '#f0d848');
    g.restore();
  }
}
export const HAND_POSES = ['rest', 'open', 'reach', 'point', 'pointDown', 'fist', 'thumbsUp', 'cup', 'pinch', 'offer', 'stop', 'wave', 'count2', 'snap', 'claw', 'backHand'];
function sideHand(g, c, F, hx = X(0.13), hy = 6.00) { // modular 16-pose 2D rig hand swap + hand-held prop
  if (F.bangle) bangles(g, c, hx, hy + 0.02, 0.135, F, -1);
  const hm = POSE?.hand || (POSE?.arm && (POSE.arm.w ?? 1) > 0.35 ? (POSE.arm.hand || 'open') : 'rest');
  const hp = POSE?.prop || ((POSE?.arm && (POSE.arm.w ?? 1) > 0.35) ? POSE.arm.prop : null);
  const palm = g => { g.moveTo(hx - 0.105, hy - 0.01); g.bezierCurveTo(hx - 0.125, hy + 0.11, hx - 0.13, hy + 0.22, hx - 0.088, hy + 0.34);
    g.lineTo(hx + 0.122, hy + 0.33); g.bezierCurveTo(hx + 0.142, hy + 0.21, hx + 0.135, hy + 0.10, hx + 0.105, hy - 0.01); g.closePath(); };
  if (hm === 'fist' || hm === 'thumbsUp') { // clenched fist / upright thumb
    const fp = g => { g.moveTo(hx - 0.105, hy - 0.01); g.bezierCurveTo(hx - 0.13, hy + 0.12, hx - 0.14, hy + 0.28, hx - 0.06, hy + 0.36);
      g.quadraticCurveTo(hx + 0.03, hy + 0.40, hx + 0.12, hy + 0.34); g.bezierCurveTo(hx + 0.15, hy + 0.22, hx + 0.14, hy + 0.10, hx + 0.105, hy - 0.01); g.closePath(); };
    fillNoStroke(g, fp, c.skin);
    so(g, g => { g.moveTo(hx - 0.105, hy - 0.01); g.bezierCurveTo(hx - 0.13, hy + 0.12, hx - 0.14, hy + 0.28, hx - 0.06, hy + 0.36);
      g.quadraticCurveTo(hx + 0.03, hy + 0.40, hx + 0.12, hy + 0.34); g.bezierCurveTo(hx + 0.15, hy + 0.22, hx + 0.14, hy + 0.10, hx + 0.105, hy - 0.01); });
    for (const [fx, fy, w] of [[-0.075, 0.26, 0.045], [-0.025, 0.28, 0.048], [0.028, 0.28, 0.048], [0.082, 0.25, 0.045]]) fs(g, g => g.ellipse(hx + fx, hy + fy, w, 0.08, 0, 0, TAU), c.skin, L * 0.8);
    if (hm === 'thumbsUp') handFinger(g, hx + 0.10, hy + 0.10, hx + 0.30, hy - 0.06, 0.042, 0.030, -0.02, c.skin);
    else {
      const thF = g => { g.moveTo(hx + 0.11, hy + 0.06); g.bezierCurveTo(hx + 0.18, hy + 0.14, hx + 0.15, hy + 0.25, hx + 0.05, hy + 0.26);
        g.bezierCurveTo(hx - 0.02, hy + 0.26, hx - 0.01, hy + 0.17, hx + 0.06, hy + 0.15); g.closePath(); };
      fs(g, thF, c.skin, L * 0.85);
    }
    if (hp) drawHeldProp(g, hp, hx, hy); return;
  }
  if (hm === 'offer') { // palm-up presenting / giving hand cleanly rotated out
    const op = g => { g.moveTo(hx - 0.10, hy - 0.01); g.bezierCurveTo(hx - 0.14, hy + 0.12, hx - 0.08, hy + 0.28, hx + 0.06, hy + 0.32);
      g.bezierCurveTo(hx + 0.20, hy + 0.34, hx + 0.22, hy + 0.18, hx + 0.10, hy - 0.01); g.closePath(); };
    fillNoStroke(g, op, c.skin);
    so(g, g => { g.moveTo(hx - 0.10, hy - 0.01); g.bezierCurveTo(hx - 0.14, hy + 0.12, hx - 0.08, hy + 0.28, hx + 0.06, hy + 0.32);
      g.bezierCurveTo(hx + 0.20, hy + 0.34, hx + 0.22, hy + 0.18, hx + 0.10, hy - 0.01); });
    for (const [fx, fy, tx, ty, col] of [[-0.04, 0.28, 0.12, 0.42, c.skinShade], [0.04, 0.29, 0.24, 0.44, c.skin], [0.11, 0.26, 0.34, 0.40, c.skin], [0.16, 0.22, 0.36, 0.31, c.skin]]) handFinger(g, hx + fx, hy + fy, hx + tx, hy + ty, 0.028, 0.022, 0.018, col);
    handFinger(g, hx + 0.11, hy + 0.06, hx + 0.26, hy + 0.14, 0.034, 0.024, -0.012, c.skin);
    if (hp) drawHeldProp(g, hp, hx, hy); return;
  }
  if (hm === 'stop' || hm === 'wave') { // upright flat palm ("ruk ja" / greeting wave)
    const tilt = hm === 'wave' ? 0.14 : 0;
    const sp = g => { g.moveTo(hx - 0.105, hy - 0.01); g.bezierCurveTo(hx - 0.14, hy + 0.11, hx - 0.14, hy + 0.26, hx - 0.09, hy + 0.36);
      g.lineTo(hx + 0.13, hy + 0.35); g.bezierCurveTo(hx + 0.16, hy + 0.22, hx + 0.14, hy + 0.10, hx + 0.105, hy - 0.01); g.closePath(); };
    fillNoStroke(g, sp, c.skin);
    so(g, g => { g.moveTo(hx - 0.105, hy - 0.01); g.bezierCurveTo(hx - 0.14, hy + 0.11, hx - 0.14, hy + 0.26, hx - 0.09, hy + 0.36); });
    so(g, g => { g.moveTo(hx + 0.105, hy - 0.01); g.lineTo(hx + 0.12, hy + 0.09); });
    for (const [u, tx, ty, r, col] of [[-0.065, -0.10 + tilt, 0.62, 0.024, c.skinShade], [-0.015, -0.03 + tilt, 0.72, 0.027, c.skin], [0.038, 0.05 + tilt, 0.75, 0.028, c.skin], [0.092, 0.13 + tilt, 0.68, 0.027, c.skin]]) {
      handFinger(g, hx + u, hy + 0.33, hx + tx, hy + ty, r, r * 0.82, tilt * 0.15, col);
    }
    handFinger(g, hx + 0.10, hy + 0.09, hx + 0.25 + tilt * 0.4, hy + 0.28, 0.034, 0.025, 0.02, c.skin);
    so(g, g => { g.moveTo(hx - 0.05, hy + 0.18); g.quadraticCurveTo(hx + 0.01, hy + 0.21, hx + 0.06, hy + 0.16); }, L * 0.35, c.skinDeep);
    if (hp) drawHeldProp(g, hp, hx, hy); return;
  }
  if (hm === 'count2' || hm === 'snap') { // 2-finger / 3-finger storyteller explaining hand
    handFinger(g, hx - 0.065, hy + 0.30, hx - 0.05, hy + 0.50, 0.024, 0.020, 0.008, c.skinShade);
    if (hm === 'count2') handFinger(g, hx - 0.015, hy + 0.30, hx, hy + 0.52, 0.025, 0.021, 0.008, c.skinShade);
    fillNoStroke(g, palm, c.skin);
    so(g, g => { g.moveTo(hx - 0.105, hy - 0.01); g.bezierCurveTo(hx - 0.125, hy + 0.11, hx - 0.13, hy + 0.22, hx - 0.088, hy + 0.34); });
    so(g, g => { g.moveTo(hx + 0.105, hy - 0.01); g.lineTo(hx + 0.122, hy + 0.11); });
    if (hm === 'snap') handFinger(g, hx - 0.012, hy + 0.32, hx + 0.02, hy + 0.65, 0.026, 0.021, 0.012, c.skin);
    handFinger(g, hx + 0.032, hy + 0.32, hx + 0.065, hy + 0.72, 0.029, 0.023, 0.015, c.skin);
    handFinger(g, hx + 0.084, hy + 0.30, hx + 0.155, hy + 0.68, 0.029, 0.023, 0.020, c.skin);
    const thN = g => { g.moveTo(hx + 0.102, hy + 0.06); g.bezierCurveTo(hx + 0.18, hy + 0.14, hx + 0.16, hy + 0.27, hx + 0.06, hy + 0.30);
      g.bezierCurveTo(hx + 0.02, hy + 0.30, hx + 0.02, hy + 0.23, hx + 0.08, hy + 0.20); g.closePath(); };
    fs(g, thN, c.skin, L * 0.85);
    if (hp) drawHeldProp(g, hp, hx, hy); return;
  }
  if (hm === 'claw') { // tense arched Yakshi/scare claw (spaced bent fingers)
    handFinger(g, hx - 0.068, hy + 0.31, hx - 0.12, hy + 0.56, 0.024, 0.018, -0.045, c.skinShade);
    handFinger(g, hx - 0.016, hy + 0.33, hx - 0.01, hy + 0.64, 0.026, 0.019, -0.055, c.skinShade);
    fillNoStroke(g, palm, c.skin);
    so(g, g => { g.moveTo(hx - 0.105, hy - 0.01); g.bezierCurveTo(hx - 0.125, hy + 0.11, hx - 0.13, hy + 0.22, hx - 0.088, hy + 0.34); });
    so(g, g => { g.moveTo(hx + 0.105, hy - 0.01); g.lineTo(hx + 0.124, hy + 0.11); });
    handFinger(g, hx + 0.036, hy + 0.33, hx + 0.095, hy + 0.66, 0.028, 0.020, -0.055, c.skin);
    handFinger(g, hx + 0.088, hy + 0.30, hx + 0.19, hy + 0.59, 0.028, 0.020, -0.045, c.skin);
    handFinger(g, hx + 0.102, hy + 0.07, hx + 0.25, hy + 0.33, 0.032, 0.022, -0.045, c.skin);
    if (hp) drawHeldProp(g, hp, hx, hy); return;
  }
  if (hm === 'backHand') { // clean back-of-hand view with knuckle ridge
    handFinger(g, hx - 0.068, hy + 0.31, hx - 0.085, hy + 0.59, 0.025, 0.021, -0.008, c.skinShade);
    handFinger(g, hx - 0.016, hy + 0.33, hx - 0.018, hy + 0.69, 0.028, 0.023, -0.010, c.skin);
    handFinger(g, hx + 0.036, hy + 0.33, hx + 0.042, hy + 0.72, 0.029, 0.024, -0.008, c.skin);
    handFinger(g, hx + 0.086, hy + 0.31, hx + 0.105, hy + 0.65, 0.028, 0.023, -0.006, c.skin);
    handFinger(g, hx + 0.100, hy + 0.10, hx + 0.185, hy + 0.36, 0.032, 0.024, 0.015, c.skinShade);
    fs(g, palm, c.skin, L * 0.85);
    so(g, g => { g.moveTo(hx - 0.075, hy + 0.28); g.quadraticCurveTo(hx + 0.01, hy + 0.25, hx + 0.095, hy + 0.28); }, L * 0.35, c.skinDeep);
    if (hp) drawHeldProp(g, hp, hx, hy); return;
  }
  if (hm === 'cup') { // gripping / lantern / bucket C-grip with crisp open hollow between thumb & curled index
    const backF = g => { g.moveTo(hx - 0.095, hy + 0.26); g.bezierCurveTo(hx - 0.11, hy + 0.45, hx + 0.01, hy + 0.56, hx + 0.08, hy + 0.49);
      g.bezierCurveTo(hx + 0.12, hy + 0.45, hx + 0.08, hy + 0.38, hx + 0.03, hy + 0.34); g.closePath(); };
    fs(g, backF, c.skinShade, L * 0.8);
    fillNoStroke(g, palm, c.skin);
    so(g, g => { g.moveTo(hx - 0.105, hy - 0.01); g.bezierCurveTo(hx - 0.125, hy + 0.11, hx - 0.13, hy + 0.22, hx - 0.088, hy + 0.34); });
    so(g, g => { g.moveTo(hx + 0.105, hy - 0.01); g.bezierCurveTo(hx + 0.12, hy + 0.04, hx + 0.122, hy + 0.09, hx + 0.115, hy + 0.14); });
    const idxC = g => { g.moveTo(hx + 0.03, hy + 0.30); g.bezierCurveTo(hx + 0.14, hy + 0.33, hx + 0.18, hy + 0.45, hx + 0.10, hy + 0.52);
      g.bezierCurveTo(hx + 0.05, hy + 0.54, hx + 0.01, hy + 0.49, hx + 0.05, hy + 0.42); g.bezierCurveTo(hx + 0.08, hy + 0.38, hx + 0.05, hy + 0.34, hx - 0.01, hy + 0.33); g.closePath(); };
    fillNoStroke(g, idxC, c.skin);
    so(g, g => { g.moveTo(hx + 0.03, hy + 0.30); g.bezierCurveTo(hx + 0.14, hy + 0.33, hx + 0.18, hy + 0.45, hx + 0.10, hy + 0.52);
      g.bezierCurveTo(hx + 0.05, hy + 0.54, hx + 0.01, hy + 0.49, hx + 0.05, hy + 0.42); });
    const thC = g => { g.moveTo(hx + 0.102, hy + 0.05); g.bezierCurveTo(hx + 0.20, hy + 0.09, hx + 0.23, hy + 0.21, hx + 0.165, hy + 0.27);
      g.bezierCurveTo(hx + 0.13, hy + 0.29, hx + 0.095, hy + 0.26, hx + 0.11, hy + 0.20); g.bezierCurveTo(hx + 0.12, hy + 0.15, hx + 0.09, hy + 0.11, hx + 0.06, hy + 0.10); g.closePath(); };
    fillNoStroke(g, thC, c.skin);
    so(g, g => { g.moveTo(hx + 0.102, hy + 0.05); g.bezierCurveTo(hx + 0.20, hy + 0.09, hx + 0.23, hy + 0.21, hx + 0.165, hy + 0.27);
      g.bezierCurveTo(hx + 0.13, hy + 0.29, hx + 0.095, hy + 0.26, hx + 0.11, hy + 0.20); }); if (hp) drawHeldProp(g, hp, hx, hy); return;
  }
  if (hm === 'pinch') { // OK / explain gently: clear thumb-index pinch loop + soft middle/ring/pinky below
    handFinger(g, hx - 0.065, hy + 0.30, hx - 0.04, hy + 0.52, 0.024, 0.019, 0.014, c.skinShade);
    handFinger(g, hx - 0.015, hy + 0.31, hx + 0.015, hy + 0.56, 0.026, 0.021, 0.018, c.skinShade);
    handFinger(g, hx + 0.035, hy + 0.30, hx + 0.065, hy + 0.50, 0.025, 0.020, 0.020, c.skin);
    fillNoStroke(g, palm, c.skin);
    so(g, g => { g.moveTo(hx - 0.105, hy - 0.01); g.bezierCurveTo(hx - 0.125, hy + 0.11, hx - 0.13, hy + 0.22, hx - 0.088, hy + 0.34); });
    so(g, g => { g.moveTo(hx + 0.105, hy - 0.01); g.bezierCurveTo(hx + 0.12, hy + 0.04, hx + 0.122, hy + 0.09, hx + 0.115, hy + 0.14); });
    const idxP = g => { g.moveTo(hx + 0.05, hy + 0.24); g.bezierCurveTo(hx + 0.13, hy + 0.27, hx + 0.155, hy + 0.29, hx + 0.195, hy + 0.25);
      g.bezierCurveTo(hx + 0.22, hy + 0.27, hx + 0.205, hy + 0.33, hx + 0.14, hy + 0.33); g.bezierCurveTo(hx + 0.09, hy + 0.33, hx + 0.04, hy + 0.31, hx + 0.02, hy + 0.28); g.closePath(); };
    fillNoStroke(g, idxP, c.skin);
    so(g, g => { g.moveTo(hx + 0.075, hy + 0.325); g.bezierCurveTo(hx + 0.14, hy + 0.34, hx + 0.215, hy + 0.33, hx + 0.195, hy + 0.25);
      g.bezierCurveTo(hx + 0.185, hy + 0.22, hx + 0.15, hy + 0.24, hx + 0.148, hy + 0.27); });
    const thP = g => { g.moveTo(hx + 0.102, hy + 0.05); g.bezierCurveTo(hx + 0.195, hy + 0.09, hx + 0.235, hy + 0.19, hx + 0.195, hy + 0.26);
      g.bezierCurveTo(hx + 0.175, hy + 0.285, hx + 0.14, hy + 0.26, hx + 0.145, hy + 0.21); g.bezierCurveTo(hx + 0.155, hy + 0.16, hx + 0.095, hy + 0.12, hx + 0.055, hy + 0.11); g.closePath(); };
    fillNoStroke(g, thP, c.skin);
    so(g, g => { g.moveTo(hx + 0.102, hy + 0.05); g.bezierCurveTo(hx + 0.195, hy + 0.09, hx + 0.235, hy + 0.19, hx + 0.195, hy + 0.26);
      g.bezierCurveTo(hx + 0.175, hy + 0.285, hx + 0.14, hy + 0.26, hx + 0.145, hy + 0.21); }); if (hp) drawHeldProp(g, hp, hx, hy); return;
  }
  if (hm === 'point' || hm === 'pointDown') {
    for (const [fx, fy] of [[-0.068, 0.50], [-0.018, 0.53], [0.032, 0.52]]) handFinger(g, hx + fx, hy + 0.32, hx + fx + 0.01, hy + fy, 0.026, 0.021, 0.006, c.skinShade);
    fillNoStroke(g, palm, c.skin);
    so(g, g => { g.moveTo(hx - 0.105, hy - 0.01); g.bezierCurveTo(hx - 0.125, hy + 0.11, hx - 0.13, hy + 0.22, hx - 0.088, hy + 0.34); });
    so(g, g => { g.moveTo(hx + 0.105, hy - 0.01); g.lineTo(hx + 0.122, hy + 0.11); });
    const px = hm === 'pointDown' ? 0.32 : 0.20, py = hm === 'pointDown' ? 0.60 : 0.72;
    handFinger(g, hx + 0.082, hy + 0.30, hx + px, hy + py, 0.030, 0.024, 0.012, c.skin);
    const th = g => { g.moveTo(hx + 0.098, hy + 0.06); g.bezierCurveTo(hx + 0.185, hy + 0.14, hx + 0.205, hy + 0.27, hx + 0.165, hy + 0.38); g.bezierCurveTo(hx + 0.14, hy + 0.42, hx + 0.10, hy + 0.39, hx + 0.10, hy + 0.33); g.closePath(); };
    fs(g, th, c.skin, L * 0.88);
    if (hp) drawHeldProp(g, hp, hx, hy); return;
  }
  const isReach = hm === 'reach', openF = isReach ? 0.14 : (hm === 'open' ? 0.08 : 0.018);
  handFinger(g, hx - 0.062, hy + 0.31, hx - 0.042 + openF * 0.3, hy + 0.59, 0.025, 0.021, openF * 0.25, c.skinShade);
  handFinger(g, hx - 0.016, hy + 0.33, hx + 0.008 + openF * 0.75, hy + 0.68, 0.028, 0.023, openF * 0.35, c.skinShade);
  fillNoStroke(g, palm, c.skin);
  clipTo(g, palm, () => { g.fillStyle = c.skinShade; g.fillRect(hx - 0.16, hy - 0.02, 0.09, 0.40);
    if (F.mehendi) { g.fillStyle = 'rgba(120,30,20,0.7)'; P(g, g => g.arc(hx, hy + 0.20, 0.045, 0, TAU)); g.fill(); } });
  so(g, g => { g.moveTo(hx - 0.105, hy - 0.01); g.bezierCurveTo(hx - 0.125, hy + 0.11, hx - 0.13, hy + 0.22, hx - 0.088, hy + 0.34); });
  so(g, g => { g.moveTo(hx + 0.105, hy - 0.01); g.lineTo(hx + 0.126, hy + 0.11); });
  handFinger(g, hx + 0.032, hy + 0.33, hx + 0.062 + openF * 1.1, hy + 0.74, 0.030, 0.024, openF * 0.45, c.skin);
  handFinger(g, hx + 0.082, hy + 0.31, hx + 0.115 + openF * 1.35, hy + 0.67, 0.029, 0.023, openF * 0.4, c.skin);
  const thX = openF * (isReach ? 1.15 : 0.75);
  const th = g => { g.moveTo(hx + 0.102, hy + 0.06); g.bezierCurveTo(hx + 0.188 + thX, hy + 0.14, hx + 0.212 + thX, hy + 0.27, hx + 0.172 + thX, hy + 0.39);
    g.bezierCurveTo(hx + 0.15 + thX, hy + 0.43, hx + 0.108 + thX * 0.3, hy + 0.40, hx + 0.105, hy + 0.34);
    g.bezierCurveTo(hx + 0.102, hy + 0.27, hx + 0.088, hy + 0.19, hx + 0.055, hy + 0.13); g.closePath(); };
  fillNoStroke(g, th, c.skin);
  so(g, g => { g.moveTo(hx + 0.108, hy + 0.06); g.bezierCurveTo(hx + 0.188 + thX, hy + 0.14, hx + 0.212 + thX, hy + 0.27, hx + 0.172 + thX, hy + 0.39);
    g.bezierCurveTo(hx + 0.15 + thX, hy + 0.43, hx + 0.108 + thX * 0.3, hy + 0.40, hx + 0.105, hy + 0.34); g.lineTo(hx + 0.092, hy + 0.22); }, L * 0.9);
  if (hp) drawHeldProp(g, hp, hx, hy);
}
export function drawHandPose(g, c, pose = 'rest', x = 1.5, y = 1.0, k = 1) { // standalone modular hand-swap showcase (mirrored right -> user view)
  const F = figOf(c); const prev = POSE; POSE = { hand: pose, arm: { sh: 0, el: 0, w: 1, hand: pose } };
  g.save(); g.translate(x, y); g.scale(k, k); sideHand(g, c, F, 0, 0); g.restore(); POSE = prev;
}
function backSalwar(g, c, F) {
  const bord = c.dupattaB;
  for (const s of [-1, 1]) {
    backAnkleFoot(g, c, s, X(s * 0.32), 11.2, '#5a3a26');
    const leg = g => { g.moveTo(X(s * 0.02), 7.6); g.lineTo(X(s * 0.86), 7.6); g.bezierCurveTo(X(s * 0.92), 9.0, X(s * 0.72), 10.2, X(s * 0.48), 10.74); g.lineTo(X(s * 0.16), 10.74); g.bezierCurveTo(X(s * 0.1), 10.0, X(s * 0.05), 9.0, X(s * 0.02), 7.6); g.closePath(); };
    fs(g, leg, s > 0 ? c.salwarS : c.salwar); clipTo(g, leg, () => { for (let i = 0; i < 5; i++) so(g, g => { g.moveTo(X(s * 0.16), 10.3 + i * 0.07); g.quadraticCurveTo(X(s * 0.32), 10.36 + i * 0.07, X(s * 0.52), 10.28 + i * 0.07); }, L * 0.45, 'rgba(0,20,10,0.45)'); });
    fs(g, g => g.rect(X(s * 0.5) - (s > 0 ? 0.36 : 0), 10.68, 0.36, 0.1), c.trim, L * 0.6);
  }
  // arms with full sleeves
  for (const s of [-1, 1]) { const sx = v => X(s * v);
    const arm = g => { g.moveTo(sx(0.9), 2.47); g.bezierCurveTo(sx(1.0), 2.45, sx(1.1), 2.52, sx(1.16), 2.64); g.bezierCurveTo(sx(1.33), 2.9, sx(1.42), 3.4, sx(1.44), 3.9); g.bezierCurveTo(sx(1.46), 4.4, sx(1.45), 4.75, sx(1.42), 5.0); g.bezierCurveTo(sx(1.38), 5.5, sx(1.33), 5.8, sx(1.3), 6.05);
      g.lineTo(sx(1.06), 6.05); g.bezierCurveTo(sx(1.06), 5.6, sx(1.06), 5.2, sx(1.08), 4.75); g.bezierCurveTo(sx(1.06), 4.2, sx(1.02), 3.7, sx(1.0), 3.35); g.bezierCurveTo(sx(0.97), 3.0, sx(0.93), 2.7, sx(0.9), 2.47); g.closePath(); };
    fs(g, arm, s > 0 ? c.skinShade : c.skin);
    clipTo(g, arm, () => { fillNoStroke(g, g => g.rect(X(-3), 0, 6, 5.92), s > 0 ? c.clothShade : c.cloth); fillNoStroke(g, g => g.rect(X(-3), 5.8, 6, 0.12), c.trim); so(g, g => { g.moveTo(X(-3), 5.92); g.lineTo(X(3), 5.92); }, L); so(g, g => { g.moveTo(sx(1.1), 4.72); g.quadraticCurveTo(sx(1.25), 4.8, sx(1.38), 4.74); }, L * 0.6, 'rgba(0,0,0,0.35)'); });
    so(g, arm); bangles(g, c, X(s * 1.18), 6.05, 0.15, { bangle: 'glass' }, s); hand(g, c, X(s * 1.18), 6.0, s, F, false); }
  // kurta back (softened corners + curved hem, no rigid slit triangles)
  const sw = g => { g.moveTo(X(-0.27), 2.3); g.bezierCurveTo(X(-0.6), 2.4, X(-0.8), 2.45, X(-0.92), 2.52); g.bezierCurveTo(X(-0.96), 3.0, X(-0.98), 3.4, X(-0.96), 3.7); g.bezierCurveTo(X(-0.88), 4.4, X(-0.84), 4.9, X(-0.9), 5.4); g.bezierCurveTo(X(-0.96), 6.4, X(-1.0), 7.3, X(-1.02), 7.9);
    g.quadraticCurveTo(X(-1.02), 8.01, X(-0.88), 8.02); g.quadraticCurveTo(X(0), 8.08, X(0.88), 8.02); g.quadraticCurveTo(X(1.02), 8.01, X(1.02), 7.9); g.bezierCurveTo(X(1.0), 7.3, X(0.96), 6.4, X(0.9), 5.4); g.bezierCurveTo(X(0.84), 4.9, X(0.88), 4.4, X(0.96), 3.7); g.bezierCurveTo(X(0.98), 3.4, X(0.96), 3.0, X(0.92), 2.52); g.bezierCurveTo(X(0.8), 2.45, X(0.6), 2.4, X(0.27), 2.3); g.closePath(); };
  fs(g, sw, c.cloth);
  clipTo(g, sw, () => { const R = rng(53); g.fillStyle = c.print; for (let i = 0; i < 200; i++) { const x = X(-1.05 + R() * 2.1), y = 2.4 + R() * 5.6; for (let k = 0; k < 3; k++) { P(g, g => g.arc(x + Math.cos(k * 2.1) * 0.018, y + Math.sin(k * 2.1) * 0.018, 0.013, 0, TAU)); g.fill(); } }
    g.fillStyle = c.clothShade; g.fillRect(X(0.5), 2, 1, 6.2); fs(g, g => { g.moveTo(X(-1.2), 7.86); g.quadraticCurveTo(X(0), 7.93, X(1.2), 7.86); g.lineTo(X(1.2), 8.1); g.lineTo(X(-1.2), 8.1); g.closePath(); }, c.trim, L * 0.6); });
  so(g, sw, L);
  // two dupatta ends hanging down the back with soft rounded hems
  for (const s of [-1, 1]) { const d = g => { g.moveTo(X(s * 0.3), 2.34); g.bezierCurveTo(X(s * 0.7), 2.36, X(s * 0.94), 2.45, X(s * 0.95), 2.7); g.bezierCurveTo(X(s * 0.93), 3.9, X(s * 0.91), 4.9, X(s * 0.89), 5.38); g.quadraticCurveTo(X(s * 0.88), 5.5, X(s * 0.74), 5.52); g.quadraticCurveTo(X(s * 0.56), 5.56, X(s * 0.44), 5.54); g.quadraticCurveTo(X(s * 0.36), 5.52, X(s * 0.36), 5.4); g.bezierCurveTo(X(s * 0.36), 4.0, X(s * 0.32), 3.0, X(s * 0.3), 2.34); g.closePath(); };
    fs(g, d, s > 0 ? c.dupattaS : c.dupatta);
    clipTo(g, d, () => { const R = rng(70 + s); g.fillStyle = 'rgba(255,250,230,0.55)'; for (let i = 0; i < 40; i++) { P(g, g => g.arc(X(s * (0.35 + R() * 0.6)), 2.4 + R() * 3.1, 0.011, 0, TAU)); g.fill(); }
      so(g, g => { g.moveTo(X(s * 0.9), 5.44); g.quadraticCurveTo(X(s * 0.63), 5.51, X(s * 0.36), 5.48); }, 0.05, c.dupattaB); for (let i = 0; i < 3; i++) so(g, g => { g.moveTo(X(s * (0.45 + i * 0.14)), 2.6); g.lineTo(X(s * (0.44 + i * 0.13)), 5.5); }, L * 0.5, 'rgba(0,30,10,0.35)'); }); }
  // head: neck, ears, hair, plaits from the nape over both shoulders
  const neck = g => { g.moveTo(X(-0.25), 1.7); g.lineTo(X(-0.27), 2.4); g.lineTo(X(0.27), 2.4); g.lineTo(X(0.25), 1.7); g.closePath(); };
  fs(g, neck, c.skin); clipTo(g, neck, () => { g.fillStyle = c.skinShade; g.fillRect(X(0.08), 1.6, 0.4, 1); });
  for (const s of [-1, 1]) { const x = X(s * 0.56); fs(g, g => { g.moveTo(x, 1.2); g.bezierCurveTo(x + s * 0.12, 1.13, x + s * 0.14, 1.4, x + s * 0.04, 1.53); g.lineTo(x - s * 0.02, 1.5); g.closePath(); }, s > 0 ? c.skinShade : c.skin, L * 0.8); }
  if (c.hair === 'bob') { bobRear(g, X, c, L); return; }
  for (const s of [-1, 1]) braid(g, c, [[X(s * 0.08), 1.82], [X(s * 0.3), 2.0], [X(s * 0.5), 2.2], [X(s * 0.64), 2.52]], 0.17, 0.16, 5, L);
  const h = g => { g.moveTo(X(-0.6), 1.3); g.bezierCurveTo(X(-0.66), 0.6, X(-0.4), 0.3, X(0), 0.3); g.bezierCurveTo(X(0.4), 0.3, X(0.66), 0.6, X(0.6), 1.3); g.bezierCurveTo(X(0.56), 1.62, X(0.36), 1.84, X(0.08), 1.9); g.lineTo(X(-0.08), 1.9); g.bezierCurveTo(X(-0.36), 1.84, X(-0.56), 1.62, X(-0.6), 1.3); g.closePath(); };
  fs(g, h, c.hairCol); clipTo(g, h, () => { for (let i = -9; i <= 9; i++) so(g, g => { g.moveTo(X(i * 0.06), 0.32); g.quadraticCurveTo(X(i * 0.05), 1.2, X(i * 0.012), 1.9); }, L * 0.4, 'rgba(255,255,255,0.13)'); so(g, g => { g.moveTo(X(0), 0.35); g.lineTo(X(0), 1.9); }, L * 0.6, 'rgba(0,0,0,0.6)'); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X(0.25), 0.3, 1, 2); });
}
// ---- shirt + trousers man (lineman), chappals
function lungiTube(g, F, path) { // checked lungi or solid kasavu mundu inside any outline (front / side / back share the weave)
  fs(g, path, F.lungi);
  clipTo(g, path, () => {
    if (F.mundu) {
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(X(0.32), 5, 1, 6);
      fs(g, g => g.rect(X(-2), 10.02, 4, 0.24), F.munduBorder || '#c99632', L * 0.5);
      so(g, g => { g.moveTo(X(-2), 9.95); g.lineTo(X(2), 9.95); }, L * 0.7, '#8a2424');
      fs(g, g => g.rect(X(-1.1), 5.15, 2.2, 0.22), 'rgba(200,185,155,0.45)', L * 0.6);
    } else {
      const R = 0.32; g.fillStyle = F.lungiA; for (let x = -2.02; x < 2; x += R) g.fillRect(X(x), 5, R * 0.36, 6); for (let y = 5.2; y < 11; y += R) g.fillRect(X(-2.1), y, 4.2, R * 0.36);
      g.fillStyle = F.lungiB; for (let x = -2.02 + R * 0.6; x < 2; x += R) g.fillRect(X(x), 5, 0.025, 6); for (let y = 5.2 + R * 0.6; y < 11; y += R) g.fillRect(X(-2.1), y, 4.2, 0.025);
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(X(0.3), 5, 1, 6);
      fs(g, g => g.rect(X(-1.1), 5.15, 2.2, 0.22), F.lungiA, L * 0.7);
    }
  });
  so(g, path, L);
}
// cloth over striding legs: the hem's front/back edges are pushed out by the legs under it (lungi, saree, lehenga)
function hemSpread(fr, bk, y = 10.25, lim = [0.55, 0.45]) { if (!walking()) return [fr, bk]; let f = fr, b = bk;
  for (const far of [0, 1]) { const dx = far ? -0.13 : 0; for (const yy of [y - 0.45, y - 0.2, y, y + 0.3]) { f = Math.max(f, legAt(far, 0.3, yy, dx)[0] - X0 + 0.12); b = Math.min(b, legAt(far, -0.24, yy, dx)[0] - X0 - 0.16); } } // the whole ankle, not one point
  const edge = (FW / 2 - 0.2) / (POSE.sx || 1); // never past the texture edge (a flat cut wall)
  return [Math.min(f, fr + lim[0], edge), Math.max(b, bk - lim[1], -edge)]; } // a wrap limits the stride: the cloth stretches, it does not balloon
function walkFeet(g, c, F, bare) { // sculpted calves + ankles stepping cleanly under an ankle-length hem
  for (const far of [1, 0]) rigLeg(g, far, (g) => { const dx = far ? -0.13 : 0, sk = far ? c.skinShade : c.skin;
    drawAnkleShin(g, c, X(0.03 + dx), 10.05, 10.72, sk, 0.140, 0.110);
    if (bare) {
      chappalSide(g, c, X(-0.22 + dx), X(0.62 + dx), 11.2, far, null, null, 1, true, F.alta);
      if (F.payal) for (let i = 0; i < 5; i++) fs(g, g => g.arc(X(-0.08 + dx + i * 0.05), 10.60, 0.017, 0, TAU), '#e4c268', L * 0.3);
    } else chappalSide(g, c, X(-0.24 + dx), X(0.60 + dx), 11.2, far);
  }, far ? -0.13 : 0);
}
function lungiSide(g, c, F) { // side: one tube raised slightly to reveal sculpted calves + ankles + chappals
  if (walking()) walkFeet(g, c, F, false); else {
    drawAnkleShin(g, c, X(-0.08), 10.10, 10.72, c.skinShade, 0.140, 0.110);
    chappalSide(g, c, X(-0.30), X(0.54), 11.2, true);
    drawAnkleShin(g, c, X(0.02), 10.10, 10.72, c.skin, 0.145, 0.112);
    chappalSide(g, c, X(-0.20), X(0.64), 11.2, false);
  }
  const [f, b] = hemSpread(0.58, -0.52, 10.25, [0.9, 1.0]);
  lungiTube(g, F, g => { g.moveTo(X(-0.56), 5.2); g.lineTo(X(0.6), 5.2); g.bezierCurveTo(X(0.66), 7, X(f + 0.06), 9.2, X(f), 10.35); g.quadraticCurveTo(X((f + b) / 2), 10.44, X(b), 10.35); g.bezierCurveTo(X(b - 0.06), 9.2, X(-0.6), 7, X(-0.56), 5.2); g.closePath(); });
  so(g, g => { g.moveTo(X(0.32), 5.5); g.quadraticCurveTo(X(0.42), 8, X(0.4), 10.35); }, L * 0.6, 'rgba(0,0,0,0.35)');
}
function lungiBack(g, c, F) {
  for (const s of [-1, 1]) {
    drawAnkleShin(g, c, X(s * 0.36), 10.10, 10.72, s > 0 ? c.skinShade : c.skin, 0.145, 0.112);
    backAnkleFoot(g, c, s, X(s * 0.36), 11.2);
  }
  lungiTube(g, F, g => { g.moveTo(X(-0.98), 5.2); g.lineTo(X(0.98), 5.2); g.bezierCurveTo(X(1.02), 7, X(1.0), 9.2, X(0.92), 10.35); g.quadraticCurveTo(X(0), 10.45, X(-0.92), 10.35); g.bezierCurveTo(X(-1.0), 9.2, X(-1.02), 7, X(-0.98), 5.2); g.closePath(); });
}
function lungiFront(g, c, F) { // checked lungi: tube ends cleanly at mid-calf to reveal sculpted ankles + 5-toe feet on chappals
  const lg = g => { g.moveTo(X(-0.98), 5.2); g.lineTo(X(0.98), 5.2); g.bezierCurveTo(X(1.02), 7, X(1.0), 9.2, X(0.92), 10.35); g.quadraticCurveTo(X(0), 10.45, X(-0.92), 10.35); g.bezierCurveTo(X(-1.0), 9.2, X(-1.02), 7, X(-0.98), 5.2); g.closePath(); };
  for (const s of [-1, 1]) {
    drawAnkleShin(g, c, X(s * 0.36), 10.10, 10.72, s > 0 ? c.skinShade : c.skin, 0.145, 0.112);
    chappalFront(g, c, s, X(s * 0.36), 11.2);
  }
  fs(g, lg, F.lungi);
  clipTo(g, lg, () => {
    if (F.mundu) {
      g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(X(0.45), 5, 1, 6);
      for (const [x0, x1] of [[-0.08, -0.18], [0.28, 0.36], [-0.55, -0.62]]) so(g, g => { g.moveTo(X(x0), 5.5); g.quadraticCurveTo(X((x0 + x1) / 2 + 0.04), 8, X(x1), 10.4); }, L * 0.55, 'rgba(0,0,0,0.28)');
      fs(g, g => g.rect(X(-2), 10.02, 4, 0.24), F.munduBorder || '#c99632', L * 0.5);
      so(g, g => { g.moveTo(X(-2), 9.95); g.lineTo(X(2), 9.95); }, L * 0.7, '#8a2424');
      fs(g, g => g.rect(X(-1.05), 5.15, 2.1, 0.22), 'rgba(200,185,155,0.45)', L * 0.6); fs(g, g => g.ellipse(X(-0.12), 5.27, 0.16, 0.1, 0, 0, TAU), F.lungi, L * 0.6);
    } else {
      const R = 0.32; g.fillStyle = F.lungiA; for (let x = -1.1; x < 1.1; x += R) g.fillRect(X(x), 5, R * 0.36, 6); for (let y = 5.2; y < 11; y += R) g.fillRect(X(-1.1), y, 2.2, R * 0.36);
      g.fillStyle = F.lungiB; for (let x = -1.1 + R * 0.6; x < 1.1; x += R) g.fillRect(X(x), 5, 0.025, 6); for (let y = 5.2 + R * 0.6; y < 11; y += R) g.fillRect(X(-1.1), y, 2.2, 0.025);
      g.fillStyle = 'rgba(0,0,0,0.24)'; g.fillRect(X(0.45), 5, 1, 6);
      for (const [x0, x1] of [[-0.05, -0.2], [0.3, 0.38], [-0.55, -0.62]]) so(g, g => { g.moveTo(X(x0), 5.5); g.quadraticCurveTo(X((x0 + x1) / 2 + 0.05), 8, X(x1), 10.8); }, L * 0.6, 'rgba(0,0,0,0.35)');
      fs(g, g => g.rect(X(-1.05), 5.15, 2.1, 0.22), F.lungiA, L * 0.7); fs(g, g => g.ellipse(X(-0.12), 5.27, 0.16, 0.1, 0, 0, TAU), F.lungi, L * 0.6);
    }
  });
  so(g, lg, L);
}
function frontShirtMan(g, c, F, expr) {
  if (F.legs === 'lungi') lungiFront(g, c, F); else
  for (const s of [-1, 1]) {
    chappalFront(g, c, s, X(s * 0.42), 11.2); // continuous ankle+foot sits cleanly inside trouser cuff (no floating feet!)
    const leg = g => { g.moveTo(X(s * 0.9), 5.3); g.bezierCurveTo(X(s * 0.92), 6.4, X(s * 0.84), 7.6, X(s * 0.76), 8.4); g.bezierCurveTo(X(s * 0.7), 9.3, X(s * 0.64), 10.2, X(s * 0.62), 10.75);
      g.quadraticCurveTo(X(s * 0.41), 10.85, X(s * 0.2), 10.76); g.bezierCurveTo(X(s * 0.18), 10.0, X(s * 0.17), 9.0, X(s * 0.16), 8.4); g.bezierCurveTo(X(s * 0.12), 7.4, X(s * 0.06), 6.6, X(0), 6.15); g.lineTo(X(0), 5.3); g.closePath(); };
    fs(g, leg, s > 0 ? F.trouserS : F.trouser);
    clipTo(g, leg, () => { so(g, g => { g.moveTo(X(s * 0.47), 6.2); g.quadraticCurveTo(X(s * 0.46), 8.5, X(s * 0.41), 10.8); }, L * 0.5, 'rgba(255,255,255,0.14)'); for (const [y, w] of [[8.3, 0.12], [10.3, 0.2], [10.6, 0.25]]) so(g, g => { g.moveTo(X(s * (0.45 - w)), y); g.quadraticCurveTo(X(s * 0.45), y + 0.06, X(s * (0.45 + w)), y - 0.02); }, L * 0.5, 'rgba(0,0,0,0.35)');
      if (s > 0) hatch(g, [X(0.5), 5.4, 0.5, 5.4], { angle: Math.PI / 2, gap: 0.05, lw: 0.008, col: 'rgba(0,0,0,0.18)' }); fs(g, g => { g.moveTo(X(-2), 10.66); g.lineTo(X(2), 10.66); g.lineTo(X(2), 10.9); g.lineTo(X(-2), 10.9); g.closePath(); }, s > 0 ? F.trouserS : F.trouser, L * 0.6); });
  }
  g.save(); g.translate(X0 - 1.5, 0); drawBustLayer(g, { ...c, full: true }, expr); g.restore();
  for (const s of [-1, 1]) armFront(g, c, s, c.cloth, c.clothShade, 4.38, F, { cuff: c.cuff });
}
// ---- the child: big head on a 0.8-scale body, short legs, the whole figure set down by CHILD_D so the soles stay on the ground line
export const CHILD_D = 3.05;
function bodyFrame(g) { g.translate(X0, CHILD_AY); g.scale(CHILD_K, CHILD_K); g.translate(-X0, -1.7); L = 0.018 / CHILD_K; }
const FROCK_WHITE = '#f6f1e6';
function frockSkirt(g, c, w0, wf, wb, seed) { // flared gathered frock skirt from the sash (FROCK_W) to just above the knee, white scalloped frill (body frame)
  const W = FROCK_W, H = 7.16, sk = g => { g.moveTo(X(-w0), W); g.lineTo(X(w0), W); g.bezierCurveTo(X(w0 + 0.12), 5.0, X(wf - 0.12), 6.3, X(wf), H); g.quadraticCurveTo(X((wf - wb) / 2), H + 0.1, X(-wb), H); g.bezierCurveTo(X(-wb + 0.12), 6.3, X(-w0 - 0.12), 5.0, X(-w0), W); g.closePath(); };
  fs(g, sk, c.cloth); clipTo(g, sk, () => { frockPrint(g, X(-wb - 0.1), W, wf + wb + 0.2, H - W + 0.2, seed); g.fillStyle = 'rgba(80,0,30,0.22)'; g.fillRect(X(wf * 0.45), W, 2, 3.2);
    for (let i = -5; i <= 5; i++) { const t = i / 5, x0 = t * w0 * 0.9, x1 = t > 0 ? t * wf * 0.9 : t * wb * 0.9; so(g, g => { g.moveTo(X(x0), W + 0.1); g.quadraticCurveTo(X((x0 + x1) / 2 + 0.05), 5.7, X(x1), H); }, L * 0.5, 'rgba(60,0,20,0.32)'); } });
  so(g, sk);
  const fr = g => { g.moveTo(X(-wb - 0.02), H - 0.04); g.quadraticCurveTo(X((wf - wb) / 2), H + 0.06, X(wf + 0.02), H - 0.04); g.lineTo(X(wf + 0.06), H + 0.2);
    const n = Math.round((wf + wb) / 0.18); for (let i = 0; i < n; i++) { const xa = wf + 0.06 - (i * (wf + wb + 0.12)) / n, xb = wf + 0.06 - ((i + 1) * (wf + wb + 0.12)) / n; g.quadraticCurveTo(X((xa + xb) / 2), H + 0.34, X(xb), H + 0.2); } g.closePath(); };
  fs(g, fr, FROCK_WHITE, L * 0.8); clipTo(g, fr, () => { for (let x = -wb; x < wf; x += 0.09) so(g, g => { g.moveTo(X(x), H + 0.06); g.lineTo(X(x + 0.02), H + 0.24); }, L * 0.35, 'rgba(0,0,0,0.18)'); });
}
function frockSash(g, c, wl, wr) { const W = FROCK_W, sb = g => { g.moveTo(X(-wl), W - 0.08); g.lineTo(X(wr), W - 0.08); g.lineTo(X(wr + 0.01), W + 0.1); g.lineTo(X(-wl - 0.01), W + 0.1); g.closePath(); }; fs(g, sb, c.sash || c.clothShade, L * 0.8); so(g, g => { g.moveTo(X(-wl), W + 0.01); g.lineTo(X(wr), W + 0.01); }, L * 0.4, 'rgba(255,255,255,0.35)'); }
function nikerLegsFront(g, c, F) { // continuous child leg -> ankle -> bare foot on hawai chappal (no ankle seam line)
  for (const s of [-1, 1]) {
    chappalFront(g, c, s, X(s * 0.45), 9.82, '#2a5ab0', '#e8e4dc', 1.38);
    const leg = g => { g.moveTo(X(s * 0.3), 6.8); g.bezierCurveTo(X(s * 0.66), 6.8, X(s * 0.78), 7.2, X(s * 0.74), 7.85); g.bezierCurveTo(X(s * 0.72), 8.4, X(s * 0.63), 8.85, X(s * 0.605), 9.32); g.lineTo(X(s * 0.295), 9.32); g.bezierCurveTo(X(s * 0.28), 8.85, X(s * 0.3), 8.4, X(s * 0.32), 7.95); g.bezierCurveTo(X(s * 0.27), 7.4, X(s * 0.14), 7.1, X(s * 0.1), 6.8); g.closePath(); };
    fillNoStroke(g, leg, s > 0 ? c.skinShade : c.skin);
    so(g, g => { g.moveTo(X(s * 0.605), 9.32); g.bezierCurveTo(X(s * 0.63), 8.85, X(s * 0.72), 8.4, X(s * 0.74), 7.85); g.bezierCurveTo(X(s * 0.78), 7.2, X(s * 0.66), 6.8, X(s * 0.3), 6.8); }, L);
    so(g, g => { g.moveTo(X(s * 0.295), 9.32); g.bezierCurveTo(X(s * 0.28), 8.85, X(s * 0.3), 8.4, X(s * 0.32), 7.95); g.bezierCurveTo(X(s * 0.27), 7.4, X(s * 0.14), 7.1, X(s * 0.1), 6.8); }, L);
    clipTo(g, leg, () => { so(g, g => { g.moveTo(X(s * 0.42), 7.8); g.quadraticCurveTo(X(s * 0.52), 7.9, X(s * 0.64), 7.8); }, L * 0.5, c.skinDeep); so(g, g => { g.moveTo(X(s * 0.44), 7.98); g.quadraticCurveTo(X(s * 0.52), 8.03, X(s * 0.6), 7.97); }, L * 0.4, c.skinDeep); });
  }
  if (F.frock) { frockSkirt(g, c, 0.92, 1.5, 1.5, 3); return; }
  const nk = g => { g.moveTo(X(-1.0), 5.2); g.lineTo(X(1.0), 5.2); g.bezierCurveTo(X(1.04), 5.8, X(1.06), 6.6, X(1.04), 7.16); g.quadraticCurveTo(X(0.58), 7.28, X(0.1), 7.22); g.lineTo(X(0.04), 6.2); g.lineTo(X(-0.04), 6.2); g.lineTo(X(-0.1), 7.22); g.quadraticCurveTo(X(-0.58), 7.28, X(-1.04), 7.16); g.bezierCurveTo(X(-1.06), 6.6, X(-1.04), 5.8, X(-1.0), 5.2); g.closePath(); };
  fs(g, nk, F.niker);
  if (F.dhotiBorder) {
    clipTo(g, nk, () => {
      g.fillStyle = F.nikerS; g.fillRect(X(0.5), 5.1, 1, 2);
      for (const s of [-1, 1]) fs(g, g => g.rect(X(s * 0.1) - (s < 0 ? 1.05 : 0), 6.96, 1.05, 0.24), F.dhotiBorder, L * 0.45);
    });
  } else {
    clipTo(g, nk, () => { g.fillStyle = F.nikerS; g.fillRect(X(0.5), 5.1, 1, 2); so(g, g => { g.moveTo(X(0.02), 5.3); g.quadraticCurveTo(X(0.1), 5.7, X(0.02), 6.0); }, L * 0.6); for (const s of [-1, 1]) so(g, g => { g.moveTo(X(s * 0.13), 7.15); g.lineTo(X(s * 1.06), 7.15); }, L * 0.5, 'rgba(0,0,0,0.35)');
      so(g, g => { g.moveTo(X(-0.7), 5.55); g.quadraticCurveTo(X(-0.55), 5.8, X(-0.6), 6.1); }, L * 0.5, 'rgba(0,0,0,0.35)'); });
  }
}
function childFront(g, c, F, expr) {
  g.save(); g.translate(0, CHILD_D);
  g.save(); bodyFrame(g); nikerLegsFront(g, c, F); g.restore(); L = 0.018;
  g.save(); g.translate(X0 - 1.5, 0); drawBustLayer(g, { ...c, full: true }, expr); g.restore();
  g.save(); bodyFrame(g); for (const s of [-1, 1]) armFront(g, c, s, c.cloth, c.clothShade, F.frock ? 3.5 : 3.85, F, {}); if (F.frock) for (const s of [-1, 1]) puffSleeve(g, s, X0, L, c.cloth, c.clothShade); g.restore(); L = 0.018;
  g.restore();
}
function childSide(g, c, F, expr) {
  g.save(); g.translate(0, CHILD_D);
  g.save(); bodyFrame(g);
  for (const far of [1, 0]) { rigLeg(g, far, (g) => { const dx = far ? -0.12 : 0; // seamless calf -> ankle -> foot
    chappalSide(g, c, X(-0.2 + dx), X(0.42 + dx), 9.82, far, '#2a5ab0', '#e8e4dc', 1.3);
    const leg = g => { g.moveTo(X(0.36 + dx), 6.8); g.bezierCurveTo(X(0.42 + dx), 7.4, X(0.36 + dx), 7.8, X(0.3 + dx), 8.25); g.bezierCurveTo(X(0.24 + dx), 8.7, X(0.18 + dx), 9.05, X(0.13 + dx), 9.35); g.lineTo(X(-0.14 + dx), 9.35); g.bezierCurveTo(X(-0.18 + dx), 8.95, X(-0.26 + dx), 8.5, X(-0.24 + dx), 8.05); g.bezierCurveTo(X(-0.2 + dx), 7.6, X(-0.32 + dx), 7.1, X(-0.36 + dx), 6.8); g.closePath(); };
    fillNoStroke(g, leg, far ? c.skinShade : c.skin);
    so(g, g => { g.moveTo(X(0.13 + dx), 9.35); g.bezierCurveTo(X(0.18 + dx), 9.05, X(0.24 + dx), 8.7, X(0.3 + dx), 8.25); g.bezierCurveTo(X(0.36 + dx), 7.8, X(0.42 + dx), 7.4, X(0.36 + dx), 6.8); }, L);
    so(g, g => { g.moveTo(X(-0.14 + dx), 9.35); g.bezierCurveTo(X(-0.18 + dx), 8.95, X(-0.26 + dx), 8.5, X(-0.24 + dx), 8.05); g.bezierCurveTo(X(-0.2 + dx), 7.6, X(-0.32 + dx), 7.1, X(-0.36 + dx), 6.8); }, L);
    so(g, g => { g.moveTo(X(0.22 + dx), 7.92); g.quadraticCurveTo(X(0.3 + dx), 8.0, X(0.36 + dx), 7.92); }, L * 0.5, c.skinDeep);
  }, far ? -0.13 : 0); }
  const nk = g => { g.moveTo(X(0.62), 5.2); g.bezierCurveTo(X(0.66), 5.8, X(0.68), 6.6, X(0.66), 7.25); g.lineTo(X(-0.7), 7.25); g.bezierCurveTo(X(-0.72), 6.5, X(-0.72), 5.7, X(-0.66), 5.2); g.closePath(); };
  if (!F.frock) fs(g, nk, F.niker); if (!F.frock) clipTo(g, nk, () => { g.fillStyle = F.nikerS; g.fillRect(X(-0.9), 5, 0.4, 2); if (F.dhotiBorder) { fs(g, g => g.rect(X(-0.8), 6.96, 1.6, 0.24), F.dhotiBorder, L * 0.45); } so(g, g => { g.moveTo(X(-0.7), 7.15); g.lineTo(X(0.66), 7.15); }, L * 0.5, 'rgba(0,0,0,0.35)'); });
  const neck = g => { g.moveTo(X(0.12), 1.5); g.lineTo(X(0.16), 2.7); g.lineTo(X(-0.3), 2.7); g.lineTo(X(-0.28), 1.5); g.closePath(); }; fs(g, neck, c.skin); clipTo(g, neck, () => { g.fillStyle = c.skinShade; g.fillRect(X(-0.4), 1.5, 0.2, 1.3); });
  const sh = g => { g.moveTo(X(0.18), 2.42); g.bezierCurveTo(X(0.55), 2.9, X(0.68), 3.4, X(0.7), 3.9); g.bezierCurveTo(X(0.74), 4.5, X(0.72), 5.0, X(0.68), 5.45); g.lineTo(X(-0.72), 5.45); g.bezierCurveTo(X(-0.7), 4.6, X(-0.64), 3.8, X(-0.6), 3.2); g.bezierCurveTo(X(-0.5), 2.85, X(-0.4), 2.62, X(-0.3), 2.32); g.closePath(); };
  fs(g, sh, c.cloth); clipTo(g, sh, () => { if (F.frock) frockPrint(g, X(-0.9), 2.3, 1.8, 3.2, 6); g.fillStyle = c.clothShade; g.fillRect(X(-0.9), 2.2, 0.4, 3.4); so(g, g => { g.moveTo(X(-0.62), 5.28); g.lineTo(X(0.56), 5.28); }, L * 0.5, 'rgba(0,0,0,0.35)'); });
  if (F.frock) { frockSkirt(g, c, 0.72, 1.06, 1.1, 5); frockSash(g, c, 0.74, 0.72); fs(g, g => { g.moveTo(X(0.08), 2.4); g.bezierCurveTo(X(0.3), 2.42, X(0.44), 2.55, X(0.38), 2.72); g.quadraticCurveTo(X(0.2), 2.76, X(0.06), 2.6); g.closePath(); }, FROCK_WHITE, L * 0.8); }
  if (!F.frock) fs(g, g => { g.moveTo(X(0.18), 2.42); g.lineTo(X(0.42), 2.72); g.lineTo(X(0.06), 2.66); g.closePath(); }, c.cloth, L * 0.8); // collar point
  if (c.thread !== false) so(g, g => { g.moveTo(X(0.1), 2.4); g.quadraticCurveTo(X(0.32), 2.75, X(0.36), 2.9); }, L * 1.8, '#0e0c0c'); if (c.thread !== false) fs(g, g => g.roundRect(X(0.32), 2.88, 0.08, 0.15, 0.03), '#9aa0a8', L * 0.6); // thread + tabeez
  if (c.gamShoulder && c.gam && !c.thorthu) { // child gamchha over the near shoulder (matches the front view)
    for (const [x0, x1, y1] of [[0.2, 0.46, 4.4], [-0.5, -0.24, 4.1]]) { const st = g => { g.moveTo(X(x0), 2.44); g.lineTo(X(x1), 2.52); g.lineTo(X(x1 + 0.02), y1); g.lineTo(X(x0 + 0.02), y1 - 0.04); g.closePath(); };
      fs(g, st, c.gam); clipTo(g, st, () => checkCloth(g, X(x0 - 0.1), 2.3, 0.5, 2.3, c.gam, 0.8)); so(g, st, L); for (let i = 0; i < 5; i++) so(g, g => { const x = X(x0 + 0.03 + i * 0.045); g.moveTo(x, y1 - 0.02); g.lineTo(x, y1 + 0.07); }, L * 0.6, '#efe6d6'); }
    const top = g => { g.moveTo(X(-0.5), 2.46); g.quadraticCurveTo(X(-0.1), 2.3, X(0.46), 2.5); g.lineTo(X(0.44), 2.64); g.quadraticCurveTo(X(-0.1), 2.46, X(-0.48), 2.6); g.closePath(); }; fs(g, top, c.gam); clipTo(g, top, () => checkCloth(g, X(-0.55), 2.2, 1.1, 0.5, c.gam, 0.8)); so(g, top, L);
  }
  drawArmCapsuleRig(g, c, F, { isMan: !F.frock, ax: 0.02, child: true, puff: F.frock });
  g.restore(); L = 0.018;
  g.save(); P(g, g => { g.rect(-5, -5, 20, 6.95); g.moveTo(X(0.4), 1.9); g.bezierCurveTo(X(0.4), 2.3, X(0.2), 2.45, X(0.1), 2.5); g.lineTo(X(-0.28), 2.5); g.lineTo(X(-0.5), 1.9); g.closePath(); }); g.clip(); profileHead(g, c, F); g.restore(); // clip under the jaw curve + a short neck, never a straight cut at the chin
  profileHair(g, c, F);
  if (c.hair === 'plaits') { braid(g, c, [[X(-0.22), 1.62], [X(-0.08), 2.0], [X(0.2), 2.3], [X(0.28), 2.9]], 0.15, 0.1, 10, L); ribbonBow(g, c, X(0.28), 2.92, 0.7, L); }
  if (!c.topi && c.hair !== 'plaits' && c.hair !== 'munjya') for (const [x, y, a, l] of [[0.0, 0.36, -1.7, 0.12], [-0.25, 0.4, -2.2, 0.13], [0.2, 0.42, -1.1, 0.09]]) fs(g, g => { g.moveTo(X(x - 0.05), y + 0.04); g.quadraticCurveTo(X(x + Math.cos(a) * l * 0.4), y + Math.sin(a) * l * 0.6, X(x + Math.cos(a) * l), y + Math.sin(a) * l); g.quadraticCurveTo(X(x + Math.cos(a) * l * 0.2 + 0.03), y + Math.sin(a) * l * 0.2, X(x + 0.05), y + 0.04); g.closePath(); }, c.hairCol, L * 0.8);
  g.restore();
}
function childBack(g, c, F) {
  g.save(); g.translate(0, CHILD_D);
  g.save(); bodyFrame(g);
  for (const s of [-1, 1]) {
    backAnkleFoot(g, c, s, X(s * 0.45), 9.80, '#e8e4dc', 1.3);
    const leg = g => { g.moveTo(X(s * 0.3), 6.8); g.bezierCurveTo(X(s * 0.66), 6.8, X(s * 0.78), 7.2, X(s * 0.74), 7.85); g.bezierCurveTo(X(s * 0.72), 8.4, X(s * 0.63), 8.85, X(s * 0.595), 9.32); g.lineTo(X(s * 0.305), 9.32); g.bezierCurveTo(X(s * 0.28), 8.85, X(s * 0.3), 8.4, X(s * 0.32), 7.95); g.bezierCurveTo(X(s * 0.27), 7.4, X(s * 0.14), 7.1, X(s * 0.1), 6.8); g.closePath(); };
    fillNoStroke(g, leg, s > 0 ? c.skinShade : c.skin);
    so(g, g => { g.moveTo(X(s * 0.595), 9.32); g.bezierCurveTo(X(s * 0.63), 8.85, X(s * 0.72), 8.4, X(s * 0.74), 7.85); g.bezierCurveTo(X(s * 0.78), 7.2, X(s * 0.66), 6.8, X(s * 0.3), 6.8); }, L);
    so(g, g => { g.moveTo(X(s * 0.305), 9.32); g.bezierCurveTo(X(s * 0.28), 8.85, X(s * 0.3), 8.4, X(s * 0.32), 7.95); g.bezierCurveTo(X(s * 0.27), 7.4, X(s * 0.14), 7.1, X(s * 0.1), 6.8); }, L);
    so(g, g => { g.moveTo(X(s * 0.42), 7.95); g.quadraticCurveTo(X(s * 0.54), 7.87, X(s * 0.64), 7.95); }, L * 0.5, c.skinDeep);
  }
  const nk = g => { g.moveTo(X(-1.0), 5.2); g.lineTo(X(1.0), 5.2); g.bezierCurveTo(X(1.04), 5.8, X(1.06), 6.6, X(1.04), 7.16); g.quadraticCurveTo(X(0.58), 7.28, X(0.1), 7.22); g.lineTo(X(0.04), 6.2); g.lineTo(X(-0.04), 6.2); g.lineTo(X(-0.1), 7.22); g.quadraticCurveTo(X(-0.58), 7.28, X(-1.04), 7.16); g.bezierCurveTo(X(-1.06), 6.6, X(-1.04), 5.8, X(-1.0), 5.2); g.closePath(); };
  if (!F.frock) fs(g, nk, F.niker); if (!F.frock) clipTo(g, nk, () => { g.fillStyle = F.nikerS; g.fillRect(X(0.5), 5.1, 1, 2); if (F.dhotiBorder) { fs(g, g => g.rect(X(-1.2), 6.96, 2.4, 0.24), F.dhotiBorder, L * 0.45); } else for (const s of [-1, 1]) fs(g, g => g.rect(X(s * 0.3) - (s < 0 ? 0.36 : 0), 5.5, 0.36, 0.4), s > 0 ? F.nikerS : F.niker, L * 0.6); });
  for (const s of [-1, 1]) { const sx = v => X(s * v);
    const arm = g => { g.moveTo(sx(0.9), 2.47); g.bezierCurveTo(sx(1.0), 2.45, sx(1.1), 2.52, sx(1.16), 2.64); g.bezierCurveTo(sx(1.33), 2.9, sx(1.42), 3.4, sx(1.44), 3.9); g.bezierCurveTo(sx(1.46), 4.4, sx(1.45), 4.75, sx(1.42), 5.0); g.bezierCurveTo(sx(1.38), 5.5, sx(1.33), 5.8, sx(1.3), 6.05);
      g.lineTo(sx(1.06), 6.05); g.bezierCurveTo(sx(1.06), 5.6, sx(1.06), 5.2, sx(1.08), 4.75); g.bezierCurveTo(sx(1.06), 4.2, sx(1.02), 3.7, sx(1.0), 3.35); g.bezierCurveTo(sx(0.97), 3.0, sx(0.93), 2.7, sx(0.9), 2.47); g.closePath(); };
    fs(g, arm, s > 0 ? c.skinShade : c.skin); clipTo(g, arm, () => { fillNoStroke(g, g => g.rect(X(-3), 0, 6, F.frock ? 3.5 : 3.85), s > 0 ? c.clothShade : c.cloth); so(g, g => { const y = F.frock ? 3.5 : 3.85; g.moveTo(X(-3), y); g.lineTo(X(3), y); }, L); so(g, g => { g.moveTo(sx(1.1), 4.72); g.quadraticCurveTo(sx(1.25), 4.8, sx(1.38), 4.74); }, L * 0.6, 'rgba(0,0,0,0.35)'); });
    so(g, arm); if (F.frock) puffSleeve(g, s, X0, L, c.cloth, c.clothShade); hand(g, c, X(s * 1.18), 6.0, s, F, false); }
  const t = g => { g.moveTo(X(-0.27), 2.3); g.bezierCurveTo(X(-0.6), 2.38, X(-0.85), 2.44, X(-0.98), 2.52); g.bezierCurveTo(X(-1.04), 2.9, X(-1.02), 3.3, X(-0.98), 3.6); g.lineTo(X(-1.0), 5.35); g.lineTo(X(1.0), 5.35); g.lineTo(X(0.98), 3.6); g.bezierCurveTo(X(1.02), 3.3, X(1.04), 2.9, X(0.98), 2.52); g.bezierCurveTo(X(0.85), 2.44, X(0.6), 2.38, X(0.27), 2.3); g.closePath(); };
  fs(g, t, c.cloth); clipTo(g, t, () => { if (F.frock) frockPrint(g, X(-1.1), 2.2, 2.2, 3.2, 8); g.fillStyle = c.clothShade; g.fillRect(X(0.5), 2, 1, 3.5); so(g, g => { g.moveTo(X(-1), 2.85); g.quadraticCurveTo(X(0), 2.95, X(1), 2.85); }, L * 0.6); so(g, g => { g.moveTo(X(0), 2.9); g.lineTo(X(0), 3.15); }, L * 0.5, 'rgba(0,0,0,0.35)'); so(g, g => { g.moveTo(X(-1), 5.25); g.lineTo(X(1), 5.25); }, L * 0.5, 'rgba(0,0,0,0.35)');
    if (c.hair === 'munjya') { so(g, g => { g.moveTo(X(0.36), 2.36); g.quadraticCurveTo(X(-0.15), 3.6, X(-0.82), 5.18); }, L * 2.1, '#f8f4ea'); so(g, g => { g.moveTo(X(0.36), 2.36); g.quadraticCurveTo(X(-0.15), 3.6, X(-0.82), 5.18); }, L * 0.55, 'rgba(30,22,18,0.4)'); } });
  if (c.gamShoulder && c.gam && !c.thorthu) { // child gamchha from the back: over his left shoulder, end down the back
    const st = g => { g.moveTo(X(-0.94), 2.5); g.lineTo(X(-0.6), 2.42); g.lineTo(X(-0.56), 4.3); g.lineTo(X(-0.9), 4.34); g.closePath(); };
    fs(g, st, c.gam); clipTo(g, st, () => checkCloth(g, X(-1.0), 2.3, 0.5, 2.1, c.gam, 0.8)); so(g, st, L); for (let i = 0; i < 6; i++) so(g, g => { const x = X(-0.88 + i * 0.05); g.moveTo(x, 4.32); g.lineTo(x, 4.4); }, L * 0.6, '#efe6d6');
  }
  fs(g, g => { g.moveTo(X(-0.3), 2.2); g.quadraticCurveTo(X(0), 2.3, X(0.3), 2.2); g.lineTo(X(0.32), 2.38); g.quadraticCurveTo(X(0), 2.48, X(-0.32), 2.38); g.closePath(); }, F.frock ? FROCK_WHITE : c.cloth, L * 0.8); // collar
  if (F.frock) { frockSkirt(g, c, 0.98, 1.5, 1.5, 4); frockSash(g, c, 1.0, 1.0);
    for (const s of [-1, 1]) { fs(g, g => { g.moveTo(X(s * 0.04), FROCK_W + 0.08); g.bezierCurveTo(X(s * 0.1), 4.6, X(s * 0.16), 4.9, X(s * 0.2), 5.15); g.lineTo(X(s * 0.06), 5.1); g.bezierCurveTo(X(s * 0.04), 4.8, X(s * 0.0), 4.5, X(s * 0.0), FROCK_W + 0.08); g.closePath(); }, c.sash, L * 0.7); // sash tails
      fs(g, g => { g.moveTo(X(0), FROCK_W); g.bezierCurveTo(X(s * 0.2), FROCK_W - 0.2, X(s * 0.36), FROCK_W - 0.08, X(s * 0.34), FROCK_W + 0.04); g.bezierCurveTo(X(s * 0.32), FROCK_W + 0.18, X(s * 0.16), FROCK_W + 0.16, X(0), FROCK_W); g.closePath(); }, c.sash, L * 0.8); }
    fs(g, g => g.ellipse(X(0), FROCK_W + 0.01, 0.07, 0.08, 0, 0, TAU), c.sash, L * 0.8); }
  const neck = g => { g.moveTo(X(-0.22), 1.3); g.lineTo(X(-0.24), 2.3); g.lineTo(X(0.24), 2.3); g.lineTo(X(0.22), 1.3); g.closePath(); };
  fs(g, neck, c.skin); clipTo(g, neck, () => { g.fillStyle = c.skinShade; g.fillRect(X(0.08), 1.3, 0.4, 1.1); }); so(g, g => { g.moveTo(X(-0.23), 2.0); g.quadraticCurveTo(X(0), 2.08, X(0.23), 2.0); }, L * 1.8, '#0e0c0c'); // thread round the neck
  g.restore(); L = 0.018;
  for (const s of [-1, 1]) { const x = X(s * 0.56 * 1.07); fs(g, g => { g.moveTo(x, 1.2); g.bezierCurveTo(x + s * 0.12, 1.13, x + s * 0.14, 1.4, x + s * 0.04, 1.53); g.lineTo(x - s * 0.02, 1.5); g.closePath(); }, s > 0 ? c.skinShade : c.skin, L * 0.8); }
  if (c.hair === 'plaits') { // girl from behind: centre parting, hair pulled back, two plaits going forward over the shoulders (they hang in front, as in the front view)
    for (const s of [-1, 1]) braid(g, c, [[X(s * 0.08), 1.82], [X(s * 0.26), 1.98], [X(s * 0.44), 2.14], [X(s * 0.58), 2.4]], 0.15, 0.14, 5, L);
    const h = g => { g.moveTo(X(-0.64), 1.3); g.bezierCurveTo(X(-0.7), 0.6, X(-0.42), 0.32, X(0), 0.32); g.bezierCurveTo(X(0.42), 0.32, X(0.7), 0.6, X(0.64), 1.3); g.bezierCurveTo(X(0.6), 1.62, X(0.38), 1.84, X(0.08), 1.9); g.lineTo(X(-0.08), 1.9); g.bezierCurveTo(X(-0.38), 1.84, X(-0.6), 1.62, X(-0.64), 1.3); g.closePath(); };
    fs(g, h, c.hairCol); clipTo(g, h, () => { for (let i = -9; i <= 9; i++) so(g, g => { g.moveTo(X(i * 0.06), 0.34); g.quadraticCurveTo(X(i * 0.05), 1.2, X(i * 0.012), 1.9); }, L * 0.4, 'rgba(255,255,255,0.13)'); so(g, g => { g.moveTo(X(0), 0.36); g.lineTo(X(0), 1.9); }, L * 0.6, 'rgba(0,0,0,0.6)'); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X(0.25), 0.3, 1, 2); });
  } else if (c.hair === 'munjya') {
    const hd = g => g.ellipse(X(0), 1.14, 0.58, 0.72, 0, 0, TAU);
    fs(g, hd, c.skin, L);
    clipTo(g, hd, () => { g.fillStyle = c.skinShade; g.fillRect(X(0.24), 0.3, 1, 2); });
    so(g, g => { g.moveTo(X(-0.56), 0.80); g.quadraticCurveTo(X(0), 0.54, X(0.56), 0.80); }, L * 0.5, 'rgba(30,25,22,0.45)');
    const tf = g => { g.moveTo(X(-0.08), 0.48); g.bezierCurveTo(X(-0.18), 0.18, X(0.02), -0.02, X(0.18), 0.14); g.bezierCurveTo(X(0.24), 0.30, X(0.10), 0.44, X(0.08), 0.48); g.closePath(); };
    fs(g, tf, c.hairCol, L);
    so(g, g => { g.moveTo(X(-0.06), 0.48); g.lineTo(X(0.08), 0.48); }, L * 1.2, '#c82424');
  } else {
  const h = g => { g.moveTo(X(-0.62), 1.45); g.bezierCurveTo(X(-0.7), 0.7, X(-0.42), 0.38, X(0), 0.36); g.bezierCurveTo(X(0.42), 0.38, X(0.7), 0.7, X(0.62), 1.45); g.bezierCurveTo(X(0.52), 1.72, X(0.3), 1.84, X(0), 1.86); g.bezierCurveTo(X(-0.3), 1.84, X(-0.52), 1.72, X(-0.62), 1.45); g.closePath(); };
  fs(g, h, c.hairCol); clipTo(g, h, () => { for (let i = -8; i <= 8; i++) so(g, g => { g.moveTo(X(i * 0.03), 0.5); g.quadraticCurveTo(X(i * 0.07), 1.2, X(i * 0.06), 1.9); }, L * 0.4, 'rgba(255,255,255,0.13)'); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X(0.25), 0.3, 1, 2); });
  for (const [x, a, l] of [[-0.1, -1.6, 0.13], [0.15, -1.2, 0.15], [0.35, -0.8, 0.09]]) fs(g, g => { const y = 0.4; g.moveTo(X(x - 0.05), y + 0.04); g.quadraticCurveTo(X(x + Math.cos(a) * l * 0.4), y + Math.sin(a) * l * 0.6, X(x + Math.cos(a) * l), y + Math.sin(a) * l); g.quadraticCurveTo(X(x + Math.cos(a) * l * 0.2 + 0.03), y + Math.sin(a) * l * 0.2, X(x + 0.05), y + 0.04); g.closePath(); }, c.hairCol, L * 0.8);
  }
  if (c.topi) pahadiTopi(g, X(0), 'back', c, L);
  g.restore();
}

// ---------------- entry ----------------
// ---- walk pose (side views): set by drawFigure(..., pose) with pose = { walk: phase 0..1 }
let POSE = null;
// ---------------- RIG (motion.js): legs = thigh / shin / foot, arms = upper / forearm, each segment rotated about its joint ----------------
// Every segment is drawn on its OWN layer and then composited (so overlapping clip passes never double the semi-transparent shading),
// thigh over shin, foot on top, and a round "ball joint" patch in the leg's own colour hides the seam at the knee / elbow.
const layerPool = []; let layerUsed = 0;
function layer(cv) { let c = layerPool[layerUsed]; if (!c) layerPool[layerUsed] = c = document.createElement('canvas'); layerUsed++;
  if (c.width !== cv.width || c.height !== cv.height) { c.width = cv.width; c.height = cv.height; } const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); return [c, g]; }
// joints: [{x, y, a}] cumulative chain (a = canvas rotation); cuts: segment i covers local y in [cuts[i], cuts[i+1]] (with overlap)
function rigChain(g, joints, cuts, order, draw, o = {}) {
  const M = g.getTransform(), mark = layerUsed, lays = [];
  const tf = (q, n) => { for (let i = 0; i <= n; i++) { const J = joints[i]; q.translate(J.x, J.y); q.rotate(J.a); q.translate(-J.x, -J.y); } };
  for (const i of order) { const [c, q] = layer(g.canvas); q.save(); q.setTransform(M); q.lineJoin = q.lineCap = 'round';
    if (o.clipTop != null) { q.beginPath(); q.rect(-50, o.clipTop, 100, 60); q.clip(); }
    tf(q, i); const y0 = i ? cuts[i] - 0.16 : -50, y1 = i < cuts.length - 1 ? cuts[i + 1] + 0.16 : 60; q.beginPath(); q.rect(-50, y0, 100, y1 - y0); q.clip();
    draw(q); q.restore(); lays[i] = c; }
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  for (const i of order) { g.drawImage(lays[i], 0, 0);
    if (o.patch && i === o.patch.after) { // ball joint at joint o.patch.j: colour + width read from the upper segment's own pixels
      const J = joints[o.patch.j], q0 = new DOMMatrix(M.toString()); for (let k = 0; k < o.patch.j; k++) { const Q = joints[k]; q0.translateSelf(Q.x, Q.y); q0.rotateSelf(Q.a * 180 / Math.PI); q0.translateSelf(-Q.x, -Q.y); }
      // width measured ACROSS the upper segment (its rotation A), not along a pixel row: a raised arm read its whole length as 'width'
      const P0 = q0.transformPoint(new DOMPoint(J.x + (o.patch.dx || 0), J.y)), L0 = lays[i].getContext('2d', { willReadFrequently: true }), W = lays[i].width, Hh = lays[i].height;
      const P1 = q0.transformPoint(new DOMPoint(J.x + (o.patch.dx || 0) + 1, J.y)), ul = Math.hypot(P1.x - P0.x, P1.y - P0.y) || 1, ux = (P1.x - P0.x) / ul, uy = (P1.y - P0.y) / ul, R = Math.ceil(0.9 * Math.hypot(M.a, M.b));
      const bx0 = Math.max(0, Math.round(P0.x) - R), by0 = Math.max(0, Math.round(P0.y) - R), bw = Math.min(W - bx0, 2 * R + 1), bh = Math.min(Hh - by0, 2 * R + 1);
      if (bw > 4 && bh > 4) { const box = L0.getImageData(bx0, by0, bw, bh).data, al = (x, y) => { const X1 = Math.round(x) - bx0, Y1 = Math.round(y) - by0; return X1 < 0 || Y1 < 0 || X1 >= bw || Y1 >= bh ? 0 : box[(Y1 * bw + X1) * 4 + 3]; };
        if (al(P0.x, P0.y) > 200) { let a = 0, b = 0; while (a < R && al(P0.x - ux * (a + 1), P0.y - uy * (a + 1)) > 200) a++; while (b < R && al(P0.x + ux * (b + 1), P0.y + uy * (b + 1)) > 200) b++;
          const w = a + b, inset = Math.max(2, w * 0.12), r = w / 2 - inset, cx = P0.x + ux * (b - a) / 2, cy = P0.y + uy * (b - a) / 2;
          const X1 = Math.round(cx) - bx0, Y1 = Math.round(cy) - by0, k4 = (Math.max(0, Math.min(bh - 1, Y1)) * bw + Math.max(0, Math.min(bw - 1, X1))) * 4, col = `rgb(${box[k4]},${box[k4 + 1]},${box[k4 + 2]})`;
          if (r > 2 && Math.abs(J.a) > 0.04) { g.save(); if (o.clipTop != null) { const t = M.transformPoint(new DOMPoint(0, o.clipTop)); g.beginPath(); g.rect(0, t.y, W, 1e5); g.clip(); }
            g.fillStyle = col; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); g.restore(); } } } } }
  g.restore(); layerUsed = mark;
}
function rigLeg(g, far, draw, dx = 0) {
  if (!POSE || !POSE.G || POSE.amp < 1e-3) { g.save(); draw(g); g.restore(); return; }
  const G = POSE.G, [h, k, a] = anglesAt(POSE.walk, far, POSE.amp, G.kneeK);
  rigChain(g, [{ x: X(0), y: G.hip, a: -h }, { x: X(G.kx + dx), y: G.knee, a: k }, { x: X(G.ax + dx), y: G.ankle, a }], [0, G.knee, G.ankle], [1, 0, 2], draw,
    { clipTop: G.clipTop, patch: { j: 1, after: 0, dx: 0.05 } });
}
function rigArm(g, draw, handOnly = false) {
  if (!POSE || !POSE.G || (POSE.amp < 1e-3 && !POSE.arm)) { g.save(); draw(g); g.restore(); return; }
  let [sA, eA] = POSE.amp > 1e-3 ? armAngles(POSE.walk, POSE.amp) : [0, 0];
  if (POSE.arm) { const w = POSE.arm.w ?? 1; sA += (POSE.arm.sh - sA) * w; eA += (POSE.arm.el - eA) * w; } // gesture (motion.js GESTURES) blended over the swing
  const J = [{ x: X(ARM.sx), y: ARM.sy, a: sA }, { x: X(ARM.ex), y: ARM.ey, a: -eA }];
  if (handOnly) { g.save(); for (const j of J) { g.translate(j.x, j.y); g.rotate(j.a); g.translate(-j.x, -j.y); } draw(g); g.restore(); return; }
  rigChain(g, J, [0, ARM.ey], [1, 0], draw, { patch: { j: 1, after: 0 } });
}
// leg points (for cloth that must follow the legs: lungi / saree hem)
function legAt(far, x, y, dx = 0) { if (!POSE || !POSE.G) return [X(x + dx), y]; const G = POSE.G; return legPoint({ ...G, kx: G.kx + dx, ax: G.ax + dx }, anglesAt(POSE.walk, far, POSE.amp, G.kneeK), x + dx, y); }
const walking = () => !!(POSE && POSE.G && POSE.amp > 1e-3);
// ---- body builds: the figure is drawn in its base proportions, then re-mapped row by row (bigger head, wider torso, shorter legs).
// Zones (canvas y): head = top..neck, torso = neck..hip, legs = hip..foot. The feet stay on FOOT so placement code is unchanged.
export const BUILDS = {
  toon:  { head: 0.96, torsoW: 1.14, torsoH: 0.76, legW: 1.06, legH: 1.02 },   // balanced long legs: legs clearly longer than upper torso+head
  slim:  { head: 0.94, torsoW: 1.02, torsoH: 0.76, legW: 0.98, legH: 1.10 },
  heavy: { head: 0.96, torsoW: 1.28, torsoH: 0.78, legW: 1.18, legH: 1.00 },
  short: { head: 0.98, torsoW: 1.14, torsoH: 0.76, legW: 1.08, legH: 0.96 },
  tall:  { head: 0.90, torsoW: 1.06, torsoH: 0.76, legW: 1.02, legH: 1.14 },
  old:   { head: 0.96, torsoW: 1.12, torsoH: 0.76, legW: 1.06, legH: 0.98 },
  child: { head: 0.98, torsoW: 1.10, torsoH: 0.94, legW: 1.08, legH: 1.00 },
  none:  null,
};
const FOOT_Y = 11.25;
function buildOf(c, F) {
  const b = c.build ?? (F.child ? 'child' : c.old ? 'old' : 'toon');
  return typeof b === 'string' ? BUILDS[b] : b;
}
const smooth = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
// the step size this person walks with: their gait (age, wrap) capped so the stride fits the texture (scenes pass it to walkPlan)
// FOOT CALIBRATION: the rig's heel/toe must be where the DRAWN sole ends (chappal tip, bare toes, child feet). A model toe shorter than the
// drawing made the real tip sink and skate (motionqc). Measured once per character: draw the mid-stance frame (near foot flat, the other
// one swinging), find the sole's pixel run, undo the tiny mid-stance hip offset, store heel/toe in the leg geometry.
const GEOM = new Map();
const isSide = v => v === 'left' || v === 'right';
const isQFront = v => v === 'qleft' || v === 'qright';
const isTurned = v => isSide(v) || isQFront(v);
const isFlip = v => v === 'left' || v === 'qleft';
const Q_NEAR = -0.18, Q_FAR = 0.22; // 3/4 walk stance lanes (ankle-relative leg pivots stay aligned on ground plane)
const stanceLane = (far, child = false) => walking() ? (far ? Q_FAR : Q_NEAR) : (child ? (far ? 0.28 : -0.20) : (far ? 0.34 : -0.24)); // natural separated 3/4 standing contrapposto stance (Mn3ZEHMDx1Q)
function qLane(g, lane, far, fn) { g.save(); g.translate(lane, 0); rigLeg(g, far, fn, 0); g.restore(); }
function chappalQ34(g, c, far, y = 11.2, strap = '#2a2a2a', sole = '#4a3426', k = 1, bare = false, alta = false) { // sculpted 3/4 ankle -> Achilles -> plantar arch -> 5 cascading toes
  if (k !== 1) { g.save(); g.translate(X(0), y); g.scale(k, k); g.translate(-X(0), -y); chappalQ34(g, c, far, y, strap, sole, 1, bare, alta); g.restore(); return; }
  const x0 = X(-0.22), x1 = X(0.58), yb = !bare && sole ? y - 0.048 : y;
  if (!bare && sole) fs(g, g => g.roundRect(x0 - 0.04, y - 0.05, x1 - x0 + 0.09, 0.052, 0.022), sole, L * 0.65);
  const ft = g => {
    g.moveTo(X(0.112), y - 0.54);
    g.bezierCurveTo(X(0.122), y - 0.36, X(0.142), y - 0.24, X(0.26), y - 0.175);
    g.bezierCurveTo(X(0.38), y - 0.125, x1 - 0.06, yb - 0.072, x1 - 0.015, yb - 0.042);
    g.bezierCurveTo(x1 + 0.020, yb - 0.020, x1 - 0.010, yb + 0.004, x1 - 0.062, yb - 0.006);
    g.quadraticCurveTo(x1 - 0.095, yb + 0.010, x1 - 0.128, yb - 0.005);
    g.quadraticCurveTo(x1 - 0.162, yb + 0.012, x1 - 0.198, yb - 0.004);
    g.quadraticCurveTo(x1 - 0.235, yb + 0.008, x1 - 0.275, yb);
    g.lineTo(X(0.28), yb);
    g.quadraticCurveTo(X(0.06), yb - (bare ? 0.032 : 0.014), x0 + 0.06, yb);
    g.bezierCurveTo(x0 - 0.038, yb - 0.015, x0 - 0.042, y - 0.14, x0 - 0.008, y - 0.23);
    g.bezierCurveTo(X(-0.130), y - 0.32, X(-0.120), y - 0.43, X(-0.115), y - 0.54);
    g.closePath();
  };
  const ftOut = g => {
    g.moveTo(X(0.112), y - 0.54);
    g.bezierCurveTo(X(0.122), y - 0.36, X(0.142), y - 0.24, X(0.26), y - 0.175);
    g.bezierCurveTo(X(0.38), y - 0.125, x1 - 0.06, yb - 0.072, x1 - 0.015, yb - 0.042);
    g.bezierCurveTo(x1 + 0.020, yb - 0.020, x1 - 0.010, yb + 0.004, x1 - 0.062, yb - 0.006);
    g.quadraticCurveTo(x1 - 0.095, yb + 0.010, x1 - 0.128, yb - 0.005);
    g.quadraticCurveTo(x1 - 0.162, yb + 0.012, x1 - 0.198, yb - 0.004);
    g.quadraticCurveTo(x1 - 0.235, yb + 0.008, x1 - 0.275, yb);
    g.lineTo(X(0.28), yb);
    g.quadraticCurveTo(X(0.06), yb - (bare ? 0.032 : 0.014), x0 + 0.06, yb);
    g.bezierCurveTo(x0 - 0.038, yb - 0.015, x0 - 0.042, y - 0.14, x0 - 0.008, y - 0.23);
    g.bezierCurveTo(X(-0.130), y - 0.32, X(-0.120), y - 0.43, X(-0.115), y - 0.54);
  };
  fillNoStroke(g, ft, far ? c.skinShade : c.skin);
  clipTo(g, ft, () => {
    g.fillStyle = 'rgba(0,0,0,0.08)'; P(g, g => { g.moveTo(x0 - 0.05, yb - 0.09); g.lineTo(x1 + 0.03, yb - 0.04); g.lineTo(x1 + 0.03, yb + 0.02); g.lineTo(x0 - 0.05, yb + 0.02); g.closePath(); }); g.fill();
    if (alta) so(g, g => { g.moveTo(x0 - 0.01, yb - 0.01); g.lineTo(x1 - 0.02, yb - 0.01); }, L * 0.9, '#b8141e');
  });
  so(g, ftOut, L * 0.78);
  so(g, g => {
    g.moveTo(X(-0.045), y - 0.26); g.quadraticCurveTo(X(0.01), y - 0.21, X(-0.025), y - 0.16);
    for (const dx of [0.062, 0.128, 0.198, 0.265]) { g.moveTo(x1 - dx, yb - 0.004); g.quadraticCurveTo(x1 - dx - 0.015, yb - 0.032, x1 - dx - 0.032, yb - 0.055); }
    for (const [nx, ny] of [[0.042, -0.044], [0.102, -0.034], [0.165, -0.026]]) { g.moveTo(x1 - nx, yb + ny); g.quadraticCurveTo(x1 - nx - 0.022, yb + ny - 0.010, x1 - nx - 0.040, yb + ny + 0.002); }
  }, L * 0.32, c.skinDeep);
  if (!bare && strap) so(g, g => {
    g.moveTo(x0 + 0.21, y - 0.24); g.quadraticCurveTo(x0 + 0.42, y - 0.11, x1 - 0.16, yb - 0.018);
    g.moveTo(x0 + 0.08, y - 0.12); g.quadraticCurveTo(x0 + 0.32, y - 0.09, x1 - 0.16, yb - 0.018);
  }, 0.032, strap);
}
function chappalQ34Front(g, c, y = 11.2, strap = '#2a2a2a', sole = '#4a3426', k = 1, bare = false, alta = false) { // foreground 3/4 foot facing toward camera (splayed 5 toes contrapposto stance)
  g.save();
  g.translate(X(0), y - 0.54);
  g.rotate(-0.07);
  g.translate(-X(0), -(y - 0.54));
  chappalFront(g, c, -1, X(0.02), y, bare ? null : strap, bare ? null : sole, k, alta);
  g.restore();
}
function shoeQ34(g, col, far, y = 11.2, mojari = false) {
  const x0 = X(-0.20), x1 = X(0.54);
  if (mojari) {
    const sh = g => { g.moveTo(x0, y - 0.45); g.lineTo(x0 - 0.02, y - 0.04); g.quadraticCurveTo((x0 + x1) / 2, y + 0.01, x1, y - 0.06); g.quadraticCurveTo(x1 + 0.12, y - 0.14, x1 + 0.08, y - 0.24); g.quadraticCurveTo(x1 - 0.02, y - 0.14, X(0.14), y - 0.38); g.closePath(); };
    fs(g, sh, col); clipTo(g, sh, () => { g.fillStyle = '#b8141e'; for (let i = 0; i < 3; i++) { P(g, g => g.arc(X(0.06 + i * 0.1), y - 0.18, 0.02, 0, TAU)); g.fill(); } });
    return;
  }
  const sh = g => { g.moveTo(x0, y - 0.46); g.lineTo(x0 - 0.02, y - 0.03); g.lineTo(x1 + 0.04, y - 0.03); g.bezierCurveTo(x1 + 0.06, y - 0.18, X(0.36), y - 0.28, X(0.16), y - 0.46); g.closePath(); };
  fs(g, sh, col);
  clipTo(g, sh, () => { g.fillStyle = 'rgba(255,255,255,0.14)'; P(g, g => g.ellipse(X(0.24), y - 0.16, 0.09, 0.03, -0.2, 0, TAU)); g.fill(); });
  fs(g, g => g.rect(x0 - 0.02, y - 0.06, x1 - x0 + 0.06, 0.06), '#1e1610', L * 0.6);
}
function hemSpreadQ(fr, bk, y = 10.25, lim = [0.55, 0.45]) {
  if (!walking()) return [fr, bk]; let f = fr, b = bk;
  for (const far of [0, 1]) { const lane = far ? Q_FAR : Q_NEAR;
    for (const yy of [y - 0.45, y - 0.2, y, y + 0.3]) { const px = legAt(far, 0, yy, 0)[0] - X0 + lane; f = Math.max(f, px + 0.34); b = Math.min(b, px - 0.24); } }
  const edge = (FW / 2 - 0.22) / (POSE.sx || 1);
  return [Math.min(f, fr + lim[0], edge), Math.max(b, bk - lim[1], -edge)];
}
function walkFeetQ(g, c, F, bare) {
  for (const far of [1, 0]) { const lane = far ? Q_FAR : Q_NEAR, sk = far ? c.skinShade : c.skin;
    qLane(g, lane, far, g => {
      drawAnkleShin(g, c, X(0), 10.05, 10.72, sk, 0.138, 0.110);
      if (bare) {
        chappalQ34(g, c, far, 11.2, null, null, 1, true, F.alta);
        if (F.payal) for (let i = 0; i < 4; i++) fs(g, g => g.arc(X(-0.08 + i * 0.055), 10.60, 0.017, 0, TAU), '#e4c268', L * 0.3);
      } else chappalQ34(g, c, far);
    });
  }
}
function rigArmQ(g, draw, ax = -0.72, handOnly = false) {
  let [sA, eA] = POSE && POSE.amp > 1e-3 ? armAngles(POSE.walk, POSE.amp) : [0.065, 0.14]; // natural relaxed 8-deg elbow bend & arm hang at rest
  if (POSE && POSE.arm) { const w = POSE.arm.w ?? 1; sA += (POSE.arm.sh - sA) * w; eA += (POSE.arm.el - eA) * w; }
  const J = [{ x: X(ax), y: ARM.sy, a: sA }, { x: X(ax - 0.04), y: ARM.ey, a: -eA }];
  if (handOnly) { g.save(); for (const j of J) { g.translate(j.x, j.y); g.rotate(j.a); g.translate(-j.x, -j.y); } draw(g); g.restore(); return; }
  rigChain(g, J, [0, ARM.ey], [1, 0], draw, { patch: { j: 1, after: 0 } });
}
// Seamless 2-segment rounded-capsule arm rig: eliminates sharp flat-clip corners, blank elbow notches & disconnected cuffs at any bend angle
function drawArmCapsuleRig(g, c, F, { isMan = false, ax = -0.74, far = false, child = false, sA = null, eA = null, cuffTrim = null, puff = false } = {}) {
  const def = far ? (walking() ? armAngles(POSE.walk + 0.5, POSE.amp) : [0.03, 0.13]) : (POSE && POSE.amp > 1e-3 ? armAngles(POSE.walk, POSE.amp) : [0.065, 0.14]);
  let sh = sA ?? def[0], el = eA ?? def[1];
  if (!far && POSE && POSE.arm) { const w = POSE.arm.w ?? 1; sh += (POSE.arm.sh - sh) * w; el += (POSE.arm.el - el) * w; }
  else if (far && POSE && POSE.arm && POSE.arm.farSh != null) { const w = POSE.arm.w ?? 1; sh += (POSE.arm.farSh - sh) * w; el += ((POSE.arm.farEl ?? POSE.arm.el) - el) * w; }
  const sx = X(far ? ax : ax - 0.02), sy = ARM.sy;
  const ex = X(far ? ax : ax - 0.05), ey = ARM.ey; // matching circular elbow center
  const er = far ? 0.132 : 0.168;
  const wx = X(far ? ax + 0.005 : ax + 0.11), wy = 6.02, wr = far ? 0.095 : 0.105;
  const hx = X(far ? ax + 0.005 : ax + 0.11), hy = 6.00;
  const isShirt = isMan && F.top === 'shirt';
  const sleeve = child ? c.cloth : (isMan ? (far && F.top === 'vest' ? '#9fb4c6' : (far ? c.clothShade : c.cloth)) : (F.bottom === 'salwar' || c.drape === 'garhwali' ? (far ? (c.clothShade || c.blouse) : (c.blouse || c.cloth)) : c.blouse));
  const cuffY = child ? (F.frock ? 3.50 : 3.85) : (isMan ? (isShirt ? 4.38 : 5.92) : (c.drape === 'garhwali' || F.bottom === 'salwar' ? 5.92 : 3.45));
  const fullSleeve = cuffY > ey + 0.1;
  const skinCol = far ? c.skinShade : c.skin;

  const upperP = q => {
    const sr = far ? 0.14 : 0.20, syCap = far ? 2.59 : 2.60;
    q.moveTo(sx + sr * 0.12, syCap);
    q.bezierCurveTo(sx + sr * 0.85, syCap + 0.08, sx + sr * 1.15, 3.12, ex + er, ey - 0.12);
    q.lineTo(ex + er, ey);
    q.arc(ex, ey, er, 0, Math.PI, false);
    q.bezierCurveTo(ex - er - 0.05, 4.05, sx - sr * 1.18, 3.35, sx - sr * 0.94, 2.92);
    q.bezierCurveTo(sx - sr * 0.72, syCap + 0.08, sx - sr * 0.22, syCap, sx + sr * 0.12, syCap);
    q.closePath();
  };
  const upperOutline = q => { // open across the inner shoulder root so raised/bent sleeves never draw a closed oval seam inside the shirt
    const sr = far ? 0.14 : 0.20, syCap = far ? 2.59 : 2.60;
    q.moveTo(sx + sr * 0.65, 3.00);
    q.bezierCurveTo(sx + sr * 0.95, 3.25, ex + er, ey - 0.35, ex + er, ey);
    q.arc(ex, ey, er, 0, Math.PI, false);
    q.bezierCurveTo(ex - er - 0.05, 4.05, sx - sr * 1.18, 3.35, sx - sr * 0.94, 2.92);
    q.bezierCurveTo(sx - sr * 0.72, syCap + 0.08, sx - sr * 0.28, syCap + 0.01, sx - sr * 0.05, syCap + 0.01);
  };
  const foreP = q => {
    q.moveTo(ex - er, ey);
    q.arc(ex, ey, er, Math.PI, TAU, false);
    q.bezierCurveTo(ex + er, ey + 0.45, wx + wr * 1.05, wy - 0.35, wx + wr, wy);
    q.lineTo(wx - wr, wy);
    q.bezierCurveTo(wx - wr * 1.15, wy - 0.42, ex - er * 1.02, ey + 0.48, ex - er, ey);
    q.closePath();
  };
  const foreOutline = q => { // open at wrist (wx, wy) so no seam line peeks behind hand/bangles
    q.moveTo(wx - wr, wy);
    q.bezierCurveTo(wx - wr * 1.15, wy - 0.42, ex - er * 1.02, ey + 0.48, ex - er, ey);
    q.arc(ex, ey, er, Math.PI, TAU, false);
    q.bezierCurveTo(ex + er, ey + 0.45, wx + wr * 1.05, wy - 0.35, wx + wr, wy);
  };
  const fillUpper = q => {
    fillNoStroke(q, upperP, skinCol);
    clipTo(q, upperP, () => {
      if (sleeve) {
        const sy1 = fullSleeve ? ey + er + 0.05 : cuffY;
        fillNoStroke(q, gg => gg.rect(ex - 0.6, 2.0, 1.2, sy1 - 2.0), sleeve);
        if (isMan && F.top === 'vest') {
          q.strokeStyle = 'rgba(40,60,90,0.35)'; q.lineWidth = 0.012;
          for (let x = ex - 0.4; x < ex + 0.4; x += 0.14) { P(q, gg => { gg.moveTo(x, 2.5); gg.lineTo(x, sy1); }); q.stroke(); }
          for (let y = 2.6; y < sy1; y += 0.14) { P(q, gg => { gg.moveTo(ex - 0.4, y); gg.lineTo(ex + 0.4, y); }); q.stroke(); }
        }
        if (isShirt) {
          fillNoStroke(q, gg => gg.rect(ex - 0.6, cuffY - 0.15, 1.2, 0.15), c.cuff);
          so(q, gg => { gg.moveTo(ex - 0.6, cuffY - 0.15); gg.lineTo(ex + 0.6, cuffY - 0.15); }, L * 0.6);
        }
        if (!fullSleeve) so(q, gg => { gg.moveTo(ex - 0.6, cuffY); gg.lineTo(ex + 0.6, cuffY); }, L);
      }
      q.fillStyle = 'rgba(0,0,0,0.14)'; q.fillRect(ex - er - 0.15, 2.5, 0.22, ey - 2.2);
    });
  };
  const fillFore = q => {
    fillNoStroke(q, foreP, fullSleeve ? sleeve : skinCol);
    clipTo(q, foreP, () => {
      if (fullSleeve) {
        fillNoStroke(q, gg => gg.rect(ex - 0.6, cuffY, 1.2, wy - cuffY + 0.1), skinCol);
        if (isMan && F.top === 'vest') {
          q.strokeStyle = 'rgba(40,60,90,0.35)'; q.lineWidth = 0.012;
          for (let x = ex - 0.4; x < ex + 0.4; x += 0.14) { P(q, gg => { gg.moveTo(x, ey - er); gg.lineTo(x, cuffY); }); q.stroke(); }
          for (let y = ey - er; y < cuffY; y += 0.14) { P(q, gg => { gg.moveTo(ex - 0.4, y); gg.lineTo(ex + 0.4, y); }); q.stroke(); }
        } else if (cuffTrim || F.bottom === 'salwar' || isMan) {
          const trCol = cuffTrim || (F.bottom === 'salwar' ? c.trim : c.gold);
          fillNoStroke(q, gg => gg.rect(ex - 0.6, cuffY - 0.12, 1.2, 0.12), trCol);
        }
        so(q, gg => { gg.moveTo(ex - 0.6, cuffY); gg.lineTo(ex + 0.6, cuffY); }, L);
      }
      q.fillStyle = 'rgba(0,0,0,0.12)'; q.fillRect(ex - er - 0.15, ey - er, 0.19, wy - ey + er + 0.1);
    });
  };

  const M = g.getTransform(), mark = layerUsed, [cv, q] = layer(g.canvas);
  q.save(); q.setTransform(M); q.lineJoin = q.lineCap = 'round';
  q.translate(sx, sy); q.rotate(sh); q.translate(-sx, -sy);
  so(q, upperOutline, L * 2.0, K);
  q.save(); q.translate(ex, ey); q.rotate(-el); q.translate(-ex, -ey);
  so(q, foreOutline, L * 2.0, K);
  q.restore();
  fillUpper(q);
  q.save(); q.translate(ex, ey); q.rotate(-el); q.translate(-ex, -ey);
  fillFore(q);
  q.restore();
  if (el > 0.25) so(q, gg => { gg.moveTo(ex + er * 0.72, ey - 0.02); gg.quadraticCurveTo(ex + 0.02, ey + 0.04, ex - 0.06, ey + 0.03); }, L * 0.65, fullSleeve ? 'rgba(0,0,0,0.35)' : c.skinDeep);
  if (puff) puffSleeve(q, -1, X0 + 0.20, L, c.cloth, c.clothShade);
  q.restore();

  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cv, 0, 0); g.restore();
  layerUsed = mark;

  g.save();
  g.translate(sx, sy); g.rotate(sh); g.translate(-sx, -sy);
  g.translate(ex, ey); g.rotate(-el); g.translate(-ex, -ey);
  if (far) { bangles(g, c, hx, hy + 0.02, 0.115, F, 1); hand(g, c, hx, hy, 1, F, true); }
  else sideHand(g, c, F, hx, hy);
  g.restore();
}
function farArmQ34(g, c, F, isMan, bodyAx = 0.68) { drawArmCapsuleRig(g, c, F, { isMan, ax: bodyAx, far: true }); }
function nearArmQ34(g, c, F, isMan, ax = -0.74) { drawArmCapsuleRig(g, c, F, { isMan, ax }); }
function qRightManLegs(g, c, F) {
  if (F.legs === 'lungi') {
    if (walking()) walkFeetQ(g, c, F, false); else for (const far of [1, 0]) {
      const lane = stanceLane(far); g.save(); g.translate(lane, 0);
      drawAnkleShin(g, c, X(0), 10.10, 10.72, far ? c.skinShade : c.skin, 0.142, 0.112);
      if (far) chappalQ34(g, c, true); else chappalQ34Front(g, c, 11.2);
      g.restore();
    }
    const [f, b] = hemSpreadQ(0.72, -0.72, 10.25, [0.8, 0.8]);
    lungiTube(g, F, g => { g.moveTo(X(-0.72), 5.2); g.lineTo(X(0.76), 5.2); g.bezierCurveTo(X(0.8), 7, X(f + 0.05), 9.2, X(f), 10.35); g.quadraticCurveTo(X((f + b) / 2), 10.45, X(b), 10.35); g.bezierCurveTo(X(b - 0.05), 9.2, X(-0.76), 7, X(-0.72), 5.2); g.closePath(); });
    so(g, g => { g.moveTo(X(0.18), 5.4); g.quadraticCurveTo(X(0.24), 8, X(0.22), 10.36); }, L * 0.6, 'rgba(0,0,0,0.35)');
    fs(g, g => g.ellipse(X(0.14), 5.27, 0.14, 0.09, 0, 0, TAU), F.lungi, L * 0.6);
    return;
  }
  const top = F.legs === 'trousers' ? 5.3 : 7.9;
  for (const far of [1, 0]) {
    const lane = stanceLane(far), col = F.legs === 'trousers' ? (far ? F.trouserS : F.trouser) : (far ? F.churiS : F.churi), rlx = !walking() && far ? 0.06 : 0;
    qLane(g, lane, far, gg => {
      if (F.foot === 'chappal') { if (walking() || far) chappalQ34(gg, c, far); else chappalQ34Front(gg, c, 11.2); }
      const w = F.legs === 'trousers' ? 0.36 : 0.24;
      const leg = g => { g.moveTo(X(w + 0.08), top); g.bezierCurveTo(X(w + 0.06 + rlx), 6.6, X(w + rlx), 7.6, X(w * 0.85 + rlx), 8.4); g.bezierCurveTo(X(0.26 + rlx * 0.5), 9.4, X(0.22), 10.2, X(0.19), 10.74);
        g.quadraticCurveTo(X(0.02), 10.84, X(-0.16), 10.76); g.bezierCurveTo(X(-0.22), 10.0, X(-0.34 + rlx * 0.5), 9.3, X(-0.3 + rlx), 8.6); g.bezierCurveTo(X(-0.28 + rlx), 7.8, X(-0.42), 6.6, X(-0.46), top); g.closePath(); };
      fs(gg, leg, col);
      clipTo(gg, leg, () => {
        if (F.legs === 'churidar') for (let i = 0; i < 8; i++) so(gg, g => { g.moveTo(X(-0.25), 9.9 + i * 0.11); g.quadraticCurveTo(X(0), 9.95 + i * 0.11, X(0.24), 9.88 + i * 0.11); }, L * 0.5, 'rgba(90,70,40,0.6)');
        else { so(gg, g => { g.moveTo(X(-0.18), 8.25); g.quadraticCurveTo(X(0.05), 8.35, X(0.24), 8.2); }, L * 0.5, 'rgba(0,0,0,0.35)'); if (far) { gg.fillStyle = 'rgba(0,0,0,0.14)'; gg.fillRect(X(-0.6), top, 1.2, 6); } }
      });
      if (F.foot !== 'chappal') shoeQ34(gg, far ? F.shoeS : F.shoe, far, 11.2, F.legs === 'churidar');
    });
  }
}
function qRightWomanLower(g, c, F) {
  const sk = c.skirt || c.odhni, bord = c.odhniBorder || '#e2a83a', leh = F.bottom === 'lehenga';
  const fr = leh ? 1.25 : 0.74, bk = leh ? -1.35 : -0.78;
  const [fr2, bk2] = hemSpreadQ(fr, bk, 10.25, [0.55, 0.65]);
  if (walking()) walkFeetQ(g, c, F, true);
  else if (!leh) for (const far of [1, 0]) { const lane = stanceLane(far); g.save(); g.translate(lane, 0);
    drawAnkleShin(g, c, X(0), 10.15, 10.72, far ? c.skinShade : c.skin, 0.140, 0.112);
    if (far) chappalQ34(g, c, true, 11.2, null, null, 1, true, F.alta);
    else chappalQ34Front(g, c, 11.2, null, null, 1, true, F.alta);
    if (F.payal) for (let i = 0; i < 4; i++) fs(g, g => g.arc(X(-0.08 + i * 0.055), 10.60, 0.017, 0, TAU), '#e4c268', L * 0.3);
    g.restore(); }
  const topY = 4.24; // saree/lehenga skirt sits neatly at waist (4.24) so there is zero bare belly gap under the pallu or blouse
  const skirt = leh ? g => { g.moveTo(X(0.62), topY); g.bezierCurveTo(X(0.72), 5.0, X(0.76), 5.6, X(0.76), 6.0); g.bezierCurveTo(X(fr * 0.95), 8.0, X(fr2), 10.0, X(fr2), 10.82); g.quadraticCurveTo(X(fr2), 10.92, X(fr2 - 0.1), 10.94); g.quadraticCurveTo(X((fr2 + bk2) / 2), 11.00, X(bk2 + 0.1), 10.94); g.quadraticCurveTo(X(bk2), 10.92, X(bk2), 10.82);
      g.bezierCurveTo(X(bk2 + 0.04), 10.5, X(bk * 0.95 + (bk2 - bk) * 0.55), 8.4, X(-0.8), 6.0); g.bezierCurveTo(X(-0.82), 5.4, X(-0.68), 4.9, X(-0.62), topY); g.closePath(); }
    : g => { g.moveTo(X(0.62), topY); g.bezierCurveTo(X(0.72), 5.0, X(0.76), 5.6, X(0.76), 6.0); g.bezierCurveTo(X(fr * 0.95), 8.0, X(fr2), 9.6, X(fr2), 10.38); g.quadraticCurveTo(X(fr2), 10.46, X(fr2 - 0.1), 10.48); g.quadraticCurveTo(X((fr2 + bk2) / 2), 10.54, X(bk2 + 0.1), 10.48); g.quadraticCurveTo(X(bk2), 10.46, X(bk2), 10.38);
      g.bezierCurveTo(X(bk2 + 0.04), 10.1, X(bk * 0.95 + (bk2 - bk) * 0.55), 8.4, X(-0.8), 6.0); g.bezierCurveTo(X(-0.82), 5.4, X(-0.68), 4.9, X(-0.62), topY); g.closePath(); };
  fs(g, skirt, sk);
  clipTo(g, skirt, () => {
    g.fillStyle = 'rgba(0,0,0,0.2)'; P(g, g => { g.moveTo(X(-0.36), 4.5); g.bezierCurveTo(X(-0.4), 7, X(bk * 0.5), 9, X(bk * 0.55), 11.2); g.lineTo(X(-3), 11.2); g.lineTo(X(-3), 4.5); g.closePath(); }); g.fill();
    if (leh) { for (let i = -5; i <= 5; i++) so(g, g => { g.moveTo(X(0.12 + i * 0.09), 4.6); g.quadraticCurveTo(X(0.14 + i * 0.16), 8, X(0.12 + i * 0.22), 11.1); }, L * 0.5, 'rgba(60,0,10,0.45)');
      const R = rng(12); g.fillStyle = '#e6b040'; for (let i = 0; i < 95; i++) { const y = 5 + R() * 4.6, x = X(-0.7 + R() * 1.6); P(g, g => { g.moveTo(x, y - 0.035); g.lineTo(x + 0.025, y); g.lineTo(x, y + 0.035); g.lineTo(x - 0.025, y); g.closePath(); }); g.fill(); }
      for (const [y, h] of [[10.45, 0.62], [9.7, 0.14]]) fs(g, g => g.rect(X(-2), y, 4, h), bord, L * 0.7); }
    else if (NIVI(c)) { // off-center pleats shifted toward front-right (+0.16), border ONLY at hem
      for (let i = 0; i < 6; i++) so(g, g => { g.moveTo(X(0.02 + i * 0.045), 4.65); g.bezierCurveTo(X(0.02 + i * 0.045), 6.6, X(-0.18 + i * 0.11), 8.6, X(-0.18 + i * 0.11), 10.52); }, L * 0.5, 'rgba(0,0,0,0.28)');
      fs(g, g => g.rect(X(-2), 10.36 - (c.borderW || 0.13) * 1.6, 4, 0.6), bord, L * 0.7);
    } else { for (let i = 0; i < 6; i++) so(g, g => { g.moveTo(X(0.12 + i * 0.03), 4.6); g.bezierCurveTo(X(0.18), 6.5, X(0.18 + i * 0.06), 8.5, X(0.16 + i * 0.07), 10.52); }, L * 0.55, 'rgba(0,0,0,0.36)');
      fs(g, g => g.rect(X(-2), 10.16, 4, 0.5), bord, L * 0.7); }
    hatch(g, [X(-1.4), 4.6, 1.0, 6.5], { angle: Math.PI / 2, gap: 0.03, lw: 0.005, col: 'rgba(0,0,0,0.14)' });
  });
}
function qRightFigure(g, c, F, expr) {
  const isMan = F.kind === 'man';
  farArmQ34(g, c, F, isMan, isMan ? 0.68 : 0.66);
  if (isMan) qRightManLegs(g, c, F); else qRightWomanLower(g, c, F);
  // lower torso continuation for tall coats/kurta (vest pocket/belt, sherwani skirt) projected in matching 3/4 space
  if (isMan && F.top === 'vest') drawWarped34(g, FW, FH, mapBody34, gg => { fs(gg, g => g.rect(X(-0.9), 5.3, 1.8, 0.13), '#3a2616', L * 0.7); fs(gg, g => g.rect(X(-0.07), 5.28, 0.14, 0.17), '#c8b070', L * 0.6); }, X0);
  // approved 3/4 bust (head + chest + shirt/kurta/collar/pallu/patka; halfShirt already extends cleanly to YB = 5.35)
  g.save(); g.translate(X0 - 1.5, 0); drawBustLayer(g, { ...c, full: true, view: 'qright', noArms: true }, expr); g.restore();
  if (isMan && F.top === 'sherwani') drawWarped34(g, FW, FH, mapBody34, gg => {
    const low = g => { g.moveTo(X(-1.05), 3.62); g.bezierCurveTo(X(-1.02), 5.0, X(-1.06), 6.8, X(-1.1), 8.0); g.lineTo(X(1.1), 8.0); g.bezierCurveTo(X(1.06), 6.8, X(1.02), 5.0, X(1.05), 3.62); g.closePath(); };
    P(gg, low); gg.fillStyle = c.cloth; gg.fill();
    strokeExceptTop(gg, low, 3.55, 3.78);
    clipTo(gg, low, () => { gg.fillStyle = c.clothShade; gg.fillRect(X(0.48), 3.55, 0.7, 4.6); fs(gg, g => g.rect(X(-1.2), 7.86, 2.4, 0.14), c.gold, L * 0.6); so(gg, g => { g.moveTo(X(0), 3.65); g.lineTo(X(0), 7.86); }, L * 0.6, c.gold); });
  }, X0);
  nearArmQ34(g, c, F, isMan, -0.74);
  if (!isMan && !NIVI(c)) {
    const bord = c.odhniBorder || '#e2a83a';
    const d = g => { g.moveTo(X(-0.62), 2.45); g.bezierCurveTo(X(-0.42), 2.6, X(-0.32), 2.85, X(-0.34), 3.3); g.bezierCurveTo(X(-0.36), 4.0, X(-0.42), 4.5, X(-0.5), 4.9); g.quadraticCurveTo(X(-0.74), 5.1, X(-0.98), 5.0); g.bezierCurveTo(X(-1.04), 4.4, X(-1.0), 3.6, X(-0.88), 2.62); g.closePath(); };
    fs(g, d, c.odhni); clipTo(g, d, () => { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(X(-1.1), 2.4, 0.25, 3.0); so(g, g => { g.moveTo(X(-0.5), 4.88); g.quadraticCurveTo(X(-0.74), 5.08, X(-0.98), 4.98); }, 0.045, bord); });
  }
  if (c.gamShoulder && c.gam && !c.thorthu) {
    const st = g => { g.moveTo(X(-0.52), 2.46); g.lineTo(X(-0.28), 2.54); g.lineTo(X(-0.24), 4.35); g.lineTo(X(-0.5), 4.3); g.closePath(); };
    fs(g, st, c.gam); clipTo(g, st, () => checkCloth(g, X(-0.6), 2.3, 0.5, 2.2, c.gam, 0.8)); so(g, st, L);
  }
}
function qRightSalwar(g, c, F, expr) {
  farArmQ34(g, c, F, false, 0.66);
  // 3/4 salwar legs
  for (const far of [1, 0]) { const lane = stanceLane(far), rlx = !walking() && far ? 0.05 : 0;
    qLane(g, lane, far, gg => {
      chappalQ34(gg, c, far, 11.2, '#7a2a1e', '#5a3a26');
      const leg = g => { g.moveTo(X(0.38), 7.6); g.bezierCurveTo(X(0.46 + rlx), 8.6, X(0.36 + rlx * 0.5), 10.0, X(0.22), 10.74); g.lineTo(X(-0.14), 10.74); g.bezierCurveTo(X(-0.28 + rlx * 0.5), 10.0, X(-0.46 + rlx), 8.8, X(-0.44), 7.6); g.closePath(); };
      fs(gg, leg, far ? c.salwarS : c.salwar);
      clipTo(gg, leg, () => { for (let i = 0; i < 5; i++) so(gg, g => { g.moveTo(X(-0.14), 10.3 + i * 0.07); g.quadraticCurveTo(X(0.04), 10.35 + i * 0.07, X(0.24), 10.28 + i * 0.07); }, L * 0.45, 'rgba(0,20,10,0.45)'); });
      fs(gg, g => g.rect(X(-0.15), 10.68, 0.38, 0.1), c.trim, L * 0.6);
    });
  }
  // kurta lower skirt (projected smoothly with mapBody34, rounded bottom hem matching bust)
  drawWarped34(g, FW, FH, mapBody34, gg => {
    const sw = g => { g.moveTo(X(-0.92), 3.62); g.bezierCurveTo(X(-0.88), 4.6, X(-0.92), 5.6, X(-0.97), 7.88); g.quadraticCurveTo(X(-0.97), 8.0, X(-0.85), 8.01); g.quadraticCurveTo(X(0), 8.07, X(0.85), 8.01); g.quadraticCurveTo(X(0.97), 8.0, X(0.97), 7.88); g.bezierCurveTo(X(0.92), 5.6, X(0.88), 4.6, X(0.92), 3.62); g.closePath(); };
    P(gg, sw); gg.fillStyle = c.cloth; gg.fill();
    strokeExceptTop(gg, sw, 3.55, 3.78);
    clipTo(gg, sw, () => { const R = rng(52); gg.fillStyle = c.print; for (let i = 0; i < 140; i++) { const x = X(-0.9 + R() * 1.8), y = 3.7 + R() * 4.2; for (let k = 0; k < 3; k++) { P(gg, g => g.arc(x + Math.cos(k * 2.1) * 0.018, y + Math.sin(k * 2.1) * 0.018, 0.013, 0, TAU)); gg.fill(); } }
      gg.fillStyle = c.clothShade; gg.fillRect(X(0.45), 3.55, 0.65, 4.5);
      fs(gg, g => { g.moveTo(X(-1.1), 7.86); g.quadraticCurveTo(X(0), 7.93, X(1.1), 7.86); g.lineTo(X(1.1), 8.1); g.lineTo(X(-1.1), 8.1); g.closePath(); }, c.trim, L * 0.6); });
  }, X0);
  g.save(); g.translate(X0 - 1.5, 0); drawBustLayer(g, { ...c, full: true, view: 'qright', noArms: true }, expr); g.restore();
  nearArmQ34(g, c, F, false, -0.74);
  if (c.hair !== 'bob') { braid(g, c, [[X(-0.34), 1.75], [X(-0.3), 2.15], [X(-0.14), 2.55], [X(-0.08), 3.35]], 0.16, 0.1, 12, L); ribbonBow(g, c, X(-0.08), 3.37, 0.85, L); }
}
function childQRight(g, c, F, expr) {
  g.save(); g.translate(0, CHILD_D);
  g.save(); bodyFrame(g);
  farArmQ34(g, c, F, !F.frock, 0.62);
  for (const far of [1, 0]) { const lane = stanceLane(far, true), rlx = !walking() && far ? 0.05 : 0;
    qLane(g, lane, far, gg => {
      if (walking() || far) chappalQ34(gg, c, far, 9.82, '#2a5ab0', '#e8e4dc', 1.3);
      else chappalQ34Front(gg, c, 9.82, '#2a5ab0', '#e8e4dc', 1.3);
      const leg = g => { g.moveTo(X(0.28), 6.8); g.bezierCurveTo(X(0.34 + rlx), 7.4, X(0.28 + rlx), 7.8, X(0.24 + rlx * 0.5), 8.25); g.bezierCurveTo(X(0.2), 8.7, X(0.17), 9.05, X(0.14), 9.35); g.lineTo(X(-0.145), 9.35); g.bezierCurveTo(X(-0.18), 9.0, X(-0.24 + rlx * 0.5), 8.5, X(-0.22 + rlx), 8.05); g.bezierCurveTo(X(-0.18 + rlx), 7.6, X(-0.28), 7.1, X(-0.3), 6.8); g.closePath(); };
      fillNoStroke(gg, leg, far ? c.skinShade : c.skin);
      so(gg, g => { g.moveTo(X(0.14), 9.35); g.bezierCurveTo(X(0.17), 9.05, X(0.2), 8.7, X(0.24 + rlx * 0.5), 8.25); g.bezierCurveTo(X(0.28 + rlx), 7.8, X(0.34 + rlx), 7.4, X(0.28), 6.8); }, L);
      so(gg, g => { g.moveTo(X(-0.145), 9.35); g.bezierCurveTo(X(-0.18), 9.0, X(-0.24 + rlx * 0.5), 8.5, X(-0.22 + rlx), 8.05); g.bezierCurveTo(X(-0.18 + rlx), 7.6, X(-0.28), 7.1, X(-0.3), 6.8); }, L);
      so(gg, g => { g.moveTo(X(0.14), 7.92); g.quadraticCurveTo(X(0.22), 8.0, X(0.27), 7.92); }, L * 0.5, c.skinDeep);
    });
  }
  if (!F.frock) drawWarped34(g, FW, FH, mapBody34, gg => {
    const nk = g => { g.moveTo(X(-0.88), 5.2); g.lineTo(X(0.88), 5.2); g.bezierCurveTo(X(0.92), 5.8, X(0.94), 6.6, X(0.92), 7.16); g.quadraticCurveTo(X(0.5), 7.26, X(0.1), 7.2); g.lineTo(X(0.04), 6.2); g.lineTo(X(-0.04), 6.2); g.lineTo(X(-0.1), 7.2); g.quadraticCurveTo(X(-0.5), 7.26, X(-0.92), 7.16); g.bezierCurveTo(X(-0.94), 6.6, X(-0.92), 5.8, X(-0.88), 5.2); g.closePath(); };
    fs(gg, nk, F.niker); clipTo(gg, nk, () => { gg.fillStyle = F.nikerS; gg.fillRect(X(0.42), 5.1, 0.8, 2.2); if (F.dhotiBorder) { for (const s of [-1, 1]) fs(gg, g => g.rect(X(s * 0.1) - (s < 0 ? 0.9 : 0), 6.96, 0.9, 0.24), F.dhotiBorder, L * 0.45); } for (const s of [-1, 1]) so(gg, g => { g.moveTo(X(s * 0.13), 7.12); g.quadraticCurveTo(X(s * 0.52), 7.18, X(s * 0.92), 7.12); }, L * 0.5, 'rgba(0,0,0,0.35)'); });
  }, X0);
  else drawWarped34(g, FW, FH, mapBody34, gg => { frockSkirt(gg, c, 0.92, 1.4, 1.4, 3); frockSash(gg, c, 0.94, 0.94); }, X0);
  g.restore(); L = 0.018;
  g.save(); g.translate(X0 - 1.5, 0); drawBustLayer(g, { ...c, full: true, view: 'qright', noArms: true }, expr); g.restore();
  g.save(); bodyFrame(g);
  drawArmCapsuleRig(g, c, F, { isMan: !F.frock, ax: -0.72, child: true, puff: F.frock });
  g.restore(); L = 0.018;
  g.restore();
}
// 3/4 Back views removed permanently per user rule (use only front, qleft, qright, back).
// how wide one base unit of leg is on the texture: profile side widens by SIDE_SK, 3/4 views stay sleek (1.0)
const SIDE_SK = 1.26, SIDE_LEG = 0.7;
function sideLegX(B, F, view = 'right') {
  const s = isSide(view) ? (B ? B.legW + (SIDE_SK - 1) * (1 - SIDE_LEG) : 1) : (B ? B.legW : 1);
  return s * (F.child ? CHILD_K : 1);
}
export function walkGeom(c, view = 'right') {
  const qv = isQFront(view), key = (c.name || JSON.stringify(c).slice(0, 80)) + '|' + (c.build || '') + '|' + (qv ? 'q' : 's');
  if (GEOM.has(key)) return GEOM.get(key);
  const F = figOf(c), B = buildOf(c, F), sx = sideLegX(B, F, view), G = legGeom(F); GEOM.set(key, G);
  const S = 48, cv = document.createElement('canvas'); cv.width = FW * S; cv.height = Math.ceil(FH * S); const q = cv.getContext('2d', { willReadFrequently: true });
  const amp = fitAmp(G, gaitOf(c, F), sx, FW / 2 - 0.12), testV = qv ? 'qright' : 'right'; q.scale(S, S); drawFigure(q, c, testV, 'neutral', { walk: 0.25, amp });
  const d = q.getImageData(0, 0, cv.width, cv.height).data, Wd = cv.width; let low = -1;
  for (let y = cv.height - 1; y >= 0 && low < 0; y--) for (let x = 0; x < Wd; x++) if (d[(y * Wd + x) * 4 + 3] > 128) { low = y; break; }
  const run = []; let st = -1; for (let x = 0; x <= Wd; x++) { let on = false; if (x < Wd) for (let y = low - 2; y <= low; y++) if (d[(y * Wd + x) * 4 + 3] > 128) on = true; if (on && st < 0) st = x; if (!on && st >= 0) { run.push([st, x - 1]); st = -1; } }
  const laneOff = qv ? (F.child ? 0.15 : Math.abs(Q_NEAR)) * (F.child ? CHILD_K : 1) : 0; // planted near foot sits at Q_NEAR
  const bx = px => (px / S - PADX - X0) / sx + (qv ? (F.child ? 0.15 : -Q_NEAR) : 0), shift = legPoint(G, anglesAt(0.25, 0, amp, G.kneeK), 0, G.ground)[0] - X0;
  const r = run.map(([a, b]) => [bx(a) - shift, bx(b + 1) - shift]).sort((u, v) => Math.abs((u[0] + u[1]) / 2 - 0.2) - Math.abs((v[0] + v[1]) / 2 - 0.2))[0];
  if (r && r[1] - r[0] > 0.28) { G.heel = r[0] + 0.02; G.toe = r[1] - 0.02;
    const ky = S * (B ? B.legH : 1) * (F.child ? CHILD_K : 1), toPx = x => Math.round(((x + shift - (qv ? (F.child ? 0.15 : -Q_NEAR) : 0)) * sx + PADX + X0) * S); G.sole = [];
    for (let i = 0; i <= 10; i++) { const x = G.heel + (G.toe - G.heel) * i / 10, px = toPx(x); let yb = -1;
      for (let y = low; y > low - S * 1.2 && yb < 0; y--) for (let dx = -1; dx <= 1; dx++) if (d[(y * Wd + Math.max(0, Math.min(Wd - 1, px + dx))) * 4 + 3] > 128) { yb = y; break; }
      if (yb >= 0) G.sole.push([x, F.bottom !== 'saree' && F.bottom !== 'lehenga' && Math.abs(low - yb) <= 2 ? G.ground : G.ground - (low - yb) / ky]); } }
  return G;
}
export function walkInfo(c, view = 'right') { const F = figOf(c), B = buildOf(c, F), sx = sideLegX(B, F, view); return { G: walkGeom(c, view), amp: walkGait(c, view), sx }; }
export function walkGait(c, view = 'right') { const F = figOf(c), B = buildOf(c, F), qk = isQFront(view) ? 0.8 : 1; return fitAmp(legGeom(F), gaitOf(c, F) * qk, sideLegX(B, F, view), FW / 2 - 0.12); }
function drawPostureLowerQ34(g, c, F, post, dyC) {
  const isMan = F.kind === 'man', ch = !!F.child;
  const fl = ch ? 9.82 : 11.20;
  const wY = (ch ? 5.20 : 5.25) + dyC;
  const sk = c.skirt || c.odhni, bord = c.odhniBorder || '#e2a83a', leh = F.bottom === 'lehenga';
  const chScale = ch ? 1.3 : 1, chStrap = ch ? '#2a5ab0' : (F.bottom === 'salwar' ? '#7a2a1e' : '#2a2a2a'), chSole = ch ? '#e8e4dc' : (F.bottom === 'salwar' ? '#5a3a26' : '#4a3426');

  if (post === 'sit') {
    const kX = ch ? 0.88 : 1.15, shinX = ch ? 0.78 : 0.96, kY = wY + (ch ? 0.72 : 1.05), lapY = wY - 0.15;
    if (ch || isMan && F.legs !== 'lungi' || F.bottom === 'salwar') {
      for (const far of [1, 0]) {
        const dx = far ? 0.20 : -0.10;
        const col = ch ? (far ? c.skinShade : c.skin) : F.bottom === 'salwar' ? (far ? c.salwarS : c.salwar) : F.legs === 'trousers' ? (far ? F.trouserS : F.trouser) : (far ? F.churiS : F.churi);
        const legTopY = ch ? 5.95 + dyC : (F.bottom === 'salwar' ? 5.65 + dyC : wY);
        const shinW = ch ? 0.14 : (F.bottom === 'salwar' ? 0.22 : 0.24);
        const footTx = shinX + dx;
        if (ch || F.foot === 'chappal' || F.bottom === 'salwar') {
          g.save(); g.translate(footTx, 0);
          chappalQ34(g, c, far, fl, chStrap, chSole, chScale);
          g.restore();
        }
        const leg = gg => {
          gg.moveTo(X(-0.36 + dx), legTopY);
          gg.bezierCurveTo(X(0.25 + dx), legTopY - 0.05, X(kX + 0.16 + dx), lapY + 0.05, X(kX + 0.18 + dx), kY);
          gg.bezierCurveTo(X(kX + 0.22 + dx), kY + 0.65, X(footTx + shinW), fl - 1.1, X(footTx + shinW * 0.68), fl - 0.46);
          gg.lineTo(X(footTx - shinW * 0.65), fl - 0.46);
          gg.bezierCurveTo(X(footTx - shinW * 0.82), fl - 1.2, X(kX - 0.18 + dx), kY + 0.45, X(kX - 0.18 + dx), kY + 0.12);
          gg.bezierCurveTo(X(0.32 + dx), kY + 0.28, X(-0.22 + dx), kY + 0.22, X(-0.46 + dx), lapY + 0.65);
          gg.closePath();
        };
        fs(g, leg, col);
        if (far) clipTo(g, leg, () => { g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(X(-0.8), lapY - 0.3, 3.0, 5.5); });
        if (!ch && F.legs !== 'trousers' && F.bottom !== 'salwar' && F.foot !== 'chappal') {
          g.save(); g.translate(footTx, 0); shoeQ34(g, far ? F.shoeS : F.shoe, far, fl, F.legs === 'churidar'); g.restore();
        }
        if (F.bottom === 'salwar') fs(g, gg => gg.rect(X(footTx - 0.17), fl - 0.52, 0.36, 0.10), c.trim, L * 0.6);
      }
      if (ch) {
        if (F.frock) { g.save(); g.translate(0, dyC); frockSkirt(g, c, 0.92, 1.48, 0.95, 3); g.restore(); }
        else {
          const nk = gg => { gg.moveTo(X(-0.72), wY); gg.lineTo(X(0.68), wY); gg.bezierCurveTo(X(0.95), wY + 0.35, X(0.98), wY + 0.9, X(0.88), wY + 1.32); gg.lineTo(X(-0.48), wY + 1.32); gg.bezierCurveTo(X(-0.72), wY + 0.85, X(-0.78), wY + 0.4, X(-0.72), wY); gg.closePath(); };
          fs(g, nk, F.niker);
        }
      } else if (F.bottom === 'salwar') {
        const sw = gg => { gg.moveTo(X(-0.74), 3.62 + dyC); gg.bezierCurveTo(X(-0.78), 4.7 + dyC, X(-0.78), wY, X(-0.64), wY + 1.08); gg.quadraticCurveTo(X(0.32), wY + 1.22, X(1.12), wY + 0.88); gg.bezierCurveTo(X(0.98), 4.8 + dyC, X(0.84), 4.2 + dyC, X(0.80), 3.62 + dyC); gg.closePath(); };
        fs(g, sw, c.cloth);
        clipTo(g, sw, () => { g.fillStyle = c.clothShade; g.fillRect(X(-0.9), 3.6 + dyC, 0.42, 4.0); fs(g, gg => gg.rect(X(-0.9), wY + 0.82, 2.2, 0.35), c.trim, L * 0.5); });
      }
      return;
    }
    // Adult seated lungi / saree / lehenga
    for (const far of [1, 0]) {
      const dx = far ? 0.16 : -0.06, footTx = shinX + dx - 0.18;
      g.save(); g.translate(footTx, 0);
      if (F.legs === 'lungi') chappalQ34(g, c, far, fl);
      else {
        chappalQ34(g, c, far, fl, null, null, 1, true, F.alta);
        if (F.payal) for (let i = 0; i < 4; i++) fs(g, gg => gg.arc(X(-0.04 + i * 0.06), fl - 0.28, 0.015, 0, TAU), '#d8d8d0', L * 0.3);
      }
      g.restore();
    }
    const topDrapeY = (isMan ? 5.20 : 4.24) + dyC;
    const dr = gg => {
      gg.moveTo(X(-0.66), topDrapeY);
      gg.lineTo(X(0.68), topDrapeY);
      gg.bezierCurveTo(X(0.92), wY + 0.1, X(1.26), wY + 0.25, X(1.30), kY + 0.15);
      gg.bezierCurveTo(X(1.34), kY + 1.1, X(1.28), fl - 1.2, X(1.22), fl - 0.40);
      gg.quadraticCurveTo(X(0.88), fl - 0.30, X(0.56), fl - 0.40);
      gg.bezierCurveTo(X(0.42), kY + 0.85, X(0.28), kY + 0.35, X(-0.48), kY + 0.45);
      gg.bezierCurveTo(X(-0.74), kY + 0.15, X(-0.76), wY + 0.2, X(-0.66), topDrapeY);
      gg.closePath();
    };
    if (isMan) lungiTube(g, F, dr);
    else {
      fs(g, dr, sk);
      clipTo(g, dr, () => {
        g.fillStyle = 'rgba(0,0,0,0.20)'; g.fillRect(X(-0.8), topDrapeY, 0.72, fl - topDrapeY);
        for (let i = 0; i < 4; i++) so(g, gg => { gg.moveTo(X(0.55 + i * 0.08), topDrapeY + 0.35); gg.quadraticCurveTo(X(1.12), kY, X(0.75 + i * 0.12), fl - 0.42); }, L * 0.5, 'rgba(0,0,0,0.3)');
        fs(g, gg => gg.rect(X(0.35), fl - 0.78, 1.1, 0.46), bord, L * 0.7);
      });
    }
    return;
  }

  if (post === 'sitGround') { // cross-legged (chowkdi) grounded lower silhouette — flat contact along fl
    const baseCol = ch ? (F.frock ? c.cloth : F.niker) : isMan ? (F.legs === 'lungi' ? F.lungi : F.legs === 'trousers' ? F.trouser : F.churi) : (F.bottom === 'salwar' ? c.salwar : sk);
    const legTop = (isMan ? 5.20 : F.bottom === 'salwar' ? 5.20 : 4.24) + dyC;
    if (ch && !F.frock) {
      const nk = gg => { gg.moveTo(X(-0.66), 5.2 + dyC); gg.lineTo(X(0.66), 5.2 + dyC); gg.bezierCurveTo(X(0.95), 5.9 + dyC, X(0.98), 6.55 + dyC, X(0.88), 7.05 + dyC); gg.lineTo(X(-0.84), 7.05 + dyC); gg.bezierCurveTo(X(-0.94), 6.55 + dyC, X(-0.92), 5.9 + dyC, X(-0.66), 5.2 + dyC); gg.closePath(); };
      fs(g, nk, F.niker);
      const legsX = gg => { gg.moveTo(X(-0.82), 6.95 + dyC); gg.lineTo(X(0.86), 6.95 + dyC); gg.bezierCurveTo(X(1.16), fl - 0.45, X(1.06), fl - 0.06, X(0.86), fl - 0.04); gg.lineTo(X(-0.86), fl - 0.04); gg.bezierCurveTo(X(-1.06), fl - 0.08, X(-1.12), fl - 0.48, X(-0.82), 6.95 + dyC); gg.closePath(); };
      fs(g, legsX, c.skin);
      clipTo(g, legsX, () => { g.fillStyle = c.skinShade; g.fillRect(X(-1.2), fl - 0.6, 0.72, 0.7); so(g, gg => { gg.moveTo(X(-0.85), fl - 0.34); gg.quadraticCurveTo(X(0.02), fl - 0.14, X(0.88), fl - 0.36); }, L * 0.65, c.skinDeep); });
    } else {
      const lap = gg => {
        gg.moveTo(X(-0.62), ch ? 5.2 + dyC : legTop);
        gg.lineTo(X(0.62), ch ? 5.2 + dyC : legTop);
        gg.bezierCurveTo(X(1.05), fl - 1.15, X(1.24), fl - 0.45, X(1.06), fl - 0.04);
        gg.quadraticCurveTo(X(0.05), fl + 0.02, X(-0.96), fl - 0.04);
        gg.bezierCurveTo(X(-1.12), fl - 0.48, X(-0.92), fl - 1.15, X(-0.62), ch ? 5.2 + dyC : legTop);
        gg.closePath();
      };
      if (isMan && F.legs === 'lungi') lungiTube(g, F, lap);
      else {
        fs(g, lap, baseCol);
        clipTo(g, lap, () => {
          g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(X(-1.2), (ch ? 5.2 + dyC : legTop) - 0.2, 0.72, fl - (ch ? 5.2 + dyC : legTop) + 0.4);
          so(g, gg => { gg.moveTo(X(-0.85), fl - 0.42); gg.quadraticCurveTo(X(0.05), fl - 0.18, X(0.96), fl - 0.44); }, L * 0.6, 'rgba(0,0,0,0.32)');
          if (!isMan && F.bottom !== 'salwar' && !ch) fs(g, gg => gg.rect(X(-1.2), fl - 0.34, 2.5, 0.36), bord, L * 0.65);
        });
      }
      if (F.bottom === 'salwar') {
        const sw = gg => { gg.moveTo(X(-0.64), 3.62 + dyC); gg.bezierCurveTo(X(-0.76), 5.0 + dyC, X(-0.82), 6.2 + dyC, X(-0.80), fl - 0.92); gg.quadraticCurveTo(X(0), fl - 0.80, X(0.80), fl - 0.92); gg.bezierCurveTo(X(0.82), 6.2 + dyC, X(0.76), 5.0 + dyC, X(0.64), 3.62 + dyC); gg.closePath(); };
        fs(g, sw, c.cloth);
        clipTo(g, sw, () => { g.fillStyle = c.clothShade; g.fillRect(X(-0.9), 3.6 + dyC, 0.38, 4.5); fs(g, gg => gg.rect(X(-0.9), fl - 1.06, 1.8, 0.16), c.trim, L * 0.5); });
      }
    }
    for (const side of [1, -1]) {
      const bx = X(side * 0.36);
      const ft = gg => {
        gg.moveTo(bx - 0.20, fl - 0.25);
        gg.bezierCurveTo(bx - 0.04, fl - 0.28, bx + 0.18, fl - 0.22, bx + 0.26, fl - 0.10);
        gg.bezierCurveTo(bx + 0.29, fl - 0.05, bx + 0.25, fl + 0.01, bx + 0.20, fl - 0.01);
        gg.quadraticCurveTo(bx + 0.15, fl + 0.01, bx + 0.11, fl - 0.01);
        gg.quadraticCurveTo(bx + 0.06, fl + 0.01, bx + 0.02, fl - 0.01);
        gg.quadraticCurveTo(bx - 0.04, fl + 0.01, bx - 0.18, fl);
        gg.quadraticCurveTo(bx - 0.24, fl - 0.10, bx - 0.20, fl - 0.25);
        gg.closePath();
      };
      fs(g, ft, side < 0 ? c.skinShade : c.skin, L * 0.8);
      for (const tx of [0.20, 0.14, 0.08, 0.02]) so(g, gg => { gg.moveTo(bx + tx, fl - 0.01); gg.lineTo(bx + tx - 0.02, fl - 0.07); }, L * 0.30, c.skinDeep);
      if (F.alta) so(g, gg => { gg.moveTo(bx - 0.18, fl - 0.01); gg.lineTo(bx + 0.25, fl - 0.03); }, L * 0.85, '#b8141e');
    }
    if (ch && F.frock) { g.save(); g.translate(0, dyC); frockSkirt(g, c, 0.92, 1.28, 1.05, 3); g.restore(); }
    return;
  }

  if (post === 'kneel') { // kneeling pose: forward knee grounded at X(+0.62), folded shin back to planted foot/toes at X(-0.95)
    const colMain = ch ? c.skin : isMan ? (F.legs === 'lungi' ? F.lungi : F.legs === 'trousers' ? F.trouser : F.churi) : (F.bottom === 'salwar' ? c.salwar : sk);
    const colSh = ch ? c.skinShade : isMan ? (F.legs === 'lungi' ? F.lungiA : F.legs === 'trousers' ? F.trouserS : F.churiS) : (F.bottom === 'salwar' ? c.salwarS : sk);
    const hipY = (isMan ? 5.20 : 4.24) + dyC;
    const bareKnee = !ch && !isMan && F.bottom !== 'salwar';
    for (const far of [1, 0]) {
      const dx = far ? 0.24 : 0;
      g.save(); g.translate(-0.92 + dx, 0);
      chappalQ34(g, c, far, fl, bareKnee ? null : chStrap, bareKnee ? null : chSole, chScale, bareKnee, F.alta);
      g.restore();
      const kleg = gg => {
        gg.moveTo(X(-0.50 + dx), hipY);
        gg.lineTo(X(0.32 + dx), hipY);
        gg.bezierCurveTo(X(0.66 + dx), hipY + 0.9, X(0.84 + dx), fl - 0.65, X(0.68 + dx), fl - 0.06);
        gg.lineTo(X(-0.88 + dx), fl - 0.06);
        gg.bezierCurveTo(X(-0.98 + dx), fl - 0.42, X(-0.48 + dx), fl - 0.56, X(0.16 + dx), fl - 0.54);
        gg.bezierCurveTo(X(-0.28 + dx), fl - 1.05, X(-0.64 + dx), hipY + 0.85, X(-0.50 + dx), hipY);
        gg.closePath();
      };
      if (far) fs(g, kleg, colSh);
      else if (isMan && F.legs === 'lungi') lungiTube(g, F, kleg);
      else fs(g, kleg, colMain);
      if (!far && !isMan && F.bottom !== 'salwar' && !ch) so(g, gg => { gg.moveTo(X(-0.84), fl - 0.14); gg.lineTo(X(0.66), fl - 0.14); }, 0.08, bord);
    }
    if (ch) {
      if (F.frock) { g.save(); g.translate(0, dyC); frockSkirt(g, c, 0.92, 1.15, 0.98, 3); g.restore(); }
      else fs(g, gg => { gg.moveTo(X(-0.62), wY); gg.lineTo(X(0.56), wY); gg.lineTo(X(0.62), wY + 1.25); gg.lineTo(X(-0.58), wY + 1.25); gg.closePath(); }, F.niker);
    }
  }
}

function drawPostureFigure(g, c, F, expr, post, view) {
  const isMan = F.kind === 'man', ch = !!F.child;
  const dyAdult = post === 'sit' ? 1.55 : post === 'sitGround' ? 2.95 : post === 'kneel' ? 2.15 : 0;
  const dyC = ch ? (post === 'sit' ? 1.25 : post === 'sitGround' ? 2.15 : post === 'kneel' ? 1.60 : 0) : dyAdult;
  const savedArm = POSE?.arm;
  if (!savedArm && POSE) POSE.arm = post === 'kneel' ? { sh: 0.05, el: 1.05, farSh: 0.05, farEl: 1.05, hand: 'open', w: 1 } : { sh: -0.22, el: 0.96, farSh: 0.08, farEl: 0.95, hand: 'rest', w: 1 };
  const bodyView = view === 'front' ? 'front' : (isSide(view) ? 'right' : 'qright');
  const drawUpper = dyShift => {
    if (bodyView === 'front') {
      g.save(); g.translate(X0 - 1.5, dyShift); drawBustLayer(g, { ...c, full: true }, expr); g.restore();
      if (dyShift >= 0 && !ch) for (const s of [-1, 1]) { g.save(); g.translate(0, dyShift); armFront(g, c, s, isMan ? c.cloth : (F.bottom === 'salwar' ? c.cloth : c.blouse), isMan ? c.clothShade : (F.bottom === 'salwar' ? c.clothShade : c.blouseS), 5.92, F, {}); g.restore(); }
    } else {
      g.save(); g.translate(0, dyShift);
      farArmQ34(g, c, F, isMan, ch ? 0.56 : (isMan ? 0.68 : 0.66));
      g.save(); g.translate(X0 - 1.5, 0); drawBustLayer(g, { ...c, full: true, view: bodyView, noArms: true }, expr); g.restore();
      nearArmQ34(g, c, F, isMan, ch ? -0.68 : -0.74);
      g.restore();
    }
  };
  if (ch) {
    g.save(); g.translate(0, CHILD_D);
    g.save(); bodyFrame(g); drawPostureLowerQ34(g, c, F, post, dyC); g.restore(); L = 0.018;
    g.save(); g.translate(0, dyC * CHILD_K);
    g.save(); bodyFrame(g); farArmQ34(g, c, F, !F.frock, 0.58); g.restore(); L = 0.018;
    g.save(); g.translate(X0 - 1.5, 0); drawBustLayer(g, { ...c, full: true, view: bodyView, noArms: true }, expr); g.restore();
    g.save(); bodyFrame(g); drawArmCapsuleRig(g, c, F, { isMan: !F.frock, ax: -0.70, child: true, puff: F.frock }); g.restore(); L = 0.018;
    g.restore(); g.restore();
  } else {
    g.save(); if (view === 'front') {
      drawPostureLowerQ34(g, c, F, post, dyC);
      drawUpper(dyC);
    } else {
      g.save(); g.translate(0, dyC); farArmQ34(g, c, F, isMan, isMan ? 0.68 : 0.66); g.restore();
      drawPostureLowerQ34(g, c, F, post, dyC);
      g.save(); g.translate(0, dyC);
      g.save(); g.translate(X0 - 1.5, 0); drawBustLayer(g, { ...c, full: true, view: bodyView, noArms: true }, expr); g.restore();
      nearArmQ34(g, c, F, isMan, -0.74);
      if (!isMan && !NIVI(c)) {
        const bord = c.odhniBorder || '#e2a83a';
        const d = gg => { gg.moveTo(X(-0.62), 2.45); gg.bezierCurveTo(X(-0.42), 2.6, X(-0.32), 2.85, X(-0.34), 3.3); gg.bezierCurveTo(X(-0.36), 4.0, X(-0.42), 4.5, X(-0.5), 4.9); gg.quadraticCurveTo(X(-0.74), 5.1, X(-0.98), 5.0); gg.bezierCurveTo(X(-1.04), 4.4, X(-1.0), 3.6, X(-0.88), 2.62); gg.closePath(); };
        fs(g, d, c.odhni); clipTo(g, d, () => { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(X(-1.1), 2.4, 0.25, 3.0); so(g, gg => { gg.moveTo(X(-0.5), 4.88); gg.quadraticCurveTo(X(-0.74), 5.08, X(-0.98), 4.98); }, 0.045, bord); });
      }
      if (c.gamShoulder && c.gam && !c.thorthu) {
        const st = gg => { gg.moveTo(X(-0.52), 2.46); gg.lineTo(X(-0.28), 2.54); gg.lineTo(X(-0.24), 4.35); gg.lineTo(X(-0.5), 4.3); gg.closePath(); };
        fs(g, st, c.gam); clipTo(g, st, () => checkCloth(g, X(-0.6), 2.3, 0.5, 2.2, c.gam, 0.8)); so(g, st, L);
      }
      g.restore();
    }
    g.restore();
  }
  if (POSE) POSE.arm = savedArm;
}

export function drawFigure(g, c, view, expr = 'neutral', pose = null) {
  const F = figOf(c), B = buildOf(c, F), turned = isTurned(view);
  const post = (pose && pose.posture) || 'stand';
  POSE = pose && (turned || post !== 'stand') && (pose.walk != null || pose.arm || pose.prop || post !== 'stand')
    ? { ...pose, posture: post, walk: pose.walk ?? 0.25, G: walkGeom(c, view === 'front' ? 'qright' : view), amp: pose.walk == null ? 0 : pose.amp ?? walkGait(c, view === 'front' ? 'qright' : view), sx: sideLegX(B, F, view) }
    : null;
  const life = (pose && pose.life) || null, trail = (pose && turned && pose.trail) || 0;
  const dyAdult = post === 'sit' ? 1.55 : post === 'sitGround' ? 2.95 : post === 'kneel' ? 2.15 : 0;
  const dyC = F.child ? (post === 'sit' ? 1.25 : post === 'sitGround' ? 2.15 : post === 'kneel' ? 1.60 : 0) : dyAdult;
  const dy = F.child ? dyC * CHILD_K : dyAdult;
  const spineLean = (life?.lean || 0) + (post === 'leanBack' ? -0.34 : (post === 'leanFwd' || post === 'peek') ? 0.26 : 0);
  if (!B) { g.save(); g.translate(PADX, 0); if (walking()) g.translate(0, groundShift(POSE.G, POSE.walk, POSE.amp) * (F.child ? CHILD_K : 1)); drawFigure0(g, c, view, expr); g.restore(); POSE = null; return; }
  const cv = g.canvas, m = g.getTransform();
  const off = document.createElement('canvas'); off.width = cv.width; off.height = cv.height;
  const o = off.getContext('2d'); o.setTransform(m); o.translate(PADX, 0);
  if (walking()) o.translate(0, groundShift(POSE.G, POSE.walk, POSE.amp) * (F.child ? CHILD_K : 1));
  drawFigure0(o, c, view, expr); POSE = null;
  const neck = (F.child ? 5.15 : 2.35) + dy, hip = (F.child ? 8.85 : 5.7) + dy;
  const legH = B.legH * (1 - (life?.dip || 0)), torsoH = B.torsoH * (1 + (life?.breath || 0)), headPop = life?.headPop || 0, headH = B.head * (1 + headPop);
  const d2 = FOOT_Y - (FOOT_Y - hip) * legH, d1 = d2 - (hip - neck) * torsoH, d0 = d1 - (neck - dy) * headH;
  const side = isSide(view), sk = side ? SIDE_SK : 1;
  const sxOf0 = ys => {
    let s = B.head * (1 - headPop * 0.55) + (B.torsoW - B.head * (1 - headPop * 0.55)) * smooth(neck - 0.15, neck + 0.35, ys);
    return s + (B.legW - s) * smooth(hip - 0.2, hip + 0.6, ys); };
  const sxOf = ys => { const v = sxOf0(ys); return side ? v + (sk - 1) * smooth(neck - 0.1, neck + 0.4, ys) * (1 - SIDE_LEG * smooth(hip - 0.2, hip + 0.6, ys)) : v; };
  const cx = (X0 + PADX) * m.a + m.e, W = cv.width;
  const flip = isFlip(view) ? -1 : 1, split = (X0 + PADX - 0.72 * flip) * m.a + m.e;
  const curve = life?.curve || 0, tremble = life?.tremble || 0;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  for (let yd = 0; yd < cv.height; yd++) {
    const yu = (yd + 0.5 - m.f) / m.d; if (yu < d0) continue;
    let ys, ky;
    if (yu >= FOOT_Y) { ys = yu; ky = 1; }
    else if (yu >= d2) { ys = hip + (yu - d2) / legH; ky = legH; }
    else if (yu >= d1) { ys = neck + (yu - d1) / torsoH; ky = torsoH; }
    else { ys = dy + (yu - d0) / headH; ky = headH; }
    if (life && ys < neck + 0.1) ys -= (life.nod || 0) * smooth(neck + 0.1, neck - 0.4, ys);
    const sx = sxOf(ys), hp = Math.max(1, 1 / ky), sy = ys * m.d + m.f - hp / 2;
    if (sy < 0 || sy >= cv.height) continue;
    let lx = 0;
    if (life) {
      lx += (life.shift || 0) * smooth(hip + 0.6, neck, ys) * m.a;
      if (ys < neck) lx += (life.tilt || 0) * (neck - ys) * m.a;
      if (curve && ys < hip + 1.8) { // S-curve "aada-tedha" hip-pop / torso sass (zero at feet!)
        const hipBell = Math.sin(Math.PI * smooth(hip + 1.8, neck + 0.1, ys));
        lx += curve * (hipBell * 0.9 - 0.35 * smooth(hip + 0.5, dy, ys)) * m.a;
      }
      if (tremble && ys < hip + 1.5) lx += tremble * smooth(hip + 1.5, neck, ys) * m.a;
    }
    let dx0 = cx - cx * sx + lx * (turned ? flip * 0.4 : 1);
    if (spineLean && ys < hip) dx0 += spineLean * (hip - ys) * 0.42 * m.a * flip;
    if (trail && ys < hip + 2.6) { const tr = trail * smooth(neck - 1.0, neck + 1.2, ys) * m.a * flip, sp = split;
      if (flip > 0) { g.drawImage(off, sp, sy, W - sp, hp, dx0 + sp * sx, yd, (W - sp) * sx, 1); g.drawImage(off, 0, sy, sp, hp, dx0 - tr, yd, sp * sx + tr, 1); }
      else { g.drawImage(off, 0, sy, sp, hp, dx0, yd, sp * sx, 1); g.drawImage(off, sp, sy, W - sp, hp, dx0 + sp * sx, yd, (W - sp) * sx - tr, 1); } }
    else g.drawImage(off, 0, sy, W, hp, dx0, yd, W * sx, 1);
  }
  g.restore();
}
function drawFigure0(g, c, view, expr = 'neutral') {
  const F = figOf(c); const oldLW = setLW(0.018); L = 0.018;
  g.lineJoin = 'round'; g.lineCap = 'round';
  const post = POSE?.posture;
  if ((post === 'sit' || post === 'sitGround' || post === 'kneel') && view !== 'back') {
    g.save(); if (isFlip(view)) { g.translate(2 * X0, 0); g.scale(-1, 1); }
    drawPostureFigure(g, c, F, expr, post, view);
    g.restore(); L = 0.018; setLW(oldLW); return;
  }
  const [fFront, fSide, fBack, fQF] = F.child
    ? [childFront, childSide, childBack, childQRight]
    : F.bottom === 'salwar'
      ? [frontSalwar, sideSalwar, backSalwar, qRightSalwar]
      : F.top === 'shirt'
        ? [frontShirtMan, sideFigure, backFigure, qRightFigure]
        : [frontFigure, sideFigure, backFigure, qRightFigure];
  if (view === 'front') fFront(g, c, F, expr);
  else if (view === 'back') fBack(g, c, F);
  else {
    g.save(); if (isFlip(view)) { g.translate(2 * X0, 0); g.scale(-1, 1); }
    if (isQFront(view)) fQF(g, c, F, expr);
    else fSide(g, c, F, expr);
    g.restore();
  }
  L = 0.018;
  setLW(oldLW);
}

function profileHair(g, c, F, front) { profileHair0(g, c, F, front); if (c.topi) pahadiTopi(g, X(0), 'side', c, L); }
// ---- Bugyal (Garhwal) cast
Object.assign(FIG, {
  tara: { kind: 'woman', bottom: 'salwar' },
  aama: { kind: 'woman', bottom: 'saree', bangle: 'red' },
  sunanda: { kind: 'woman', bottom: 'saree', bangle: 'red' },
  aanchari: { kind: 'woman', bottom: 'saree' }, aanchari2: { kind: 'woman', bottom: 'saree' }, sunandaAanchari: { kind: 'woman', bottom: 'saree' },
  bhuvan: { kind: 'man', child: true, niker: '#5a5a62', nikerS: '#44444c' },
  thakuma: { kind: 'woman', bottom: 'saree', bangle: 'shankha' },
  mamoni:  { kind: 'woman', bottom: 'saree', bangle: 'shankhapola', alta: true },
  haru:    { kind: 'man', top: 'shirt', legs: 'lungi', lungi: '#2e6a4a', lungiA: 'rgba(30,50,120,0.55)', lungiB: 'rgba(240,230,200,0.5)', shoe: '#3a2a1e', shoeS: '#2a1e14' },
  bablu:   { kind: 'man', child: true, niker: '#3e4a6a', nikerS: '#2c3650' },
  dhan: { kind: 'man', top: 'shirt', plain: true, legs: 'trousers', trouser: '#5a5048', trouserS: '#423a34', foot: 'chappal', shoe: '#3a2a1e', shoeS: '#2a1e14' },
  karthik: { kind: 'man', top: 'shirt', plain: true, legs: 'lungi', mundu: true, lungi: '#f4f0e4', munduBorder: '#c99632', shoe: '#3a2a1e', shoeS: '#2a1e14' },
  ammachi: { kind: 'woman', bottom: 'saree', bangle: 'old' },
  neeli: { kind: 'woman', bottom: 'saree', bangle: 'old', payal: true },
  neeliGhost: { kind: 'woman', bottom: 'saree', bangle: 'old', payal: true },
  omkar:   { kind: 'man', top: 'shirt', plain: true, legs: 'lungi', mundu: true, lungi: '#f6f2e8', munduBorder: '#9e2a28', shoe: '#4a2e1e', shoeS: '#2e1a10' },
  aaji:    { kind: 'woman', bottom: 'saree', bangle: 'old', payal: true },
  gopu:    { kind: 'man', child: true, niker: '#5a4432', nikerS: '#423022' },
  munjya:  { kind: 'man', child: true, niker: '#f4edd6', nikerS: '#dcd2bd', dhotiBorder: '#d87624' },
  vilkaka: { kind: 'man', top: 'shirt', plain: true, legs: 'trousers', trouser: '#504a44', trouserS: '#3a3530', foot: 'chappal', shoe: '#3a2a1e', shoeS: '#2a1e14' },
  vilbai:  { kind: 'woman', bottom: 'saree', bangle: 'red' },
});
