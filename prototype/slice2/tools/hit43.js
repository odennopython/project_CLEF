// 弾き・受け・当たりの見え方の測り（docs/78 §43）。node tools/hit43.js <場面> [seed=7]   場面：parry|perfect|cutopen|eblock|deflected|hit
// 出力：JSON 1 行。隠れ率の最大（L.occ ratioD）、画角・二人の画面位置（頭・足）の範囲、寄りの前後の画面の高さ（身長の画面比）、エラー。
const { open, launch } = require('./harness');
(async () => { const scene = process.argv[2] || 'parry', seed = process.argv[3] || '7'; const b = await launch();
  const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=${seed}&q=high&noteach&duel=1`);
  const r = await p.evaluate(async ([scene]) => { const L = window.__slice, S = () => L.R.combat.sim();
    const until = (c, max = 3000) => { const f = new Function('S', 'return ' + c); for (let i = 0; i < max; i++) { L.tick(1 / 60, false); if (f(S())) return true; } return false; };
    const act = (c) => new Function('S', 'L', c)(S(), L);
    until("S.mode === 'stalk'", 600);
    const parry = (pre) => { until("S.mode === 'stalk'", 900); until(`S.action && !S.action.resolved && !S.action.peril && !S.action.move.rush && S.gt >= S.action.T - ${pre}`, 6000); act("S.flick('D')"); };
    if (scene === 'parry') parry(0.12); else if (scene === 'perfect') parry(0.02);
    else if (scene === 'hit') until("S.action && !S.action.resolved && S.gt >= S.action.T - 0.05", 6000);
    else { act("S.E.read = 0; S.habit.attack = -9; S.E.parry = 0"); until("S.mode === 'stalk' && !S.action", 900); act("const f = S.dirPE(), D = S.C.reach + 0.6; S.p.x = S.e.x - f.x * D; S.p.z = S.e.z - f.z * D; S.p.tw = null; S.e.tw = null;"); L.tick(1 / 60, false);
      if (scene === 'cutopen') act("S.mode = 'open'; S.modeStart = S.gt; S.modeUntil = S.gt + 1.2"); if (scene === 'deflected') act('S.guardUntil = S.gt + 0.6'); act("S.flick('U')"); }
    const T = L.THREE, v = new T.Vector3(), pr = (o, dy) => { o.getWorldPosition(v); v.y += dy; v.project(L.camera); return [v.x * 0.5 + 0.5, 0.5 - v.y * 0.5]; };
    const fr = { fov: [99, 0], hH: [], eH: [], hx: [9, -9], ex: [9, -9], ey: [9, -9], hy: [9, -9] }; let occMax = 0, occF = 0, parts = null, fovStart = null;
    for (let i = 0; i < 100; i++) { L.tick(1 / 60, i % 2 === 0); const fv = L.camera.fov; if (fovStart === null) fovStart = fv; fr.fov = [Math.min(fr.fov[0], fv), Math.max(fr.fov[1], fv)];
      const hh = pr(L.hero.root, 1.75), hf = pr(L.hero.root, 0), en = (L.enemyNow ? L.enemyNow() : L.enemy), eh = pr(en.root, 1.75), ef = pr(en.root, 0); fr.hH.push(hf[1] - hh[1]); fr.eH.push(ef[1] - eh[1]);
      fr.hx = [Math.min(fr.hx[0], hh[0], hf[0]), Math.max(fr.hx[1], hh[0], hf[0])]; fr.ex = [Math.min(fr.ex[0], eh[0], ef[0]), Math.max(fr.ex[1], eh[0], ef[0])]; fr.ey = [Math.min(fr.ey[0], eh[1]), Math.max(fr.ey[1], ef[1])]; fr.hy = [Math.min(fr.hy[0], hh[1]), Math.max(fr.hy[1], hf[1])];
      if (i % 2 === 0 && i < 70) { const o = L.occ(); if (o.charPx > 300 && o.ratioD > occMax) { occMax = o.ratioD; occF = i; parts = o; } } }
    const mx = (a) => +Math.max(...a).toFixed(3), mn = (a) => +Math.min(...a).toFixed(3);
    return { scene, stats: S().stats, fovStart: +fovStart.toFixed(1), fov: fr.fov.map((x) => +x.toFixed(1)), heroH: [mn(fr.hH), mx(fr.hH)], enemyH: [mn(fr.eH), mx(fr.eH)], heroX: fr.hx.map((x) => +x.toFixed(2)), enemyX: fr.ex.map((x) => +x.toFixed(2)), enemyTopY: +fr.ey[0].toFixed(2), heroFootY: +fr.hy[1].toFixed(2), occMax, occFrame: occF, parts, calls: L.info && L.info.calls, tris: L.info && L.info.tris }; }, [scene]);
  console.log(JSON.stringify(Object.assign(r, { errs, err: await p.evaluate(() => document.getElementById('err').textContent) }))); await b.close(); })();
