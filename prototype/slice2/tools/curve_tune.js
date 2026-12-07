// 難度曲線の合わせ込み（描画なし。docs/92 §5）：戦いを 1 つずつ切り出して（その戦いから始めて、その戦いだけ）human bot の負け率を測り、
//   目標の負け率に合うように「受ける被害の倍率」（stages.js の CURVE）を二分探索で探す。出力：ステージごとの倍率の列（stages.js へ手で写す）。
//   node tools/curve_tune.js [stage=1] [runs=300] [seed=5]   技：ステージ 1＝なし、2＝回り斬り、3〜5＝全部（ふつうに進めた時の手持ち）
//   切り出しは 2 人目を体力満タンで始める（実際は 1 人目の傷を持ち越す）＝2 人目の目標は低めに置く。目標の表は docs/92 §5。
const ST = +(process.argv[2] || 1), RUNS = +(process.argv[3] || 300), SEED = +(process.argv[4] || 5);
global.window = { RIDE: { query: new URLSearchParams('stage=' + ST + '&fresh&nocurve'), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
require('../js/stages.js'); require('../js/combat.js');
const C = window.RIDE.combat, F = C.FIGHTS, TG = window.RIDE.stages.curveTarget;
const SK = ST === 1 ? {} : ST === 2 ? { mawari: true } : { mawari: true, kazenori: true };
function loss(ei, k, base) {
  F[ei].E.dmg = base * k; let lost = 0;
  for (let i = 0; i < RUNS; i++) { const S = C.makeSim({ seed: SEED * 1000 + i, fast: true, seamless: true, flow: true, fights: F, start: ei, single: true, restart: false, maxLoss: 0, skills: SK, teach: ST === 1 && ei === 0 }), b = C.makeBot(S, 'human', SEED * 31 + i);
    let n = 0; while (!S.done && n++ < 120 * 400) { b(); S.step(); } if (!(S.done && S.done.won)) lost++; }
  return lost / RUNS;
}
const out = [];
F.forEach((f, ei) => {
  const base = f.E.dmg, tg = TG(ST, f), l0 = loss(ei, 1, base); let lo = 0.45, hi = 2.2, k = 1, best = { k: 1, l: l0 };
  if (Math.abs(l0 - tg) > Math.max(0.004, tg * 0.15)) for (let it = 0; it < 7; it++) { k = (lo + hi) / 2; const l = loss(ei, k, base); if (Math.abs(l - tg) < Math.abs(best.l - tg)) best = { k, l }; if (l < tg) lo = k; else hi = k; }
  F[ei].E.dmg = base * best.k;
  out.push(+best.k.toFixed(3));
  console.log(`組${f.set + 1}${f.foes > 1 ? '-' + (f.foe + 1) : ''}${f.boss ? '(ボス)' : ''} ${f.mod ? f.mod.type : ''}  目標 ${(100 * tg).toFixed(1)}%  元 ${(100 * l0).toFixed(1)}%（被害 ${base.toFixed(2)}）→ 倍率 ${best.k.toFixed(3)} で ${(100 * best.l).toFixed(1)}%`);
});
console.log('CURVE[' + ST + '] = ' + JSON.stringify(out));
