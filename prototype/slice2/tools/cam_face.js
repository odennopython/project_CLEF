// 主人公がカメラ側を向くコマ（CM、docs/155 §11・QA Q10・qa_regress F1 と同じ物差し）：bot（human・無敵）で遊び、0.1 秒ごとに、
//   寄せ・回り込みでない戦いの画（stalk〜broken）で、主人公の胸の向き（上 × 右肩−左肩）とカメラの向きの水平の角（body）を測る。135° 超＝正面。
//   正面のコマには、相手が主人公の前後どちらか（道の向き roadSg に沿った ez）・カメラから見た相手と主人公の奥行きの差・技（pa）・mode を添える。
//   KILL=1：とどめの寄せの画の間（2 コマごと）だけを測る（逆の画の確かめ）。
//   node tools/cam_face.js [stages=1,4] [seeds=7,11,23] [秒=60]   環境変数 Q（問いの足し）
const { open, launch } = require('./harness'), Q = require('./qa_lib');
const ALL = Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 } });   // qa_regress F1 と同じ進み具合（技の解放あり）
(async () => { const st = (process.argv[2] || '1,4').split(','), seeds = (process.argv[3] || '7,11,23').split(','), sec = +(process.argv[4] || 60); const b = await launch(); const res = {};
  for (const n of st) { let tot = 0, front = 0; const rows = [];
    for (const sd of seeds) { const r0 = await Q.openQA(b, `stage=${n}&autostart&seed=${sd}&q=low&ready=all&god=1${process.env.Q ? '&' + process.env.Q : ''}`, { init: Q.seed(ALL, Q.META()) }), p = r0.p; await Q.wait(p, 600);
      await p.evaluate(() => window.__slice.R.combat.bot(true, 'human'));
      const r = await p.evaluate(([sec, KILL]) => { const L = window.__slice, C = L.cam, R = L.R, cam = L.camera, T = cam.position.constructor, out = { tot: 0, front: 0, rows: [] };
        const HB = L.hero.vrm && L.hero.vrm.humanoid, bn = (n) => (HB ? HB.getRawBoneNode(n) : null);   // qa_lib の heroProbe と同じ骨
        for (let i = 0; i < sec * 60; i++) { const S = R.combat.sim(); if (S) { S.p.P = 0; if (S.dev) S.dev.god = true; } L.tick(1 / 60, false); if (i % (KILL ? 2 : 6)) continue;
          if (KILL ? !(S && C.cine && !C.cine.free) : (!S || C.cine || (C.gl && C.gl.orbit) || !/^(stalk|approach|attack|staggered|retreat|open|broken)$/.test(S.mode))) continue;   // KILL＝とどめの寄せの画（cine）の間だけ測る
          const ls = bn('leftShoulder') || bn('leftUpperArm'), rs = bn('rightShoulder') || bn('rightUpperArm'); if (!ls || !rs) continue;
          const rr = rs.getWorldPosition(new T()).sub(ls.getWorldPosition(new T())), f = new T(0, 1, 0).cross(rr); f.y = 0; if (f.lengthSq() < 1e-6) continue; f.normalize();
          const cf = cam.getWorldDirection(new T()); cf.y = 0; cf.normalize(); const body = Math.acos(Math.max(-1, Math.min(1, f.dot(cf)))) * 180 / Math.PI; out.tot++;
          if (body > 135) { out.front++; const hp = L.hero.root.getWorldPosition(new T()), ep = L.R.enemy && L.R.enemy.root ? L.R.enemy.root.getWorldPosition(new T()) : hp, c = cam.position, dH = hp.clone().sub(c).dot(cf), dE = ep.clone().sub(c).dot(cf);
            const rf = L.hero.root.getWorldDirection(new T()); rf.y = 0; rf.normalize(); const rootAng = Math.round(Math.acos(Math.max(-1, Math.min(1, rf.dot(cf)))) * 180 / Math.PI); out.rows.push({ rootAng, t: +R.time.real.toFixed(1), mode: S.mode, pa: S.pa ? S.pa.kind : '', ez: +((S.e.z - S.p.z) * (C.roadSg || 1)).toFixed(2), ex: +(S.e.x - S.p.x).toFixed(2), eNear: +(dH - dE).toFixed(2), body: Math.round(body), sideW: +(C.sideW || 0).toFixed(2), rs: C.roadSg, idx: C.cine ? C.cine.idx : -1, ct: C.cine ? +C.cine.t.toFixed(2) : -1, kc: C.stat.kc1 && C.stat.kc1.c ? [C.stat.kc1.c.r, C.stat.kc1.c.sg] : null, kc2: C.stat.kc2 && C.stat.kc2.c ? C.stat.kc2.c.r : null }); } }
        return out; }, [sec, !!process.env.KILL]);
      tot += r.tot; front += r.front; rows.push(...r.rows.map((x) => Object.assign(x, { seed: sd }))); await p.context().close(); }
    const cnt = (k) => { const m = {}; for (const x of rows) m[x[k]] = (m[x[k]] || 0) + 1; return m; };
    res['S' + n] = { tot, front, pct: +(100 * front / Math.max(1, tot)).toFixed(1), byMode: cnt('mode'), byPa: cnt('pa'), eBehind: rows.filter((x) => x.ez < 0).length, eNearer: rows.filter((x) => x.eNear > 0).length, sample: rows.slice(0, 12) };
    console.log('S' + n, JSON.stringify(res['S' + n])); }
  await b.close(); })();
