// VF-S6：S6 の止めたコマを決めた秒で撮る（前と後を同じ秒で並べる）。node tools/vf_s6_shots.js <出力の前置き> [秒,秒,...] [stage=6]
const { open, launch } = require('./harness');
(async () => { const pre = process.argv[2], secs = (process.argv[3] || '6,22,40,64').split(',').map(Number), st = process.argv[4] || '6';
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=high&stage=${st}`);
  let t = 0, pk = { calls: 0, tris: 0 };
  for (const s of secs) { while (t < s) { const r = await p.evaluate(() => { const L = window.__slice, R = L.R; for (let i = 0; i < 15; i++) L.tick(1 / 60, i === 14);
        const el = document.querySelector('#ui .res'); if (R.state.phase === 'over' && el && el._go && R.time.real - R.ui._resAt > 1.0) el._go(); return { calls: L.info.calls, tris: L.info.tris }; });
      pk.calls = Math.max(pk.calls, r.calls); pk.tris = Math.max(pk.tris, r.tris); t += 0.25; }
    await p.screenshot({ path: `${pre}_${s}.png` }); }
  console.log(JSON.stringify(pk), 'errs', errs.slice(0, 5)); await b.close(); })();
