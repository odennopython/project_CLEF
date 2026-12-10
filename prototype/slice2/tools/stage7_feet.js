// ステージ7 を bot で通し、組ごとに「相手・主人公の足元」と「その z の路面（丸瓦の背）」の高さの差（cm）を測る（docs/137 ST7 §17、統括の指示）。node tools/stage7_feet.js <名前> [上限秒=420]
//  路面の高さ（世界）＝R.terrain.h(z) − ref（瓦の背は y＝0 に作ってある。高低差は頂点に h(z)−ref を足す＝mat.js の bendW）。足元＝root の世界の y。
//  組ごとに、戦いの 3 秒目を遊ぶカメラで撮る（shots/feet_<名前>_<組>.jpg）。出力：組ごとの差の最大・平均（cm）と標本数
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => {
  const name = process.argv[2] || 'v', LIM = +(process.argv[3] || 420);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=human&seed=7&q=high&stage=7&fresh');
  await p.evaluate(() => { const R = window.__slice.R; window.__f = { set: -1, t0: 0, shot: {}, d: {} }; R.bus.on('duel:start', (d) => { window.__f.set = d.set; window.__f.t0 = R.time.real; }); });
  const shots = []; let t = 0;
  while (t < LIM) {
    const r = await p.evaluate(() => { const L = window.__slice, R = L.R, T = R.terrain, F = window.__f, V = new L.THREE.Vector3();
      for (let i = 0; i < 20; i++) L.tick(1 / 60, false);
      const S = R.combat.sim(); if (!S || F.set < 0) return { ph: R.state.phase };
      const fight = /stalk|approach|attack|open|retreat|turn|staggered/.test(S.mode);
      if (fight) for (const [k, c] of [['e', R.enemy], ['h', L.hero]]) { if (!c || !c.root || !c.root.visible) continue; c.root.getWorldPosition(V); const g = T.h(V.z) - T.ref, dd = (V.y - g) * 100;
        const o = F.d[F.set] = F.d[F.set] || { e: [], h: [] }; o[k].push(dd); }
      const want = fight && !F.shot[F.set] && R.time.real - F.t0 > 3; if (want) F.shot[F.set] = 1;
      return { ph: R.state.phase, want, set: F.set, mode: S.mode }; });
    t += 20 / 60;
    if (r.want) { await p.evaluate(() => { const L = window.__slice; L.tick(1 / 60, true); }); const f = `feet_${name}_${r.set + 1}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f), type: 'jpeg', quality: 82 }); shots.push(f); }
    if (r.ph === 'clear') break;
  }
  const d = await p.evaluate(() => window.__f.d), out = {};
  for (const k of Object.keys(d)) { const o = d[k], st = (a) => a.length ? { max: +Math.max(...a.map(Math.abs)).toFixed(1), mean: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1), n: a.length } : null; out['組' + (+k + 1)] = { 相手: st(o.e), 主人公: st(o.h) }; }
  console.log(JSON.stringify({ t: +t.toFixed(0), out, shots, errs: errs.slice(0, 5) })); await b.close();
})();
