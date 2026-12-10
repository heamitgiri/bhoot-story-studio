// LIVING CROWD & DYNAMIC MARKET EXTRAS (rule 4z-r: never leave the world empty outside main heroes!)
// Spawns background villagers, kids, passing bazaar walkers, and rolling vendor carts locked to STAGE perspective.
import * as THREE from 'three';
import { actor } from './actor.js';
import { placeFigure } from './stage.js';
import { canvasTex, plane } from './lib.js';

const FOOT = 11.25, wx = px => px - 8, wy = py => 4.5 - py;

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
    return { cfg, a, pf };
  });

  // Optional rolling street cart linked to an extra's walk
  const carts = [];
  return {
    actors,
    addCart(ownerIdx, drawCartFn, { w = 3.2, h = 2.6, dx = 0.85, dy = 0.0, z = 0.26, ppu = 160 } = {}) {
      const owner = actors[ownerIdx];
      if (!owner) return null;
      const sc = owner.pf.sc * 2.1;
      const tex = canvasTex(w, h, ppu, g => drawCartFn(g));
      const m = plane(tex, w, h, w / 2, h, { opacity: 1 });
      m.scale.setScalar(sc); scene.add(m);
      carts.push({ owner, m, dx: dx * sc, dy, z });
      return m;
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
          listening: st.listening ?? cfg.listening ?? true,
          react: st.react ?? cfg.react ?? null,
          gaze: st.gaze ?? cfg.gaze ?? null,
          prop: st.prop !== undefined ? st.prop : (cfg.prop ?? undefined),
          posture: st.posture ?? cfg.posture ?? 'stand',
          adaa: st.adaa ?? cfg.adaa ?? 0,
          z: st.z ?? cfg.z ?? 0.16,
        });
      });
      carts.forEach(({ owner, m, dx, dy, z }) => {
        m.visible = owner.a.mesh.visible;
        if (!m.visible) return;
        const x = owner.a.x(T);
        m.position.set(wx(x + dx), wy(owner.cfg.y + dy), z);
      });
    },
  };
}
