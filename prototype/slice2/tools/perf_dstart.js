// ステージの初めの duel:start の受け手（chars.js の setLook）を割る（docs/127 §8.22）。
//   node tools/perf_dstart.js [stage=1] [回数=1]   環境変数 Q。duel:start の受け手ごとの ms と、相手の setLook の中（素の見た目・合羽の絵・合羽の当て・型の部品）の ms を出す。
const { open } = require('./harness');
const ST = process.argv[2] || '1', N = +(process.argv[3] || 1);
const init = () => { const M = window.__ds = { ev: [], sub: [] }; const R = window.RIDE = window.RIDE || {}; let bus;
  const T = (o, k, tag, out) => { const f = o && o[k]; if (!f || f.__ds) return; const g = function () { const t0 = performance.now(); const r = f.apply(this, arguments); out.push([tag, +(performance.now() - t0).toFixed(1)]); return r; }; g.__ds = 1; o[k] = g; };
  Object.defineProperty(R, 'bus', { configurable: true, get: () => bus, set: (v) => { bus = v; const on0 = v.on, W = new WeakMap();
    v.on = function (e, f) { const g = function (d) { let sub = null; if (e === 'duel:start' && /setLook/.test(String(f).slice(0, 200)) && R.enemy) { sub = []; const en = R.enemy; T(en, 'setLook', 'setLook', sub); T(en.nat, 'setLook', 'nat.setLook', sub); T(en.nat, 'wearLook', 'nat.wearLook', sub); if (en.poncho) T(en.poncho, 'setSpec', 'poncho.setSpec', sub); }
        const t0 = performance.now(); const r = f(d); const ms = performance.now() - t0; if (e === 'duel:start') M.ev.push({ at: Math.round(t0), n: d && d.n, set: d && d.set, ms: +ms.toFixed(1), src: String(f).slice(0, 70), sub, phase: R.state && R.state.phase, look: R.enemy && R.enemy.lookName }); return r; };
      W.set(f, g); on0.call(this, e, g); return f; };
    const off0 = v.off; v.off = function (e, f) { return off0.call(this, e, W.get(f) || f); }; } }); };
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  for (let i = 0; i < N; i++) {
    const NOAUTO = process.env.NOAUTO === '1';   // 1＝遊ぶ人と同じ流れ（タイトル→はじめる）。既定は ?autostart
    const { p, errs } = await open(b, 195, 422, 1, `${NOAUTO ? '' : 'autostart&'}bot=human&seed=7&q=low&fresh&stage=${ST}${process.env.Q ? '&' + process.env.Q : ''}`, { init });
    if (NOAUTO) { await p.evaluate(async () => { const L = window.__slice; await L.enemyP; L.R.combat.start(1); for (let i = 0; i < 120; i++) { L.tick(1 / 60, true); await new Promise((r) => setTimeout(r, 0)); } }); }
    const r = await p.evaluate(() => window.__ds.ev.filter((x) => x.ms > 1));
    const li = await p.evaluate(() => { const L = window.__slice; return { li: L.loadInfo, ready: L.readyAt || null, nav: Math.round(performance.now()) }; });
    console.log(JSON.stringify({ st: ST, errs: errs.length, ev: r, load: li }));
    await p.close();
  }
  await b.close();
})();
