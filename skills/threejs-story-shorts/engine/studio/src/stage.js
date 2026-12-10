import * as THREE from 'three';
import { drawFigure, FW, FH } from './figure.js';
import { CAST } from './bust.js';
import { canvasTex } from './lib.js';
// Stage helpers shared by every plate: perspective-correct character height + "feet on walkable ground" check + size check.
// A plate exports STAGE = { personH(y), ground(path), water(path), shots{...} }. Characters are placed by FEET (x, y) only;
// their height comes from personH(y) x a per-character factor, so nobody is too small/big for where they stand.
export const BUILD_H = { aama: 0.9, dadi: 0.9, maa: 0.97, tara: 0.93, meena: 0.93, bhuvan: 0.74, chhotu: 0.72, bansi: 1.0, dhan: 1.0, sunanda: 0.97, thakuma: 0.88, mamoni: 0.95, haru: 1.0, bablu: 0.72, munni: 0.72, karthik: 1.0, ammachi: 0.89, neeli: 0.94, neeliGhost: 0.95, omkar: 1.0, aaji: 0.89, gopu: 0.72, munjya: 0.76, vilkaka: 0.98, vilbai: 0.94 };
const ctx = (() => { const c = document.createElement('canvas'); c.width = c.height = 4; return c.getContext('2d'); })();
const inside = (pathFn, x, y) => { ctx.beginPath(); pathFn(ctx); return ctx.isPointInPath(x, y); };
// returns problems[] (empty = ok).
// keep the camera inside the 16x9 plate (no black bars past the painted edge)
export function clampShot(shot) {
  const hw = 8 / shot.zoom, hh = 4.5 / shot.zoom;
  return { ...shot, cx: Math.min(16 - hw, Math.max(hw, shot.cx)), cy: Math.min(9 - hh, Math.max(hh, shot.cy)) };
}
// ---------------- CHARACTER SIZE (user, 7 Dec 2026: "itna small kiw, big character banna chaie - is type ka scene bane QC me remove kardo") ----
// Sizes are judged on the figure AS DRAWN (alpha bounding box of drawFigure), not on the 11.25-unit canvas: the drawn body is ~20% shorter
// than the canvas, so the old FOOT-based scale made everyone small AND fooled the size check. placeFigure() scales the figure so its
// visible head-to-feet height = heightAt(), feet exactly on (x, y). checkPlacement() then FAILS any shot where a hero is under 60% of the
// frame height or anyone is under 45% - so a wide plate with tiny people can never pass: wides are for empty establishing shots only.
export const HERO_MIN = 0.6, ANY_MIN = 0.45, WIDE_MIN = 0.46;
const boxCache = {};
export function figureBox(key, view = 'front', expr = 'neutral') {
  const id = key + '/' + view; if (boxCache[id]) return boxCache[id];
  const ppu = 40, c = document.createElement('canvas'); c.width = Math.round(FW * ppu); c.height = Math.round(FH * ppu);
  const g = c.getContext('2d', { willReadFrequently: true }); g.scale(ppu, ppu); g.lineJoin = g.lineCap = 'round'; drawFigure(g, CAST[key], view, expr);
  const d = g.getImageData(0, 0, c.width, c.height).data; let top = c.height, bot = 0;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 40) { if (y < top) top = y; if (y > bot) bot = y; }
  return (boxCache[id] = { top: top / ppu, bot: (bot + 1) / ppu });
}
export function placeFigure(stage, p) { // -> { h: visible height (plate units), sc: figure-unit scale, bot: feet row in figure units }
  const b = figureBox(p.key, p.view, p.expr), h = stage.personH(p.feet[1]) * (BUILD_H[p.key] ?? 1) * (p.near ?? 1);
  return { h, sc: h / (b.bot - b.top), bot: b.bot, top: b.top };
}
export function checkPlacement(stage, people, shot0, minFrac = HERO_MIN) {
  const shot = clampShot(shot0), out = [], viewH = 9 / shot.zoom, bot = shot.cy + viewH / 2, top = shot.cy - viewH / 2, hw = 8 / shot.zoom;
  const kind = shot0.kind || 'medium'; // establish | wide | medium | ots | cu | ecu
  if (!people.length || kind === 'establish') return out;
  const isClose = kind === 'cu' || kind === 'ecu' || kind === 'ots';
  const effMin = kind === 'wide' ? (shot0.minFrac ?? WIDE_MIN) : minFrac;
  const edgePad = 0.55; // characters inside [edge - 0.55, edge + 0.55] appear half-sliced (17s Ammachi bug)
  let inClose = 0;
  for (const p of people) {
    if (BUILD_H[p.key] == null) out.push(`${p.key}: no BUILD_H entry (a child would be drawn adult-size) - add it in stage.js`);
    const [x, y] = p.feet, ground = p.ground || stage.ground;
    if (!inside(ground, x, y)) out.push(`${p.key}: feet (${x},${y}) not on ground (floating)`);
    if (stage.water && !p.ground && inside(stage.water, x, y)) out.push(`${p.key}: feet (${x},${y}) are IN THE WATER`);
    const dx = Math.abs(x - shot.cx);
    if (isClose) {
      if (dx >= hw + edgePad) continue; // cleanly off-camera in this solo CU
      if (kind !== 'ots' && Math.abs(dx - hw) < edgePad) {
        out.push(`${p.key}: half-clipped at frame edge (x=${x}, edge=${(x < shot.cx ? shot.cx - hw : shot.cx + hw).toFixed(2)}) - frame cleanly inside or fully off-screen`);
      } else inClose++;
      continue;
    }
    if (y > bot - 0.03 * viewH) out.push(`${p.key}: feet cut off by frame bottom (y ${y} > ${(bot - 0.03 * viewH).toFixed(2)})`);
    if (dx > hw * 0.90) out.push(`${p.key}: outside/clipped sideways (x=${x})`);
    const adultH = stage.personH(y) * (p.near ?? 1), frac = adultH / viewH, need = p.hero === false && kind !== 'wide' ? ANY_MIN : effMin;
    if (y - placeFigure(stage, p).h < top + 0.02 * viewH) out.push(`${p.key}: head cut off by frame top`);
    if (frac < need) out.push(`${p.key}: TOO SMALL for ${kind} - only ${(frac * 100).toFixed(0)}% of frame height (min ${(need * 100).toFixed(0)}%) - zoom in so characters read strong`);
  }
  if (isClose && !inClose) out.push(`no subject visible inside ${kind} shot (cx=${shot.cx})`);
  return out;
}

// Blurred dark foreground shoulder/hair silhouette for cinematic Over-The-Shoulder (OTS) depth shots
export function otsForeground(scene, key, { view = 'qleft', expr = 'neutral', blur = 7, dark = 0.72, ppu = 180 } = {}) {
  const c = CAST[key]; if (!c) return null;
  const tex = canvasTex(FW, FH, ppu, g => {
    g.save();
    g.filter = `blur(${blur}px) brightness(${1 - dark * 0.65})`;
    drawFigure(g, c, view, expr);
    g.restore();
  });
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(FW, FH),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.94 })
  );
  m.position.set(0, 0, 2.2);
  scene.add(m);
  return m;
}
export const heightAt = (stage, key, y) => stage.personH(y) * (BUILD_H[key] ?? 1);

// ---------------- KEEP-CLEAR QC (user, 7 Dec 2026: "raste mein patta aa raha hai") ----------------
// A plate lists STAGE.clear = { walkway: pathFn, door: pathFn, ghat: pathFn, ... } (places people walk/enter/step).
// The plate calls o.mark('<zone>') right after that zone is painted, and o.mark('end') before global light/vignette/fireflies.
// Anything painted INSIDE a zone after its mark (a leaf, stem, plant, prop) = obstruction -> "QC FAIL". Draw order does the work,
// so this catches every future plate without hand-written rules.
export function clearZoneQC(drawFn, stage, { ppu = 40, tol = 0.012, opts = {} } = {}) {
  const W = 16 * ppu, H = 9 * ppu, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(ppu, 0, 0, ppu, 0, 0); return g; };
  const g = mk(), snaps = {}, out = [], zones = stage.clear || {};
  if (!Object.keys(zones).length) return ['QC FAIL: plate STAGE has no clear zones (walkway/door/steps) - add STAGE.clear + o.mark() calls'];
  const masks = {}; for (const [n, f] of Object.entries(zones)) { const m = mk(); m.beginPath(); f(m); m.fillStyle = '#fff'; m.fill(); masks[n] = m.getImageData(0, 0, W, H).data; }
  const done = new Set();
  drawFn(g, { ...opts, mark: name => {
    if (name !== 'end') { if (zones[name]) snaps[name] = g.getImageData(0, 0, W, H).data; return; }
    const now = g.getImageData(0, 0, W, H).data;
    for (const [n, snap] of Object.entries(snaps)) { const m = masks[n]; let tot = 0, bad = 0, x0 = W, y0 = H, x1 = 0, y1 = 0;
      for (let i = 0; i < m.length; i += 4) { if (m[i + 3] < 200) continue; tot++;
        if (Math.abs(now[i] - snap[i]) + Math.abs(now[i + 1] - snap[i + 1]) + Math.abs(now[i + 2] - snap[i + 2]) > 45) { bad++; const px = (i / 4) % W, py = Math.floor(i / 4 / W); x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); } }
      const f = bad / Math.max(1, tot); done.add(n);
      if (f > tol) out.push(`QC FAIL: something is lying on the ${n} (${(f * 100).toFixed(1)}% covered, around x ${(x0 / ppu).toFixed(1)}-${(x1 / ppu).toFixed(1)}, y ${(y0 / ppu).toFixed(1)}-${(y1 / ppu).toFixed(1)}) - move it off`); }
  } });
  for (const n of Object.keys(zones)) if (!done.has(n)) out.push(`QC FAIL: plate never called mark('${n}') / mark('end') - keep-clear check could not run`);
  return out;
}
