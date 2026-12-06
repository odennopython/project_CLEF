// 倒してから次の相手までのテンポ（描画なし。docs/78 §31）：とどめ→構え（arrived）→最初の予兆（tell）の秒（模擬の実時間 rt）。node tools/tempo.js [bot] [runs]
global.window = { RIDE: { query: new URLSearchParams('stage=1&fresh'), bus: { emit() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
require('../js/stages.js'); require('../js/combat.js');
const C = window.RIDE.combat, F = C.FIGHTS, bot = process.argv[2] || 'human', N = +(process.argv[3] || 40), acc = { arr: [], tell: [], fight: [] };
for (let i = 0; i < N; i++) {
  const S = C.makeSim({ seed: 7000 + i, fast: true, seamless: true, flow: true, fights: F, teach: false, maxLoss: 0 }), b = C.makeBot(S, bot, i + 1); let n = 0, tI = null, tA = null, tT = null, seen = 0;
  while (!S.done && n++ < 120 * 3000) { b(); S.step(); while (seen < S.events.length) { const e = S.events[seen++];
    if (e.type === 'issen' && e.final) { tI = e.rt; tA = tT = null; }
    else if (e.type === 'arrived' && tI !== null && tA === null) { tA = e.rt; acc.arr.push(tA - tI); }
    else if (e.type === 'tell' && tI !== null && tA !== null && tT === null) { tT = e.rt; acc.tell.push(tT - tI); } } }
  for (const f of S.fights || []) if (f.won) acc.fight.push(f.dur);
}
const m = (a) => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(2);
console.log(`${bot} n=${N}  とどめ→構え ${m(acc.arr)}s  とどめ→最初の予兆 ${m(acc.tell)}s  1戦（登場から勝ちまで）${m(acc.fight)}s`);
