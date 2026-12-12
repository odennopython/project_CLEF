// 毎コマの重さの内訳（docs/127 §8）：場面の物の数と、tick の中の持ち場ごとの時間（?perfhud の SEC を借りる）を、CPU を遅くせずに測る。
//   node tools/perf_census.js [stage=1] [コマ=600] [問い]   例：node tools/perf_census.js 1 600 'duel=2'
const { open, SLICE2 } = require('./harness');
const ST = process.argv[2] || '1', N = +(process.argv[3] || 600), XQ = process.argv[4] || '';
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const [W, H] = (process.env.VIEW || '195x422').split('x').map(Number);
  const { p, errs } = await open(b, W, H, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}&perfhud${XQ ? '&' + XQ : ''}`);
  const r = await p.evaluate(async (N) => {
    const L = window.__slice, R = L.R, S = L.secMs || {}, sc = L.scene;
    const yieldT = () => new Promise((res) => setTimeout(res, 0));
    for (let i = 0; i < 120; i++) { L.tick(1 / 60, true); if (i % 10 === 0) await yieldT(); }
    for (const k in S) S[k] = 0;
    const per = { tick: 0, n: 0, modes: {} }; const sm = {};
    for (let i = 0; i < N; i++) { const a = performance.now(); L.tick(1 / 60, true); const d = performance.now() - a; per.tick += d; per.n++; const Sg = R.combat.sim(); const m = (Sg ? Sg.mode : '') || R.state.phase; per.modes[m] = (per.modes[m] || 0) + 1; if (i % 10 === 0) await yieldT(); }
    const sec = {}; for (const k in S) sec[k] = +(S[k] / N).toFixed(3);
    // 場面の物の数
    let all = 0, vis = 0, auto = 0, autoW = 0, mesh = 0, skinned = 0, bones = 0; const top = {};
    sc.traverse((o) => { all++; if (o.matrixAutoUpdate) auto++; if (o.matrixWorldAutoUpdate) autoW++; if (o.isMesh) mesh++; if (o.isSkinnedMesh) skinned++; if (o.isBone) bones++; });
    sc.traverseVisible((o) => { vis++; });
    for (const c of sc.children) { let n = 0; c.traverse(() => n++); top[(c.name || c.type) + '#' + sc.children.indexOf(c)] = n; }
    const t0 = performance.now(); for (let i = 0; i < 30; i++) sc.updateMatrixWorld(); const umw = (performance.now() - t0) / 30;
    return { tickMs: +(per.tick / per.n).toFixed(2), modes: per.modes, sec, all, vis, auto, autoW, mesh, skinned, bones, umwMs: +umw.toFixed(2), top: Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 12), calls: L.info.calls, tris: L.info.tris };
  }, N);
  console.log(JSON.stringify(r, null, 1)); if (errs.length) console.log('errs', errs.slice(0, 5));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
