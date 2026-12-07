// 1 戦ごとの切り出しの測定（描画なし。docs/92 §9「2 周目」）：各戦いをその戦いから始めて 1 戦だけ（single）、bot ごとに 勝率・勝った時の秒・凪の格の割合 を出す。
//   連打（mash4）の勝率、熟達者（pro）と human の 1 戦の秒、負け率の差を見る用。技はステージ 1＝なし、2＝回り斬り、3〜5＝全部（ふつうに進めた時の手持ち）。SKILLS=all で全ステージ全部。
//   node tools/duel_bot.js [runs=60] [bots=mash4,human,pro] [seed=7] [stages=1,2,3,4,5] [out=名前]
//   環境変数 WDIR＝全ての戦いの風の向きを上書き（−1・0・1。風の効きの比べ）、WLV＝強さを上書き。
//   出力：ステージごとの平均（戦いの単純平均）と、戦いごとの表。shots/duel_<out>.json。bot の腕は仮定（人を測った値ではない）。
const fs = require('fs'), path = require('path');
const RUNS = +(process.argv[2] || 60), BOTS = (process.argv[3] || 'mash4,human,pro').split(','), SEED = +(process.argv[4] || 7), STAGES = (process.argv[5] || '1,2,3,4,5').split(',').map(Number), OUT = process.argv[6] || 'now';
function load(stage) {
  for (const k of Object.keys(require.cache)) if (/js[\\/](stages|combat)\.js$/.test(k)) delete require.cache[k];
  global.window = { RIDE: { query: new URLSearchParams('stage=' + stage + '&fresh' + (process.env.QX ? '&' + process.env.QX : '')), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
  require('../js/stages.js'); require('../js/combat.js'); return window.RIDE.combat;
}
const skillsOf = (st) => process.env.SKILLS === 'all' || st >= 3 ? { mawari: true, kazenori: true } : st === 2 ? { mawari: true } : {};
const res = { runs: RUNS, seed: SEED, at: new Date().toISOString(), stages: {} };
for (const st of STAGES) {
  const C = load(st), F = C.FIGHTS; if (process.env.WDIR !== undefined) F.forEach((f) => { f.windDir = +process.env.WDIR; f.windGust = false; }); if (process.env.WLV !== undefined) F.forEach((f) => { f.windLv = +process.env.WLV; });
  const rows = F.map((f, i) => ({ i, set: f.set + 1, foe: f.foe + 1, boss: !!f.boss, mod: f.mod ? f.mod.type : '', q: f.q || '' })), sum = {};
  for (const bot of BOTS) {
    F.forEach((f, ei) => { let win = 0, dur = 0, g2 = 0, hits = 0, nagiCut = 0, gapSum = 0, gapN = 0;
      for (let i = 0; i < RUNS; i++) {
        const S = C.makeSim({ seed: SEED * 1000 + i, fast: true, seamless: true, flow: true, fights: F, start: ei, single: true, restart: false, maxLoss: 0, skills: skillsOf(st), teach: false }), b = C.makeBot(S, bot, SEED * 31 + i);
        let n = 0, seen = 0, lastTell = -1, grade = -1, fin = 0;
        while (!S.done && n++ < 120 * 120) { b(); S.step(); if (S.events.length < seen) seen = Math.max(0, seen - 100);
          while (seen < S.events.length) { const e = S.events[seen++]; if (e.type === 'tell') { if (lastTell >= 0 && e.rt - lastTell < 8) { gapSum += e.rt - lastTell; gapN++; } lastTell = e.rt; }   /* 予兆から次の予兆まで（実時間） */ else if (e.type === 'finish') { grade = e.grade; fin = e.dur; } else if (e.type === 'cut' && e.nagi) nagiCut++; else if (e.type === 'hit') hits++; } }
        const fr = (S.fights || [])[0]; if (fr && fr.won) { win++; dur += fin || fr.dur;   /* 秒＝戦いの始め（構え）→ 最後のとどめ（一閃）。倒れの残心は入れない */ if (grade === 2) g2++; } }
      rows[ei][bot] = { win: +(win / RUNS).toFixed(3), dur: win ? +(dur / win).toFixed(1) : null, g2: win ? +(g2 / win).toFixed(2) : null, nagiCut: +(nagiCut / RUNS).toFixed(2), hits: +(hits / RUNS).toFixed(2), tellGap: gapN ? +(gapSum / gapN).toFixed(2) : null }; });
    const ok = rows.filter((r) => r[bot].dur !== null), mean = (k, a) => +(a.reduce((x, r) => x + r[bot][k], 0) / Math.max(1, a.length)).toFixed(3);
    const plain = ok.filter((r) => !r.mod && !r.boss);
    sum[bot] = { win: mean('win', rows), winMax: Math.max(...rows.map((r) => r[bot].win)), dur: mean('dur', ok), durPlain: mean('dur', plain), g2: mean('g2', ok), gap: mean('tellGap', rows.filter((r) => r[bot].tellGap !== null && !r.mod && !r.boss)), loss: +(1 - mean('win', rows)).toFixed(3) };
  }
  res.stages[st] = { sum, rows };
  console.log(`\n== ステージ ${st}  ` + BOTS.map((b) => `${b}: 勝 ${(100 * sum[b].win).toFixed(1)}%（最大 ${(100 * sum[b].winMax).toFixed(0)}%）・秒 ${sum[b].dur}（型なし ${sum[b].durPlain}）・凪の格 ${(100 * sum[b].g2).toFixed(0)}%・予兆の間 ${sum[b].gap}`).join(' ｜ '));
  console.log('   戦い          型       ' + BOTS.map((b) => b.padEnd(24)).join(''));
  rows.forEach((r) => console.log(`   ${String(r.i + 1).padStart(2)} 組${String(r.set).padStart(2)}${r.foe > 1 || F[r.i].foes > 1 ? '-' + r.foe : '  '}${r.boss ? '*' : ' '} ${(r.mod || r.q).padEnd(8)} ` + BOTS.map((b) => `${(100 * r[b].win).toFixed(0).padStart(3)}% ${String(r[b].dur).padStart(5)}s g${String(r[b].g2).padStart(4)} ${String(r[b].tellGap).padStart(4)}`.padEnd(24)).join('')));
}
fs.writeFileSync(path.join(__dirname, '..', 'shots', 'duel_' + OUT + '.json'), JSON.stringify(res));
