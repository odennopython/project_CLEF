// 早すぎ／遅すぎの見え方（docs/78 §49、docs/89 F-1）：bot（novice）に戦わせ、食らった hit の why が early／late の時、当たりの 0.02・0.08・0.14・0.2・0.28 秒後を撮る。
//   STAGE=1 N=3 NAME=f1 node tools/f1shot.js → shots/kc/<NAME>/{early,late}_<回>_<秒>.jpg、sheet_early.jpg・sheet_late.jpg
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const STAGE = process.env.STAGE || '1', N = +(process.env.N || 3), NAME = process.env.NAME || 'f1', DUR = +(process.env.DUR || 240);
const OUT = path.join(SLICE2, 'shots', 'kc', NAME); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `q=high&seed=${process.env.SEED || 3}&autostart&stage=${STAGE}&set=${process.env.SET || 3}`);
  // 指：相手の技ごとに、早い（当たりの 0.5 秒前に構える）と遅い（当たりの 0.16 秒後）を交互に。崩れたら斬る
  await p.evaluate(() => { const L = window.__slice, D = L._drv = { id: -1, at: 0, n: 0 }; L._drive = () => { const S = L.R.combat.sim(); if (!S || S.fightOver) return; const a = S.action;
      if (a && !a.resolved && a.id !== D.id) { D.id = a.id; D.n++; D.at = D.n % 2 ? a.T - 0.5 : a.T + 0.2; D.done = false; }
      if (!D.done && D.id >= 0 && S.gt >= D.at) { D.done = true; S.touch(); }   /* 遅い方は当たりが解けて S.action が替わった後に触れる */
      if (S.mode === 'broken' || S.mode === 'staggered') S.flick('U'); }; });
  await p.evaluate(() => { const L = window.__slice; L._hits = []; L.R.bus.on('k', (ev) => { if (ev && ev.type === 'hit') L._hits.push(ev.why || ''); }); });
  const tick = (n, draw) => p.evaluate(([n, draw]) => { const L = window.__slice; for (let i = 0; i < n; i++) { if (L._drive) L._drive(); L.tick(1 / 60, draw && i === n - 1); } }, [n, draw]);
  const got = { early: [], late: [] }; let t = 0; const all = [];
  while (t < DUR && (got.early.length < N || got.late.length < N)) {
    await tick(2, false); t += 2 / 60;
    const h = await p.evaluate(() => { const L = window.__slice, h = L._hits.filter((x) => x === 'early'); L._hits.length = 0; const tm = L.present.stat.timing; if (tm && tm.late > (L._lateN || 0)) { L._lateN = tm.late; h.push('late'); } const S = L.R.combat.sim(); if (L.R.ui.waiting && L.R.ui.waiting() === 'defeat' && L.R.combat.retry) L.R.combat.retry(); return h; });
    all.push(...h); const w = h.find((x) => x === 'early' || x === 'late');
    if (w && got[w].length < N) { const i = got[w].length + 1, fr = []; let at = 0;
      for (const dt of [0.02, 0.08, 0.14, 0.2, 0.28]) { const n = Math.max(1, Math.round((dt - at) * 60)); await tick(n, true); at += n / 60; const f = `${w}_${i}_${dt.toFixed(2)}.jpg`; await p.screenshot({ path: path.join(OUT, f), type: 'jpeg', quality: 72 }); fr.push(f); }
      got[w].push(fr); t += at; }
  }
  for (const w of ['early', 'late']) if (got[w].length) execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, `sheet_${w}.jpg`), ...got[w].flat().map((f) => path.join(OUT, f))], { env: Object.assign({}, process.env, { COLS: '5', H: '420' }) });
  const st = await p.evaluate(() => window.__slice.present.stat.timing || null);
  console.log(JSON.stringify({ NAME, t: +t.toFixed(1), hits: all.length, why: all.reduce((a, x) => ((a[x] = (a[x] || 0) + 1), a), {}), early: got.early.length, late: got.late.length, timing: st, errs: errs.slice(0, 5) }));
  await b.close();
})();
