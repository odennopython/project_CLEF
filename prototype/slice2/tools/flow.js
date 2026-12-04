// 速さの感じを数で測る（docs/81 §4、docs/78 §24）。描きながら bot に遊ばせ、毎回の描画で：
//   (1) 縁の頻度（edge rate、Larish & Flach 1990）：画面の下 7 割に 16×28 の点を置き、点ごとに視線が路面（y=0、道の幅の内・45m まで）に当たる所の z を読む。
//       前の描画から今の描画までに、その点の下を何本の継ぎ目（world.js の roadSeams＝路面の式と同じ）が通ったかを数え、点の平均の「本/秒」にする。側溝の蓋の縁（0.6m ごと、道の端 0.52m）は別に数える。
//   (2) 流れの速さ（global optical flow rate）＝街の流れ（m/秒）÷ カメラの路面からの高さ（m）＝目の高さ/秒。
//   (3) カメラ：高さ・画角・ロール。
//  段（tier）を固定して測る：TIERS=0,2,4（既定）。各段 SEC 秒（既定 25）。出来事のスロー（弾き成功）の間は別に数える。
//  node tools/flow.js <名前> [query='autostart&bot=human&seed=7&q=high'] → shots/flow_<名前>.json。SHOTS=1 で段ごとに 6 枚撮る（shots/flow_<名前>_t<段>_<n>.png）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => { const b = await launch(); const name = process.argv[2] || 'x', q = process.argv[3] || 'autostart&bot=human&seed=7&q=high', SEC = +(process.env.SEC || 25), EVERY = 2;
  const TIERS = (process.env.TIERS || '0,2,4').split(',').map(Number);
  const { p, errs } = await open(b, 390, 844, 1, q);
  await p.evaluate(async () => { const m = await import('/slice2/js/world.js'); window.__seams = m.roadSeams || (() => []); });
  const res = {};
  for (const tier of TIERS) {
    await p.evaluate((tier) => { const L = window.__slice, M = L.R.combat.live.M; M.tier = tier; L.R.state.tier = tier; L.R.combat.live.tierSpd = (L.R.cfg.tierSpeed || [1])[tier] || 1; for (let i = 0; i < 90; i++) { M.tier = tier; L.tick(1 / 60, false); } }, tier);
    const rows = []; let shotN = 0;
    for (let t = 0; t < SEC; t += EVERY / 60) {
      const r = await p.evaluate(([tier, EVERY]) => { const L = window.__slice, T = L.THREE, C = L.R.combat, M = C.live.M, cam = L.camera;
        const pts = window.__fp = window.__fp || []; const seams = window.__seams;
        for (let i = 0; i < EVERY; i++) { M.tier = tier; const S0 = C.sim(); if (S0 && S0.e) { S0.e.B = Math.min(S0.e.B, 40); S0.p.P = Math.min(S0.p.P || 0, 50); } L.tick(1 / 60, i === EVERY - 1); }   // 段を保ち、相手を崩させない（とどめの画を混ぜない）
        const S = C.sim(), v = (L.R.cfg.speed || 7) * (L.R.speedMul || 1) * L.FE.flow, camY = cam.position.y, dt = EVERY / 60;
        const NX = 16, NY = 28, cur = []; const ray = new T.Vector3(); let n = 0, cross = 0, gut = 0, ng = 0;
        for (let iy = 0; iy < NY; iy++) for (let ix = 0; ix < NX; ix++) { const sx = -0.95 + 1.9 * ix / (NX - 1), sy = -0.97 + 1.3 * iy / (NY - 1);
          ray.set(sx, sy, 0.5).unproject(cam).sub(cam.position).normalize(); let hit = null;
          if (ray.y < -1e-3) { const k = -cam.position.y / ray.y, x = cam.position.x + ray.x * k, z = cam.position.z + ray.z * k; if (k < 45 && Math.abs(x) < 5.6) hit = [x, z]; }
          cur.push(hit); const pr = pts[iy * NX + ix];
          if (hit && pr) { n++; const z0 = Math.min(pr[1], hit[1]), z1 = Math.max(pr[1], hit[1]); if (z1 - z0 < 3) { for (const s of seams(z0, z1)) if (hit[0] >= s.x0 && hit[0] <= s.x1) cross++; if (Math.abs(hit[0]) > 5.08) { ng++; gut += Math.abs(Math.floor(hit[1] / 0.6) - Math.floor(pr[1] / 0.6)); } } } }
        window.__fp = cur;
        const sh = L.cam.sh || {}, roll = (sh.roll || 0) + (sh.rz || 0) + (L.cam.bank || 0);
        return { v: +v.toFixed(2), camY: +camY.toFixed(3), fov: +cam.fov.toFixed(2), roll: +roll.toFixed(2), n, edge: n ? cross / n / dt : 0, gutter: ng ? gut / ng / dt : 0, flowRate: +(v / Math.max(0.3, camY)).toFixed(3), slow: !!(S && S.rt < S.slowUntil && S.slowScale < 0.5), freeze: !!(S && S.rt < S.freezeUntil), mode: S && S.mode, tierSpd: +(L.R.state.tierSpd || 1).toFixed(3), frac: +(n / (NX * NY)).toFixed(3), cine: !!L.cam.cine }; }, [tier, EVERY]);
      rows.push(r);
      if (process.env.SHOTS && rows.length % Math.round(SEC * 30 / 6) === 5 && shotN < 6) await p.screenshot({ path: path.join(SLICE2, 'shots', `flow_${name}_t${tier}_${shotN++}.png`) });
    }
    const q = (a, f) => { const s = a.slice().sort((x, y) => x - y); return s.length ? +s[Math.min(s.length - 1, Math.floor(s.length * f))].toFixed(2) : null; };
    rows.splice(0, rows.length, ...rows.filter((r) => !r.cine && !/^(victory|intro|defeat|falling|issen|broken)$/.test(r.mode || '')));
    const sum = (rs) => ({ n: rs.length, v: q(rs.map((r) => r.v), 0.5), camY: q(rs.map((r) => r.camY), 0.5), fov: q(rs.map((r) => r.fov), 0.5), flowRate: q(rs.map((r) => r.flowRate), 0.5),
      edge: [q(rs.map((r) => r.edge), 0.25), q(rs.map((r) => r.edge), 0.5), q(rs.map((r) => r.edge), 0.75)], gutter: q(rs.map((r) => r.gutter), 0.5), roadFrac: q(rs.map((r) => r.frac), 0.5),
      rollAbs95: q(rs.map((r) => Math.abs(r.roll)), 0.95), rollAbsMax: q(rs.map((r) => Math.abs(r.roll)), 1) });
    res['tier' + tier] = { normal: sum(rows.filter((r) => !r.slow && !r.freeze && r.n > 20)), slow: sum(rows.filter((r) => r.slow && r.n > 20)) };
    console.log('tier', tier, JSON.stringify(res['tier' + tier]));
  }
  res.errs = errs; fs.writeFileSync(path.join(SLICE2, 'shots', `flow_${name}.json`), JSON.stringify(res, null, 1)); console.log('errs', errs.length, errs.slice(0, 3)); await b.close(); })();
