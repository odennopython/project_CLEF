// 遊びの最中に毎コマ作って捨てている物（GC の元）を、作った関数ごとに数える（docs/127 §8）。
//   node tools/perf_alloc.js [stage=1] [コマ=600] [問い]   CDP の HeapProfiler の標本（32KB おき）で、N コマの間に割り当てたバイトを関数ごとに
const { open } = require('./harness');
const ST = process.argv[2] || '1', N = +(process.argv[3] || 600), XQ = process.argv[4] || '';
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const { p, errs } = await open(b, 120, 260, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}${XQ ? '&' + XQ : ''}`);
  const cdp = await p.context().newCDPSession(p.shellPage || p);
  await p.evaluate(async () => { const L = window.__slice; for (let i = 0; i < 120; i++) { L.tick(1 / 60, true); if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0)); } });
  await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  const r = await p.evaluate(async (N) => { const L = window.__slice; const modes = {}; for (let i = 0; i < N; i++) { L.tick(1 / 60, true); const S = L.R.combat.sim(), m = (S && S.mode) || L.R.state.phase; modes[m] = (modes[m] || 0) + 1; if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0)); } return modes; }, N);
  const { profile } = await cdp.send('HeapProfiler.stopSampling');
  const by = {}; let tot = 0;
  const walk = (n, chain) => { const cf = n.callFrame, nm = (cf.functionName || '(anon)') + '@' + (cf.url || '').split('/').pop() + ':' + (cf.lineNumber + 1); const self = n.selfSize || 0; tot += self;
    if (self) { const own = chain.concat(nm).reverse().find((x) => /@(?!three|three-vrm)[a-z_0-9]+\.js:/.test(x) && !/three\.(core|module)|three-vrm/.test(x)) || nm; const k = nm + (own !== nm ? ' ← ' + own : ''); by[k] = (by[k] || 0) + self; }
    for (const c of n.children || []) walk(c, chain.concat(nm)); };
  walk(profile.head, []);
  const top = Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => [+(v / N / 1024).toFixed(1) + 'KB/コマ', k]);
  console.log(JSON.stringify({ stage: ST, modes: r, totalKBperFrame: +(tot / N / 1024).toFixed(1), top, errs: errs.slice(0, 3) }, null, 1));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
