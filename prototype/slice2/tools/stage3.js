// ステージ3（ねぐらの川、docs/78 §35）の確かめ：宵の進み（EVE）と風の値ごとに撮って測る。node tools/stage3.js <名前> [進み,風 の組=0.46:0,0.78:0.4,1:1] [進めるコマ=300] [query 追加] [視点を撮る=1]
//  組ごとに：開き直して同じコマまで描かずに進め、進み（EVE.v）・風・灯り（uLit）を即座に当て、遊びのカメラで 1 枚。続けて決めた視点（河原・川面・橋・トラス・街灯・護岸・幟・万国旗・電車）。
//  測る物：描画回数・三角形（L.info）、テクスチャ（L.mem の合計）、白飛び（≥0.95）、コンソールのエラー。出力：shots/stage3_<名前>_*.jpg と shots/stage3_<名前>.json
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => {
  const name = process.argv[2] || 'v', pairs = (process.argv[3] || '0.46:0,0.78:0.4,1:1').split(',').map((x) => x.split(':').map(Number)), F = +(process.argv[4] || 300), extra = process.argv[5] || '', views_on = process.argv[6] !== '0';
  const b = await launch(), res = [];
  for (const [ev, w] of pairs) {
    const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=high&stage=3&windauto=0&wind=${w}&fresh${extra ? '&' + extra : ''}`);
    await p.evaluate((F) => { const L = window.__slice; for (let i = 0; i < F; i++) L.tick(1 / 60, false); }, F);
    const setEve = (ev, w) => p.evaluate(([ev, w]) => { const L = window.__slice, S = L.R.s3, si = ev >= 1 ? 10 : Math.max(0, Math.min(9, Math.round((ev - 0.46) / 0.054))); S.set = si; L.EVE.on = true; L.EVE.from = ev; L.EVE.to = ev; L.EVE.t = 999; L.EVE.dur = 1; L.EVE.v = ev; L.R.wind.set(w, { instant: true });
      for (let i = 0; i < 240; i++) L.tick(1 / 60, false); }, [ev, w]);
    await setEve(ev, w);
    const shots = [];
    const meas = () => p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 5; i++) L.tick(1 / 60, i === 4);
      const gl = L.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let w95 = 0, sum = 0; const n = W * H; for (let i = 0; i < n; i++) { const l = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255; sum += l; if (l >= 0.95) w95++; }
      const m = L.mem(), info = L.info; return { info, texMB: +(m.worldTexMB + m.skyMB + m.shadowMB + m.heroAtlasMB + m.enemyAtlasMB + (m.corpseAtlasMB || 0) + m.thMapMB * 2).toFixed(1), w95: +(w95 / n * 100).toFixed(2), mean: +(sum / n).toFixed(3), wind: +L.R.windLevel.toFixed(2), eve: +L.EVE.v.toFixed(2), lit: +(L.THREE ? 0 : 0) }; });
    for (let k = 0; k < 2; k++) { const r = await meas(); const f = `stage3_${name}_e${ev}_w${w}_${k}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f), type: 'jpeg', quality: 82 }); shots.push(Object.assign({ f }, r)); }
    const at = views_on ? await p.evaluate(() => { const L = window.__slice, s = L.world.stat.stage3, P = L.world.period, rz = L.ride.position.z, k = Math.max(0, Math.ceil((-70 - (rz - 24)) / P)); return s ? { stat: s, rz, P, zb: -k * P } : null; }) : null;
    const views = [['river', [-6.5, 1.7, 10], [-22, 0.5, -30]], ['bank', [-8.5, 1.1, 8], [-14, 0.3, -20]], ['bridge', [0, 1.8, -20], [-30, 7, -70], true], ['truss', [-10, 3, -40], [-64, 9, -70], true], ['under', [0, 1.6, -52], [0, 5.5, -72], true], ['high', [0, 9, 14], [-8, 3, -90]], ['side', [3.0, 2.0, 8], [-8, 1.8, -34]], ['wide', [-4, 2.4, 12], [-25, 4, -80]],
      ['lamp', [-3, 2.2, -2], [-6.4, 4.8, -16], true], ['flags', [0, 2.2, 6], [0, 5, -18], true], ['banner', [-3, 2.0, -50], [-6.5, 2.5, -72], true]];
    if (views_on) for (const [tag, cp, tp, abs] of views) {
      await p.evaluate(([cp, tp, abs, zb]) => { const L = window.__slice, c = L.camera, z = abs ? zb : L.ride.position.z; c.position.set(cp[0], cp[1], z + cp[2]); c.lookAt(tp[0], tp[1], z + tp[2]); c.updateMatrixWorld(); L.post.render(L.scene, c); }, [cp, tp, abs, at ? at.zb : 0]);
      const f = `stage3_${name}_e${ev}_w${w}_${tag}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f), type: 'jpeg', quality: 80 }); shots.push({ f, view: tag });
    }
    res.push({ ev, w, shots, errs, at }); await p.close();
  }
  fs.writeFileSync(path.join(SLICE2, 'shots', `stage3_${name}.json`), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res.map((r) => ({ ev: r.ev, w: r.w, errs: r.errs, calls: r.shots[0].info && r.shots[0].info.calls, tris: r.shots[0].info && r.shots[0].info.tris, tex: r.shots[0].texMB, w95: r.shots[0].w95, stat: r.at && r.at.stat })), null, 0));
  await b.close();
})();
