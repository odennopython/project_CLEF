// ステージ7 の組 5 の前の谷（rest）の見上げ（docs/137 ST7 §14）を止めたコマで撮る。node tools/stage7_rest.js <名前> [stage=7] [set=3]
//  ?set=<組の 0 始まり> から bot で進め、R.bus の 'mod:rest' が来たら、その 0.0・0.8・1.6・2.4・3.2 秒後を撮る。出力：shots/rest_<名前>_<stage>_<n>.jpg
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => {
  const name = process.argv[2] || 'v', stage = process.argv[3] || '7', set = process.argv[4] || '3';
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=high&stage=${stage}&set=${set}&fresh`);
  await p.evaluate(() => { const R = window.__slice.R; window.__rest = null; R.bus.on('mod:rest', (d) => { if (!window.__rest) window.__rest = { t: R.time.real, d }; }); });
  let ok = false; for (let i = 0; i < 240 && !ok; i++) ok = await p.evaluate(() => { const L = window.__slice; for (let k = 0; k < 30; k++) { L.tick(1 / 60, k === 29); if (window.__rest) return true; } return false; });
  if (!ok) { console.log(JSON.stringify({ rest: false, errs })); await b.close(); return; }
  const out = [];
  for (let n = 0; n < 5; n++) { await p.evaluate((n) => { const L = window.__slice; const k = n ? 48 : 1; for (let i = 0; i < k; i++) L.tick(1 / 60, i === k - 1); }, n);
    const f = `rest_${name}_s${stage}_${n}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f), type: 'jpeg', quality: 82 }); out.push(f); }
  const d = await p.evaluate(() => window.__rest.d); console.log(JSON.stringify({ rest: true, d, out, errs: errs.slice(0, 5) })); await b.close();
})();
