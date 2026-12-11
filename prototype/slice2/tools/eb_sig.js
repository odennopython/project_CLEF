// eb_sig.js（docs/140 §20、担当 EB）：S7 の主の招き返し 4 つ（mkoL・mkoR・mkfL・mkfR）を、実際の動き（rival_motion の ksig）で、合図の止めの中（予兆の頭から 0.25 秒）で止めて撮る。遊ぶカメラ 390×844・画素比 1・縮めない。
//   node tools/eb_sig.js [遠さ m＝0]   出力：shots/arms/sig_four[_far].png（左から 開・左、開・右、拳・左、拳・右）
const { open, launch } = require('./harness'), path = require('path'), { execFileSync } = require('child_process');
(async () => { const FAR = +(process.argv[2] || 0), OUT = path.join(__dirname, '..', 'shots', 'arms'), files = [];
  for (const mv of ['mkoL', 'mkoR', 'mkfL', 'mkfR']) { const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=high&fresh&noteach&stage=7&set=11&ready=all`);
    let ok = false; for (let k = 0; k < 300 && !ok; k++) ok = await p.evaluate(([mv, FAR, AT]) => { const L = window.__slice; for (let i = 0; i < 6; i++) { L.tick(1 / 60, i === 5); const S = L.R.combat.sim(); if (!S || !S.E) continue;
        if (!S.E.__sg) { S.E.__sg = 1; for (const k2 of ['close', 'near', 'mid']) S.E[k2] = [[mv]]; S.E.far = [['approach']]; if (FAR) S.E.pref = FAR; }
        if (S.e) S.e.B = Math.min(S.e.B, 30); const a = S.action; if (S.mode === 'attack' && a && a.name === mv && S.gt - a.t0 >= AT) return true; } return false; }, [mv, FAR, +(process.env.AT || 0.25)]);
    const cn = await p.evaluate(() => { const L = window.__slice, TH = L.THREE; let m = null; L.scene.traverse((o) => { if (o.name === 'suzuCane') m = o; }); if (!m) return null; m.updateMatrixWorld(true); const a = m.localToWorld(new TH.Vector3(0, -0.35, 0)), b = m.localToWorld(new TH.Vector3(0, 0.75, 0)), pa = a.clone().project(L.camera), pb = b.clone().project(L.camera); return { len3d: +a.distanceTo(b).toFixed(3), scale: +m.getWorldScale(new TH.Vector3()).y.toFixed(3), px: +Math.hypot((pa.x - pb.x) * 195, (pa.y - pb.y) * 422).toFixed(0), a: [+(pa.x * 195 + 195).toFixed(0), +(422 - pa.y * 422).toFixed(0)], b: [+(pb.x * 195 + 195).toFixed(0), +(422 - pb.y * 422).toFixed(0)] }; });
    console.log('cane', mv, JSON.stringify(cn));
    const f = path.join(OUT, `_sig_${mv}.png`); await p.screenshot({ path: f }); files.push(f); console.log(mv, ok, errs.length); await b.close(); }
  const nm = 'sig_four' + (FAR ? '_far' : '') + (process.env.AT ? '_at' + process.env.AT : '');
  execFileSync('python3', ['-c', `from PIL import Image\nims=[Image.open(f) for f in ${JSON.stringify(files)}]\nw,h=ims[0].size\nout=Image.new('RGB',(w*4+24,h),(20,20,30))\nfor i,im in enumerate(ims): out.paste(im,(i*(w+8),0))\nout.save('${OUT}/${nm}.png')`]); for (const f of files) require('fs').unlinkSync(f); })();
