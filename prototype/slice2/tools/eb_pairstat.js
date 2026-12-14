// eb_pairstat.js（docs/161 §13.7、担当 EB）：同時に 2 人（?pair=1）の予兆が、描画のある遊びで何回起き、待ち手がどれだけ読めたかを数える。
//   node tools/eb_pairstat.js <out> <stage:set,stage:set,…> [seeds=7,11] [pairp=1]
//   その組から途中開始（群れを切る mob=0 は付けない）、手で時を進め、組の終わり（victory で止まる）か 90 秒で次へ。
//   予兆ごとに：予兆の頭で読めたか・0.7 倍の内か、打ちまでのコマのうち読めた割合（viewRead）・画の内の割合（inFrameM）、結果。組ごとに：崩れの数・模擬の秒
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => {
  const [out = 'pairstat', list = '4:6', seeds = '7,11', pp = '1'] = process.argv.slice(2);
  const b = await launch(), res = { runs: [] };
  for (const sd of seeds.split(',')) for (const it of list.split(',')) { const [st, set] = it.split(':');
    const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=${sd}&q=low&fresh&noteach&stage=${st}&set=${set}&foe=1&pair=1&pairp=${pp}`);
    await p.evaluate(() => { window.__ps = { pairs: [], gaps: 0, lastMS: -1, cur: null, t0: null, t1: 0 }; });
    let done = false; for (let c = 0; c < 140 && !done; c++) {
      done = await p.evaluate(() => { const L = window.__slice, o = window.__ps; for (let i = 0; i < 60; i++) { L.tick(1 / 60, i % 12 === 11); const S = L.R.combat.sim(); if (!S) continue; if (o.t0 === null) o.t0 = S.gt; o.t1 = S.gt;
          if (S.G && S.mode === 'staggered' && S.modeStart !== o.lastMS) { o.lastMS = S.modeStart; o.gaps++; }
          const a = S.act2; if (a && (!o.cur || o.cur.id !== a.id)) { o.cur = { id: a.id, t0: a.t0, L: +(a.T - a.t0).toFixed(2), r0: !!S.viewRead(a.w.x, a.w.z), in0: !!(S.viewIn && S.viewIn(a.w.x, a.w.z, 0.7)), n: 0, rd: 0, inF: 0, ph: a.w.ph, res: '' }; o.pairs.push(o.cur); }
          if (a && o.cur && o.cur.id === a.id) { o.cur.n++; if (S.viewRead(a.w.x, a.w.z)) o.cur.rd++; if (L.present && L.present.inFrameM ? L.present.inFrameM(a.w.x, a.w.z, 0) : S.viewPart(a.w.x, a.w.z)) o.cur.inF++; }
          if (!a && o.cur && !o.cur.res) o.cur.res = S.lastPairRes || 'done';
          if (S.mode === 'victory' && S.G === null && S.gt - S.modeStart > 2) return true; if (S.done || S.gt - o.t0 > 90) return true; } return false; }).catch(() => true);
      await p.waitForTimeout(40); }
    const o = await p.evaluate(() => window.__ps).catch(() => null);
    res.runs.push({ st: +st, set: +set, seed: +sd, secs: o ? +(o.t1 - o.t0).toFixed(1) : 0, gaps: o ? o.gaps : 0, pairs: o ? o.pairs : [], errs: errs.length });
    console.log(st, set, sd, o ? `秒 ${(o.t1 - o.t0).toFixed(0)} 崩れ ${o.gaps} 予兆 ${o.pairs.length} ` + o.pairs.map((q) => `${q.ph}/${q.r0 ? 'R' : 'n'}${q.in0 ? 'I' : 'o'}/読${q.n ? (100 * q.rd / q.n).toFixed(0) : '-'}%/内${q.n ? (100 * q.inF / q.n).toFixed(0) : '-'}%`).join(' ') : 'err', errs.length);
    await p.close(); }
  fs.writeFileSync(path.join(SLICE2, 'shots', 'pairstat_' + out + '.json'), JSON.stringify(res));
  await b.close();
})();
