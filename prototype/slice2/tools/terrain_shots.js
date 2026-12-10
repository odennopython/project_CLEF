// 高低差（docs/137 §2）の場面を道のりの位置で撮る。node tools/terrain_shots.js '<query>' s1,s2,... <出力の前置き> [寄せのコマ数]
//   例：node tools/terrain_shots.js 'stage=1&tr=test' 300,345,520 shots/st6/tr
//   道のり s へ L.shiftTravel で送り、板の高さを地面へ置き直してから数コマ進めて撮る（宙の場面は s の少し手前から進める）
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => { const q = process.argv[2] || 'stage=1&tr=test', S = (process.argv[3] || '300').split(',').map(Number), pre = process.argv[4] || 'shots/st6/tr', settle = +(process.argv[5] || 40);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=human&seed=7&q=high&' + q);
  const out = [];
  for (const s of S) {
    const r = await p.evaluate(async ([s, settle]) => { const L = window.__slice, T = L.R.terrain; for (let i = 0; i < 2; i++) L.tick(1 / 60, false);
      const cz = () => T.zs - T.sOf(L.R.roll.z); const now = T.sOf(L.R.roll.z); L.shiftTravel(s - now); L.tick(1 / 60, false);
      const z = L.R.roll.z; T.body.y = T.h(z); T.body.vy = 0; T.body.air = false;
      for (let i = 0; i < settle; i++) L.tick(1 / 60, i === settle - 1);
      const z2 = L.R.roll.z; return { s: +T.sOf(z2).toFixed(1), h: +T.h(z2).toFixed(2), ref: +T.ref.toFixed(2), air: T.body.air, slope: +T.slope(z2).toFixed(3), flowK: +T.flow.k.toFixed(2), info: L.info, phase: L.R.state.phase }; }, [s, settle]);
    const f = path.isAbsolute(pre) ? pre + '_' + s + '.png' : path.join(SLICE2, pre + '_' + s + '.png'); await p.screenshot({ path: f }); out.push(Object.assign({ f: path.relative(SLICE2, f) }, r)); }
  console.log(JSON.stringify({ out, errs: errs.slice(0, 8) }, null, 1)); await b.close(); })();
