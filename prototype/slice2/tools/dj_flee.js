// 逃げ続ける人（bot=runner：指を後ろへ引き続ける）に、相手の打ちが届くか（docs/154 §28、統括 2026-12-14）。node tools/dj_flee.js [秒=120] [足す query]
//   一騎討ちを手で 1/60 秒ずつ進め、追い（chase）・相手の打ち（strike）・主人公への当たり（hit）・負け までを数える
const { open, launch } = require('./harness');
const SEC = +(process.argv[2] || 120), EXTRA = process.argv[3] || '';
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `q=low&stage=1&autostart=1&seed=7&bot=runner${EXTRA ? '&' + EXTRA : ''}`, {});
  const r = await p.evaluate((SEC) => { const L = window.__slice, R = window.RIDE, n = { chase: 0, chaseEnd: 0, strike: 0, hit: 0, whiff: 0, parry: 0 }, ev = []; let lost = null;
    R.bus.on('k', (e) => { if (!e) return; if (e.type in n) n[e.type]++; if (/^(chase|chaseEnd|hit)$/.test(e.type) && ev.length < 40) { const S = R.combat.sim(); ev.push(e.type + '@' + S.gt.toFixed(1) + (S.dirPE ? ' d' + S.dirPE().d.toFixed(1) : '')); } });
    for (let i = 0; i < SEC * 60; i++) { L.tick(1 / 60, false); const S = R.combat.sim(); if (S && S.hold) { S.hold = null; n.holds = (n.holds || 0) + 1; }   /* 教えの止め（初めの弾き等）は、逃げる人が答えずに閉じた形で外す */ if (S && S.mode === 'defeat' && lost == null) { lost = +S.gt.toFixed(1); break; } if (S && S.fightOver && !n.overAt) n.overAt = S.gt.toFixed(1) + ':' + S.mode; }
    const S = R.combat.sim(); return { n, lost, gt: +S.gt.toFixed(1), mode: S.mode, ev: ev.slice(0, 24) }; }, SEC);
  console.log(JSON.stringify(r), 'errs=' + errs.length); await b.close(); })();
