// AMBIENT LIFE (user 8 Dec 2026: "background me duck and all kuch running nahi he ok - wo fix karo and add karo background video animation").
// A still plate reads as a photo with paper dolls in front. Every set needs small, slow, NEVER-looping-in-sync life behind the actors:
//  ducks paddle (stroke pulse + bob + V wake + feeding dip, turn round at the ends), rings open on the water, glints drift on the pond,
//  a flock flaps across the sky, chulha smoke puffs rise and fade, a near plant sways from its base, fireflies drift at night.
// Everything is a PURE function of t (any frame order renders the same picture) and lives in plate units (world x = px - 8, y = 4.5 - py).
// Usage:  const life = ambient(scene, { pond: pondShape, ducks, drawDuck, smoke, sway: [{ draw, x, y, box }], sky: [y0, y1], dark });
//         life.update(t)   // call every frame before rendering
import * as THREE from 'three';
import { canvasTex, plane as plane0 } from './lib.js';
const plane = (...a) => { const g = plane0(...a); g.material = g.userData.mesh.material; return g; }; // lib plane() is a Group: expose its material

const wx = px => px - 8, wy = py => 4.5 - py, TAU = Math.PI * 2;
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const ink = '#1b1210';

function insideFn(shape) { const c = document.createElement('canvas').getContext('2d'); return (x, y) => { c.beginPath(); shape(c); return c.isPointInPath(x, y); }; }

export function ambient(scene, o) {
  const ups = [], dark = !!o.dark, Z = o.z ?? 0.05;
  const inPond = o.pond ? insideFn(o.pond) : () => false;

  // ---- ducks: back-and-forth glide x(t) = x0 + A sin(wt) with paddle-stroke surges; they face their direction of travel
  if (o.ducks && o.drawDuck) {
    const tex = canvasTex(0.8, 0.42, 260, g => o.drawDuck(g, { x: 0.4, y: 0.3, s: 1, dir: 1 }));
    const wake = canvasTex(1.6, 0.3, 160, g => { g.strokeStyle = dark ? 'rgba(200,210,230,0.45)' : 'rgba(255,255,245,0.7)'; g.lineWidth = 0.018;
      for (const k of [1, 0.62]) { g.beginPath(); g.moveTo(1.55, 0.15); g.quadraticCurveTo(1.55 - 0.7 * k, 0.15 - 0.09 * k, 1.55 - 1.5 * k, 0.15 - 0.12 * k); g.stroke();
        g.beginPath(); g.moveTo(1.55, 0.15); g.quadraticCurveTo(1.55 - 0.7 * k, 0.15 + 0.09 * k, 1.55 - 1.5 * k, 0.15 + 0.12 * k); g.stroke(); } });
    o.ducks.forEach((d, i) => {
      let A = d.A; while (A > 0.2 && !(inPond(d.x - A - 0.3 * d.s, d.y) && inPond(d.x + A + 0.3 * d.s, d.y))) A -= 0.05; // keep the whole swim on the water
      const m = plane(tex, 0.8, 0.42, 0.4, 0.3); m.renderOrder = 1; scene.add(m);
      const wm = plane(wake, 1.6, 0.3, 1.55, 0.15, { opacity: 0 }); scene.add(wm);
      const refl = plane(tex, 0.8, 0.42, 0.4, 0.3, { opacity: dark ? 0.12 : 0.18 }); scene.add(refl);
      const w = TAU / d.P;
      const pos = t => { const u = w * t + d.ph; return d.x + A * Math.sin(u + 0.12 * Math.sin(u * 9)); }; // small surge per paddle stroke
      ups.push(t => {
        const x = pos(t), v = (pos(t + 0.05) - pos(t - 0.05)) / 0.1, dir = Math.cos(w * t + d.ph) >= 0 ? 1 : -1;
        const turnK = Math.min(1, Math.abs(Math.cos(w * t + d.ph)) * 6); // squash through the turn at each end (slow there anyway)
        const bob = 0.012 * Math.sin(t * 5.3 + i), feed = Math.max(0, Math.sin(t * TAU / (7 + i * 1.7) + i * 2)) ** 18; // short dabbling dips
        const sx = d.s * dir * (0.45 + 0.55 * turnK);
        m.scale.set(sx, d.s, 1); m.rotation.z = -dir * (0.5 * feed + 0.03 * Math.sin(t * 5.3 + i)); m.position.set(wx(x), wy(d.y) + bob, Z + i * 0.001);
        refl.scale.set(sx, -d.s * 0.7, 1); refl.position.set(wx(x), wy(d.y + 0.03), Z - 0.002);
        wm.material.opacity = Math.min(0.9, Math.abs(v) * 7); wm.scale.set(dir * d.s, d.s, 1); wm.position.set(wx(x - dir * 0.1 * d.s), wy(d.y + 0.02), Z - 0.001);
      });
    });
  }

  // ---- rings on the water (a fish rising, a falling leaf): schedule is hashed per slot, so it never repeats in step
  if (o.pond) {
    const ring = canvasTex(1, 0.3, 200, g => { g.strokeStyle = dark ? 'rgba(200,210,235,0.8)' : 'rgba(255,255,245,0.9)'; g.lineWidth = 0.025; g.beginPath(); g.ellipse(0.5, 0.15, 0.46, 0.12, 0, 0, TAU); g.stroke(); });
    const spots = []; for (let i = 0; spots.length < 7 && i < 400; i++) { const x = 5 + hash(i * 3.1) * 11, y = 6.5 + hash(i * 7.7) * 2.0; if (inPond(x - 0.4, y) && inPond(x + 0.4, y)) spots.push([x, y]); }
    const rings = spots.map(() => { const r = [0, 1].map(() => { const m = plane(ring, 1, 0.3, 0.5, 0.15, { opacity: 0 }); scene.add(m); return m; }); return r; });
    ups.push(t => rings.forEach((r, i) => { const per = 5 + hash(i) * 4, k = ((t + hash(i + 9) * per) % per) / 2.2;
      r.forEach((m, j) => { const kk = k - j * 0.25; if (kk < 0 || kk > 1) { m.material.opacity = 0; return; }
        m.scale.setScalar(0.12 + 0.75 * kk); m.material.opacity = 0.75 * (1 - kk) * Math.min(1, kk * 8); m.position.set(wx(spots[i][0]), wy(spots[i][1]), Z - 0.003); }); }));
    // drifting glints (additive), each fades in and out on its own clock
    const gl = canvasTex(0.6, 0.06, 200, g => { const gr = g.createLinearGradient(0, 0, 0.6, 0); gr.addColorStop(0, 'rgba(255,250,230,0)'); gr.addColorStop(0.5, dark ? 'rgba(170,190,230,0.7)' : 'rgba(255,248,225,0.9)'); gr.addColorStop(1, 'rgba(255,250,230,0)'); g.fillStyle = gr; g.fillRect(0, 0.02, 0.6, 0.02); });
    const gs = []; for (let i = 0; gs.length < 16 && i < 600; i++) { const x = 5 + hash(i * 1.9 + 4) * 11, y = 6.45 + hash(i * 5.3 + 1) * 2.1; if (inPond(x - 0.5, y) && inPond(x + 0.5, y)) { const m = plane(gl, 0.6, 0.06, 0.3, 0.03, { opacity: 0, additive: true }); scene.add(m); gs.push({ m, x, y, i }); } }
    ups.push(t => gs.forEach(({ m, x, y, i }) => { const a = Math.max(0, Math.sin(t * (0.5 + hash(i) * 0.6) + i * 2.3)); m.material.opacity = 0.7 * a * a;
      m.position.set(wx(x + 0.25 * Math.sin(t * 0.15 + i)), wy(y), Z - 0.004); m.scale.set(0.6 + 0.6 * hash(i + 3), 1, 1); }));
  }

  // ---- drifting painterly 2D clouds (multi-layer horizontal drift across sky for live & 2D scenic intros)
  if (o.clouds2d) {
    const cOpts = typeof o.clouds2d === 'object' ? o.clouds2d : {};
    const cy0 = cOpts.y0 ?? 0.5, cy1 = cOpts.y1 ?? 3.6, count = cOpts.count ?? 6, spd = cOpts.speed ?? 0.35;
    const cloudTex = variant => canvasTex(3.8, 1.4, 140, g => {
      const gr = g.createLinearGradient(0, 0.2, 0, 1.25);
      if (dark) { gr.addColorStop(0, 'rgba(65,86,128,0.44)'); gr.addColorStop(1, 'rgba(26,38,66,0.0)'); }
      else { gr.addColorStop(0, 'rgba(255,238,215,0.68)'); gr.addColorStop(1, 'rgba(225,172,148,0.0)'); }
      g.fillStyle = gr;
      g.beginPath();
      if (variant % 2 === 0) {
        g.moveTo(0.25, 1.08);
        g.bezierCurveTo(0.35, 0.62, 0.95, 0.32, 1.55, 0.54);
        g.bezierCurveTo(1.98, 0.16, 2.75, 0.24, 3.05, 0.64);
        g.bezierCurveTo(3.45, 0.62, 3.65, 0.90, 3.55, 1.08);
      } else {
        g.moveTo(0.30, 1.06);
        g.bezierCurveTo(0.50, 0.68, 1.15, 0.50, 1.85, 0.62);
        g.bezierCurveTo(2.35, 0.36, 3.10, 0.48, 3.52, 1.06);
      }
      g.closePath(); g.fill();
    });
    const CT = [cloudTex(0), cloudTex(1)];
    const clds = Array.from({ length: count }, (_, i) => {
      const m = plane(CT[i % 2], 3.8, 1.4, 1.9, 0.7, { opacity: 0.85 });
      m.renderOrder = 0; scene.add(m);
      return { m, i, x0: hash(i * 4.3) * 20 - 2, y: cy0 + hash(i * 8.1) * (cy1 - cy0), sc: 0.7 + 0.65 * hash(i + 12), v: spd * (0.65 + 0.7 * hash(i + 21)) };
    });
    ups.push((t, wK) => clds.forEach(({ m, x0, y, sc, v }) => {
      const span = 21, x = ((((x0 + t * v * (0.85 + 0.15 * wK)) % span) + span) % span) - 2.5;
      m.position.set(wx(x), wy(y), Z - 0.04);
      m.scale.set(sc, sc * 0.85, 1);
    }));
  }

  // ---- a flock across the sky: filled 3-frame bird silhouettes, staggered flaps, loose V that breathes
  if (o.sky) {
    const wing = k => canvasTex(0.8, 0.45, 180, g => {
      const lift = [0.16, 0.01, -0.14][k];
      g.fillStyle = dark ? '#b8c4dc' : '#221a16';
      g.beginPath();
      g.moveTo(0.04, 0.22 - lift);
      g.quadraticCurveTo(0.24, 0.09 - lift * 1.35, 0.40, 0.22);
      g.quadraticCurveTo(0.56, 0.09 - lift * 1.35, 0.76, 0.22 - lift);
      g.quadraticCurveTo(0.55, 0.14 - lift * 1.15, 0.40, 0.27);
      g.quadraticCurveTo(0.25, 0.14 - lift * 1.15, 0.04, 0.22 - lift);
      g.fill();
    });
    const W = [wing(0), wing(1), wing(2)], N = o.birds ?? 7, PER = o.birdPeriod ?? 11;
    const birdSc = o.birdScale ?? 0.78;
    const birds = Array.from({ length: N }, (_, i) => { const m = plane(W[0], 0.8, 0.45, 0.4, 0.22); scene.add(m); return { m, i }; });
    ups.push(t => { const run = Math.floor(t / PER), k = (t % PER) / PER, y0 = o.sky[0] + hash(run) * (o.sky[1] - o.sky[0]), dir = run % 2 ? -1 : 1;
      birds.forEach(({ m, i }) => { const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1, x = (dir > 0 ? -1.5 + k * 19 : 17.5 - k * 19) - dir * row * 0.42;
        const y = y0 + side * row * 0.18 * (1 + 0.15 * Math.sin(t * 0.8)) + 0.06 * Math.sin(t * 2.2 + i);
        const f = Math.floor(((t * 8 + i * 0.37) % 3 + 3) % 3); if (m.material.map !== W[f]) { m.material.map = W[f]; m.material.needsUpdate = true; }
        const sc = birdSc * (1 - 0.06 * row);
        m.scale.set(dir * sc, sc, 1); m.position.set(wx(x), wy(y), Z - 0.02); }); });
  }

  const smokePuffs = [];
  // ---- smoke from a chulha / roof: soft puffs born every ~0.9 s, rise, drift with the wind, grow and fade
  if (o.smoke) {
    const puff = canvasTex(1, 1, 120, g => { const gr = g.createRadialGradient(0.5, 0.5, 0, 0.5, 0.5, 0.5); const c = dark ? '120,130,160' : '150,146,140'; gr.addColorStop(0, `rgba(${c},0.6)`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(0, 0, 1, 1); });
    const { x, y, s } = o.smoke, NP = 10, LIFE = 9;
    const ps = Array.from({ length: NP }, () => { const m = plane(puff, 1, 1, 0.5, 0.5, { opacity: 0 }); scene.add(m); return m; });
    ups.push((t, wK) => ps.forEach((m, i) => { const age = ((t + i * LIFE / NP) % LIFE) / LIFE, gust = 0.25 * Math.sin(t * 0.4 + i) * wK;
      m.position.set(wx(x + age * (1.4 * wK + gust) * s), wy(y - age * 1.6 * s), Z - 0.03); m.scale.setScalar((0.25 + age * 0.9) * s);
      m.material.opacity = 0.75 * Math.min(1, age * 6) * (1 - age); }));
  }

  // ---- near plants sway from the base (boosted dynamically during dialogue windEvents!)
  for (const sw of o.sway || []) { const [x0, y0, x1, y1] = sw.box, w = x1 - x0, h = y1 - y0;
    const m = plane(canvasTex(w, h, sw.ppu ?? 200, g => { g.translate(-x0, -y0); sw.draw(g); }), w, h, sw.x - x0, sw.y - y0); m.position.set(wx(sw.x), wy(sw.y), sw.z ?? 0.1); scene.add(m);
    ups.push((t, wK) => { m.rotation.z = (sw.amp ?? 0.02) * wK * (Math.sin(t * (1.1 + 0.4 * (wK - 1)) + sw.x) * 0.7 + Math.sin(t * 2.7 + 1.3) * 0.3); }); }

  // ---- beat-triggered flower petals / blossoms (delicate 5-petal sprays on keyword cues like "pala phoolon")
  if (o.petalBursts && o.petalBursts.length) {
    const pet = canvasTex(0.28, 0.28, 160, g => {
      g.fillStyle = o.petalCol || '#f7f3df'; g.strokeStyle = 'rgba(27,18,16,0.65)'; g.lineWidth = 0.008;
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * TAU;
        g.save(); g.translate(0.14 + Math.cos(a) * 0.045, 0.14 + Math.sin(a) * 0.045); g.rotate(a);
        g.beginPath(); g.ellipse(0, 0, 0.042, 0.018, 0, 0, TAU); g.fill(); g.stroke();
        g.restore();
      }
      g.fillStyle = '#e5cf75'; g.beginPath(); g.arc(0.14, 0.14, 0.016, 0, TAU); g.fill();
    });
    o.petalBursts.forEach((b, bi) => {
      const N = b.count ?? 14;
      const ps = Array.from({ length: N }, (_, i) => { const m = plane(pet, 0.22, 0.22, 0.11, 0.11, { opacity: 0 }); m.renderOrder = 2; scene.add(m); return { m, i }; });
      ups.push(t => {
        const dt = t - b.t0, dur = b.dur ?? 2.8;
        if (dt < 0 || dt > dur) { ps.forEach(({ m }) => { m.material.opacity = 0; }); return; }
        const env = Math.min(1, dt * 3.5) * Math.min(1, (dur - dt) * 2.2);
        ps.forEach(({ m, i }) => {
          const prog = Math.max(0, Math.min(1, (dt - hash(i + bi * 19) * 0.5) / (dur * 0.85)));
          const x = b.x + (hash(i * 3.7 + bi) - 0.5) * 2.4 + Math.sin(dt * 4.2 + i) * 0.45 - prog * 0.8;
          const y = b.y + (hash(i * 7.1 + bi) - 0.3) * 0.8 + prog * (b.drop ?? 3.6);
          m.position.set(wx(x), wy(y), 0.25);
          m.rotation.z = dt * 3.1 + i;
          m.scale.setScalar(0.38 + 0.34 * hash(i + 5));
          m.material.opacity = 0.88 * env * (prog > 0 ? 1 : 0);
        });
      });
    });
  }

  // ---- beat-triggered porch diya / lamp flicker
  if (o.lamp) {
    const lmp = o.lamp, lpTex = canvasTex(2, 2, 120, g => {
      const gr = g.createRadialGradient(1, 1, 0.05, 1, 1, 1);
      gr.addColorStop(0, lmp.color || 'rgba(255,210,120,0.85)');
      gr.addColorStop(0.45, 'rgba(255,175,75,0.32)');
      gr.addColorStop(1, 'rgba(255,150,50,0)');
      g.fillStyle = gr; g.fillRect(0, 0, 2, 2);
    });
    const lm = plane(lpTex, lmp.r * 2, lmp.r * 2, lmp.r, lmp.r, { additive: true, opacity: 0.7 });
    lm.position.set(wx(lmp.x), wy(lmp.y), 0.12); scene.add(lm);
    ups.push(t => {
      let flk = 0.85 + 0.1 * Math.sin(t * 7.5) + 0.05 * Math.sin(t * 17.3);
      for (const f of lmp.flickerEvents || []) {
        if (t >= f.t0 && t <= f.t1) {
          const dip = Math.abs(Math.sin((t - f.t0) * 34)) ** 3;
          flk *= 0.25 + 0.75 * dip;
        }
      }
      lm.material.opacity = flk * (lmp.op ?? 0.65);
    });
  }

  // ---- beat-triggered atmospheric lightning / shock flash overlay
  let flashMesh = null;
  if (o.flashEvents && o.flashEvents.length) {
    const ft = canvasTex(1, 1, 16, g => { g.fillStyle = '#d6e6ff'; g.fillRect(0, 0, 1, 1); });
    flashMesh = plane(ft, 20, 12, 10, 6, { additive: true, opacity: 0 });
    flashMesh.position.set(0, 0, 1.5); flashMesh.renderOrder = 40; scene.add(flashMesh);
    ups.push(t => {
      let op = 0;
      for (const ev of o.flashEvents) {
        const dt = t - ev.t0, d = ev.dur ?? 0.35;
        if (dt >= 0 && dt <= d) {
          const pulse = Math.exp(-dt * 11) * (0.65 + 0.35 * Math.abs(Math.sin(dt * 42)));
          op = Math.max(op, pulse * (ev.strength ?? 0.42));
        }
      }
      flashMesh.material.opacity = op;
    });
  }

  // ---- night: fireflies drift on slow noise and blink
  if (dark && o.fireflies !== false) {
    const ff = canvasTex(0.3, 0.3, 120, g => { const gr = g.createRadialGradient(0.15, 0.15, 0, 0.15, 0.15, 0.15); gr.addColorStop(0, 'rgba(230,255,140,1)'); gr.addColorStop(1, 'rgba(230,255,140,0)'); g.fillStyle = gr; g.fillRect(0, 0, 0.3, 0.3); });
    const fl = Array.from({ length: 28 }, (_, i) => { const m = plane(ff, 0.3, 0.3, 0.15, 0.15, { additive: true, opacity: 0 }); scene.add(m); return { m, i }; });
    ups.push((t, wK) => fl.forEach(({ m, i }) => { const x = hash(i) * 16 + 0.6 * wK * Math.sin(t * 0.3 + i), y = 4.8 + hash(i + 50) * 3.4 + 0.3 * Math.sin(t * 0.5 + i * 1.7);
      m.position.set(wx(x), wy(y), 0.15); m.material.opacity = Math.max(0, Math.sin(t * (1 + hash(i + 7)) + i)) ** 3; }));
  }
  const windKAt = t => {
    let w = 1;
    for (const we of o.windEvents || []) {
      if (t >= we.t0 && t <= we.t1) {
        const u = Math.sin(Math.PI * (t - we.t0) / Math.max(0.1, we.t1 - we.t0));
        w = Math.max(w, 1 + ((we.strength ?? 2.8) - 1) * u);
      }
    }
    return w;
  };
  return { update: t => { const wK = windKAt(t); ups.forEach(u => u(t, wK)); } };
}
