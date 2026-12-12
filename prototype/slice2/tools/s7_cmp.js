// AR7：S1・S2・S7 を同じ秒・同じカメラ（遊びのカメラ、bot human・seed 7）で撮り、画の数を測る（docs/68 §5 の T2・T3・T8 の代理）。
//   node tools/s7_cmp.js <出力の前置き> [ステージ=1,2,7] [秒=3,20] [足す query]
//   出力：<前置き>_s<ステージ>_<秒>.jpg と、1 行ずつの JSON（calls・tris・空%（uDbg で空＝白）・平均輝度・暗い画素%（輝度<0.05）・最暗 1% の彩度・
//         上下 4 帯の平均輝度（層の分離の代理）・塞ぎ（L.block））。主の戦いは query に set=boss を足す。
const { open, launch } = require('./harness');
(async () => { const pre = process.argv[2] || 'cmp', sts = (process.argv[3] || '1,2,7').split(','), secs = (process.argv[4] || '3,20').split(',').map(Number), extra = process.argv[5] || '';
  const b = await launch();
  for (const st of sts) {
    const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=high&stage=${st}${extra ? '&' + extra : ''}`);
    let t = 0; const pk = { calls: 0, tris: 0 };
    for (const s of secs) {
      while (t < s) { const r = await p.evaluate(() => { const L = window.__slice, R = L.R; for (let i = 0; i < 15; i++) L.tick(1 / 60, i === 14);
          const el = document.querySelector('#ui .res'); if (R.state.phase === 'over' && el && el._go && R.time.real - R.ui._resAt > 1.0) el._go(); return { calls: L.info.calls, tris: L.info.tris }; });
        pk.calls = Math.max(pk.calls, r.calls); pk.tris = Math.max(pk.tris, r.tris); t += 0.25; }
      const m = await p.evaluate(() => { const L = window.__slice, gl = L.renderer.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
        const grab = () => { const px = new Uint8Array(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
        L.post.render(L.scene, L.camera); const a = grab(); const info = Object.assign({}, L.info);
        let sum = 0, dk = 0; const lum = [], band = [0, 0, 0, 0];
        for (let i = 0; i < W * H; i++) { const r = a[i * 4] / 255, g = a[i * 4 + 1] / 255, bb = a[i * 4 + 2] / 255, l = 0.2126 * r + 0.7152 * g + 0.0722 * bb; sum += l; if (l < 0.05) dk++;
          const mx = Math.max(r, g, bb), mn = Math.min(r, g, bb); lum.push([l, mx > 0 ? (mx - mn) / mx : 0]); const y = H - 1 - Math.floor(i / W); band[Math.min(3, Math.floor(y / H * 4))] += l; }
        lum.sort((u, v) => u[0] - v[0]); const n1 = Math.max(1, Math.floor(lum.length * 0.01)); let sat1 = 0; for (let i = 0; i < n1; i++) sat1 += lum[i][1];
        L.U.uDbg.value = 1; L.post.render(L.scene, L.camera); const s = grab(); L.U.uDbg.value = 0; L.post.render(L.scene, L.camera);
        let sky = 0; for (let i = 0; i < W * H; i++) if (s[i * 4] > 240 && s[i * 4 + 1] > 240 && s[i * 4 + 2] > 240) sky++;
        // 層（T8・T7 の代理）：uDbg の G＝距離/400 で、近景 <15m・中景 15〜60m・遠景 >60m・空 に分け、最終の画の平均輝度と輝度の標準偏差（局所の差の代理）を出す。
        //   注意：人物・効果（paint の材質でない物）は uDbg でも普通の色で描かれ、その G で距離の層へ混ざる（人物は手前の 1〜2 割。近似として読む）
        const lay = { near: [0, 0, 0], mid: [0, 0, 0], far: [0, 0, 0], sky: [0, 0, 0] };
        for (let i = 0; i < W * H; i++) { const r = a[i * 4] / 255, g = a[i * 4 + 1] / 255, bb = a[i * 4 + 2] / 255, l = 0.2126 * r + 0.7152 * g + 0.0722 * bb; let k;
          if (s[i * 4] > 240 && s[i * 4 + 1] > 240 && s[i * 4 + 2] > 240) k = 'sky'; else { const dm = s[i * 4 + 1] / 255 * 400; k = dm < 15 ? 'near' : dm < 60 ? 'mid' : 'far'; }
          lay[k][0]++; lay[k][1] += l; lay[k][2] += l * l; }
        const layers = {}; for (const k in lay) { const [n, s1, s2] = lay[k]; layers[k] = n ? { pct: +(n / (W * H) * 100).toFixed(1), mean: +(s1 / n).toFixed(3), sd: +Math.sqrt(Math.max(0, s2 / n - (s1 / n) ** 2)).toFixed(3) } : null; }
        // T13 の代理：16×16 の升のうち、空でなく、輝度の標準偏差が 0.012 未満（階調の無い平らな面）の升の割合
        let flat = 0, cells = 0; for (let by = 0; by + 16 <= H; by += 16) for (let bx = 0; bx + 16 <= W; bx += 16) { let n = 0, s1 = 0, s2 = 0, skyN = 0;
          for (let y = by; y < by + 16; y++) for (let x = bx; x < bx + 16; x++) { const i = y * W + x; if (s[i * 4] > 240 && s[i * 4 + 1] > 240 && s[i * 4 + 2] > 240) { skyN++; continue; } const l = (0.2126 * a[i * 4] + 0.7152 * a[i * 4 + 1] + 0.0722 * a[i * 4 + 2]) / 255; n++; s1 += l; s2 += l * l; }
          if (n < 200) continue; cells++; if (Math.sqrt(Math.max(0, s2 / n - (s1 / n) ** 2)) < 0.012) flat++; }
        let blk = null; try { blk = L.block().frac; } catch (e) { /* */ }
        return { calls: info.calls, tris: info.tris, sky: +(sky / (W * H) * 100).toFixed(1), mean: +(sum / (W * H)).toFixed(3), dark: +(dk / (W * H) * 100).toFixed(1), sat1: +(sat1 / n1).toFixed(2),
          bands: band.map((v) => +(v / (W * H / 4)).toFixed(3)), layers, flatPct: +(flat / Math.max(1, cells) * 100).toFixed(1), block: blk, mode: L.R.combat.sim() && L.R.combat.sim().mode }; });
      await p.screenshot({ path: `${pre}_s${st}_${s}.jpg`, type: 'jpeg', quality: 85 });
      console.log(JSON.stringify(Object.assign({ st, s }, m)));
    }
    console.log(JSON.stringify({ st, peak: pk, errs: errs.slice(0, 5) })); await p.close();
  }
  await b.close(); })();
