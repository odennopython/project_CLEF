// リリース基盤の検査（docs/78 §47）：本物の HTTP（localhost＝安全な文脈なので service worker が動く）で、GitHub Pages と同じ道（/project_CLEF/…）に置いて開く。
//   node tools/rel_check.js [項目…]   項目：ext（外への要求 0・全ステージ error 0）offline（2 回目の起動を通信なしで）update（版の差し替えの流れ）asset（本体と資産が同時に替わる・混ざらない。docs/102）nosw fail（失敗の画面）all（既定）
//   環境変数 STAGES=1,2 で ext の対象を絞る。結果は shots/rel_check.json に足す。
// 配信器は tools/relserve.js（Pages と同じ道・ETag・304・404）。
const fs = require('fs'), path = require('path');
const SLICE2 = path.join(__dirname, '..');
const { serve, OVERRIDE, BASE } = require('./relserve');
const ARGS = ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'];
const PORT = +(process.env.PORT || 8765), ORIGIN = 'http://localhost:' + PORT, URL0 = ORIGIN + BASE + 'prototype/slice2/index.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function ctxOf(b) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: 'allow' });
  const ext = []; await c.route('**/*', (r) => { const u = r.request().url(); if (u.startsWith(ORIGIN) || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); ext.push(u); return r.abort(); });
  return { c, ext };
}
async function open(c, q, o = {}) {
  const p = await c.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push('PAGE ' + e.message));
  p.on('requestfailed', (r) => errs.push('FAILED ' + r.url().replace(ORIGIN, '') + ' ' + (r.failure() && r.failure().errorText)));
  p.on('console', (m) => { const t = m.type(); if ((t === 'error' || t === 'warning') && !/GPU stall due to ReadPixels|Automatic fallback to software WebGL/.test(m.text())) errs.push(t + ' ' + m.text().slice(0, 300)); });
  const t0 = Date.now(); await p.goto(URL0 + (q ? '?' + q : ''), { waitUntil: 'domcontentloaded' }).catch((e) => errs.push('goto ' + e.message));
  let ready = false;
  if (o.wait !== false) ready = await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: o.timeout || 300000, polling: 500 }).then(() => true, () => false);
  return { p, errs, ready, ms: Date.now() - t0 };
}
const info = (p) => p.evaluate(() => { const L = window.__slice || {}, I = L.loadInfo || {}; const f = document.getElementById('fail');
  return { stage: L.R && L.R.stages && (L.R.stages.ring ? 'ring' : L.R.stages.n), standIn: I.standIn || null, tex: I.tex && I.tex.baked, vrm: ['A', 'B'].map((k) => I[k] && (I[k].cached ? 'idb' : I[k].sw ? 'sw' : 'net')), sw: !!(navigator.serviceWorker && navigator.serviceWorker.controller), fail: f ? f.textContent : null }; });
const run = (p, sec) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i % 8 === 7); }, Math.round(sec * 60));
async function swState(p) { return p.evaluate(() => (window.__kzsw && window.__kzsw.on ? window.__kzsw.state() : null)); }
async function waitSW(p, nAssets, ms = 240000) {   // 登録・制御・資産の取り込みが済むまで
  const t0 = Date.now(); let s = null;
  while (Date.now() - t0 < ms) { s = await swState(p).catch(() => null); if (s && s.caches && s.caches['kz-assets'] >= nAssets) return s; await sleep(2000); }
  return s;
}
const nAssets = () => (fs.readFileSync(path.join(SLICE2, 'sw.js'), 'utf8').match(/const ASSETS = \[([\s\S]*?)\]/)[1].match(/'/g) || []).length / 2;

(async () => {
  const want = new Set(process.argv.slice(2).length ? process.argv.slice(2) : ['ext', 'offline', 'update', 'nosw', 'fail']), out = { at: new Date().toISOString() };
  const srv = await serve(PORT), b = await require('playwright').chromium.launch({ args: ARGS });
  try {
    if (want.has('ext')) {   // 1. 外への要求 0・全ステージ・環・dev で error 0（初回の訪問＝service worker なし）
      const r = []; const qs = (process.env.STAGES ? process.env.STAGES.split(',') : ['1', '2', '3', '4', '5', 'ring', 'dev', '0']).map((s) => (s === 'ring' ? 'ring&fresh' : s === 'dev' ? 'dev&stage=3&set=6&fresh' : 'stage=' + s + '&fresh'));
      for (const q of qs) { const { c, ext } = await ctxOf(b); const o = await open(c, 'manual&autostart&bot=human&seed=7&q=low&' + q); if (o.ready) await run(o.p, 8); const i = await info(o.p);
        r.push({ q, ready: o.ready, ms: o.ms, errs: o.errs, ext, info: i }); console.log('ext', q, o.ready, o.ms + 'ms', 'err', o.errs.length, 'ext', ext.length, JSON.stringify(i)); if (o.errs.length) console.log(o.errs.slice(0, 5)); await c.close(); }
      out.ext = r;
    }
    if (want.has('offline')) {   // 2. 初回の訪問 → service worker が資産を取り込む → 窓を閉じ、通信を断って 2 回目の起動（各ステージ）
      const { c, ext } = await ctxOf(b); const n = nAssets();
      const o1 = await open(c, 'stage=1&fresh'); const s1 = await waitSW(o1.p, n); console.log('offline 1st', o1.ready, o1.ms + 'ms', JSON.stringify(s1));
      await o1.p.close(); await c.setOffline(true); await srv.close();
      const r = [];
      for (const q of ['stage=1', 'stage=3&fresh', 'stage=5&fresh', 'ring&fresh', 'dev&stage=4&set=boss&fresh']) {
        const o = await open(c, 'manual&autostart&bot=human&seed=7&q=low&' + q); if (o.ready) await run(o.p, 6); const i = await info(o.p);
        if (q === 'stage=1') { await sleep(6000); i.sw2 = await swState(o.p).catch(() => null); i.idbMB = await o.p.evaluate(async () => { const e = await navigator.storage.estimate(); return +((e.usageDetails && e.usageDetails.indexedDB || 0) / 1048576).toFixed(1); }).catch(() => null); }
        r.push({ q, ready: o.ready, ms: o.ms, errs: o.errs, info: i }); console.log('offline', q, o.ready, o.ms + 'ms', 'err', o.errs.length, JSON.stringify(i)); if (o.errs.length) console.log(o.errs.slice(0, 5)); await o.p.close(); }
      out.offline = { first: { ready: o1.ready, ms: o1.ms, errs: o1.errs, sw: s1 }, second: r, ext: ext.length };
      await c.close(); Object.assign(srv, await serve(PORT));
    }
    if (want.has('update')) {   // 3. 版の差し替え：本体が変わる → 起動で見つける（next）→ 読み直し（ステージの移り）では替わらない → 窓を全部閉じて起動すると替わる
      const { c } = await ctxOf(b); const n = nAssets(); const mark = () => o.p.evaluate(() => fetch('js/boot.js').then((r) => r.text()).then((t) => (t.includes('// v2-test') ? 'v2' : 'v1')));
      const st = (m) => console.log('  update:', m, new Date().toISOString().slice(11, 19));
      let o = await open(c, 'stage=1&fresh'); st('1st ready ' + o.ready); await waitSW(o.p, n); const s0 = await swState(o.p); st('sw ' + JSON.stringify(s0 && s0.caches)); await o.p.close();
      OVERRIDE['prototype/slice2/js/boot.js'] = '\n// v2-test\n';
      o = await open(c, 'stage=1'); st('2nd ready ' + o.ready); const v1a = await mark(); await o.p.waitForFunction('window.__kzsw && window.__kzsw.on', null, { timeout: 60000 }); const ck = await o.p.evaluate(() => window.__kzsw.check()); st('check ' + JSON.stringify(ck)); const v1b = await mark();
      await o.p.reload({ waitUntil: 'domcontentloaded' }); await o.p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 300000 }); const v1c = await mark(); st('reload ' + v1c);
      await o.p.close(); o = await open(c, 'stage=1'); const v2 = await mark(); const s2 = await swState(o.p);
      out.update = { before: s0 && s0.cur, check: ck, afterCheck: v1b, sameSessionReload: v1c, firstLaunch: v1a, nextLaunch: v2, after: s2 && s2.cur, errs: o.errs };
      console.log('update', JSON.stringify(out.update)); delete OVERRIDE['prototype/slice2/js/boot.js']; await c.close();
    }
    if (want.has('asset')) {   // 3b. 資産の差し替え（docs/102）：本体と資産が同時に変わる → 確かめても、同じ窓の読み直しでは本体も資産も古いまま → 次の起動で両方が新しい（混ざらない）
      const { c } = await ctxOf(b); const n = nAssets(), AU = 'prototype/slice2/assets/audio/sfx/blocked.mp3';
      const mark = () => o.p.evaluate(() => Promise.all([fetch('js/boot.js').then((r) => r.text()).then((t) => (t.includes('// v2-test') ? 'v2' : 'v1')), fetch('assets/audio/sfx/blocked.mp3').then((r) => r.arrayBuffer()).then((a) => (a.byteLength > 7881 ? 'v2' : 'v1'))]).then((x) => x.join('/')));
      const st = (m) => console.log('  asset:', m, new Date().toISOString().slice(11, 19));
      let o = await open(c, 'stage=1&fresh'); st('1st ready ' + o.ready); await waitSW(o.p, n); await o.p.close();
      OVERRIDE['prototype/slice2/js/boot.js'] = '\n// v2-test\n'; OVERRIDE[AU] = 'ZZZZZZZZZZZZZZZZ';
      o = await open(c, 'stage=1'); const a1 = await mark(); await o.p.waitForFunction('window.__kzsw && window.__kzsw.on', null, { timeout: 60000 }); const ck = await o.p.evaluate(() => window.__kzsw.check()); const a2 = await mark(); const s1 = await swState(o.p); st('check ' + JSON.stringify(ck) + ' ' + a2 + ' ' + JSON.stringify(s1 && s1.caches));
      await o.p.reload({ waitUntil: 'domcontentloaded' }); await o.p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 300000 }); const a3 = await mark(); st('reload ' + a3);
      await o.p.close(); o = await open(c, 'stage=1'); const a4 = await mark(); const s2 = await swState(o.p);
      out.asset = { launch: a1, afterCheck: a2, sameSessionReload: a3, nextLaunch: a4, ok: a1 === 'v1/v1' && a2 === 'v1/v1' && a3 === 'v1/v1' && a4 === 'v2/v2', caches: s2 && s2.caches, errs: o.errs };
      console.log('asset', JSON.stringify(out.asset)); delete OVERRIDE['prototype/slice2/js/boot.js']; delete OVERRIDE[AU]; await c.close();
    }
    if (want.has('nosw')) {   // 4. ?nosw：登録を外し、kz- のキャッシュを消す
      const { c } = await ctxOf(b); let o = await open(c, 'stage=1&fresh'); await waitSW(o.p, 1, 120000); const before = await o.p.evaluate(async () => ({ regs: (await navigator.serviceWorker.getRegistrations()).length, caches: (await caches.keys()).length })); await o.p.close();
      o = await open(c, 'nosw&stage=1&fresh'); await sleep(3000); const after = await o.p.evaluate(async () => ({ regs: (await navigator.serviceWorker.getRegistrations()).length, caches: (await caches.keys()).filter((k) => k.startsWith('kz-')).length, ctl: !!navigator.serviceWorker.controller }));
      out.nosw = { before, after }; console.log('nosw', JSON.stringify(out.nosw)); await c.close();
    }
    if (want.has('fail')) {   // 5. 失敗の画面：WebGL 2 なし・部品が読めない・オフラインの初回の部品
      const r = {};
      { const { c } = await ctxOf(b); await c.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, a) { return /webgl/.test(t) ? null : g.call(this, t, a); }; });
        const o = await open(c, 'stage=1&fresh', { wait: false }); await sleep(6000); r.gl = await info(o.p); await o.p.screenshot({ path: path.join(SLICE2, 'shots', 'rel_fail_gl.png') }); await c.close(); }
      { const { c } = await ctxOf(b); await c.route('**/three.core.js', (rt) => rt.abort());
        const o = await open(c, 'stage=1&fresh', { wait: false }); await sleep(8000); r.load = await info(o.p); await o.p.screenshot({ path: path.join(SLICE2, 'shots', 'rel_fail_load.png') }); await c.close(); }
      { const { c } = await ctxOf(b); await c.route('**/vendor/**', (rt) => rt.abort()); const o = await open(c, 'stage=1&fresh', { wait: false }); await c.setOffline(true); await sleep(8000); r.offline = await info(o.p); await c.close(); }
      out.fail = r; console.log('fail', JSON.stringify(r));
    }
  } finally {
    await b.close(); await srv.close();
    const f = path.join(SLICE2, 'shots', 'rel_check.json'); let prev = {}; try { prev = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { /* */ }
    fs.writeFileSync(f, JSON.stringify(Object.assign(prev, out), null, 1));
  }
})();
