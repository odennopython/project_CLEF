// ボス戦だけの測り（docs/121 C-15）：node tools/boss_probe.js <stage> <bot> <runs/並び> [skills=none|mawari|all]。環境変数 Q で query を足す（例 Q='mixr=2&mixw=0.6'）。
//   ボスの頭から（地続き・流れあり、教えの止めなし）通し、第一形・第二形の長さ、第二形の予兆・弾き・句の切り替わり（mixPhrase）・構え直し（reform：hits／run）・返し（greed）・被弾を数える。並び 1〜8。
const ST = process.argv[2] || '4', bot = process.argv[3] || 'human', N = +(process.argv[4] || 60), SKA = process.argv[5] || 'none';
global.window = { RIDE: { query: new URLSearchParams('stage=' + ST + '&fresh' + (process.env.Q ? '&' + process.env.Q : '')), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
require('../js/stages.js'); require('../js/combat.js');
const C = window.RIDE.combat, F = C.FIGHTS, bi = F.length - 1;
const med = (a) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[a.length >> 1] : NaN; }, mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const A = { n: 0, win: 0, d1: [], d2: [], dAll: [], c: {} }, K = ['tell', 'parry', 'mixPhrase', 'reform:hits', 'reform:run', 'greed', 'hit', 'cut'];
for (let seed = 1; seed <= 8; seed++) for (let k = 0; k < N; k++) {
  const S = C.makeSim({ seed: seed * 1000 + k, fast: true, seamless: true, flow: true, fights: F, start: bi, teach: false, restart: false, maxLoss: 0, skills: SKA === 'all' ? { mawari: true, kazenori: true } : SKA === 'mawari' ? { mawari: true } : {} });
  const b = C.makeBot(S, bot, seed * 31 + k); let n = 0, t0 = null, tP = null, seen = 0; const c = {};
  while (!S.done && n++ < 200000) { b(); S.step();
    for (const e of S.events) { if (e._s) continue; e._s = 1;
      if (e.type === 'fightStart' && t0 === null) t0 = e.rt;
      if (e.type === 'phase' || (tP === null && S.phase === 2)) tP = tP === null ? e.rt : tP;
      if (tP !== null) { const key = e.type === 'reform' ? 'reform:' + e.why : e.type === 'perfect' ? 'parry' : e.type; if (K.includes(key)) c[key] = (c[key] || 0) + 1; } }
    if (S.fights && S.fights.some((f) => f.ei === bi)) break; }
  if (tP === null && S.phase === 2) tP = S.rt;
  const f = (S.fights || []).find((x) => x.ei === bi); A.n++; if (f && !f.won) A['lost' + S.phase] = (A['lost' + S.phase] || 0) + 1;
  if (f && f.won) { A.win++; const tEnd = S.rt; A.dAll.push(f.dur); if (tP !== null) { A.d2.push(tEnd - tP); A.d1.push(f.dur - (tEnd - tP)); for (const key of K) (A.c[key] = A.c[key] || []).push(c[key] || 0); } }
}
const o = { stage: ST, bot, Q: process.env.Q || '', sk: SKA, n: A.n, win: +(100 * A.win / A.n).toFixed(1), all: +med(A.dAll).toFixed(1), p1: +med(A.d1).toFixed(1), p2: +med(A.d2).toFixed(1), lostP1: +(100 * (A.lost1 || 0) / A.n).toFixed(1), lostP2: +(100 * (A.lost2 || 0) / A.n).toFixed(1) };
for (const key of K) o[key] = +mean(A.c[key] || []).toFixed(2);
console.log(JSON.stringify(o));
