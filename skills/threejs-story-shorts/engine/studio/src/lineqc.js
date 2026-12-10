// LINE / JUNCTION QC GATE (4v + 4z-g, user 8 Dec 2026: disconnected lines across front & 3/4, floating cheek/neck/ear/choker joins).
// Probes every character in both front ('neutral') and 3/4 ('neutral+qright'):
//   1. Detached 3/4 ear gap (air pixels between ear and head contour)
//   2. Protruding galoband / neck choker extending beyond neck silhouette
//   3. Horizontal seam line slicing across open V/round neck collars (e.g. kurta)
//   4. Floating facial/neck skinDeep lines (>= 14px span) that never touch an outline, nostril wing, mouth corner, hairline, or collar (4v)
// Failures print "QC FAIL: LINE:" so render.mjs exits 3.
import { CAST, drawBustLayer } from './bust.js';
import { drawFigure, FW, FH, CHILD_D } from './figure.js';
import { K } from './bust.js';
import { faceActExpr } from './motion.js';

const PPU = 200, W = Math.round(3.0 * PPU), H = Math.round(3.7 * PPU);
const mkCv = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true }); g.scale(PPU, PPU); return [cv, g]; };
const isSkin = (d, i) => d[i + 3] > 200 && d[i] > 215 && d[i + 2] > 215 && d[i + 1] < 45;
const isMarkG = (d, i) => d[i + 3] > 160 && d[i + 1] > 175 && d[i] < 90 && d[i + 2] < 90;

function checkEarGap(k, c) {
  if (c.headCloth || (c.hair && /odhni|bun/.test(c.hair))) return [];
  const [cv, g] = mkCv();
  drawBustLayer(g, { ...c, earrings: false, studs: false, nath: false, bigTikka: false, tikka: false, glasses: false }, 'neutral+qright');
  const d = g.getImageData(0, 0, W, H).data;
  const x0 = Math.round(0.62 * PPU), x1 = Math.round(1.38 * PPU);
  let gapRows = 0;
  for (let y = Math.round(1.16 * PPU); y <= Math.round(1.44 * PPU); y++) {
    let st = 0, air = 0; // 0: start air, 1: hit ear opaque, 2: hit air after ear
    for (let x = x0; x <= x1; x++) {
      const a = d[(y * W + x) * 4 + 3];
      if (st === 0 && a > 180) st = 1;
      else if (st === 1 && a < 25) { st = 2; air = 1; }
      else if (st === 2) { if (a < 25) air++; else if (a > 180 && air >= 2) { gapRows++; break; } else if (a > 180) break; }
    }
  }
  return gapRows >= 3 ? [`QC FAIL: LINE: ${k} (neutral+qright) - detached ear in 3/4 (${gapRows} rows have air gap to head contour)`] : [];
}

function checkGaloband(k, c) {
  if (!c.galoband) return [];
  const bad = [];
  for (const ex of ['neutral', 'neutral+qright']) {
    const base = { ...c, hair: undefined, headCloth: undefined, back: undefined, front0: undefined, hairFront: undefined, veil: false, ghost: false, earrings: false, studs: false, nath: false, bigTikka: false, clothes: () => {} };
    const [cvA, gA] = mkCv(); drawBustLayer(gA, { ...base, galoband: undefined, skin: '#ff00ff', skinShade: '#ff00ff' }, ex);
    const [cvB, gB] = mkCv(); drawBustLayer(gB, { ...base, galoband: '#00ff00', goldJ: '#00ff00', skin: '#ff00ff', skinShade: '#ff00ff' }, ex);
    const dA = gA.getImageData(0, 0, W, H).data, dB = gB.getImageData(0, 0, W, H).data;
    let outPx = 0;
    for (let y = Math.round(2.12 * PPU); y <= Math.round(2.30 * PPU); y++) {
      let minA = W, maxA = 0, minG = W, maxG = 0;
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        if (dA[i + 3] > 180) { if (x < minA) minA = x; if (x > maxA) maxA = x; }
        if (isMarkG(dB, i)) { if (x < minG) minG = x; if (x > maxG) maxG = x; }
      }
      if (minG < W && minA < W && (minG < minA - 3 || maxG > maxA + 3)) outPx++;
    }
    if (outPx >= 2) bad.push(`QC FAIL: LINE: ${k} (${ex}) - galoband extends past neck edges (${outPx} rows)`);
  }
  return bad;
}

function checkOpenNeckSeam(k, c) {
  const bad = [];
  for (const ex of ['neutral', 'neutral+qright']) {
    const q = ex.includes('q');
    const probe = { ...c, back: undefined, front0: undefined, hair: undefined, headCloth: undefined, hairFront: undefined, veil: false, ghost: false, faceFx: undefined, beard: undefined, mustache: undefined, stubble: false, thread: false, galoband: undefined, necklace: false, haar: false, mangalsutra: false, skin: '#ff00ff', skinShade: '#ff00ff', blush: 'rgba(0,0,0,0)', hatch: 'rgba(0,0,0,0)' };
    const [cv, g] = mkCv(); drawBustLayer(g, probe, ex);
    const d = g.getImageData(0, 0, W, H).data;
    const x0 = Math.round((q ? 1.50 : 1.44) * PPU), x1 = Math.round((q ? 1.66 : 1.56) * PPU);
    let skinTop = false, skinBot = false;
    for (let x = x0; x <= x1; x++) {
      if (isSkin(d, (Math.round(2.21 * PPU) * W + x) * 4)) skinTop = true;
      if (isSkin(d, (Math.round(2.41 * PPU) * W + x) * 4)) skinBot = true;
    }
    if (!skinTop || !skinBot) continue; // closed high collar (e.g. sherwani)
    for (let y = Math.round(2.25 * PPU); y <= Math.round(2.35 * PPU); y++) {
      let dark = 0;
      for (let x = x0; x <= x1; x++) {
        const i = (y * W + x) * 4;
        if (d[i + 3] > 200 && d[i] < 65 && d[i + 1] < 65 && d[i + 2] < 65) dark++;
      }
      if (dark >= (x1 - x0) * 0.78) { bad.push(`QC FAIL: LINE: ${k} (${ex}) - horizontal seam slicing open neck/collar at y=${(y / PPU).toFixed(2)}`); break; }
    }
  }
  return bad;
}

function checkFloatingSkinLines(k, c) {
  const bad = [];
  for (const ex of ['neutral', 'neutral+qright']) {
    const q = ex.includes('q');
    const cleanMarks = (c.marks || []).filter(m => !String(m).startsWith('mole') && m !== 'freckles');
    const probe = { ...c, marks: cleanMarks, skin: '#ff00ff', skinShade: '#ff00ff', skinDeep: '#00ff00', blush: 'rgba(0,0,0,0)', hatch: 'rgba(0,0,0,0)', stubble: false, mustache: undefined, beard: undefined };
    const [cv, g] = mkCv(); drawBustLayer(g, probe, ex);
    const d = g.getImageData(0, 0, W, H).data;
    const seen = new Uint8Array(W * H);
    const yMin = Math.round(0.70 * PPU), yMax = Math.round(2.65 * PPU);
    for (let y0 = yMin; y0 <= yMax; y0++) {
      for (let x0 = Math.round(0.85 * PPU); x0 <= Math.round(2.15 * PPU); x0++) {
        const p0 = y0 * W + x0;
        if (seen[p0] || !isMarkG(d, p0 * 4)) continue;
        const queue = [p0]; seen[p0] = 1;
        let minX = x0, maxX = x0, minY = y0, maxY = y0, count = 0, attached = false;
        while (queue.length) {
          const p = queue.pop(), cx = p % W, cy = (p / W) | 0;
          count++;
          if (cx < minX) minX = cx; if (cx > maxX) maxX = cx;
          if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
          for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
            if (!dx && !dy) continue;
            const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
            const np = ny * W + nx, ni = np * 4;
            if (isMarkG(d, ni)) { if (!seen[np] && Math.abs(dx) <= 1 && Math.abs(dy) <= 1) { seen[np] = 1; queue.push(np); } }
            else if (!isSkin(d, ni)) attached = true; // touched outline, lip, nostril, collar, hair, or other feature
          }
        }
        const span = Math.max(maxX - minX, maxY - minY);
        const midX = (minX + maxX) * 0.5 / PPU, midY = (minY + maxY) * 0.5 / PPU;
        // allow intentional tight philtrum dashes above upper lip and attached lower-lid bags just beneath the eye
        const inPhiltrum = Math.abs(midX - (q ? 1.67 : 1.50)) < 0.10 && midY >= 1.62 && midY <= 1.80 && span <= 22;
        const inUnderEye = midY >= 1.32 && midY <= 1.48 && (maxY - minY) <= 18;
        if (!attached && (span >= 14 || count >= 20) && !inPhiltrum && !inUnderEye) {
          bad.push(`QC FAIL: LINE: ${k} (${ex}) - floating unattached skin line around (${midX.toFixed(2)}, ${midY.toFixed(2)}), span=${span}px (4v)`);
        }
      }
    }
  }
  return bad;
}

export function sheetQC(views) {
  const bad = views.filter(([v]) => String(v).startsWith('qback')).map(([v]) => `QC FAIL: TURNAROUND: '${v}' (3/4 BACK) must NOT appear on character sheets (Rule 4z-g)`);
  for (const b of bad) console.log(b);
  return bad;
}

function probeFigureComps(c, v, pose, S = 110) {
  const BW = Math.round(FW * S), BH = Math.round(FH * S);
  const cv = document.createElement('canvas'); cv.width = BW; cv.height = BH;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.scale(S, S);
  drawFigure(g, c, v, 'neutral', pose);
  const d = g.getImageData(0, 0, BW, BH).data;
  const seen = new Uint8Array(BW * BH), comps = [];
  let lowPx = -1, topPx = BH;
  for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
    const p0 = y * BW + x;
    if (d[p0 * 4 + 3] >= 140) { if (y < topPx) topPx = y; if (y > lowPx) lowPx = y; }
    if (seen[p0] || d[p0 * 4 + 3] < 140) continue;
    const q = [p0]; seen[p0] = 1;
    let cnt = 0, minY = y, maxY = y;
    while (q.length) {
      const p = q.pop(), cx = p % BW, cy = (p / BW) | 0;
      cnt++; if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || nx >= BW || ny < 0 || ny >= BH) continue;
        const np = ny * BW + nx;
        if (!seen[np] && d[np * 4 + 3] >= 140) { seen[np] = 1; q.push(np); }
      }
    }
    if (cnt >= 18) comps.push({ cnt, minY: minY / S, maxY: maxY / S });
  }
  comps.sort((a, b) => b.cnt - a.cnt);
  return { comps, topY: topPx / S, lowY: lowPx / S };
}

function checkBodyConnected(k, c) { // detects floating feet/ankles/hands/arms across front, 3/4, back & bent-arm poses
  const bad = [];
  for (const [v, pose] of [['front', null], ['qright', null], ['back', null], ['qright', { arm: { sh: -0.05, el: 1.35, hand: 'pinch', w: 1 } }]]) {
    const { comps } = probeFigureComps(c, v, pose);
    const err = comps.slice(1).find(cp => cp.maxY > 2.2);
    if (err) {
      bad.push(`QC FAIL: BODY: ${k} (${v}${pose ? '+bentArm' : ''}: floating disconnected body/foot/arm island (${err.cnt}px around y=${err.minY.toFixed(2)}..${err.maxY.toFixed(2)}))`);
      break;
    }
  }
  return bad;
}

function checkAnkleCutAndSleeve(k, c) { // detects horizontal cut lines slicing across ankle/instep & 3/4 bare-sleeve mismatches
  if (c.ghost) return [];
  const S = 110, BW = Math.round(FW * S), BH = Math.round(FH * S);
  const bad = [];
  const y0 = Math.round(10.62 * S), y1 = Math.round(11.02 * S);
  for (const v of ['front', 'qright']) {
    const cv = document.createElement('canvas'); cv.width = BW; cv.height = BH;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.scale(S, S);
    drawFigure(g, { ...c, skin: '#ff00ff', skinShade: '#ff00ff', skinDeep: '#00ff00' }, v, 'neutral');
    const d = g.getImageData(0, 0, BW, BH).data;
    // Scan ankle-to-instep band for a dark ink chord enclosed by skin on left & right (or slicing all way across skin col)
    for (let y = y0; y <= y1; y++) {
      let pinkLeft = 0, runInk = 0, maxSpan = 0;
      for (let x = 0; x < BW; x++) {
        const i = (y * BW + x) * 4;
        if (d[i + 3] < 120) { pinkLeft = 0; runInk = 0; continue; }
        const pink = isSkin(d, i);
        const ink = d[i] < 65 && d[i + 1] < 65 && d[i + 2] < 65;
        if (pink) {
          if (runInk > maxSpan && pinkLeft > 0) maxSpan = runInk;
          pinkLeft = 1; runInk = 0;
        } else if (pinkLeft && ink) { runInk++; }
        else { pinkLeft = 0; runInk = 0; }
      }
      if (maxSpan >= (c.child ? 12 : 14)) {
        bad.push(`QC FAIL: BODY: ${k} (${v}) - horizontal ink cut slicing ankle/instep at y=${(y / S).toFixed(2)} (stacked-circle seam)`);
        break;
      }
    }
    // Check 3/4 sleeve consistency: Garhwali/salwar full-sleeve upper arm must not turn bare pink skin in qright
    if (v === 'qright' && !c.child && (c.drape === 'garhwali' || c.hair === 'bob')) {
      let pinkArm = 0, totArm = 0;
      for (let y = Math.round(3.0 * S); y <= Math.round(3.5 * S); y++) {
        for (let x = Math.round(1.12 * S); x <= Math.round(1.36 * S); x++) {
          const i = (y * BW + x) * 4;
          if (d[i + 3] > 180) { totArm++; if (isSkin(d, i)) pinkArm++; }
        }
      }
      if (totArm > 10 && pinkArm > totArm * 0.5) bad.push(`QC FAIL: BODY: ${k} (qright) - full-sleeve character showing bare skin upper arm`);
    }
  }
  return bad;
}

function checkHeadNeck34(k, c) { // 3/4 head-to-neck alignment: front throat must stay behind chin tip and neck centered under skull
  if (c.veil || c.ghost || c.headCloth) return [];
  const [cv, g] = mkCv();
  const base = { ...c, skin: '#ff00ff', skinShade: '#ff00ff', blush: 'rgba(0,0,0,0)', veil: false, ghost: false, beard: null, mustache: null, clothes: () => {} };
  drawBustLayer(g, base, 'neutral+qright');
  const d = g.getImageData(0, 0, W, H).data;
  const spanAt = yPx => {
    let minX = W, maxX = -1;
    for (let x = Math.round(0.75 * PPU); x <= Math.round(2.25 * PPU); x++) {
      if (isSkin(d, (yPx * W + x) * 4)) { if (x < minX) minX = x; if (x > maxX) maxX = x; }
    }
    return maxX >= minX ? [minX / PPU, maxX / PPU] : null;
  };
  let chinRight = -1;
  for (let y = Math.round(1.96 * PPU); y <= Math.round(2.16 * PPU); y++) {
    const s = spanAt(y);
    if (s && s[1] > chinRight) chinRight = s[1];
  }
  const headSpan = spanAt(Math.round(1.42 * PPU));
  const neckSpan = spanAt(Math.round((c.child ? 2.15 : 2.22) * PPU));
  if (chinRight < 0 || !headSpan || !neckSpan) return [];
  const headMid = (headSpan[0] + headSpan[1]) / 2, neckMid = (neckSpan[0] + neckSpan[1]) / 2;
  const bad = [];
  if (neckSpan[1] > chinRight + 0.015) bad.push(`QC FAIL: BODY: ${k} (qright) - 3/4 front neck (${neckSpan[1].toFixed(2)}) protrudes ahead of chin (${chinRight.toFixed(2)})`);
  if (Math.abs(neckMid - headMid) > 0.14) bad.push(`QC FAIL: BODY: ${k} (qright) - 3/4 neck center (${neckMid.toFixed(2)}) misaligned from head center (${headMid.toFixed(2)})`);
  return bad;
}

export function bodyQC(keys) {
  const bad = [];
  for (const k of keys) {
    const c = CAST[k]; if (!c) continue;
    bad.push(...checkBodyConnected(k, c), ...checkAnkleCutAndSleeve(k, c), ...checkHeadNeck34(k, c));
  }
  for (const b of bad) console.log(b);
  if (!bad.length) console.log(`BODY QC: ok (${keys.join(', ')})`);
  return bad;
}

export function lineQC(keys, { skipBody = false } = {}) {
  const bad = [];
  for (const k of keys) {
    const c = CAST[k]; if (!c) { bad.push(`QC FAIL: LINE: ${k} not in CAST`); continue; }
    bad.push(...checkEarGap(k, c), ...checkGaloband(k, c), ...checkOpenNeckSeam(k, c), ...checkFloatingSkinLines(k, c));
  }
  for (const b of bad) console.log(b);
  if (!bad.length) console.log(`LINE QC: ok (${keys.join(', ')})`);
  if (!skipBody) bad.push(...bodyQC(keys));
  return bad;
}

// Multi-Posture Rig QC Gate (sit, sitGround, kneel, leanBack, peek + two-hand poses): verifies zero detached limb/foot islands & exact floor contact at 11.20.
export function postureQC(keys, postures = ['leanBack', 'sit', 'sitGround', 'kneel', 'peek']) {
  const bad = [];
  for (const k of keys) {
    const c = CAST[k]; if (!c) continue;
    for (const p of postures) {
      const { comps, lowY } = probeFigureComps(c, 'qright', { posture: p }, 90);
      const err = comps.slice(1).find(cp => cp.maxY > 2.4);
      if (err) bad.push(`QC FAIL: POSTURE: ${k} (${p}) - detached island (${err.cnt}px at y=${err.minY.toFixed(2)}..${err.maxY.toFixed(2)})`);
      if (Math.abs(lowY - 11.20) > 0.22) bad.push(`QC FAIL: POSTURE: ${k} (${p}) - floating/sunk floor contact (lowY=${lowY.toFixed(2)}, expected ~11.20)`);
    }
  }
  for (const b of bad) console.log(b);
  if (!bad.length) console.log(`POSTURE QC: ok (${keys.join(', ')})`);
  return bad;
}

// Story Action & Prop Continuity Gate (rule 4z-l): verifies every script/caption prop-exchange line has an active rendered prop/handoff beat with zero double-prop overlap or vanish gap.
const PROP_ACTION_RX = /\b(?:(?:ye|yeh)\s+lo|lo\s+(?:ye|yeh)|de\s+do|dijiye|le\s+lo|pakd[eo]|uthao|thamo|thoda\s+\w+\s+doge)\b/i;
const HYPO_FRAME_RX = /\b(?:agar|koi\s+\w+\s+maange|kabhi\s+(?:mat|na)|mat\s+\w+na)\b/i;

export function propQC(caps = [], beats = [], { padBefore = 0.5, padAfter = 1.8 } = {}) {
  const bad = [];
  for (const c of caps) {
    const txt = (c.text || '').replace(/\*/g, '').trim();
    if (!txt || HYPO_FRAME_RX.test(txt)) continue;
    if (PROP_ACTION_RX.test(txt) || c.requireProp) {
      const want = c.requireProp || null;
      const hit = beats.find(b => b && b.prop && (!want || b.prop === want) && b.t1 >= c.t0 - padBefore && b.t0 <= c.t1 + padAfter);
      if (!hit) bad.push(`QC FAIL: PROP: "${txt}" (${c.t0.toFixed(2)}-${c.t1.toFixed(2)}s) has no active prop/handoff beat`);
    }
  }
  const byProp = new Map();
  for (const b of beats) {
    if (!b || !b.prop) continue;
    if (!(b.t1 > b.t0)) { bad.push(`QC FAIL: PROP: ${b.prop} (${b.holder}) invalid span ${b.t0}->${b.t1}`); continue; }
    if (!byProp.has(b.prop)) byProp.set(b.prop, []);
    byProp.get(b.prop).push(b);
  }
  for (const [prop, list] of byProp) {
    const sorted = [...list].sort((a, b) => a.t0 - b.t0);
    for (let i = 1; i < sorted.length; i++) {
      const p = sorted[i - 1], n = sorted[i];
      if (p.holder !== n.holder) {
        if (n.t0 < p.t1 - 0.02) bad.push(`QC FAIL: PROP: ${prop} held simultaneously by ${p.holder} and ${n.holder} at ${n.t0.toFixed(2)}s`);
        if (n.t0 - p.t1 > 0.15) bad.push(`QC FAIL: PROP: ${prop} vanishes between ${p.holder} (${p.t1.toFixed(2)}s) and ${n.holder} (${n.t0.toFixed(2)}s)`);
      }
    }
  }
  for (const b of bad) console.log(b);
  const props = [...byProp.keys()];
  if (!bad.length) console.log(`PROP QC: ok (${props.length ? props.join(', ') : 'none'})`);
  return bad;
}

// Male & All-Cast Lip-Sync Visibility Gate (rule 4z-u): verifies talking expressions open the mouth cavity & teeth clearly (even with mustache + sassy/smug react).
export function lipQC(keys) {
  const bad = [];
  for (const react of ['sassy', 'smug', 'amused', 'eerie', 'doubt']) {
    const res = faceActExpr('smile', { talking: 0.68, react, t: 1.25, seed: 3 });
    const tail = res.split('+').pop();
    if (!/^(A|E|O|U|FV|talk|sad_open|open)$/.test(tail)) {
      bad.push(`QC FAIL: LIP: faceActExpr('smile', {talking:0.68, react:'${react}'}) resolved to '${res}' instead of open phoneme`);
    }
  }
  const mouthOpenScore = (c, expr) => {
    const [cv, g] = mkCv();
    drawBustLayer(g, { ...c, beard: false }, expr);
    const d = g.getImageData(0, 0, W, H).data;
    const x0 = Math.round(1.08 * PPU), x1 = Math.round(1.92 * PPU), y0 = Math.round(1.66 * PPU), y1 = Math.round(2.04 * PPU);
    let px = 0;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const i = (y * W + x) * 4;
        if (d[i + 3] < 200) continue;
        const r = d[i], gr = d[i + 1], b = d[i + 2];
        const isCavity = r < 72 && gr < 34 && b < 32; // dark oral cavity (#2a0e0c / #3a1210, excludes hair/mustache grey!)
        const isTeeth = r > 225 && gr > 215 && b > 205;
        if (isCavity || isTeeth) px++;
      }
    }
    return px;
  };
  for (const k of keys) {
    const c = CAST[k]; if (!c) continue;
    const basePx = mouthOpenScore(c, 'neutral');
    const aPx = mouthOpenScore(c, 'neutral+A');
    const oPx = mouthOpenScore(c, 'neutral+O');
    if (aPx - basePx < 65) bad.push(`QC FAIL: LIP: ${k} mouth (+A) barely opens (${aPx - basePx}px over closed) — mustache/lip occlusion?`);
    if (oPx - basePx < 35) bad.push(`QC FAIL: LIP: ${k} mouth (+O) barely opens (${oPx - basePx}px over closed)`);
  }
  for (const b of bad) console.log(b);
  if (!bad.length) console.log(`LIP QC: ok (${keys.join(', ')})`);
  return bad;
}

// Physical Spinning-Wheel Cart / Cycle QC Gate (rule 4z-u): rejects baked static wheels and verifies rotation matches horizontal movement.
export function wheelQC(crowdObj, tSamples = [0.2, 1.4]) {
  const bad = [];
  const carts = crowdObj?.carts || [];
  if (!carts.length) { console.log('WHEEL QC: ok (no rolling carts)'); return bad; }
  carts.forEach((cart, ci) => {
    if (!cart.wMeshes || !cart.wMeshes.length) {
      bad.push(`QC FAIL: WHEEL: cart #${ci} has 0 dynamic wheel meshes (static baked wheels forbidden)`);
      return;
    }
    const snaps = tSamples.map(t => {
      crowdObj.update(t, true);
      return { t, x: cart.owner.a.x(t), r0: cart.wMeshes[0].wm.rotation.z };
    });
    let moved = false, spun = false;
    for (let i = 1; i < snaps.length; i++) {
      if (Math.abs(snaps[i].x - snaps[i - 1].x) > 0.20) {
        moved = true;
        if (Math.abs(snaps[i].r0 - snaps[i - 1].r0) > 0.08) spun = true;
      }
    }
    if (moved && !spun) bad.push(`QC FAIL: WHEEL: cart #${ci} wheels frozen while owner moved`);
  });
  for (const b of bad) console.log(b);
  if (!bad.length) console.log(`WHEEL QC: ok (${carts.length} rolling prop(s))`);
  return bad;
}

// Reference-Matched Environment Surface & Prop Richness QC Gate (rule 4z-u)
export function envRichnessQC(drawFn, { time = 'din', name = 'env', minDetailRatio = 0.008 } = {}) {
  const EW = 960, EH = 540, cv = document.createElement('canvas');
  cv.width = EW; cv.height = EH;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.save(); g.scale(EW / 16, EH / 9); drawFn(g, { time }); g.restore();
  const d = g.getImageData(0, 0, EW, EH).data;
  const y0 = Math.round(EH * 0.45), y1 = Math.round(EH * 0.94);
  let detailPx = 0, total = (y1 - y0) * (EW - 2);
  for (let y = y0; y < y1; y++) {
    for (let x = 1; x < EW - 1; x++) {
      const i = (y * EW + x) * 4, j = (y * EW + x - 1) * 4, k = ((y - 1) * EW + x) * 4;
      const diff = Math.abs(d[i] - d[j]) + Math.abs(d[i + 1] - d[j + 1]) + Math.abs(d[i] - d[k]) + Math.abs(d[i + 1] - d[k + 1]);
      if (diff > 48) detailPx++;
    }
  }
  const ratio = detailPx / total;
  const bad = ratio < minDetailRatio ? [`QC FAIL: ENV: ${name} (${time}) lacks lived-in surface/prop detail (${(ratio * 100).toFixed(2)}% < ${(minDetailRatio * 100).toFixed(2)}%)`] : [];
  for (const b of bad) console.log(b);
  if (!bad.length) console.log(`ENV RICHNESS QC (${name}/${time}): ok (${(ratio * 100).toFixed(2)}%)`);
  return bad;
}
