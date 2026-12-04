// 弾かれ → 相手の反撃 → 応じ方 を数える（描画なし、規則だけ）。docs/78 §19。node tools/hangeki.js [runs=200]
//  数える物：こちらの斬りが弾かれた回数／その後に相手が反撃した割合／反撃への応じ（弾き・一拍・見切り・抜け・受け・被弾・空振り）／かわされた後の斬り返しへの応じ／
//            スロー（倍率 0.9 未満）の実時間を「何がスローを掛けたか」で分けた合計／通しの負けなし・負けの数・被弾の数
global.window = { RIDE: { query: new URLSearchParams(''), bus: { emit() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
require('../js/combat.js'); const C = window.RIDE.combat, N = +(process.argv[2] || 200);
const bots = (process.env.BOTS || 'human,novice,expert,masher').split(',');
for (const bot of bots) {
  const n = bot === 'masher' ? Math.max(20, N / 10) : bot === 'human' ? N : N / 2;
  const A = { runs: n, clear: 0, flawless: 0, losses: 0, hits: 0, deflected: 0, dCounter: 0, dOut: {}, evaded: 0, eOut: {}, slow: {}, slowN: {}, realT: 0, reactReal: [], dToImpactReal: [] };
  for (let i = 0; i < n; i++) {
    const S = C.makeSim({ seed: 7 * 1000 + i, fast: true, flow: true }), B = C.makeBot(S, bot, 7 * 31 + i);
    let k = 0, seen = 0, slowBy = null, track = [], clk = [];
    while (!S.done && k++ < 120 * 600) {
      const su0 = S.slowUntil, fr0 = S.freezeUntil; B(); S.step(); A.realT += 1 / 120;
      if (S.events.length < seen) seen = Math.max(0, seen - 100);
      const evs = []; while (seen < S.events.length) evs.push(S.events[seen++]);
      for (const e of evs) {
        if (e.type === 'hit') { A.hits++; A.hitBy = A.hitBy || {}; A.hitBy[e.name] = (A.hitBy[e.name] || 0) + 1; }
        if (e.type === 'deflected' || e.type === 'evaded') { const a = S.action; const kind = e.type === 'deflected' ? 'd' : 'e'; A[e.type]++; if (a && !a.resolved && Math.abs(a.t0 - e.gt) < 1e-6) { if (kind === 'd') A.dCounter++; track.push({ a, kind, rt0: e.rt }); clk.push({ kind, T: a.T, rt0: e.rt }); } }
      }
      if ((S.slowUntil > su0 || S.freezeUntil > fr0) && evs.length) { const f = evs.find((e) => !/^(tell|touch|swing|strike|estep|eflow|greed|punish|flank|break)$/.test(e.type)); slowBy = f ? f.type : evs[0].type; }
      for (let j = clk.length - 1; j >= 0; j--) { const c = clk[j]; if (c.imp === undefined && S.gt >= c.T) c.imp = S.rt - c.rt0; if (S.gt >= c.T + S.C.late + 0.06) { (A['close_' + c.kind] = A['close_' + c.kind] || []).push(S.rt - c.rt0); (A['imp_' + c.kind] = A['imp_' + c.kind] || []).push(c.imp); clk.splice(j, 1); } }
      if (S.scale < 0.9 && slowBy) { A.slow[slowBy] = (A.slow[slowBy] || 0) + 1 / 120; }
      else if (S.scale >= 0.999) { if (slowBy) A.slowN[slowBy] = (A.slowN[slowBy] || 0) + 1; slowBy = null; }
      for (let j = track.length - 1; j >= 0; j--) { const t = track[j]; if (t.a.resolved) { const o = t.kind === 'd' ? A.dOut : A.eOut, r = t.a.res || 'none'; o[r] = (o[r] || 0) + 1; if (t.kind === 'd') A.dToImpactReal.push(S.rt - t.rt0); track.splice(j, 1); } else if (S.action !== t.a) { const o = t.kind === 'd' ? A.dOut : A.eOut; o.cancel = (o.cancel || 0) + 1; track.splice(j, 1); } }
    }
    if (S.done && S.done.won) { A.clear++; if (!S.losses) A.flawless++; }
    A.losses += S.losses;
  }
  const pct = (o) => { const t = Object.values(o).reduce((a, b) => a + b, 0) || 1; return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / t * 100).toFixed(0)}%(${v})`).join(' '); };
  const imp = A.dToImpactReal.sort((a, b) => a - b), med = imp.length ? imp[imp.length >> 1].toFixed(2) : '-';
  console.log(`${bot.padEnd(7)} 通し ${(A.clear / n * 100).toFixed(0)}% 負けなし ${(A.flawless / n * 100).toFixed(1)}% 負け ${(A.losses / n).toFixed(2)}/通し 被弾 ${(A.hits / n).toFixed(1)}/通し`);
  console.log(`        被弾の内訳（技、回/通し）：${Object.entries(A.hitBy || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / n).toFixed(2)}`).join(' ')}`);
  console.log(`        弾かれ ${(A.deflected / n).toFixed(2)}/通し → 反撃 ${(A.dCounter / Math.max(1, A.deflected) * 100).toFixed(0)}%（届くまで実時間 中央 ${med} 秒） 応じ：${pct(A.dOut)}`);
  const q = (arr, p) => { if (!arr || !arr.length) return '-'; const b = arr.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * p))].toFixed(2); };
  console.log(`        反撃の刃が届くまで（実時間 秒）：弾かれ後 中央 ${q(A.imp_d, 0.5)}（最短 ${q(A.imp_d, 0)}）・弾きの受付が閉じるまで 中央 ${q(A.close_d, 0.5)}（最短 ${q(A.close_d, 0)}）／かわされ後 届く ${q(A.imp_e, 0.5)}（最短 ${q(A.imp_e, 0)}）・閉じる ${q(A.close_e, 0.5)}`);
  console.log(`        かわされ ${(A.evaded / n).toFixed(2)}/通し → 斬り返しへの応じ：${pct(A.eOut)}`);
  console.log(`        スローの実時間（秒/通し、きっかけ別）：${Object.entries(A.slow).map(([k, v]) => `${k} ${(v / n).toFixed(2)}`).join(' ')}`);
}
