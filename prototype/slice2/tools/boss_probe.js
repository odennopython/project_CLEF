// ボス戦だけの測り（docs/121 C-15）：node tools/boss_probe.js <stage> <bot> <runs/並び> [skills=none|mawari|all]。環境変数 Q で query を足す（例 Q='mixr=2&mixw=0.6'）。
//   ボスの頭から（地続き・流れあり、教えの止めなし）通し、第一形・第二形の長さ、第二形の予兆・弾き・句の切り替わり（mixPhrase）・構え直し（reform：hits／run）・返し（greed）・被弾を数える。並び 1〜8。
const ST = process.argv[2] || '4', bot = process.argv[3] || 'human', N = +(process.argv[4] || 60), SKA = process.argv[5] || 'none';
global.window = { RIDE: { query: new URLSearchParams('stage=' + ST + '&fresh' + (process.env.Q ? '&' + process.env.Q : '')), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
if (process.env.SWPOW) window.RIDE.swords = { mods: () => ({ pow: +process.env.SWPOW, par: 1, win: 1, dmg: 1, lab: {}, heal: 0 }) };   // 刀の威力だけを替えて測る（P4：神器刀 2.0〜2.1 で段が飛ばないか）
require('../js/stages.js'); require('../js/combat.js');
const C = window.RIDE.combat, F = C.FIGHTS, bi = F.length - 1;
const med = (a) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[a.length >> 1] : NaN; }, mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const A = { n: 0, win: 0, d1: [], d2: [], dAll: [], c: {}, seed: {}, cause: {}, lostT: [], lostHits: [], lethal1: 0 }, K = ['tell', 'parry', 'mixPhrase', 'reform:hits', 'reform:run', 'greed', 'hit', 'cut'];
for (let seed = 1; seed <= 8; seed++) for (let k = 0; k < N; k++) {
  const S = C.makeSim({ seed: seed * 1000 + k, fast: true, seamless: true, flow: true, fights: F, start: bi, teach: false, restart: false, maxLoss: 0, skills: SKA === 'all' ? { mawari: true, kazenori: true } : SKA === 'mawari' ? { mawari: true } : {} });
  const b = C.makeBot(S, bot, seed * 31 + k); const phSeen = new Set([1]); let n = 0, t0 = null, tP = null, seen = 0, lastHit = null, hitsN = 0, P0 = 0; const c = {};
  while (!S.done && n++ < 200000) { b(); P0 = S.p.P; S.step();
    for (const e of S.events) { if (e._s) continue; e._s = 1;
      if (e.type === 'fightStart' && t0 === null) t0 = e.rt;
      if (e.type === 'phase') phSeen.add(S.phase);
      if (e.type === 'hit') { hitsN++; lastHit = { name: e.name, greed: !!e.greed, why: e.why, ph: S.phase, P0, dP: S.p.P - P0, t: e.rt }; }
      if (e.type === 'phase' || (tP === null && S.phase === 2)) tP = tP === null ? e.rt : tP;
      const key0 = e.type === 'perfect' ? 'parry' : e.type; if (tP === null && (key0 === 'tell' || key0 === 'parry' || key0 === 'cut')) c['p1' + key0] = (c['p1' + key0] || 0) + 1;
      if (tP !== null) { const key = e.type === 'reform' ? 'reform:' + e.why : e.type === 'perfect' ? 'parry' : e.type; if (K.includes(key)) c[key] = (c[key] || 0) + 1; } }
    if (S.fights && S.fights.some((f) => f.ei === bi)) break; }
  if (tP === null && S.phase === 2) tP = S.rt;
  { const f0 = (S.fights || []).find((x) => x.ei === bi); if (f0 && f0.won) { A.maxPh = Math.max(A.maxPh || 0, S.phase); A.phSeen = (A.phSeen || 0) + (phSeen.size); if (tP === null) A.skip2 = (A.skip2 || 0) + 1; } }
  const f = (S.fights || []).find((x) => x.ei === bi); A.n++; if (f && !f.won) A['lost' + S.phase] = (A['lost' + S.phase] || 0) + 1;
  const sd = (A.seed[seed] = A.seed[seed] || { n: 0, w: 0 }); sd.n++; if (f && f.won) sd.w++;
  if (f && !f.won && lastHit) { const key = 'P' + lastHit.ph + ':' + lastHit.name + (lastHit.greed ? '(返し)' : '') + (lastHit.why ? '/' + lastHit.why : ''); A.cause[key] = (A.cause[key] || 0) + 1; A.lostHits.push(hitsN); A.lostT.push(lastHit.t - (lastHit.ph === 2 && tP !== null ? tP : t0)); if (lastHit.P0 < 1) A.lethal1++; A.dP = (A.dP || []).concat([lastHit.P0]); }
  if (f && f.won) { A.win++; const tEnd = S.rt; A.dAll.push(f.dur); if (tP !== null) { A.d2.push(tEnd - tP); A.d1.push(f.dur - (tEnd - tP)); for (const key of K.concat(['p1tell', 'p1parry', 'p1cut'])) (A.c[key] = A.c[key] || []).push(c[key] || 0); } }
}
const o = { stage: ST, bot, Q: process.env.Q || '', sk: SKA, n: A.n, win: +(100 * A.win / A.n).toFixed(1), all: +med(A.dAll).toFixed(1), p1: +med(A.d1).toFixed(1), p2: +med(A.d2).toFixed(1), lostP1: +(100 * (A.lost1 || 0) / A.n).toFixed(1), lostP2: +(100 * (A.lost2 || 0) / A.n).toFixed(1) };
for (const key of K.concat(['p1tell', 'p1parry', 'p1cut'])) o[key] = +mean(A.c[key] || []).toFixed(2);
const ws = Object.values(A.seed).map((x) => 100 * x.w / x.n), wm = mean(ws); o.seedSd = +Math.sqrt(ws.reduce((a, x) => a + (x - wm) ** 2, 0) / Math.max(1, ws.length - 1)).toFixed(1); o.seedWin = ws.map((x) => +x.toFixed(1));
const nl = A.n - A.win; o.lostHitsMean = +mean(A.lostHits).toFixed(2); o.lostTMed = +med(A.lostT).toFixed(1); o.oneShot = nl ? +(100 * A.lethal1 / nl).toFixed(0) : 0; o.lostP0Med = +med(A.dP || []).toFixed(0);
o.cause = Object.fromEntries(Object.entries(A.cause).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => [k, +(100 * v / A.n).toFixed(1)]));
o.skip2 = A.skip2 || 0; o.maxPh = A.maxPh || 0; o.phSeenMean = A.win ? +((A.phSeen || 0) / A.win).toFixed(2) : 0; o.swpow = +(process.env.SWPOW || 1);
console.log(JSON.stringify(o));
