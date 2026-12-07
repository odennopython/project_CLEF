// 監査（docs/89）：遊びの様相を模擬で数える。ステージごと（human bot・技は実際の解放どおり）に、戦いの長さ・予兆の数と間隔・技の種類・入力の種類の内訳。
//   node tools/audit_modal.js [runs=60] [bot=human]  → shots/audit/modal.json
const path = require('path'), fs = require('fs'); const N = +(process.argv[2] || 60), BOT = process.argv[3] || 'human'; const out = {};
for (const st of [1, 2, 3, 4, 5]) {
  for (const k of Object.keys(require.cache)) if (/js[\\/](stages|combat)\.js$/.test(k)) delete require.cache[k];
  global.window = { RIDE: { query: new URLSearchParams('stage=' + st + '&fresh'), bus: { emit() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
  require('../js/stages.js'); require('../js/combat.js');
  const C = window.RIDE.combat, F = C.FIGHTS, skills = st === 1 ? {} : st === 2 ? { mawari: true } : { mawari: true, kazenori: true };
  const names = {}, inputs = {}, gaps = [], perFight = [], dist = { close: 0, near: 0, mid: 0, far: 0 }; let fights = 0, tells = 0, time = 0;
  for (let i = 0; i < N; i++) {
    const S = C.makeSim({ seed: 300 + st * 7 + i, fast: true, seamless: true, flow: true, fights: F, teach: false, restart: true, maxLoss: 30, skills }), b = C.makeBot(S, BOT, 11 + i); let n = 0, seen = 0, lastTell = null, f0 = 0, ft = 0;
    while (!S.done && n++ < 120 * 4000) { b(); S.step(); if (n % 12 === 0) { const d = S.dirPE().d; dist[d < 2.2 ? 'close' : d < 3.4 ? 'near' : d < 5.6 ? 'mid' : 'far']++; }
      while (seen < S.events.length) { const e = S.events[seen++]; if (e.type === 'tell') { names[e.name] = (names[e.name] || 0) + 1; tells++; ft++; if (lastTell !== null) gaps.push(e.rt - lastTell); lastTell = e.rt; }
        if (['touch', 'swing', 'dodgeStart', 'backStart', 'mawari', 'kazenori'].includes(e.type)) { const k = e.type === 'swing' ? 'swing:' + (e.kind || 'slash') : e.type; inputs[k] = (inputs[k] || 0) + 1; }
        if (e.type === 'fightStart') { f0 = e.rt; ft = 0; lastTell = null; } if (e.type === 'fightEnd') { fights++; perFight.push({ dur: e.rt - f0, tells: ft }); } }
      if (S.events.length > 300) { S.events.splice(0, seen); seen = 0; } }
    time += S.rt;
  }
  const med = (a) => { const s = a.slice().sort((x, y) => x - y); return +s[s.length >> 1].toFixed(2); }, p = (a, q) => { const s = a.slice().sort((x, y) => x - y); return +s[Math.floor(s.length * q)].toFixed(2); };
  const dt = Object.values(dist).reduce((a, b) => a + b, 0); for (const k in dist) dist[k] = +(dist[k] / dt).toFixed(3);
  out[st] = { fightsPerRun: +(fights / N).toFixed(1), minPerRun: +(time / N / 60).toFixed(1), tellsPerFight: +(tells / fights).toFixed(2), tellGap: { p10: p(gaps, 0.1), med: med(gaps), p90: p(gaps, 0.9) }, fightDur: { med: med(perFight.map((x) => x.dur)), p90: p(perFight.map((x) => x.dur), 0.9) }, moves: names, inputs: Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, +(v / fights).toFixed(2)])), dist };
  console.log('ステージ' + st, JSON.stringify(out[st]));
}
fs.mkdirSync(path.join(__dirname, '..', 'shots', 'audit'), { recursive: true }); fs.writeFileSync(path.join(__dirname, '..', 'shots', 'audit', 'modal_' + BOT + '.json'), JSON.stringify(out, null, 1));
