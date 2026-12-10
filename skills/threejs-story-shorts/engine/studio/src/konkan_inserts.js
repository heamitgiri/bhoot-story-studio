// KONKAN VISUAL INSERT CUTAWAYS & ROLLING BAZAAR CART (rules 4z-l & 4z-r)
// Provides:
//  - drawKonkanCart(g): inked brass-rimmed mithai & laddu street cart for crowd.addCart
//  - drawKalavaInsert(g, progress, W, H): 1.6s Peepal red kalava thread snapping in cold breeze
//  - drawPhoneInsert(g, progress, W, H): ending sting smartphone message alert cutaway
import { TAU } from './lib.js';

const INK = '#1b1210';

export function drawKonkanCart(g) {
  g.lineJoin = g.lineCap = 'round';
  // Wooden carriage bed + terracotta apron
  g.fillStyle = '#6c3a22';
  g.beginPath(); g.roundRect(0.2, 1.35, 2.7, 0.42, 0.08); g.fill();
  g.strokeStyle = INK; g.lineWidth = 0.04; g.stroke();
  g.fillStyle = '#c45424';
  g.beginPath(); g.roundRect(0.32, 1.44, 2.46, 0.24, 0.05); g.fill(); g.stroke();

  // Brass display trays piled with golden Besan Laddus + pink barfi + coconut
  g.fillStyle = '#d49a35';
  g.fillRect(0.45, 1.24, 1.05, 0.12); g.strokeRect(0.45, 1.24, 1.05, 0.12);
  const laddus = [[0.62, 1.15], [0.80, 1.15], [0.98, 1.15], [1.16, 1.15], [1.34, 1.15],
                  [0.71, 0.99], [0.89, 0.99], [1.07, 0.99], [1.25, 0.99], [0.88, 0.84], [1.06, 0.84]];
  for (const [lx, ly] of laddus) {
    g.fillStyle = '#f2a424';
    g.beginPath(); g.arc(lx, ly, 0.095, 0, TAU); g.fill(); g.stroke();
  }
  // Coconuts & warm brass hanging lantern on canopy post
  for (const [cx, cy] of [[1.85, 1.18], [2.12, 1.16], [2.36, 1.19]]) {
    g.fillStyle = '#4e762a';
    g.beginPath(); g.ellipse(cx, cy, 0.14, 0.17, 0.2, 0, TAU); g.fill(); g.stroke();
  }
  // Canopy poles & striped orange-cream festive cloth roof
  g.strokeStyle = '#532c16'; g.lineWidth = 0.055;
  for (const px of [0.35, 2.75]) { g.beginPath(); g.moveTo(px, 1.35); g.lineTo(px, 0.35); g.stroke(); }
  g.fillStyle = '#e56d22';
  g.beginPath(); g.moveTo(0.15, 0.38); g.lineTo(2.95, 0.38); g.lineTo(2.85, 0.12); g.lineTo(0.25, 0.12); g.closePath(); g.fill();
  g.strokeStyle = INK; g.lineWidth = 0.04; g.stroke();
  // Marigold festoon under canopy
  for (let i = 0; i < 9; i++) {
    g.fillStyle = i % 2 ? '#ffb928' : '#e6511c';
    g.beginPath(); g.arc(0.35 + i * 0.3, 0.44 + 0.05 * Math.sin(i), 0.07, 0, TAU); g.fill();
  }
  // Handle bar at right
  g.strokeStyle = '#4c2614'; g.lineWidth = 0.06;
  g.beginPath(); g.moveTo(2.9, 1.52); g.lineTo(3.15, 1.38); g.stroke();
  // Spoked wooden wheels
  for (const wx of [0.78, 2.32]) {
    g.fillStyle = '#522c18'; g.beginPath(); g.arc(wx, 2.02, 0.44, 0, TAU); g.fill();
    g.strokeStyle = INK; g.lineWidth = 0.045; g.stroke();
    g.fillStyle = '#a86438'; g.beginPath(); g.arc(wx, 2.02, 0.33, 0, TAU); g.fill(); g.stroke();
    g.strokeStyle = '#462210'; g.lineWidth = 0.035;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI;
      g.beginPath(); g.moveTo(wx - Math.cos(a) * 0.33, 2.02 - Math.sin(a) * 0.33);
      g.lineTo(wx + Math.cos(a) * 0.33, 2.02 + Math.sin(a) * 0.33); g.stroke();
    }
    g.fillStyle = '#d89a38'; g.beginPath(); g.arc(wx, 2.02, 0.08, 0, TAU); g.fill(); g.stroke();
  }
}

export function drawKalavaInsert(g, u, W, H) {
  g.save();
  const s = Math.min(W, H), cx = W * 0.5, cy = H * 0.46;
  // Deep coastal dusk vignette backdrop
  const bg = g.createRadialGradient(cx, cy, s * 0.08, cx, cy, H * 0.65);
  bg.addColorStop(0, '#3a2220'); bg.addColorStop(0.55, '#1e1620'); bg.addColorStop(1, '#090910');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);

  // Macro gnarled Peepal trunk filling center
  const tw = W * 0.52;
  const tg = g.createLinearGradient(cx - tw / 2, 0, cx + tw / 2, 0);
  tg.addColorStop(0, '#2e1f18'); tg.addColorStop(0.45, '#594235'); tg.addColorStop(0.85, '#3b2920'); tg.addColorStop(1, '#201510');
  g.fillStyle = tg; g.fillRect(cx - tw / 2, 0, tw, H);
  g.strokeStyle = INK; g.lineWidth = 7;
  g.beginPath(); g.moveTo(cx - tw / 2, 0); g.lineTo(cx - tw / 2, H); g.moveTo(cx + tw / 2, 0); g.lineTo(cx + tw / 2, H); g.stroke();
  // Ink bark hatching furrows
  g.strokeStyle = 'rgba(20,12,8,0.55)'; g.lineWidth = 4;
  for (let i = -3; i <= 3; i++) {
    const bx = cx + i * tw * 0.12;
    g.beginPath(); g.moveTo(bx, 0); g.bezierCurveTo(bx - 16, H * 0.35, bx + 18, H * 0.65, bx - 6, H); g.stroke();
  }

  // Sacred wrapped red kalava threads + snapping strand after u = 0.16
  const snapK = Math.max(0, Math.min(1, (u - 0.16) / 0.24));
  for (let row = 0; row < 4; row++) {
    const ry = cy - 55 + row * 34;
    if (row === 2 && snapK > 0) {
      // Snapped halves recoiling outward!
      const whip = Math.sin(snapK * Math.PI * 3.5) * (1 - snapK * 0.4) * 58;
      g.strokeStyle = '#ff3828'; g.lineWidth = 14;
      g.beginPath(); g.moveTo(cx - tw / 2 - 4, ry); g.quadraticCurveTo(cx - tw * 0.25, ry + whip, cx - tw * 0.14 - snapK * 75, ry - 48 * snapK); g.stroke();
      g.beginPath(); g.moveTo(cx + tw / 2 + 4, ry); g.quadraticCurveTo(cx + tw * 0.22, ry - whip, cx + tw * 0.12 + snapK * 85, ry + 54 * snapK); g.stroke();
      // Tiny glowing spark flash on snap point
      if (snapK < 0.65) {
        g.fillStyle = `rgba(255,215,120,${(1 - snapK / 0.65).toFixed(2)})`;
        g.beginPath(); g.arc(cx, ry, 28 * snapK + 8, 0, TAU); g.fill();
      }
    } else {
      const pull = (row === 2 ? Math.sin(u * 35) * 4 : 0);
      g.strokeStyle = INK; g.lineWidth = 19;
      g.beginPath(); g.moveTo(cx - tw / 2 - 3, ry); g.quadraticCurveTo(cx, ry + 14 + pull, cx + tw / 2 + 3, ry); g.stroke();
      g.strokeStyle = row === 2 ? '#ff3a2a' : '#d6261d'; g.lineWidth = 13;
      g.beginPath(); g.moveTo(cx - tw / 2 - 3, ry); g.quadraticCurveTo(cx, ry + 14 + pull, cx + tw / 2 + 3, ry); g.stroke();
    }
  }
  // Swirling Peepal leaves blown across closeup
  for (let i = 0; i < 4; i++) {
    const lu = (u * 1.4 + i * 0.23) % 1.2;
    const lx = W * (0.1 + lu * 0.8), ly = cy - 160 + i * 95 + Math.sin(lu * 8 + i) * 35;
    g.save(); g.translate(lx, ly); g.rotate(lu * 4 + i);
    g.fillStyle = '#4f8f3c'; g.strokeStyle = INK; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-24, 0); g.quadraticCurveTo(-8, -20, 26, 0); g.quadraticCurveTo(-8, 20, -24, 0); g.fill(); g.stroke();
    g.restore();
  }
  g.restore();
}

export function drawPhoneInsert(g, u, W, H) {
  g.save();
  const cx = W * 0.5, cy = H * 0.42;
  // Warm dark Konkan room night desk wash
  const bg = g.createRadialGradient(cx, cy, 80, cx, cy, H * 0.6);
  bg.addColorStop(0, '#1e2c44'); bg.addColorStop(1, '#080b12');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);

  // Smartphone silhouette framed cleanly above captions
  const bob = Math.sin(u * 5) * 4;
  const pw = 560, ph = 860, px = cx - pw / 2, py = cy - ph / 2 + bob;
  const glow = g.createRadialGradient(cx, cy, 40, cx, cy, 480);
  glow.addColorStop(0, 'rgba(130,190,255,0.28)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = glow; g.fillRect(0, 0, W, H);

  // Dark slate phone bezel + screen
  g.fillStyle = '#181b22'; g.strokeStyle = INK; g.lineWidth = 10;
  g.beginPath(); g.roundRect(px, py, pw, ph, 54); g.fill(); g.stroke();
  g.fillStyle = '#101828';
  g.beginPath(); g.roundRect(px + 20, py + 22, pw - 40, ph - 44, 38); g.fill();
  // Lock screen time header
  g.fillStyle = '#dbe7ff'; g.font = '700 84px "Avenir Next", sans-serif'; g.textAlign = 'center';
  g.fillText('9:42', cx, py + 165);
  g.fillStyle = '#8fa6cc'; g.font = '600 26px "Avenir Next", sans-serif';
  g.fillText('Konkan Gaon • 1 New Message', cx, py + 218);

  // Pop-in glowing notification card sized cleanly inside phone screen
  const pop = Math.min(1, u * 3.2), sc = 0.86 + 0.14 * Math.sin(pop * Math.PI * 0.5);
  g.save(); g.translate(cx, py + 380); g.scale(sc, sc);
  const cw = 480, ch = 220;
  g.fillStyle = 'rgba(255,255,255,0.97)';
  g.beginPath(); g.roundRect(-cw / 2, -ch / 2, cw, ch, 26); g.fill();
  g.strokeStyle = '#ff4336'; g.lineWidth = 5; g.stroke();
  // Unread red badge + sender title + clipped clean body text
  g.fillStyle = '#d9342b'; g.beginPath(); g.arc(-cw / 2 + 44, -ch / 2 + 52, 22, 0, TAU); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '900 24px sans-serif';
  g.fillText('!', -cw / 2 + 44, -ch / 2 + 60);
  g.textAlign = 'left';
  g.fillStyle = '#1b1210'; g.font = '900 25px "Avenir Next", sans-serif';
  g.fillText('PEEPAL WALA • Now', -cw / 2 + 80, -ch / 2 + 60);
  g.fillStyle = '#2d2320'; g.font = '700 28px "Avenir Next", sans-serif';
  g.fillText('"Ek laddu kam tha...', -cw / 2 + 26, 8);
  g.fillStyle = '#d9281d'; g.font = '900 27px "Avenir Next", sans-serif';
  g.fillText('Ab POORA DIBBA baaki hai!"', -cw / 2 + 26, 56);
  g.restore();

  // Warm brown thumb & palm grip wrapping right phone edge cleanly
  g.fillStyle = '#8b5738'; g.strokeStyle = INK; g.lineWidth = 6;
  g.beginPath(); g.roundRect(px + pw - 22, py + ph - 260, 72, 230, 32); g.fill(); g.stroke();
  g.fillStyle = '#9a6544';
  g.beginPath(); g.ellipse(px + pw - 28, py + ph - 175, 52, 86, -0.32, 0, TAU); g.fill(); g.stroke();
  g.restore();
}
