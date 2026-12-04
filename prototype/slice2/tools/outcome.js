// こちらの斬りの結果を数える（描画なし、規則だけ）。docs/78 §22。node tools/outcome.js [runs=200]（BOTS=human,novice,masher,eager）
//  結果：通った（cut・flank・debana・counter・back＝斬れた）／受けられた（blocked＝相手が刃で受け止めた。こちらは止まらない）／弾かれた（deflected＝相手の弾き→斬り返し）／
//        浅い（shallow＝振りかぶった相手を斬った）／かわされた（evaded）／空振り（whiff）。何太刀目か（slash1・2・3・dash・counter）と、弾かれた理由（ev.why）で分ける
global.window = { RIDE: { query: new URLSearchParams(''), bus: { emit() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
require(process.env.COMBAT || '../js/combat.js'); const C = window.RIDE.combat, N = +(process.argv[2] || 200);
const bots = (process.env.BOTS || 'human,novice,masher').split(',');
const CLS = { cut: '通った', eblock: '受けられた', deflected: '弾かれた', shallow: '浅い', evaded: 'かわされた', whiff: '空振り' };
for (const bot of bots) {
  const n = bot === 'masher' ? Math.max(20, N / 10) : bot === 'human' || bot === 'eager' ? N : N / 2;
  const A = { clear: 0, flawless: 0, losses: 0, hits: 0, out: {}, step: {}, why: {}, hitBy: {}, per: {}, t: 0 };
  for (let i = 0; i < n; i++) {
    const S = C.makeSim({ seed: 7 * 1000 + i, fast: true, flow: true }), B = C.makeBot(S, bot, 7 * 31 + i);
    let k = 0, seen = 0, last = null;
    while (!S.done && k++ < 120 * 600) {
      B(); S.step();
      if (S.events.length < seen) seen = Math.max(0, seen - 100);
      while (seen < S.events.length) { const e = S.events[seen++];
        if (e.type === 'swing') last = e.kind;
        if (e.type === 'hit') { A.hits++; A.hitBy[e.name] = (A.hitBy[e.name] || 0) + 1; }
        const c = CLS[e.type]; if (!c) continue;
        A.out[c] = (A.out[c] || 0) + 1; const st = A.step[last || '?'] = A.step[last || '?'] || {}; st[c] = (st[c] || 0) + 1;
        if (e.type === 'deflected' || e.type === 'eblock') { const w = A.why[c] = A.why[c] || {}; w[e.why || '-'] = (w[e.why || '-'] || 0) + 1; }
        const pe = A.per[S.ei] = A.per[S.ei] || {}; pe[c] = (pe[c] || 0) + 1; }
    }
    A.t += S.rt; if (S.done && S.done.won) { A.clear++; if (!S.losses) A.flawless++; } A.losses += S.losses;
  }
  const pct = (o) => { const t = Object.values(o).reduce((a, b) => a + b, 0) || 1; return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / t * 100).toFixed(0)}%`).join(' ') + `（${(t / n).toFixed(1)}/通し）`; };
  console.log(`${bot.padEnd(7)} 通し ${(A.clear / n * 100).toFixed(0)}% 負けなし ${(A.flawless / n * 100).toFixed(1)}% 負け ${(A.losses / n).toFixed(2)}/通し 被弾 ${(A.hits / n).toFixed(1)}/通し 時間 ${(A.t / n).toFixed(0)}秒`);
  console.log(`        斬りの結果：${pct(A.out)}`);
  { const o = {}; for (const k of ['受けられた', '弾かれた', 'かわされた', '浅い']) if (A.out[k]) o[k] = A.out[k]; console.log(`        隙の外の斬り：${pct(o)}`); }
  for (const s of ['slash1', 'slash2', 'slash3', 'dash', 'counter']) if (A.step[s]) console.log(`          ${s.padEnd(8)}：${pct(A.step[s])}`);
  for (const ei of [0, 1, 2]) if (A.per[ei]) console.log(`          戦${ei + 1}     ：${pct(A.per[ei])}`);
  for (const c in A.why) console.log(`          ${c}の理由：${pct(A.why[c])}`);
  console.log(`          被弾の内訳：${Object.entries(A.hitBy).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${(v / n).toFixed(2)}`).join(' ')}`);
}
