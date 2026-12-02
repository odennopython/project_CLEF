// 決め打ちの場面を撮る（bot なし。模擬の入口を時刻どおりに呼ぶ）：見切り→縦回転→反撃、一拍→回転の反撃。node tools/scen.js [duel]
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=11&q=high&noteach&duel=${process.argv[2] || 1}`);
  const shot = (n) => p.screenshot({ path: path.join(SLICE2, 'shots', n) });
  const until = (cond, max = 1500) => p.evaluate(([c, max]) => { const L = window.__slice, S = () => L.R.combat.sim(), f = new Function('S', 'return ' + c); for (let i = 0; i < max; i++) { L.tick(1 / 60, false); if (f(S())) { L.tick(1 / 60, true); return true; } } return false; }, [cond, max]);
  const tick = (n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
  const act = (code) => p.evaluate((c) => { const S = window.__slice.R.combat.sim(); new Function('S', c)(S); }, code);
  // 見切り：刃が届く 0.1 秒前に右へはじく → 縦回転 → 上で反撃
  await until("S.action && !S.action.resolved && !S.action.peril && S.action.move.shape !== 'arc' || (S.action && !S.action.resolved && S.gt >= S.action.T - 0.1)");
  await until("S.action && !S.action.resolved && S.gt >= S.action.T - 0.1"); await act("S.flick('R')"); await tick(3); await shot('sc_00_dodge.png');
  await until("S.stats.mikiri > 0 || !S.action", 60); for (const [i, n] of [[6, 'a'], [14, 'b'], [14, 'c'], [14, 'd']]) { await tick(i); await shot(`sc_01_mikiri_${n}.png`); }
  await act("S.flick('U')"); for (const [i, n] of [[8, 'a'], [12, 'b'], [14, 'c']]) { await tick(i); await shot(`sc_02_counter_${n}.png`); }
  // 一拍：届く 0.02 秒前に下へはじく → 上で回転の反撃
  await until("S.mode === 'stalk'", 600); await until("S.action && !S.action.resolved && !S.action.peril && S.gt >= S.action.T - 0.02", 3000); await act("S.flick('D')"); await until("S.stats.perfect > 0 || S.stats.parry > 0", 30); await tick(2); await shot('sc_03_perfect_a.png'); await tick(10); await shot('sc_03_perfect_b.png');
  await act("S.flick('U')"); for (const [i, n] of [[10, 'a'], [14, 'b'], [16, 'c']]) { await tick(i); await shot(`sc_04_spin_${n}.png`); }
  const st = await p.evaluate(() => { const L = window.__slice; return { stats: L.R.combat.sim().stats, occ: L.occ(), err: document.getElementById('err').textContent }; }); console.log(JSON.stringify(st), JSON.stringify(errs)); await b.close(); })();
