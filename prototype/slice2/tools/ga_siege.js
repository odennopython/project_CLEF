// 守りの区間（siege）の崩れの姿勢を、止めたコマで撮る（統括、docs/135 §14）。node tools/ga_siege.js [set=5]
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
const SET = process.argv[2] || '5';
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 2, `q=low&seed=7&stage=4&set=${SET}&autostart&bot=human&nosave=1`, { live: true });
  await p.evaluate(() => { window.__mc = []; window.RIDE.bus.on('mod:count', (d) => window.__mc.push(d)); });
  const shots = []; let last = -1;
  for (let i = 0; i < 240 && shots.length < 3; i++) { await p.waitForTimeout(250);
    const r = await p.evaluate(() => { const S = window.RIDE.combat.sim && window.RIDE.combat.sim(); const mc = window.__mc; return { n: mc.length ? mc[mc.length - 1].n : -1, of: mc.length ? mc[mc.length - 1].of : 0, ei: S && S.ei, M: !!(S && S.M && S.M.guard) }; });
    if (i % 20 === 0) console.error(i, JSON.stringify(r));
    if (r.n >= 1 && r.n !== last && (r.n === 2 || r.n === r.of - 1 || r.n === 4)) { last = r.n; await p.waitForTimeout(350); const f = path.join(SLICE2, 'shots', 'ga', `siege_${r.n}.png`); await p.screenshot({ path: f }); shots.push({ n: r.n, of: r.of, ei: r.ei }); } }
  const st = await p.evaluate(() => ({ mc: window.__mc.length, siege: !!(window.RIDE.skHeavy || {}).siege }));
  console.log(JSON.stringify({ shots, st, errs: errs.slice(0, 5) })); await b.close(); })();
