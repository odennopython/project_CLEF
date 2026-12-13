// qa_regress F1_fight_face と同じ進め方・同じ物差し（Q.tick 6 コマ・Q.heroProbe の body）で、正面（body>135°）のコマの内訳を出す（CM、docs/155 §11）。
//   node tools/cam_face2.js [stages=1,4] [seeds=7,11,23] [回=600]   環境変数 Q（問いの足し）
const Q = require('./qa_lib');
const ALL = Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 } });
(async () => { const st = (process.argv[2] || '1,4').split(','), seeds = (process.argv[3] || '7,11,23').split(','), N = +(process.argv[4] || 600); const b = await Q.launch();
  for (const n of st) { let tot = 0, front = 0; const rows = [];
    for (const seed of seeds) { const r = await Q.openQA(b, `stage=${n}&autostart&seed=${seed}&q=low&ready=all&god=1${process.env.Q ? '&' + process.env.Q : ''}`, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 600); await p.evaluate(() => window.RIDE.combat.bot(true, 'human'));
      for (let i = 0; i < N; i++) { await Q.tick(p, 6, false); const c = await p.evaluate(() => { const L = window.__slice, C = L.cam, S = L.R.combat.sim(); if (S) S.p.P = 0; return { m: S && S.mode, cine: !!C.cine, orbit: !!(C.gl && C.gl.orbit), pa: S && S.pa ? S.pa.kind : '', ez: S ? +((S.e.z - S.p.z) * (C.roadSg || 1)).toFixed(2) : 0, ex: S ? +(S.e.x - S.p.x).toFixed(2) : 0, gY: +((C.gY || 0) * 57.3).toFixed(0), face: !!C.faceOn, t: +L.R.time.real.toFixed(1) }; });
        if (c.cine || c.orbit || !/^(stalk|approach|attack|staggered|retreat|open|broken)$/.test(c.m || '')) continue; const h = await Q.heroProbe(p); if (!h) continue; tot++;
        if (h.body > 135) { front++; rows.push(Object.assign(c, { body: h.body, seed })); } }
      await p.context().close(); }
    const cnt = (k) => { const m = {}; for (const x of rows) m[x[k]] = (m[x[k]] || 0) + 1; return m; };
    console.log('S' + n, JSON.stringify({ tot, front, pct: +(100 * front / Math.max(1, tot)).toFixed(1), byPa: cnt('pa'), byMode: cnt('m'), ezNeg: rows.filter((x) => x.ez < 0).length, angBins: rows.reduce((m, x) => { const a = Math.round(Math.abs(Math.atan2(x.ex, x.ez) * 57.3) / 30) * 30; m[a] = (m[a] || 0) + 1; return m; }, {}), sample: rows.slice(0, 14) })); }
  await b.close(); })();
