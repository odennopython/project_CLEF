// 遊びの最中に、どの関数がどれだけ物を作るか（GC の止まりの元、docs/127 §8.19）。CDP の HeapProfiler の標本（既定 32KB おき）を、関数ごとの作った量に足す。
//   node tools/perf_alloc.js [stage=6] [コマ=3000] [始めに飛ばすコマ=600]
const { open } = require('./harness');
const ST = process.argv[2] || '6', N = +(process.argv[3] || 3000), SKIP = +(process.argv[4] || 600);
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const { p, errs } = await open(b, 195, 422, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}${process.env.XQ ? '&' + process.env.XQ : ''}`);
  const tickN = (n) => p.evaluate(async (n) => { const L = window.__slice; for (let i = 0; i < n; i++) { L.tick(1 / 60, i % 10 === 0); if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0)); } }, n);
  await tickN(SKIP);
  const cdp = await p.context().newCDPSession(p); await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 32768, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  await tickN(N);
  const { profile } = await cdp.send('HeapProfiler.stopSampling');
  const self = {}, tot = { b: 0 };
  const walk = (n, chain) => { const f = n.callFrame, nm = (f.functionName || '(anon)') + '@' + (f.url || '').replace(/^.*\/(js|vendor)\//, '$1/').replace(/^.*\/build\//, '') + ':' + (f.lineNumber + 1);
    const ch = /slice2\/js\//.test(f.url || '') ? [nm].concat(chain).slice(0, 3) : chain;
    if (n.selfSize) { const k = nm + (ch.length && ch[0] !== nm ? '  ← ' + ch.slice(0, 2).join(' ← ') : ''); self[k] = (self[k] || 0) + n.selfSize; tot.b += n.selfSize; }
    for (const c of n.children || []) walk(c, ch); };
  walk(profile.head, []);
  const top = Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => [+(v / 1e6).toFixed(1), k]);
  console.log(JSON.stringify({ stage: ST, frames: N, MB: +(tot.b / 1e6).toFixed(1), perFrameKB: +(tot.b / N / 1e3).toFixed(1), top, errs: errs.slice(0, 3) }, null, 1));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
