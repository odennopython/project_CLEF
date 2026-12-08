// 得物の種類（docs/78 §62）の難しさの比べ：ステージの組ごとに、その組の最初の戦いから bot が始め、組を抜けられた割合（負けたら終わり）と、抜けた時の秒を出す。
//   node tools/arms_sets.js [runs=300] [bots=human,novice] [stages=1,2,3,4,5] [mob=rand] [js の置き場=../js] [regap]
//   囲みの人数は試行ごとの seed（mob=rand）。同じ seed の並びで、置き換える前の表（js の置き場を古い写しへ）と比べる。bot の腕は仮定（人を測った値ではない）
const path = require('path');
const RUNS = +(process.argv[2] || 300), BOTS = (process.argv[3] || 'human,novice').split(','), STAGES = (process.argv[4] || '1,2,3,4,5').split(',').map(Number), MOBM = process.argv[5] || 'rand', JS = path.resolve(__dirname, process.argv[6] || '../js'), RG = process.argv[7];
function load(stage) {
  for (const k of Object.keys(require.cache)) if (/[\\/](stages|combat)\.js$/.test(k)) delete require.cache[k];
  global.window = { RIDE: { query: new URLSearchParams('stage=' + stage + '&fresh&mob=' + MOBM), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} };
  require(JS + '/stages.js'); require(JS + '/combat.js'); return window.RIDE;
}
for (const st of STAGES) {
  const RR = load(st), C = RR.combat, def = RR.stages.current;
  for (const bot of BOTS) {
    const res = def.sets.map(() => ({ n: 0, ok: 0, t: 0, who: {} }));
    for (let i = 0; i < RUNS; i++) {
      const F = C.stageFights(def, { seed: 1000 + i, mob: MOBM });
      for (let si = 0; si < def.sets.length; si++) {
        const i0 = F.findIndex((f) => f.set === si); if (i0 < 0) continue; let i1 = i0; while (i1 + 1 < F.length && F[i1 + 1].set === si) i1++;
        const opt = { seed: 7000 + i * 17 + si, fast: true, seamless: true, flow: true, fights: F, teach: false, restart: false, maxLoss: 0, start: i0, skills: st >= 2 ? { mawari: 1, kazenori: st >= 3 ? 1 : 0 } : st >= 1 ? {} : {} };
        if (RG !== undefined) opt.regap = +RG;
        const S = C.makeSim(opt), b = C.makeBot(S, bot, i * 31 + 1 + si);
        let n = 0; const lim = 120 * 400; while (!S.done && S.ei <= i1 && n++ < lim) { b(); S.step(); }
        const R0 = res[si]; R0.n++; const ok = S.ei > i1 || (S.done && S.done.won); if (ok) { R0.ok++; R0.t += S.rt; }
        const key = F.slice(i0, i1 + 1).map((f) => f.id).join('+'); R0.who[key] = (R0.who[key] || 0) + 1;
      }
    }
    console.log(`S${st} ${bot}: ` + res.map((R0, si) => `組${si + 1} ${(100 * R0.ok / Math.max(1, R0.n)).toFixed(0)}%`).join('  '));
    res.forEach((R0, si) => { const ids = Object.keys(R0.who).join(' ').split(/[ +]/); if (ids.some((x) => /odachi|iai|yumi/.test(x))) console.log(`   組${si + 1}: 抜け ${(100 * R0.ok / R0.n).toFixed(1)}%  抜けた時 ${(R0.t / Math.max(1, R0.ok)).toFixed(1)}s  ${Object.entries(R0.who).map(([k, v]) => k + '×' + v).join(' ')}`); });
  }
}
