// ゲームの中で主人公を動かして 0.1 秒刻みに撮る（関節の破綻・焼き出し・LOD・輪郭線の確かめ。docs/95）。
//   node tools/charbuild/gamecheck.js <名前> [動き,動き,...] [視点=side|front|q|back|face]   環境変数 ORIG=0 で前の見本 AvatarSample_B（比べる用。既定の主人公は凪になったので ?orig=0 を付ける）、STEP＝刻み（秒、既定 0.1）、X＝URL に足す
//   出力：shots/charbuild/<名前>_<動き>_<視点>.jpg（左から 0.0, 0.1, … 秒）と、標準出力に JSON（三角形・描画・キャッシュ・作り替えの時間・エラー）
const { open, launch, SLICE2 } = require('../harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const OUT = path.join(SLICE2, 'shots', 'charbuild'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const name = process.argv[2] || 'gc', anims = (process.argv[3] || 'ride,k_guard,k_parry,k_slash,k_struck').split(','), views = (process.argv[4] || 'side').split(','), step = +(process.env.STEP || 0.1), orig = process.env.ORIG !== '0';
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=11&q=high&noteach&duel=1${orig ? '&orig=1' : '&orig=0'}${process.env.X || ''}`);
  await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 200; i++) { L.tick(1 / 60, false); if (L.R.combat.sim() && L.R.combat.sim().mode === 'stalk') break; } });
  const info = await p.evaluate(async () => { const L = window.__slice, h = L.hero, M = await import('/slice2/js/motion.js'); window.__AN = M.ANIMS;
    const lo = h.meshes.lo; return { cache: h.cache, buildMs: h.buildMs, stats: h.stats(), standIn: !!h.standIn, info: h.built && h.built.info && { tris: h.built.info.tris, atlas: h.built.info.atlas, textures: h.built.info.textures, lod: h.built.info.lod }, lo: lo ? lo.geometry.index.count / 3 : 0,
      expr: h.vrm && h.vrm.expressionManager ? h.vrm.expressionManager.expressions.map((e) => e.expressionName) : [] }; });
  const files = {};
  for (const an of anims) {
    const dur = await p.evaluate((an) => (window.__AN[an] ? window.__AN[an].dur : 1), an);
    const n = Math.max(1, Math.round(dur / step) + 1);
    for (const v of views) files[an + '_' + v] = [];
    await p.evaluate((an) => { const L = window.__slice, h = L.hero, X = h.ext; X.by = { k_guard: -0.42, k_parry: -0.3, k_slash: 0 }[an] || 0; X.jy = X.ry = X.bf = X.bspin = X.bjy = X.flip = 0; X.leanX = X.leanZ = 0; X.headK = 0;
      if (h.revive) h.revive(); h.play('ride', { snap: true }); for (let i = 0; i < 30; i++) h.update(1 / 60); h.play(an, { snap: true }); h.__t = 0; L.enemy.root.visible = false; }, an);
    for (let k = 0; k < n; k++) {
      await p.evaluate(([t]) => { const h = window.__slice.hero; while (h.__t < t - 1e-6) { const d = Math.min(1 / 60, t - h.__t); h.update(d); h.__t += d; } }, [k * step]);
      for (const v of views) {
        await p.evaluate((v) => { const L = window.__slice, T = L.THREE, h = L.hero, cam = L.camera; const c = h.rr.localToWorld(new T.Vector3(0, 0.8, 0)), hd = h.head(new T.Vector3());
          const fw = new T.Vector3(1, 0, 0).transformDirection(h.rr.matrixWorld).setY(0).normalize(), sd = new T.Vector3(0, 0, 1).transformDirection(h.rr.matrixWorld).setY(0).normalize();   // fw＝体の正面（模型の +z）を世界へ。rr は模型の +x を進行へ回している
          const V = { side: [fw.clone().multiplyScalar(0), sd, 4.6, 0.95, 0.8, 32], front: [null, fw, 4.6, 0.95, 0.8, 32], q: [null, fw.clone().add(sd).normalize(), 4.6, 1.1, 0.8, 32], back: [null, fw.clone().negate(), 4.6, 1.1, 0.8, 32], face: [null, fw, 1.0, 0, 0, 26] }[v];
          const dir = V[1];
          if (v === 'face') { cam.position.copy(hd).addScaledVector(dir, 1.6).addScaledVector(fw.clone().cross(new T.Vector3(0, 1, 0)).normalize(), -0.55); cam.fov = 24; cam.updateProjectionMatrix(); cam.lookAt(hd); }
          else { cam.position.copy(c).addScaledVector(dir, V[2]); cam.position.y = c.y + V[3] - 0.8 + 0.25; cam.fov = V[5]; cam.updateProjectionMatrix(); cam.lookAt(c.x, c.y + 0.05, c.z); }
          cam.clearViewOffset(); cam.updateMatrixWorld(true); L.post.render(L.scene, cam); }, v);
        const f = path.join(OUT, `_gc_${process.pid}_${an}_${v}_${k}.png`); await p.screenshot({ path: f, clip: v === 'face' ? { x: 45, y: 272, width: 300, height: 300 } : { x: 45, y: 122, width: 300, height: 600 } }); files[an + '_' + v].push(f); }
    }
  }
  const outs = [];
  for (const k of Object.keys(files)) { const out = path.join(OUT, `${name}_${k}.jpg`); execFileSync('python3', [path.join(SLICE2, 'tools', 'sheet.py'), out, ...files[k]], { env: Object.assign({}, process.env, { COLS: process.env.COLS || 12, H: process.env.H || 400 }) }); files[k].forEach((f) => fs.unlinkSync(f)); outs.push(out); }
  console.log(JSON.stringify({ outs, info, errs }, null, 1)); await b.close(); })();
