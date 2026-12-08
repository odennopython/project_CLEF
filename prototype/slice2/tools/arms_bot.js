// 得物の種類（docs/100 §3、docs/78 §62）の模擬の測り（描画なし）：相手の土台ごとに一対一を bot が runs 回戦い、勝ち率と、技ごとの答え（一拍・弾き・受け・被弾・空振り・避け）の割合を出す。
//   node tools/arms_bot.js [runs=400] [bots=human,novice] [bases=teiso,neko,mufu,odachi,iai,yumi] [regap=既定|0]
//   一対一（mob=0）・救済なし・負けたら終わり。ステージ 5 の高い所（波返しの壁）を弓の立つ所に使う。bot の腕は仮定（人を測った値ではない）。
const RUNS = +(process.argv[2] || 400), BOTS = (process.argv[3] || 'human,novice').split(','), BASES = (process.argv[4] || 'teiso,neko,mufu,odachi,iai,yumi').split(','), RG = process.argv[5];
global.window = { RIDE: { query: new URLSearchParams('stage=5&fresh&mob=0'), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} };
require('../js/stages.js'); require('../js/combat.js');
const C = window.RIDE.combat, perch = window.RIDE.stages.current.perch || { x: 6.15, x0: 5.75, y: 1.05 };
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) : '-') + '%';
const OUT = ['perfect', 'parry', 'block', 'hit', 'miss', 'mikiri', 'dodge'];
for (const bot of BOTS) for (const b of BASES) {
  let won = 0, t = 0; const by = {};
  for (let i = 0; i < RUNS; i++) {
    const F = C.stageFights({ n: 9, sets: [{ foes: [{ b }] }], boss: { b }, perch }, { seed: 1, mob: '0' });
    const opt = { seed: 9000 + i, fast: true, seamless: true, flow: true, fights: F, teach: false, restart: false, maxLoss: 0, single: true, skills: { mawari: 1, kazenori: 1 } };
    if (RG !== undefined) opt.regap = +RG;
    const S = C.makeSim(opt), bt = C.makeBot(S, bot, i * 31 + 1);
    class Log extends Array { push(...x) { const e = x[0]; if (e && OUT.includes(e.type)) { const nm = (S.action && S.action.name) || '?', o = by[nm] || (by[nm] = { n: 0 }); o.n++; o[e.type] = (o[e.type] || 0) + 1; } return super.push(...x); } }
    S.events = new Log();
    let n = 0; while (!S.done && n++ < 120 * 600) { bt(); S.step(); }
    if (S.done && S.done.won) { won++; t += S.rt; }
  }
  const rows = Object.entries(by).filter(([k]) => k !== '?').sort((a, c) => c[1].n - a[1].n).map(([k, o]) => `${k}:${o.n} 一拍${pct(o.perfect || 0, o.n)} 弾${pct((o.parry || 0) + (o.perfect || 0), o.n)} 受${pct(o.block || 0, o.n)} 被${pct(o.hit || 0, o.n)}`);
  console.log(`${bot.padEnd(7)} ${b.padEnd(7)} 勝ち ${pct(won, RUNS).padStart(6)}  勝った時 ${(t / Math.max(1, won)).toFixed(1)}s\n    ${rows.join('\n    ')}`);
}
