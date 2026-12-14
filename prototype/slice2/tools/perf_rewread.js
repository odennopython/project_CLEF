// 飆の負けの画：GPU に持った巻き戻しの絵 25 枚を readPixels で読んで 2D の絵にする重さ（docs/127 §8.28）。
//   god=1 の通しでは負けないので抜ける所を、1 度だけ別に測る。?tsuji=1&dev=1&god=1 で遊びを回して 25 枚を貯め、R.end.showLose() を 1 度呼ぶ。
//   node tools/perf_rewread.js [遊びの秒=20]   環境変数 VIEW（既定 195x422）、Q（足す問い）
const { open } = require('./harness');
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const [VW, VH] = (process.env.VIEW || '195x422').split('x').map(Number), SEC = +(process.argv[2] || 20);
  const { p, errs } = await open(b, VW, VH, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=1&tsuji=1&dev=1&god=1${process.env.Q ? '&' + process.env.Q : ''}`);
  const r = await p.evaluate(async (SEC) => {
    const L = window.__slice, R = L.R, gl = L.renderer.getContext(), rp = [];
    for (let i = 0; i < SEC * 60; i++) { L.tick(1 / 60, true); if (i % 10 === 0) await new Promise((r) => setTimeout(r, 0)); }
    { const t0 = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); window.__syncMs = performance.now() - t0; }   // 溜まった描きを先に待つ（待たないと最初の 1 枚に、それまでの描き全部の待ちが入る）
    await new Promise((r) => setTimeout(r, 200));
    const o = gl.readPixels; gl.readPixels = function () { const t0 = performance.now(); const x = o.apply(this, arguments); rp.push(performance.now() - t0); return x; };
    const pd = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING);
    const before = R.end.rew(); const t0 = performance.now(); R.end.showLose(); const ms = performance.now() - t0; gl.readPixels = o;
    const sorted = rp.slice().sort((a, b) => a - b);
    return { gpu: before.gpu, held: before.t.length, shots: before.shots, showLoseMs: +ms.toFixed(1), reads: rp.length, readSum: +rp.reduce((a, b) => a + b, 0).toFixed(1), readMed: +(sorted[sorted.length >> 1] || 0).toFixed(2), readMax: +(sorted[sorted.length - 1] || 0).toFixed(2), first: +(rp[0] || 0).toFixed(2), syncMs: +window.__syncMs.toFixed(1), fbSame: gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING) === pd };
  }, SEC);
  console.log(JSON.stringify(Object.assign(r, { errs: errs.slice(0, 5) })));
  await b.close();
})();
