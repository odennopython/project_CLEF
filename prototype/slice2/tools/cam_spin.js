// F1s（CM、docs/155 §11、統括の決め (a)）：回転の技（combat の技の表で spin: 1）の一回ごとに、主人公の胸がカメラを向く（カメラの向きの逆から ±35°＝body ≥ 145°）連続時間の最長を、毎コマ（1/60 秒）測る。線＝1 回あたり 0.15 秒以下。
//   実時間（1/60 秒のコマ）とゲームの時間（S.gt。弾きのスローの間は遅く進む）の両方で数える。
//   あわせて F1（回転の技の間を外した正面 >135° の割合、0.1 秒ごと）も出す。qa_regress F1 と同じ開き方（技の解放あり・無敵・bot human）。
//   node tools/cam_spin.js [stages=1,4] [seeds=7,11,23] [秒=60]   環境変数 Q
const Q = require('./qa_lib');
const ALL = Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 } });
(async () => { const st = (process.argv[2] || '1,4').split(','), seeds = (process.argv[3] || '7,11,23').split(','), sec = +(process.argv[4] || 60); const b = await Q.launch(); const all = {};
  for (const n of st) { const spins = []; let tot = 0, front = 0;
    for (const seed of seeds) { const r = await Q.openQA(b, `stage=${n}&autostart&seed=${seed}&q=low&ready=all&god=1${process.env.Q ? '&' + process.env.Q : ''}`, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 600); await p.evaluate(() => window.RIDE.combat.bot(true, 'human'));
      await p.evaluate(() => { window.__sp = { spins: [], tot: 0, front: 0, cur: null, fr: [] }; });
      for (let it = 0; it < sec * 10; it++) await p.evaluate(() => { const L = window.__slice, C = L.cam, cam = L.camera, T = cam.position.constructor, HB = L.hero.vrm && L.hero.vrm.humanoid, bn = (n) => (HB ? HB.getRawBoneNode(n) : null), out = window.__sp;
        const body = () => { const ls = bn('leftShoulder') || bn('leftUpperArm'), rs = bn('rightShoulder') || bn('rightUpperArm'); if (!ls || !rs) return null; const rr = rs.getWorldPosition(new T()).sub(ls.getWorldPosition(new T())), f = new T(0, 1, 0).cross(rr); f.y = 0; if (f.lengthSq() < 1e-6) return null; f.normalize(); const cf = cam.getWorldDirection(new T()); cf.y = 0; cf.normalize(); return Math.acos(Math.max(-1, Math.min(1, f.dot(cf)))) * 57.2958; };
        for (let i = 0; i < 6; i++) { const S = L.R.combat.sim(); if (S) S.p.P = 0; L.tick(1 / 60, false); if (!S) continue;
          const spin = !!(S.pa && S.pa.def && S.pa.def.spin), view = !C.cine && !(C.gl && C.gl.orbit) && /^(stalk|approach|attack|staggered|retreat|open|broken)$/.test(S.mode);
          if (spin && view) { const bd = body(); if (bd == null) continue; if (!out.cur || out.cur.pa !== S.pa) { out.cur = { pa: S.pa, kind: S.pa.kind, run: 0, longest: 0, grun: 0, glongest: 0, n: 0, t: +L.R.time.real.toFixed(2), gt: S.gt }; out.spins.push(out.cur); } const gd = Math.max(0, S.gt - out.cur.gt); out.cur.gt = S.gt; out.cur.n++; if (bd >= 145) { if (!out.cur.run) out.cur.rt0 = +(S.gt - S.pa.t0).toFixed(3); out.cur.run += 1 / 60; out.cur.grun += gd; if (out.cur.run > out.cur.longest) { out.cur.lt = [out.cur.rt0, +(S.gt - S.pa.t0).toFixed(3)]; out.cur.slow = +(L.R.time.scale || 1).toFixed(2); } out.cur.longest = Math.max(out.cur.longest, out.cur.run); out.cur.glongest = Math.max(out.cur.glongest, out.cur.grun); } else { out.cur.run = 0; out.cur.grun = 0; } }
          else { out.cur = null; if (view && i === 5) { const bd = body(); if (bd != null) { out.tot++; if (bd > 135) { out.front++; out.fr.push({ t: +L.R.time.real.toFixed(1), m: S.mode, pa: S.pa ? S.pa.kind : '', face: !!C.faceOn, gl: C.gl ? 1 : 0, bd: Math.round(bd) }); } } } } } });
      const o = await p.evaluate(() => { const out = window.__sp; return { spins: out.spins.map((s) => ({ kind: s.kind, t: s.t, n: s.n, longest: +s.longest.toFixed(3), glongest: +s.glongest.toFixed(3), lt: s.lt, slow: s.slow })), tot: out.tot, front: out.front, fr: out.fr }; });
      if (process.env.DETAIL) for (const x of o.fr) console.log('  front', seed, JSON.stringify(x));
      if (process.env.DETAIL) for (const x of o.spins) if (x.longest > 0.1501) console.log('  over', seed, JSON.stringify(x));
      spins.push(...o.spins.map((x) => Object.assign(x, { seed }))); tot += o.tot; front += o.front; await p.context().close(); }
    const over = spins.filter((s) => s.longest > 0.15 + 1e-6), byKind = {}; for (const s of spins) { const k = byKind[s.kind] || (byKind[s.kind] = { n: 0, over: 0, max: 0, gover: 0, gmax: 0 }); k.n++; if (s.longest > 0.1501) k.over++; k.max = Math.max(k.max, s.longest); if (s.glongest > 0.1501) k.gover++; k.gmax = +Math.max(k.gmax, s.glongest).toFixed(3); }
    all['S' + n] = { F1noSpin: { frames: tot, front, pct: +(100 * front / Math.max(1, tot)).toFixed(2) }, F1s: { spins: spins.length, over: over.length, longestMax: Math.max(0, ...spins.map((s) => s.longest)), gameOver: spins.filter((s) => s.glongest > 0.1501).length, gameLongestMax: +Math.max(0, ...spins.map((s) => s.glongest)).toFixed(3), byKind } };
    console.log('S' + n, JSON.stringify(all['S' + n])); }
  await b.close(); })();
