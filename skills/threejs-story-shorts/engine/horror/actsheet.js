// ACTING SHEETS (long-video craft): per character 12 panels = 6 emotions + 6 acting beats (eyes, lip-sync shape, hand gestures),
// plus a cast line-up page (colour + black silhouettes) to check that every person reads in half a second.
import * as THREE from 'three';
import { bustTex, CAST, BUST } from './bust.js';
import { drawFigure, FW, FH } from './figure.js';
import { canvasTex, plane, applyTint } from './lib.js';
const W = 1920, H = 1080;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);
const SEPIA = new THREE.Color(1.0, 0.86, 0.66);
const SHEETS = [
  ['raju', 'RAJU — acting sheet', [['smile', 'smile'], ['beam+talk', 'khushi, bolte hue'], ['worry+R', 'fikr'], ['doubt', 'shak (ek bhaunh upar)'], ['gasp', 'chaunkna'], ['fear', 'darr (daant bheenche)'],
    ['call+wave', '"aaiye!" + haath'], ['smile+talk+point', 'ishara karna'], ['worry+cheek', 'gaal par haath'], ['gasp+mouth', 'munh par haath'], ['scared+L', 'darr, bagal mein dekhna'], ['oh', '"O" (lip sync / hairani)']]],
  ['vikram', 'VIKRAM — acting sheet', [['smile', 'smile'], ['beam+talk', 'hansna, bolte hue'], ['worry+L', 'fikr'], ['doubt', 'shak'], ['gasp', 'chaunkna'], ['fear', 'darr'],
    ['smile+talk+raise', '"suno" (ungli upar)'], ['listen+R', 'dhyan se sunna'], ['worry+talk+point', 'puchhna + ishara'], ['gasp+mouth', 'munh par haath'], ['uneasy+chestr', 'ghabrahat, seene par haath'], ['terror', 'cheekh']]],
  ['pooja', 'POOJA — acting sheet', [['shy', 'sharmana'], ['beam+talk', 'khushi, bolte hue'], ['worry+D', 'fikr'], ['doubt', 'shak'], ['gasp', 'chaunkna'], ['fear', 'darr'],
    ['shy+cheek', 'gaal par haath (mehendi)'], ['listen+L', 'kaan lagana (bagal)'], ['uneasy+chest', 'seene par haath'], ['gasp+mouth', 'munh par haath'], ['scared+R+U', 'darr, peeche dekhna'], ['terror', 'cheekh']]],
  ['kamla', 'KAMLA — acting sheet', [['smile', 'smile'], ['beam+talk', 'hansna, bolte hue'], ['worry', 'fikr'], ['doubt', 'shak'], ['gasp', 'chaunkna'], ['fear', 'darr'],
    ['smile+talk+chest', '"beta" (seene par haath)'], ['uneasy+R', 'nazar churana'], ['oh', 'hairani "O"'], ['gasp+mouth', 'munh par haath'], ['sad+D', 'gham'], ['worry+talk+raise', 'samjhana (ungli)']]],
  ['shanti', 'SHANTI — acting sheet (bhoot + flashback)', [['stare', 'ghoorna'], ['creep', 'thandi muskaan'], ['stare+L', 'bagal mein ghoorna'], ['stare+D', 'neeche dekhna'], ['ghostScream', 'cheekh'], ['sad', 'dard'],
    ['stare+pointr', '"meri jagah" (ishara)'], ['creep+raise', 'ungli upar'], ['stare+closed', 'aankh band'], ['smile', 'flashback: muskaan', 'shantiYoung'], ['shy+cheek', 'flashback: sharmana', 'shantiYoung'], ['beam+talk', 'flashback: hansna', 'shantiYoung']]],
];
const label = (txt, size, w = 4, col = '#f4ead8') => plane(canvasTex(w, 0.42, 160, g => { g.fillStyle = col; g.font = `bold ${size}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, 0.22); }), w, 0.42, w / 2, 0.21);
const bgTex = canvasTex(16, 9, 60, g => { const gr = g.createRadialGradient(8, 4.5, 1, 8, 4.5, 10); gr.addColorStop(0, '#6a4e3e'); gr.addColorStop(1, '#2a201c'); g.fillStyle = gr; g.fillRect(0, 0, 16, 9); });
const SC = 0.8, PW = 2.5, PH = 3.18; const COLX = i => -8 + 1.4 + i * 2.64; const ROWB = [0.18, -3.95]; // panel bottoms (world y)
const scenes = SHEETS.map(([key, title, panels]) => {
  const s = new THREE.Scene(); const bg = plane(bgTex, 16, 9, 8, 4.5); bg.position.z = -2; s.add(bg);
  panels.forEach(([ex, lab, k2], i) => { const r = Math.floor(i / 6), cx = COLX(i % 6), by = ROWB[r];
    const card = plane(canvasTex(PW, PH, 60, g => { const gr = g.createLinearGradient(0, 0, 0, PH); gr.addColorStop(0, r ? '#4a3a44' : '#54443a'); gr.addColorStop(1, '#2a2226'); g.fillStyle = gr; g.fillRect(0, 0, PW, PH); }), PW, PH, PW / 2, PH); card.position.set(cx, by, -1); s.add(card);
    const b = plane(bustTex(CAST[k2 || key], ex), BUST.W, BUST.H, BUST.W / 2, BUST.H); b.scale.setScalar(SC); b.position.set(cx, by, 0); s.add(b); // bust bottom = card bottom (arms enter from the edge)
    if (k2 === 'shantiYoung') applyTint(b, SEPIA);
    const l = label(lab, 0.19, 2.6); l.position.set(cx, by - 0.24, 0.5); s.add(l); });
  const r1 = label('BHAAV (emotions)', 0.2, 4, '#e8c890'); r1.position.set(-8 + 2.1, 3.62, 0.5); s.add(r1);
  const r2 = label('ACTING (aankhein, lip sync, haath)', 0.2, 6, '#c8b8e8'); r2.position.set(-8 + 3.1, -0.48, 0.5); s.add(r2);
  const lt = label(title, 0.32, 12); lt.position.set(0, 4.15, 0.5); s.add(lt);
  return s;
});
// line-up: colour + silhouette, same scale for everyone
{ const s = new THREE.Scene(); const bg = plane(bgTex, 16, 9, 8, 4.5); bg.position.z = -2; s.add(bg);
  const cast = [['raju', 'smile'], ['vikram', 'smile'], ['pooja', 'shy'], ['kamla', 'smile'], ['shantiVeil', 'stare']]; const sc = 0.6;
  cast.forEach(([k, ex], i) => { for (const sil of [false, true]) {
    const p = plane(canvasTex(FW, FH, 160, g => { drawFigure(g, CAST[k], 'front', ex); if (sil) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#0c0a0a'; g.fillRect(0, 0, 9999, 9999); g.restore(); } }), FW, FH, FW / 2, 0);
    p.scale.setScalar(sc); p.position.set((sil ? 1.0 : -7.0) + i * 1.5, 3.55, 0); s.add(p); } });
  const t1 = label('RANG', 0.24, 3); t1.position.set(-4.0, -3.55, 0.5); s.add(t1);
  const t2 = label('SILHOUETTE (sirf shape se pehchaan)', 0.24, 7); t2.position.set(4.0, -3.55, 0.5); s.add(t2);
  const nt = label('Teeno auratein shape mein milti hain: pehchaan rang + nishaan se (Pooja laal + chooda, Kamla hari + safed baal, Shanti ghoonghat + fiki twacha)', 0.2, 16, '#e8c890'); nt.position.set(0, -4.1, 0.5); s.add(nt);
  const lt = label('CAST LINE-UP — ek nazar mein pehchaan', 0.32, 12); lt.position.set(0, 4.15, 0.5); s.add(lt);
  scenes.push(s); }
const cam = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 50); cam.position.z = 10;
window.INFO = { duration: scenes.length };
window.renderAt = t => renderer.render(scenes[Math.min(scenes.length - 1, Math.floor(t))], cam);
window.READY = true;
