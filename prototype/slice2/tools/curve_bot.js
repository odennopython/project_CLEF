// 難度曲線と遊びの様相の測定（描画なし。docs/92 §1・§5、docs/78 §48）。stage_bot.js と同じ模擬で、戦いごとに：
//   来た数 → 負け率（その戦いに来た挑戦のうち負けた割合＝1 回の挑戦）、被弾（斬られた回数・受けの削り）、所要時間（模擬の秒）、
//   予兆の数・平均の予兆の長さ・相手の技の形の内訳・弾き／見切り・遊びの型（mod）、そして前の戦いとの「違いの量」（新しさ）を出す。
//   node tools/curve_bot.js [runs=300] [bots=human,novice,expert] [seed=7] [stages=1,2,3,4,5] [skills=none|all|both] [out=名前]
//   出力：表（標準出力）と shots/curve_<out>.json。TEACH はステージ 1 だけ既定で有り（初回の遊び）、2〜5 は無し（docs/78 §38 と同じ）。
//   bot の腕は仮定（人を測った値ではない）。SWPOW=1.2 で刀の威力の倍率だけを替える（重ねの比べ）。
const fs = require('fs'), path = require('path');
const RUNS = +(process.argv[2] || 300), BOTS = (process.argv[3] || 'human,novice,expert').split(','), SEED = +(process.argv[4] || 7), STAGES = (process.argv[5] || '1,2,3,4,5').split(',').map(Number), SKM = process.argv[6] || 'both', OUT = process.argv[7] || 'now';
function load(stage) {   // stages.js・combat.js はクラシックの即時関数なので、ステージごとに読み直す
  for (const k of Object.keys(require.cache)) if (/js[\\/](stages|combat|foe_kata)\.js$/.test(k)) delete require.cache[k];
  global.window = { RIDE: { query: new URLSearchParams('stage=' + stage + '&fresh' + (process.env.MOVES ? '&moves=' + process.env.MOVES : '') + (process.env.MOBSEED ? '&seed=' + process.env.MOBSEED : '') + (process.env.KZQ ? '&' + process.env.KZQ : '')), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
  if (process.env.SWPOW) window.RIDE.swords = { mods: () => ({ pow: +process.env.SWPOW, par: 1, win: 1, dmg: 1, lab: {}, heal: 0, tama: 0, life: 0 }) };   // 刀の威力の倍率だけを替えて測る（例：無銘の重ね 4＝1.2。docs/135 §19）
  if (process.env.SWMODS) window.RIDE.swords = { mods: () => Object.assign({ pow: +(process.env.SWPOW || 1), win: 1, par: 1, dmg: 1, lab: {}, heal: 0, tama: 0, life: 0 }, JSON.parse(process.env.SWMODS)) };   // 刀の効き目（swords.js の mods() の形）。例：SWMODS='{"life":1}'＝命 ＋1 だけ、'{"pow":1.3,"par":1.2,"life":1}'＝國崩し（docs/01 2026-12-11）。SWPOW と一緒に使える（SWPOW が威力、SWMODS が上書き）
  require('../js/stages.js'); require('../js/combat.js'); return window.RIDE.combat;
}
const FORMS = ['slash', 'over', 'thrust', 'sweep', 'leap', 'rush', 'dash'];
function run(C, F, bot, seed, skills, teach) {
  const S = C.makeSim({ seed, fast: true, seamless: true, flow: true, fights: F, teach, restart: false, maxLoss: 0, skills }), b = C.makeBot(S, bot, seed * 31 + 1);
  const per = {}; let seen = 0, n = 0; const lim = 120 * 3000, cur = () => (per[S.ei] = per[S.ei] || { hit: 0, block: 0, dmg: 0, tells: 0, tellDur: 0, form: {}, parry: 0, perfect: 0, mikiri: 0, cut: 0, mod: {}, held: 0 });
  let lastP = 0;
  while (!S.done && n++ < lim) { b(); const pp = S.p.P; S.step();
    if (S.events.length < seen) seen = Math.max(0, seen - 100);
    while (seen < S.events.length) { const e = S.events[seen++], q = cur();
      if (e.type === 'hit') q.hit++; else if (e.type === 'block') q.block++; else if (e.type === 'tell') { q.tells++; q.tellDur += e.dur; q.form[e.form] = (q.form[e.form] || 0) + 1; }
      else if (e.type === 'parry') q.parry++; else if (e.type === 'perfect') q.perfect++; else if (e.type === 'mikiri') q.mikiri++; else if (e.type === 'cut') q.cut++;
      else if (/^mod/.test(e.type)) q.mod[e.type + (e.kind ? ':' + e.kind : '')] = (q.mod[e.type + (e.kind ? ':' + e.kind : '')] || 0) + 1; }
    if (S.p.P > pp && S.p.P > lastP) cur().dmg += S.p.P - pp; lastP = S.p.P; }
  return { S, per };
}
const res = { runs: RUNS, seed: SEED, at: new Date().toISOString(), stages: {} };
const skillSets = SKM === 'both' ? [['none', {}], ['all', { mawari: true, kazenori: true }]] : SKM === 'all' ? [['all', { mawari: true, kazenori: true }]] : [['none', {}]];
for (const st of STAGES) {
  const C = load(st), F = C.FIGHTS, R = res.stages[st] = { fights: F.map((f, i) => ({ i, set: f.set + 1, foe: f.foe + 1, foes: f.foes, id: f.id, boss: !!f.boss, mod: f.mod ? f.mod.type : '', rest: f.rest || 0, dmgK: +(f.E.dmg).toFixed(3), tempo: +(f.E.tempo).toFixed(3), delay: +(f.E.delay || 0).toFixed(2), parry: +(f.E.parry || 0).toFixed(2) })), runs: {} };
  for (const bot of BOTS) for (const [skn, sk] of skillSets) {
    const teach = process.env.TEACH ? process.env.TEACH !== '0' : st === 1;
    const reach = F.map(() => 0), win = F.map(() => 0), dur = F.map(() => 0), hit = F.map(() => 0), blk = F.map(() => 0), dmg = F.map(() => 0), tells = F.map(() => 0), tdur = F.map(() => 0), mods = F.map(() => ({})), forms = F.map(() => ({})), par = F.map(() => 0), mik = F.map(() => 0);
    let clear = 0, tClear = 0;
    for (let i = 0; i < RUNS; i++) { const { S, per } = run(C, F, bot, SEED * 1000 + i, sk, teach);
      for (const f of S.fights || []) { reach[f.ei]++; if (f.won) { win[f.ei]++; dur[f.ei] += f.dur; } const q = per[f.ei]; if (q) { hit[f.ei] += q.hit; blk[f.ei] += q.block; dmg[f.ei] += q.dmg; tells[f.ei] += q.tells; tdur[f.ei] += q.tellDur; par[f.ei] += q.parry + q.perfect; mik[f.ei] += q.mikiri; for (const k in q.mod) mods[f.ei][k] = (mods[f.ei][k] || 0) + q.mod[k]; for (const k in q.form) forms[f.ei][k] = (forms[f.ei][k] || 0) + q.form[k]; } }
      if (S.done && S.done.won) { clear++; tClear += S.rt; } }
    const rows = F.map((f, i) => { const n = reach[i] || 1, tf = tells[i] || 1;
      return { i, loss: reach[i] ? +(1 - win[i] / reach[i]).toFixed(4) : null, reach: reach[i], hits: +(hit[i] / n).toFixed(2), blocks: +(blk[i] / n).toFixed(2), dmg: +(dmg[i] / n).toFixed(1), dur: win[i] ? +(dur[i] / win[i]).toFixed(1) : null, tells: +(tells[i] / n).toFixed(1), tellDur: +(tdur[i] / tf).toFixed(2), parry: +(par[i] / n).toFixed(1), mikiri: +(mik[i] / n).toFixed(2),
        form: Object.fromEntries(FORMS.map((k) => [k, +((forms[i][k] || 0) / tf).toFixed(2)])), mods: Object.fromEntries(Object.entries(mods[i]).map(([k, v]) => [k, +(v / n).toFixed(2)])) }; });
    // 新しさ：前の戦いとの違い（技の形の内訳の差の合計／2 ＋ 予兆の長さの差 ＋ 型の違い ＋ 遊びの型の違い）。0＝同じ、1 以上＝はっきり違う
    rows.forEach((r, i) => { if (!i) { r.nov = 1; r.nov2 = 1; return; } const p = rows[i - 1], fa = F[i], fb = F[i - 1]; let d = 0; for (const k of FORMS) d += Math.abs(r.form[k] - p.form[k]); d /= 2; d += Math.min(0.5, Math.abs(r.tellDur - p.tellDur)); if (fa.id !== fb.id) d += 0.3; if ((fa.mod && fa.mod.type) !== (fb.mod && fb.mod.type)) d += 1; if (fa.boss) d += 0.5; r.nov = +d.toFixed(2);
      { const ks = (f) => (f.kata || []).slice().sort().join(','), wp = (f) => f.E.wpn || f.id; let d2 = d; if (wp(fa) !== wp(fb)) d2 += 0.3; if (ks(fa) !== ks(fb)) d2 += 0.3; if ((fa.arrive || '') !== (fb.arrive || '')) d2 += 0.3; if ((fa.team || '') !== (fb.team || '')) d2 += 0.5; r.nov2 = +d2.toFixed(2); } });   // nov2（docs/140 §6.3）：得物・句（型の組）・来かた・連携の違いを足す
    R.runs[bot + '/' + skn] = { clear: +(clear / RUNS).toFixed(4), tClear: clear ? +(tClear / clear).toFixed(0) : null, rows };
    console.log(`\n== ステージ ${st} ${bot} 技:${skn}  1 回の通し ${(100 * clear / RUNS).toFixed(1)}%  通した時 ${clear ? (tClear / clear).toFixed(0) : '-'} 秒`);
    console.log('   戦い        型      負け%   被弾  削り  被害   秒   予兆 長さ 弾き 見切 新しさ  遊びの型');
    rows.forEach((r, i) => { const f = F[i]; console.log(`   ${String(i + 1).padStart(2)} 組${String(f.set + 1).padStart(2)}${f.foes > 1 ? '-' + (f.foe + 1) : '  '} ${(f.id + (f.boss ? '*' : '')).padEnd(6)} ${(f.mod ? f.mod.type : '').padEnd(6)} ${r.loss === null ? '   -  ' : (100 * r.loss).toFixed(1).padStart(6)} ${String(r.hits).padStart(5)} ${String(r.blocks).padStart(5)} ${String(r.dmg).padStart(5)} ${String(r.dur).padStart(5)} ${String(r.tells).padStart(5)} ${String(r.tellDur).padStart(4)} ${String(r.parry).padStart(4)} ${String(r.mikiri).padStart(4)} ${String(r.nov).padStart(5)}  ${Object.entries(r.mods).map(([k, v]) => k + '×' + v).join(' ')}`); });
  }
}
fs.writeFileSync(path.join(__dirname, '..', 'shots', 'curve_' + OUT + '.json'), JSON.stringify(res));
