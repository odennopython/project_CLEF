// 成長の曲線を決めるための測り（docs/110 §4、docs/117）：描画なしの模擬で、bot がステージを本番の決まり（負けたら区切りから・救済なし）で通すまで遊ぶ。
//   js/meta.js をそのまま読み、撃破（combat.js の 'finish'）・ステージクリア・エンドレスの層を R.bus へ流して、経験値・Lv・玉鋼を本物の口で数える。
//   (1) 1 ステージを何回も：node tools/meta_curve.js stage <1..5|ring> [runs=40] [bot=human] [seed=11]
//        撃破の数（雑魚・番・ボス）、決めの格、負け、模擬の分、1 回あたりの経験値・玉鋼。
//   (3) 勝ちやすさ：node tools/meta_curve.js win <ステージ> <Lv> [runs=20] [bot=novice] [seed=11]（STAT=lin で前の直線の倍と比べる）
//        1 戦あたりの勝率＝勝った戦い ÷（勝った戦い＋負け）。
//   (2) 遊び手の道筋：node tools/meta_curve.js path [bot=novice] [seed=11] [extra=60]
//        新しい保存から ステージ 1→2→3→4→5 を初回クリアし、その後は「ステージ 5 の再クリアとエンドレス」を交互に extra 回。
//        各ステージの後の Lv、Lv ごとの「上がるまでに要った戦い（撃破）の数」、玉鋼の入りを出す。bot の腕は仮定（人を測った値ではない）。
const fs = require('fs'), path = require('path');
const MODE = process.argv[2] || 'stage';
const store = new Map(); global.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
const JS = ['stages.js', 'combat.js', 'meta.js'].map((f) => path.join(__dirname, '..', 'js', f));
function load(q) {   // そのステージの世界を読み直す（stages.js・combat.js は読み込みの時に ?stage を読む）。保存（localStorage の写し）は持ち越す
  for (const f of JS) delete require.cache[require.resolve(f)];
  const subs = {}; const bus = { on: (e, f) => (subs[e] = subs[e] || []).push(f), off() {}, emit: (e, d) => (subs[e] || []).forEach((f) => f(d)) };
  global.window = { RIDE: { query: new URLSearchParams(q), bus, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '?' + q };
  for (const f of JS) require(f);
  if (process.env.STAT === 'lin') { const M = window.RIDE.meta; M.stats = () => { const k = 1 + 0.6 * (M.lv() - 1) / 59; return { life: k, guard: k }; }; }   // 比べる用：前の直線の倍
  return window.RIDE;
}
// 1 回の挑戦（クリアするか、負けの上限まで）。撃破ごとに R.bus の 'k' を流す（meta.js が拾う）
function play(R, o) {
  const C = R.combat, F = C.FIGHTS, ring = !!R.stages.ring, n = R.stages.n;
  const skills = ring || n >= 3 ? { mawari: true, kazenori: true } : n === 2 ? { mawari: true } : {};
  const S = C.makeSim({ seed: o.seed, fast: true, seamless: true, flow: true, fights: F, teach: !!o.teach, restart: true, maxLoss: ring ? 0 : 40, skills }), b = C.makeBot(S, o.bot, o.seed * 31 + 7);
  C.sim = () => S; let ev = 0, steps = 0; const lim = 120 * (ring ? 5400 : 3600), out = { kills: { zako: 0, ban: 0, boss: 0 }, grade: [0, 0, 0], log: [] };
  while (!S.done && steps++ < lim) { b(); S.step();
    if (S.events.length < ev) ev = Math.max(0, ev - 100);
    while (ev < S.events.length) { const e = S.events[ev++];
      if (e.type === 'finish') { const f = F[S.ei], k = R.meta.foeKind(f); out.kills[k]++; out.grade[e.grade | 0]++; const lv0 = R.meta.lv(); R.bus.emit('k', e); out.log.push([k, R.meta.lv() - lv0, R.meta.lv()]); }
      if (e.type === 'fightEnd' && ring && e.won && (e.ei + 1) % 5 === 0) R.bus.emit('ring:layer', { layer: (e.ei + 1) / 5 }); } }
  out.won = !!(S.done && S.done.won); out.losses = S.losses; out.sec = S.rt; out.layers = ring ? Math.floor((S.fights || []).filter((f) => f.won).length / 5) : 0;
  if (out.won && !ring) { R.bus.emit('stage:clear', {}); R.stages.noteClear(n, S.rt); }
  return out;
}
const sum = (o) => o.zako + o.ban + o.boss;
if (MODE === 'stage') {
  const st = process.argv[3] || '1', N = +(process.argv[4] || 40), BOT = process.argv[5] || 'human', SEED = +(process.argv[6] || 11);
  const q = st === 'ring' ? 'ring&stage=1' : 'stage=' + st;
  const acc = { kills: { zako: 0, ban: 0, boss: 0 }, grade: [0, 0, 0], losses: 0, sec: 0, won: 0, xp: 0, layers: 0 };
  for (let i = 0; i < N; i++) { store.clear(); const R = load(q); const x0 = R.meta.total(); const r = play(R, { seed: SEED * 1000 + i, bot: BOT, teach: false });
    for (const k in r.kills) acc.kills[k] += r.kills[k]; r.grade.forEach((g, j) => { acc.grade[j] += g; }); acc.losses += r.losses; acc.sec += r.sec; acc.won += r.won ? 1 : 0; acc.xp += R.meta.total() - x0; acc.layers += r.layers; }
  const k = acc.kills, t = sum(k);
  const row = { stage: st, bot: BOT, N, killsPerRun: +(t / N).toFixed(1), zako: +(k.zako / N).toFixed(1), ban: +(k.ban / N).toFixed(1), boss: +(k.boss / N).toFixed(2), losses: +(acc.losses / N).toFixed(1), min: +(acc.sec / N / 60).toFixed(1), xpPerRun: Math.round(acc.xp / N), bonus: +((acc.grade[1] + acc.grade[2]) / Math.max(1, t)).toFixed(2), cleared: acc.won, layers: st === 'ring' ? +(acc.layers / N).toFixed(1) : undefined };
  console.log(JSON.stringify(row));
} else if (MODE === 'path') {
  const BOT = process.argv[3] || 'novice', SEED = +(process.argv[4] || 11), EXTRA = +(process.argv[5] || 60);
  store.clear(); let fights = 0, seed = SEED * 100; const lvAt = {}, rows = [], perLv = {}; let lastLvFight = 0;
  const step = (q, label, teach) => { const R = load(q), t0 = R.meta.tama(), x0 = R.meta.total(); R.meta.runReset(); let tries = 0, r;
    do { r = play(R, { seed: seed++, bot: BOT, teach: teach && tries === 0 }); tries++;
      for (const [, up, lvA] of r.log) { fights++; for (let u = 0; u < up; u++) { const L = lvA - up + u + 1; perLv[L] = u === 0 ? fights - lastLvFight : 0; lastLvFight = fights; } }
    } while (!r.won && !R.stages.ring && tries < 6);
    rows.push({ label, lv: R.meta.lv(), xpGain: R.meta.total() - x0, tamaGain: R.meta.tama() - t0, tama: R.meta.tama(), kills: fights, min: +(r.sec / 60).toFixed(1), losses: r.losses, layers: r.layers }); };
  for (let s = 1; s <= 5; s++) step('stage=' + s, 'ステージ ' + s + ' 初回', s === 1);
  for (let i = 0; i < EXTRA; i++) step(i % 2 ? 'ring&stage=1' : 'stage=' + (5 - (i >> 1) % 3), i % 2 ? 'エンドレス' : 'ステージ ' + (5 - (i >> 1) % 3) + ' 再', false);
  const R = window.RIDE;
  console.log(JSON.stringify({ bot: BOT, rows, perLv, final: { lv: R.meta.lv(), total: R.meta.total(), tama: R.meta.tama(), fights } }));
}
if (MODE === 'win') {
  const st = process.argv[3] || '1', LV = +(process.argv[4] || 1), N = +(process.argv[5] || 20), BOT = process.argv[6] || 'novice', SEED = +(process.argv[7] || 11);
  let won = 0, lost = 0, cleared = 0;
  for (let i = 0; i < N; i++) { store.clear(); const R = load('stage=' + st); R.meta.dev.setLv(LV); const kFix = R.meta.stats().life; R.meta.stats = () => ({ life: kFix, guard: kFix }); const r = play(R, { seed: SEED * 1000 + i, bot: BOT, teach: false });
    won += r.won ? R.combat.FIGHTS.length : 0; lost += r.losses; cleared += r.won ? 1 : 0; }
  console.log(JSON.stringify({ stage: st, lv: LV, stat: process.env.STAT || 'front', k: +(window.RIDE.meta.stats().life).toFixed(3), N, bot: BOT, winRate: +(won / Math.max(1, won + lost)).toFixed(3), lossesPerRun: +(lost / N).toFixed(2), cleared }));
}
