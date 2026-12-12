// 風乗り（docs/147 §5）は遊びの中でどこで出せるか：描画なしで各ステージの戦いを bot で通し、斬れる間（のけぞり・崩れ・退き・返しの窓）ごとに
//   主人公と相手の距離、風乗りが出せたか（combat.js の kazeOk）、何の間か、bot が風乗りを出したかを数える。node tools/dj_kaze.js [runs=20] [bot=human] [stages=3,4,5]
const fs = require('fs'), path = require('path');
const RUNS = +(process.argv[2] || 20), BOT = process.argv[3] || 'human', STAGES = (process.argv[4] || '3,4,5').split(',').map(Number);
function load(stage) { for (const k of Object.keys(require.cache)) if (/js[\\/](stages|combat)\.js$/.test(k)) delete require.cache[k];
  global.window = { RIDE: { query: new URLSearchParams('stage=' + stage + '&fresh'), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
  require('../js/stages.js'); require('../js/combat.js'); return window.RIDE.combat; }
const out = { runs: RUNS, bot: BOT, stages: {} };
for (const st of STAGES) { const C = load(st), F = C.FIGHTS, K = C.CFG || {};
  const acc = { windows: 0, kazeWin: 0, openSec: 0, kazeSec: 0, byMode: {}, dMax: [], kazeUsed: 0, cuts: 0, fights: 0 };
  F.forEach((f, ei) => { for (let i = 0; i < RUNS; i++) {
    const S = C.makeSim({ seed: 7000 + i, fast: true, seamless: true, flow: true, fights: F, start: ei, single: true, restart: false, maxLoss: 0, skills: { mawari: true, kazenori: true, kuzushi: true, iaigiri: true }, teach: false }), b = C.makeBot(S, BOT, 31 + i);
    let n = 0, seen = 0, w = null; acc.fights++;
    while (!S.done && n++ < 120 * 150) { b(); S.step();
      const cw = S.gt < S.counterUntil, open = !['broken', 'falling', 'victory', 'defeat', 'intro', 'arrive'].includes(S.mode) && (cw || S.mode === 'staggered' || S.mode === 'open' || S.mode === 'retreat'), d = S.dirPE().d, ok = !!S.kazeOk();
      if (open) { if (!w) w = { dMax: 0, ok: false, mode: S.mode + (cw && S.counterKind ? ':' + S.counterKind : '') }; w.dMax = Math.max(w.dMax, d); w.ok = w.ok || ok; acc.openSec += 1 / 120; if (ok) acc.kazeSec += 1 / 120; }
      else if (w) { acc.windows++; if (w.ok) acc.kazeWin++; acc.dMax.push(+w.dMax.toFixed(1)); const m = acc.byMode[w.mode] || (acc.byMode[w.mode] = { n: 0, ok: 0 }); m.n++; if (w.ok) m.ok++; w = null; }
      if (S.events.length < seen) seen = Math.max(0, seen - 100); while (seen < S.events.length) { const e = S.events[seen++]; if (e.type === 'kazenori') acc.kazeUsed++; else if (e.type === 'cut') acc.cuts++; } } } });
  const hist = {}; for (const d of acc.dMax) { const k = d < 3 ? '<3' : d < 4.2 ? '3-4.2' : d < 6 ? '4.2-6' : d < 9 ? '6-9' : '9+'; hist[k] = (hist[k] || 0) + 1; }
  out.stages[st] = { fights: acc.fights, windows: acc.windows, kazeWindows: acc.kazeWin, kazeWinPct: +(100 * acc.kazeWin / Math.max(1, acc.windows)).toFixed(1), openSec: +acc.openSec.toFixed(0), kazeSec: +acc.kazeSec.toFixed(1), kazeUsed: acc.kazeUsed, cuts: acc.cuts, dMaxHist: hist, byMode: acc.byMode };
  console.log(st, JSON.stringify(out.stages[st])); }
fs.writeFileSync(path.join(process.env.QA_OUT || path.join(__dirname, '..', 'shots'), 'dj_kaze.json'), JSON.stringify(out, null, 1));
