// ステージ7 の高低差の場面（docs/137 ST7 §15）を止めたコマで撮る。node tools/stage7_tr.js <名前> [s の並び=…] [後ろ=9] [高さ=2.2]
//  道のり s（R.terrain の s：始まり 0）ごとに、カメラを s−後ろ の所・地面＋高さに置き、s＋14 の地面＋1 を見る。出力：shots/tr_<名前>_<s>.jpg
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => {
  const name = process.argv[2] || 'v', ss = (process.argv[3] || '').split(',').filter(Boolean).map(Number), back = +(process.argv[4] || 9), up = +(process.argv[5] || 2.2);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=human&seed=7&q=high&stage=7&fresh');
  await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 120; i++) L.tick(1 / 60, false); });
  const info = await p.evaluate(() => { const T = window.__slice.R.terrain; return { on: T.on, steps: T.steps, bands: T.bands, total: T.total, zs: T.zs }; });
  const list = ss.length ? ss : info.steps.map((x) => x.s);
  const out = [];
  for (const s of list) {
    await p.evaluate(([s, back, up]) => { const L = window.__slice, T = L.R.terrain, rz = L.ride.position.z; T.anchor(rz + (s - back)); T.body.y = T.h(rz); T.ref = T.body.y; T.uniforms.uTerrP.value.w = T.ref; if (L.R.s7 && L.R.s7.stepMesh) L.R.s7.stepMesh.position.z = T.zs; if (L.R.s7 && L.R.s7.ledgeList) for (const o of L.R.s7.ledgeList) { o.m.position.z = T.zs - o.s; o.m.visible = true; } if (L.R.s7 && L.R.s7.ridgeMesh) { L.R.s7.ridgeMesh.position.z = T.zs; L.R.s7.ridgeMesh.visible = true; } if (L.R.s7 && L.R.s7.laneMesh) L.R.s7.laneMesh.position.z = T.zs; }, [s, back, up]);   // 道のりの対応をずらし、見たい所を今の乗り物の位置へ（世界の部品は乗り物の周りにだけ並ぶ）
    await p.evaluate(([s, back, up]) => { const L = window.__slice, T = L.R.terrain, c = L.camera; const zc = T.zs - (s - back), zt = T.zs - (s + 14);
      c.position.set(0.5, T.h(zc) - T.ref + up, zc); c.lookAt(0, T.h(zt) - T.ref + 1, zt); L.R.terrain.uniforms.uTerrP.value.w = T.ref; c.updateMatrixWorld(); L.post.render(L.scene, c); }, [s, back, up]);
    const f = `tr_${name}_${Math.round(s)}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f), type: 'jpeg', quality: 80 }); out.push(f); }
  console.log(JSON.stringify({ info: { steps: info.steps, total: info.total, bands: info.bands.map((x) => x && [Math.round(x.a), Math.round(x.b)]) }, out, errs: errs.slice(0, 5) })); await b.close();
})();
