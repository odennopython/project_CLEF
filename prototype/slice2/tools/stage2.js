// ステージ2（西日の通り、docs/78 §33）の確かめ：進み（宵 EVE）と風の値ごとに撮って測る。node tools/stage2.js <名前> [進み,風 の組=0:0,0.5:0.3,1:1] [進めるコマ=300] [query 追加]
//  組ごとに：開き直して同じコマまで描かずに進め、進み（EVE.v）と風を即座に当て、遊びのカメラで 1 枚。続けて決めた視点（道の脇・高い所・提灯の寄り・風鈴屋の棚・鳥居・夜店・賽銭箱）。
//  測る物：描画回数・三角形（L.info）、テクスチャ（L.mem の合計）、白飛び（≥0.95）、コンソールのエラー。出力：shots/stage2_<名前>_*.jpg と shots/stage2_<名前>.json
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => {
  const name = process.argv[2] || 'v', pairs = (process.argv[3] || '0:0,0.5:0.3,1:1').split(',').map((x) => x.split(':').map(Number)), F = +(process.argv[4] || 300), extra = process.argv[5] || '';
  const b = await launch(), res = [];
  for (const [ev, w] of pairs) {
    const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=high&stage=2&windauto=0&wind=${w}&fresh${extra ? '&' + extra : ''}`);
    await p.evaluate((F) => { const L = window.__slice; for (let i = 0; i < F; i++) L.tick(1 / 60, false); }, F);
    const setEve = (ev) => p.evaluate((ev) => { const L = window.__slice; L.EVE.on = true; L.EVE.from = ev; L.EVE.to = ev; L.EVE.t = 999; L.EVE.dur = 1; L.EVE.v = ev; L.R.s2.dusk = ev; for (let i = 0; i < 90; i++) L.tick(1 / 60, false); }, ev);
    await setEve(ev);
    const shots = [];
    const meas = () => p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 5; i++) L.tick(1 / 60, i === 4);
      const gl = L.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let w95 = 0, sum = 0; const n = W * H; for (let i = 0; i < n; i++) { const l = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255; sum += l; if (l >= 0.95) w95++; }
      const m = L.mem(), info = L.info; return { info, texMB: +(m.worldTexMB + m.skyMB + m.shadowMB + m.heroAtlasMB + m.enemyAtlasMB + (m.corpseAtlasMB || 0) + m.thMapMB * 2).toFixed(1), w95: +(w95 / n * 100).toFixed(2), mean: +(sum / n).toFixed(3), wind: +L.R.windLevel.toFixed(2), eve: +L.EVE.v.toFixed(2), lit: +L.U.uLit.value.toFixed(2) }; });
    for (let k = 0; k < 2; k++) { const r = await meas(); const f = `stage2_${name}_e${ev}_w${w}_${k}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f), type: 'jpeg', quality: 82 }); shots.push(Object.assign({ f }, r)); }
    const at = await p.evaluate(() => { const L = window.__slice, s = L.world.stat.stage2, P = L.world.period, rz = L.ride.position.z; if (!s) return null; const pick = (a) => a && a.length ? a.map(([x, z]) => [x, z + P * Math.round((rz - 14 - z) / P)]).sort((u, v) => Math.abs(u[1] - rz + 14) - Math.abs(v[1] - rz + 14))[0] : null; return { stat: s, torii: pick(s.at.torii), toro: pick(s.at.toro), stall: pick(s.at.stall), furin: pick(s.at.furin), chochin: pick(s.at.chochin), suzu: s.at.suzu ? [s.at.suzu[0], s.at.suzu[1] + P * Math.round((rz - 14 - s.at.suzu[1]) / P)] : null, rz }; });
    const views = [['side', [3.0, 2.0, 8], [2.0, 2.8, -30]], ['high', [0, 9, 14], [0, 3, -90]], ['arcade', [0, 1.8, 8], [0, 3.6, -40]]];
    if (at) { const sg = (x) => Math.sign(x) || 1, t = at.torii, f = at.furin, c = at.chochin, st = at.stall, su = at.suzu, to = at.toro;
      if (c) views.push(['chochin', [c[0] * 0.5, 3.4, c[1] + 6], [c[0], 3.9, c[1]], true]); if (f) views.push(['furin', [f[0] - sg(f[0]) * 2.2, 2.2, f[1] + 3], [f[0], 2.4, f[1]], true]);
      if (t) views.push(['torii', [0, 1.7, t[1] + 14], [0, 3.6, t[1]], true]); if (st) views.push(['stall', [st[0] - sg(st[0]) * 2.4, 1.8, st[1] + 5.5], [st[0], 1.6, st[1]], true]); if (su) views.push(['suzu', [su[0] + 2.8, 1.7, su[1] + 4], [su[0], 1.9, su[1]], true]); if (to) views.push(['toro', [to[0] - sg(to[0]) * 1.8, 1.4, to[1] + 4], [to[0], 1.2, to[1]], true]); }
    for (const [tag, cp, tp, abs] of views) {
      await p.evaluate(([cp, tp, abs]) => { const L = window.__slice, c = L.camera, z = abs ? 0 : L.ride.position.z; c.position.set(cp[0], cp[1], z + cp[2]); c.lookAt(tp[0], tp[1], z + tp[2]); c.updateMatrixWorld(); L.post.render(L.scene, c); }, [cp, tp, abs]);
      const f = `stage2_${name}_e${ev}_w${w}_${tag}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f), type: 'jpeg', quality: 80 }); shots.push({ f, view: tag });
    }
    res.push({ ev, w, shots, errs, at: at && at.stat }); await p.close();
  }
  fs.writeFileSync(path.join(SLICE2, 'shots', `stage2_${name}.json`), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res.map((r) => ({ ev: r.ev, w: r.w, errs: r.errs, calls: r.shots[0].info && r.shots[0].info.calls, tris: r.shots[0].info && r.shots[0].info.tris, tex: r.shots[0].texMB, w95: r.shots[0].w95, stat: r.at })))); await b.close();
})();
