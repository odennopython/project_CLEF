// O1（docs/154）の揺れの切り分け：qa_regress の O1_dojo_face と同じ道（修練の崩し斬りを bot human で遊ぶ）で、倒した後 2 秒の各測りに
//   体の向き・模擬の段・主人公の動作・木人の相対位置（前 z・横 x）・カメラの向き（模擬の道の向きからの角）を残し、最悪の窓の画を撮る。node tools/o1_probe.js [回数=3] [出す所]
//   KZ_SHELL=1 で殻
const Q = require('./qa_lib'), path = require('path'), fs = require('fs');
const N = +(process.argv[2] || 3), OUT = process.argv[3] || path.join(Q.SLICE2, 'shots', 'qa'); fs.mkdirSync(OUT, { recursive: true });
const ALL = Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 } }), SHELL = process.env.KZ_SHELL === '1';
const COMBAT = /^(stalk|approach|attack|staggered|retreat|broken|open)$/;
(async () => { const b = await Q.launch(); const all = [];
  for (let run = 0; run < N; run++) {
    const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1500);
    await Q.tapSel(r, '.kz-home .ent', ['技', '修練']); await Q.wait(p, 1200); await Q.tapSel(r, '.kz-dojo .tile.t-kuzushi', null); await Q.wait(p, 500); await Q.tapSel(r, '.kz-dojo .go', null); await Q.wait(p, 2500); await Q.waitReady(p); await Q.wait(p, 1500);
    for (let i = 0; i < 160 && SHELL && await r.page.evaluate(() => !!(window.KZShell && window.KZShell.busy)).catch(() => false); i++) await Q.wait(p, 250);
    await p.evaluate(() => { window.__rs = []; window.RIDE.bus.on('dojo:reset', () => { const S = window.RIDE.combat.sim(); window.__rs.push({ at: 'reset', gt: +S.gt.toFixed(2), n: window.__rs.length, p: [+S.p.x.toFixed(2), +S.p.z.toFixed(2)], e: [+S.e.x.toFixed(2), +S.e.z.toFixed(2)], mode: S.mode, pa: S.pa ? S.pa.kind : '', ptw: !!S.p.tw }); setTimeout(() => {}, 0); }); window.RIDE.combat.bot(true, 'human'); });
    let st = 'play', buf = [], t = 0, wins = 0;
    for (let i = 0; i < 900 && wins < 4; i++) { await Q.tick(p, 10, false); const u = await Q.uiProbe(p), h = await Q.heroProbe(p);
      if (/falling|victory/.test(u.mode)) { st = 'down'; continue; }
      if (st === 'down' && COMBAT.test(u.mode)) { st = 'after'; buf = []; t = 0; buf.rs = await p.evaluate(() => window.__rs.slice(-1)[0]); }
      if (st === 'after') { const x = await p.evaluate(() => { const S = window.RIDE.combat.sim(), L = window.__slice; const cf = L.camera.getWorldDirection(new L.THREE.Vector3()); return { gt: +S.gt.toFixed(2), nrs: window.__rs.length, p: [+S.p.x.toFixed(1), +S.p.z.toFixed(1)], mode: S.mode, pa: S.pa ? S.pa.kind : '', dx: +(S.e.x - S.p.x).toFixed(2), dz: +(S.e.z - S.p.z).toFixed(2), camYaw: Math.round(Math.atan2(cf.x, -cf.z) * 57.3) }; });
        buf.push(Object.assign({ body: h && h.body }, x)); t += 10;
        if (t >= 120) { const v = buf.map((q) => q.body).filter((q) => q != null).sort((a, c) => a - c), med = v[v.length >> 1]; wins++; all.push({ run, win: wins, med, max: v[v.length - 1], samples: buf, rs: buf.rs });
          if (med > 90) await Q.shot(p, OUT, `o1probe_r${run}_w${wins}`); st = 'play'; } } }
    await p.context().close(); console.log('run', run, all.filter((w) => w.run === run).map((w) => w.med).join(' ')); }
  fs.writeFileSync(path.join(OUT, 'o1probe.json'), JSON.stringify(all, null, 0));
  const bad = all.filter((w) => w.med > 90); console.log('bad windows', bad.length, '/', all.length); for (const w of bad) console.log(JSON.stringify({ run: w.run, win: w.win, med: w.med, rs: w.rs, s: w.samples.map((q) => `${q.body}:${q.mode}:${q.pa}:${q.dx},${q.dz}:${q.camYaw}`) }));
  await b.close(); })();
