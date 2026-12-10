// one-off helper: finds face-kit values for the OLD casts so every character differs from every other in >= 4 of 9 features
import { CAST, faceDNA, dnaDiff, faceQC } from './bust.js';
const FACE = ['oval', 'round', 'square', 'heart', 'diamond', 'long'], EYE = ['almond', 'round', 'narrow', 'hooded', 'droopy', 'upturned'], NOSE = ['straight', 'broad', 'hook', 'button', 'sharp', 'bulb'],
  BROW = ['soft', 'arched', 'straight', 'angled', 'thick', 'thin', 'bushy'], LIP = ['medium', 'full', 'thin', 'wide', 'small'];
const keys = ['tara', 'aama', 'sunanda', 'bhuvan', 'dhan', 'pooja', 'kamla', 'gauri', 'dadi', 'maa', 'meena', 'raju', 'vikram', 'mohan', 'bansi', 'ramu', 'chhotu', 'bittu', 'bhola', 'munni'].filter(k => CAST[k]);
const marksFor = c => c.old || c.age ? [['folds'], ['bags'], ['folds', 'mole:-0.2:1.55'], ['bags', 'mole:0.22:1.7'], ['cheekbones', 'folds']] : c.child ? [['freckles'], ['dimple'], ['mole:0.2:1.6'], ['chinCleft']] : [['dimple'], ['mole:-0.22:1.62'], ['cheekbones'], ['chinCleft'], ['mole:0.25:1.4'], ['cheekbones', 'mole:-0.2:1.7']];
let R = 12345; const rnd = n => { R = (R * 16807) % 2147483647; return R % n; };
const res = {}; // values now live in bust.js OLD_FACES; this page only re-checks them
console.log('FACES=' + JSON.stringify(res));
const r = faceQC(keys); console.log(r.length ? r.join('\n') : 'FACE QC ALL: ok');
window.INFO = { duration: 1 }; window.renderAt = () => {}; window.READY = true;
