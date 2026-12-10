// saree drape QC: every view (front / left / right / back) of each saree woman, ?k=mamoni,thakuma - check the drape matches the refs in ALL views
import * as THREE from 'three';
import { CAST } from './bust.js';
import { drawFigure, FW, FH, FIG } from './figure.js';
import { clothesQC } from './clothesqc.js';
import { canvasTex, plane } from './lib.js';
const W = window.innerWidth, H = window.innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);
const q = new URLSearchParams(location.search).get('k') || 'mamoni,thakuma';
const keys = q === 'women' ? Object.keys(CAST).filter(k => { const F = FIG[CAST[k].fig || k]; return F && F.kind === 'woman' && !F.child; }) : q.split(',');
console.log('women: ' + keys.join(','));
if (new URLSearchParams(location.search).get('neg')) { globalThis.CLOTHES_DEBUG = 1; CAST.negTest = { ...CAST.mamoni, name: 'negTest', fig: 'mamoni', modest: false }; CAST.negTest2 = { ...CAST.mamoni, name: 'negTest2', fig: 'mamoni', drape: undefined, hair: 'odhni' }; clothesQC(['negTest', 'negTest2']); } // gate self-test: must FAIL
clothesQC(keys);
const s = new THREE.Scene(); s.background = new THREE.Color('#e9e2d4');
const views = (new URLSearchParams(location.search).get('v') || 'front,left,right,back').split(','), n = keys.length * views.length, K = 0.68;
keys.forEach((k, j) => views.forEach((v, i) => { const p = plane(canvasTex(FW, FH, 220, g => drawFigure(g, CAST[k], v, 'neutral')), FW, FH, FW / 2, 0); p.scale.setScalar(K); p.position.set(n === 1 ? 0 : -7.0 + (j * views.length + i) * (14.0 / (n - 1)), 4.15, 0); s.add(p); }));
const cam = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 100); cam.position.z = 10;
window.INFO = { duration: 1 };
window.renderAt = () => renderer.render(s, cam);
if (globalThis.CLOTHES_DEBUG) { s.clear(); s.background = new THREE.Color('#888'); (window.DBG || []).forEach((cv, i) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(FW * 0.7, FH * 0.7), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(-6 + i * 3.6, 0, 0); s.add(m); }); } window.READY = true;
