// 質感の式の重さ（docs/78 §46）：swiftshader（CPU 描画）での 1 コマの描画時間を、同じ視点で何度も測る。
//   node tools/tex_perf.js <ステージ> <画質 high|low> [extraQuery]  例：node tools/tex_perf.js 3 low tex=0
//   戦いの途中（tick 600 コマ）で止め、そのカメラで post.render を N 回（既定 24）。GPU の完了は 1 画素の readPixels で待つ（gl.finish だけでは待たない＝1ms 台の偽の値になった）。中央値・最小・平均（ms）を出す。
//   画素比は DPR（既定 1。390×844）。swiftshader の絶対値は実機（A12）と無関係で、見るのは「式を足した前後の差」だけ。
const { open, launch } = require('./harness');
(async () => { const b = await launch(), st = process.argv[2] || '1', q = process.argv[3] || 'high', ex = process.argv[4] || '', N = +(process.env.N || 24), dpr = +(process.env.DPR || 1);
  const { p, errs } = await open(b, 390, 844, dpr, `autostart&bot=human&seed=7&q=${q}&fresh&noauto&stage=${st}${ex ? '&' + ex : ''}`);
  const r = await p.evaluate(async (N) => { const L = window.__slice; for (let i = 0; i < 600; i++) L.tick(1 / 60, i === 599);
    const gl = L.renderer.getContext(), px = new Uint8Array(4), ts = []; const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); for (let i = 0; i < 3; i++) { L.post.render(L.scene, L.camera); sync(); }
    for (let i = 0; i < N; i++) { const t0 = performance.now(); L.post.render(L.scene, L.camera); sync(); ts.push(performance.now() - t0); }
    ts.sort((a, b) => a - b); const sum = ts.reduce((a, b) => a + b, 0); return { med: +ts[ts.length >> 1].toFixed(1), min: +ts[0].toFixed(1), avg: +(sum / ts.length).toFixed(1), calls: L.info.calls, tris: L.info.tris, q: L.Q.name }; }, N);
  console.log(JSON.stringify({ stage: st, q, ex, ...r, errs: errs.length })); await b.close(); })();
