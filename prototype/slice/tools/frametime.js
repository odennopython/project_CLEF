// 1コマの時間（swiftshader）。gl.finish は headless の Chromium で待たないことがあるので、描いた後に画面の1画素を読み戻して GPU の仕事を待たせる。
// node tools/frametime.js [q] [frames（, 区切り）] [n]   既定：通常の追走・弾きの直後・一拍の白飛び・斬りの帯・とどめ の各コマで n=5 回
const { open, launch } = require('./harness');
const q = process.argv[2] || 'bot=human&seed=7', F = (process.argv[3] || '700,267,1242,353,2389').split(',').map(Number), n = +(process.argv[4] || 5);
(async () => {
  const b = await launch(); const { p, errs } = await open(b, 960, 540, 1, 'autostart&' + q); const res = [];
  for (const f of [...F].sort((a, z) => a - z)) {
    const r = await p.evaluate(([f, n]) => { const L = window.__slice, gl = L.renderer.getContext(), px = new Uint8Array(4);
      while ((L.f || 0) < f - 1) { L.f = (L.f || 0) + 1; L.tick(1 / 60, false); }
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      const ms = []; for (let i = 0; i < n; i++) { const t0 = performance.now(); L.post.render(L.scene, L.camera); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ms.push(+(performance.now() - t0).toFixed(1)); }
      L.f++; L.tick(1 / 60, true); return { f, ms, calls: L.info.calls, tris: L.info.tris }; }, [f, n]);
    res.push(r);
  }
  console.log(JSON.stringify({ q, size: '960x540', res, errs })); await b.close();
})();
