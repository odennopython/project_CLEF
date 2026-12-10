// 谷（rest）の画を「決まった時計」で撮る（docs/137 ST7 §16）：前と後の画素差を比べるため。KZ_DIR=<撮る版の slice2> node tools/rest_det.js <名前> [stage=1] [set=3] [出力の場所]
//  ページの初めに Math.random・Date.now・performance.now を決まった値にし（tools/det_clock.js と同じ固め方）、manual の手で進める。UI（#ui）を隠して canvas だけを撮る。
//  R.bus の 'mod:rest' が来たら、その 0.0・0.8・1.6・2.4・3.2 秒後を撮る。出力：shots/det_<名前>_s<stage>_<n>.png
const path = require('path'), { open, launch, SLICE2 } = require(path.join(path.resolve(process.env.KZ_DIR || path.join(__dirname, '..')), 'tools', 'harness'));   // KZ_DIR＝撮る版の slice2（main の写しなど）
const INIT = `(() => { let s = 12345; Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); const t0 = 1000; let k = 0; performance.now = () => t0 + (k += 0.001); Date.now = () => 1765000000000 + Math.floor(k); })();`;   // ST6 の tools/pixel_same.js と同じ固め方（読み込みの前から。docs/137 §8.5）   // performance.now は固めない（起動の待ちが進まなくなる）。進みは manual の tick だけ
(async () => {
  const name = process.argv[2] || 'v', stage = process.argv[3] || '1', set = process.argv[4] || '3', OUT = path.resolve(process.argv[5] || path.join(SLICE2, 'shots'));
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=high&stage=${stage}&set=${set}&fresh`, { init: INIT });
  await p.evaluate(() => { const R = window.__slice.R; window.__rest = null; R.bus.on('mod:rest', (d) => { if (!window.__rest) window.__rest = { d }; }); const c = document.querySelector('canvas'); for (const e of document.body.querySelectorAll('*')) if (e !== c && !e.contains(c)) e.style.visibility = 'hidden'; });   // canvas 以外を隠す（ST6 と同じ）
  let ok = false; for (let i = 0; i < 240 && !ok; i++) ok = await p.evaluate(() => { const L = window.__slice; for (let k = 0; k < 30; k++) { L.tick(1 / 60, k === 29); if (window.__rest) return true; } return false; });
  const out = [];
  if (ok) for (let n = 0; n < 5; n++) { await p.evaluate((n) => { const L = window.__slice; const k = n ? 48 : 1; for (let i = 0; i < k; i++) L.tick(1 / 60, i === k - 1); }, n);
    const f = `det_${name}_s${stage}_${n}.png`; await p.screenshot({ path: path.join(OUT, f) }); out.push(f); }
  const d = ok ? await p.evaluate(() => window.__rest.d) : null; console.log(JSON.stringify({ rest: ok, d, out, errs: errs.slice(0, 5) })); await b.close();
})();
