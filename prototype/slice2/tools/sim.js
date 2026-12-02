// 描画なしの模擬（規則だけ）。node tools/sim.js [runs]。flow=0 は kaze と同じ規則、flow=1 は slice2 の「流れの先に立つ」入り
global.window = { RIDE: { query: new URLSearchParams(''), bus: { emit() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
require('../js/combat.js'); const C = window.RIDE.combat, N = +(process.argv[2] || 200);
const DMG = +(process.argv[3] || 0); if (DMG) C.CFG.K.dmg = DMG;
for (const flow of [true]) for (const [bot, n] of [['human', N], ['novice', N / 2], ['expert', N / 2], ['masher', 20]]) {
  const o = C.simulate({ bot, runs: n, seed: 7, flow });
  console.log(`flow=${+flow} ${bot.padEnd(7)} 通し ${(o.clear * 100).toFixed(0)}% 負けなし ${(o.flawless * 100).toFixed(1)}% ${o.time ? o.time.toFixed(1) : '-'}秒 敗 ${o.losses.toFixed(2)} | ${Object.entries(o.per).map(([k, v]) => `${k} ${(v.win * 100).toFixed(0)}%・${v.dur}`).join(' ')} | 届${(o.dist.reach * 100).toFixed(0)} 近${(o.dist.near * 100).toFixed(0)} 中${(o.dist.mid * 100).toFixed(0)} 遠${(o.dist.far * 100).toFixed(0)} | 軸>35° ${(o.off35 * 100).toFixed(1)}% >90° ${(o.off90 * 100).toFixed(1)}% 切り ${o.cuts.toFixed(2)}/通し 向き最大 ${o.camMaxDeg.toFixed(0)}°/s`);
}
