// eb の模擬（tools/eb_diff.js と同じ作り）で、追い（chase）・逃げ続けの突進突き（chaseStrike）・当たりを数える（docs/149 §20.1）。node -r ./tools/det_clock.js tools/dj_ebchase.js 段 回数 bot。stages.js・det_clock.js は claude/eb-difficulty の物が要る
const ST = +process.argv[2], RUNS = +process.argv[3], BOT = process.argv[4];
global.window = { RIDE: { query: new URLSearchParams('stage=' + ST + '&fresh&seed=7'), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
require(process.cwd() + '/js/stages.js'); require(process.cwd() + '/js/combat.js'); const C = window.RIDE.combat;
const n = { chase: 0, chaseStrike: 0, hit: 0, won: 0, runs: 0 };
for (let i = 0; i < RUNS; i++) { const S = C.makeSim({ seed: 7000 + i, fast: true, seamless: true, flow: true, fights: C.FIGHTS, teach: ST === 1, restart: false, maxLoss: 0, skills: {} }), b = C.makeBot(S, BOT, i * 31 + 1); let seen = 0, k = 0;
  while (!S.done && k++ < 120 * 3000) { b(); S.step(); if (S.events.length < seen) seen = Math.max(0, seen - 100); while (seen < S.events.length) { const e = S.events[seen++]; if (e.type in n) n[e.type]++; } }
  n.runs++; if (S.done && S.done.won) n.won++; }
console.log(ST, BOT, JSON.stringify(n));
