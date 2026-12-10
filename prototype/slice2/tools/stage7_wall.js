// ステージ7 の段で、跳び上がる主人公が段の壁（段の 1.2m 手前、上端＝低い側の地面＋dh）をかすめないか（docs/137 ST7 §17）。node tools/stage7_wall.js <名前> [上限秒=420]
//  bot で通し、主人公の板の高さ（R.terrain.body.y）が、壁の z（＝zs − (s−1.6)）を通る時に、壁の上端より下か上かを記録。通る瞬間を遊ぶカメラで撮る（shots/wall_<名前>_<段>.jpg）
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => {
  const name = process.argv[2] || 'v', LIM = +(process.argv[3] || 420);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=' + (process.env.BOT || 'human') + '&seed=7&q=high&stage=7&fresh');
  const res = [], shots = []; let t = 0;
  while (t < LIM) {
    const r = await p.evaluate(() => { const L = window.__slice, R = L.R, T = R.terrain; const W = window.__w = window.__w || (R.bus.on('stage:clear', () => { window.__w.end = 1; window.__w.clearT = +R.time.real.toFixed(1); }), R.bus.on('duel:start', (d) => { window.__w.set = d.set; }), { done: {}, set: 0 }); let hit = null;
      for (let i = 0; i < 4; i++) { const cz = () => L.ride.position.z + L.hero.root.position.z, s0 = T.sOf(cz()); L.tick(1 / 60, false); const s1 = T.sOf(cz());   /* 主人公の道のり（帯の伸び・畳みを含む。世界の z で見ると伸びで段の位置が跳び、取りこぼした） */
        for (let k = 0; k < T.steps.length; k++) { const st = T.steps[k]; if (st.dh <= 0.3 || W.done[k]) continue; const sw = st.s - 1.2, zw = cz() + (T.sOf(cz()) - sw);   /* 壁は段の 1.2m 手前（stage7.js の attachSteps）。道のり → 今の世界の z */
          if (s0 < sw && s1 >= sw) { W.done[k] = 1; const hl = T.h(zw + 0.3), top = hl + st.dh;   /* T.h は伸びを含む */ const V = new L.THREE.Vector3(); L.hero.root.getWorldPosition(V); const vis = V.y + T.ref;   /* 見た目の足元（世界の高さに直す：描く時に h−ref を足すので +ref） */ hit = { k, s: st.s, dh: st.dh, 板: +(T.body.y - top).toFixed(2), 見た目: +(vis - top).toFixed(2), air: T.body.air, fight: /stalk|approach|attack|open|retreat|turn|staggered/.test((R.combat.sim() || {}).mode || ''), 組: W.set + 1, phase: R.state.phase, 通し切った後: !!W.end, t: +R.time.real.toFixed(1) }; break; } } if (hit) break; }
      const left = T.steps.filter((x, k) => x.dh > 0.3 && !W.done[k]).length; return { ph: left === 0 ? 'end' : R.state.phase, hit, s: +T.sOf(L.ride.position.z + L.hero.root.position.z).toFixed(0) }; });   /* 'clear' は組ごとにも短く出るので、ステージを通し切った出来事（stage:clear）で止める */
    t += 4 / 60;
    if (r.hit) { res.push(r.hit); await p.evaluate(() => window.__slice.tick(1 / 60, true)); const f = `wall_${name}_${r.hit.k + 1}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f), type: 'jpeg', quality: 82 }); shots.push(f); }
    if (r.ph === 'end') break;
  }
  console.log(JSON.stringify({ t: +t.toFixed(0), res, shots, errs: errs.slice(0, 5) })); await b.close();
})();
