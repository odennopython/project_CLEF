// Q1b の手順（QA の qa_q1hunt と同じ形、docs/154）：?stage=N&autostart&seed=S&q=low で bot human を PRE コマ、その後 bot runner（後ろへ滑り続ける）。
//   0.5 秒ごとに [mode, カメラの y（乗り物の座標）, 主人公の模擬 z, 相手の z, カメラと主人公の間 m] を出し、最後に |y| の最大と間の最大。被害の倍率は替えない。
//   node tools/cam_q1b.js [stage=2] [seed=11] [秒=40] [PRE=600]
const { open, launch } = require('./harness');
(async () => { const [stage = '2', seed = '11', sec = '40', pre = '600'] = process.argv.slice(2); const b = await launch();
  const { p, errs } = await open(b, 390, 844, 1, `stage=${stage}&autostart&seed=${seed}&q=low&fresh`);
  await p.evaluate((pre) => { const L = window.__slice, C = L.R.combat; C.bot(true, 'human'); for (let i = 0; i < pre; i++) L.tick(1 / 60, i === pre - 1); C.bot(true, 'runner'); }, +pre);
  let yMax = 0, dMax = 0; const out = [];
  for (let i = 0; i < +sec * 2; i++) { const r = await p.evaluate(() => { const L = window.__slice, C = L.R.combat, CM = L.cam; for (let k = 0; k < 30; k++) L.tick(1 / 60, k === 29); const S = C.sim();
      return [S && S.mode, +CM.py.toFixed(1), S ? +S.p.z.toFixed(1) : null, S ? +S.e.z.toFixed(1) : null, S ? +Math.hypot(CM.px - S.p.x, CM.pz - S.p.z).toFixed(1) : null, CM.stat.diverge || 0]; });
    out.push(r); if (isFinite(r[1])) yMax = Math.max(yMax, Math.abs(r[1])); else yMax = Infinity; if (r[4] != null) dMax = Math.max(dMax, isFinite(r[4]) ? r[4] : Infinity); }
  console.log(JSON.stringify({ stage, seed, yMax, dMax, errs: errs.slice(0, 4), tail: out.filter((_, i) => i % 4 === 0) }));
  await b.close(); })();
