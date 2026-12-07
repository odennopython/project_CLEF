// 質感の調査用：人物（主人公）と路面・壁・植物などの寄りを撮る（docs/88）。node tools/tex_shot.js <ステージ> <出力名> [extraQuery]
//  視点：hero_face / hero_body / hero_blade / road / wall / sky  → shots/tex_<名前>_<視点>.jpg。?tex=1 など試作フラグは extraQuery で渡す
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => { const b = await launch(), st = process.argv[2] || '1', nm = process.argv[3] || 'base', ex = process.argv[4] || '';
  const { p, errs } = await open(b, 390, 844, +(process.env.DPR || 2), `autostart&seed=11&q=high&noteach&stage=${st}&fresh${ex ? '&' + ex : ''}`);
  await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 240; i++) L.tick(1 / 60, false); });
  console.error("ready");
  const views = (process.env.VIEWS || 'hero_face,hero_body,hero_blade,road,wall,sky').split(',');
  for (const v of views) {
    const url = await p.evaluate(async (v) => { const L = window.__slice, T = L.THREE, cam = L.camera, h = L.hero; const hp = h.root.getWorldPosition(new T.Vector3()); let ep = L.enemy.root.getWorldPosition(new T.Vector3());
      const ax = ep.clone().sub(hp).setY(0); if (ax.lengthSq() < 1e-3) ax.set(0, 0, -1); ax.normalize(); const sd = new T.Vector3(-ax.z, 0, ax.x);
      cam.clearViewOffset(); const set = (pos, look, fov) => { cam.position.copy(pos); cam.fov = fov; cam.updateProjectionMatrix(); cam.lookAt(look); cam.updateMatrixWorld(true); };
      const hd = h.head(new T.Vector3()), ch = h.chest(new T.Vector3()), gr = h.grip(new T.Vector3()), tip = h.tip(new T.Vector3());
      if (v === 'hero_face') set(hd.clone().addScaledVector(ax, 1.3).addScaledVector(sd, -0.7).add(new T.Vector3(0, 0.05, 0)), hd, 24);
      if (v === 'hero_body') set(ch.clone().addScaledVector(ax, 2.6).addScaledVector(sd, -1.9).add(new T.Vector3(0, 0.1, 0)), ch.clone().add(new T.Vector3(0, -0.2, 0)), 30);
      if (v === 'hero_blade') { const mid = gr.clone().lerp(tip, 0.5); set(mid.clone().addScaledVector(sd, +1.6).addScaledVector(ax, 0.5).add(new T.Vector3(0, 0.3, 0)), mid, 30); }
      if (v === 'road') set(hp.clone().add(new T.Vector3(0, 1.1, 0)).addScaledVector(ax, -1.5).addScaledVector(sd, -0.8), hp.clone().addScaledVector(ax, 3).add(new T.Vector3(0, 0, 0)), 55);
      if (v === 'wall') set(hp.clone().add(new T.Vector3(0, 1.6, 0)).addScaledVector(ax, 1.0), hp.clone().add(new T.Vector3(0, 2.4, 0)).addScaledVector(sd, 6).addScaledVector(ax, 6), 50);
      if (v === 'sky') set(hp.clone().add(new T.Vector3(0, 1.6, 0)), hp.clone().add(new T.Vector3(0, 40, 0)).addScaledVector(ax, 60), 55);
      L.post.render(L.scene, cam); return L.renderer.domElement.toDataURL('image/jpeg', 0.9); }, v);
    fs.writeFileSync(path.join(SLICE2, 'shots', `tex_${nm}_s${st}_${v}.jpg`), Buffer.from(url.split(',')[1], 'base64')); }
  console.log(JSON.stringify({ errs })); await b.close(); })();
