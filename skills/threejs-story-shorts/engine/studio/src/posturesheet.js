// Multi-posture visual + automated QC sheet: STAND | LEAN BACK | SIT | SIT GROUND | KNEEL | PEEK + FEAR BLOCK + PROP KIT
import * as THREE from 'three';
import { CAST } from './bust.js';
import { drawFigure, FW, FH } from './figure.js';
import { GESTURES } from './motion.js';
import { canvasTex, plane } from './lib.js';
import { lineQC, postureQC } from './lineqc.js';

const q = new URLSearchParams(location.search);
const keys = (q.get('k') || 'tara,dhan,bhuvan,haru').split(',').filter(Boolean);
const W = window.innerWidth, H = window.innerHeight;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);

lineQC(keys);
postureQC(keys);

const POSES = [
  ['stand', 'STAND', 'neutral', null],
  ['leanBack', 'LEAN BACK', 'scared', { posture: 'leanBack' }],
  ['sit', 'SIT (BENCH)', 'calm', { posture: 'sit' }],
  ['sitGround', 'SIT (GROUND)', 'worry', { posture: 'sitGround' }],
  ['kneel', 'KNEEL (FEAR)', 'terror', { posture: 'kneel', arm: { ...GESTURES.fearBlock, w: 1 } }],
  ['peek', 'PEEK + DIYA', 'doubt', { posture: 'peek', arm: { sh: -0.15, el: 1.25, hand: 'cup', prop: 'diya', w: 1 } }],
];

const label = (txt, size, w = 3.2) => plane(canvasTex(w, 0.45, 160, g => {
  g.fillStyle = '#f4ead8'; g.font = `bold ${size}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, 0.24);
}), w, 0.45, w / 2, 0.22);

const scenes = keys.map(key => {
  const c = CAST[key];
  const s = new THREE.Scene(); s.background = new THREE.Color('#2d2420');
  const bg = plane(canvasTex(16, 9, 60, g => {
    const gr = g.createRadialGradient(8, 4.5, 1, 8, 4.5, 10); gr.addColorStop(0, '#5a4234'); gr.addColorStop(1, '#221a16');
    g.fillStyle = gr; g.fillRect(0, 0, 16, 9);
    g.strokeStyle = 'rgba(220,195,150,0.28)'; g.lineWidth = 0.03; g.beginPath(); g.moveTo(0, 7.85); g.lineTo(16, 7.85); g.stroke();
  }), 16, 9, 8, 4.5); bg.position.z = -1; s.add(bg);
  const K = 0.56;
  POSES.forEach(([, title, expr, pose], i) => {
    const p = plane(canvasTex(FW, FH, 220, g => drawFigure(g, c, 'qright', expr, pose)), FW, FH, FW / 2, 0);
    p.scale.setScalar(K); p.position.set(-6.15 + i * 2.46, 3.05, 0); s.add(p);
    const l = label(title, 0.19); l.position.set(-6.15 + i * 2.46, -3.72, 0.5); s.add(l);
  });
  const lt = label(`POSTURE QC SHEET — ${key.toUpperCase()}`, 0.34, 14); lt.position.set(0, 3.95, 0.5); s.add(lt);
  return s;
});

const cam = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 50); cam.position.z = 10;
window.INFO = { duration: scenes.length };
window.renderAt = t => renderer.render(scenes[Math.min(scenes.length - 1, Math.max(0, Math.floor(t)))], cam);
window.READY = true;
