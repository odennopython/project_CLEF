// eb_drop8.js（docs/140 §19、担当 EB）：越屋根からの降り打ち（入りの一太刀）を、遊ぶカメラ（390×844、主人公の後ろ）で 0.1 秒ごとに 8 コマ撮って横に並べる。
//   node tools/eb_drop8.js <名前> <stage> <set> <得物 wpn> <技> [前に足すコマ=0]   探す間も 30 コマに 1 回描く（カメラが進まないと模擬の画の判定が狂う）
//   出力：shots/arms/d8_<名前>.jpg（8 コマ）と .json（コマごとの高さ hy・主人公までの dz・相手の画の箱 ebox＝NDC、得物込み）
const { open, launch } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => { const [name, st, set, wpn, mv] = process.argv.slice(2), pre = +(process.argv[7] || 0), OUT = path.join(__dirname, '..', 'shots', 'arms');
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=${process.env.SEED || 11}&q=high&fresh&noteach&mob=0&stage=${st}&set=${set}`);
  let found = false; for (let k = 0; k < 3000 && !found; k++) found = await p.evaluate(([w, m]) => { const L = window.__slice; for (let i = 0; i < 30; i++) { L.tick(1 / 60, i % 10 === 9); const S = L.R.combat.sim(); if (S && S.E && (w === '*' || S.E.wpn === w) && S.mode === 'attack' && S.action && (m.endsWith('*') ? S.action.name.startsWith(m.slice(0, -1)) : S.action.name === m) && S.gt - S.action.t0 < 0.05) return true;   /* 得物 '*'＝何でも、技の終わりの '*'＝頭が合う技 */ } return false; }, [wpn, mv]);
  if (!found) { console.log(JSON.stringify({ name, err: 'not found', errs: errs.length })); await b.close(); return; }
  const rows = [], files = [];
  for (let k = 0; k < (+process.env.N || 8) + pre; k++) { const r = await p.evaluate(() => { const L = window.__slice, TH = L.THREE; for (let i = 0; i < 5; i++) L.tick(1 / 60, false); L.tick(1 / 60, true); const S = L.R.combat.sim(), e = (L.enemyNow && L.enemyNow()) || L.R.enemy;
      let eb = null; try { const bb = new TH.Box3().setFromObject(e.root); let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const X of [bb.min.x, bb.max.x]) for (const Y of [bb.min.y, bb.max.y]) for (const Z of [bb.min.z, bb.max.z]) { const v = new TH.Vector3(X, Y, Z).project(L.camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } eb = [+x0.toFixed(2), +x1.toFixed(2), +y0.toFixed(2), +y1.toFixed(2)]; } catch (er) { /* 箱なし */ }
      return { gt: +S.gt.toFixed(2), act: S.action ? S.action.name : '', mode: S.mode, hy: +(S.e.hy || 0).toFixed(2), dz: +(S.e.z - S.p.z).toFixed(2), cy: +(S.camYaw || 0).toFixed(2), ebox: eb }; });
    if (k < pre) continue; rows.push(r); const f = path.join(OUT, `_d8_${name}_${k}.png`); await p.screenshot({ path: f }); files.push(f); }
  const py = `from PIL import Image\nims=[Image.open(f) for f in ${JSON.stringify(files)}]\nw,h=ims[0].size\nout=Image.new('RGB',(w*len(ims)+4*(len(ims)-1),h),(20,20,30))\nfor i,im in enumerate(ims): out.paste(im,(i*(w+4),0))\nout.save('${path.join(OUT, 'd8_' + name + '.jpg')}',quality=85)\nprint(out.size)`;
  execFileSync('python3', ['-c', py]); for (const f of files) fs.unlinkSync(f);
  const cut = rows.map((r, i) => r.ebox && (r.ebox[0] < -1 || r.ebox[1] > 1 || r.ebox[2] < -1 || r.ebox[3] > 1) ? i + 1 : 0).filter(Boolean);
  const res = { name, rows, cutFrames: cut, errs: errs.length }; fs.writeFileSync(path.join(OUT, 'd8_' + name + '.json'), JSON.stringify(res, null, 1)); console.log(JSON.stringify({ name, cut, errs: errs.length, dz: rows.map((r) => r.dz), hy: rows.map((r) => r.hy) })); await b.close(); })();
