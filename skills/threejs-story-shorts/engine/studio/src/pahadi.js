// Uttarakhand (Garhwal) cast pieces: pahadi topi, bob haircut, galoband, brahmkamal flowers.
// All functions take the head centre x (cx) so the same drawing serves the bust (CX) and the full figure (X(0)).
const K = '#1b1210', TAU = Math.PI * 2;
const P = (g, f) => { g.beginPath(); f(g); };
const fs = (g, f, fill, lw, ink = K) => { P(g, f); if (fill) { g.fillStyle = fill; g.fill(); } if (lw) { P(g, f); g.lineWidth = lw; g.strokeStyle = ink; g.stroke(); } };
const so = (g, f, lw, ink = K) => { P(g, f); g.lineWidth = lw; g.strokeStyle = ink; g.stroke(); };
const clip = (g, f, d) => { g.save(); P(g, f); g.clip(); d(); g.restore(); };

// ---- pahadi topi: stiff black wool boat cap, coloured velvet band, small brahmkamal brooch at the front
export function pahadiTopi(g, cx, view, c, L) {
  const col = c.topi || '#1e1c22', band = c.topiBand || '#2f6a4a', shade = 'rgba(0,0,0,0.35)';
  if (view === 'side') { // facing +x
    const cap = g => { g.moveTo(cx + 0.5, 0.6); g.lineTo(cx + 0.44, 0.24); g.quadraticCurveTo(cx + 0.4, 0.13, cx + 0.26, 0.13); g.lineTo(cx - 0.56, 0.12); g.quadraticCurveTo(cx - 0.7, 0.13, cx - 0.72, 0.26); g.lineTo(cx - 0.78, 0.66); g.quadraticCurveTo(cx - 0.14, 0.56, cx + 0.5, 0.6); g.closePath(); };
    fs(g, cap, col, L * 1.1);
    clip(g, cap, () => { fs(g, g => { g.moveTo(cx - 0.9, 0.52); g.quadraticCurveTo(cx - 0.15, 0.43, cx + 0.6, 0.47); g.lineTo(cx + 0.6, 0.8); g.lineTo(cx - 0.9, 0.85); g.closePath(); }, band, L * 0.7);
      dots(g, cx - 0.75, cx + 0.45, 0.53, 0.06); g.fillStyle = shade; g.fillRect(cx - 0.9, 0.1, 0.35, 0.8);
      so(g, g => { g.moveTo(cx + 0.36, 0.3); g.quadraticCurveTo(cx - 0.15, 0.2, cx - 0.66, 0.38); }, L * 0.6, 'rgba(255,255,255,0.18)'); });
    so(g, cap, L * 1.1); brooch(g, cx + 0.3, 0.52, 0.06, L); return;
  }
  const cap = g => { g.moveTo(cx - 0.55, 0.6); g.lineTo(cx - 0.5, 0.22); g.quadraticCurveTo(cx - 0.48, 0.12, cx - 0.32, 0.11); g.quadraticCurveTo(cx, 0.06, cx + 0.32, 0.11); g.quadraticCurveTo(cx + 0.48, 0.12, cx + 0.5, 0.22); g.lineTo(cx + 0.55, 0.6); g.quadraticCurveTo(cx, 0.52, cx - 0.55, 0.6); g.closePath(); };
  fs(g, cap, col, L * 1.1);
  clip(g, cap, () => { fs(g, g => { g.moveTo(cx - 0.8, 0.45); g.quadraticCurveTo(cx, 0.37, cx + 0.8, 0.45); g.lineTo(cx + 0.8, 0.8); g.lineTo(cx - 0.8, 0.8); g.closePath(); }, band, L * 0.7);
    dots(g, cx - 0.55, cx + 0.55, 0.5, 0.06); g.fillStyle = shade; g.fillRect(cx + 0.25, 0.1, 0.6, 0.8);
    so(g, g => { g.moveTo(cx, 0.08); g.lineTo(cx, 0.4); }, L * 0.7, 'rgba(0,0,0,0.6)'); // centre fold
    so(g, g => { g.moveTo(cx - 0.45, 0.4); g.quadraticCurveTo(cx - 0.25, 0.24, cx - 0.04, 0.22); }, L * 0.6, 'rgba(255,255,255,0.18)'); });
  so(g, cap, L * 1.1);
  if (view === 'front') brooch(g, cx - 0.28, 0.47, 0.065, L);
}
function dots(g, x0, x1, y, h) { g.fillStyle = 'rgba(240,200,90,0.85)'; for (let x = x0; x < x1; x += 0.09) { P(g, g => { g.moveTo(x, y - h * 0.5); g.lineTo(x + 0.025, y); g.lineTo(x, y + h * 0.5); g.lineTo(x - 0.025, y); g.closePath(); }); g.fill(); } }
function brooch(g, x, y, r, L) { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; fs(g, g => g.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.55, r * 0.28, a, 0, TAU), '#f2ead8', L * 0.4); } fs(g, g => g.arc(x, y, r * 0.3, 0, TAU), '#d8aa3a', L * 0.4); }

// ---- bob haircut (Tara): chin-length, side parting, fringe swept to one side, covers the ears
export function bobBack(g, c) { const cx = 1.5;
  const m = g => { g.moveTo(cx - 0.67, 1.0); g.bezierCurveTo(cx - 0.74, 0.34, cx - 0.32, 0.2, cx, 0.2); g.bezierCurveTo(cx + 0.32, 0.2, cx + 0.74, 0.34, cx + 0.67, 1.0); g.bezierCurveTo(cx + 0.72, 1.5, cx + 0.74, 1.82, cx + 0.64, 1.98); g.quadraticCurveTo(cx + 0.54, 2.04, cx + 0.38, 2.04); g.lineTo(cx - 0.38, 2.04); g.quadraticCurveTo(cx - 0.54, 2.04, cx - 0.64, 1.98); g.bezierCurveTo(cx - 0.74, 1.82, cx - 0.72, 1.5, cx - 0.67, 1.0); g.closePath(); };
  fs(g, m, c.hairCol, 0.011); clip(g, m, () => { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(cx - 0.8, 1.2, 1.6, 1.0); });
}
export function bobFront(g, c) { const cx = 1.5, L = 0.011;
  for (const sd of [-1, 1]) { // side curtains over the ears down to the jaw, ends softly curled inward
    const s = g => { g.moveTo(cx + sd * 0.5, 0.9); g.bezierCurveTo(cx + sd * 0.66, 1.1, cx + sd * 0.7, 1.55, cx + sd * 0.64, 1.94); g.quadraticCurveTo(cx + sd * 0.56, 2.04, cx + sd * 0.44, 1.92); g.quadraticCurveTo(cx + sd * 0.5, 1.9, cx + sd * 0.5, 1.84); g.bezierCurveTo(cx + sd * 0.56, 1.55, cx + sd * 0.55, 1.25, cx + sd * 0.46, 1.02); g.closePath(); };
    fs(g, s, c.hairCol, L); clip(g, s, () => { for (let i = 0; i < 4; i++) so(g, g => { g.moveTo(cx + sd * (0.5 + i * 0.05), 1.0); g.quadraticCurveTo(cx + sd * (0.6 + i * 0.03), 1.5, cx + sd * (0.54 + i * 0.03), 1.98); }, L * 0.5, 'rgba(255,255,255,0.14)'); }); }
  const cap = g => { g.moveTo(cx - 0.6, 1.15); g.bezierCurveTo(cx - 0.66, 0.5, cx - 0.36, 0.27, cx + 0.02, 0.27); g.bezierCurveTo(cx + 0.4, 0.27, cx + 0.66, 0.5, cx + 0.6, 1.15);
    g.lineTo(cx + 0.53, 1.02); g.bezierCurveTo(cx + 0.5, 0.82, cx + 0.42, 0.7, cx + 0.3, 0.64); // side parting on the viewer-right, fringe sweeps to the left
    g.bezierCurveTo(cx + 0.05, 0.62, cx - 0.2, 0.74, cx - 0.36, 0.86); g.quadraticCurveTo(cx - 0.47, 0.92, cx - 0.53, 1.02); g.closePath(); };
  fs(g, cap, c.hairCol, L * 1.1);
  clip(g, cap, () => { for (let i = 0; i < 9; i++) so(g, g => { g.moveTo(cx + 0.3, 0.32 + i * 0.02); g.bezierCurveTo(cx + 0.05 - i * 0.04, 0.4 + i * 0.03, cx - 0.3 - i * 0.02, 0.6 + i * 0.03, cx - 0.5, 0.95); }, L * 0.5, 'rgba(255,255,255,0.13)');
    so(g, g => { g.moveTo(cx + 0.3, 0.29); g.quadraticCurveTo(cx + 0.33, 0.45, cx + 0.3, 0.64); }, L * 0.7, 'rgba(0,0,0,0.6)'); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(cx + 0.35, 0.2, 0.4, 1); });
}
export function bobSide(g, X, c, L) { // profile facing +x, soft inward-curled hair tips
  const h = g => { g.moveTo(X(0.4), 0.7); g.bezierCurveTo(X(0.32), 0.36, X(-0.1), 0.26, X(-0.42), 0.34); g.bezierCurveTo(X(-0.74), 0.48, X(-0.82), 1.0, X(-0.76), 1.5); g.bezierCurveTo(X(-0.74), 1.78, X(-0.68), 1.94, X(-0.56), 2.02);
    g.quadraticCurveTo(X(-0.3), 2.04, X(-0.08), 1.96); g.quadraticCurveTo(X(-0.02), 1.9, X(-0.04), 1.78); g.bezierCurveTo(X(0.0), 1.5, X(0.02), 1.18, X(0.12), 0.98); g.bezierCurveTo(X(0.2), 0.88, X(0.32), 0.8, X(0.44), 0.86); g.closePath(); };
  fs(g, h, c.hairCol, L); clip(g, h, () => { for (let r = 0; r < 10; r++) so(g, g => { const y = 0.4 + r * 0.14; g.moveTo(X(0.4), y - 0.08); g.bezierCurveTo(X(0.1), y - 0.1, X(-0.4), y, X(-0.66), y + 0.3); }, L * 0.4, 'rgba(255,255,255,0.08)'); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X(-0.9), 0, 0.35, 2.2); });
}
export function bobRear(g, X, c, L) {
  const h = g => { g.moveTo(X(-0.66), 1.1); g.bezierCurveTo(X(-0.72), 0.45, X(-0.4), 0.3, X(0), 0.3); g.bezierCurveTo(X(0.4), 0.3, X(0.72), 0.45, X(0.66), 1.1); g.bezierCurveTo(X(0.7), 1.55, X(0.68), 1.84, X(0.58), 1.98); g.quadraticCurveTo(X(0.48), 2.05, X(0.32), 2.04); g.lineTo(X(-0.32), 2.04); g.quadraticCurveTo(X(-0.48), 2.05, X(-0.58), 1.98); g.bezierCurveTo(X(-0.68), 1.84, X(-0.7), 1.55, X(-0.66), 1.1); g.closePath(); };
  fs(g, h, c.hairCol, L); clip(g, h, () => { for (let i = -9; i <= 9; i++) so(g, g => { g.moveTo(X(i * 0.06), 0.32); g.quadraticCurveTo(X(i * 0.065), 1.2, X(i * 0.07), 2.05); }, L * 0.4, 'rgba(255,255,255,0.13)'); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(X(0.25), 0.3, 1, 2); });
}

// ---- galoband: red velvet choker with rows of small gold squares and drops (Garhwali married women)
export function galoband(g, c, cx = 1.5, L = 0.011, y = 2.12, w = 0.25) {
  const b = g => { g.moveTo(cx - w, y - 0.05); g.quadraticCurveTo(cx, y + 0.02, cx + w, y - 0.05); g.lineTo(cx + w, y + 0.06); g.quadraticCurveTo(cx, y + 0.13, cx - w, y + 0.06); g.closePath(); };
  fs(g, b, c.galoband || '#8a1424', L * 0.8);
  clip(g, b, () => { for (let i = -5; i <= 5; i++) { const x = cx + i * (w * 0.18), yy = y + 0.01 + (i * i) * -0.0011 + 0.035; fs(g, g => g.rect(x - 0.015, yy - 0.03, 0.03, 0.03), (c.goldJ || '#e2b04a'), L * 0.3); } });
  for (let i = -4; i <= 4; i++) { const x = cx + i * (w * 0.21), yy = y + 0.1 - Math.abs(i) * 0.008; fs(g, g => g.ellipse(x, yy + 0.03, 0.012, 0.022, 0, 0, TAU), (c.goldJ || '#e2b04a'), L * 0.3); }
}

// ---- brahmkamal flowers tucked in the hair (Aanchari, mountain fairies)
export function brahmkamal(g, x, y, s, L = 0.011, glow = true) {
  if (glow) { const gr = g.createRadialGradient(x, y, 0, x, y, s * 1.6); gr.addColorStop(0, 'rgba(220,240,255,0.5)'); gr.addColorStop(1, 'rgba(220,240,255,0)'); g.fillStyle = gr; g.fillRect(x - s * 1.6, y - s * 1.6, s * 3.2, s * 3.2); }
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42; fs(g, g => { g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a - 0.3) * s, y + Math.sin(a - 0.3) * s, x + Math.cos(a) * s * 1.2, y + Math.sin(a) * s * 1.2); g.quadraticCurveTo(x + Math.cos(a + 0.3) * s, y + Math.sin(a + 0.3) * s, x, y); }, i % 2 ? '#f4eee6' : '#e8dcec', L * 0.5); }
  fs(g, g => g.ellipse(x, y + s * 0.1, s * 0.5, s * 0.3, 0, 0, TAU), '#c8d8b0', L * 0.5);
}
