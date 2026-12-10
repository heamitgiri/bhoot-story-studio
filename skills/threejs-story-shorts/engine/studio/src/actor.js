// ACTOR: the scene-side half of the motion engine (motion.js = maths, figure.js = drawing). Replaces the old person()/walker()
// (fixed STRIDE table, 12 walk textures, whole-body talk bob, squash about the head). One actor = one full figure in a three.js scene:
//  - walks with ROOT MOTION from walkPlan (feet never slide), steps grow at the start and die out at the stop + settle dip
//  - turns pivot at the FEET (anticipation dip + squash), idle life (breath, weight shift, nod, listening nods) with feet fixed
//  - trailing cloth on side views while moving, side-view gestures (point / chest / offer) eased in and out
//  - redraws its own texture only when the pose actually changes
// Usage (plate units, world x = px - 8, y = 4.5 - py):
//   const a = actor(scene, 'tara', 6.2, { x: 2, foot: 8.5 });
//   a.walk(0.4, 2, 9.5)            // t0, from x, to x (direction from the sign), optional { v }
//   a.turn(3.4, 'front')           // t0, new view
//   a.gesture(4.2, 'chest', 1.2)   // t0, name, hold seconds
//   a.update(t, { expr, talking, listening, z })  -> sets mesh + shadow; a.x(t) gives the x for a follow camera
import * as THREE from 'three';
import { drawFigure, walkInfo, FW, FH } from './figure.js';
import { CAST } from './bust.js';
import { walkPlan, walkUpperLife, idleLife, turnAt, gestureAt, clothTrail, faceActExpr } from './motion.js';

const FOOT = 11.25, wx = px => px - 8, wy = py => 4.5 - py;
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
let shadowTex = null;
function shadow() {
  if (shadowTex) return shadowTex; const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 32, 0, 128, 32, 128); gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.setTransform(1, 0, 0, 0.25, 0, 24); g.fillStyle = gr; g.beginPath(); g.arc(128, 32, 128, 0, Math.PI * 2); g.fill();
  shadowTex = new THREE.CanvasTexture(c); shadowTex.colorSpace = THREE.SRGBColorSpace; return shadowTex;
}

export function actor(scene, key, h, { x = 8, foot = 8.5, ppu = 180, view = 'front', seed = null } = {}) {
  const c = CAST[key]; if (!c) throw new Error('actor: no cast ' + key);
  const sc = h / FOOT, sd = seed ?? hash(key.length * 7.3 + key.charCodeAt(0)) * 50;
  const cv = document.createElement('canvas'); cv.width = Math.round(FW * ppu); cv.height = Math.round(FH * ppu); const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(FW, FH); geo.translate(0, -FH / 2, 0); // anchor: top centre (the body line is at FW/2)
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); scene.add(mesh);
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.25), new THREE.MeshBasicMaterial({ map: shadow(), transparent: true, depthWrite: false })); scene.add(sh);
  const walks = [], turns = [], gestures = []; let lastKey = '';
  const infoOf = v => walkInfo(c, v || view);
  const A = { key, h, sc, info: infoOf(view), mesh, shadow: sh, foot, view0: view, x0: x };
  A.show = on => { mesh.visible = sh.visible = on; return A; };
  A.walk = (t0, from, to, { v = 2.3, view: wView = null, flat = false } = {}) => { const dir = Math.sign(to - from) || 1;
    const walkView = wView || (flat ? (dir > 0 ? 'right' : 'left') : (dir > 0 ? 'qright' : 'qleft'));
    const wi = infoOf(walkView), dist = Math.abs(to - from) / (wi.sx * sc); // plate units -> base units
    // the plan walks a given TIME; find tStop so the integrated distance lands on `to` (two refinement passes)
    let tStop = Math.max(0.5, dist / v); let p = walkPlan(wi.G, { v, tStop, ramp: 0.45, gait: wi.amp, dur: tStop + 3 });
    for (let k = 0; k < 3; k++) { const got = p.at(p.tEnd).x; tStop = Math.max(0.5, tStop + (dist - got) / v); p = walkPlan(wi.G, { v, tStop, ramp: 0.45, gait: wi.amp, dur: tStop + 3 }); }
    walks.push({ t0, from, dir, p, wi, view: walkView }); walks.sort((a, b) => a.t0 - b.t0); return A; };
  A.turn = (t0, to, d = 0.26) => { turns.push({ t0, to, d }); turns.sort((a, b) => a.t0 - b.t0); return A; };
  A.gesture = (t0, name, hold = 1, opts = {}) => { gestures.push({ t0, name, hold, opts }); return A; };
  // state at time t (pure: any order of frames gives the same picture)
  A.state = t => {
    let px = x, v = view, walk = null, amp = 0, speed = 0, dip = 0;
    for (const w of walks) { if (t < w.t0) break; const lt = t - w.t0, s = w.p.at(lt); px = w.from + w.dir * s.x * w.wi.sx * sc; v = w.view;
      if (lt < w.p.tEnd) { walk = s.ph; amp = s.amp; const s2 = w.p.at(lt + 1 / 60); speed = Math.abs(s2.x - s.x) * 60; } else dip += w.p.settle(lt); }
    let squash = 0; for (const tr of turns) { if (t < tr.t0) break; const r = turnAt(t, tr.t0, v, tr.to, tr.d); v = r.done ? tr.to : r.view; squash = r.done ? 0 : r.squash; dip += r.dip; }
    let arm = null; for (const gg of gestures) { const r = gestureAt(t, gg.t0, gg.hold, gg.name, gg.opts); if (r) arm = r; }
    return { x: px, view: v, walk, amp, speed, squash, dip, arm };
  };
  A.x = t => A.state(t).x;
  A.free = () => walks.reduce((m, w) => Math.max(m, w.t0 + w.p.tEnd), 0); // when the last walk has come to rest
  A.update = (t, { expr = 'neutral', talking = false, listening = false, gaze = null, react = null, prop = undefined, posture = 'stand', lean = 0, adaa = 0, scare = 0, peak = undefined, z = 0 } = {}) => {
    const S = A.state(t), turned = S.view !== 'front' && S.view !== 'back', moving = S.walk != null;
    const ampNum = typeof talking === 'number' ? talking : (talking ? 0.55 : 0);
    const spk = ampNum > 0.14;
    const spkPeak = peak !== undefined ? peak : (ampNum > 0.5 ? (ampNum - 0.35) * 1.4 : 0);
    const wDyn = moving ? walkUpperLife(S.walk, S.amp) : { bobDip: 0, strideLean: 0, walkNod: 0 };
    const L = idleLife(t, sd, { talking: spk, listening, energy: moving ? 0.55 : 1, react, lean: lean + wDyn.strideLean, adaa, scare, peak: spkPeak });
    const eUse = faceActExpr(expr, { talking, listening, gaze, react, t, seed: sd });
    const life = { breath: L.breath, shift: moving ? 0 : L.shift, nod: L.nod + wDyn.walkNod, tilt: L.tilt, dip: S.dip + wDyn.bobDip, lean: L.lean, curve: L.curve, headPop: L.headPop, tremble: L.tremble };
    const pose = { life };
    if (posture && posture !== 'stand') pose.posture = posture;
    if (turned && moving) { pose.walk = S.walk; pose.amp = S.amp; }
    if (turned && S.arm && !moving) {
      const pump = spk ? 0.12 * ampNum * Math.sin(t * 9.5 + sd) : 0.025 * Math.sin(t * 2.1 + sd);
      pose.arm = { ...S.arm, el: S.arm.el + pump, sh: S.arm.sh + pump * 0.35 };
    }
    const useProp = prop !== undefined ? prop : (S.arm && S.arm.w > 0.35 ? S.arm.prop : null);
    if (useProp) pose.prop = useProp;
    if (turned) pose.trail = clothTrail(t, S.speed, sd);
    const r3 = v => Math.round(v * 1000) / 1000, kk = [S.view, eUse, posture, r3(L.lean), r3(L.curve), r3(L.headPop), r3(L.tremble), S.walk == null ? '-' : r3(S.walk % 1), r3(S.amp), r3(life.breath), r3(life.shift), r3(life.nod), r3(life.tilt), r3(life.dip), pose.arm ? r3(pose.arm.w) + r3(pose.arm.el) + r3(pose.arm.sh) : '-', useProp || '-', turned ? r3(pose.trail) : '-'].join('|');
    if (kk !== lastKey) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(ppu, 0, 0, ppu, 0, 0); g.lineJoin = g.lineCap = 'round';
      drawFigure(g, c, S.view, eUse, pose); tex.needsUpdate = true; lastKey = kk; }
    // turn squash pivots at the FEET: the top moves, the soles stay on the ground line
    const sy = sc * (1 + 0.04 * S.squash), sx = sc * (1 - S.squash);
    mesh.scale.set(sx, sy, 1); mesh.position.set(wx(S.x), wy(A.foot) + FOOT * sy, z);
    const sw = h * 0.34 * (1 + 0.15 * S.amp); sh.scale.set(sw, sw, 1); sh.position.set(wx(S.x), wy(A.foot), z - 0.01);
    return S;
  };
  return A;
}
