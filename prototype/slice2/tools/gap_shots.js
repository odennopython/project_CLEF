// 一騎討ちの間の上限（Q6、docs/149 §10）：相手が板で追う姿の連続のコマ。node tools/gap_shots.js [ステージ=2,3] [出す所]
//   bot human で 600 コマ遊んだ後、runner（後ろへ滑り続ける）に替え、相手が追い始めた所（'chase'）から 0.25 秒ごとに 8 枚。各コマに間（m）を記録
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const ST = (process.argv[2] || '2,3').split(','), OUT = process.argv[3] || path.join(SLICE2, 'shots', 'gap'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await launch(); const res = {};
  for (const st of ST) { const { p, errs } = await open(b, 390, 844, 1, `stage=${st}&autostart&seed=11&q=high`);
    const f0 = await p.evaluate(() => { const L = window.__slice, C = L.R.combat; C.bot(true, 'human'); for (let i = 0; i < 600; i++) { L.tick(1 / 60, false); const S = C.sim(); if (S) S.p.P = 0; } C.bot(true, 'runner'); window.__ch = 0; L.R.bus.on('k', (e) => { if (e.type === 'chase') window.__ch++; });
      let f = 0; while (f < 60 * 40 && !window.__ch) { L.tick(1 / 60, false); f++; const S = C.sim(); if (S) S.p.P = 0; } for (let i = 0; i < 6; i++) L.tick(1 / 60, false); return f; });
    const frames = [], gaps = [];
    for (let i = 0; i < 8; i++) { const g = await p.evaluate(() => { const L = window.__slice, C = L.R.combat; for (let k = 0; k < 15; k++) { L.tick(1 / 60, k === 14); const S = C.sim(); if (S) S.p.P = 0; } const S = C.sim(); return S ? [+S.dirPE().d.toFixed(1), S.mode] : null; }); gaps.push(g); const f = path.join(OUT, `_g${st}_${i}.png`); await p.screenshot({ path: f }); frames.push(f); }
    const anims = await p.evaluate(() => Object.keys(window.__slice.present.stat.anims || {}).filter((k) => /push|pump|grab|flow/.test(k))); res[st] = { framesToChase: f0, gaps, anims, errs: errs.length ? errs.slice(0, 3) : 0 }; console.log(st, JSON.stringify(res[st]));
    const sh = path.join(OUT, `gap_s${st}.png`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), sh, ...frames], { env: Object.assign({}, process.env, { COLS: '8', H: '420' }) });
    execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('${sh}').convert('RGB'); im=im.resize((min(1600,im.width), round(im.height*min(1600,im.width)/im.width))); im.save('${sh.replace('.png', '.jpg')}', quality=82)`]); fs.unlinkSync(sh); for (const f of frames) fs.unlinkSync(f); await p.context().close(); }
  fs.writeFileSync(path.join(OUT, 'gap.json'), JSON.stringify(res, null, 1)); await b.close(); })();
