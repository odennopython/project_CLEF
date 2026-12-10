// eb_rvseq（docs/140、EB）：rvseq.js の写し。Q＝開く URL の追加（例 Q='stage=3&set=3'）で型の相手を撮る。
// 相手の動きを、模擬を止めて 1 本ずつ撮る（docs/78 §16）。node tools/rvseq.js <duel=1|2|3> <名前,名前,…｜move:技名,…> [視点=front|q|side] [1 本あたりの枚数=6]
//  名前は rival_motion.js の登録名（rv_tei_kesa_t など）。move:kesa と書くと、その相手の 予兆→打ち→戻り を続けて撮る。P2=1 で無風の第二形。
//  出力：shots/rv_<duel>_<札>.jpg（1 行＝1 本。左から時間順）。足首・膝の間隔も数える（docs/79 §7-2）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => { const b = await launch(); const duel = +(process.argv[2] || 1), list = (process.argv[3] || 'ride').split(','), view = process.argv[4] || 'front', per = +(process.argv[5] || 6), tag = process.env.TAG || list[0].replace(/[:]/g, '_');
  const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=11&q=high&noteach&fresh&mob=0&${process.env.Q || "duel=" + duel}`);
  await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 120; i++) L.tick(1 / 60, false); });
  const files = [], rows = []; let n = 0;
  for (const item of list) {
    const frames = await p.evaluate(async ([item, per, p2, idle]) => { const RV = await import('/slice2/js/rival_motion.js'), L = window.__slice, e = L.enemyNow ? L.enemyNow() : L.enemy; const out = []; RV.setRivalPhase(p2 ? 2 : 1);
      let seq; if (item.startsWith('move:')) { const f = RV.rivalForm(e.role, { name: item.slice(5), id: 0, move: {} }, p2 ? 2 : 1); seq = [[f.t, 0.8], [f.s, 0.54], [f.r, 0.65]].filter((x) => x[0]); } else seq = [[item, RV.RV_ANIMS[item] && RV.RV_ANIMS[item].fit ? 0.8 : 0]];
      const total = seq.length; let first = true; for (const [nm, dur] of seq) { if (!RV.RV_ANIMS[nm]) { out.push({ nm, missing: true }); continue; } const d = RV.RV_ANIMS[nm], D = dur || d.dur, k = total > 1 ? (nm.endsWith('_s') ? 6 : nm.endsWith('_t') ? 5 : 3) : per; for (let i = 0; i < k; i++) out.push({ nm, t: D * (nm.endsWith('_s') ? [0.1, 0.22, 0.33, 0.42, 0.6, 1][Math.min(5, Math.round(i * 5 / (k - 1)))] : nm.endsWith('_r') ? (i + 1) / k : i / (k - 1)), D, first: first && i === 0, idle: !!idle }); first = false; }
      return out; }, [item, per, !!process.env.P2, !!process.env.IDLE]);
    let last = null;
    for (const fr of frames) { if (fr.missing) { rows.push({ nm: fr.nm, missing: true }); continue; }
      const info = await p.evaluate(async ([fr, view, fresh]) => { const RV = await import('/slice2/js/rival_motion.js'), L = window.__slice, T = L.THREE, e = L.enemyNow ? L.enemyNow() : L.enemy, h = L.hero, X = e.ext;
        if (!e.__sq && !fr.idle) { const st = L.present.e; e.__sq = 1; e.root.rotation.y += st.tau; X.by = Math.max(-1.3, Math.min(1.3, st.by + st.tau)); X.headK = 0; }   // 技の間は体が相手へ正対する（present.js の place：hk→0）
        if (fresh) { if (fr.first) { e.play('ride'); for (let i = 0; i < 12; i++) e.update(1 / 60); } e.play(fr.nm, { dur: fr.D }); e.__t = 0; }
        const d = RV.RV_ANIMS[fr.nm]; let guard = 0; while (e.__t < fr.t - 1e-6 && guard++ < 600) { const dt = Math.min(1 / 60, fr.t - e.__t); const air = d.air ? d.air(Math.min(1, (e.__t + dt) / fr.D)) : null; X.jy = air && air.jy || 0; X.ry = air && air.ry || 0; X.bf = air && air.bf || 0; X.bspin = air && air.bspin || 0; X.flip = air && air.flip || 0; X.bjy = air && air.bjy || 0; if (air && air.slide !== undefined) X.by = air.slide; e.update(dt); e.__t += dt; }
        if (fresh && fr.t === 0) e.update(1e-4);
        const ep = e.root.getWorldPosition(new T.Vector3()), hp = h.root.getWorldPosition(new T.Vector3()), ax = hp.clone().sub(ep).setY(0).normalize(), sd = new T.Vector3(-ax.z, 0, ax.x), cam = L.camera, az = { front: [1, 0.1], q: [0.75, 0.66], side: [0, 1], back: [-1, 0.2] }[view] || [1, 0.1], dist = 5.6;
        cam.position.copy(ep).addScaledVector(ax, az[0] * dist).addScaledVector(sd, az[1] * dist); cam.position.y = view === 'front' ? 1.5 : 1.25; cam.fov = 36; cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.lookAt(ep.x, 0.9, ep.z); cam.updateMatrixWorld(true);
        const hv = h.root.visible; h.root.visible = false; L.post.render(L.scene, cam); h.root.visible = hv;
        const rig = e.rig, s = rig.s; return { ankle: +(rig.wp.leftFoot.distanceTo(rig.wp.rightFoot) / s).toFixed(2), knee: +(rig.wp.leftLowerLeg.distanceTo(rig.wp.rightLowerLeg) / s).toFixed(2) }; }, [fr, view, last !== fr.nm]);
      last = fr.nm; const f = path.join(SLICE2, 'shots', `_rv_${process.pid}_${String(n++).padStart(3, '0')}.png`); await p.screenshot({ path: f, clip: { x: 35, y: 60, width: 320, height: 590 } }); files.push(f); rows.push({ nm: fr.nm, t: +fr.t.toFixed(2), ...info }); }
  }
  const out = path.join(SLICE2, 'shots', `rv_${duel}_${tag}${view === 'front' ? '' : '_' + view}.jpg`);
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), out, ...files], { env: Object.assign({}, process.env, { COLS: process.env.COLS || (list[0].startsWith('move:') ? 7 : per), H: process.env.H || 440 }) }); for (const f of files) fs.unlinkSync(f);
  const bad = rows.filter((r) => r.missing || r.knee > r.ankle * 1.02 + 0.02 || r.ankle > 0.5 || r.ankle < 0.38);
  console.log(JSON.stringify({ out, n: rows.length, 足首: [Math.min(...rows.map((r) => r.ankle || 9)), Math.max(...rows.map((r) => r.ankle || 0))], bad: bad.slice(0, 12), errs, err: await p.evaluate(() => document.getElementById('err').textContent) })); await b.close(); })();
