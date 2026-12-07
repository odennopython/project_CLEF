// 顔の寄りを、ゲームの中（同じ描画・同じ色調）で凪（?orig=1）と見本（AvatarSample_B）を同じ画角・同じ光で撮って並べる（docs/95 §9）。
//   node tools/charbuild/facecheck.js <出力.jpg> [光=game|studio|side|both] [表情=neutral,angry,...]
//   行：上＝凪、下＝見本。列：正面・3/4・横（寄り）＋ 遊びの画角（滑走の斜め後ろ）。環境変数 VIEWS＝列の組（front,q,side,ride）、REF=0 で見本を撮らない
const { open, launch, SLICE2 } = require('../harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => {
  const out = path.resolve(process.argv[2] || path.join(SLICE2, 'shots', 'charbuild', 'face_check.jpg'));
  const lights = (process.argv[3] || 'game').split(',').flatMap((l) => (l === 'both' ? ['game', 'studio'] : [l]));
  const exprs = (process.argv[4] || 'neutral').split(',');
  const views = (process.env.VIEWS || 'front,q,side,ride').split(',');
  const b = await launch(); const rows = []; const allErr = [];
  for (const orig of (process.env.REF === '0' ? [true] : [true, false])) {
    const { p, errs } = await open(b, 390, 844, 2, `autostart&seed=11&q=high&noteach&duel=1&nocache${orig ? '&orig=1' : '&orig=0'}${process.env.X || ''}`);
    await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 200; i++) { L.tick(1 / 60, false); if (L.R.combat.sim() && L.R.combat.sim().mode === 'stalk') break; } });
    await p.evaluate(async (FOV) => { window.__SH = await import('/slice2/js/shade.js'); window.__FOV = FOV[0]; window.__TY = FOV[1]; const L = window.__slice, h = L.hero; L.enemy.root.visible = false; const X = h.ext; X.by = X.jy = X.ry = X.bf = X.bspin = X.bjy = X.flip = 0; X.leanX = X.leanZ = 0; X.headK = 0;
      h.play('ride', { snap: true }); for (let i = 0; i < 40; i++) h.update(1 / 60); window.__sun0 = window.__SH.ENV.sunDir.clone(); const c = L.camera; window.__cam0 = { p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov }; }, [+(process.env.FOV || 20), +(process.env.TY || 0)]);   // TY：狙いを上へ（m）   // FOV：寄りの画角（目を見る時は 6）
    for (const lt of lights) for (const ex of exprs) {
      const files = [];
      for (const v of views) {
        await p.evaluate(([v, lt, ex]) => { const L = window.__slice, T = L.THREE, h = L.hero, cam = L.camera, SH = window.__SH;
          h.update(1 / 60);
          const em = h.vrm && h.vrm.expressionManager; if (em) { for (const n of ['blink', 'happy', 'angry', 'sad', 'relaxed', 'surprised']) em.setValue(n, 0); if (ex !== 'neutral') em.setValue(ex, 1); em.update(); }
          const hd = h.head(new T.Vector3()); const hb = h.vrm.humanoid.getNormalizedBoneNode('head'); hb.updateWorldMatrix(true, false); const fw = new T.Vector3(0, 0, 1).transformDirection(hb.matrixWorld).setY(0).normalize().multiplyScalar(h.vrm.meta && h.vrm.meta.metaVersion === '0' ? -1 : 1); const up = new T.Vector3(0, 1, 0); const sd = fw.clone().cross(up).normalize();   // 頭の正面（滑走では体は横向き、頭は進む向き）。sd＝凪の右
          if (lt === 'studio') SH.ENV.sunDir.copy(fw.clone().multiplyScalar(0.72).addScaledVector(sd, -0.5).addScaledVector(up, 0.48).normalize());
          else if (lt === 'side') SH.ENV.sunDir.copy(fw.clone().multiplyScalar(0.3).addScaledVector(sd, -0.88).addScaledVector(up, 0.38).normalize());   // 横からの光（顔の陰の形を見る）
          else SH.ENV.sunDir.copy(window.__sun0);
          const tgt = hd.clone().addScaledVector(up, -0.035 + (window.__TY || 0));
          const D = { front: fw.clone(), q: fw.clone().multiplyScalar(Math.cos(0.61)).addScaledVector(sd, -Math.sin(0.61)), side: sd.clone().negate() }[v];
          if (D) { cam.fov = window.__FOV || 20; cam.position.copy(tgt).addScaledVector(D, 1.2).addScaledVector(up, 0.02); cam.up.set(0, 1, 0); cam.lookAt(tgt); }
          else { const C0 = window.__cam0; cam.position.copy(C0.p); cam.quaternion.copy(C0.q); cam.fov = C0.fov; }   // 遊びの画角（ゲームのカメラのまま）
          cam.updateProjectionMatrix(); cam.clearViewOffset(); cam.updateMatrixWorld(true); L.post.render(L.scene, cam); }, [v, lt, ex]);
        const f = out.replace(/\.jpg$/, `_${process.pid}_${orig ? 'o' : 'r'}_${lt}_${ex}_${v}.png`); await p.screenshot({ path: f, clip: v === 'ride' ? { x: 0, y: 100, width: 390, height: 640 } : { x: 0, y: 227, width: 390, height: 390 } }); files.push(f);
      }
      rows.push(files);
    }
    allErr.push(...errs.map((e) => (orig ? 'orig: ' : 'ref: ') + e)); await p.close();
  }
  // 並べる：行ごとに横へ、行を縦に
  const flat = rows.flat(); execFileSync('python3', [path.join(SLICE2, 'tools', 'sheet.py'), out, ...flat], { env: Object.assign({}, process.env, { COLS: String(views.length), H: process.env.H || 420 }) });
  flat.forEach((f) => fs.unlinkSync(f));
  console.log(JSON.stringify({ out, rows: rows.length, errs: allErr }, null, 1)); await b.close(); })();
