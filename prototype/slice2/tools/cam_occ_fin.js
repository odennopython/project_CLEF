// とどめの寄せの画の隠れ（CM、docs/155）：bot で通し、とどめ（模擬の mode falling）と寄せの画の間、3 コマに 1 回 L.occ()（人物を効果が覆う割合 ratioD と、0.07 超の時の効果ごとの内訳）を測る。
//   node tools/cam_occ_fin.js [stage=1] [seed=11] [秒=260]   環境変数 Q（問いの足し）。出力：とどめごとの最大と、その時の内訳・寄せの画の何枚目か・人物の画の大きさ
const { open, launch } = require('./harness');
(async () => { const [stage = '1', seed = '11', sec = '260'] = process.argv.slice(2); const b = await launch();
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=${seed}&q=high&fresh&stage=${stage}${process.env.Q ? '&' + process.env.Q : ''}`);
  const out = []; let t = 0;
  while (t < +sec) { const r = await p.evaluate(() => { const L = window.__slice, C = L.cam, R = L.R, res = [];
      for (let k = 0; k < 30; k++) { L.tick(1 / 60, false); const S = R.combat.sim(); if (!S) continue; const fin = S.mode === 'falling' || (C.cine && !C.cine.free);
        if (fin && k % 3 === 0) { L.tick(0, true); const o = L.occ(); if (o && o.charPx > 300) res.push({ t: +R.time.real.toFixed(2), ei: S.ei, r: o.ratioD, by: o.by, px: o.charPx, idx: C.cine ? C.cine.idx : -1, pa: o.pa, mode: S.mode }); } }
      return { t: R.time.real, res }; });
    t = r.t; out.push(...r.res); }
  const byFin = {}; for (const o of out) { const k = o.ei; if (!byFin[k] || o.r > byFin[k].r) byFin[k] = o; }
  const all = Object.values(byFin).sort((a, b) => b.r - a.r);
  console.log(JSON.stringify({ stage, seed, n: out.length, over: all.filter((o) => o.r > 0.12).length, fins: all.length, top: all.slice(0, 8), errs: errs.length }));
  await b.close(); })();
