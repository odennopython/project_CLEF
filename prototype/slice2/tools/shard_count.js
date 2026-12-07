// 得物の破片（js/signs.js の shards）が遊びの中で実際に出ているかを数える：T 秒まで 1/60 秒ずつ進め、5 秒ごとに数と崩れを書く。
//   T=40 Q=... node tools/shard_count.js
const { open, launch } = require('./harness');
(async () => { const T = +(process.env.T || 40); const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, process.env.Q || 'autostart&bot=human&seed=7&fresh&q=high'); const log = [];
  for (let t = 0; t < T; t += 5) { const r = await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 300; i++) L.tick(1 / 60, i === 299); const s = L.present.signs.st, c = [...s.crack.values()].map((c) => +c.v.toFixed(2));
      return { shards: s.stat.shards || 0, crack: c, mode: L.R.combat.sim() && L.R.combat.sim().mode }; }); log.push([t + 5, r]); }
  console.log(JSON.stringify({ errs, log })); await b.close(); })();
