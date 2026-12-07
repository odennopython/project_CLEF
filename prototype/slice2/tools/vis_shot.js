// 見た目の前後比べ（docs/78 §50）：ステージ×場面（組1＝始まり／ボス＝終わりの時刻）×画質で、決闘中の 1 コマを同じ手順で撮る。
//   node tools/vis_shot.js <タグ> [ステージ=1,2,3,4,5] [場面=1,boss] [画質=high,low]  → shots/vis/<タグ>_s<N>_<場面>_<画質>.jpg と <タグ>.json（三角形・描画回数）
//   前の版は別の git worktree で同じ道具を走らせる（道具を写して実行）。X='&nopost' などで条件を足す。T＝撮る最短の game 秒（既定 6）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const OUT = process.env.OUT || path.join(SLICE2, 'shots', 'vis'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const tag = process.argv[2] || 'now', sts = (process.argv[3] || '1,2,3,4,5').split(','), sets = (process.argv[4] || '1,boss').split(','), qs = (process.argv[5] || 'high,low').split(',');
  const b = await launch(), res = [];
  for (const q of qs) for (const st of sts) for (const set of sets) {
    const { p, errs } = await open(b, 390, 844, 2, `autostart&bot=expert&seed=7&q=${q}&fresh&stage=${st}&set=${set}${process.env.X || ''}`);
    const r = await p.evaluate(async ([T0, LIM]) => { const L = window.__slice, C = L.R.combat; let mx = 0, mxc = 0, got = 0;
      for (let i = 0; i < 60 * LIM; i++) { L.tick(1 / 60, i % 6 === 0); const S = C.sim(); if (L.info) { mx = Math.max(mx, L.info.tris); mxc = Math.max(mxc, L.info.calls); }
        if (i > 60 * T0 && L.enemy && L.enemy.root.visible && L.enemy.camDist && L.enemy.camDist < 10 && S && (S.mode === 'attack' || S.mode === 'stalk')) { got = i / 60; break; } }
      L.tick(1 / 60, true);
      return { url: L.renderer.domElement.toDataURL('image/jpeg', 0.9), got: +got.toFixed(2), tris: L.info.tris, calls: L.info.calls, maxTris: mx, maxCalls: mxc, heroLod: !!(L.hero.meshes && L.hero.meshes.lo && L.hero.meshes.lo.visible), heroD: +(L.hero.camDist || 0).toFixed(2) }; }, [+(process.env.T || 6), +(process.env.LIM || 30)]);
    const f = `${tag}_s${st}_${set}_${q}.jpg`; fs.writeFileSync(path.join(OUT, f), Buffer.from(r.url.split(',')[1], 'base64')); delete r.url;
    const row = { st, set, q, f, ...r, errs: errs.slice(0, 4) }; res.push(row); console.log(JSON.stringify(row)); await p.close(); }
  fs.writeFileSync(path.join(OUT, tag + '.json'), JSON.stringify(res, null, 1)); await b.close(); })();
