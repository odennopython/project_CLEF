// 起動の速さの前後比較（docs/78 §47）：自前配信（今の木）と CDN の版（BEFORE＝git の版。既定 91f3f05）を、同じ絞った回線で開く。
//   node tools/boot_perf.js [回数=2]   環境変数 BEFORE=<git の版>、LAT=150（ms）、DOWN=1.6（MB/s）
//   CDN の代わり：127.0.0.1 の別の口（別のオリジン＝別の接続）で npm の three・three-vrm と VRM を配る（本物の CDN の DNS・TLS の分は入らない＝CDN 側に甘い比較）。書体（Google Fonts）は空で返す。
//   測る物：最初の描画（FCP）・ready（遊べる状態）・要求の数・JS の要求の数・転送量。1 回目（何も無い）と 2 回目（同じ文脈で窓を閉じて開き直す＝前は HTTP キャッシュと IndexedDB、後は service worker）。
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const { serve, REPO } = require('./relserve');
const SC = process.env.SC || '/tmp/claude-0/-home-user-project-clef/ddc361ce-c7be-5fbf-be6c-1404685823b9/scratchpad';
const N = +(process.argv[2] || 2), BEFORE = process.env.BEFORE || '91f3f05', LAT = +(process.env.LAT || 150), DOWN = +(process.env.DOWN || 1.6) * 1048576;
const PA = 8771, PB = 8772, PC = 8773;
const ARGS = ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function cdnRoot() {   // npm の中身と VRM を CDN と同じ道に並べる
  const d = path.join(SC, 'REL', 'cdnroot'); if (fs.existsSync(path.join(d, 'ok'))) return d;
  fs.mkdirSync(path.join(d, 'npm', '@pixiv'), { recursive: true }); fs.mkdirSync(path.join(d, 'raw', 'madjin', 'vrm-samples', 'master', 'vroid', 'stable'), { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kzp-'));
  for (const [spec, dst] of [['three@0.187.0', 'npm/three@0.187.0'], ['@pixiv/three-vrm@3.6.1', 'npm/@pixiv/three-vrm@3.6.1']]) {
    const t = execFileSync('npm', ['pack', spec, '--silent'], { cwd: tmp }).toString().trim().split('\n').pop(); const x = fs.mkdtempSync(path.join(tmp, 'x')); execFileSync('tar', ['xzf', path.join(tmp, t), '-C', x]); fs.renameSync(path.join(x, 'package'), path.join(d, dst)); }
  for (const k of 'ABC') fs.copyFileSync(path.join(REPO, 'prototype/slice2/assets/vrm/AvatarSample_' + k + '.vrm'), path.join(d, 'raw/madjin/vrm-samples/master/vroid/stable/AvatarSample_' + k + '.vrm'));
  fs.writeFileSync(path.join(d, 'ok'), '1'); return d;
}
function beforeTree() {
  const d = path.join(SC, 'REL', 'before-' + BEFORE); if (fs.existsSync(path.join(d, 'prototype'))) return d;
  fs.mkdirSync(d, { recursive: true }); execFileSync('sh', ['-c', `git -C "${REPO}" archive ${BEFORE} prototype/slice prototype/slice2/index.html prototype/slice2/js | tar x -C "${d}"`]); return d;
}
async function measure(b, port, q, twice) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, serviceWorkers: 'allow' });
  await c.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ body: '', contentType: 'text/css' }));
  const res = [];
  for (let k = 0; k < (twice ? 2 : 1); k++) {
    const p = await c.newPage(), cdp = await c.newCDPSession(p); await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: LAT, downloadThroughput: DOWN, uploadThroughput: DOWN / 2 });
    let reqs = 0, js = 0, bytes = 0, fromSW = 0; cdp.on('Network.requestWillBeSent', (e) => { reqs++; if (/\.m?js(\?|$)/.test(e.request.url)) js++; }); cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength || 0; });
    cdp.on('Network.responseReceived', (e) => { if (e.response.fromServiceWorker) fromSW++; });
    await p.goto(`http://localhost:${port}/project_CLEF/prototype/slice2/index.html?${q}`, { waitUntil: 'commit' });
    await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 600000, polling: 100 });
    const m = await p.evaluate(() => { const pe = performance.getEntriesByType('paint'), fcp = pe.find((e) => e.name === 'first-contentful-paint'), fp = pe.find((e) => e.name === 'first-paint'), nav = performance.getEntriesByType('navigation')[0]; const L = window.__slice; return { fp: fp ? Math.round(fp.startTime) : null, fcp: fcp ? Math.round(fcp.startTime) : null, dcl: nav ? Math.round(nav.domContentLoadedEventEnd) : null, ready: Math.round(performance.now()), mainMs: L.loadInfo && L.loadInfo.charsMs, sw: !!(navigator.serviceWorker && navigator.serviceWorker.controller) }; });
    res.push(Object.assign(m, { reqs, js, MB: +(bytes / 1048576).toFixed(1), fromSW }));
    if (twice && k === 0) { await sleep(1500); const t0 = Date.now(); while (Date.now() - t0 < 300000) { const s = await p.evaluate(() => (window.__kzsw && window.__kzsw.on ? window.__kzsw.state() : null)).catch(() => null); if (!s || (s.caches && s.caches['kz-assets'] >= 13)) break; await sleep(2000); } await sleep(1000); }
    await p.close();
  }
  await c.close(); return res;
}
(async () => {
  const cdn = cdnRoot(), bt = beforeTree();
  const rw = (s) => s.split('https://cdn.jsdelivr.net/gh/madjin/vrm-samples@master/').join(`http://127.0.0.1:${PC}/raw/madjin/vrm-samples/master/`).split('https://cdn.jsdelivr.net').join(`http://127.0.0.1:${PC}`).split('https://raw.githubusercontent.com').join(`http://127.0.0.1:${PC}/raw`);
  const A = await serve(PA), B = await serve(PB, { root: bt, rewrite: rw }), C = await serve(PC, { root: cdn, base: '/' });
  const b = await require('playwright').chromium.launch({ args: ARGS }), out = { lat: LAT, downMBs: DOWN / 1048576, before: BEFORE, runs: [] };
  try {
    for (let i = 0; i < N; i++) for (const [name, port] of [['before', PB], ['after', PA]]) {
      const r = await measure(b, port, 'stage=1&fresh&q=low', true); out.runs.push({ name, first: r[0], second: r[1] }); console.log(name, JSON.stringify(r)); }
  } finally { await b.close(); await A.close(); await B.close(); await C.close(); }
  const f = path.join(__dirname, '..', 'shots', 'boot_perf.json'); let prev = []; try { prev = JSON.parse(fs.readFileSync(f, 'utf8')); if (!Array.isArray(prev)) prev = [prev]; } catch (e) { /* */ } prev.push(out); fs.writeFileSync(f, JSON.stringify(prev, null, 1));
})();
