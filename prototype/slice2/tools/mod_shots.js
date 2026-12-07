// 問い（docs/92 §9）用に PRED（模擬の出来事 'k' の式。例 "e.type==='tell'&&e.big"）を与えると、R.bus の 'k' でその式が真になった時から撮る（2 周目）。
// 遊びの型（docs/92）の区間を 0.1 秒刻みで撮る（headless、390×844、swiftshader。人の判定ではない＝自分の目で見る用）。
//   node tools/mod_shots.js <名前> <stage> <set> [foe=1] [撮る出来事=mod:on] [枚数=24] [前置きの秒=0]
//   開発者モードの途中開始（?stage=&set=&foe=）から human bot で進め、指定の R.bus の出来事（mod:on・mod:release・mod:flash・mod:swap・mod:throw・mod:beat・mod:cue・mod:rest）が
//   来た時から実時間 0.1 秒ごとに枚数ぶん撮り、shots/mod_<名前>_NN.png と 1 枚の並べ（shots/mod_<名前>_sheet.jpg）を作る。計測：描画・三角形・console error。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => {
  const [name, st, set, foe = '1', evName = 'mod:on', nShots = '24', pre = '0'] = process.argv.slice(2);
  const b = await launch();
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=high&fresh&noteach&stage=${st}&set=${set}&foe=${foe}${process.env.Q ? '&' + process.env.Q : ''}`);
  await p.evaluate(([ev, pred]) => { const L = window.__slice; L.modHit = []; const fn = pred ? new Function('e', 'return ' + pred) : null; L.R.bus.on(pred ? 'k' : ev, (d) => { if (fn && !fn(d || {})) return; L.modHit.push({ t: L.R.time.real || 0, d: JSON.stringify(d || {}).slice(0, 120) }); }); }, [evName, process.env.PRED || '']);
  let t = 0, hit = false; const maxCalls = [], files = [];
  while (t < 120 && !hit) { const r = await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 6; i++) L.tick(1 / 60, i === 5); return { n: L.modHit.length, info: L.info }; }); t += 0.1; if (r.info) maxCalls.push([r.info.calls, r.info.tris]); if (r.n) hit = true; }
  if (!hit) { console.log(JSON.stringify({ name, error: 'event not seen', evName, errs })); await b.close(); return; }
  if (+pre > 0) for (let k = 0; k < Math.round(+pre * 10); k++) await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 6; i++) L.tick(1 / 60, i === 5); });
  for (let k = 0; k < +nShots; k++) {
    const r = await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 6; i++) L.tick(1 / 60, i === 5); const S = L.R.combat.sim(); return { info: L.info, mode: S && S.mode, M: S && S.M ? S.M.type : '', vis: !!(L.R.enemy && L.R.enemy.root.visible) }; });
    if (r.info) maxCalls.push([r.info.calls, r.info.tris]);
    const f = path.join(SLICE2, 'shots', `mod_${name}_${String(k).padStart(2, '0')}.png`); await p.screenshot({ path: f }); files.push(f);
    if (k === 0 || k === +nShots - 1) console.error(k, r.mode, r.M, 'enemyVisible', r.vis);
  }
  const hits = await p.evaluate(() => window.__slice.modHit.slice(0, 6));
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(SLICE2, 'shots', `mod_${name}_sheet.jpg`), ...files], { env: Object.assign({}, process.env, { COLS: '8', H: '420' }) });
  for (const f of files) fs.unlinkSync(f);   // 並べた 1 枚だけ残す（容量）
  const out = { name, evName, hits, calls: Math.max(...maxCalls.map((x) => x[0])), tris: Math.max(...maxCalls.map((x) => x[1])), errs };
  console.log(JSON.stringify(out)); await b.close();
})();
