// 行列の全更新（Object3D.updateMatrixWorld / updateWorldMatrix）の外側の呼び出しを時間で測り、長い物（既定 5ms 超）の呼び手を集める（docs/127 §8.16）。
//   node tools/perf_umw.js [stage=4] [コマ=6000] [長い ms=5]
const { open } = require('./harness');
const ST = process.argv[2] || '4', N = +(process.argv[3] || 6000), TH = +(process.argv[4] || 5);
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const { p, errs } = await open(b, 120, 260, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}${process.env.XQ ? '&' + process.env.XQ : ''}`);
  const r = await p.evaluate(async ({ N, TH }) => {
    const L = window.__slice, O = L.scene.constructor.prototype.__proto__ && Object.getPrototypeOf(Object.getPrototypeOf(L.scene)); let d = 0, fr = 0;
    const by = {}, frames = [], cur = { ms: 0, n: 0, k: {} }, bigK = [];
    for (const nm of ['updateMatrixWorld', 'updateWorldMatrix']) { const f = O[nm]; O[nm] = function () { if (d) return f.apply(this, arguments); d++; const t = performance.now(); try { return f.apply(this, arguments); } finally { d--; const ms = performance.now() - t; cur.ms += ms; cur.n++; { const s2 = (new Error().stack || '').split('\n').slice(2, 4).map((x) => x.trim().replace(/^at /, '').replace(/\(?https?:\/\/[^/]+\/[^)]*\/(js|vendor)\//, '').replace(/\)$/, '')).join(' ← '); const e = cur.k[s2] || (cur.k[s2] = [0, 0]); e[0]++; e[1] += ms; }
      if (ms > TH) { const s = (new Error().stack || '').split('\n').slice(2, 6).map((x) => x.trim().replace(/^at /, '').replace(/\(?https?:\/\/[^/]+\/[^)]*\/(js|vendor)\//, '').replace(/\)$/, '')).join(' ← '); const k = nm + ' | ' + s; const e = by[k] || (by[k] = { n: 0, ms: 0, max: 0 }); e.n++; e.ms += ms; e.max = Math.max(e.max, ms); frames.push([fr, Math.round(ms), (this.name || this.type || '').slice(0, 20), k.slice(0, 160)]); } } }; }
    const tot = []; for (let i = 0; i < N; i++) { fr = i; cur.ms = 0; cur.n = 0; cur.k = {}; L.tick(1 / 60, i % 10 === 0); tot.push(cur.ms); if (cur.ms > 40) bigK.push([i, Math.round(cur.ms), cur.n, Object.entries(cur.k).sort((a, b) => b[1][1] - a[1][1]).slice(0, 6).map(([k, v]) => v[0] + 'x ' + Math.round(v[1]) + 'ms ' + k.slice(0, 120))]); if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0)); }
    const sorted = tot.slice().sort((a, b) => a - b), top = Object.entries(by).sort((a, b) => b[1].ms - a[1].ms).slice(0, 15).map(([k, v]) => [Math.round(v.ms), v.n, Math.round(v.max), k]);
    const big = tot.map((m, i) => [i, Math.round(m)]).filter((x) => x[1] > 40);
    return { bigK: bigK.sort((a, b) => b[1] - a[1]).slice(0, 8), p50: +sorted[N >> 1].toFixed(1), p99: +sorted[Math.floor(N * 0.99)].toFixed(1), max: Math.round(sorted[N - 1]), big: big.slice(0, 30), top, longest: frames.sort((a, b) => b[1] - a[1]).slice(0, 15) }; }, { N, TH });
  console.log(JSON.stringify({ stage: ST, ...r, errs }, null, 1));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
