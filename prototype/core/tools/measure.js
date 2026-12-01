// 核の試作の headless 試験。使い方: node prototype/core/tools/measure.js [runs]
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '..', 'index.html');
const runs = +(process.argv[2] || 300);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 844, height: 390 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url + '?manual&mute');
  const out = {};
  for (const bot of ['novice0', 'novice', 'human', 'expert', 'greedy', 'tapper', 'masher', 'holder']) {
    out[bot] = await p.evaluate(([bot, runs]) => CORE.simulate({ bot, runs, start: 1, seed: 7 }), [bot, runs]);
  }
  const f = (x, d = 2) => x == null ? '-' : (+x).toFixed(d);
  console.log('bot      clear  flawless  time   losses  hold%  press/min  parryOff(ms)  cutCharge  full%  tap%  parry→cut(s)');
  for (const k in out) { const o = out[k]; console.log(k.padEnd(8), f(o.clearRate * 100, 0).padStart(4) + '%', f(o.flawlessRate * 100, 0).padStart(7) + '%', f(o.meanClearTime, 0).padStart(6), f(o.meanLosses).padStart(7), f(o.holdFrac * 100, 0).padStart(5) + '%', f(o.pressesPerMin, 0).padStart(8), (f(o.parryOffMean * 1000, 0) + '±' + f(o.parryOffSd * 1000, 0)).padStart(12), f(o.cutChargeMean).padStart(9), f(o.cutFull * 100, 0).padStart(6), f(o.cutTap * 100, 0).padStart(5), (f(o.parryToCutMean) + '±' + f(o.parryToCutSd)).padStart(12)); }
  for (const k in out) { console.log('\n[' + k + ']'); for (const e in out[k].per) { const q = out[k].per[e]; console.log(' ', e.padEnd(6), 'first', f(q.firstTryWin * 100, 0) + '%', 'win', f(q.winRate * 100, 0) + '%', 'dur', f(q.winDur, 1), 'hits', f(q.hitsPerFight, 1), 'held', f(q.heldHits, 1), 'uke', f(q.uke, 1), 'stall', f(q.stalls, 1), 'parry', f(q.parry, 1), 'ctr', f(q.counter, 1), 'cuts', f(q.cuts, 1), 'guarded', f(q.guarded, 1), 'brk', f(q.breaks, 1), 'whiff', f(q.whiff, 1)); } }
  fs.writeFileSync(path.resolve(__dirname, '..', 'shots', 'measure.json'), JSON.stringify(out, null, 1));
  if (errs.length) console.log('ERRORS', errs);
  await b.close();
})();
