// 道の端のカメラ（CM、docs/155、RV の知らせ）：主人公を道の端（x ±4.5）に置き続けて bot で遊び、カメラの画の手前（0.7・1.5m 先の 9 本の視線）に物（街の当たり表）があるコマを数える。
//   node tools/cam_edge.js [stages=1,2,3,4,5,6,7] [秒=40]   環境変数 Q で問いを足す（例 Q=off=nearocc で前の形）
//   出力：ステージごとに 手前に物のあるコマの割合（near）、出来上がったカメラの |x|（乗り物の座標）の最大、errs。0.5 秒ごとに左右の端を入れ替える
const { open, launch } = require('./harness');
(async () => { const st = (process.argv[2] || '1,2,3,4,5,6,7').split(','), sec = +(process.argv[3] || 40); const b = await launch(); const res = {};
  for (const n of st) { const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=5&q=low&fresh&stage=${n}${process.env.Q ? '&' + process.env.Q : ''}`);
    const r = await p.evaluate((sec) => { const L = window.__slice, C = L.cam, O = C.occ, DEG = Math.PI / 180; let nf = 0, hit = 0, xMax = 0;
      for (let i = 0; i < sec * 60; i++) { const S = L.R.combat.sim(); if (S && S.p) S.p.x = (Math.floor(i / 30) % 2 ? 1 : -1) * 4.5; L.tick(1 / 60, i % 30 === 29);
        if (!O || !O.ok || C.cine) continue; nf++; const cp = L.camera.position, rp = L.ride.position, fw = L.camera.getWorldDirection(cp.clone()), X = cp.x - rp.x, Y = cp.y - rp.y, Z = -(cp.z - rp.z); xMax = Math.max(xMax, Math.abs(X)); const vx = fw.x, vz = -fw.z, vl = Math.hypot(vx, vz) || 1, vy = fw.y / vl; let h = false;
        for (const a of [-0.22, 0, 0.22]) { const c = Math.cos(a), s = Math.sin(a), rx = (vx * c + vz * s) / vl, rz = (-vx * s + vz * c) / vl; for (const dy of [-0.45, 0, 0.4]) for (const d of [0.7, 1.5]) if (O.at(X + rx * d, Y + (vy + dy) * d, Z + rz * d, 0, 0.05)) h = true; }
        if (h) hit++; }
      return { nf, near: +(hit / Math.max(1, nf)).toFixed(3), xMax: +xMax.toFixed(2) }; }, sec);
    res['S' + n] = Object.assign(r, { errs: errs.length }); await p.close(); console.log('S' + n, JSON.stringify(res['S' + n])); }
  await b.close(); })();
