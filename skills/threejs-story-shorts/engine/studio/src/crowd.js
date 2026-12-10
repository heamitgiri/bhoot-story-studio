// LIVING CROWD, SPINNING-WHEEL CARTS & BAZAAR TRAFFIC ENGINE (rules 4z-r & 4z-u)
// Spawns background villagers, kids, passing bazaar walkers, plus carts/cycles with TRUE distance-locked wheel rotation.
import * as THREE from 'three';
import { actor } from './actor.js';
import { placeFigure } from './stage.js';
import { canvasTex, plane } from './lib.js';

const FOOT = 11.25, TAU = Math.PI * 2, INK = '#1b1210', wx = px => px - 8, wy = py => 4.5 - py;

export function drawSpokedWheel(g, r = 0.44, style = 'wood') {
  const cx = r * 1.15, cy = r * 1.15;
  g.lineJoin = g.lineCap = 'round';
  if (style === 'cycle') {
    g.strokeStyle = INK; g.lineWidth = 0.055;
    g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
    g.strokeStyle = '#383d46'; g.lineWidth = 0.036; g.stroke();
    g.strokeStyle = '#c8d0dc'; g.lineWidth = 0.022;
    g.beginPath(); g.arc(cx, cy, r * 0.88, 0, TAU); g.stroke();
    g.strokeStyle = '#8e96a4'; g.lineWidth = 0.016;
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI;
      g.beginPath(); g.moveTo(cx - Math.cos(a) * r * 0.86, cy - Math.sin(a) * r * 0.86);
      g.lineTo(cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86); g.stroke();
    }
    g.fillStyle = '#d4aa48'; g.beginPath(); g.arc(cx, cy, r * 0.14, 0, TAU); g.fill();
    g.strokeStyle = INK; g.lineWidth = 0.022; g.stroke();
    return;
  }
  // Wooden brass-hubbed village cart wheel (with visible rotational mark + bold spokes)
  g.fillStyle = '#4e2816'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
  g.strokeStyle = INK; g.lineWidth = 0.045; g.stroke();
  g.fillStyle = '#a86438'; g.beginPath(); g.arc(cx, cy, r * 0.75, 0, TAU); g.fill(); g.stroke();
  g.strokeStyle = '#3d1c0c'; g.lineWidth = 0.042;
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI;
    g.beginPath(); g.moveTo(cx - Math.cos(a) * r * 0.75, cy - Math.sin(a) * r * 0.75);
    g.lineTo(cx + Math.cos(a) * r * 0.75, cy + Math.sin(a) * r * 0.75); g.stroke();
  }
  // Brass rim stud on 1 spoke so rotation is clearly readable
  g.fillStyle = '#f2be42'; g.beginPath(); g.arc(cx + r * 0.56, cy, r * 0.09, 0, TAU); g.fill();
  g.fillStyle = '#d89a38'; g.beginPath(); g.arc(cx, cy, r * 0.19, 0, TAU); g.fill(); g.stroke();
}

export function drawVillageCycle(g) {
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = INK; g.lineWidth = 0.075;
  const lines = [[0.65, 1.85, 1.25, 1.35], [1.25, 1.35, 1.98, 1.35], [1.25, 1.35, 1.48, 1.85], [1.48, 1.85, 0.65, 1.85], [1.98, 1.10, 2.18, 1.85]];
  for (const [x0, y0, x1, y1] of lines) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  g.strokeStyle = '#1f5c4a'; g.lineWidth = 0.048;
  for (const [x0, y0, x1, y1] of lines) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  // Saddle + handlebar + milk/sabzi carrier crate on rear rack
  g.fillStyle = '#3a2214'; g.beginPath(); g.ellipse(1.22, 1.25, 0.16, 0.06, -0.1, 0, TAU); g.fill();
  g.strokeStyle = '#b4bcc6'; g.lineWidth = 0.04; g.beginPath(); g.moveTo(1.88, 1.08); g.lineTo(2.08, 1.08); g.stroke();
  g.fillStyle = '#9e7442'; g.fillRect(0.38, 1.48, 0.52, 0.30); g.strokeStyle = INK; g.lineWidth = 0.032; g.strokeRect(0.38, 1.48, 0.52, 0.30);
}

export function ambientCrowd(scene, stage, extras = []) {
  const actors = extras.map(cfg => {
    const p0 = { key: cfg.key, view: cfg.view || 'qright', expr: cfg.expr || 'neutral', feet: [cfg.x, cfg.y] };
    const pf = placeFigure(stage, p0);
    const a = actor(scene, cfg.key, pf.sc * FOOT, {
      x: cfg.x,
      foot: cfg.y + (FOOT - pf.bot) * pf.sc,
      view: cfg.view || 'qright',
      ppu: cfg.ppu ?? 120,
    });
    for (const w of cfg.walks || []) a.walk(w.t0, w.from ?? cfg.x, w.to, { v: w.v ?? 1.8 });
    for (const tr of cfg.turns || []) a.turn(tr.t0, tr.to, tr.d ?? 0.28);
    for (const gs of cfg.gestures || []) a.gesture(gs.t0, gs.name, gs.hold ?? 1.4, gs.opts || {});
    return { cfg, a, pf, x0: cfg.x };
  });

  const carts = [];
  function attachRolling(ownerIdx, drawBodyFn, {
    w = 3.2, h = 2.5, dx = 0.95, dy = 0.0, z = 0.18, ppu = 160,
    wheels = [{ rx: 0.78, ry: 2.02, r: 0.44, style: 'wood' }, { rx: 2.32, ry: 2.02, r: 0.44, style: 'wood' }],
  } = {}) {
    const owner = actors[ownerIdx];
    if (!owner) return null;
    const sc = owner.pf.sc * 2.1;
    const bodyTex = canvasTex(w, h, ppu, g => drawBodyFn(g));
    const bodyMesh = plane(bodyTex, w, h, w / 2, h, { opacity: 1 });
    bodyMesh.scale.setScalar(sc); scene.add(bodyMesh);
    const wMeshes = (wheels || []).map(wl => {
      const wr = wl.r ?? 0.44, d = wr * 2.3;
      const wTex = canvasTex(d, d, ppu, g => drawSpokedWheel(g, wr, wl.style || 'wood'));
      const wm = plane(wTex, d, d, d / 2, d / 2, { opacity: 1 });
      wm.scale.setScalar(sc); scene.add(wm);
      return { wm, rx: wl.rx, ry: wl.ry, r: wr };
    });
    carts.push({ owner, m: bodyMesh, wMeshes, w, h, sc, dx: dx * sc, dy, z });
    return bodyMesh;
  }

  return {
    actors,
    carts,
    addCart: attachRolling,
    addCycle(ownerIdx, opts = {}) {
      return attachRolling(ownerIdx, drawVillageCycle, {
        w: 2.7, h: 2.3, dx: 0.55,
        wheels: [{ rx: 0.65, ry: 1.85, r: 0.40, style: 'cycle' }, { rx: 2.18, ry: 1.85, r: 0.40, style: 'cycle' }],
        ...opts,
      });
    },
    update(T, active = true) {
      actors.forEach(({ cfg, a }) => {
        const show = active && (cfg.t0 == null || T >= cfg.t0) && (cfg.t1 == null || T <= cfg.t1);
        a.show(show);
        if (!show) return;
        const st = typeof cfg.state === 'function' ? cfg.state(T) : {};
        a.update(T, {
          expr: st.expr ?? cfg.expr ?? 'neutral',
          talking: st.talking ?? false,
          listening: st.listening ?? true,
          react: st.react ?? cfg.react ?? null,
          gaze: st.gaze ?? cfg.gaze ?? null,
          prop: st.prop !== undefined ? st.prop : (cfg.prop ?? undefined),
          posture: st.posture ?? cfg.posture ?? 'stand',
          adaa: st.adaa ?? cfg.adaa ?? 0,
          z: st.z ?? cfg.z ?? 0.16,
        });
      });
      carts.forEach(({ owner, m, wMeshes, w, h, sc, dx, dy, z }) => {
        const vis = owner.a.mesh.visible;
        m.visible = vis;
        wMeshes.forEach(({ wm }) => { wm.visible = vis; });
        if (!vis) return;
        const x = owner.a.x(T), cx = x + dx, baseY = owner.cfg.y + dy;
        m.position.set(wx(cx), wy(baseY), z);
        // True physical wheel roll synced to world travel delta: angle = -(x - x0) / (r * sc)
        wMeshes.forEach(({ wm, rx, ry, r }) => {
          const wxPos = cx + (rx - w / 2) * sc;
          const wyPos = baseY + (ry - h) * sc;
          wm.position.set(wx(wxPos), wy(wyPos), z + 0.01);
          wm.rotation.z = -(x - owner.x0) / Math.max(0.05, r * sc);
        });
      });
    },
  };
}
