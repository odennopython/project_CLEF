// 残心の寄り（docs/126 §12）の間の予算：ボスへの最後のとどめの後を毎コマ描いて、描く回数・三角形の最大を、寄り有り（既定）と無し（?swzan=0）で比べる。
//   node tools/sw126_zanbudget.js [ステージ,…=1,2,3,4,5] [足す引数]     出力：ステージごとに、とどめの後 3 秒の最大と、寄りが掛かっているコマだけの最大
const { open, launch } = require('./harness');
const STS = (process.argv[2] || '1,2,3,4,5').split(','), XQ = process.argv[3] ? '&' + process.argv[3] : '';
(async () => { const b = await launch();
  for (const st of STS) for (const zq of (process.env.ZQ !== undefined ? [process.env.ZQ] : ['', '&swzan=0'])) { const { p, errs } = await open(b, 390, 844, 1, `stage=${st}&set=boss&autostart&seed=7&q=high&noteach&fresh&nosave=1${zq}${XQ}`);
    await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 1500; i++) { L.tick(1 / 60, i % 8 === 0); const S = L.R.combat.sim(); if (S && S.mode === 'stalk') break; } for (let i = 0; i < 20; i++) L.tick(1 / 60, true); const S = L.R.combat.sim(); if (S.E && S.E.phases) S.phase = S.E.phases; S.devKill(); });
    const r = await p.evaluate(() => { const L = window.__slice, o = { calls: 0, tris: 0, atC: 0, atT: 0, zCalls: 0, zTris: 0, zAt: 0, zN: 0, sim: 0, cut: 0 };
      for (let f = 1; f <= 180; f++) { L.tick(1 / 60, true); const i = L.info, z = window.RIDE.swords.sujiState(), cb = L.cityLod && L.cityLod.CB;
        if (i.calls > o.calls) { o.calls = i.calls; o.atC = f; } if (i.tris > o.tris) { o.tris = i.tris; o.atT = f; }
        if (z.zanK > 0) { o.zN++; o.zCalls = Math.max(o.zCalls, i.calls); if (i.tris > o.zTris) { o.zTris = i.tris; o.zAt = f; } } } return o; });
    console.log(`S${st}${zq ? ' 寄り無し' : ' 寄り有り'}`, JSON.stringify(r), errs.length ? 'errs ' + errs.length : ''); await p.context().close(); }
  await b.close(); })();
