// 辻風の強さの測り（docs/150 §16.5）：bot で何辻まで届くか、1 辻あたり何秒か。node tools/tsuji_bot.js [bot の種類=human,expert] [回数=6] [上限の辻=15]
//   1 つの頁で、負けるたびに辻風のやり直し（毎回新しい seed、js/end.js の SG.endRetry）を呼んで次の回へ。授けは辻ごとに 3 枚の 1 枚目を取る（?endpick=0）。描かずに進める（速さのため）。
//   時間は遊びの時間（sim の rt。辻の札で止まっている間は数えない）。出力：回ごとの届いた辻・1 辻あたりの秒、種類ごとの中央値
const { open, launch } = require('./harness');
const KINDS = (process.argv[2] || 'human,expert').split(','), RUNS = +(process.argv[3] || 6), CAP = +(process.argv[4] || 15);
(async () => { const b = await launch(), out = {};
  for (const kind of KINDS) { const { p, errs } = await open(b, 390, 844, 1, `stage=1&tsuji=1&autostart&bot=${kind}&seed=7&q=low&endpick=0&endpickms=5&es=${1000 + KINDS.indexOf(kind)}`);
    await p.evaluate(() => { const W = window; W.__tj = { clears: [] }; W.RIDE.bus.on('duel:clear', (d) => { const S = W.RIDE.combat.sim(); W.__tj.clears.push({ n: d.n, rt: S ? S.rt : 0 }); }); });
    const runs = []; let guard = 0;
    while (runs.length < RUNS && guard++ < 4000) {
      const s = await p.evaluate(() => { const L = window.__slice, R = window.RIDE; for (let i = 0; i < 600; i++) L.tick(1 / 60, false); const S = R.combat.sim(); return { over: !!(S && S.fightOver && !S.fightOver.won), ei: S ? S.ei : 0, rt: S ? S.rt : 0, tsuji: R.end.run.tsuji, seed: R.end.run.seed, ui: R.end.ui ? R.end.ui.kind : '' }; });
      if (s.ui === 'tsuji') { await p.waitForTimeout(30); continue; }
      if (s.over || s.tsuji >= CAP) { const c = await p.evaluate(() => { const c = window.__tj.clears.slice(); window.__tj.clears = []; return c; });
        const tj = c.filter((x) => (x.n + 1) % 5 === 0).map((x) => x.rt), per = tj.map((t, i) => +(t - (i ? tj[i - 1] : 0)).toFixed(1));
        runs.push({ seed: s.seed, tsuji: s.tsuji, capped: s.tsuji >= CAP, fights: s.ei, sec: +s.rt.toFixed(0), perTsuji: per });
        console.log(kind, JSON.stringify(runs[runs.length - 1]));
        await p.evaluate(() => { const R = window.RIDE; if (R.end.loseEl) { R.end.loseEl.remove(); R.end.loseEl = null; } for (const e of document.querySelectorAll('.kz-lose')) e.remove(); R.stages.endRetry(); });
        await p.waitForTimeout(200); } }
    const med = (a) => { const v = a.slice().sort((x, y) => x - y); return v.length ? v[v.length >> 1] : null; };
    const allPer = runs.flatMap((r) => r.perTsuji);
    out[kind] = { runs, medianTsuji: med(runs.map((r) => r.tsuji)), medianSecPerTsuji: med(allPer), maxSecPerTsuji: allPer.length ? Math.max(...allPer) : null, errs: errs.slice(0, 5) };
    await p.close(); }
  console.log(JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, { medianTsuji: v.medianTsuji, tsuji: v.runs.map((r) => r.tsuji), medianSecPerTsuji: v.medianSecPerTsuji, maxSecPerTsuji: v.maxSecPerTsuji, errs: v.errs }])), null, 1));
  await b.close(); })();
