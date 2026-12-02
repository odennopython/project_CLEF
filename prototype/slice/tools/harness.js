// 縦切りを headless（Chromium＋swiftshader）で開く道具。three r187・three-vrm・VRM は手元の写しを返す（作業用。リポジトリには置かない）。
// 使い方：const { open } = require('./harness'); const { p, errs } = await open(browser, 960, 540, 1, 'autostart&bot=human');
const fs = require('fs'), path = require('path');
const SLICE = path.join(__dirname, '..');
const SC = process.env.SC || '/tmp/claude-0/-home-user-project-clef/ddc361ce-c7be-5fbf-be6c-1404685823b9/scratchpad';
const THREE_DIR = process.env.THREE_DIR || SC + '/three_new/package';
const VRM_LIB = process.env.VRM_LIB || SC + '/LC/vrmpkg/lib/three-vrm.module.min.js';
const MODELS = SC + '/LC/models/';
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.glb': 'model/gltf-binary', '.png': 'image/png', '.json': 'application/json' };
async function open(browser, w, h, dpr, q, o = {}) {
  const p = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr }); const errs = [], logs = [];
  p.on('pageerror', (e) => errs.push('PAGE ' + e.message));
  p.on('console', (m) => { const t = m.type(); if (t === 'error' || t === 'warning') { const s = m.text(); if (!/GPU stall due to ReadPixels/.test(s)) errs.push(t + ' ' + s.slice(0, 300)); } else if (o.log) logs.push(m.text().slice(0, 200)); });
  await p.route('https://cdn.jsdelivr.net/npm/three@0.187.0/**', (r) => { const f = path.join(THREE_DIR, new URL(r.request().url()).pathname.replace('/npm/three@0.187.0/', '')); r.fulfill(fs.existsSync(f) ? { body: fs.readFileSync(f), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } } : { status: 404, body: '' }); });
  await p.route('https://cdn.jsdelivr.net/npm/@pixiv/three-vrm@3.6.1/**', (r) => r.fulfill({ body: fs.readFileSync(VRM_LIB), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }));
  await p.route('https://raw.githubusercontent.com/**', (r) => { const u = r.request().url(), k = (u.match(/AvatarSample_([A-C])/) || [0, 'B'])[1]; r.fulfill({ body: fs.readFileSync(MODELS + 'madjin_vrm-samples_master_vroid_stable_AvatarSample_' + k + '.vrm'), contentType: 'model/gltf-binary', headers: { 'access-control-allow-origin': '*' } }); });
  await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  await p.route('http://slice.local/**', (r) => { const pn = decodeURIComponent(new URL(r.request().url()).pathname), f = path.join(SLICE, pn); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' }); r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); });
  if (o.init) await p.addInitScript(o.init);   // 読み込みの前に差し込む物（WebGL の確保を数える等）
  const t0 = Date.now();
  await p.goto('http://slice.local/index.html?manual&' + q);
  await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 400000, polling: 1000 }).catch(() => errs.push('timeout'));
  return { p, errs, logs, loadMs: Date.now() - t0 };
}
const launch = () => require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
module.exports = { open, launch, SLICE };
