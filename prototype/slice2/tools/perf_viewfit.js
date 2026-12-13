// 待ち手の見え方の判定（present.js の viewFit、combat.js の fitOK から）の回数と時間を、コマごとに数える（docs/127 §8.16）。
//   node tools/perf_viewfit.js [stage=4] [コマ=3000]
const { open } = require('./harness');
const ST = process.argv[2] || '4', N = +(process.argv[3] || 3000);
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const { p, errs } = await open(b, 120, 260, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}`);
  const r = await p.evaluate(async ({ N }) => {
    const L = window.__slice, Cm = L.R.combat; const st = { frames: 0, calls: 0, ms: 0, maxCallsF: 0, maxMsF: 0, maxMsCall: 0, hist: {}, worst: [] };
    let fc = 0, fm = 0;
    for (let i = 0; i < N; i++) {
      const S = Cm.sim && Cm.sim(); if (S && S.viewFit && !S.viewFit.__w) { const f = S.viewFit; S.viewFit = function () { const t = performance.now(); try { return f.apply(this, arguments); } finally { const d = performance.now() - t; fc++; fm += d; st.maxMsCall = Math.max(st.maxMsCall, d); } }; S.viewFit.__w = 1; }
      fc = 0; fm = 0; L.tick(1 / 60, i % 10 === 0); st.frames++;
      st.calls += fc; st.ms += fm; if (fc) { const k = fc > 20 ? '>20' : fc > 5 ? '6-20' : fc > 1 ? '2-5' : '1'; st.hist[k] = (st.hist[k] || 0) + 1; }
      st.maxCallsF = Math.max(st.maxCallsF, fc); st.maxMsF = Math.max(st.maxMsF, fm); if (fm > 20) st.worst.push([i, fc, Math.round(fm)]);
      if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0)); }
    st.ms = Math.round(st.ms); st.maxMsF = Math.round(st.maxMsF); st.maxMsCall = +st.maxMsCall.toFixed(1); st.worst = st.worst.sort((a, b) => b[2] - a[2]).slice(0, 12); return st; }, { N });
  console.log(JSON.stringify({ stage: ST, ...r, errs }));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
