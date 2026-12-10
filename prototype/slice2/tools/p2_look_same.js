// P2（docs/128 §11）：遊びの見た目が変わっていない事を確かめる。同じ問い・同じ種・同じコマ数で撮る（manual）。node tools/p2_look_same.js <出力の印>
//   比べ方：この道具を 2 つの木（今の木と main）で回し、shots/p2/look_<印>_<ステージ>.png の画素の差を数える（tools 外の python で）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const TAG = process.argv[2] || 'now', OUT = process.env.OUT || path.join(SLICE2, 'shots', 'p2'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await launch();
  for (const st of [1, 5]) { const { p, errs } = await open(b, 390, 844, 1, `stage=${st}&autostart&seed=7&q=high&noteach&noamb`);
    await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 180; i++) L.tick(1 / 60, i === 179); });
    await p.screenshot({ path: path.join(OUT, `look_${TAG}_s${st}.png`) }); console.log(st, errs.length); await p.close(); }
  await b.close(); })();
