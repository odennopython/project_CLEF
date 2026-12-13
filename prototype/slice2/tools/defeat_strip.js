// 修練で木人を倒した瞬間から、木人が戻って次を構えるまでの 0.1 秒刻みの並べ画（docs/149 §15）。node tools/defeat_strip.js [技,…] [出す所]
//   試す（bot human）で遊び、倒れ（falling）に入った所から、戻って 1.5 秒まで。各コマに顔とカメラの角（0＝顔が真っ直ぐカメラ）を記録し、60° より小さいコマの数を出す
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const IDS = (process.argv[2] || 'hajiki,ippaku,kiri,issen,mawari,kazenori,kuzushi,iaigiri').split(','), OUT = process.argv[3] || path.join(SLICE2, 'shots', 'defeat'); fs.mkdirSync(OUT, { recursive: true });
const FACE = () => { const L = window.__slice, T = L.THREE, S = L.R.combat.sim(), hd = L.hero.vrm.humanoid.getNormalizedBoneNode('head'), f = new T.Vector3(0, 0, -1).applyQuaternion(hd.getWorldQuaternion(new T.Quaternion())); f.y = 0; f.normalize(); const tc = L.camera.getWorldPosition(new T.Vector3()).sub(hd.getWorldPosition(new T.Vector3())); tc.y = 0; tc.normalize(); return { mode: S.mode, face: Math.round(Math.acos(Math.max(-1, Math.min(1, f.dot(tc)))) * 57.3) }; };
(async () => { const b = await launch(), res = {};
  for (const [ix, id] of IDS.entries()) { const { p, errs } = await open(b, 390, 844, 1, `stage=1&dojo=${id}&dm=try&autostart=1&seed=${11 + ix * 7}&q=low&skills=all`);   // 技ごとに種を変える＝倒し方（正面・回り込み・跳び斬りの後など）と倒した時の位置が変わる
    await p.evaluate(() => window.RIDE.combat.bot(true, 'human'));
    const found = await p.evaluate(() => { const L = window.__slice, C = L.R.combat; for (let i = 0; i < 60 * 60; i++) { L.tick(1 / 60, false); window.RIDE.dojo.step(); if (C.sim().mode === 'falling') return true; } return false; });
    if (!found) { res[id] = { defeated: false, note: '60 秒で倒れ無し（風乗りの稽古では木人を崩し切らない＝dojo.js の rules）' }; console.log(id, JSON.stringify(res[id])); await p.context().close(); continue; }
    const fr = [], faces = []; let after = -1;
    for (let i = 0; i < 70; i++) { const x = await p.evaluate((F) => { const L = window.__slice; for (let k = 0; k < 6; k++) { L.tick(1 / 60, k === 5); window.RIDE.dojo.step(); } return (0, eval)('(' + F + ')')(); }, FACE.toString());
      faces.push(x.face + (x.mode === 'falling' ? '' : '*')); const f = path.join(OUT, `_${id}_${i}.png`); await p.screenshot({ path: f }); fr.push(f);
      if (x.mode !== 'falling' && after < 0) after = i; if (after >= 0 && i - after >= 15) break; }
    const nF = faces.filter((s) => parseInt(s, 10) < 60).length;
    res[id] = { defeated: true, frames: fr.length, backToPlayAt: after, faceToCamera: nF, faces: faces.join(' '), errs: errs.length }; console.log(id, JSON.stringify(res[id]));
    const sh = path.join(OUT, `defeat_${id}.png`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), sh, ...fr], { env: Object.assign({}, process.env, { COLS: '15', H: '230' }) });
    execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('${sh}').convert('RGB'); s=min(1,1600/im.width); im=im.resize((round(im.width*s),round(im.height*s))); im.save('${sh.replace('.png', '.jpg')}', quality=80)`]); fs.unlinkSync(sh); for (const f of fr) fs.unlinkSync(f); await p.context().close(); }
  fs.writeFileSync(path.join(OUT, 'defeat.json'), JSON.stringify(res, null, 1)); await b.close(); })();
