import * as THREE from 'three';
import { bustTex, CAST, BUST } from './bust.js';
import { canvasTex, plane } from './lib.js';
const W = 1920, H = 1080;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);
const rows = ['chhotu', 'chhotuFake', 'bansi', 'meena'];
const ex = ['neutral', 'smile+talk', 'scared', 'gasp+mouth', 'worry+raise'];
const s = new THREE.Scene(); s.background = new THREE.Color('#4a3a32');
const n = rows.length, cw = 16 / ex.length, rh = 9 / Math.ceil(n / 1);
const pages = [];
for (let p = 0; p < Math.ceil(rows.length / 2); p++) { const sc = new THREE.Scene(); sc.background = new THREE.Color('#4a3a32');
  rows.slice(p * 2, p * 2 + 2).forEach((k, r) => ex.forEach((e, i) => { const b = plane(bustTex(CAST[k], e), BUST.W, BUST.H, BUST.W / 2, BUST.H); b.scale.setScalar(1.15); b.position.set(-6.4 + i * 3.2, r ? -4.5 : 0.0, 0); sc.add(b); }));
  pages.push(sc); }
const cam = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 50); cam.position.z = 10;
window.INFO = { duration: pages.length };
window.renderAt = t => renderer.render(pages[Math.min(pages.length - 1, Math.floor(t))], cam);
window.READY = true;
