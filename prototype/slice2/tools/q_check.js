// 問いの一覧と「同じ組み合わせが 2 戦続かない」の検査（描画なし。docs/92 §9）：node tools/q_check.js
//   組み合わせ＝(相手の土台, 問い, 風の向き, 遊びの型)。どの戦いにも問いか型があるか、隣り合う 2 戦が同じでないかを見る。
let bad = 0;
for (const st of [1, 2, 3, 4, 5]) {
  for (const k of Object.keys(require.cache)) if (/js[\\/](stages|combat)\.js$/.test(k)) delete require.cache[k];
  global.window = { RIDE: { query: new URLSearchParams('stage=' + st + '&fresh'), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
  require('../js/stages.js'); require('../js/combat.js');
  const F = window.RIDE.combat.FIGHTS, key = (f) => [f.id, f.q, Math.sign(f.windDir || 0), f.mod ? f.mod.type : ''].join('/');
  const line = F.map((f, i) => { const k = key(f), same = i > 0 && k === key(F[i - 1]), none = !f.q && !f.mod; if (same || none) bad++;
    return `組${f.set + 1}${f.foes > 1 ? '-' + (f.foe + 1) : ''}${f.boss ? '*' : ''} ${f.id}:${f.q || '-'}${f.mod ? '+' + f.mod.type : ''}${f.mod2 ? '→' + f.mod2.type : ''}(${f.windDir > 0 ? '追' : f.windDir < 0 ? '向' : '無'})${same ? ' ※続く' : ''}${none ? ' ※問いなし' : ''}`; });
  console.log(`S${st}: ` + line.join('  '));
}
console.log(bad ? `問題 ${bad} 件` : '問題なし（全ての戦いに問いか型、同じ組み合わせの連続なし）');
process.exit(bad ? 1 : 0);
