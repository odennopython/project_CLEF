// 主人公の型（キー）を 1 つずつ止めて、体の決まり（docs/79 §6.1・§7-2〜4）を測り、横・後ろから撮る（docs/78 §18）。模擬は止めたまま、主人公だけを動かす。
//  node tools/posecheck.js [名前=pc] [型@秒,型@秒,...]   → shots/<名前>_<視点>.jpg（並べた 1 枚）と、標準出力に表
//  数値（身長 1.6m 換算）：足首＝足首の間隔、膝＝膝の間隔（3 次元。≦足首が合格）、膝外＝板の軸（x）に沿った膝の開き − 足首の開き（正＝膝が足より外へ開く＝がに股。片膝を落とす・前へ踏み込む形は 3 次元の間隔が広がるのでこちらで見る）、膝差＝前後の膝の高さの差（≧0.06）、膝角差＝前後の膝の曲がりの差（°、≧10。docs/79 §6.1。横向きの立ち方では膝の高さは揃いやすいので、曲がりの差で見る）、重心＝腰の x が前足（板の鼻）〜後ろ足のどこか（0＝後ろ足、1＝前足。0.375〜0.625 は真ん中＝不合格）、
//   背＝足首の中点→腰→首の折れ角（°。0＝一直線）、万歳＝両手が肩より上で、両手の間隔が肩幅の 1.5 倍以上、刃＝刃の仰角（水平から。負＝剣先が下）、沈み＝腰の高さの差（待機から）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), { execFileSync } = require('child_process'), fs = require('fs');
const DEF = 'ride@0.6,k_guard@0.3,k_parry@0.02,k_parry@0.12,k_parry@0.3,k_slash@0.02,k_slash@0.08,k_slash@0.2,k_backflip@0.16,k_backflip@0.3,k_issen@0.2,k_issen@0.62,k_issen@1.1,k_ollie_a@0.28,k_flip_a@0.28,k_air_b@0.3,k_pslide_r@0.2,k_pslide_l@0.2,k_grind@0.3,k_spin@0.08,k_spin@0.5';
(async () => { const name = process.argv[2] || 'pc', specs = (process.argv[3] || DEF).split(',').map((s) => { const [a, t, by] = s.split('@'); return { a, t: +t, by: by === undefined ? null : +by }; });
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=11&q=high&noteach&duel=1`);
  await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 200; i++) { L.tick(1 / 60, false); if (L.R.combat.sim() && L.R.combat.sim().mode === 'stalk') break; } });
  const rows = [], files = { back: [], side: [] };
  for (const sp of specs) {
    const r = await p.evaluate(async ([sp]) => { const L = window.__slice, T = L.THREE, h = L.hero, rig = h.rig, s = rig.s, X = h.ext;
      const BY = { k_guard: -0.42, k_parry: -0.3, k_tail: -0.3, k_pslide_r: 1.1, k_pslide_l: -1.1, k_grind: 1.3, k_issen: -0.9, block: -0.42 };
      X.by = sp.by != null ? sp.by : (BY[sp.a] != null ? BY[sp.a] : 0); X.jy = X.ry = X.bf = X.bspin = X.bjy = X.flip = 0; X.leanX = X.leanZ = 0; X.headK = 0;
      h.play(sp.a, { snap: true }); const n = Math.max(1, Math.round(sp.t * 60)); for (let i = 0; i < n; i++) h.update(1 / 60);
      const W = rig.wp, P = (n) => W[n], d = (a, b) => a.distanceTo(b) / s;
      const la = P('leftFoot'), ra = P('rightFoot'), lk = P('leftLowerLeg'), rk = P('rightLowerLeg'), hip = P('hips'), nk = P('neck'), ls = P('leftUpperArm'), rs = P('rightUpperArm'), lh = P('leftHand'), rh = P('rightHand');
      const kang = (sd) => { const a = P(sd + 'UpperLeg').clone().sub(P(sd + 'LowerLeg')).normalize(), b2 = P(sd + 'Foot').clone().sub(P(sd + 'LowerLeg')).normalize(); return 180 - Math.acos(Math.max(-1, Math.min(1, a.dot(b2)))) * 180 / Math.PI; };   // 膝の曲がり（0＝伸び切り）
      const fx = la.x, bx = ra.x, frac = Math.abs(fx - bx) > 1e-4 ? (hip.x - bx) / (fx - bx) : 0.5;   // 左足＝板の鼻（前足）
      const mid = la.clone().add(ra).multiplyScalar(0.5), v1 = hip.clone().sub(mid).normalize(), v2 = nk.clone().sub(hip).normalize(), bend = Math.acos(Math.max(-1, Math.min(1, v1.dot(v2)))) * 180 / Math.PI;
      const shY = Math.max(ls.y, rs.y), shW = ls.distanceTo(rs), banzai = lh.y > shY && rh.y > shY && lh.distanceTo(rh) > 1.5 * shW;
      const g = h.grip(new T.Vector3()), tp = h.tip(new T.Vector3()), dv = tp.clone().sub(g);
      return { 型: sp.a + '@' + sp.t, 足首: +d(la, ra).toFixed(3), 膝: +d(lk, rk).toFixed(3), 膝外: +(((lk.x - rk.x) - (la.x - ra.x)) / s).toFixed(3), 膝差: +(Math.abs(lk.y - rk.y) / s).toFixed(3), 膝角差: +Math.abs(kang('left') - kang('right')).toFixed(0), 膝角: [+kang('left').toFixed(0), +kang('right').toFixed(0)], 重心: +frac.toFixed(2), 背: +bend.toFixed(0), 万歳: banzai, 刃: +(Math.asin(dv.y / dv.length()) * 180 / Math.PI).toFixed(0), 腰: +(hip.y / s).toFixed(2), 手右: [+(rh.x / s).toFixed(2), +(rh.y / s).toFixed(2), +(rh.z / s).toFixed(2)] }; }, [sp]);
    rows.push(r);
    for (const view of ['back', 'side']) { await p.evaluate(([view]) => { const L = window.__slice, T = L.THREE, h = L.hero.root.getWorldPosition(new T.Vector3()), en = L.enemyNow ? L.enemyNow() : L.enemy, e = en.root.getWorldPosition(new T.Vector3());
        const ax = e.clone().sub(h).setY(0).normalize(), sd = new T.Vector3(-ax.z, 0, ax.x), az = view === 'side' ? [0, 1] : [-1, 0.25], cam = L.camera;
        cam.position.copy(h).addScaledVector(ax, az[0] * 4.2).addScaledVector(sd, az[1] * 4.2); cam.position.y = 1.2; cam.fov = 34; cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.lookAt(h.x, 0.85, h.z); cam.updateMatrixWorld(true);
        const vis = en.root.visible; en.root.visible = false; L.post.render(L.scene, cam); en.root.visible = vis; }, [view]);
      const f = path.join(SLICE2, 'shots', `_pc_${process.pid}_${view}_${files[view].length}.png`); await p.screenshot({ path: f, clip: { x: 45, y: 200, width: 300, height: 480 } }); files[view].push(f); }
  }
  for (const view of ['back', 'side']) { const out = path.join(SLICE2, 'shots', `${name}_${view}.jpg`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), out, ...files[view]], { env: Object.assign({}, process.env, { COLS: process.env.COLS || 7, H: 360 }) }); files[view].forEach((f) => fs.unlinkSync(f)); }
  for (const r of rows) console.log(JSON.stringify(r)); console.log('errs', JSON.stringify(errs.slice(0, 5)), await p.evaluate(() => document.getElementById('err').textContent)); await b.close(); })();
