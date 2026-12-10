// environment approval sheets: main plate (with locked cast for scale) + variant thumbnails of the same place.
// ?full=1 renders every plate full-frame with no labels (for zoom QC).
import * as THREE from 'three';
import { CAST } from './bust.js';
import { drawFigure, FW, FH } from './figure.js';
import { canvasTex, plane } from './lib.js';
import { ENV, sepia } from './sets.js';
const W = window.innerWidth, H = window.innerHeight, FULL = location.search.includes('full');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);
const FOOT = 11.25;
// plate = [env, opts, sepia?]; people = [cast, view, expr, x, footY, height]
const SHEETS = [
  { title: 'JAGAH 1: Meena ka kamra (raat, lalten)', main: ['kamra', { light: 'lalten' }], people: [['maa', 'front', 'worry', 3.9, 8.25, 4.6], ['meena', 'front', 'worry', 5.35, 8.45, 4.6], ['chhotu', 'front', 'scared', 6.45, 8.5, 4.6]],
    vars: [[['kamra', { light: 'bulb' }], '11 baje se pehle: bulb jal raha']], note: 'ghadi 10:59 | darwaze ke neeche daraar | aala mein diya | charpai, trunk, matka | stool par lalten + kitaabein' },
  { title: 'JAGAH 1b: Darwaza (andar se, close)', main: ['darwaza', { under: 'fingers' }], people: [],
    vars: [[['darwaza', { under: 'feet' }], 'pehli raat: daraar mein pair ki parchhai'], [['darwaza', { under: 'none' }], 'khaali (sirf chaandni ki lakeer)']], note: 'daraar ke neeche se lambi kaali ungliyan (Part 2 ka ant) | kunda + sankal | nimbu-mirchi | lalten farsh par' },
  { title: 'JAGAH 2: Ghar ka aangan + bahar ka darwaza (din)', main: ['aangan', { time: 'day' }], people: [['dadi', 'front', 'warn', 6.5, 7.75, 4.4], ['meena', 'front', 'smile', 4.6, 7.85, 4.4], ['chhotu', 'front', 'beam', 10.2, 7.95, 4.4]],
    vars: [[['aangan', { time: 'night' }], 'raat: tulsi ka diya, baaki andhera']], note: 'osara (khaprail chhat, do khambe) | chulha + uple | tulsi chaura | kanche ka gol | adha khula darwaza, bahar gali mein kuan' },
  { title: 'JAGAH 3: Gaon ki gali + transformer ka khamba (raat)', main: ['gali', { time: 'night' }], people: [['bansi', 'front', 'smile', 11.6, 8.5, 4.7], ['meena', 'front', 'worry', 8.9, 7.4, 3.5]],
    vars: [[['gali', { time: 'dark' }], '11 baje ke baad: bijli gayi'], [['gali', { time: 'dusk' }], 'shaam']], note: 'kachche ghar dono taraf | transformer do khambon par (danger board) | ek bulb wala khamba | taaron ka jaal | nali, gaddha, so-ta kutta, cycle' },
  { title: 'JAGAH 4: Purana band mandir (shaam)', main: ['mandir', { diya: false }], people: [['meena', 'front', 'fear', 11.0, 8.6, 4.5], ['bansi', 'front', 'shock', 13.0, 8.55, 4.7]],
    vars: [[['mandir', { diya: true }], 'finale: akhand diya jal gaya']], note: 'deewar par purani painting (andhere wala, kai munh) + likha hua niyam | bujha akhand diya | kapde se dhaki murti | jaale, ghante | khule darwaze se shaam ki roshni' },
  { title: 'JAGAH 5: Kesarpur (din ka wide, establishing)', main: ['gaon', { time: 'day' }], people: [],
    vars: [[['gaon', { time: 'dusk' }], 'shaam: ghar-ghar bulb jalte hain']], note: 'sarson + gehun ke khet | pagdandi gaon tak | bada bargad (chabutra, laal dhaaga) | mandir ka shikhar | 11kV line khambon se transformer tak' },
  { title: 'JAGAH 5b: Flashback 1995 (sepia): pehli baar bijli aayi', main: ['gaon', { time: 'y1995' }, true], people: [],
    vars: [[['mandir', { diya: true }, true], '1995 se pehle: mandir ka diya kabhi nahi bujhta tha']], note: 'naye khambe jhandiyon ke saath | pehla bulb jala, gaon wale khush | purani film jaisi kharonch aur grain' },
];
const plate = ([env, o, sep], ppu) => canvasTex(16, 9, ppu, g => { ENV[env](g, o); if (sep) sepia(g); });
const label = (txt, size, w, col = '#f4ead8', align = 'center') => plane(canvasTex(w, 0.5, 160, g => { g.fillStyle = col; let fz = size; g.font = `bold ${fz}px sans-serif`; while (g.measureText(txt).width > w - 0.15 && fz > 0.05) { fz *= 0.95; g.font = `bold ${fz}px sans-serif`; } g.textAlign = align; g.textBaseline = 'middle'; g.fillText(txt, align === 'left' ? 0.05 : w / 2, 0.27); }), w, 0.5, align === 'left' ? 0 : w / 2, 0.25);
function mainGroup(sh, ppu) { // 16 x 9 group centred at origin
  const grp = new THREE.Group(); const sep = sh.main[2];
  const bg = plane(plate(sh.main, ppu), 16, 9, 8, 4.5); grp.add(bg);
  sh.people.forEach(([k, view, expr, x, fy, h], i) => { const sc = h / FOOT;
    const shd = plane(canvasTex(2, 0.4, 100, g => { const gr = g.createRadialGradient(1, 0.2, 0, 1, 0.2, 1); gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.setTransform(100, 0, 0, 20, 0, 0); g.beginPath(); g.arc(1, 1, 1, 0, Math.PI * 2); g.fillStyle = gr; g.fill(); }), 2, 0.4, 1, 0.2);
    shd.scale.setScalar(h * 0.3); shd.position.set(x - 8, 4.5 - fy, 0.1 + i * 0.01); grp.add(shd);
    const p = plane(canvasTex(FW, FH, 220, g => { drawFigure(g, CAST[k], view, expr); if (sep) sepia(g); }), FW, FH, FW / 2, 0); p.scale.setScalar(sc); p.position.set(x - 8, 4.5 - fy + FOOT * sc, 0.2 + i * 0.01); grp.add(p); });
  return grp;
}
const scenes = [];
if (FULL) {
  for (const sh of SHEETS) { const s = new THREE.Scene(); s.add(mainGroup(sh, 240)); scenes.push(s);
    for (const [pl] of sh.vars) { const s2 = new THREE.Scene(); s2.add(plane(plate(pl, 240), 16, 9, 8, 4.5)); scenes.push(s2); } }
} else {
  for (const sh of SHEETS) {
    const s = new THREE.Scene(); s.background = new THREE.Color('#2a201c');
    const m = mainGroup(sh, 200); const k = 0.75; m.scale.setScalar(k); m.position.set(-7.8 + 8 * k, 3.6 - 4.5 * k, 0); s.add(m);
    sh.vars.forEach(([pl, lab], i) => { const vk = 3.55 / 16, y = 3.6 - i * 2.5; const v = plane(plate(pl, 90), 16, 9, 8, 4.5); v.scale.setScalar(vk); v.position.set(4.35 + 8 * vk, y - 4.5 * vk, 0); s.add(v);
      const l = label(lab, 0.17, 3.7); l.position.set(4.35 + 3.55 / 2, y - 9 * vk - 0.2, 0.5); s.add(l); });
    const lt = label(sh.title, 0.34, 14); lt.position.set(0, 4.15, 0.5); s.add(lt);
    const ln = label(sh.note, 0.19, 15.6, '#d8c8b0', 'left'); ln.position.set(-7.8, -3.55, 0.5); s.add(ln);
    scenes.push(s);
  }
}
const cam = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 50); cam.position.z = 10;
window.INFO = { duration: scenes.length };
window.renderAt = t => renderer.render(scenes[Math.min(scenes.length - 1, Math.floor(t))], cam);
window.READY = true;
