// 3戦の難しさを描画なしで測る（docs/75 §14）。node tools/sim3.js [N=300]
// (1) 通し：タイトルから3戦を一度も倒れずに勝つ率（bot ごと）と、各戦の勝率・長さ・残りの体力。
// (2) やり直し込み：各戦を「倒れたらその戦いからやり直す」（慈悲 mercy が効く＝ゲームと同じ）で、何回目で抜けるか。novice が2戦目で詰まりすぎないかを見る。
const fs = require('fs'), path = require('path'), vm = require('vm');
const N = +(process.argv[2] || 300), JS = path.join(__dirname, '..', 'js');
function load(q = '') {
  const ctx = { console, Math, Date, JSON, Object, Array, Number, String, Boolean, Error, Set, Map, Float32Array, Uint8Array, setTimeout, clearTimeout, performance: { now: () => 0 } };
  ctx.window = ctx; ctx.location = { search: q }; ctx.URLSearchParams = URLSearchParams; vm.createContext(ctx);
  for (const f of ['core.js', 'combat.js']) vm.runInContext(fs.readFileSync(path.join(JS, f), 'utf8'), ctx, { filename: f });
  return ctx.RIDE.combat;
}
const C = load();
const pct = (a) => (100 * a).toFixed(1) + '%', med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? +s[s.length >> 1].toFixed(1) : 0; };
const out = { N, through: {}, retry: {} };
for (const bot of ['expert', 'human', 'novice']) {
  let wins = 0; const reach = [0, 0, 0], beat = [0, 0, 0], dur = [[], [], []], hp = [[], [], []];
  for (let s = 1; s <= N; s++) { const r = C.simulate(s, { bot }); const f = r.mom.fought; for (let i = 0; i < f; i++) reach[i]++; for (let i = 0; i < 3; i++) { if (i < r.duel || (i === r.duel && r.win)) { beat[i]++; dur[i].push(r.dur[i]); hp[i].push(r.hpAt[i]); } } if (r.win) wins++; }
  out.through[bot] = { clear: pct(wins / N), duelWin: beat.map((b, i) => (reach[i] ? pct(b / reach[i]) : '-')), durMed: dur.map(med), hpMed: hp.map(med) };
  // やり直し込み（各戦を単独で。入場時の段は 1、体力は満タン。retries を上げていく＝慈悲が効く）
  const tries = [];
  for (const from of [1, 2]) { const t = []; for (let s = 1; s <= Math.min(N, 200); s++) { let k = 0, ok = false; for (; k < 8 && !ok; k++) { const r = C.simulate(s * 31 + k * 977, { bot, from, retries: k, tier: 1, plays: 0 }); ok = r.win || r.duel > from; } t.push(ok ? k : 9); }
    tries.push({ duel: from + 1, mean: +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(2), first: pct(t.filter((x) => x === 1).length / t.length), within3: pct(t.filter((x) => x <= 3).length / t.length), over5: pct(t.filter((x) => x > 5).length / t.length) }); }
  out.retry[bot] = tries;
}
console.log(JSON.stringify(out, null, 1));
