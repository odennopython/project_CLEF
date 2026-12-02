// 起動して数秒進め、1枚撮る。node tools/smoke.js [query] [seconds] [out.png]
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => { const b = await launch(); const q = process.argv[2] || 'autostart&bot=human&seed=7&q=high', sec = +(process.argv[3] || 3), out = process.argv[4] || path.join(SLICE2, 'shots', 'smoke.png');
  const { p, errs, loadMs } = await open(b, 390, 844, 1, q);
  const r = await p.evaluate(async (sec) => { const L = window.__slice; if (!L || !L.tick) return { no: 1, err: document.getElementById('err').textContent }; const n = Math.round(sec * 60); for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); const S = L.R.combat.sim(); return { info: L.info, phase: L.R.state.phase, mode: S && S.mode, cam: L.cam.stats(), err: document.getElementById('err').textContent, mem: L.mem(), anims: L.present.stat.anims }; }, sec);
  await p.screenshot({ path: out }); console.log(JSON.stringify({ loadMs, r, errs: errs.slice(0, 12) }, null, 1)); await b.close(); })();
