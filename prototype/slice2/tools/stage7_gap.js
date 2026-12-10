// ステージ7 のつなぎ目の秒（docs/137 ST7 §17）：組を倒した（set:clear）から次の組の始まり（duel:start）までのゲームの秒を、bot で通して測る。node tools/stage7_gap.js <名前> [追加の問い=]
//  地形あり（既定）と ?terrain=0（平ら）を比べ、上りで間がどれだけ延びるかを見る（統括の目安：つなぎ目あたり +0.5 秒以内）
const { open, launch } = require('./harness');
(async () => {
  const name = process.argv[2] || 'v', extra = process.argv[3] || '';
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=human&seed=7&q=high&stage=7&fresh' + (extra ? '&' + extra : ''));
  await p.evaluate(() => { const L = window.__slice, R = L.R; window.__g = { ev: [], gt: 0 }; R.bus.on('set:clear', (d) => window.__g.ev.push(['clear', d && d.set, window.__g.gt])); R.bus.on('duel:start', (d) => window.__g.ev.push(['start', d && d.set, window.__g.gt, !!(d && d.restart)])); });
  for (let i = 0; i < 900; i++) { const ph = await p.evaluate(() => { const L = window.__slice; for (let k = 0; k < 30; k++) { L.tick(1 / 60, false); window.__g.gt += 1 / 60; } return L.R.state.phase; }); if (ph === 'clear') break; }
  const ev = await p.evaluate(() => window.__g.ev), gaps = [];
  for (let i = 0; i < ev.length; i++) if (ev[i][0] === 'clear') { const nx = ev.slice(i + 1).find((e) => e[0] === 'start'); if (nx) gaps.push({ 組: ev[i][1] + 1, 秒: +(nx[2] - ev[i][2]).toFixed(2), 戻り: nx[3] }); }
  console.log(JSON.stringify({ name, extra, gaps, total: +(ev.length ? ev[ev.length - 1][2] : 0).toFixed(1), errs: errs.slice(0, 5) })); await b.close();
})();
