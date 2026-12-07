// 画質の段（?q=high|mid|low）ごとに、ステージの戦いの 1 コマを撮り、三角形・描画回数・メモリを出す（docs/78 §42）
//   node tools/q_shot.js <low|mid|high> <ステージ> [game秒の上限=70]  → shots/q_<段>_s<ステージ>.jpg（canvas の画。DOM の重ねは写らない）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => { const b = await launch(), q = process.argv[2] || 'low', st = process.argv[3] || '1', LIM = +(process.argv[4] || 70);
  const { p, errs } = await open(b, 390, 844, 2, `autostart&bot=human&seed=7&q=${q}&fresh&stage=${st}${process.env.X || ''}`);
  const r = await p.evaluate(async (LIM) => { const L = window.__slice, C = L.R.combat; let got = 0, mx = 0, mxc = 0;
    for (let i = 0; i < 60 * LIM; i++) { L.tick(1 / 60, i % 6 === 0); const S = C.sim(); if (L.info) { mx = Math.max(mx, L.info.tris); mxc = Math.max(mxc, L.info.calls); }
      if (L.enemy.root.visible && L.R.hero.camDist && L.enemy.camDist && L.enemy.camDist < 11 && i > 60 * 5 && !got && S && (S.mode === 'attack' || S.mode === 'stalk')) { got = i; break; } }
    L.tick(1 / 60, true); const m = L.mem();
    return { url: L.renderer.domElement.toDataURL('image/jpeg', 0.85), got, tris: L.info.tris, calls: L.info.calls, maxTris: mx, maxCalls: mxc, size: L.size, Q: L.Q.name, mem: m }; }, LIM);
  fs.writeFileSync(path.join(SLICE2, 'shots', `q_${q}_s${st}${process.env.SUF || ''}.jpg`), Buffer.from(r.url.split(',')[1], 'base64')); delete r.url;
  console.log(JSON.stringify({ stage: st, ...r, errs })); await b.close(); })();
