// MOTION ENGINE (user, 7 Dec 2026: "better animation movement - break nahi hoga, float type feel nahi hoga").
// One place for every body movement so all future videos get it for free:
//  - a real walk: hip + KNEE + ANKLE per leg from keyframes (heel strike -> load -> mid stance -> heel off -> toe off -> swing), elbows bend;
//  - feet locked to the ground by maths: the body is lifted so the lowest heel/toe touches the ground every frame (no float, no sink);
//  - ROOT MOTION: the body moves exactly as much as the planted foot pushes it (no foot sliding), measured from the same leg chain;
//  - AMPLITUDE-MODULATED GAIT: start = steps grow from 0, stop = steps shrink to 0, so the feet come together on their own (no pops);
//  - idle life (breath, weight shift, nod, settle dip) and trailing cloth, applied in the figure warp with the FEET FIXED.
// Units: figure base units (the coordinates figure.js draws in, before the build warp). Side view faces +x.

export const TAU = Math.PI * 2;
const X0 = 2.0;

// ---- walk keyframes for ONE leg, phase 0 = this leg's heel strike. [phase, hip (+ = forward), knee (+ = bent), ankle (- = toe up)]
const KEYS = [ // calm village walk: thigh ~16 deg forward, ~12 deg back, knee folds ~37 deg in the swing so the foot clears the ground
  [0.00, 0.28, 0.04, -0.24], [0.08, 0.23, 0.18, -0.04], [0.25, 0.04, 0.05, 0.0], [0.42, -0.17, 0.07, 0.10],
  [0.52, -0.24, 0.26, 0.38], [0.62, -0.18, 0.56, 0.24], [0.75, 0.03, 0.64, 0.04], [0.88, 0.24, 0.28, -0.13],
];
function catmull(p0, p1, p2, p3, t) { const t2 = t * t, t3 = t2 * t; return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3); }
export function legKey(phase) { // -> [hip, knee, ankle] (radians), smooth periodic spline through KEYS
  const p = ((phase % 1) + 1) % 1, n = KEYS.length; let i = n - 1; while (KEYS[i][0] > p) i--;
  const k = j => KEYS[((j % n) + n) % n], ph = j => KEYS[((j % n) + n) % n][0] + Math.floor(j / n);
  const a = ph(i), b = ph(i + 1) <= a ? ph(i + 1) + 1 : ph(i + 1), t = (p - a) / (b - a);
  return [1, 2, 3].map(c => catmull(k(i - 1)[c], k(i)[c], k(i + 1)[c], k(i + 2)[c], t));
}

// ---- leg geometry per outfit (base coords). hip = rotation pivot, knee/ankle = joints, ground = sole line, heel/toe = contact points.
export function legGeom(F) {
  if (F.child) return { hip: 6.7, knee: 7.95, ankle: 9.45, ground: 9.82, heel: -0.2, toe: 0.42, kx: 0.27, ax: 0.1, child: true };
  const g = { hip: 5.65, knee: 8.4, ankle: 10.75, ground: 11.2, heel: -0.18, toe: 0.66, kx: 0.0, ax: 0.08 };
  if (F.bottom === 'saree' || F.bottom === 'lehenga' || F.legs === 'lungi') g.kneeK = 0.8; // long wraps: a softer knee fold + toe lift (a full fold kicked a lone foot out behind the hem; 0.45-0.7 dragged the toe)
  if (F.bottom === 'salwar') { g.clipTop = 7.95; g.hip = 7.1; g.knee = 8.75; } // salwar legs swing from just above the kurta hem (a high pivot pushed a flat-topped 'wedge' of salwar out behind the kurta)
  return g;
}
// gait: how big the steps are (old people and ankle-length wraps take smaller steps)
export function gaitOf(c, F) { let a = 1; if (c.old) a *= 0.80; if (F.bottom === 'saree' || F.bottom === 'lehenga') a *= 0.63; if (F.legs === 'lungi') a *= 0.65; return a; } // natural stride calibrated for <5px slip in wraps

const rot = (x, y, cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy; return [cx + dx * c - dy * s, cy + dx * s + dy * c]; };
// the leg chain: where a LOCAL leg point ends up after hip/knee/ankle rotation (same order as the canvas transforms in figure.js)
export function legPoint(G, ang, x, y) {
  const [h, k, a] = ang; let p = [X0 + x, y];
  if (y > G.ankle - 0.1) p = rot(p[0], p[1], X0 + G.ax, G.ankle, a);
  if (y > G.knee - 0.1) p = rot(p[0], p[1], X0 + G.kx, G.knee, k);
  return rot(p[0], p[1], X0, G.hip, -h);
}
// knee bend is NOT scaled down with the step like hip/ankle: short steps still lift the swing foot (else the swing toe dips below the
// planted foot, the 'lowest point' jumps to the wrong foot and the feet slide - caught by motionqc)
export function anglesAt(phase, far, amp, kneeK = 1) { const p = (((phase + (far ? 0.5 : 0)) % 1) + 1) % 1, k = legKey(p);
  // a short knee fold (long wraps) lifts the toe instead: the swing foot clears the ground without kicking out behind the hem
  const toeUp = kneeK < 1 && p > 0.56 && p < 0.97 ? -0.7 * (1 - kneeK) * Math.sin(Math.PI * (p - 0.56) / 0.41) : 0;
  const push = 1; // and a softer push-off: no toe left dragging on the ground
  return [k[0] * amp, Math.max(0, k[1]) * Math.min(1, amp * 3) * kneeK, (k[2] * push + toeUp) * Math.min(1, amp * 2)]; }
// which foot carries the body: the near leg from 0.1 (its heel has landed, the other toe lifts) to 0.6, then the far leg
export const stanceLeg = phase => ((((phase - 0.1) % 1) + 1) % 1 < 0.5 ? 0 : 1); // the trailing toe keeps the weight until it lifts (~0.1 after the other heel lands)
// sole points: the measured drawn profile (figure.js walkGeom) or a flat sole from heel to toe
const solePts = G => G.sole && G.sole.length > 2 ? G.sole : [[G.heel, G.ground], [(G.heel + G.toe) / 2, G.ground], [G.toe, G.ground]];
// vertical lift (base units, + = down) so the lowest heel/toe of either foot sits exactly on the ground
export function groundShift(G, phase, amp) {
  const pts = solePts(G); let low = -1e9; for (const far of [0, 1]) { const ang = anglesAt(phase, far, amp, G.kneeK); for (const [x, y] of pts) low = Math.max(low, legPoint(G, ang, x, y)[1]); }
  return G.ground - low;
}
// root motion: forward travel of the body between two gait states = how far the PLANTED material point moved backward
function contact(G, phase, amp) { // -> { far, x } the lowest point of the STANCE foot (heel -> ball -> toe as it rolls)
  const far = stanceLeg(phase), ang = anglesAt(phase, far, amp, G.kneeK); let best = null;
  for (const [x, y0] of solePts(G)) { const p = legPoint(G, ang, x, y0); if (!best || p[1] > best.y + 1e-6) best = { far, x, y0, y: p[1] }; }
  return best;
}
export function rootStep(G, ph0, amp0, ph1, amp1) {
  const c = contact(G, ph0, amp0); // the foot that was carrying the body (at a heel strike the old foot is still down; the new one is still landing)
  const xa = legPoint(G, anglesAt(ph0, c.far, amp0, G.kneeK), c.x, c.y0)[0], xb = legPoint(G, anglesAt(ph1, c.far, amp1, G.kneeK), c.x, c.y0)[0];
  return xa - xb; // body moves forward by what the foot moved back
}
export function strideOf(G, amp = 1) { let d = 0; const N = 240; for (let i = 0; i < N; i++) d += rootStep(G, i / N, amp, (i + 1) / N, amp); return d; }

// ---- CANVAS FIT: the figure texture is only +-2.5 base units wide around the body line. A big stride (x the build's leg width) cut
// the back foot / saree flat at the texture edge. fitAmp lowers the step size until the widest leg point (+ cloth) stays inside.
export function reachOf(G, amp) { let r = 0; for (let i = 0; i < 48; i++) for (const far of [0, 1]) { const dx = far ? -0.13 : 0, GG = { ...G, kx: G.kx + dx, ax: G.ax + dx }, A = anglesAt(i / 48, far, amp, G.kneeK);
  for (const [x, y] of [[G.heel - 0.08, G.ground], [G.toe + 0.06, G.ground], [-0.36, G.ankle], [0.36, G.ankle], [0.42, G.knee], [-0.42, G.knee]]) r = Math.max(r, Math.abs(legPoint(GG, A, x + dx, y)[0] - X0)); } return r; }
const FIT = new Map();
export function fitAmp(G, want, scaleX = 1, limit = 2.38) { const key = [G.hip, G.knee, G.child, want, scaleX].join(); if (FIT.has(key)) return FIT.get(key);
  let a = want; while (a > 0.3 && reachOf(G, a) * scaleX > limit) a -= 0.01; FIT.set(key, a); return a; }

// ---- WALK PLAN: x(t), phase(t), amp(t) for a character walking from t0 at speed v (base units/s), stopping after tStop.
// Steps grow over `ramp` s at the start and shrink to nothing over `ramp` s at the end (feet come together, no pop), then a small
// settle dip. Integrated at 240 Hz once, so any frame can be sampled in any order (stills, re-renders).
function integrate(G, { v, tStop, ramp, gait, dur, ph0 }) {
  const dt = 1 / 240, out = []; let ph = ph0, x = 0, amp = 0, tEnd = null;
  const full = strideOf(G, gait);
  for (let t = 0; t <= dur + 1e-9; t += dt) {
    const up = Math.min(1, t / ramp), down = t < tStop ? 1 : Math.max(0, 1 - (t - tStop) / ramp), e = Math.min(up, down);
    const a1 = gait * e * (0.35 + 0.65 * e); // the step grows/shrinks with the speed: never a frozen half step
    const ph1 = ph + (a1 > 0.02 ? (v / Math.max(0.3, full)) * (0.55 + 0.45 * e) * dt : 0); // cadence eases a little; the step size does the rest (no leg flicker when stopping)
    x += rootStep(G, ph, amp, ph1, a1); ph = ph1; amp = a1;
    if (tEnd == null && t > tStop && amp < 0.005) tEnd = t;
    out.push({ t, x, ph, amp });
  }
  return { out, tEnd: tEnd ?? dur, full };
}
export function walkPlan(G, { v = 2.4, tStop = 2, ramp = 0.4, gait = 1, dur = tStop + 2 } = {}) {
  // start at the near leg's MID-STANCE (phase 0.25: that foot is under the body, the other is the one that swings out) and nudge the
  // stop time so the steps die out at a mid-stance too: the growing / shrinking step then moves the free foot, never the planted one
  const o = { v, tStop, ramp, gait, dur, ph0: 0.25 }; let best = null;
  const cyc = strideOf(G, gait) / Math.max(0.1, v);
  for (let i = -12; i <= 12; i++) { const ts = Math.max(ramp, tStop + (i / 24) * cyc * 0.75), r = integrate(G, { ...o, tStop: ts, dur: Math.max(dur, ts + ramp + 1) });
    const last = r.out[r.out.length - 1].ph, err = Math.abs(((last - 0.25) % 0.5 + 0.75) % 0.5 - 0.25);
    if (!best || err < best.err) best = { ...r, err, tStop: ts }; }
  const { out, tEnd, full } = best, dt = 1 / 240;
  const at = t => out[Math.max(0, Math.min(out.length - 1, Math.round(t / dt)))];
  return { at, tEnd, tStop: best.tStop, stride: full,
    // settle: a soft dip (knees give) right after the stop, then a tiny overshoot back = weight arrives
    settle: t => { if (t < tEnd) return 0; const u = (t - tEnd) / 0.45; return u > 1 ? 0 : Math.sin(u * Math.PI) * Math.exp(-u * 2) * 0.05; } };
}

// ---- ARM (side view): natural counter-swing opposite near leg with relaxed elbow bend
export function armAngles(phase, amp) {
  const h = legKey(phase)[0] * amp;
  return [1.28 * h, (0.22 + 0.55 * Math.max(0, -h)) * Math.min(1, amp * 2.2)];
} // [shoulder (+ = back), elbow (+ = forearm forward)]
export const ARM = { sx: 0.05, sy: 2.5, ex: 0.12, ey: 4.6 };

// Walk upper-body dynamics: slight forward stride lean + 2x cadence weight bounce so upper torso/head never glides like a frozen cutout
export function walkUpperLife(phase, amp) {
  if (!(amp > 0.02)) return { bobDip: 0, strideLean: 0, walkNod: 0 };
  const s = Math.min(1, amp * 2.5);
  const dbl = Math.sin(phase * TAU * 2); // 2 bounces per full gait cycle (lowest at double support, higher at mid-stance)
  return {
    bobDip: (0.018 + 0.018 * (1 - dbl)) * s,
    strideLean: 0.085 * s,
    walkNod: 0.032 * dbl * s,
  };
}

// ---- IDLE LIFE: deterministic per character seed. Breath (torso rows), weight shift (upper body over the planted feet), nod/tilt
// (head rows), all FEET FIXED. talk = the head bobs while speaking (no more whole-body bob that lifted the feet off the ground).
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export function idleLife(t, seed = 0, { talking = false, listening = false, energy = 1, react = null, lean = 0, adaa = 0, scare = 0, peak = 0 } = {}) {
  const ph = hash(seed) * 10, breath = 0.015 * Math.sin(t * 1.65 + ph) * energy;
  const shiftP = 4.2 + hash(seed + 3) * 2.2, sp = ((t + ph) % shiftP) / shiftP;
  const shift = 0.055 * energy * Math.tanh(6 * Math.sin(sp * TAU));
  let nod = 0.014 * Math.sin(t * 0.9 + ph * 2) * energy;
  let tilt = 0.022 * Math.sin(t * 0.65 + ph) * energy;
  let spineLean = lean;
  let curve = adaa;
  let headPop = 0;
  let tremble = scare > 0 ? 0.026 * scare * Math.sin(t * 48 + ph) : 0;
  if (talking) {
    nod += 0.052 * Math.abs(Math.sin(t * 6.8 + ph)) * Math.abs(Math.sin(t * 2.2 + ph * 0.4)) + 0.035 * peak;
    tilt += 0.036 * Math.sin(t * 2.3 + ph * 0.7) + (peak > 0.3 ? 0.028 * Math.sin(t * 4.1) : 0);
    headPop = 0.058 * Math.min(1, peak);
    if (!curve) curve = 0.045 * Math.sin(t * 1.8 + ph);
  }
  if (react === 'smug' || react === 'sassy') { curve += 0.14; tilt -= 0.065; spineLean -= 0.04; }
  else if (react === 'doubt') { curve -= 0.10; tilt -= 0.048; if (listening) spineLean += 0.06; }
  else if (react === 'eerie') { curve += 0.08 * Math.sin(t * 1.3 + ph); tilt -= 0.085; spineLean += 0.07; }
  else if (react === 'panic') { curve -= 0.12; tremble = Math.max(Math.abs(tremble), 0.03) * Math.sign(Math.sin(t * 52 + ph) || 1); spineLean -= 0.12; }
  else if (react === 'alarm') { nod -= 0.04; tilt -= 0.05; spineLean -= 0.14; }
  if (listening) {
    const q = (t + ph) % 2.8;
    if (q < 0.48) nod += 0.058 * Math.sin(q / 0.48 * Math.PI);
  }
  return { breath, shift, nod, tilt, lean: spineLean, curve, headPop, tremble };
}
// cloth trailing behind a moving/still body: + = trails backward (side views), flutter = wind
export function clothTrail(t, speed, seed = 0) { return Math.min(0.22, 0.05 * Math.abs(speed)) + 0.025 * Math.sin(t * 2.3 + hash(seed) * 9) + 0.012 * Math.sin(t * 5.1 + seed); }

// ---- GESTURES (side view, near arm): [shoulder (+ = back), elbow (+ = forearm forward/up)]. gestureAt gives the blend weight with
// anticipation-free ease in, a hold, ease out and a small settle, so a hand never snaps into place.
export const GESTURES = {
  point:   { sh: -0.14, el: 1.05, hand: 'point' },
  chest:   { sh: 0.04,  el: 2.35, hand: 'cup' },
  offer:   { sh: 0.1,   el: 1.50, hand: 'open' },
  open:    { sh: -0.08, el: 1.25, hand: 'open' },
  explain: { sh: -0.1,  el: 1.18, hand: 'pinch' },
  fist:    { sh: 0.08,  el: 1.38, hand: 'fist' },
  hold:    { sh: 0.02,  el: 1.20, hand: 'cup' },
  reach:   { sh: -0.22, el: 0.85, hand: 'reach' },
  fearBlock:   { sh: 0.42, el: 1.55, farSh: 0.55, farEl: 1.55, hand: 'open' },
  headClutch:  { sh: 0.85, el: 2.30, farSh: 0.90, farEl: 2.25, hand: 'cup' },
  namaste:     { sh: 0.25, el: 1.95, farSh: 0.25, farEl: 1.95, hand: 'open' },
  lanternHold: { sh: 0.12, el: 1.38, farSh: 0.03, farEl: 0.13, hand: 'cup', prop: 'lalten' },
  handHip:     { sh: 0.45,  el: 1.25, farSh: 0.40,  farEl: 1.15, hand: 'fist' },
  sassyExplain:{ sh: -0.14, el: 1.48, farSh: 0.42,  farEl: 1.10, hand: 'snap' },
  chinThink:   { sh: 0.28,  el: 2.38, farSh: -0.22, farEl: 1.55, hand: 'pinch' },
  gaspCover:   { sh: 0.46,  el: 2.34, farSh: 0.14,  farEl: 0.85, hand: 'cup' },
  creepReach:  { sh: -0.38, el: 0.65, farSh: -0.22, farEl: 1.12, hand: 'claw' },
  fingerWag:   { sh: 0.18,  el: 1.85, farSh: -0.32, farEl: 1.78, hand: 'point' },
  shiverHold:  { sh: 0.30,  el: 1.92, farSh: 0.25,  farEl: 1.86, hand: 'claw' },
}; // modular rig-sheet gestures + expressive 2-arm "aade-tede" presets
// Lip-sync + dynamic facial acting: vowel phonemes + natural blinks + speech-synced brow beats + eye glances
export function lipSyncExpr(baseExpr, talking, t = 0, seed = 0) {
  return faceActExpr(baseExpr, { talking, t, seed });
}
export function faceActExpr(baseExpr, { talking = false, listening = false, gaze = null, react = null, t = 0, seed = 0 } = {}) {
  const mods = [];
  const ph = hash(seed + 17) * 5;
  const amp = typeof talking === 'number' ? talking : (talking ? 0.55 + 0.35 * Math.sin(t * 14.5 + seed * 3.1) * Math.cos(t * 5.7 + seed) : 0);
  const isSpeaking = amp >= 0.10;
  // 1) Natural 2-stage eye blinks (half-lid ease -> closed -> half-lid ease) every 2.7..3.8s
  const noBlink = /^(terror|scared|shock|fear|gasp|closed)$/.test(baseExpr.split('+')[0]);
  const blinkCyc = 2.7 + hash(seed + 5) * 1.1;
  const bt = (t + ph) % blinkCyc;
  if (!noBlink) {
    if (bt > 0.45 && bt < 0.56) mods.push('closed');
    else if ((bt >= 0.415 && bt <= 0.45) || (bt >= 0.56 && bt <= 0.60)) mods.push('halfBlink');
  }
  // 2) Eyebrow beats on vocal emphasis & emotions
  if (isSpeaking) {
    if (amp >= 0.72) mods.push('bUp2');
    else if (amp >= 0.44 || Math.sin(t * 5.2 + ph) > 0.35) mods.push('bUp');
    if (/^(worry|sad|warn|scared|terror|fear)$/.test(baseExpr.split('+')[0]) && Math.cos(t * 3.6 + ph) > 0.1) mods.push('bIn');
  } else if (listening && Math.sin(t * 1.9 + ph) > 0.62) {
    mods.push('bUp');
  }
  // 3) Listener/speaker micro-reactions (never emit closed smile/smirk while actively speaking!)
  if (react === 'doubt') mods.push('browAsym', 'skew', 'squint');
  else if (react === 'smug') { mods.push('browAsym'); if (!isSpeaking) mods.push('smirk'); }
  else if (react === 'sassy') { mods.push('browAsym', 'bUp'); if (!isSpeaking) mods.push('smile'); }
  else if (react === 'eerie') { mods.push('browAsym', 'squint'); if (!isSpeaking) mods.push('smirk'); }
  else if (react === 'amused') { mods.push('bUp'); if (!isSpeaking) mods.push('smile'); }
  else if (react === 'alarm') mods.push('bUp2', 'wide', 'pupilSmall');
  else if (react === 'panic') mods.push('bIn', 'wide', 'pupilSmall', 'sweat', 'wobble');
  else if (react === 'plead') mods.push('bIn', 'bUp');
  if (gaze === 'scan') {
    const gs = Math.sin(t * 1.8 + ph);
    if (gs > 0.45) mods.push('rxs');
    else if (gs < -0.45) mods.push('lxs');
  } else if (gaze && /^(L|R|D|U|lxs|rxs)$/.test(gaze)) {
    mods.push(gaze);
  }
  // 4) Push lip-sync phoneme LAST so active speakers' mouths are never overwritten by reaction tokens!
  if (isSpeaking && !/\+(A|E|O|U|FV|sad_open|talk)/.test(baseExpr)) {
    const idx = Math.floor(t * 11 + hash(Math.floor(t * 8) + seed) * 5);
    const vowel = amp >= 0.45 ? ['A', 'talk', 'A', 'O'][idx % 4] : amp >= 0.22 ? ['E', 'O', 'E', 'A'][idx % 4] : ['FV', 'U', 'E'][idx % 3];
    mods.push(vowel);
  }
  return mods.length ? `${baseExpr}+${mods.join('+')}` : baseExpr;
}
export function gestureAt(t, t0, hold = 1, name = 'point', { tin = 0.32, tout = 0.4, prop = null } = {}) { const g = GESTURES[name]; if (!g || t < t0) return null;
  const u = t - t0, sm = k => k * k * (3 - 2 * k); let w;
  if (u < tin) w = sm(u / tin) * (1 + 0.08 * Math.sin(Math.PI * u / tin)); else if (u < tin + hold) w = 1 + 0.03 * Math.exp(-(u - tin) * 6) * Math.sin((u - tin) * 14); else if (u < tin + hold + tout) w = 1 - sm((u - tin - hold) / tout); else return null;
  return { ...g, w, prop }; }

// Speech RMS & syllable-peak extractor for frame-exact audio-to-visual sync
export function speechSync(line, T) {
  if (!line || T < line.t0 || T > line.t1 || !line.env) return { amp: 0, peak: 0, talking: false };
  const i = Math.floor((T - line.t0) * 30);
  const p = line.env[i - 2] ?? 0, a = line.env[i - 1] ?? 0, b = line.env[i] ?? 0, c = line.env[i + 1] ?? 0;
  const amp = (a + 2 * b + c) / 4;
  const rise = Math.max(0, amp - p);
  const peak = amp > 0.42 ? Math.min(1, amp * 0.55 + rise * 1.8) : 0;
  return { amp, peak, talking: amp >= 0.14 };
}
export function cueAt(cues, T) {
  for (const c of cues) if (T >= c.t0 && T <= c.t1) return c;
  return null;
}

// ---- TURN: anticipation dip, edge-on squash pivoted at the FEET, multi-step view progression through front/3-4/back views, small overshoot.
const RING = ['back', 'qleft', 'front', 'qright']; // 3/4 back removed permanently per user rule
export function turnAt(t, t0, a, b, d = 0.26) {
  if (a === b) return { view: b, squash: 0, dip: 0, done: true };
  // smooth transitions through front/3-4/back without 3/4 back views
  let path = null;
  if ((a === 'left' && b === 'right') || (a === 'right' && b === 'left')) path = [a, 'front', b];
  else if ((a === 'front' && b === 'back') || (a === 'back' && b === 'front')) path = a === 'front' ? ['front', 'qright', 'back'] : ['back', 'qright', 'front'];
  else {
    const ia = RING.indexOf(a), ib = RING.indexOf(b);
    if (ia >= 0 && ib >= 0) {
      const n = RING.length, cw = (ib - ia + n) % n, ccw = (ia - ib + n) % n;
      const step = cw <= ccw ? 1 : -1, len = Math.min(cw, ccw);
      path = []; for (let i = 0; i <= len; i++) path.push(RING[(ia + i * step + n) % n]);
    }
  }
  if (!path) path = [a, b];
  const n = path.length - 1, hold = n > 1 ? 0.06 : 0, stepD = n > 2 ? d * 0.72 : d, D = stepD * n + hold * Math.max(0, n - 1);
  const T = Math.max(0, Math.min(1, (t - t0) / D)); if (T >= 1) return { view: b, squash: 0, dip: 0, done: true };
  const e = T * T * (3 - 2 * T); let u = e * D, j = 0;
  for (let i = 0; i < n; i++) {
    if (u < stepD) { j = i; break; }
    u -= stepD;
    if (i < n - 1) { if (u < hold) return { view: path[i + 1], squash: 0, dip: 0.035 * Math.sin(T * Math.PI), done: false }; u -= hold; }
    j = i + 1;
  }
  if (j >= n) return { view: b, squash: 0, dip: 0, done: true };
  const k = Math.min(1, u / stepD);
  return { view: k < 0.5 ? path[j] : path[j + 1], squash: 0, dip: T > 0 ? 0.025 * Math.sin(T * Math.PI) : 0, done: false };
}

// ---- camera that follows like an operator: critically damped spring (no constant-speed pans, no snapping)
export function followCam(targetFn, { omega = 3.2, dt = 1 / 120 } = {}) { let cache = [{ t: 0, x: targetFn(0), vx: 0 }];
  return t => { while (cache[cache.length - 1].t < t) { const s = cache[cache.length - 1], tx = targetFn(s.t), a = omega * omega * (tx - s.x) - 2 * omega * s.vx; cache.push({ t: s.t + dt, x: s.x + s.vx * dt, vx: s.vx + a * dt }); }
    return cache[Math.min(cache.length - 1, Math.round(t / dt))].x; }; }
