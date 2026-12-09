// P2（docs/128 §5）：S1〜S5 の章の札の題が、どの空でも読めるかを 1 枚に並べる。node tools/p2_cards.js [印] → shots/p2/cards_<印>.jpg（題のある右上を切り出す）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const TAG = process.argv[2] || 'after', OUT = path.join(SLICE2, 'shots', 'p2'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await launch(), files = [], errsAll = [];
  for (const n of [1, 2, 3, 4, 5]) { const { p, errs } = await open(b, 390, 844, 2, `stage=${n}&card=1&q=high&seed=7`);
    await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 90; i++) L.tick(1 / 60, i === 89); }); await p.waitForTimeout(1600);
    const f = path.join(OUT, `_cards_${TAG}_${n}.png`); await p.screenshot({ path: f, clip: { x: 170, y: 0, width: 220, height: 420 } }); files.push(f); errsAll.push(...errs); await p.close(); }
  const o = path.join(OUT, `cards_${TAG}.jpg`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), o + '.png', ...files], { env: Object.assign({}, process.env, { COLS: '5', H: '420' }) });
  execFileSync('python3', ['-c', `from PIL import Image; Image.open('${o}.png').convert('RGB').save('${o}', quality=85)`]); fs.unlinkSync(o + '.png'); for (const f of files) fs.unlinkSync(f);
  console.log(JSON.stringify({ out: o, errs: errsAll })); await b.close(); })();
