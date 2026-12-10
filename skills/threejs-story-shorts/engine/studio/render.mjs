// usage: node render.mjs stills 3,8.5,20   |   node render.mjs video [fps]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import puppeteer from 'puppeteer-core';

import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(fileURLToPath(import.meta.url));
// args work on every OS (Windows PowerShell has no `A=b cmd` syntax): node render.mjs video 24 --page autodemo.html --w 1920 --h 1080
const ARGV = process.argv.slice(2), opt = k => { const i = ARGV.indexOf('--' + k); if (i < 0) return undefined; const v = ARGV[i + 1]; ARGV.splice(i, 2); return v; };
const PAGE_ARG = opt('page'), W_ARG = opt('w'), H_ARG = opt('h'); if (opt('allow-qc-fail')) process.env.ALLOW_QC_FAIL = '1';
process.argv = [process.argv[0], process.argv[1], ...ARGV];
if (PAGE_ARG) process.env.PAGE = PAGE_ARG;
const W = Number(W_ARG || process.env.W || 1080), H = Number(H_ARG || process.env.H || 1920);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf' };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
}).listen(0);
const port = server.address().port;

// find a Chrome: $CHROME_PATH, the usual install places, or the one setup.sh downloaded into ~/.cache/story-studio
function findChrome() {
  const home = process.env.HOME || process.env.USERPROFILE || '';
  const c = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].filter(Boolean);
  const cache = path.join(home, '.cache', 'story-studio');
  if (fs.existsSync(cache)) { const walk = d => { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); const st = fs.statSync(p); if (st.isDirectory()) { const r = walk(p); if (r) return r; } else if (/^(chrome|Google Chrome for Testing|chrome\.exe)$/.test(f)) return p; } }; const r = walk(cache); if (r) c.push(r); }
  const hit = c.find(p => fs.existsSync(p)); if (!hit) { console.error('No Chrome found. Run scripts/setup.sh (it downloads one) or set CHROME_PATH.'); process.exit(1); } return hit;
}
const browser = await puppeteer.launch({
  executablePath: findChrome(),
  headless: true,
  args: [...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--enable-gpu', '--ignore-gpu-blocklist', `--window-size=${W},${H}`],
  defaultViewport: { width: W, height: H, deviceScaleFactor: 1 },
});
const page = await browser.newPage();
let QCFAIL = 0; page.on('console', m => { const t = m.text(); if (t.includes('QC FAIL')) QCFAIL++; console.log('[page]', t); });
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
// hard gate: a page that reports QC FAIL (path blocked, feet in water, tiny characters...) fails the render
if (QCFAIL && !process.env.ALLOW_QC_FAIL) { console.log(`\n*** RENDER FAILED QC: ${QCFAIL} problem(s) above. Fix them - do not show this to the user. ***`); process.exit(3); }
