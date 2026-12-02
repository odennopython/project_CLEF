// 風の試作の headless 模擬。使い方: node prototype/kaze/tools/measure.js [runs]
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '..', 'index.html');
const runs = +(process.argv[2] || 200);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(url + '?manual&mute');
  const out = {};
  for (const bot of ['novice', 'human', 'expert', 'still', 'mover', 'masher', 'runner']) {
    const n = bot === 'masher' || bot === 'runner' ? Math.min(runs, 20) : runs;
    out[bot] = await p.evaluate(([bot, n]) => KAZE.simulate({ bot, runs: n, seed: 7 }), [bot, n]);
  }
  const f = (x, d = 2) => x == null ? '-' : (+x).toFixed(d);
  console.log('bot      clear flawless  time  losses | reach near  mid  far  dMean  dSd  pSpd  eSpd axis°/s camMax°/s | per-enemy win% (dur s)');
  for (const k in out) { const o = out[k]; console.log(k.padEnd(8), (f(o.clear * 100, 0) + '%').padStart(5), (f(o.flawless * 100, 0) + '%').padStart(7), f(o.time, 0).padStart(6), f(o.losses).padStart(6), '|', f(o.dist.reach * 100, 0).padStart(4), f(o.dist.near * 100, 0).padStart(4), f(o.dist.mid * 100, 0).padStart(4), f(o.dist.far * 100, 0).padStart(4), f(o.dMean).padStart(6), f(o.dSd).padStart(5), f(o.pSpeed).padStart(5), f(o.eSpeed).padStart(5), f(o.axisDeg, 0).padStart(6), f(o.camMaxDeg, 0).padStart(8), '  |', Object.entries(o.per).map(([e, q]) => `${e} ${f(q.win * 100, 0)}% (${f(q.dur, 0)})`).join('  '), o.timeouts ? ' timeouts ' + o.timeouts : ''); }
  for (const k in out) console.log('[' + k + ']', JSON.stringify(out[k].stats));
  fs.writeFileSync(path.resolve(__dirname, '..', 'shots', 'measure.json'), JSON.stringify(out, null, 1));
  console.log(errs.length ? 'ERRORS ' + JSON.stringify(errs) : 'console errors: 0');
  await b.close();
})();
