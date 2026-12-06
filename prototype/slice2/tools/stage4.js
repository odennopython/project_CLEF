// ステージ4（灯の消える街、docs/78 §36）の確かめ：停電の進み（uOut）と風の値ごとに撮って測る。node tools/stage4.js <名前> [停電:風 の組=0:0.6,0.5:0.8,0.9:1] [進めるコマ=240] [追加のクエリ]
//  組ごとに：開き直して同じコマまで描かずに進め、停電の進みと風を即座に当て、遊びのカメラで 1 枚。続けて決めた視点（道の脇・高い所・高架の下・足場とシートの寄り・クレーン・吊り物）で撮る。
//  測る物：描画回数・三角形（L.info）、テクスチャ（L.mem の合計）、コンソールのエラー。出力：shots/stage4_<名前>_*.jpg と shots/stage4_<名前>.json
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => {
  const name = process.argv[2] || 'v', pairs = (process.argv[3] || '0:0.6,0.5:0.8,0.9:1').split(',').map((x) => x.split(':').map(Number)), F = +(process.argv[4] || 240), extra = process.argv[5] || '', only = process.env.VIEWS ? process.env.VIEWS.split(',') : null;
  const b = await launch(), res = [];
  for (const [out, w] of pairs) {
    const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=high&stage=4&windauto=0&wind=${w}&fresh${extra ? '&' + extra : ''}`);
    await p.evaluate((F) => { const L = window.__slice; for (let i = 0; i < F; i++) L.tick(1 / 60, false); }, F);
    const set = (out, w) => p.evaluate(([out, w]) => { const L = window.__slice, S = L.R.s4; S.target = S.out = out; L.R.wind.set(w, { instant: true }); for (let i = 0; i < 6; i++) L.tick(1 / 60, i === 5); }, [out, w]);
    await set(out, w);
    const shots = [];
    const meas = () => p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 5; i++) L.tick(1 / 60, i === 4); const m = L.mem(), info = L.info;
      return { info, texMB: +(m.worldTexMB + m.skyMB + m.shadowMB + m.heroAtlasMB + m.enemyAtlasMB + (m.corpseAtlasMB || 0) + m.thMapMB * 2).toFixed(1), theme: m.theme }; });
    for (let k = 0; k < 2; k++) { const r = await meas(); const f = `stage4_${name}_o${out}_w${w}_${k}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f), type: 'jpeg', quality: 82 }); shots.push({ f, view: 'play', info: r.info, texMB: r.texMB }); }
    const at = await p.evaluate(() => { const L = window.__slice, s = L.world.stat.stage4, P = L.world.period, rz = L.ride.position.z; if (!s) return null;
      const pick = (a, n = 0) => a && a.length ? a.map(([x, z]) => [x, z + P * Math.round((rz - 20 - z) / P)]).sort((u, v) => Math.abs(u[1] - rz + 20) - Math.abs(v[1] - rz + 20))[n] || null : null;
      return { rz, at: { over: [pick(s.at.over, 0)], scaffold: [pick(s.at.scaffold, 0), pick(s.at.scaffold, 1), pick(s.at.scaffold, 2)], site: [pick(s.at.site, 0)], crane: [pick(s.at.crane, 0)], sign: [pick(s.at.sign, 0)], umbrella: [pick(s.at.umbrella, 0)], rope: [pick(s.at.rope, 0)], flag: [pick(s.at.flag, 0)] },
        stat: { scaffold: s.scaffold, sheet: s.sheet, site: s.site, crane: s.crane, over: s.over, hang: s.hang, sign: s.sign, flag: s.flag, umbrella: s.umbrella, rope: s.rope, lamp: s.lamp, tris: s.tris } }; });
    const views = [['side', [3.0, 2.0, 8], [2.0, 2.8, -30]], ['high', [0, 9, 14], [0, 3, -90]]];
    if (at) { const a = at.at, sg = (x) => Math.sign(x) || 1;
      const o = a.over[0], sc = a.scaffold[0], sc2 = a.scaffold[1], si = a.site[0], cr = a.crane[0], sn = a.sign[0], um = a.umbrella[0], ro = a.rope[0], fl = a.flag[0];
      if (o) views.push(['over', [0, 1.7, o[1] + 16], [0, 6.5, o[1] - 6], true], ['overlow', [3.2, 1.2, o[1] + 6], [-2, 7.5, o[1]], true]);
      if (sc) views.push(['scaff', [sc[0] - sg(sc[0]) * 3.6, 1.8, sc[1] + 7], [sc[0], 3.6, sc[1]], true], ['sheet', [sc[0] - sg(sc[0]) * 2.2, 3.2, sc[1] + 3.5], [sc[0], 4.2, sc[1]], true]);
      if (sc2) views.push(['scaff2', [sc2[0] - sg(sc2[0]) * 4.2, 2.2, sc2[1] + 10], [sc2[0], 4, sc2[1]], true]);
      if (si) views.push(['site', [si[0] - sg(si[0]) * 4, 2.2, si[1] + 12], [si[0] + sg(si[0]) * 3, 5.5, si[1]], true]);
      if (cr) views.push(['crane', [cr[0] > 0 ? 3 : -3, 3, cr[1] + 22], [cr[0], 24, cr[1]], true]);
      if (sn) views.push(['sign', [sn[0] - sg(sn[0]) * 2.4, 2.4, sn[1] + 5], [sn[0], 3.8, sn[1]], true]);
      if (um) views.push(['umbrella', [um[0] - sg(um[0]) * 2.0, 2.2, um[1] + 3.5], [um[0], 4.6, um[1]], true]);
      if (ro) views.push(['rope', [ro[0] - sg(ro[0]) * 2.2, 2.4, ro[1] + 4], [ro[0], 4.4, ro[1]], true]);
      if (fl) views.push(['flag', [fl[0] - sg(fl[0]) * 2.4, 5.0, fl[1] + 5], [fl[0], 9.0, fl[1]], true]); }
    for (const [tag, cp, tp, abs] of views) { if (only && !only.includes(tag)) continue;
      await p.evaluate(([cp, tp, abs]) => { const L = window.__slice, c = L.camera, z = abs ? 0 : L.ride.position.z; c.position.set(cp[0], cp[1], z + cp[2]); c.lookAt(tp[0], tp[1], z + tp[2]); c.updateMatrixWorld(); if (L.THEME.night && L.night) L.night.pre(L.scene, c); L.post.render(L.scene, c); }, [cp, tp, abs]);
      const f = `stage4_${name}_o${out}_w${w}_${tag}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f), type: 'jpeg', quality: 80 }); shots.push({ f, view: tag }); }
    res.push({ out, w, shots, errs, at: at && at.stat }); await p.close();
  }
  fs.writeFileSync(path.join(SLICE2, 'shots', `stage4_${name}.json`), JSON.stringify(res, null, 1)); console.log(JSON.stringify(res.map((r) => ({ out: r.out, w: r.w, errs: r.errs, calls: r.shots[0].info && r.shots[0].info.calls, tris: r.shots[0].info && r.shots[0].info.tris, tex: r.shots[0].texMB, stat: r.at }))));
  await b.close();
})();
