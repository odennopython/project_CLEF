// 起動して数秒進め、1枚撮る。node tools/smoke.js [query] [seconds] [out.png]
//   神器刀の層（jfx.js）も確かめる 1 本（docs/132 §26）：node tools/smoke.js "autostart&bot=human&seed=7&q=high&sword=yata" 12
//   query に sword= がある時は 6 コマに 1 回描く（描かないと、出ている間だけの物の陰影が組まれず、組めない誤りを拾えない）。出力の jf＝属性の層が出た回数
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => { const b = await launch(); const q = process.argv[2] || 'autostart&bot=human&seed=7&q=high', sec = +(process.argv[3] || 3), out = process.argv[4] || path.join(SLICE2, 'shots', 'smoke.png');
  const { p, errs, loadMs } = await open(b, 390, 844, 1, q);
  const r = await p.evaluate(async (sec) => { const L = window.__slice; if (!L || !L.tick) return { no: 1, err: document.getElementById('err').textContent }; const n = Math.round(sec * 60); const every = /sword=/.test(location.search) ? 6 : 0; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1 || (every && i % every === 0)); const S = L.R.combat.sim(); return { jf: L.fx2 && L.fx2.stat ? L.fx2.stat.jf : undefined, info: L.info, phase: L.R.state.phase, mode: S && S.mode, cam: L.cam.stats(), err: document.getElementById('err').textContent, mem: L.mem(), anims: L.present.stat.anims }; }, sec);
  console.log(JSON.stringify({ loadMs, r, errs: errs.slice(0, 12) }, null, 1)); await p.screenshot({ path: out, timeout: 60000 }).catch((e) => console.log('screenshot skipped:', e.message.split('\n')[0])); await b.close(); })();   // 結果を先に出す（長い 1 本で撮るのが遅れても結果は残る）
