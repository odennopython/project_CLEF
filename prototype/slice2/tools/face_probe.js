// 修練で主人公の顔がカメラから見えるコマを探す（docs/149 §15、オーナーの差し戻し 2026-12-12）。node tools/face_probe.js [技,…] [秒=20] [出す所]
//   見本（手本の bot）で各技を遊び、毎 0.1 秒：顔の向き（頭の骨の前）とカメラへの向きの角（0＝カメラを真っ直ぐ見る＝顔が全部見える、180＝背）、
//   段・動作・木人の相対位置・カメラの画（cine）か。角が 75° より小さい（顔が見える）コマを数え、その前後の 3 秒を 0.1 秒ごとに撮って並べる
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const IDS = (process.argv[2] || 'hajiki,ippaku,kiri,issen,mawari,kazenori,kuzushi,iaigiri').split(','), SEC = +(process.argv[3] || 20), OUT = process.argv[4] || path.join(SLICE2, 'shots', 'face'); fs.mkdirSync(OUT, { recursive: true });
const DM = process.env.DM || 'watch';
(async () => { const b = await launch(); const res = {};
  for (const id of IDS) { const { p, errs } = await open(b, 390, 844, 1, `stage=1&dojo=${id}&dm=${DM}&autostart=1&seed=7&q=low&skills=all` + (process.env.Q ? '&' + process.env.Q : ''));
    if (DM === 'try') await p.evaluate(() => window.RIDE.combat.bot(true, 'human'));
    const rows = [], shots = []; let lastShot = -99;
    for (let i = 0; i < SEC * 10; i++) {
      const r = await p.evaluate(() => { const L = window.__slice, T = L.THREE, C = L.R.combat; for (let k = 0; k < 6; k++) L.tick(1 / 60, k === 5); const S = C.sim(), h = L.hero;
        const head = h.vrm.humanoid.getNormalizedBoneNode('head'), q = head.getWorldQuaternion(new T.Quaternion()), f = new T.Vector3(0, 0, -1).applyQuaternion(q); f.y = 0; f.normalize();
        const hp = head.getWorldPosition(new T.Vector3()), cp = L.camera.getWorldPosition(new T.Vector3()), tc = cp.sub(hp); tc.y = 0; tc.normalize();
        return { t: +S.rt.toFixed(1), face: Math.round(Math.acos(Math.max(-1, Math.min(1, f.dot(tc)))) * 57.3), mode: S.mode, pa: S.pa ? S.pa.kind : '', dz: +(S.e.z - S.p.z).toFixed(1), cine: !!L.cam.cine, hold: !!S.hold }; });
      r.i = i; rows.push(r);
      if (r.face < 75 && i - lastShot > 30 && shots.length < 3) { lastShot = i; shots.push(i); }
    }
    const bad = rows.filter((r) => r.face < 75);
    res[id] = { frames: rows.length, faceSeen: bad.length, inCine: bad.filter((r) => r.cine).length, byMode: bad.reduce((o, r) => { const k = r.mode + (r.pa ? ':' + r.pa : '') + (r.cine ? ':cine' : ''); o[k] = (o[k] || 0) + 1; return o; }, {}), firstAt: bad.length ? bad[0].t : null, errs: errs.length };
    console.log(id, JSON.stringify(res[id]));
    fs.writeFileSync(path.join(OUT, `face_${id}_${DM}.json`), JSON.stringify(rows));
    await p.context().close(); }
  fs.writeFileSync(path.join(OUT, `face_${DM}.json`), JSON.stringify(res, null, 1)); await b.close(); })();
