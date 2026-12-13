// 長いコマの「combat の間」を、出来事（R.bus）の受け手ごとの時刻の印（performance.mark/measure）で割る（docs/127 §8.21）。
//   node tools/perf_mark.js [stage=6] [game秒=75] [名=mark]   環境変数 Q・VIEW（既定 195x422）。標本の profiler は使わない（CPU は遅くしない）。
//   ・R.bus.emit の受け手を 1 つずつ包み、5ms を越えた受け手を（出来事・受け手の頭の文・ms・コマ）で記録する。
//   ・R.combat.update も包み、40ms を越えたコマは、その中の受け手の時間の和と残り（受け手の外＝combat 本体）を出す。
const { open, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const ST = process.argv[2] || '6', LIMIT = +(process.argv[3] || 75), NAME = process.argv[4] || 'mark';
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const q = `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}${process.env.Q ? '&' + process.env.Q : ''}`;
  const [VW, VH] = (process.env.VIEW || '195x422').split('x').map(Number);
  const init = () => { const M = window.__mk = { f: 0, lis: [], big: [], cur: null }; const R = window.RIDE = window.RIDE || {}; let bus; const W = new WeakMap();
    Object.defineProperty(R, 'bus', { configurable: true, get: () => bus, set: (v) => { bus = v; const on0 = v.on; v.on = function (e, f) { const g = function (d) { const t0 = performance.now(); const r = f(d); const ms = performance.now() - t0; if (ms > 5) M.lis.push({ f: M.f, e, ms: +ms.toFixed(1), src: String(f).slice(0, 90) }); if (M.cur) M.cur.lis.push([e, +ms.toFixed(1), String(f).slice(0, 60)]); return r; }; W.set(f, g); on0.call(this, e, g); return f; };
      const off0 = v.off; v.off = function (e, f) { return off0.call(this, e, W.get(f) || f); }; } }); };   // 受け手は core.js の bus が出来た時から包む（off は包んだ物を外す）
  const { p, errs } = await open(b, VW, VH, 1, q, { init });
  await p.evaluate(() => { const L = window.__slice, R = L.R, M = window.__mk;
    try { R.audio.unlock(); } catch (e) { /* 音なしでも進む */ }
    const em = R.bus.emit; R.bus.emit = function (e, d) { const c = M.cur; const t0 = performance.now(); performance.mark('emit:' + e); const r = em.call(this, e, d); const ms = performance.now() - t0; if (c) { c.emit.push([e, +ms.toFixed(1)]); } return r; };
    const up = R.combat.update; R.combat.update = function () { M.cur = { emit: [], lis: [] }; performance.mark('combat:a'); const t0 = performance.now(); const r = up.apply(this, arguments); const ms = performance.now() - t0; performance.measure('combat', 'combat:a');
      if (ms > 40) M.big.push({ f: M.f, t: +R.time.real.toFixed(2), ms: +ms.toFixed(1), emit: M.cur.emit, lis: M.cur.lis.filter((x) => x[1] > 0.5) }); M.cur = null; return r; };
    M.run = (n) => { for (let i = 0; i < n; i++) { L.tick(1 / 60, true); M.f++; if (R.state.phase === 'clear') return true; } return false; }; });
  let t = 0; while (t < LIMIT) { const end = await p.evaluate(() => window.__mk.run(300)); t = await p.evaluate(() => window.__slice.R.time.real); process.stderr.write(`t=${t.toFixed(0)}\n`); if (end) break; }
  const r = await p.evaluate(() => ({ lis: window.__mk.lis, big: window.__mk.big }));
  fs.writeFileSync(path.join(SLICE2, 'shots', 'perf', `${NAME}_s${ST}.json`), JSON.stringify(Object.assign({ q, errs: errs.slice(0, 20) }, r)));
  console.log(JSON.stringify(r.big, null, 0)); console.log('errs', errs.length); await b.close();
})();
