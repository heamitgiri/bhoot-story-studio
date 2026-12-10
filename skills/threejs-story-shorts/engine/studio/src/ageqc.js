// AGE QC (user review, 8 Dec 2026: Chamki "8 saal" read as a grown girl - long face, freckle dots, chin + neck creases).
// Machine half of the age-read gate: a CHILD (BUILD_H <= 0.8, or CAST[k].child) must use a child face kit.
// The eye half (zoom the close-up and ask "does this read as N years?") stays in character-design step 9.
import { CAST } from './bust.js';
import { BUILD_H } from './stage.js';
const CHILD_FACES = ['round', 'heart', 'oval'];
const ADULT_MARKS = ['folds', 'bags', 'cheekbones', 'chinCleft', 'doubleChin', 'freckles', 'scar'];
export const isChild = k => !!CAST[k]?.child || (BUILD_H[k] ?? 1) <= 0.8;
export function ageQC(keys) {
  const out = [];
  for (const k of keys) {
    const c = CAST[k]; if (!c) { out.push(`QC FAIL: AGE: ${k} not in CAST`); continue; }
    if (BUILD_H[k] == null) out.push(`QC FAIL: AGE: ${k} has no BUILD_H entry (a child would be drawn adult-size)`);
    if (!isChild(k)) continue;
    if (c.face && !CHILD_FACES.includes(c.face)) out.push(`QC FAIL: AGE: child ${k} has an adult face shape '${c.face}' - use round / heart / oval`);
    const bad = (c.marks || []).map(m => String(m).split(':')[0]).filter(m => ADULT_MARKS.includes(m));
    if (bad.length) out.push(`QC FAIL: AGE: child ${k} has adult marks ${bad.join(', ')} - a child gets a dimple, a mole or a gap tooth instead`);
    if ((c.eyeS ?? 1) < 1.08) out.push(`QC FAIL: AGE: child ${k} eyes too small (eyeS ${c.eyeS ?? 1}, need >= 1.08)`);
    if ((c.jaw ?? 0.9) > 0.95) out.push(`QC FAIL: AGE: child ${k} jaw too strong (jaw ${c.jaw}, need <= 0.95)`);
  }
  if (!out.length) console.log('AGE QC: ok (' + keys.join(', ') + ')');
  return out;
}
