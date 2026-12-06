// 相手の見た目の差分（chars.js の LOOKS）を並べて撮る（docs/78 §32）。node tools/looks.js <名前,名前,…> [視点=front|q|side|head] 
//  環境変数：ANIM＝動き（既定 ride。番太の予兆は rv_tei_bkesa_t など）、TIMES＝0〜1 の時刻（カンマ。既定 0）、DUR＝動きの長さ秒（既定 0.9）、P2=1 で第二形（拍子木を落とす）、DUEL（既定 1）、OUT（出力名）
//  出力：shots/looks_<OUT>.jpg（左から名前×時刻の順）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => { const b = await launch(); const names = (process.argv[2] || 'plain').split(','), view = process.argv[3] || 'front', times = (process.env.TIMES || '0').split(',').map(Number), anim = process.env.ANIM || 'ride', dur = +(process.env.DUR || 0.9), duel = +(process.env.DUEL || 1);
  const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=11&q=high&noteach&duel=${duel}`);
  await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 120; i++) L.tick(1 / 60, false); });
  const files = []; let n = 0;
  for (const nm of names) for (const t of times) {
    await p.evaluate(async ([nm, anim, t, dur, p2]) => { const RV = await import('/slice2/js/rival_motion.js'), L = window.__slice, e = L.enemyNow ? L.enemyNow() : L.enemy; if (!e.__lk || e.__lk !== nm) { e.setLook(nm); e.mrole = ({ banta: 'banta', maneki: 'maneki', matoi: 'matoi', wakashu: 'matoi' })[nm] || null; e.__lk = nm; }
      RV.setRivalPhase(p2 ? 2 : 1); if (p2 && e.phaseUp) e.phaseUp(); e.play('ride', { snap: true }); for (let i = 0; i < 30; i++) e.update(1 / 60); e.play(anim, { dur, snap: true }); const d = RV.RV_ANIMS[anim] ? dur : (e.animDur || 1);
      let g = 0; const target = t * d; e.update(1e-4); while (e.animT < target - 1e-6 && g++ < 900) e.update(Math.min(1 / 60, target - e.animT)); for (let i = 0; i < 6; i++) e.update(1e-3); }, [nm, anim, t, dur, !!process.env.P2]);
    await p.evaluate(async ([view]) => { const L = window.__slice, T = L.THREE, e = L.enemyNow ? L.enemyNow() : L.enemy, h = L.hero; e.root.visible = true;
      const ep = e.root.getWorldPosition(new T.Vector3()), hp = h.root.getWorldPosition(new T.Vector3()), ax = hp.clone().sub(ep).setY(0).normalize(), sd = new T.Vector3(-ax.z, 0, ax.x), cam = L.camera;
      const V = { front: [1, 0.1, 4.3, 1.25, 0.82, 34], q: [0.75, 0.66, 5.6, 1.25, 0.9, 36], side: [0, 1, 5.6, 1.25, 0.9, 36], head: [1, 0.18, 2.1, 1.62, 1.55, 30], upper: [1, 0.12, 3.4, 1.4, 1.2, 32], back: [-1, 0.2, 5.6, 1.4, 0.9, 36], wide: [1, 0.1, 8.5, 2.0, 1.7, 40] }[view] || [1, 0.1, 4.3, 1.25, 0.82, 34];
      if (view === 'head') { const hd = e.head(new T.Vector3()); cam.position.copy(hd).addScaledVector(ax, 1.5).addScaledVector(sd, 0.35); cam.position.y = hd.y + 0.04; cam.fov = 26; cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.lookAt(hd.x, hd.y - 0.02, hd.z); }
      else { cam.position.copy(ep).addScaledVector(ax, V[0] * V[2]).addScaledVector(sd, V[1] * V[2]); cam.position.y = V[3]; cam.fov = V[5]; cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.lookAt(ep.x, V[4], ep.z); } cam.updateMatrixWorld(true);
      const hv = h.root.visible; h.root.visible = false; if (h.cloth) h.cloth.group.visible = false; for (const x of h.streamers) x.group.visible = false; L.post.render(L.scene, cam); h.root.visible = hv; }, [view]);
    const f = path.join(SLICE2, 'shots', `_lk_${process.pid}_${String(n++).padStart(3, '0')}.png`); await p.screenshot({ path: f, clip: view === 'head' ? { x: 45, y: 297, width: 300, height: 250 } : { x: 45, y: 170, width: 300, height: 500 } }); files.push(f); }
  const out = path.join(SLICE2, 'shots', `looks_${process.env.OUT || names[0] + (names.length > 1 ? '_n' : '') + (times.length > 1 ? '_t' : '')}${view === 'front' ? '' : '_' + view}.jpg`);
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), out, ...files], { env: Object.assign({}, process.env, { COLS: process.env.COLS || Math.min(files.length, 7), H: process.env.H || 440 }) }); for (const f of files) fs.unlinkSync(f);
  console.log(JSON.stringify({ out, errs, err: await p.evaluate(() => document.getElementById('err').textContent), info: await p.evaluate(() => { const L = window.__slice; return L.info; }) })); await b.close(); })();
