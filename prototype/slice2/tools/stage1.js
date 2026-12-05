// ステージ1（凪の坂、docs/78 §26）の確かめ：風の強さの値ごとに撮って測る。node tools/stage1.js <名前> [風の値=0,0.3,0.6,1] [進めるコマ=300] [query 追加]
//  値ごとに：同じコマ（乱数・模擬を同じに戻すため値ごとに開き直す）まで描かずに進め、風を即座に当てて 90 コマ描かずに進めた後、連続 4 コマ（0.1 秒おき）を撮る。
//  測る物：描画回数・三角形（L.info）、テクスチャ（L.mem の合計）、白飛び（最終の 8bit の輝度 ≥0.95 と ≥0.92 の割合）、空の面積（uDbg で空＝白になる描き方）、コンソールのエラー
//  出力：shots/stage1_<名前>_w<値>_<k>.jpg と shots/stage1_<名前>.json
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => {
  const name = process.argv[2] || 'v', winds = (process.argv[3] || '0,0.3,0.6,1').split(',').map(Number), F = +(process.argv[4] || 300), extra = process.argv[5] || '';
  const b = await launch(), res = [];
  for (const w of winds) {
    const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=high&stage=1&windauto=0&wind=${w}${extra ? '&' + extra : ''}`);
    const shots = [];
    await p.evaluate((F) => { const L = window.__slice; for (let i = 0; i < F; i++) L.tick(1 / 60, false); }, F);
    for (let k = 0; k < 4; k++) {
      const r = await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 5; i++) L.tick(1 / 60, i === 4);
        const gl = L.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
        let w95 = 0, w92 = 0, sum = 0; const n = W * H; for (let i = 0; i < n; i++) { const l = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255; sum += l; if (l >= 0.95) w95++; if (l >= 0.92) w92++; }
        const m = L.mem(), info = L.info; return { info, texMB: +(m.worldTexMB + m.skyMB + m.shadowMB + m.heroAtlasMB + m.enemyAtlasMB + (m.corpseAtlasMB || 0) + m.thMapMB * 2).toFixed(1), w95: +(w95 / n * 100).toFixed(2), w92: +(w92 / n * 100).toFixed(2), mean: +(sum / n).toFixed(3), wind: +L.R.windLevel.toFixed(3), phase: L.R.state.phase, mode: L.R.combat.sim() && L.R.combat.sim().mode }; });
      const f = `stage1_${name}_w${w}_${k}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f), type: 'jpeg', quality: 82 }); shots.push(Object.assign({ f }, r));
    }
    const sky = await p.evaluate(() => { const L = window.__slice; L.U.uDbg.value = 1; L.post.render(L.scene, L.camera); const gl = L.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, px = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
      let s = 0; for (let i = 0; i < W * H; i++) if (px[i * 4] > 240 && px[i * 4 + 1] > 240 && px[i * 4 + 2] > 240) s++; L.U.uDbg.value = 0; L.post.render(L.scene, L.camera); return +(s / (W * H) * 100).toFixed(1); });
    // 決めた視点（カメラ担当の構図とは別。確かめ用）：(a) 道の脇から先を見る＝幟・電線・坂、(b) 高い所から道の先＝坂の曲がりと海
    //  (c) 幟・洗濯物・風鈴の寄り（区間の元の座標＝繰り返しの 0 番。揺れの段を見比べる）
    const at = await p.evaluate(() => { const L = window.__slice, s = L.world.stat.stage1, P = L.world.period, rz = L.ride.position.z; if (!s) return null;
      const pick = (a) => a.map(([x, z]) => [x, z + P * Math.round((rz - 14 - z) / P)]).sort((u, v) => Math.abs(u[1] - rz + 14) - Math.abs(v[1] - rz + 14))[0];   // 走っている所の近く（繰り返しの区間へ写す）
      return { nobori: pick(s.at.nobori), laundry: pick(s.at.laundry), furin: pick(s.at.furin) }; });
    const near = [];
    if (at) { const n = at.nobori, l = at.laundry, f = at.furin, sg = (x) => Math.sign(x) || 1;
      near.push(['nobori', [-1.2 * sg(n[0]), 2.4, n[1] + 8], [n[0], 3.4, n[1]], true], ['laundry', [l[0] - sg(l[0]) * 5.5, 1.7, l[1] + 4.5], [l[0], 1.5, l[1]], true], ['furin', [f[0] - sg(f[0]) * 1.6, 2.3, f[1] + 1.6], [f[0], 2.35, f[1]], true]); }
    for (const [tag, cp, tp, abs] of [['side', [3.0, 2.0, 8], [2.0, 2.8, -30]], ['high', [0, 9, 14], [0, 0, -90]], ...near]) {
      await p.evaluate(([cp, tp, abs]) => { const L = window.__slice, c = L.camera, z = abs ? 0 : L.ride.position.z; c.position.set(cp[0], cp[1], z + cp[2]); c.lookAt(tp[0], tp[1], z + tp[2]); c.updateMatrixWorld(); L.post.render(L.scene, c); }, [cp, tp, abs]);
      const f = `stage1_${name}_w${w}_${tag}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f), type: 'jpeg', quality: 82 });
      // 連続のコマ：同じ視点で 0.1 秒後をもう一度描き、画面の差（8bit の平均の差と、差が 8 を超える画素の割合）を測る＝凪で止まり、風で動くか
      const dif = await p.evaluate(([cp, tp, abs]) => { const L = window.__slice, c = L.camera, gl = L.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
        const grab = () => { const z = abs ? 0 : L.ride.position.z; c.position.set(cp[0], cp[1], z + cp[2]); c.lookAt(tp[0], tp[1], z + tp[2]); c.updateMatrixWorld(); L.post.render(L.scene, c); const px = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
        const a = grab(); for (let i = 0; i < 6; i++) L.tick(1 / 60, false); const b = grab(); let s = 0, m = 0; for (let i = 0; i < W * H; i++) { const d = (Math.abs(a[i * 4] - b[i * 4]) + Math.abs(a[i * 4 + 1] - b[i * 4 + 1]) + Math.abs(a[i * 4 + 2] - b[i * 4 + 2])) / 3; s += d; if (d > 8) m++; }
        return { mean: +(s / (W * H)).toFixed(2), moved: +(m / (W * H) * 100).toFixed(2) }; }, [cp, tp, abs]);
      shots.push({ f, view: tag, dif });
    }
    const st = await p.evaluate(() => window.__slice.world.stat.stage1 || null);
    res.push({ wind: w, sky, stage1: st, shots, errs: errs.concat(await p.evaluate(() => document.getElementById('err').textContent).then((t) => (t ? [t] : []))) });
    console.log(JSON.stringify(res[res.length - 1]));
    await p.close();
  }
  fs.writeFileSync(path.join(SLICE2, 'shots', `stage1_${name}.json`), JSON.stringify(res, null, 1)); await b.close();
})();
