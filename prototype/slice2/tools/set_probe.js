
const path = '../js/';   // 1 つの組だけの測り（docs/121 C-14）：node tools/set_probe.js <bot> <runs/seed> '<変える値 JSON>' [mawari]。環境変数 SETI＝組の 0 始まりの番号（既定 3）、MOB＝人数（1|2|3、無しは rand）。
// 変える値：{"E":{"ward":0.5}}＝その組の相手の値を上書き、{"plain":1}＝2 人目からを型なし。出力：その組の勝ち・長さ（中央・90%）・1 人あたりの予兆・弾き・斬り・崩しの元
global.window = { RIDE: { query: new URLSearchParams('stage=' + (process.env.STAGE || 2) + '&fresh'), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
require(path + 'stages.js'); require(path + 'combat.js');
const C = window.RIDE.combat, def = window.RIDE.stages.current;
const bot = process.argv[2] || 'human', N = +(process.argv[3] || 60), V = JSON.parse(process.argv[4] || '{}'), SK = process.argv[5] || '';
const SETI = +(process.env.SETI || 3);
const agg = { n: 0, win: 0, dur: [], perFoe: [], tell: 0, parry: 0, cut: 0, cutAmt: 0, mawari: 0, mawAmt: 0, defl: 0, hit: 0, dodge: 0, retreat: 0, foes: 0, mode: {}, src: {} };
for (let seed = 1; seed <= 8; seed++) {
  const F0 = C.stageFights(def, { seed, mob: process.env.MOB });
  const F = F0.map((f) => (f.set === SETI ? (V.plain && f.foe > 0 ? Object.assign({}, f, { mod: null, E: Object.assign({}, f.E, { ward: V.plain }) }) : Object.assign({}, f, { E: Object.assign({}, f.E, V.E || {}) })) : f));
  F.checkpoints = F0.checkpoints;
  const idx = F.map((f, i) => (f.set === SETI ? i : -1)).filter((i) => i >= 0), i0 = idx[0], i1 = idx[idx.length - 1];
  for (let k = 0; k < N; k++) {
    const S = C.makeSim({ seed: seed * 1000 + k, fast: true, seamless: true, flow: true, fights: F, start: i0, teach: false, restart: false, maxLoss: 0, skills: SK === 'mawari' ? { mawari: true } : {} });
    const b = C.makeBot(S, bot, seed * 31 + k);
    let n = 0, ev0 = 0, B0 = S.e.B, last = 'none', t0 = S.rt;
    while (!S.done && n++ < 200000) {
      b(); S.step();
      const ei = S.ei; if (ei > i1 || (S.fights && S.fights.some((f) => f.ei === i1))) break;
      const dt = S.rt - t0; t0 = S.rt; agg.mode[S.mode] = (agg.mode[S.mode] || 0) + dt;
      const evs = S.events.slice(Math.max(0, S.events.length - 20)).filter((e) => e.rt >= S.rt - 1e-9 && !e._seen);
      for (const e of evs) { e._seen = 1; last = e.type + (e.type === 'cut' ? ':' + e.label : '');
        if (e.type === 'tell') agg.tell++; if (e.type === 'parry' || e.type === 'perfect') agg.parry++; if (e.type === 'deflected') agg.defl++; if (e.type === 'hit') agg.hit++; if (e.type === 'dodge') agg.dodge++;
        if (e.type === 'cut') { if (e.label === 'back' || e.label === 'kaze') { agg.mawari++; agg.mawAmt += e.amount; } else { agg.cut++; agg.cutAmt += e.amount; } } }
      const dB = S.e.B - B0; B0 = S.e.B; if (dB > 0) agg.src[last] = (agg.src[last] || 0) + dB;
    }
    agg.n++; const fs = (S.fights || []).filter((f) => f.set === SETI); const won = fs.filter((f) => f.won).length === idx.length;
    if (won) { agg.win++; const d = fs.reduce((a, f) => a + f.dur, 0); agg.dur.push(d); agg.perFoe.push(...fs.map((f) => f.dur)); agg.foes += idx.length; }
  }
}
const med = (a) => { a = a.slice().sort((x, y) => x - y); return a.length ? a[a.length >> 1] : NaN; }, p90 = (a) => { a = a.slice().sort((x, y) => x - y); return a[Math.floor(a.length * 0.9)]; };
const nf = agg.foes || 1;
console.log(JSON.stringify({ bot, V, SK, n: agg.n, win: +(100 * agg.win / agg.n).toFixed(1), setMed: +med(agg.dur).toFixed(1), setP90: +p90(agg.dur).toFixed(1), foeMed: +med(agg.perFoe).toFixed(1), foeP90: +p90(agg.perFoe).toFixed(1), foes: +(agg.foes / Math.max(1, agg.win)).toFixed(2),
  perFoe: { tell: +(agg.tell / nf).toFixed(1), parry: +(agg.parry / nf).toFixed(1), cut: +(agg.cut / nf).toFixed(1), cutAmt: +(agg.cutAmt / Math.max(1, agg.cut)).toFixed(2), maw: +(agg.mawari / nf).toFixed(2), mawAmt: +(agg.mawAmt / Math.max(1, agg.mawari)).toFixed(1), defl: +(agg.defl / nf).toFixed(1), dodge: +(agg.dodge / nf).toFixed(1) },
  mode: Object.fromEntries(Object.entries(agg.mode).map(([k, v]) => [k, +(v / nf).toFixed(1)])), src: Object.fromEntries(Object.entries(agg.src).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => [k, +(v / nf).toFixed(0)])) }));
