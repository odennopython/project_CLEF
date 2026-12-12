// 画が壁で塞がるコマを数える（CM、docs/155、QA の S4 660 秒の知らせ）：bot（無敵）で遊び、毎コマ、出来上がったカメラから画の 3×4 の線を街の当たり表（OCC）に引き、
//   画の左右の端の列の視線が、二人より手前で物に当たる割合（片側が手前の壁＝QA の 154_s4_wall.jpg の形）を測り、3/4 以上のコマを数える。寄せの画（cine）は別に数える。
//   node tools/cam_wall.js [stage=4] [秒=700] [seed=7] [out.json]   環境変数 Q（問いの足し）、SHOTDIR（片側 3/4 以上の区間の最初のコマを撮る、最大 6 枚）
const { open, launch } = require('./harness'), fs = require('fs'), path = require('path');
(async () => { const [stage = '4', sec = '700', seed = '7', out = ''] = process.argv.slice(2); const b = await launch();
  const { p, errs } = await open(b, 390, 844, 1, `stage=${stage}&autostart&seed=${seed}&q=low&fresh&god=1${process.env.Q ? '&' + process.env.Q : ''}`);
  await p.evaluate(() => { const L = window.__slice; L.R.combat.bot(true, 'human'); window.__cw = { segs: [], cur: null, n: 0, nc: 0, hit: 0, hitc: 0, max: 0 }; });
  let t = 0, shots = 0;
  while (t < +sec) { const r = await p.evaluate(() => { const L = window.__slice, C = L.cam, O = C.occ, W = window.__cw, cam = L.camera, ride = L.ride, DEG = Math.PI / 180; let newSeg = null;
      for (let k = 0; k < 60; k++) { const S = L.R.combat.sim(); if (S) { S.p.P = 0; if (S.dev) S.dev.god = true; } L.tick(1 / 60, false); if (!O || !O.ok || !S || !S.e) continue;
        const cp = ride.worldToLocal(cam.position.clone()), X = cp.x, Y = cp.y, Z = -cp.z, fw = cam.getWorldDirection(cam.position.clone()), dx = fw.x, dy = fw.y, dz = -fw.z, hl = Math.hypot(dx, dz) || 1;
        const P = S.p, E = S.e, dP = ((P.x - X) * dx + (P.z - Z) * dz) / hl, dE = ((E.x - X) * dx + (E.z - Z) * dz) / hl, ll = Math.max(dP, dE, 1), R0 = ll + 6, vh = Math.tan(cam.fov * DEG / 2), hw = Math.atan(vh * cam.aspect) * 0.7;
        let wf = 0; const near = Math.max(1.5, Math.min(dP, dE) - 0.5); for (const a of [-hw, hw]) { let wn = 0; for (const up of [-0.6 * vh, -0.2 * vh, 0.2 * vh, 0.6 * vh]) { const ca = Math.cos(a), sa = Math.sin(a), rx = (dx * ca + dz * sa) / hl, rz = (-dx * sa + dz * ca) / hl, ry = dy / hl + up; const u = O.seg(X, Y, Z, X + rx * near, Y + ry * near, Z + rz * near, 0, 0); if (u < 2) wn++; } wf = Math.max(wf, wn / 4); }   // 左右の端の列（半画角の 0.7）の 4 本の視線のうち、二人より手前（近い方の 0.5m 手前まで）で物に当たる割合の大きい方＝画の片側が手前の壁
        const cine = !!C.cine; if (cine) { W.nc++; if (wf >= 0.75) W.hitc++; } else { W.n++; if (wf >= 0.75) W.hit++; } W.max = Math.max(W.max, cine ? 0 : wf);
        const bad = !cine && wf >= 0.75; if (bad && !W.cur) { W.cur = { t0: +L.R.time.real.toFixed(2), mode: S.mode, set: S.ei, x: +X.toFixed(2), px: +P.x.toFixed(2), ex: +E.x.toFixed(2), sideW: +(C.sideW || 0).toFixed(2), wf: +wf.toFixed(2), n: 0 }; W.segs.push(W.cur); newSeg = W.cur; }
        if (bad) { W.cur.n++; W.cur.wfMax = Math.max(W.cur.wfMax || 0, +wf.toFixed(2)); } else W.cur = null; }
      return { t: L.R.time.real, newSeg }; });
    t = r.t; if (process.env.SHOTAT) { const at = process.env.SHOTAT.split(',').map(Number).filter((x) => x > t - 1 && x <= t); for (const x of at) { await p.evaluate(() => window.__slice.tick(1 / 60, true)); await p.screenshot({ path: path.join(process.env.SHOTDIR || '/tmp', `at_s${stage}_${x}.png`) }); } }
    if (!process.env.SHOTAT && r.newSeg && process.env.SHOTDIR && shots < 6) { await p.evaluate(() => window.__slice.tick(1 / 60, true)); await p.screenshot({ path: path.join(process.env.SHOTDIR, `wall_s${stage}_${r.newSeg.t0}.png`) }); shots++; } }
  const W = await p.evaluate(() => window.__cw), long = W.segs.filter((s) => s.n >= 6);
  const res = { stage, seed, sec: +sec, frames: W.n, wallFrac: +(W.hit / Math.max(1, W.n)).toFixed(4), wallSec: +(W.hit / 60).toFixed(2), cineWallSec: +(W.hitc / 60).toFixed(2), segs: W.segs.length, segs01: long.length, longest: W.segs.reduce((m, s) => Math.max(m, s.n), 0), top: W.segs.sort((a, b) => b.n - a.n).slice(0, 8), errs: errs.length };
  if (out) fs.writeFileSync(out, JSON.stringify(res)); console.log(JSON.stringify(res)); await b.close(); })();
