// 辻風の強さの測り（描画なし、docs/150 §16.5）：curve_bot.js と同じ模擬（stages.js・end.js・combat.js を node で読む）で、bot が何辻まで届くかと、1 辻あたりの秒（模擬の時間）を出す。
//   node tools/tsuji_sim.js [回数=40] [bot=human,expert] [上限の辻=20] [授け=（無し）|chain,kaze…]
//   回ごとに seed を変える（辻風のやり直しと同じ）。授けは「その回の最初から持つ」形で与える（辻ごとの選びは模擬しない）。負けたら終わり（restart 無し）
const fs = require('fs'), path = require('path');
const RUNS = +(process.argv[2] || 40), BOTS = (process.argv[3] || 'human,expert').split(','), CAP = +(process.argv[4] || 20), EB = process.argv[5] || '';
function load(seed) {
  for (const k of Object.keys(require.cache)) if (/js[\\/](stages|end|combat|foe_kata)\.js$/.test(k)) delete require.cache[k];
  global.window = { RIDE: { query: new URLSearchParams(`stage=1&tsuji=1&manual&fresh&es=${seed}` + (EB ? '&eb=' + EB : '') + (process.env.KZQ ? '&' + process.env.KZQ : '')), bus: { emit() {}, on() {} }, state: {}, cfg: {} } };
  global.location = { search: '?' + window.RIDE.query.toString(), pathname: '/' };
  require('../js/stages.js'); require('../js/end.js'); require('../js/combat.js'); return window.RIDE;
}
const med = (a) => { const v = a.slice().sort((x, y) => x - y); return v.length ? v[v.length >> 1] : null; };
const pct = (a, f) => { const v = a.slice().sort((x, y) => x - y); return v.length ? v[Math.min(v.length - 1, Math.floor(v.length * f))] : null; };
const out = { runs: RUNS, cap: CAP, boons: EB || '無し', at: new Date().toISOString(), bots: {} };
for (const bot of BOTS) {
  const reach = [], perT = [], kill = {};
  for (let i = 0; i < RUNS; i++) {
    const seed = 5000 + i, R = load(seed), C = R.combat, F = C.FIGHTS;
    if (!R.end || !R.end.on) { console.error('辻風が有効にならない（end.js）'); process.exit(1); }
    if (R.endWorld && R.endWorld.on && process.env.JIT) { let a = seed * 9301 + 49297; R.endWorld.jit = () => { a = (a * 9301 + 49297) % 233280; return Math.floor(a / 233280 * 3) - 1; }; R.endWorld.PLAN.parts = []; R.endWorld.planSeg(0); }   // ±1 区間のずれ（JIT=1）
    if (R.endWorld && R.endWorld.on) for (let k = 1; k < 30; k++) { R.endWorld.planSeg(k); R.endWorld.applySeg(k, R.endWorld.fightsSet); }   // 部品の世界（KZQ=tworld=1）：模擬では辻の札が出ないので、全部の区切りを先に決める
    const S = C.makeSim({ seed: seed * 7 + 1, fast: true, seamless: true, flow: true, fights: F, teach: false, restart: false, maxLoss: 0, skills: R.stages.skills() }), b = C.makeBot(S, bot, seed * 31 + 1);
    let n = 0; const lim = 120 * 60 * 60;   // 模擬の 60 分まで
    while (!S.done && n++ < lim) { b(); S.step(); if (S.fights && S.fights.filter((f) => f.won && F[f.ei].lastOfSet).length >= CAP * 5) break; }
    const won = (S.fights || []).filter((f) => f.won), sets = [], durs = {}; for (const f of won) { const st = F[f.ei].set; durs[st] = (durs[st] || 0) + (f.dur || 0); if (F[f.ei].lastOfSet) sets.push(st); } const t = Math.floor(sets.length / 5);
    reach.push(t);
    for (let k = 0; k < t; k++) { let a = 0; for (let j = k * 5; j < k * 5 + 5; j++) a += durs[j] || 0; perT.push(a); }
    const lost = (S.fights || []).find((f) => !f.won); if (lost) { const ty = (R.end.TYPE_AT || []).slice(1, Math.floor(F[lost.ei].set / 5) + 1).filter(Boolean).join('+') || '型なし'; kill[ty] = (kill[ty] || 0) + 1; }
  }
  out.bots[bot] = { reach: { median: med(reach), p25: pct(reach, 0.25), p75: pct(reach, 0.75), max: Math.max(...reach), hist: reach.reduce((h, x) => ((h[x] = (h[x] || 0) + 1), h), {}) }, secPerTsuji: { median: med(perT) && +med(perT).toFixed(1), p90: pct(perT, 0.9) && +pct(perT, 0.9).toFixed(1) }, lostWith: kill };
  console.log(bot, JSON.stringify(out.bots[bot]));
}
const f = path.join(__dirname, '..', 'shots', 'tsuji', 'tsuji_sim' + (process.env.OUT ? '_' + process.env.OUT : '') + '.json'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify(out, null, 1)); console.log('→', f);
