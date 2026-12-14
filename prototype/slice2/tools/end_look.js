// 飆の見た目の門（docs/150 §19、統括 2026-12-14）：本編 7 ステージと飆の辻 1〜10 を、同じ画角・同じ時（組の中、相手と向き合う所）で撮って並べる。
//   node tools/end_look.js [出力のフォルダ=shots/endlook] [辻の数=10]   環境変数 STAGES（既定 1,6,2,3,7,4,5）、EI（本編で撮る戦いの番号。既定 4）、ES（飆の seed、既定 77）、X（足す問い）
//   出力：<フォルダ>/s<N>.png・t<k>.png・look.json。並べは tools/sheet.py で。
const Q = require('./qa_lib.js'), path = require('path'), fs = require('fs');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, '..', 'shots/endlook')), NT = +(process.argv[3] || 10);
const STAGES = process.env.STAGES === '-' ? [] : (process.env.STAGES || '1,6,2,3,7,4,5').split(',').filter(Boolean), EI = +(process.env.EI || 4), ES = process.env.ES || 77, X = process.env.X || '';
fs.mkdirSync(OUT, { recursive: true });
// 戦いの中の向き合い（stalk）まで進めて数コマ描いてから撮る。god：受けた量を 0 に戻す
const until = (p, fn, arg, max) => p.evaluate(([fn, arg, max]) => { const L = window.__slice, f = new Function('L', 'S', 'arg', 'return ' + fn);
  for (let i = 0; i < max; i++) { const S = L.R.combat.sim(); if (S) S.p.P = 0; L.tick(1 / 60, false); const S2 = L.R.combat.sim(); if (f(L, S2, arg)) return { i, ei: S2 && S2.ei, mode: S2 && S2.mode }; } return null; }, [fn, arg, max]);
const settle = (p) => p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 40; i++) { const S = L.R.combat.sim(); if (S) S.p.P = 0; L.tick(1 / 60, i % 4 === 0); } });
(async () => { let b = await Q.launch(); const log = { stages: [], tsuji: [], errs: [] };
  for (const s of STAGES) {
    const r = await Q.openQA(b, `stage=${s}&autostart&seed=7&q=high&noteach${X}`, { init: Q.seed(Q.PROG(), Q.META()) }), p = r.p; await Q.wait(p, 2500);
    for (let i = 0; i < 40; i++) { if (await p.evaluate(() => !!(window.RIDE.combat.sim && window.RIDE.combat.sim()))) break; await Q.wait(p, 500); }
    await p.evaluate(() => window.RIDE.combat.bot(true, 'human'));
    const at = await until(p, 'S && S.ei >= arg && S.mode === "fight"', EI, 60 * 400); await settle(p);
    await Q.shot(p, OUT, 's' + s); log.stages.push({ s, at }); log.errs.push(...r.errs.map((e) => 's' + s + ' ' + e)); await b.close().catch(() => {}); b = await Q.launch();
    console.log('stage', s, JSON.stringify(at));
  }
  // 今の飆の世界（AR6 の部品の並び）：tworld=1 の道を走り、区間が変わるたびに、その区間の真ん中で 1 枚（区間 2〜11、並びは TSEQ、既定 2,3,4,5,1,2,3,4,5,2）。
  //   辻の札の流れ（実時間の待ち）を挟むと速回しで本編のクリアへ抜けるので、ここは世界の見た目だけを撮る（区間ごとの光と空 docs/160 §10 も入る）
  { const SEQ = process.env.TSEQ || '2,3,4,5,1,2,3,4,5,2';
    const r = await Q.openQA(b, `stage=1&tworld=1&tseq=${SEQ}&autostart&seed=7&q=high&noteach${X}`, { init: Q.seed(Q.PROG(), Q.META()) }), p = r.p; await Q.wait(p, 2500);
    for (let i = 0; i < 40; i++) { if (await p.evaluate(() => !!(window.RIDE.combat.sim && window.RIDE.combat.sim()))) break; await Q.wait(p, 500); }
    await p.evaluate(() => window.RIDE.combat.bot(true, 'human'));
    for (let k = 1; k <= NT; k++) {
      const at = await until(p, '(() => { const T = window.RIDE.tsuji, z = window.RIDE.roll.z, q = T.partAtZ(z), f = (T.z0 - z) / T.period - q.n; return q.n === arg + 1 && f > 0.45; })()', k, 60 * 600);
      await settle(p); await Q.shot(p, OUT, 't' + k); const part = await p.evaluate(() => { const T = window.RIDE.tsuji; return T.partAtZ(window.RIDE.roll.z); });
      log.tsuji.push({ k, at, part }); console.log('tsuji', k, JSON.stringify(at), JSON.stringify(part));
    }
    log.errs.push(...r.errs.map((e) => 'tworld ' + e)); }
  fs.writeFileSync(path.join(OUT, 'look.json'), JSON.stringify(log, null, 1)); console.log('errs', log.errs.length); await b.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
