// 窓の検証：?dev の通しを T0 秒まで描かずに進め、T0〜T1 秒を 0.1 秒おきに撮り、カメラ・主人公の位置と型を出す（docs/154 §14 Q14・Q15）。STAGE=7 T0=117 T1=123 node tools/qa_camwin.js
const Q = require('./qa_lib.js'), path = require('path');
const OUT = path.join(__dirname, '..', 'shots/qa/camwin'), ALL = [1,2,3,4,5,6,7]; require('fs').mkdirSync(OUT, { recursive: true });
(async () => { const b = await Q.launch();
  const r = await Q.openQA(b, 'stage=' + (process.env.STAGE || 7) + '&dev&autostart&seed=7&q=low&god=1', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1200);
  if (await p.evaluate(() => { const d = document.getElementById('devp'); return !!d && getComputedStyle(d).display !== 'none'; })) { await Q.tapSel(r, '#devp button', '閉じる'); await Q.wait(p, 600); }
  await p.evaluate(() => { const R = window.RIDE; R.combat.bot(true, 'human'); if (R.dev) R.dev.god = true; });
  const T0 = +(process.env.T0 || 117), T1 = +(process.env.T1 || 123); let g = 0, fr = [];
  while (g < T0) { await Q.tick(p, 30, false); g += 0.5; await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) S.p.P = 0; }); }
  while (g < T1) { await Q.tick(p, 6, true); g += 0.1; await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) S.p.P = 0; });
    const s = await p.evaluate(() => { const L = window.__slice, Tz = L.THREE, S = L.R.combat.sim(), cam = L.camera, T = L.R.terrain; cam.updateMatrixWorld(true);
      const hw = L.hero.root.getWorldPosition(new Tz.Vector3()), q = hw.clone().project(cam), cp = cam.getWorldPosition(new Tz.Vector3()), d = cam.getWorldDirection(new Tz.Vector3());
      return { mode: S.mode, ei: S.ei, cine: !!L.cam.cine, hero: [hw.x, hw.y, hw.z].map((v) => +v.toFixed(1)), cam: [cp.x, cp.y, cp.z].map((v) => +v.toFixed(1)), dir: [d.x, d.y, d.z].map((v) => +v.toFixed(2)), sx: +(q.x * .5 + .5).toFixed(2), sy: +(.5 - q.y * .5).toFixed(2), qz: +q.z.toFixed(3), air: !!(T && T.body && T.body.air), gl: L.cam.gl ? Object.keys(L.cam.gl).filter((k) => L.cam.gl[k]).join(',') : '' }; });
    console.log(g.toFixed(1), JSON.stringify(s)); const f = path.join(OUT, 'f' + String(fr.length).padStart(2, '0') + '.png'); await (p.shellPage || p).screenshot({ path: f }); fr.push(f); }
  require('child_process').execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, 'strip.jpg'), ...fr.slice(0, 60)], { env: Object.assign({}, process.env, { H: '300', COLS: '12' }) });
  await b.close(); })();
