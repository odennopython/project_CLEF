// ステージ7 を bot（BOT＝human）で通し、主人公の道のり s が決めた所を越えた時に、遊ぶカメラで撮る（docs/137 ST7 §23）。node tools/stage7_at.js <名前> <s の並び> [set=] [上限秒=200]
//  撮る前の 0.5 秒（道のりで 3m 手前から）は毎コマ描く（描かないコマの直後の 1 コマは刀の跡の履歴が飛ぶ）。出力：shots/at7_<名前>_<s>.jpg と、その時の高さの差・カメラの高さ（主人公の足元から）・主人公の画面の高さ（割合）
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => {
  const name = process.argv[2] || 'v', ss = (process.argv[3] || '').split(',').map(Number), set = process.argv[4] || '', LIM = +(process.argv[5] || 200);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=' + (process.env.BOT || 'human') + '&seed=7&q=high&stage=7&fresh' + (set ? '&set=' + set : ''));
  const out = []; let i = 0, t = 0;
  while (i < ss.length && t < LIM) {
    const r = await p.evaluate((target) => { const L = window.__slice, T = L.R.terrain, hz = () => L.ride.position.z + L.hero.root.position.z; let hit = false;
      for (let k = 0; k < 30; k++) { const s = T.sOf(hz()), near = s > target - 3; L.tick(1 / 60, near); if (T.sOf(hz()) >= target) { hit = true; break; } if (near && k > 6) break; }
      return { hit, t: L.R.time.real }; }, ss[i]);
    t = r.t;
    if (r.hit) { const info = await p.evaluate(() => { const L = window.__slice, T = L.R.terrain, V = new L.THREE.Vector3(), c = L.camera; L.hero.root.getWorldPosition(V); const cy = c.position.y - V.y;
        const h0 = V.clone().project(c), h1 = V.clone().add(new L.THREE.Vector3(0, 1.6, 0)).project(c);
        const rel = c.position.clone().sub(V); return { ph: L.R.state.phase, rel: rel.toArray().map((v) => +v.toFixed(2)), rot: [+L.ride.rotation.x.toFixed(3), +L.ride.rotation.y.toFixed(3)], hz: +L.hero.root.position.z.toFixed(2), ez: L.R.foe ? 0 : 0, dh: +(T.dh ? T.dh() : 0).toFixed(2), slope: +T.slope(L.ride.position.z + L.hero.root.position.z).toFixed(2), camUp: +cy.toFixed(2), heroH: +((h1.y - h0.y) / 2).toFixed(3), heroY: +((h0.y + 1) / 2).toFixed(2) }; });
      const f = `at7_${name}_${ss[i]}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f), type: 'jpeg', quality: 82 }); out.push({ f, s: ss[i], ...info }); i++; }
  }
  console.log(JSON.stringify({ t: +t.toFixed(0), out, errs: errs.slice(0, 5) })); await b.close();
})();
