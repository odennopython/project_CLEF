// eb_height.js（docs/140、担当 EB）：高さの差（相手の En.hy、≥0.8m）が出る秒を数える。node の模擬だけ（地形が無い＝表の道の高さだけ。S6 の水路・S7 の段の地形の差は入らない）。
//   node tools/eb_height.js [stage=3] [runs=20] [bot=human]
//   出力：1 回の通しあたりの「高さの差 ≥0.8m の秒」（相手の番が攻め・構え合い・差の間）と、戦いごとの内訳
const ST = +(process.argv[2] || 3), RUNS = +(process.argv[3] || 20), BOT = process.argv[4] || 'human';
global.window = { RIDE: { query: new URLSearchParams('stage=' + ST + '&fresh'), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
require('../js/stages.js'); require('../js/combat.js'); const C = window.RIDE.combat, F = C.FIGHTS;
const per = F.map(() => 0); let tot = 0, fightT = 0;
for (let i = 0; i < RUNS; i++) { const S = C.makeSim({ seed: 7000 + i, fast: true, seamless: true, flow: true, fights: F, teach: false, restart: false, maxLoss: 0, skills: {} }), b = C.makeBot(S, BOT, i * 31 + 1);
  let n = 0, g0 = S.gt; while (!S.done && n++ < 120 * 3000) { b(); S.step(); const dt = S.gt - g0; g0 = S.gt; if (!(dt > 0 && dt < 0.2)) continue;
    const m = S.mode; if (!/^(attack|stalk|approach|open|staggered|retreat|arrive|intro)$/.test(m)) continue; fightT += dt;
    if (Math.abs((S.e && S.e.hy) || 0) >= 0.8) { tot += dt; per[S.ei] += dt; } } }
console.log(`S${ST} ${BOT}：高さの差 ≥0.8m の秒（1 回の通しあたり）${(tot / RUNS).toFixed(1)} 秒 ／ 戦いの秒 ${(fightT / RUNS).toFixed(0)} 秒`);
F.forEach((f, i) => { if (per[i] > 0) console.log(`  組${f.set + 1}-${f.foe + 1} ${f.id.padEnd(9)} ${(f.arrive || '').padEnd(5)} ${(per[i] / RUNS).toFixed(2)} 秒`); });
