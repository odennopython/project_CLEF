// 一騎討ちの間の上限（Q6、docs/149 §10）：描画なしで、bot human で 5 秒遊んだ後に runner（指を下へ引いたまま＝後ろへ滑り続ける）に替え、20 秒の間の最大と、追いの回数を数える。
//   node tools/dj_gap.js [runs=6] [stages=2,3,4,5,6,7]   環境変数 QX＝足す query（例 gap=0 で前）、NORUN=1＝runner に替えない（ふだんの遊びで追いが何回起きるか）
const RUNS = +(process.argv[2] || 6), STAGES = (process.argv[3] || '2,3,4,5,6,7').split(',').map(Number);
function load(stage) { for (const k of Object.keys(require.cache)) if (/js[\\/](stages|combat)\.js$/.test(k)) delete require.cache[k];
  global.window = { RIDE: { query: new URLSearchParams('stage=' + stage + '&fresh' + (process.env.QX ? '&' + process.env.QX : '')), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
  require('../js/stages.js'); require('../js/combat.js'); return window.RIDE.combat; }
for (const st of STAGES) { const C = load(st), F = C.FIGHTS; let worst = 0, chases = 0, ends = 0, n = 0; const per = [];
  for (const ei of [0, Math.floor(F.length / 2), F.length - 1]) for (let i = 0; i < RUNS; i++) {
    const S = C.makeSim({ seed: 500 + i, fast: true, seamless: true, flow: true, fights: F, start: ei, single: true, restart: false, maxLoss: 0, skills: { mawari: true, kazenori: true }, teach: false }), b1 = C.makeBot(S, 'human', 9 + i), b2 = C.makeBot(S, 'runner', 9 + i);
    let k = 0, seen = 0, mx = 0; S.p.P = 0;
    while (!S.done && k++ < 120 * 25) { (k < 120 * 5 || process.env.NORUN ? b1 : b2)(); S.step(); S.p.P = 0; if (k > 120 * 5) mx = Math.max(mx, S.dirPE().d);
      if (S.events.length < seen) seen = Math.max(0, seen - 100); while (seen < S.events.length) { const e = S.events[seen++]; if (e.type === 'chase') chases++; else if (e.type === 'chaseEnd') ends++; } }
    worst = Math.max(worst, mx); per.push(+mx.toFixed(1)); n++; }
  console.log('S' + st, JSON.stringify({ runs: n, maxGap: +worst.toFixed(1), chases, chaseEnds: ends, per: per.join(' ') })); }
