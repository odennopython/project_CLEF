// ステージ通しの模擬（描画なし。docs/78 §31）：10 セット＋ボスを bot が通す。stages.js のステージ 1（?stage=1）を combat.js の makeSim で、登場（地続き）も含めて通す。
//   環境変数 SKILLS=all|mawari で、技を解放した後の遊びを測る（既定は技なし＝初回）。
//   node tools/stage_bot.js [runs=300] [bot=human,novice,expert,eager] [seed=7] [stage=1]
//   出力：1 回の挑戦での「負けなしの通し」率（＝目安 60〜70%、風の伝説）、負けた戦い・セットの分布、戦いごとの勝率（そこまで来た挑戦のうち）、
//         救済なしの「負けたらステージの最初から」で通すまでの挑戦の回数と時間（模擬の秒）、1 セットの長さ。
//   環境変数 TEACH=0 で教えの止め（弾き・斬りの指の形。初回だけ）を切る＝2 つ目以降のステージの実際の遊び（docs/78 §38）。
//   bot の腕は仮定（人を測った値ではない）。teach＝教えの止めあり（初回の遊び）。
global.window = { RIDE: { query: new URLSearchParams('stage=' + (process.argv[5] || '1') + '&fresh' + (process.env.Q ? '&' + process.env.Q : '')), bus: { emit() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
require('../js/stages.js'); require('../js/combat.js');
const C = window.RIDE.combat, F = C.FIGHTS, N = +(process.argv[2] || 300), BOTS = (process.argv[3] || 'human,novice,expert,eager').split(','), SEED = +(process.argv[4] || 7);
const label = (f, i) => `${String(i + 1).padStart(2)} 組${f.set + 1}${f.foes > 1 ? '-' + (f.foe + 1) : ''} ${f.id}${f.boss ? '(ボス)' : ''}`;
function run(bot, seed, o) {
  const S = C.makeSim(Object.assign({ seed, fast: true, seamless: true, flow: true, fights: F, teach: process.env.TEACH !== '0', restart: false, maxLoss: 0, skills: process.env.SKILLS === 'all' ? { mawari: true, kazenori: true } : process.env.SKILLS === 'mawari' ? { mawari: true } : {} }, o || {})), b = C.makeBot(S, bot, seed * 31 + 1);
  let n = 0; const lim = 120 * 3000;
  while (!S.done && n++ < lim) { b(); S.step(); }
  return S;
}
const pct = (x, d = 0) => (100 * x).toFixed(d) + '%';
console.log(`ステージ ${window.RIDE.stages.n}：戦い ${F.length}（セット ${F[F.length - 1].set + 1}）、戻る先 ${JSON.stringify(F.checkpoints)}、runs ${N}、seed ${SEED}`);
for (const bot of BOTS) {
  // (1) 1 回の挑戦（負けたら終わり）
  const reach = F.map(() => 0), win = F.map(() => 0), dur = F.map(() => 0); let clear = 0, tClear = 0, tAll = 0, timeouts = 0;
  for (let i = 0; i < N; i++) {
    const S = run(bot, SEED * 1000 + i);
    if (!S.done) timeouts++;
    for (const f of S.fights || []) { reach[f.ei]++; if (f.won) { win[f.ei]++; dur[f.ei] += f.dur; } }
    // 負けた戦いは fights に入る（won=false）。最後の勝ちも入る
    tAll += S.rt; if (S.done && S.done.won) { clear++; tClear += S.rt; }
  }
  // (2) 救済なし：負けたらステージの最初から、通すまで
  const att = [], tot = []; let capped = 0;
  for (let i = 0; i < (process.env.ONCE ? 0 : Math.min(N, 120)); i++) {   // ONCE=1：救済なしの測りを飛ばす（1 回の挑戦の通しだけ）
    const S = run(bot, SEED * 7000 + i, { restart: true, maxLoss: 60 });
    if (S.done && S.done.won) { att.push(S.losses + 1); tot.push(S.rt); } else capped++;
  }
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
  console.log(`\n== ${bot}：1 回の挑戦の通し ${pct(clear / N, 1)}（${clear}/${N}）、通した時 ${(tClear / Math.max(1, clear)).toFixed(0)} 秒、タイムアウト ${timeouts}`);
  console.log(`   救済なし（負けたら最初から）：通すまでの挑戦 平均 ${mean(att).toFixed(2)} 回・中央 ${att.sort((a, b) => a - b)[att.length >> 1] || '-'}・最大 ${att[att.length - 1] || '-'}、かかる時間 平均 ${(mean(tot) / 60).toFixed(1)} 分（模擬）${capped ? '、打ち切り ' + capped : ''}`);
  console.log('   戦いごと：来た → 勝ち（その戦いの勝率）・かかった秒');
  F.forEach((f, i) => console.log(`   ${label(f, i)}  ${String(reach[i]).padStart(4)} → ${String(win[i]).padStart(4)}  ${pct(reach[i] ? win[i] / reach[i] : NaN, 1).padStart(6)}  ${win[i] ? (dur[i] / win[i]).toFixed(1) : '-'}s`));
}
