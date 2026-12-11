// eb_probe.js（docs/140、担当 EB）：型の戦いの出来事を数える（偽・本物の印・入りの一太刀・囮・受け渡し・負け）。描画なし。
//   node tools/eb_probe.js [stage=2] [runs=20] [bot=human] [moves=1]
const ST = +(process.argv[2] || 2), RUNS = +(process.argv[3] || 20), BOT = process.argv[4] || 'human', MV = process.argv[5] || '1';
for (const k of Object.keys(require.cache)) if (/js[\\/](stages|combat|foe_kata)\.js$/.test(k)) delete require.cache[k];
global.window = { RIDE: { query: new URLSearchParams('stage=' + ST + '&fresh&moves=' + MV), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
require('../js/stages.js'); require('../js/combat.js'); const C = window.RIDE.combat, F = C.FIGHTS;
const per = F.map(() => ({ reach: 0, win: 0, ev: {} }));
for (let i = 0; i < RUNS; i++) { const S = C.makeSim({ seed: 7000 + i, fast: true, seamless: true, flow: true, fights: F, teach: false, restart: false, maxLoss: 0, skills: {} }), b = C.makeBot(S, BOT, i * 31 + 1);
  let seen = 0, n = 0; while (!S.done && n++ < 120 * 3000) { b(); S.step(); if (S.events.length < seen) seen = Math.max(0, seen - 100);
    while (seen < S.events.length) { const e = S.events[seen++], q = per[S.ei]; if (/^(feint|mark|tell|wfeint|turn|arrived|hit|parry|perfect|block)$/.test(e.type)) { const k = e.type + (e.type === 'tell' ? ':' + e.name : e.type === 'wfeint' && e.otori ? ':otori' : e.type === 'turn' && e.handoff ? ':handoff' : e.type === 'arrived' && e.entry ? ':' + e.entry : ''); q.ev[k] = (q.ev[k] || 0) + 1; } } }
  for (const f of S.fights || []) { per[f.ei].reach++; if (f.won) per[f.ei].win++; } }
F.forEach((f, i) => { const q = per[i]; if (!f.kata && !f.team && !f.lane && !/^(drop|flank|rise)$/.test(f.arrive || '')) return; const ev = Object.entries(q.ev).filter(([k]) => !/^(tell:(kesa|gyaku|quick|over|thrust|dash|rush|sweep|leap|pierce|gyakuF|quick2|kaeshi|hangeki|hangekiL|kirikaeshi))$/.test(k)).map(([k, v]) => k + '×' + (v / Math.max(1, q.reach)).toFixed(1)).join(' ');
  console.log(`${String(i).padStart(2)} 組${f.set + 1}-${f.foe + 1} ${f.id.padEnd(8)} ${(f.arrive || '').padEnd(5)} ${(f.team || '').padEnd(7)} 負け ${q.reach ? (100 * (1 - q.win / q.reach)).toFixed(0) : '-'}% (${q.reach})  ${ev}`); });
