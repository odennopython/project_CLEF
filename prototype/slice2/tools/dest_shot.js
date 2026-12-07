// 向かう先と道の灯（docs/100 §6、js/signs.js）の確かめ：同じコマのまま、倒した組の数だけを替えて撮る。
//   T＝撮る秒（カンマで複数）、DS＝倒した数（既定 0,5,10）、Q＝URL（ステージ）。進みは即座に入れる（なじみを飛ばす）、時計はほぼ止める（1e-4 秒）
//   NAME=x T=6,14 DS=0,5,10 node tools/dest_shot.js → shots/signs/<NAME>_<秒>_<数>.png
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => { const NAME = process.env.NAME || 'dest', OUT = path.join(SLICE2, 'shots', 'signs'); fs.mkdirSync(OUT, { recursive: true });
  const TS = (process.env.T || '6').split(',').map(Number), DS = (process.env.DS || '0,5,10').split(',').map(Number);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, process.env.Q || 'autostart&bot=human&seed=7&fresh&q=high'); let t = 0; const log = [];
  for (const T of TS) {
    while (t < T - 1e-6) { const n = Math.min(60, Math.round((T - t) * 60)); await p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n); t += n / 60; }
    const keep = await p.evaluate(() => { const s = window.__slice.present.signs.st; return [s.done, s.fest, s.tanz]; });
    for (const d of DS) {
      const m = await p.evaluate(([d]) => { const L = window.__slice, s = L.present.signs.st; s.done = d; s.fest = d / s.of; s.tanz = d; for (let i = 0; i < 2; i++) L.tick(1e-4, i === 1);
        return { done: s.done, fest: +s.fest.toFixed(2), D: Math.round(s.festD), reach: Math.round(s.reach), stat: s.stat.fest, info: L.info, mode: L.R.combat.sim() && L.R.combat.sim().mode }; }, [d]);
      m.t = T; m.d = d; log.push(m); await p.screenshot({ path: path.join(OUT, `${NAME}_${T}_${d}.png`) }); }
    await p.evaluate((k) => { const s = window.__slice.present.signs.st; s.done = k[0]; s.fest = k[1]; s.tanz = k[2]; }, keep); }
  console.log(JSON.stringify({ errs, log })); await b.close(); })();
