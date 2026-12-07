// 色調の段（grade.js、docs/96）の重さ：同じコマを N 回描き、grade の切／入／版ずれ中で 1 回の描画の時間を比べる（swiftshader＝CPU で画素を塗るので、画素の ALU の差がそのまま時間に出る）。
//  node tools/grade_cost.js [ステージ=1] [N=40] [画質=high]。GPU のメモリは post.bytes と L.mem().rtMB を前後で出す（新しい描画先が無いこと）
const { open, launch } = require('./harness');
(async () => { const b = await launch(), st = process.argv[2] || '1', N = +(process.argv[3] || 40), q = process.argv[4] || 'high';
  const { p, errs } = await open(b, 390, 844, 2, `autostart&seed=11&q=${q}&noteach&fresh&stage=${st}`);
  const r = await p.evaluate(async (N) => { const L = window.__slice, P = L.post, G = P.grade, gl = L.renderer.getContext(); for (let i = 0; i < 200; i++) L.tick(1 / 60, i % 20 === 0);
    const rt0 = L.mem().rtMB, by0 = P.bytes; const tk = G.tick;
    const run = (on, split) => { G.on = on; G.tick = () => { tk(0); P.fx.uSplit.value.z = split; }; const px = new Uint8Array(4);
      for (let i = 0; i < 4; i++) P.render(L.scene, L.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const t0 = performance.now(); for (let i = 0; i < N; i++) P.render(L.scene, L.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t0) / N; };
    const o = {}; for (let k = 0; k < 3; k++) { for (const [nm, on, sp] of [['off', false, 0], ['on', true, 0], ['split', true, 0.005]]) (o[nm] = o[nm] || []).push(run(on, sp)); }
    // 後処理だけの時間（場面の描画を外す）：scene を空にして同じ比較
    const E = new L.THREE.Scene(); const run2 = (on, split) => { G.on = on; G.tick = () => { tk(0); P.fx.uSplit.value.z = split; }; const px = new Uint8Array(4); for (let i = 0; i < 4; i++) P.render(E, L.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const t0 = performance.now(); for (let i = 0; i < N; i++) P.render(E, L.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t0) / N; };
    const e = {}; for (let k = 0; k < 3; k++) for (const [nm, on, sp] of [['off', false, 0], ['on', true, 0], ['split', true, 0.005]]) (e[nm] = e[nm] || []).push(run2(on, sp));
    G.tick = tk; G.on = true; const med = (a) => +a.slice().sort((x, y) => x - y)[1].toFixed(2);
    return { size: L.size, frameMs: { off: med(o.off), on: med(o.on), split: med(o.split) }, postOnlyMs: { off: med(e.off), on: med(e.on), split: med(e.split) }, rtMB: [rt0, L.mem().rtMB], postBytes: [by0, P.bytes] }; }, N);
  console.log(JSON.stringify({ stage: st, q, ...r, errs })); await b.close(); })();
