// P2（docs/128 §12）：各ステージの始めの画（章の札の時の 3D）の、表示の色の平均と広がり（RGB、0〜1）を測る。殻の入れ替えの「時刻の寄せ」の行き先（main.js の LOOK1）。
//   node tools/p2_look_stats.js [1,2,…,ring] → 標準出力に JSON（そのまま main.js の LOOK1 に写す。ステージを絞ると、その分だけ出る＝足す時は手で合わせる）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => { const b = await launch(), out = {}, tmp = path.join(SLICE2, 'shots', 'p2', '_ls.png');
  for (const st of (process.argv[2] ? process.argv[2].split(',') : ['1', '2', '3', '4', '5', 'ring'])) { const { p } = await open(b, 390, 844, 1, (st === 'ring' ? 'ring=1' : `stage=${st}`) + '&card=1&q=high&seed=7');
    await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 90; i++) L.tick(1 / 60, i === 89); document.getElementById('ui').style.visibility = 'hidden'; });
    await p.screenshot({ path: tmp });
    out[st] = JSON.parse(execFileSync('python3', ['-c', `from PIL import Image, ImageStat\nim=Image.open('${tmp}').convert('RGB').resize((97,211))\ns=ImageStat.Stat(im)\nimport json\nprint(json.dumps({'m':[round(v/255,3) for v in s.mean],'s':[round(v/255,3) for v in s.stddev]}))`]).toString()); await p.close(); }
  fs.unlinkSync(tmp); console.log(JSON.stringify(out)); await b.close(); })();
