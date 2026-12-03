// 教えが言葉なしで通じるか（描画なし、規則だけ。docs/78 §14.2）。node tools/teach.js [runs=200]
//  1 戦目だけを、教えあり（teach）で、何も教わっていない bot に遊ばせ、「最初の止め → 最初の弾き → 最初の斬り」までの実時間と、30 秒以内に弾き→斬りへ至った割合、指の形を出した回数を数える。
//  reader＝指の形を見て 1.26 秒後に同じ向きへはじく、後は novice の腕／icon＝指の形が出た時だけ動く／blind＝指の形を読まず 0.7 秒ごとにでたらめな向き／still＝何もしない（止めで待ち続けるはず）
global.window = { RIDE: { query: new URLSearchParams(''), bus: { emit() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
require('../js/combat.js'); const C = window.RIDE.combat, N = +(process.argv[2] || 200);
const med = (a) => { a = a.filter((v) => v != null).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; }, p95 = (a) => { a = a.filter((v) => v != null).sort((x, y) => x - y); return a.length ? a[Math.floor(a.length * 0.95)] : null; }, f1 = (v) => (v == null ? '-' : v.toFixed(1));
for (const kind of ['reader', 'icon', 'blind', 'none']) {
  const hold = [], parry = [], cut = [], win = [], shownP = [], shownC = []; let in30 = 0, hits = 0, lost = 0, stuck = 0;
  for (let i = 0; i < N; i++) { const S = C.makeSim({ seed: 9000 + i, teach: true, single: true, flow: true, fast: true, maxLoss: 3 }), bot = kind === 'none' ? () => {} : C.makeBot(S, kind, 77 + i);
    let tH = null, tP = null, tC = null, seen = 0, n = 0;
    while (!S.done && n++ < 120 * 120) { bot(); S.step(); if (S.events.length < seen) seen = Math.max(0, seen - 100);
      while (seen < S.events.length) { const e = S.events[seen++]; if (e.type === 'teach' && tH == null) tH = e.rt; if ((e.type === 'parry' || e.type === 'perfect') && tP == null) tP = e.rt; if (e.type === 'cut' && tP != null && tC == null) tC = e.rt; } }
    hold.push(tH); parry.push(tP); cut.push(tC); if (tC != null && tC <= 30) in30++; hits += S.stats.hit || 0; lost += S.losses; if (S.done && S.done.won) win.push(S.rt); if (S.hold) stuck++;
    if (S.teach) { shownP.push(S.teach.shown.parry); shownC.push(S.teach.shown.cut); } else { shownP.push(S.shownP || 0); } }
  console.log(`${kind.padEnd(7)} 最初の止め 中央 ${f1(med(hold))}秒 | 最初の弾き 中央 ${f1(med(parry))}・95% ${f1(p95(parry))}秒 | 弾き→最初の斬り 中央 ${f1(med(cut))}・95% ${f1(p95(cut))}秒 | 30 秒以内に弾き→斬り ${(100 * in30 / N).toFixed(0)}% | 1 戦目の勝ち ${(100 * win.length / N).toFixed(0)}%（中央 ${f1(med(win))}秒） 被弾 ${(hits / N).toFixed(2)} 負け ${(lost / N).toFixed(2)} | 止めたまま終わり ${stuck}`);
}
