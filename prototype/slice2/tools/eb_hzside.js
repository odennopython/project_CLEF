// eb_hzside.js（docs/161 §15.12、担当 EB）：道の上の物と体の重なりを、横から 1 枚で確かめる。遊ぶ画面（左）と、同じ瞬間を主人公の真横から見た画（右）を並べる。
//   node tools/eb_hzside.js <名前> <stage> <set> <type> <KEY> <FROM>   例：barrel 2 2 barrel tB 0.1（樽の着く 0.1 秒後）
//   TOP=1 で真上から（物の線と体の足元の前後が見える）。SIDE＝横の距離 m（既定 5）、BOT＝bot（既定 novice）、Q＝足す旗。出力：shots/arms/hzside_<名前>.jpg・.json（主人公と物の距離）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => {
  const [name, st, set, type, key, from] = process.argv.slice(2);
  const b = await launch();
  const { p, errs } = await open(b, 390, 844, 2, `autostart&bot=${process.env.BOT || 'novice'}&seed=${process.env.SEED || 7}&q=high&fresh&noteach&stage=${st}&set=${set}&hz=1&hk_hz=1,1,1${process.env.Q ? '&' + process.env.Q : ''}`);
  const OUT = path.join(SLICE2, 'shots', 'arms');
  let ok = false; for (let c = 0; c < 400 && !ok; c++) ok = await p.evaluate(([ty]) => { const L = window.__slice; for (let i = 0; i < 60; i++) { L.tick(1 / 60, false); const S = L.R.combat.sim(); if (S && S.hz && S.hz.type === ty && S.gt - S.hz.t0 < 0.05) return true; } return false; }, [type]);
  if (!ok) { console.log(JSON.stringify({ name, err: 'no hazard' })); await b.close(); return; }
  await p.evaluate(([k, f]) => { const L = window.__slice; for (let i = 0; i < 3000; i++) { const S = L.R.combat.sim(), H = S && S.hz; if (!H || S.gt >= H[k] + f) break; L.tick(1 / 60, false); } L.tick(1 / 60, true); }, [key, +from]);
  const f1 = path.join(OUT, `_s_${name}_a.png`), f2 = path.join(OUT, `_s_${name}_b.png`); await p.screenshot({ path: f1 });
  const info = await p.evaluate(([side, top, cart]) => { const L = window.__slice, T = L.camera.position.constructor, cam = L.camera, S = L.R.combat.sim(), H = S.hz;
    const hp = L.hero.root.getWorldPosition(new T()), m = L.scene.getObjectByName(H ? 'hz_' + (H.type === 'side' ? 'side' + H.s : H.type) : '');
    const mp = m ? m.getWorldPosition(new T()) : null, sp = cam.position.clone(), sq = cam.quaternion.clone();
    if (cart && m && H) { const sg = H.s, L2 = (H.tEnd - H.tA) * 7, zc = -L2 / 2 + 10.4, tgt = m.localToWorld(new T(sg * 2.1, 0.7, zc)), eye = m.localToWorld(new T(sg * 2.1 - sg * 2.2, 2.6, zc + 5.2)); cam.position.copy(eye); cam.lookAt(tgt); }   /* CART=1：列の 2 台目の大八車を画の真ん中に（遊ぶ画面と同じく後ろ上から） */
    else if (top) { cam.position.set(hp.x, hp.y + 6, hp.z + 0.001); cam.lookAt(hp.x, hp.y, hp.z); } else { cam.position.set(hp.x + side, hp.y + 1.3, hp.z); cam.lookAt(hp.x, hp.y + 1.0, hp.z); } cam.updateMatrixWorld(true); if (L.post && L.post.render) L.post.render(L.scene, cam); else L.renderer.render(L.scene, cam);
    return { restore: [sp.toArray(), sq.toArray()], hero: hp.toArray().map((v) => +v.toFixed(2)), obj: mp ? mp.toArray().map((v) => +v.toFixed(2)) : null, rot: m ? [m.rotation.x, m.rotation.y, m.rotation.z].map((v) => +v.toFixed(2)) : null, rel: H ? +(S.gt - H.t0).toFixed(2) : null, stumble: S.gt < (S.stumbleUntil || 0) }; }, [+(process.env.SIDE || 5), !!process.env.TOP, !!process.env.CART]);
  await p.screenshot({ path: f2 });
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, `hzside_${name}.jpg`), f1, f2], { env: Object.assign({}, process.env, { H: '800' }) });
  fs.unlinkSync(f1); fs.unlinkSync(f2);
  fs.writeFileSync(path.join(OUT, `hzside_${name}.json`), JSON.stringify({ name, info, errs: errs.length }, null, 1));
  console.log(JSON.stringify({ name, info, errs: errs.length }));
  await b.close();
})();
