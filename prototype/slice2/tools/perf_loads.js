// 遊びの最中に「何が・いつ・どこから」読み込まれ、解かれるか（fetch・Blob・createObjectURL・画像の解き・Worker へ送る物）の一覧（docs/127 §8.17、統括 2026-12-13）。
//   node tools/perf_loads.js [stage=1] [コマ=7500]   出力：コマ・遊びの秒・種類・名（URL の末尾）・大きさ・呼び手（slice2/js の上から 3 つ）・そのコマの js の ms
const { open } = require('./harness');
const ST = process.argv[2] || '1', N = +(process.argv[3] || 7500);
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const INIT = () => {
    const W = window.__ld = { rows: [], f: -1, t: 0 };
    const who = () => (new Error().stack || '').split('\n').slice(2).filter((x) => /slice2\/js\//.test(x)).slice(0, 3).map((x) => x.trim().replace(/^at /, '').replace(/\(?https?:\/\/[^)]*\/js\//, '').replace(/\)$/, '')).join(' ← ');
    const nm = (u) => String(u && (u.url || u) || '').replace(/^.*\/(assets|js|vendor)\//, '$1/').slice(-80);
    const add = (k, name, size) => W.rows.push({ f: W.f, t: W.t, k, name, size: size || 0, who: who() });
    const F = window.fetch; window.fetch = function (u) { add('fetch', nm(u)); return F.apply(this, arguments); };
    const CU = URL.createObjectURL; URL.createObjectURL = function (o) { add('objURL', o && o.type || '', o && o.size); return CU.apply(this, arguments); };
    const B = window.Blob; window.Blob = function (parts, o) { const r = new B(parts, o); add('Blob', o && o.type || '', r.size); return r; }; window.Blob.prototype = B.prototype;
    const CIB = window.createImageBitmap; if (CIB) window.createImageBitmap = function (src) { add('bitmap', src && (src.type || src.constructor && src.constructor.name) || '', src && src.size); return CIB.apply(this, arguments); };
    const WP = Worker.prototype.postMessage; Worker.prototype.postMessage = function (m) { add('worker', (m && (m.type || m.kind || m.op)) || typeof m, 0); return WP.apply(this, arguments); };
    const IS = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'); Object.defineProperty(HTMLImageElement.prototype, 'src', { set(v) { add('img', nm(v)); IS.set.call(this, v); }, get() { return IS.get.call(this); } });
  };
  const bw = { newPage: async (o) => { const c = await b.newContext(o); await c.addInitScript(INIT); return c.newPage(); } };   // harness の open は browser.newPage を呼ぶ：読み込みの前に見張りを差す
  const { p, errs } = await open(bw, 120, 260, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}${process.env.XQ ? '&' + process.env.XQ : ''}`);
  const r = await p.evaluate(async ({ N }) => {
    const L = window.__slice, W = window.__ld, js = []; const pre = W.rows.length;
    for (let i = 0; i < N; i++) { W.f = i; W.t = +(i / 60).toFixed(2); const t0 = performance.now(); L.tick(1 / 60, i % 10 === 0); js.push(performance.now() - t0); if (i % 5 === 0) { W.f = i + 0.5; await new Promise((r) => setTimeout(r, 0)); } }
    const bm = new Set(), tx = new Set(); L.scene.traverse((o) => { for (const m of [].concat(o.material || [])) for (const v of Object.values(m)) if (v && v.isTexture) { tx.add(v); if (typeof ImageBitmap !== 'undefined' && v.image instanceof ImageBitmap) bm.add(v.image); } }); let bmB = 0; for (const im of bm) bmB += im.width * im.height * 4;
    const mem = { sceneTex: tx.size, bitmaps: bm.size, bitmapMB: +(bmB / 1e6).toFixed(1), tex: L.renderer.info.memory.textures, geo: L.renderer.info.memory.geometries, heapMB: performance.memory ? +(performance.memory.usedJSHeapSize / 1e6).toFixed(1) : null }; return { mem, img: window.__kzImg, before: pre, rows: W.rows.slice(pre).map((x) => Object.assign(x, { js: Math.round(js[Math.floor(x.f)] || 0) })) }; }, { N });
  console.log(JSON.stringify({ stage: ST, frames: N, ...r, errs }));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
