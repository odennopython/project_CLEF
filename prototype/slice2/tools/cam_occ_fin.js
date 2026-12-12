// とどめの寄せの画の隠れ（CM、docs/155）：bot で通し、とどめ（模擬の mode falling）と寄せの画の間、3 コマに 1 回 L.occ()（人物を効果が覆う割合 ratioD と、0.07 超の時の効果ごとの内訳）を測る。
//   覆う時間：とどめごとに、0.12 を越えた区間（2 コマ刻み＝1/30 秒）の最長と合計。
//   node tools/cam_occ_fin.js [stage=1] [seed=11] [秒=260]   環境変数 Q（問いの足し）。出力：とどめごとの最大と、その時の内訳・寄せの画の何枚目か・人物の画の大きさ
const { open, launch } = require('./harness');
(async () => { const [stage = '1', seed = '11', sec = '260'] = process.argv.slice(2); const b = await launch();
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=${seed}&q=high&fresh&stage=${stage}${process.env.Q ? '&' + process.env.Q : ''}`);
  const out = []; let t = 0;
  while (t < +sec) { const r = await p.evaluate(() => { const L = window.__slice, C = L.cam, R = L.R, res = [];
      for (let k = 0; k < 30; k++) { L.tick(1 / 60, false); const S = R.combat.sim(); if (!S) continue; const fin = S.mode === 'falling' || (C.cine && !C.cine.free);
        if (fin && k % 2 === 0) { L.tick(0, true); const o = L.occ(); if (o && o.charPx > 300) res.push({ t: +R.time.real.toFixed(2), ei: S.ei, r: o.ratioD, by: o.by, px: o.charPx, idx: C.cine ? C.cine.idx : -1, pa: o.pa, mode: S.mode }); } }
      return { t: R.time.real, res }; });
    t = r.t; out.push(...r.res); }
  const byFin = {}; for (const o of out) { const k = o.ei; if (!byFin[k] || o.r > byFin[k].r) byFin[k] = Object.assign({}, o); }
  const dur = {}; let prev = null; for (const o of out) { const d = dur[o.ei] || (dur[o.ei] = { run: 0, longest: 0, total: 0 }); const over = o.r > 0.12, cont = prev && prev.ei === o.ei && o.t - prev.t < 0.06;
    if (over) { d.total += 1 / 30; d.run = (cont && prev.r > 0.12 ? d.run : 0) + 1 / 30; d.longest = Math.max(d.longest, d.run); } prev = o; }
  for (const k in byFin) { byFin[k].overLongest = +dur[k].longest.toFixed(3); byFin[k].overTotal = +dur[k].total.toFixed(3); }
  const all = Object.values(byFin).sort((a, b) => b.r - a.r);
  console.log(JSON.stringify({ stage, seed, n: out.length, over: all.filter((o) => o.r > 0.12).length, fins: all.length, longestMax: Math.max(...all.map((o) => o.overLongest)), longest: all.map((o) => o.overLongest), top: all.slice(0, 8), errs: errs.length }));
  await b.close(); })();
