// 招きの予兆の実時間と、手招き → 溜めの見える長さ（docs/78 §41）。ボスの戦いだけを bot で通し、予兆（a.O＋a.W＋a.S）の実時間・手招きが占める分・溜めが見える長さを出す。
//   node tools/maneki_tell.js [runs=200] [bot=human] [seed=7] [hold=0.62]   ※ hold＝rival_motion.js の BECK.hold（手招きが終わる割合。旧 0.5、§40 で 0.62）
//   注意：combat.js の模擬は動き（rival_motion.js）を読まない＝弾きの窓（a.T）は動きの手招きの割合で変わらない。bot の勝率は hold に依らない（作りの上で同じ）。
global.window = { RIDE: { query: new URLSearchParams('stage=2&fresh'), bus: { emit() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
require('../js/stages.js'); require('../js/combat.js');
const C = window.RIDE.combat, F = C.FIGHTS, N = +(process.argv[2] || 200), BOT = process.argv[3] || 'human', SEED = +(process.argv[4] || 7), HOLD = +(process.argv[5] || 0.62), HOLD0 = 0.5;
const bi = F.length - 1, rows = { 1: {}, 2: {} }; let win = 0, par = 0, tot = 0;
for (let i = 0; i < N; i++) {
  const S = C.makeSim({ seed: SEED * 1000 + i, fast: true, seamless: true, flow: true, fights: F, teach: false, restart: false, maxLoss: 0, start: bi }), b = C.makeBot(S, BOT, SEED * 31 + i); let n = 0, lastId = -1;
  while (!S.done && n++ < 120 * 600) { b(); S.step(); const a = S.action; if (a && a.id !== lastId) { lastId = a.id; const k = a.name + (a.held ? '*' : ''), r = (rows[S.phase] = rows[S.phase] || {}), x = (r[k] = r[k] || { n: 0, O: 0, W: 0, S: 0 }); x.n++; x.O += a.O; x.W += a.W; x.S += a.S; } }
  if (S.done && S.done.won) win++;
}
console.log(`ボス（戦い ${bi + 1}）bot ${BOT}：${N} 回、勝ち ${(100 * win / N).toFixed(1)}%（hold に依らない）`);
for (const ph of [1, 2]) { console.log(`\n第${ph === 1 ? '一' : '二'}形：技ごとの予兆（秒。* は拍子を外す溜め）… O 構え・W 溜め・S 打ち、合計、手招きの長さ（hold ${HOLD0}→${HOLD}）、溜めの見える長さ（旧 → 新）`);
  for (const [k, x] of Object.entries(rows[ph] || {})) { const O = x.O / x.n, W = x.W / x.n, S = x.S / x.n, T = O + W + S; console.log(`  ${k.padEnd(10)} n=${String(x.n).padStart(4)}  O ${O.toFixed(2)} W ${W.toFixed(2)} S ${S.toFixed(2)}  計 ${T.toFixed(2)}  手招き ${(T * HOLD0).toFixed(2)} → ${(T * HOLD).toFixed(2)}  溜め ${(T * (1 - HOLD0)).toFixed(2)} → ${(T * (1 - HOLD)).toFixed(2)}`); } }
