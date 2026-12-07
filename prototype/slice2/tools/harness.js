// slice2 を headless（Chromium＋swiftshader）で開く道具。prototype/slice/tools/harness.js と同じ差し替え（three r187・three-vrm・VRM は手元の写し）。
// 縦画面 390×844 が基準。使い方：const { open, launch } = require('./harness'); const { p, errs } = await open(browser, 390, 844, 2, 'autostart&bot=human&seed=7');
const fs = require('fs'), path = require('path');
const PROTO = path.join(__dirname, '..', '..');   // prototype/（slice2 は ../slice/assets を読む）
const SC = process.env.SC || '/tmp/claude-0/-home-user-project-clef/ddc361ce-c7be-5fbf-be6c-1404685823b9/scratchpad';
const THREE_DIR = process.env.THREE_DIR || SC + '/three_new/package';
const VRM_LIB = process.env.VRM_LIB || SC + '/LC/vrmpkg/lib/three-vrm.module.min.js';
const MODELS = SC + '/LC/models/';
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.glb': 'model/gltf-binary', '.vrm': 'model/gltf-binary', '.png': 'image/png', '.json': 'application/json', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };   // vendor/・assets/vrm を手元から（docs/78 §47。下の CDN・raw の差し替えは古い版の比較用に残す）
async function open(browser, w, h, dpr, q, o = {}) {
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: !!o.touch }); const errs = [], logs = [];
  p.on('pageerror', (e) => errs.push('PAGE ' + e.message + ' ' + String(e.stack || '').split('\n').slice(0, 3).join(' | ')));
  p.on('console', (m) => { const t = m.type(); if (t === 'error' || t === 'warning') { const s = m.text(); if (!/GPU stall due to ReadPixels/.test(s)) errs.push(t + ' ' + s.slice(0, 400)); } else if (o.log) logs.push(m.text().slice(0, 200)); });
  await p.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**', (r) => { const f = path.join(THREE_DIR, new URL(r.request().url()).pathname.replace('/npm/three@0.187.0/', '')); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } } : { status: 404, body: '' }); });
  await p.route('https://cdn.jsdelivr.net/npm/@pixiv/three-vrm@3.6.1/**', (r) => r.fulfill({ body: fs.readFileSync(VRM_LIB), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }));
  await p.route('https://raw.githubusercontent.com/**', (r) => { const u = r.request().url(), k = (u.match(/AvatarSample_([A-C])/) || [0, 'B'])[1]; r.fulfill({ body: fs.readFileSync(MODELS + 'madjin_vrm-samples_master_vroid_stable_AvatarSample_' + k + '.vrm'), contentType: 'model/gltf-binary', headers: { 'access-control-allow-origin': '*' } }); });
  await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.route('http://slice.local/**', (r) => { const pn = decodeURIComponent(new URL(r.request().url()).pathname), f = path.join(PROTO, pn); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' }); r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); });
  if (o.init) await p.addInitScript(o.init);
  const t0 = Date.now();
  await p.goto('http://slice.local/slice2/index.html?' + (o.live ? '' : 'manual&') + q);
  await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 400000, polling: 1000 }).catch(() => errs.push('timeout'));
  return { p, errs, logs, loadMs: Date.now() - t0 };
}
const launch = () => require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
module.exports = { open, launch, SLICE2: path.join(__dirname, '..') };
