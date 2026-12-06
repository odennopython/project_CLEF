// ステージ5（防波堤と灯台、docs/78 §37）の確かめ。node tools/stage5.js <名前> [状態,…=storm,lull,eye,dawn] [進めるコマ=300] [set=5]
//  状態ごとに ?s5=<状態> で固定して開き、遊びのカメラで 1 枚＋決めた視点（高い所・灯台）。描画回数・三角形・白飛び・コンソールのエラーを測る。出力：shots/stage5_<名前>_<状態>_*.jpg と shots/stage5_<名前>.json
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => {
  const name = process.argv[2] || 'v', sts = (process.argv[3] || 'storm,lull,eye,dawn').split(','), F = +(process.argv[4] || 300), set = process.argv[5] || '';
  const b = await launch(), res = [];
  for (const s of sts) {
    const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=high&stage=5&s5=${s}&fresh${set ? '&set=' + set : ''}`);
    await p.evaluate((F) => { const L = window.__slice; for (let i = 0; i < F; i++) L.tick(1 / 60, false); }, F);
    const shots = [];
    const meas = () => p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 90; i++) L.tick(1 / 60, i === 89);
      const gl = L.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let w95 = 0, sum = 0; const n = W * H; for (let i = 0; i < n; i++) { const l = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255; sum += l; if (l >= 0.95) w95++; }
      const m = L.mem(); return { info: L.info, texMB: +(m.worldTexMB + m.skyMB + m.shadowMB + m.heroAtlasMB + m.enemyAtlasMB + (m.corpseAtlasMB || 0) + m.thMapMB * 2).toFixed(1), w95: +(w95 / n * 100).toFixed(2), mean: +(sum / n).toFixed(3), s5: JSON.parse(JSON.stringify(L.R.s5 || {})), stat: L.world.stat.stage5 }; });
    const r = await meas(); const f = `stage5_${name}_${s}_0.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f), type: 'jpeg', quality: 82 }); shots.push(Object.assign({ f }, r));
    for (const [tag, cp, tp] of [['high', [0, 9, 14], [0, 3, -90]], ['side', [3, 2.2, 8], [-6, 2, -30]], ['lh', [0, 3, 6], [9, 14, -60]]]) {
      await p.evaluate(([cp, tp]) => { const L = window.__slice, c = L.camera, z = L.ride.position.z; c.position.set(cp[0], cp[1], z + cp[2]); c.lookAt(tp[0], tp[1], z + tp[2]); c.updateMatrixWorld(); L.post.render(L.scene, c); }, [cp, tp]);
      const f2 = `stage5_${name}_${s}_${tag}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f2), type: 'jpeg', quality: 80 }); shots.push({ f: f2 }); }
    res.push({ s, errs, shots }); await p.close();
  }
  fs.writeFileSync(path.join(SLICE2, 'shots', `stage5_${name}.json`), JSON.stringify(res, null, 1));
  console.log(JSON.stringify(res.map((r) => ({ s: r.s, errs: r.errs.slice(0, 5), calls: r.shots[0].info && r.shots[0].info.calls, tris: r.shots[0].info && r.shots[0].info.triangles, tex: r.shots[0].texMB, w95: r.shots[0].w95, mean: r.shots[0].mean })), null, 1)); await b.close();
})();
