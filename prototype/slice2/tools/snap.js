// 1 枚撮る（確かめ用）。node tools/snap.js <out.png> [query] [コマ=240]
const { open, launch } = require('./harness');
(async () => { const b = await launch(); const out = process.argv[2], q = process.argv[3] || 'autostart&bot=human&seed=7&q=high', n = +(process.argv[4] || 240);
  const { p, errs } = await open(b, 390, 844, 1, q);
  await p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
  await p.screenshot({ path: out }); console.log('errs', errs.length, errs.slice(0, 2)); await b.close(); })();
