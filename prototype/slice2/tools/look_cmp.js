// 素の見た目（docs/99）と前の作り替え（?look=old）を、ゲームの中（同じ後処理・同じ色調）で同じ画角で撮って並べる。
//   node tools/look_cmp.js <出力.jpg> [列=front,q,side,body,ebody] [見た目=old,new]   環境変数 X（足す問い）、DUEL（相手の組。既定 1）、ROLE（相手の役を作り直す：neko,mufu）
//   行：見た目ごと。列：主人公の顔の寄り（正面・3/4・横）、主人公の全身、相手の全身（ROLE があれば役ごとに 1 列）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => {
  const out = path.resolve(process.argv[2] || path.join(SLICE2, 'shots', 'look', 'cmp.jpg'));
  const views = (process.argv[3] || 'front,q,side,body,ebody').split(','), looks = (process.argv[4] || 'old,new').split(',');
  const roles = (process.env.ROLE || '').split(',').filter(Boolean);
  const b = await launch(); const rows = [], allErr = [];
  for (const lk of looks) {
    const { p, errs } = await open(b, 390, 844, 2, `autostart&seed=11&q=${process.env.Q || 'high'}&noteach&duel=${process.env.DUEL || 1}&nocache${lk === 'old' ? '&look=old' : ''}${process.env.X || ''}`);
    await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 200; i++) { L.tick(1 / 60, false); if (L.R.combat.sim() && L.R.combat.sim().mode === 'stalk') break; } });
    const files = [];
    const shoot = async (v, who) => {
      await p.evaluate(([v, who]) => { const L = window.__slice, T = L.THREE, cam = L.camera; const c = who === 'hero' ? L.hero : L.enemy, o = who === 'hero' ? L.enemy : L.hero;
        o.root.visible = false; c.root.visible = true; const X = c.ext; X.by = X.jy = X.ry = X.bf = X.bspin = X.bjy = X.flip = 0; X.leanX = X.leanZ = 0;
        if (!window.__posed || window.__posed !== c) { c.play(who === 'hero' ? 'ride' : 'ready', { snap: true }); for (let i = 0; i < 60; i++) c.update(1 / 60); window.__posed = c; } else c.update(1 / 60);
        const em = c.vrm && c.vrm.expressionManager; if (em) { em.setValue('blink', 0); em.update(); }
        const hd = c.head(new T.Vector3()), hb = c.vrm.humanoid.getNormalizedBoneNode('head'); hb.updateWorldMatrix(true, false);
        const fw = new T.Vector3(0, 0, 1).transformDirection(hb.matrixWorld).setY(0).normalize().multiplyScalar(c.vrm.meta && c.vrm.meta.metaVersion === '0' ? -1 : 1);
        const up = new T.Vector3(0, 1, 0), sd = new T.Vector3().crossVectors(up, fw).normalize();
        let tgt = hd.clone().addScaledVector(up, -0.035), D = { front: fw.clone(), q: fw.clone().multiplyScalar(Math.cos(0.61)).addScaledVector(sd, -Math.sin(0.61)), side: sd.clone().negate() }[v], dist = 1.2, fov = 20;
        if (v === 'body' || v === 'ebody') { D = fw.clone().multiplyScalar(Math.cos(0.5)).addScaledVector(sd, -Math.sin(0.5)); const ft = c.root.getWorldPosition(new T.Vector3()); tgt = ft.clone().lerp(hd, 0.5); dist = 5.2; fov = 24; }
        cam.fov = fov; cam.position.copy(tgt).addScaledVector(D, dist).addScaledVector(up, v.endsWith('body') ? 0.25 : 0.02); cam.up.set(0, 1, 0); cam.lookAt(tgt);
        cam.updateProjectionMatrix(); cam.clearViewOffset(); cam.updateMatrixWorld(true); L.post.render(L.scene, cam); }, [v, who]);
      const f = out.replace(/\.jpg$/, `_${process.pid}_${lk}_${who}_${v}_${files.length}.png`); await p.screenshot({ path: f, clip: v.endsWith('body') ? { x: 0, y: 100, width: 390, height: 640 } : { x: 0, y: 227, width: 390, height: 390 } }); files.push(f); };
    for (const v of views) { if (v === 'ebody') continue; await shoot(v, 'hero'); }
    if (views.includes('ebody')) { await shoot('ebody', 'enemy');
      for (const r of roles) { await p.evaluate(async (r) => { const L = window.__slice, kind = { neko: 'ranger1', mufu: 'boss0', teisoku: 'grunt1' }[r]; const old = L.enemy, e = await L.ensureEnemy(kind); L.enemy = e; e.root.visible = true; e.root.position.copy(old.root.position); e.setFacing && e.setFacing(-1); window.__posed = null; }, r);
        await shoot('ebody', 'enemy'); } }
    rows.push(files);
    const info = await p.evaluate(() => { const L = window.__slice; L.post.render(L.scene, L.camera); return { hero: L.hero.stats(), enemy: L.enemy.stats(), heroInfo: L.hero.nat ? L.hero.nat.info : null }; });
    console.log(lk, JSON.stringify(info));
    allErr.push(...errs.map((e) => lk + ': ' + e)); await p.close();
  }
  const flat = rows.flat(); execFileSync('python3', [path.join(SLICE2, 'tools', 'sheet.py'), out, ...flat], { env: Object.assign({}, process.env, { COLS: String(rows[0].length), H: process.env.H || 420 }) });
  flat.forEach((f) => fs.unlinkSync(f));
  console.log(JSON.stringify({ out, errs: allErr }, null, 1)); await b.close(); })();
