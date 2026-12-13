// 道（road）と地面（gnd）の取り違え（docs/154 Q16）の数え：?dev・bot human・無敵で T0 秒まで描かずに進め、0.1 秒おきに N コマ、
// 同じコマを 3 通りに描いて比べる：A＝ふつう、B＝地面を消す、C＝道を消す。B と C が違う画素（＝道の見える所）で、A が C に近ければ「平らなコマ」（地面が道の上に出た）。
// STAGES=1,2,3,4,5,6,7 T0=10 N=300 node tools/qa_roadgnd.js → shots/qa/roadgnd/roadgnd_{STAGES}.json。SHOT=1 で平らなコマを png に残す
const Q = require('./qa_lib.js'), path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '..', 'shots/qa/roadgnd'), ALL = [1, 2, 3, 4, 5, 6, 7]; fs.mkdirSync(OUT, { recursive: true });
const T0 = +(process.env.T0 || 10), N = +(process.env.N || 300);
(async () => { const b = await Q.launch(), out = {};
  for (const n of (process.env.STAGES || '3').split(',')) { const o = { T0, N, flat: [], mask: [], errs: [] };
    const r = await Q.openQA(b, `stage=${n}&dev&autostart&seed=${process.env.SEED || 7}&q=low&god=1`, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1200);
    if (await p.evaluate(() => { const d = document.getElementById('devp'); return !!d && getComputedStyle(d).display !== 'none'; })) { await Q.tapSel(r, '#devp button', '閉じる'); await Q.wait(p, 600); }
    await p.evaluate(() => { const R = window.RIDE; R.combat.bot(true, 'human'); if (R.dev) R.dev.god = true; });
    let g = 0; while (g < T0) { await Q.tick(p, 30, false); g += 0.5; await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) S.p.P = 0; }); }
    for (let k = 0; k < N; k++) {
      await Q.tick(p, 5, false);
      const s = await p.evaluate(() => { const L = window.__slice, S = L.R.combat.sim(); if (S) S.p.P = 0; const gl = L.renderer.getContext(), M = L.world.meshes;
        const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, y0 = 0, h = Math.floor(H * 0.55), buf = new Uint8Array(W * h * 4);   // 下の 55%（WebGL の行は下から）
        const read = () => { gl.readPixels(0, y0, W, h, gl.RGBA, gl.UNSIGNED_BYTE, buf); const o = new Int16Array(Math.ceil(W / 4) * Math.ceil(h / 4) * 3); let i = 0; for (let y = 0; y < h; y += 4) for (let x = 0; x < W; x += 4) { const j = (y * W + x) * 4; o[i++] = buf[j]; o[i++] = buf[j + 1]; o[i++] = buf[j + 2]; } return o; };
        L.tick(1 / 60, true); const A = read(); if (!M.gnd || !M.road) return { none: true };
        M.gnd.visible = false; L.post.render(L.scene, L.camera); const B = read(); M.gnd.visible = true;
        M.road.visible = false; L.post.render(L.scene, L.camera); const C = read(); M.road.visible = true;
        let m = 0, ab = 0, ac = 0; for (let i = 0; i < A.length; i += 3) { const bc = Math.abs(B[i] - C[i]) + Math.abs(B[i + 1] - C[i + 1]) + Math.abs(B[i + 2] - C[i + 2]); if (bc < 40) continue; m++;
          ab += Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); ac += Math.abs(A[i] - C[i]) + Math.abs(A[i + 1] - C[i + 1]) + Math.abs(A[i + 2] - C[i + 2]); }
        return { cz: L.ride ? Math.round(L.ride.position.z + L.hero.root.position.z) : null, m: m / (A.length / 3), ab: m ? ab / m : 0, ac: m ? ac / m : 0, mode: S && S.mode, ph: L.R.state.phase }; });
      if (s.none) { o.noGnd = true; break; }
      const flat = s.m > 0.02 && s.ac < s.ab; o.mask.push(+s.m.toFixed(3)); if (k === 0) o.cz0 = s.cz; o.cz1 = s.cz;
      if (flat) { o.flat.push({ k, cz: s.cz, t: +(T0 + k * 0.1).toFixed(1), mode: s.mode, ab: Math.round(s.ab), ac: Math.round(s.ac), m: +s.m.toFixed(2) }); if (process.env.SHOT) await Q.shot(p, OUT, `s${n}_flat_${String(k).padStart(3, '0')}`); }
      if (s.ph === 'clear') break; }
    o.frames = o.mask.length; o.nFlat = o.flat.length; o.small = o.mask.filter((x) => x <= 0.02).length; o.errs = r.errs.slice(0, 5);
    console.log('S' + n, JSON.stringify({ cz: [o.cz0, o.cz1], frames: o.frames, nFlat: o.nFlat, small: o.small, noGnd: o.noGnd, first: o.flat.slice(0, 8), errs: o.errs }));
    delete o.mask; out['S' + n] = o; await p.context().close(); }
  fs.writeFileSync(path.join(OUT, 'roadgnd_' + (process.env.STAGES || '3').replace(/,/g, '') + '_t' + T0 + '.json'), JSON.stringify(out, null, 1)); await b.close(); })();
