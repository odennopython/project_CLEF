// eb_maneki.js（docs/140 §20、担当 EB）：S7 の主の第二形「招き返し」の 2 つの形（開いた手＝腕を頭上へ伸ばし切る／拳＝肘を畳んで胸の前）を、遊ぶカメラ（390×844・画素比 1）で止めて撮る。統括の門（縮めずに見分けられるか）用。
//   体は今の主の仮の体（S7 組11）。腕は VRM の正規化した骨を直に回す（rival_motion の型を作る前の形の確かめ）。出力：shots/arms/mk_open.png・mk_fist.png・mk_pair.png（左右に並べる）
const { open, launch } = require('./harness'), path = require('path'), { execFileSync } = require('child_process');
(async () => { const OUT = path.join(__dirname, '..', 'shots', 'arms'), b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=high&fresh&noteach&stage=7&set=${process.env.SET || 11}&ready=all`);
  for (let k = 0; k < 40; k++) { const ok = await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 30; i++) L.tick(1 / 60, i === 29); const S = L.R.combat.sim(); return S.mode === 'stalk' && Math.hypot(S.e.x - S.p.x, S.e.z - S.p.z) > 3.0; }); if (ok) break; }
  for (const pose of ['open', 'fist', 'chest']) {
    const info = await p.evaluate((pose) => { const process = { env: {} }; const L = window.__slice, TH = L.THREE, e = (L.enemyNow && L.enemyNow()) || L.R.enemy, H = e.vrm.humanoid, Q = (x, y, z) => new TH.Quaternion().setFromEuler(new TH.Euler(x, y, z, 'XYZ'));
      if (!e.__yaw0) e.__yaw0 = e.root.rotation.y; { const cp = L.camera.getWorldPosition(new TH.Vector3()), rp = e.root.getWorldPosition(new TH.Vector3()), par = e.root.parent; const yw = Math.atan2(cp.x - rp.x, cp.z - rp.z); const pq = new TH.Quaternion(); if (par) par.getWorldQuaternion(pq); const pe = new TH.Euler().setFromQuaternion(pq, 'YXZ'); e.root.rotation.y = yw - pe.y + (+process.env.YOFF || 0); }   // 招き返しの止め＝主人公（カメラ）へ体を正対させる
      const set = (n, q) => { const nd = H.getNormalizedBoneNode(n); if (nd) nd.quaternion.copy(q); };
      if (pose === 'open') { set('rightShoulder', Q(0, 0, 0.25)); set('rightUpperArm', Q(0, 0, 1.45)); set('rightLowerArm', Q(0, 0, 0.05)); set('rightHand', Q(0, 0, 0)); }   // 右腕を頭の上へ真っ直ぐ（縦の一本線）
      else if (pose === 'chest') { set('rightShoulder', Q(0, 0, 0)); set('rightUpperArm', Q(0, 0.35, -1.25)); set('rightLowerArm', Q(0, 2.3, 0)); set('rightHand', Q(0, 0, 0)); }   // 肘を畳み、拳を胸の前（塊）＝統括の例。逆光では胴に埋もれた
      else { set('rightShoulder', Q(0, 0, 0.25)); set('rightUpperArm', Q(0, 0, 0.05)); set('rightLowerArm', Q(0, 0, 1.5)); set('rightHand', Q(0, 0, 0)); }   // 拳：上腕を真横へ水平に張り、肘を直角に立てて前腕を上へ（L の字、肘が体の外へ 30cm 出る）。開いた手＝縦の一本線との違いを影で
      H.update(); e.vrm.scene.updateMatrixWorld(true); L.renderer.render(L.scene, L.camera);
      const bb = new TH.Box3().setFromObject(e.root), a = bb.min.clone().project(L.camera), c = bb.max.clone().project(L.camera); return { h: Math.round(Math.abs(c.y - a.y) / 2 * 844) }; }, pose);
    await p.screenshot({ path: path.join(OUT, `mk_${pose}.png`) }); console.log(pose, JSON.stringify(info)); }
  execFileSync('python3', ['-c', `from PIL import Image\na=Image.open('${OUT}/mk_open.png');b=Image.open('${OUT}/mk_fist.png')\nout=Image.new('RGB',(a.size[0]*2+8,a.size[1]),(20,20,30));out.paste(a,(0,0));out.paste(b,(a.size[0]+8,0));out.save('${OUT}/mk_pair.png')`]);
  console.log('errs', errs.length); await b.close(); })();
