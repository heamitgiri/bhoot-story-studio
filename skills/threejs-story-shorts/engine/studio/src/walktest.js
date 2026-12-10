// walk-cycle test: 8 phases per character, side view, ground line + planted-foot marks (page walktest.html?k=dhan,tara)
import * as THREE from 'three';
import { CAST } from './bust.js';
import { drawFigure, FW, FH } from './figure.js';
import { canvasTex, plane } from './lib.js';
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight); renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);
const q = new URLSearchParams(location.search), keys = (q.get('k') || 'dhan,tara').split(','), N = +(q.get('n') || 8), view = q.get('v') || 'right';
const s = new THREE.Scene(); s.background = new THREE.Color('#4a3a32');
keys.forEach((k, r) => { const sc = (9 / keys.length) * 0.92 / FH, gy = 4.5 - r * 9 / keys.length - 0.1 - 11.2 * sc;
  s.add(plane(canvasTex(16, 0.04, 100, g => { g.fillStyle = '#c9b48a'; g.fillRect(0, 0, 16, 0.04); }), 16, 0.04, 8, 0).translateY(gy));
  for (let i = 0; i < N; i++) { const p = plane(canvasTex(FW, FH, 160, g => drawFigure(g, CAST[k], view, 'neutral', { walk: i / N })), FW, FH, FW / 2, 0);
    p.scale.setScalar(sc); p.position.set(-7 + i * 14 / (N - 1) * 0.98, 4.5 - r * 9 / keys.length - 0.1, 0); s.add(p); } });
const cam = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 50); cam.position.z = 10;
window.INFO = { duration: 1 }; window.renderAt = () => renderer.render(s, cam); window.READY = true;
