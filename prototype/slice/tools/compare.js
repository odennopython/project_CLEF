// 同じ種・同じコマを、2つの設定で撮って並べる（原理18 の直しの前後など）。 node tools/compare.js OUT "frames,..." "q1" "q2" ...
// 例：node tools/compare.js /tmp/cmp 266,267,1241 "bot=human&seed=7&nodark" "bot=human&seed=7"
const fs = require('fs'); const { open, launch } = require('./harness');
const out = process.argv[2], frames = process.argv[3].split(',').map(Number).sort((a, b) => a - b), qs = process.argv.slice(4); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await launch(); const res = {};
  for (let qi = 0; qi < qs.length; qi++) {
    const sz = (process.env.SIZE || '960x540').split('x').map(Number); const { p, errs } = await open(b, sz[0], sz[1], 1, 'autostart&' + qs[qi]); let f = 0;   // SIZE=1688x780 で iPhone 横の画素数
    res[qs[qi]] = { errs };
    for (const F of frames) { await p.evaluate(([a, z]) => { const L = window.__slice; for (let i = a + 1; i <= z; i++) { L.f = i; L.tick(1 / 60, i === z); } }, [f, F]); f = F;
      await p.screenshot({ path: `${out}/q${qi}_f${String(F).padStart(4, '0')}.png` }); }
    await p.close();
  }
  fs.writeFileSync(out + '/cmp.json', JSON.stringify({ frames, qs, res }, null, 1)); console.log(JSON.stringify(res)); await b.close();
})();
