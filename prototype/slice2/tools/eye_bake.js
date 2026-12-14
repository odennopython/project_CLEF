// 飆の世界・案 A の絵の地図を焼く（docs/173）：js/eyepaint.js の paintEyeAtlas を頁の中で描き、assets/eye/atlas.webp に書く。遊びの中では描かない。
//   node tools/eye_bake.js   （絵を変えたら焼き直して commit する）
const { open, launch, SLICE2 } = require('./harness'), fs = require('fs'), path = require('path');
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'stage=1&q=low&seed=7');
  const url = await p.evaluate(async () => { const m = await import('./js/eyepaint.js'); const t0 = performance.now(); const cv = m.paintEyeAtlas(document); const ms = performance.now() - t0; return { d: cv.toDataURL('image/webp', 0.9), ms }; });
  const out = path.join(SLICE2 || path.join(__dirname, '..'), 'assets', 'eye', 'atlas.webp'); fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(url.d.split(',')[1], 'base64')); console.log(JSON.stringify({ out, kb: Math.round(fs.statSync(out).size / 1024), paintMs: Math.round(url.ms), errs: errs.slice(0, 3) })); await b.close(); })();
