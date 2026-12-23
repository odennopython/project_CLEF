// EN（docs/133）：起動の一枚目に置く主人公の影絵を、遊びの 3D の主人公から焼く。node tools/en_bake_hero.js [秒,…] [向き°]
//   ステージ 1 を bot で走らせ、指定の秒で止め、主人公（体・板・刀）だけを素の描画（後処理なし）で、横から写す。
//   アルファ付きの PNG を scratch に置く（選んだ物を assets/brand/hero_*.webp にする）。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const SECS = (process.argv[2] || '3,5,7').split(',').map(Number), YAW = +(process.argv[3] || 70), OUT = process.env.OUT || path.join(require('os').tmpdir(), 'en_hero'), BW = +(process.env.BW || 600), BH = +(process.env.BH || 900), DK = +(process.env.DK || 3.2);
fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await launch();
  const { p, errs } = await open(b, 600, 900, 1, 'autostart&bot=expert&seed=7&q=high&stage=1' + (process.env.X || ''));
  let tPrev = 0;
  for (const s of SECS) {
    await p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, Math.round((s - tPrev) * 60)); tPrev = s;
    const d = await p.evaluate(([yaw, BW, BH, DK]) => { const L = window.__slice, T = L.THREE, R = L.renderer, sc = L.scene, hero = L.hero, root = hero.root;
      const keep = new Set(); root.traverse((o) => keep.add(o)); let pr = root.parent; while (pr) { keep.add(pr); pr = pr.parent; }
      const vis = []; sc.traverse((o) => { if (!keep.has(o) && o.visible && o.isMesh || (o.isPoints || o.isSprite || o.isLine) && !keep.has(o)) { vis.push(o); o.visible = false; } });
      const bg = sc.background, fog = sc.fog; sc.background = null; sc.fog = null;
      const box = new T.Box3().setFromObject(root), c = box.getCenter(new T.Vector3()), sz = box.getSize(new T.Vector3());
      const cam = new T.PerspectiveCamera(24, BW / BH, 0.1, 100), dist = Math.max(sz.y, sz.x, sz.z) * DK, a = yaw * Math.PI / 180;
      const fwd = new T.Vector3(0, 0, -1).applyQuaternion(root.getWorldQuaternion(new T.Quaternion())); fwd.y = 0; fwd.normalize();
      const side = new T.Vector3().crossVectors(fwd, new T.Vector3(0, 1, 0));
      const dir = fwd.clone().multiplyScalar(Math.cos(a)).add(side.clone().multiplyScalar(Math.sin(a)));
      cam.layers.mask = L.camera.layers.mask; cam.position.copy(c).addScaledVector(dir, dist).add(new T.Vector3(0, sz.y * 0.15, 0)); cam.lookAt(c);
      cam.updateMatrixWorld(true); cam.updateProjectionMatrix(); const px2 = (o) => { const v = o.getWorldPosition(new T.Vector3()).project(cam); return [(v.x + 1) / 2 * BW, (1 - v.y) / 2 * BH]; }, pts = {}; root.traverse((o) => { if (/J_Bip_(R_Hand|C_Head|C_Hips|L_Foot|R_Foot)$/.test(o.name) && !pts[o.name]) pts[o.name] = px2(o); });   // 焼き直した時に、前の絵と位置を合わせる目印
      const cc = new T.Color(); R.getClearColor(cc); const ca = R.getClearAlpha(); R.setClearColor(0x000000, 0);
      const rt = R.getRenderTarget(); R.setRenderTarget(null); const sz0 = new T.Vector2(); R.getSize(sz0); 
      const shoot = (col) => { const rt2 = new T.WebGLRenderTarget(BW, BH, { samples: 4 }); R.setRenderTarget(rt2); R.setClearColor(col, 1); R.clear(); R.render(sc, cam); const px = new Uint8Array(BW * BH * 4); R.readRenderTargetPixels(rt2, 0, 0, BW, BH, px); rt2.dispose(); R.setRenderTarget(null); return px; };
      const B = shoot(0x000000), Wt = shoot(0xffffff);   // 材質が透明度を書かない（0 のまま）ので、黒地と白地の差から透明度を出す
      const cv = document.createElement('canvas'); cv.width = BW; cv.height = BH; const g = cv.getContext('2d'), im = g.createImageData(BW, BH);
      for (let y = 0; y < BH; y++) for (let x0 = 0; x0 < BW; x0++) { const i = ((BH - 1 - y) * BW + x0) * 4, o = (y * BW + x0) * 4; let a = 255 - ((Wt[i] - B[i]) + (Wt[i + 1] - B[i + 1]) + (Wt[i + 2] - B[i + 2])) / 3; a = Math.max(0, Math.min(255, a));
        const k = a > 0 ? 255 / a : 0; im.data[o] = Math.min(255, B[i] * k); im.data[o + 1] = Math.min(255, B[i + 1] * k); im.data[o + 2] = Math.min(255, B[i + 2] * k); im.data[o + 3] = a; }
      g.putImageData(im, 0, 0); const url = cv.toDataURL('image/png');
      R.setRenderTarget(rt); R.setClearColor(cc, ca); sc.background = bg; sc.fog = fog; vis.forEach((o) => { o.visible = true; });
      return { url, pts, sz: [sz.x, sz.y, sz.z] }; }, [YAW, BW, BH, DK]);
    fs.writeFileSync(path.join(OUT, `hero_${s}_${YAW}.png`), Buffer.from(d.url.split(',')[1], 'base64')); console.log(s, d.sz, JSON.stringify(d.pts));
  }
  console.log('errs', errs.slice(0, 4)); await b.close(); })();
