// usage: node render.mjs stills 3,8.5,20   |   node render.mjs video [fps]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const W = Number(process.env.W || 1080), H = Number(process.env.H || 1920);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;

const browser = await puppeteer.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', `--window-size=${W},${H}`],
  defaultViewport: { width: W, height: H, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
page.on('console', m => console.log('[page]', m.text()));
page.on('pageerror', e => { console.log('[pageerror]', e.message, e.stack); process.exit(1); });
await page.goto(`http://localhost:${port}/${process.env.PAGE || "index.html"}`);
await page.waitForFunction('window.READY === true', { timeout: 60000 });
const info = await page.evaluate(() => window.INFO);
console.log('info', info);

async function grab(t, type = 'jpeg') {
  return page.evaluate(async (t, type) => {
    window.renderAt(t);
    return document.querySelector('canvas').toDataURL('image/' + type, 0.95).split(',')[1];
  }, t, type);
}

const mode = process.argv[2] || 'stills';
fs.mkdirSync(path.join(ROOT, 'out'), { recursive: true });
if (mode === 'stills') {
  const ts = (process.argv[3] || '2').split(',').map(Number);
  for (const t of ts) {
    const b64 = await grab(t, 'png');
    fs.writeFileSync(path.join(ROOT, 'out', `still_${t.toFixed(2)}.png`), Buffer.from(b64, 'base64'));
    console.log('still', t);
  }
} else {
  const fps = Number(process.argv[3] || 30);
  const N = Math.round(info.duration * fps);
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', path.join(ROOT, 'out', 'silent.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let i = 0; i < N; i++) {
    const b64 = await grab(i / fps);
    if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if (i % 60 === 0) console.log(`frame ${i}/${N}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  ff.stdin.end();
  await new Promise(r => ff.on('close', r));
  console.log('done', ((Date.now() - t0) / 1000).toFixed(0), 's');
}
await browser.close();
server.close();
