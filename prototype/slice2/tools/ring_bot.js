// エンドレス「環」の模擬（描画なし。docs/78 §34）：環を bot が 1 回の挑戦（負けたら終わり）で何層まで進むかの分布を測る。
//   node tools/ring_bot.js [runs=100] [bot=human] [seed=7] [skills=none|mawari|kazenori|all]   例：node tools/ring_bot.js 200 human 7 all
//   層＝5 戦。到達層＝勝ち切った戦いの数 ÷ 5（切り捨て）。技なしの bot は、技を使わない＝削り切れないので、早く終わる（または 1 戦が長引いて予兆が縮み負ける）はず。
//   bot の腕は仮定（人を測った値ではない）。teach なし・技の教えなし。
const args = process.argv.slice(2), N = +(args[0] || 100), BOT = args[1] || 'human', SEED = +(args[2] || 7), SK = args[3] || 'all';
global.window = { RIDE: { query: new URLSearchParams('ring&fresh&stage=1' + (process.env.RINGW ? '&ringw=' + process.env.RINGW : '')), bus: { emit() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
require('../js/stages.js'); require('../js/combat.js');
const C = window.RIDE.combat, F = C.FIGHTS, SKILLS = SK === 'all' ? { mawari: true, kazenori: true } : SK === 'none' ? {} : Object.fromEntries(SK.split(',').map((k) => [k, true]));
const lim = 120 * 5000, per = window.RIDE.stages.RING.per;
const hist = {}, dur = [], fightsWon = [], tm = []; let timeouts = 0, wonAll = 0;
const wins = F.map(() => 0), reach = F.map(() => 0), fd = F.map(() => 0);
for (let i = 0; i < N; i++) {
  const S = C.makeSim({ seed: SEED * 1000 + i, fast: true, seamless: true, flow: true, fights: F, teach: false, restart: false, maxLoss: 0, skills: SKILLS }), b = C.makeBot(S, BOT, SEED * 31 + i);
  let n = 0; while (!S.done && n++ < lim) { b(); S.step(); }
  if (!S.done) timeouts++;
  let w = 0; for (const f of S.fights || []) { reach[f.ei]++; if (f.won) { w++; wins[f.ei]++; fd[f.ei] += f.dur; } }
  fightsWon.push(w); const L = Math.floor(w / per); hist[L] = (hist[L] || 0) + 1; tm.push(S.rt);
  if (S.done && S.done.won) wonAll++;
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), srt = fightsWon.slice().sort((a, b) => a - b);
console.log(`環 bot=${BOT} skills=${SK} runs=${N} seed=${SEED}：勝った戦い 平均 ${mean(fightsWon).toFixed(1)}・中央 ${srt[srt.length >> 1]}・最大 ${srt[srt.length - 1]}、タイムアウト ${timeouts}、挑戦の長さ 平均 ${(mean(tm) / 60).toFixed(1)} 分（模擬）`);
console.log('到達層（層＝5 戦。0＝最初の層の途中で負け）：' + Object.keys(hist).map(Number).sort((a, b) => a - b).map((k) => `${k}:${hist[k]}`).join('  '));
const ev = []; for (let k = 0; k < Math.min(F.length, 40); k++) if (reach[k]) ev.push(`${k + 1}:${(100 * wins[k] / reach[k]).toFixed(0)}%${wins[k] ? '/' + (fd[k] / wins[k]).toFixed(0) + 's' : ''}`);
console.log('戦いごとの勝率（来た中で）/かかった秒：' + ev.join(' '));
