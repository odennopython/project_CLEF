// 通し試験（docs/115）：ステージを autostart から bot で通し、予算（描く回数 145・三角形 130k）を越えたコマを場面つきで書き出す。
//   node tools/qa_stage.js [stage=1] [seed=7]   環境変数 LIMIT（ゲーム秒の上限、既定 900）、QA_OUT（結果の置き場。既定 shots/）
//   stage_run.js と同じ進め方（1/60 秒ずつ、8 コマに 1 回描く。負けの画面は 1 秒で「もう一度」）。違い：越えたコマごとに t・戦いの番号・mode・phase・囲みの人数・暗転を残す。
//   詰まり：出来事（fightStart/fightEnd/defeat/victory）が進まない最長のゲーム秒（stallSec）。クリアに届かずに LIMIT に来たら end:null。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const CALLS = 145, TRIS = 130000;
(async () => { const b = await launch(); const stage = process.argv[2] || '1', seed = process.argv[3] || '7', LIMIT = +(process.env.LIMIT || 900);
  const { p, errs, loadMs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=${seed}&q=high&fresh&stage=${stage}${process.env.Q ? '&' + process.env.Q : ''}`);
  p.on('crash', () => errs.push('CRASH'));
  let t = 0, lastEv = 0, lastProg = 0, stallMax = 0, end = null, calls = 0, tris = 0, restarts = 0, fights = 0; const over = [], won = new Set();
  while (t < LIMIT) {
    const r = await p.evaluate((lastEv) => { const L = window.__slice, C = L.R.combat, out = [];
      for (let i = 0; i < 8; i++) { L.tick(1 / 60, i === 7); const S = C.sim(); if (S) { if (S.events.length < lastEv) lastEv = 0; while (lastEv < S.events.length) { const e = S.events[lastEv++]; if (['fightStart', 'fightEnd', 'defeat', 'victory'].includes(e.type)) out.push(e.type + ':' + (e.won ? 'won' : '') + ':' + e.ei + (e.restart ? ':restart' : '')); } } }
      const S = C.sim(), ui = L.R.state.phase, el = document.querySelector('#ui .res'); if (ui === 'over' && el && el._go && L.R.time.real - L.R.ui._resAt > 1.0) el._go();
      const mob = Object.values(L.enemies || {}).filter((c) => c && !c.disposed && c.root && c.root.visible).length;
      return { out, lastEv, info: L.info, phase: ui, ei: S ? S.ei : -1, mode: S && S.mode, rt: S ? +S.rt.toFixed(1) : 0, wipe: L.WIPE && L.WIPE.st, mob, two: !!L.mem().corpseAtlasMB, err: (document.getElementById('err') || {}).textContent || '' }; }, lastEv);
    lastEv = r.lastEv; t += 8 / 60;
    if (r.info) { calls = Math.max(calls, r.info.calls); tris = Math.max(tris, r.info.tris); if (r.info.calls > CALLS || r.info.tris > TRIS) over.push({ t: +t.toFixed(1), calls: r.info.calls, tris: r.info.tris, ei: r.ei, mode: r.mode, phase: r.phase, wipe: r.wipe, mob: r.mob, two: r.two }); }
    if (r.out.length) { stallMax = Math.max(stallMax, t - lastProg); lastProg = t; }
    for (const e of r.out) { if (/^fightEnd:won/.test(e)) won.add(e.split(':')[2]); if (e.includes(':restart')) restarts++; }
    if (r.err && !errs.includes('ERRBOX ' + r.err.slice(0, 200))) errs.push('ERRBOX ' + r.err.slice(0, 200));
    if (r.phase === 'clear') { end = { t: +t.toFixed(1), rt: r.rt }; break; }
  }
  stallMax = Math.max(stallMax, t - lastProg); fights = won.size;
  const out = { stage, seed, loadMs, end, t: +t.toFixed(1), fights, restarts, stallSec: +stallMax.toFixed(1), calls, tris, overN: over.length, over: over.slice(0, 40), pass: !!end && !errs.length && !over.length, errs: errs.slice(0, 12) };
  fs.writeFileSync(path.join(process.env.QA_OUT || path.join(SLICE2, 'shots'), `qa_stage_${stage}_${seed}.json`), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out)); await b.close(); })();
