// 囲み（多対一、docs/100 §2）の模擬の測り（描画なし）。ステージを bot が 1 回の挑戦（負けたら終わり）で通し、人数の組み合わせは挑戦ごとに seed で変える。
//   node tools/mob_bot.js [runs=300] [bots=human,novice] [stages=1,2,3,4,5] [modes=0,rand]   modes：0＝旧（表の人数・順番に 1 人ずつ）、rand＝ランダム 1〜3、1|2|3＝人数を固定
//   出力：通し率、セットの人数ごとの「そのセットで負けた割合」、番の交代・虚の数、画の外で予兆を待った回数（viewHeld）・待ちの上限で打った回数（viewForce）、待ち手が画の外に居たコマの割合（模擬の見積り）。
//   「対象のセット」：mob=3 で 3 人になるセット（序盤 2 セット・型の区間・追走を除く）。そのセットだけの負けた割合と長さ（戦いの秒の和）を、mob=1・2・3 で同じセットどうし比べる。
//   bot の腕は仮定（人を測った値ではない）。画に入るかは操作のカメラの向きからの見積り（combat.js の inView。本物のカメラは present.js が S.viewFn で渡す）。
const RUNS = +(process.argv[2] || 300), BOTS = (process.argv[3] || 'human,novice').split(','), STAGES = (process.argv[4] || '1,2,3,4,5').split(',').map(Number), MODES = (process.argv[5] || '0,rand').split(',');
function load(stage, mob) {
  for (const k of Object.keys(require.cache)) if (/js[\\/](stages|combat)\.js$/.test(k)) delete require.cache[k];
  global.window = { RIDE: { query: new URLSearchParams('stage=' + stage + '&fresh&mob=' + mob + (process.env.MOBHP !== undefined ? '&mobhp=' + process.env.MOBHP : '')), bus: { emit() {}, on() {} }, state: { hero: {} }, time: {}, combat: {} }, addEventListener() {} }; global.location = { search: '' };
  require('../js/stages.js'); require('../js/combat.js'); return window.RIDE;
}
const pct = (x) => (100 * x).toFixed(1) + '%';
for (const st of STAGES) for (const mode of MODES) {
  const RR = load(st, mode), C = RR.combat, def = RR.stages.current, elig = new Set(C.stageFights(def, { seed: 1, mob: '3' }).filter((f) => f.foes === 3).map((f) => f.set));   // 囲みの対象のセット（同じセットを人数ごとに比べる）
  for (const bot of BOTS) {
    let eN = 0, eL = 0, eT = 0, clear = 0, swaps = 0, feints = 0, held = 0, force = 0, off = 0, frames = 0, tClear = 0; const byK = { 1: [0, 0], 2: [0, 0], 3: [0, 0] }, nK = { 1: 0, 2: 0, 3: 0 };
    for (let i = 0; i < RUNS; i++) {
      const F = C.stageFights(def, { seed: 1000 + i, mob: mode }), S = C.makeSim({ seed: 7000 + i, fast: true, seamless: true, flow: true, fights: F, teach: st === 1, restart: false, maxLoss: 0, skills: {} }), b = C.makeBot(S, bot, i * 31 + 1);
      let n = 0, lastG = null; const lim = 120 * 3000;
      while (!S.done && n++ < lim) { b(); S.step(); if (S.G && S.G !== lastG) { if (lastG) { const g = lastG.stat; swaps += g.swaps; feints += g.feints; held += g.viewHeld; force += g.viewForce; off += g.offFrame; frames += g.frames; } lastG = S.G; } }
      if (lastG) { const g = lastG.stat; swaps += g.swaps; feints += g.feints; held += g.viewHeld; force += g.viewForce; off += g.offFrame; frames += g.frames; }
      if (S.done && S.done.won) { clear++; tClear += S.rt; }
      const sets = {}; for (const f of S.fights || []) { const k = F[f.ei].foes; (sets[f.set] = sets[f.set] || { k, lost: false }); if (!f.won) sets[f.set].lost = true; }
      for (const f of S.fights || []) if (elig.has(f.set)) eT += f.dur;
      for (const [si, s] of Object.entries(sets)) { if (+si >= def.sets.length) continue; if (elig.has(+si)) { eN++; if (s.lost) eL++; } byK[s.k] = byK[s.k] || [0, 0]; byK[s.k][0]++; if (s.lost) byK[s.k][1]++; }
      for (const f of F) if (f.foe === 0 && !f.boss) nK[f.foes] = (nK[f.foes] || 0) + 1;
    }
    const tot = Object.values(nK).reduce((a, b) => a + b, 0);
    console.log(`S${st} mob=${mode.padEnd(4)} ${bot.padEnd(7)} 通し ${pct(clear / RUNS).padStart(6)}  通した時 ${(tClear / Math.max(1, clear)).toFixed(0)}s  人数の割合 ${[1, 2, 3].map((k) => k + '人 ' + pct((nK[k] || 0) / tot)).join(' ')}  セットの負け ${[1, 2, 3].map((k) => k + '人 ' + (byK[k] && byK[k][0] ? pct(byK[k][1] / byK[k][0]) + '(' + byK[k][0] + ')' : '-')).join(' ')}  交代 ${swaps} 虚 ${feints} 画の外で待つ ${held} 上限で打つ ${force} 待ち手が画の外 ${frames ? pct(off / frames) : '-'}  対象のセット（${elig.size}）の負け ${eN ? pct(eL / eN) : '-'}(${eN}) 長さ ${eN ? (eT / eN).toFixed(1) : '-'}s`);
  }
}
