// MOTION DEMO: every motion-engine feature in one continuous 10 s shot (pahad world, follow camera). Page: motiondemo.html
// tara walks in (steps grow), stops (steps die out + settle), turns to camera (feet pivot), breathes / shifts weight / nods while listening;
// haru walks in from the right, stops and offers with his hand while talking; tara turns back and puts her hand on her chest.
import * as THREE from 'three';
import { canvasTex, plane } from './lib.js';
import { PAHAD, LW } from './pahad.js';
import { actor } from './actor.js';
import { followCam } from './motion.js';
const W = 1920, H = 1080, DUR = 10;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.outputColorSpace = THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);
const s = new THREE.Scene(); s.background = new THREE.Color('#000'); const cam = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 50); cam.position.z = 10;
const LAYERS = ['sky', 'peaks', 'ridges', 'village', 'ground'], PF = { sky: 0.04, peaks: 0.14, ridges: 0.32, village: 0.6, ground: 1 }, LZ = { sky: -6, peaks: -5, ridges: -4, village: -3, ground: -2 }, LPPU = { sky: 90, peaks: 130, ridges: 150, village: 200, ground: 170 };
const L = LAYERS.map(n => { const p = plane(canvasTex(LW, 9.4, LPPU[n], g => { g.lineJoin = g.lineCap = 'round'; PAHAD[n](g, { time: 'day' }); }), LW, 9.4, 0, 0); p.position.set(-8, 4.5, LZ[n]); s.add(p); return { n, p, f: PF[n] }; });
const setCam = (px, py, z) => { px = Math.max(8 / z + 0.05, Math.min(LW - 8 / z - 0.05, px)); cam.position.x = px - 8; cam.position.y = 4.5 - py; cam.zoom = z; cam.updateProjectionMatrix(); for (const l of L) { l.p.position.x = -8 + cam.position.x * (1 - l.f); l.p.position.y = 4.5 + cam.position.y * (1 - l.f); } };
const tara = actor(s, 'tara', 6.0, { x: 2.0, foot: 8.55, view: 'qright' }).walk(0.5, 2.0, 8.4);
const haru = actor(s, 'haru', 6.4, { x: 18.5, foot: 8.6, view: 'qleft' }).walk(1.3, 18.5, 12.6);
const tF = tara.free(), hF = haru.free();
tara.turn(tF + 0.45, 'front').turn(Math.max(hF + 0.3, tF + 2.0), 'qright').gesture(Math.max(hF + 0.3, tF + 2.0) + 1.6, 'chest', 1.4);
haru.gesture(hF + 0.5, 'offer', 1.3);
const talkH = t => t > hF + 0.4 && t < hF + 2.2, talkT = t => t > Math.max(hF + 0.3, tF + 2.0) + 1.5 && t < DUR - 0.8;
const camX = followCam(t => (tara.x(t) * 0.6 + (t > 1.5 ? haru.x(t) : tara.x(t) + 4) * 0.4), { omega: 2.2 });
window.renderAt = T => {
  tara.update(T, { expr: talkT(T) ? 'smile' : 'neutral', listening: talkH(T), z: 0.1 });
  haru.update(T, { expr: 'neutral', talking: talkH(T), listening: talkT(T), z: 0.2 });
  setCam(camX(T) + 0.3, 5.15, 1.12); renderer.render(s, cam);
};
window.INFO = { duration: DUR, tara: [tF.toFixed(2)], haru: [hF.toFixed(2)] }; console.log('free', tF.toFixed(2), hF.toFixed(2));
window.renderAt(0); window.READY = true;
