// 相手の動きの通し検査（docs/78 §16）：各戦を bot で N 秒まわし、再生された相手のキー・エラー・描画回数・三角形・足首／膝の間隔を数える。node tools/rvrun.js [秒=40] [bot=human]
const { open, launch } = require('./harness');
(async () => { const secs = +(process.argv[2] || 40), bot = process.argv[3] || 'human', out = {};
  for (const duel of (process.env.DUELS || '1,2,3').split(',').map(Number)) { const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=${bot}&seed=7&q=high&noteach&duel=${duel}`);
    const r = await p.evaluate(async ([secs, duel]) => { const L = window.__slice, C = L.R.combat; let calls = 0, tris = 0, nan = 0, ankMin = 9, ankMax = 0, kneeBad = 0, n = 0, banzai = 0; const modes = {}, tells = {};
      for (let i = 0; i < secs * 60; i++) { const draw = i % 6 === 5; L.tick(1 / 60, draw); const S = C.sim(), e = L.enemyNow ? L.enemyNow() : L.enemy; if (!S || !e || !e.rig) continue;
        if (duel === 3 && i === Math.floor(secs * 30) && S.phase === 1) { S.phase = 2; }   // 無風の第二形も通す
        modes[S.mode] = (modes[S.mode] || 0) + 1; if (S.action) tells[S.action.name] = 1;
        const rg = e.rig, s = rg.s, a = rg.wp.leftFoot.distanceTo(rg.wp.rightFoot) / s, k = rg.wp.leftLowerLeg.distanceTo(rg.wp.rightLowerLeg) / s; if (!(a === a)) nan++; else if (e.root.visible && S.mode !== 'falling' && S.mode !== 'victory' && !/push|dash_t/.test(e.animRaw || '')) { n++; ankMin = Math.min(ankMin, a); ankMax = Math.max(ankMax, a); if (k > a * 1.05 + 0.03) kneeBad++;
          const sh = rg.wp.leftUpperArm.y, lh = rg.wp.leftHand, rh = rg.wp.rightHand; if (lh.y > sh && rh.y > rg.wp.rightUpperArm.y && lh.distanceTo(rh) / s > 0.36 * 1.5) banzai++; }
        if (draw && L.info) { calls = Math.max(calls, L.info.calls); tris = Math.max(tris, L.info.tris); } }
      const an = L.present.stat.anims, ev = {}; for (const k in an) if (k.startsWith('e:')) ev[k.slice(2)] = an[k];
      return { calls, tris, nan, 足首: [+ankMin.toFixed(2), +ankMax.toFixed(2)], 膝が足首より広いコマ: kneeBad, 万歳のコマ: banzai, コマ: n, modes, tells: Object.keys(tells), anims: ev, stats: C.sim() && C.sim().stats, err: document.getElementById('err').textContent }; }, [secs, duel]);
    out['d' + duel] = Object.assign(r, { errs }); await b.close(); }
  console.log(JSON.stringify(out, null, 1)); })();
