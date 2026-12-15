// eb_diff.js（担当 EB、docs/141）：難しさの測り。bot 3 段 × ステージ × 組の seed で、通しの割合・組ごとの負け・受けた被害・とどめまでの秒を出す。描画なし。
//   node -r ./tools/det_clock.js tools/eb_diff.js [stage=1] [runs=60] [mobseeds=7,11,13] [bots=novice:none,human:none,expert:all] [out=名前]
//   KZEQ=pow=…,lv=…,win=…,dmg=…,life=… で装備と Lv を差す（既定は無し＝無銘・Lv1）。
//   1 回の挑戦（restart なし、maxLoss 0）。最初のとどめの秒＝ステージの始めから最初の finish まで（模擬の秒。TEACH は S1 だけ）。bot の腕は仮定（人の値ではない）。
const fs = require('fs'), path = require('path');
const ST = +(process.argv[2] || 1), RUNS = +(process.argv[3] || 60), MSEEDS = (process.argv[4] || '7,11,13').split(',').map(Number),
  BOTS = (process.argv[5] || 'novice:none,human:none,expert:all').split(',').map((s) => s.split(':')), OUT = process.argv[6] || 'eb_diff';
const EQ = process.env.KZEQ ? Object.fromEntries(process.env.KZEQ.split(',').map((kv) => kv.split('=')).map(([k, v]) => [k, +v])) : null;   /* 強い装備（docs/161 §15）：KZEQ=pow=2.2,lv=1.6,win=1.15,life=1 → 刀の mods と Lv の stats を差す */
function load(ms) {
  for (const k of Object.keys(require.cache)) if (/js[\\/](stages|combat|foe_kata)\.js$/.test(k)) delete require.cache[k];
  global.window = { RIDE: { query: new URLSearchParams('stage=' + ST + '&fresh&seed=' + ms + (process.env.KZQ ? '&' + process.env.KZQ : '')), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} };
  if (EQ) { window.RIDE.swords = { mods: () => ({ pow: EQ.pow || 1, win: EQ.win || 1, par: 1, dmg: EQ.dmg || 1, lab: {}, heal: 0, tama: 0, life: EQ.life || 0 }) }; window.RIDE.meta = { stats: () => ({ life: EQ.lv || 1, guard: EQ.lv || 1 }) }; } global.location = { search: '' };
  require('../js/stages.js'); require('../js/combat.js'); return window.RIDE.combat;
}
const SK = { none: {}, all: { mawari: true, kazenori: true } }, out = { stage: ST, runs: RUNS, mseeds: MSEEDS, bots: {} };
for (const [bot, skn] of BOTS) {
  const key = bot + '/' + skn, A = out.bots[key] = { clear: 0, n: 0, tClear: 0, firstKill: [], dmgRun: 0, fights: {}, hits: 0, byCause: {}, lossBy: {}, fast: 0, off: 0, minVis: 9, fightT: [], hz: {}, stum: {} };
  for (const ms of MSEEDS) { const C = load(ms), F = C.FIGHTS;
    for (let i = 0; i < RUNS; i++) {
      const seed = ms * 1000 + i, S = C.makeSim({ seed, fast: true, seamless: true, flow: true, fights: F, teach: ST === 1, restart: false, maxLoss: 0, skills: SK[skn] }), b = C.makeBot(S, bot, seed * 31 + 1);
      let seen = 0, n = 0, fk = null, pP = 0, lastCause = '-'; const per = {};
      const cur = () => (per[S.ei] = per[S.ei] || { dmg: 0, hit: 0, tell: 0, ptell: 0 });
      while (!S.done && n++ < 120 * 3000) { b(); const pp = S.p.P; S.step(); if (S.p.P > pp) cur().dmg += S.p.P - pp;
        if (S.events.length < seen) seen = Math.max(0, seen - 100);
        while (seen < S.events.length) { const e = S.events[seen++]; if (e.type === 'finish' && fk === null) fk = e.rt; if (e.type === 'hazard') A.hz[e.hz] = (A.hz[e.hz] || 0) + 1; if (e.type === 'stumble') A.stum[e.why] = (A.stum[e.why] || 0) + 1; if (e.type === 'hit') { cur().hit++; A.hits++; const c = e.cause || '?'; A.byCause[c] = (A.byCause[c] || 0) + 1; lastCause = c; if (e.vis !== undefined) { const v = e.visRt !== undefined ? e.visRt : e.vis; A.minVis = Math.min(A.minVis, v); A.minVisG = Math.min(A.minVisG || 9, e.vis); if (v < 0.25) A.fast++; }   /* 実時間（スローの間は人の時間が長い）で数える。ゲームの時計の最短も残す */ if (e.seen === false) A.off++; } if (e.type === 'tell') cur().tell++; if (e.type === 'pairTell') cur().ptell++; } }
      A.n++; if (S.done && S.done.won) { A.clear++; A.tClear += S.rt; } else A.lossBy[lastCause] = (A.lossBy[lastCause] || 0) + 1; if (fk !== null) A.firstKill.push(fk);
      for (const f of S.fights || []) { const fd = F[f.ei], k = String(f.ei), q = A.fights[k] = A.fights[k] || { set: fd.set + 1, foe: fd.foe + 1, foes: fd.foes, id: fd.id, boss: !!fd.boss, mod: fd.mod ? fd.mod.type : '', reach: 0, win: 0, dur: 0, dmg: 0, hit: 0, flawless: 0, tell: 0, ptell: 0 };
        const p = per[f.ei] || { dmg: 0, hit: 0, tell: 0, ptell: 0 }; q.reach++; if (f.won) A.fightT.push(f.dur); q.dmg += p.dmg; q.hit += p.hit; q.tell += p.tell; q.ptell += p.ptell; if (!p.hit && !p.dmg) q.flawless++; if (f.won) { q.win++; q.dur += f.dur; } }
      for (const k in per) A.dmgRun += per[k].dmg; } }
  const fk = A.firstKill.slice().sort((a, b) => a - b);
  console.log(`S${ST} ${key.padEnd(12)} 通し ${(100 * A.clear / A.n).toFixed(1)}% (${A.n})  通した時 ${A.clear ? (A.tClear / A.clear).toFixed(0) : '-'}s  最初のとどめ 中央 ${fk.length ? fk[fk.length >> 1].toFixed(0) : '-'}s 9割 ${fk.length ? fk[Math.floor(fk.length * 0.9)].toFixed(0) : '-'}s`);
  { const ft = A.fightT.slice().sort((a, b) => a - b), lb = Object.entries(A.lossBy).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (100 * v / A.n).toFixed(1)).join('・'), bc = Object.entries(A.byCause).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v).join('・');
    console.log(`   理由 負け: ${lb || '-'}  斬られ ${A.hits}（${bc}）  物 ${Object.entries(A.hz).filter(([k, v]) => v).map(([k, v]) => k + ' ' + v).join('・') || '-'}  つまずき ${Object.entries(A.stum).map(([k, v]) => k + ' ' + v).join('・') || '-'}  0.25 秒未満 ${A.fast}  画の外 ${A.off}  最短の予兆 実時間 ${A.minVis.toFixed(2)}s（ゲームの時計 ${(A.minVisG || 9).toFixed(2)}s）  1 戦の秒 中央 ${ft.length ? ft[ft.length >> 1].toFixed(1) : '-'}`); }
  for (const k of Object.keys(A.fights).sort((a, b) => a - b)) { const q = A.fights[k];
    console.log(`   ${String(+k + 1).padStart(2)} 組${String(q.set).padStart(2)}${q.foes > 1 ? '-' + q.foe : '  '} ${(q.id + (q.boss ? '*' : '')).padEnd(10)} ${q.mod.padEnd(6)} 負け ${(100 * (1 - q.win / q.reach)).toFixed(1).padStart(5)}%  被害 ${(q.dmg / q.reach).toFixed(1).padStart(5)}  被弾 ${(q.hit / q.reach).toFixed(2)}  無傷 ${(100 * q.flawless / q.reach).toFixed(0).padStart(3)}%  秒 ${q.win ? (q.dur / q.win).toFixed(1) : '-'}  予兆 ${(q.tell / q.reach).toFixed(1)}+${(q.ptell / q.reach).toFixed(1)}  (${q.reach})`); }
}
fs.writeFileSync(path.join(__dirname, '..', 'shots', 'diff_' + OUT + '_s' + ST + '.json'), JSON.stringify(out));
