// 装い（docs/116）：遊ぶ距離の画。node tools/wear_play.js <出力の頭> [stage=1] [mob=0] [秒,秒,…=6,12]   環境変数 X（足す問い。例 &wear=0 で前の服）、MOB（秒の上限：待ち手が 2 人、画に入るまで進めてから撮る）、SEQ（各秒から 4/60 秒ずつ進めたコマ数＝はためきの連続）
//   390×844・deviceScaleFactor 2。bot=human が遊ぶ。各秒で 1 枚（<頭>_<秒>.png）。見えている相手と待ち手の人数、描画回数も出す
const { open, launch } = require('./harness');
(async () => { const [out, stage = '1', mob = '0', ts = '6,12'] = process.argv.slice(2), SEQ = +(process.env.SEQ || 1); const b = await launch();
  const { p, errs } = await open(b, 390, 844, 2, `autostart&bot=human&seed=7&stage=${stage}&mob=${mob}&q=high&fresh&noteach${process.env.X || ''}`); let t = 0; const log = [];
  if (process.env.MOB) { const lim = +process.env.MOB || 200; for (;;) { const ok = await p.evaluate((need) => { const L = window.__slice; for (let i = 0; i < 30; i++) L.tick(1 / 60, false); const S = L.R.combat.sim(), ws = S && S.waiters ? S.waiters() : [], cOf = L.R.char.charOf; const ui = L.R.state.phase, el = document.querySelector('#ui .res'); if ((ui === 'over' || ui === 'clear') && el && el._go && L.R.time.real - L.R.ui._resAt > 1.0) el._go();
      return ws.filter((w) => { const c = cOf(w.ei); return c && c.root.visible && L.present.inFrame(w.x, w.z); }).length >= (need) && /stalk|approach|attack/.test(S.mode); }, +(process.env.NEED || 2)); t += 0.5; if (ok || t > lim) break; } console.error('mob at', t); }   // MOB=秒の上限：待ち手が 2 人、画に入るまで進めてから撮る（秒はそこからの秒）
  const t0 = t;
  for (const T of ts.split(',').map(Number)) for (let k = 0; k < SEQ; k++) { const n = k ? 4 : Math.max(1, Math.round((t0 + T - t) * 60)); t = k ? t + 4 / 60 : t0 + T;
    const r = await p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); const I = L.info || {}, S = L.R.combat.sim(); let stand = 0, vis = 0; for (const c of [L.R.enemy, ...Object.values(L.enemies || {})].filter((c, i, a) => c && a.indexOf(c) === i && !c.disposed && c.root.visible)) { vis++; if (c.standOn) stand++; }
      return { calls: (I.render || I).calls, tris: (I.render || I).triangles || I.tris, mode: S && S.mode, vis, stand }; }, n);
    const f = `${out}_${T}${SEQ > 1 ? '_' + k : ''}.png`; await p.screenshot({ path: f }); log.push(Object.assign({ t: +t.toFixed(2), f }, r)); }
  console.log(JSON.stringify({ log, errs }, null, 1)); await b.close(); })();
