// 自動画質の確かめ（headless）：コマの間隔を作り物で流し込み、梯子を下りる順と止まり方を見る。docs/75 §10。
// node tools/autoq.js   （1）重い（34ms から段ごとに 2.5ms 速くなる）→ 18.5ms を切る段まで下りる、（2）30fps 上限（33.3ms で下げても変わらない）→2段下げて変わらないので戻して止まる、（3）軽い（16.7ms）→下げない、（4）?q=mid は自動なし
const { open, launch } = require('./harness');
(async () => {
  const b = await launch(), out = {};
  const run = async (name, q, fn) => { const { p, errs } = await open(b, 640, 360, 1, 'autostart&noauto=0&' + q); await p.evaluate(() => { try { localStorage.removeItem('slice.autoq'); } catch (e) {} });
    const r = await p.evaluate(fn); r.errs = errs; out[name] = r; await p.close(); };
  await run('heavy', 'q=auto', () => { const L = window.__slice; for (let i = 0; i < 4000; i++) L.autoFeed(Math.max(14, 34 - 2.5 * L.Q.level)); return { log: L.auto.log, end: L.Q.name, msaa: L.opt.msaa, size: L.size, u: { lite: L.U.uCloudLite.value, near: L.U.uDetailNear.value, baked: L.U.uCloudBaked.value, sh: L.U.uShadowN.value }, city: L.CITY, highClouds: L.highClouds && { ms: L.highClouds.ms, MB: L.highClouds.bytes / 1048576 } }; });
  await run('cap30', 'q=auto', () => { const L = window.__slice; for (let i = 0; i < 3000; i++) L.autoFeed(33.3); return { log: L.auto.log, end: L.Q.name, on: L.auto.on }; });
  await run('light', 'q=auto', () => { const L = window.__slice; for (let i = 0; i < 3000; i++) L.autoFeed(16.7); return { log: L.auto.log, end: L.Q.name, on: L.auto.on }; });
  await run('fixedMid', 'q=mid', () => { const L = window.__slice; for (let i = 0; i < 3000; i++) L.autoFeed(40); return { log: L.auto.log, end: L.Q.name, on: L.auto.on, msaa: L.opt.msaa }; });
  console.log(JSON.stringify(out, null, 1)); await b.close();
})();
