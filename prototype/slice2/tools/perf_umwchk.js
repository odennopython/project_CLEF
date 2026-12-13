// docs/127 §8.3 の確かめ：前の道（乗り物の下を全部作り直す）で、present.js・cam.js の作り直しが、乗り物の下の物の行列（matrixWorld）を 1 つでも変えたかを数える。
//   0 なら、省いた仕事は値を変えていない（前と後で同じ行列＝同じ画・同じ判定）。
//   node tools/perf_umwchk.js [stage=1] [コマ=600] [問い]
const { open } = require('./harness');
const ST = process.argv[2] || '1', N = +(process.argv[3] || 600), XQ = process.argv[4] || '';
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const { p, errs } = await open(b, 120, 260, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}${XQ ? '&' + XQ : ''}`);
  const r = await p.evaluate(async (N) => {
    const L = window.__slice, R = L.R; const nm = (o) => { const a = []; let x = o; while (x && x !== L.ride) { a.push(x.name || x.type); x = x.parent; } return a.reverse().slice(0, 4).join('/'); }; const st = { who: {}, calls: 0, changed: 0, maxDiff: 0, objs: 0, where: {}, modes: {} };
    window.__pf2chk = (ride) => { const list = []; ride.traverse((o) => { if (o !== ride) list.push(o); }); const snap = new Float64Array(list.length * 16); list.forEach((o, i) => snap.set(o.matrixWorld.elements, i * 16));
      ride.updateMatrixWorld(); st.calls++; st.objs = list.length; let ch = 0, md = 0; list.forEach((o, i) => { const e = o.matrixWorld.elements; for (let k = 0; k < 16; k++) { const d = Math.abs(e[k] - snap[i * 16 + k]); if (d > 0) { ch++; if (d > md) md = d; const k2 = nm(o); st.who[k2] = (st.who[k2] || 0) + 1; break; } } });
      if (ch) { st.changed++; st.maxDiff = Math.max(st.maxDiff, md); const w = new Error().stack.split('\n').slice(3, 6).map((x) => x.trim().replace(/.*\/js\//, '')).join(' ← '); st.where[w] = (st.where[w] || 0) + 1; const S = R.combat.sim(); const m = S ? S.mode : R.state.phase; st.modes[m] = (st.modes[m] || 0) + 1; } };
    for (let i = 0; i < N; i++) { L.tick(1 / 60, true); if (R.state.phase === 'clear' || R.state.phase === 'over') break; if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0)); }
    st.who = Object.entries(st.who).sort((a, b) => b[1] - a[1]).slice(0, 25); return st; }, N);
  console.log(JSON.stringify({ stage: ST, q: XQ, r, errs: errs.slice(0, 5) }));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
