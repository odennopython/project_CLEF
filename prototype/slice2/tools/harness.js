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
  // KZ_LANG=en（LC、docs/174）：どの道具でも英語の画面で開く。KZ_MISS=ファイル で、訳の無い字（js/i18n.js の R.i18n.miss）を 1 行ずつ足し書きする
  if (process.env.KZ_LANG) q = (q ? q + '&' : '') + 'lang=' + process.env.KZ_LANG;
  if (process.env.KZ_MISS) await p.exposeFunction('__kzMiss', (k, src) => { try { fs.appendFileSync(process.env.KZ_MISS, JSON.stringify([k, src]) + '\n'); } catch (e) { /* */ } }).catch(() => {});
  if (o.pre) await o.pre(p);   // 開く前に足す差し替え（例：tools/sd_mixrec.js の曲の Opus）
  const t0 = Date.now();
  // KZ_SHELL=1（P2、docs/128 §9）：殻のページ（shell.html）を通して開く。遊びは殻の中の iframe。返す p の evaluate 等は、その時の遊びの iframe へ向ける（入れ替えの後は新しい iframe）
  const shell = process.env.KZ_SHELL === '1' || !!o.shell;   // 名は KZ_SHELL（SHELL は端末の環境変数＝/bin/bash などと同じ名で、付けなくても殻を通していた）
  await p.goto('http://slice.local/slice2/' + (shell ? 'shell.html?' : 'index.html?shell=0&') + (o.live ? '' : 'manual&') + q);   // 殻を通さない時は ?shell=0（live でも殻へ移らない）
  if (!shell) { await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 400000, polling: 1000 }).catch(() => errs.push('timeout')); return { p, errs, logs, loadMs: Date.now() - t0 }; }
  const game = () => { const fs = p.frames().filter((f) => f !== p.mainFrame() && /\/slice2\/index\.html/.test(f.url())); return fs[fs.length - 1] || p.mainFrame(); };
  for (let i = 0; i < 400; i++) { const ok = await game().evaluate(() => !!(window.__slice && window.__slice.ready)).catch(() => false); if (ok) break; if (i === 399) errs.push('timeout'); await p.waitForTimeout(1000); }
  const FR = new Set(['evaluate', 'evaluateHandle', 'waitForFunction', '$', '$$', '$eval', '$$eval', 'waitForSelector', 'locator', 'content', 'title', 'url']);
  const px = new Proxy(p, { get: (t, k) => (FR.has(k) ? (...a) => game()[k](...a) : (typeof t[k] === 'function' ? t[k].bind(t) : t[k])) });
  px.shellPage = p; px.gameFrame = game;
  return { p: px, errs, logs, loadMs: Date.now() - t0 };
}
const launch = () => require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
module.exports = { open, launch, SLICE2: path.join(__dirname, '..') };
