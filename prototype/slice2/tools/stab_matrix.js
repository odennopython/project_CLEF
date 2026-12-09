// 止まり・例外の網（docs/102）：組み合わせ（ステージ・seed・?mob・?feel・bot）ごとに、1/60 秒ずつ進めてクリアまで流し、「進まない」と例外を数える。
//   node tools/stab_matrix.js '[{"stage":1,"seed":7,"mob":"","feel":"","bot":"human"}, …]'   または  node tools/stab_matrix.js preset名（feel・mob・seed・bots・all）
//   環境変数 DRAW（何コマに 1 回描くか、既定 8。網を速く回す時は 32）・LIMIT（1 回のゲーム秒の上限、既定 700）・Q（画質、既定 low）・OUT（結果の JSON）・STALL（進まないと見なすゲーム秒、既定 25）
//   進まない＝遊びの中（phase が intro／duel）で、模擬の出来事（S.events）も戦いの番号も mode も変わらないまま STALL 秒。負けの画面（over）は触れて戻る（1 秒後）。
//   例外＝L.tick が投げた（本物のループなら try/catch に呑まれて画が固まる）・pageerror・console error/warning。
const { open, launch } = require('./harness'), fs = require('fs');
const PRE = {
  feel: [0, 1, 2, 3, 4].map((f) => ({ stage: 1, seed: 7, feel: String(f) })),
  mob: ['0', '1', '2', '3', ''].map((m) => ({ stage: 4, seed: 11, mob: m })),
  seed: [3, 19, 101, 777].map((s, i) => ({ stage: 1 + (i % 5), seed: s })),
  bots: ['masher', 'mash4', 'novice', 'expert', 'runner'].map((b, i) => ({ stage: [1, 2, 3, 5, 4][i], seed: 5 + i, bot: b })),
  stages: [1, 2, 3, 4, 5].map((s) => ({ stage: s, seed: 7 })),
};
PRE.all = [].concat(PRE.stages, PRE.feel, PRE.mob, PRE.seed, PRE.bots);
(async () => {
  const a = process.argv[2] || 'stages', list = PRE[a] || JSON.parse(a), LIMIT = +(process.env.LIMIT || 700), STALL = +(process.env.STALL || 25), DW = +(process.env.DRAW || 8), Qq = process.env.Q || 'low';
  const b = await launch(), res = [];
  for (const c of list) {
    const bot = c.bot || 'human', q = `autostart&fresh&q=${Qq}&stage=${c.stage}&seed=${c.seed || 7}` + (bot !== 'idle' ? '&bot=' + bot : '') + (c.mob != null && c.mob !== '' ? '&mob=' + c.mob : '') + (c.feel != null && c.feel !== '' ? '&feel=' + c.feel : '') + (c.x || '');
    const t0 = Date.now(); let p, errs;
    try { ({ p, errs } = await open(b, 390, 844, 1, q)); } catch (e) { res.push({ c, q, openErr: String(e.message).slice(0, 200) }); continue; }
    let t = 0, lastEv = 0, sig = '', sigT = 0, fights = 0, losses = 0, stalls = [], tickErrs = [], end = null, maxStill = 0, calls = 0, tris = 0, modes = {};
    while (t < LIMIT) {
      let r;
      try {
        r = await p.evaluate(([lastEv, DW]) => { const L = window.__slice, R = L.R, C = R.combat; let f = 0, err = null, n = 0;
          for (let i = 0; i < DW; i++) { try { L.tick(1 / 60, i === DW - 1); } catch (e) { err = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); } const S = C.sim(); if (S) { if (S.events.length < lastEv) lastEv = 0; while (lastEv < S.events.length) { if (S.events[lastEv++].type === 'fightEnd') f++; n++; } } }
          const S = C.sim(), ph = R.state.phase, el = document.querySelector('#ui .res');
          let went = false; if ((ph === 'over') && el && el._go && R.time.real - R.ui._resAt > 1.0) { el._go(); went = true; }
          if (ph === 'over' && !el && R.ui.waiting && R.ui.waiting() === 'defeat') { R.ui.go(); went = true; }
          return { f, n, lastEv, ph, ei: S ? S.ei : -1, mode: S ? S.mode : '', losses: S ? S.losses : 0, err, went, info: L.info, real: +R.time.real.toFixed(2) }; }, [lastEv, DW]);
      } catch (e) { tickErrs.push('EVAL ' + String(e.message).slice(0, 200)); break; }
      lastEv = r.lastEv; t += DW / 60; if (process.env.PROG && Math.floor(t / 60) !== Math.floor((t - DW / 60) / 60)) console.error('  …', c.stage, t.toFixed(0) + 's', r.ph, r.ei, r.mode); fights += r.f; losses = Math.max(losses, r.losses); modes[r.mode] = (modes[r.mode] || 0) + 1;
      if (r.info) { calls = Math.max(calls, r.info.calls); tris = Math.max(tris, r.info.tris); }
      if (r.err && tickErrs.length < 5) tickErrs.push(`${t.toFixed(1)}s ${r.err}`);
      const s = `${r.ph}|${r.ei}|${r.mode}`; if (s !== sig || r.n > 0 || r.went) { sig = s; sigT = t; }
      const still = t - sigT; maxStill = Math.max(maxStill, (r.ph === 'duel' || r.ph === 'intro') ? still : 0);
      if ((r.ph === 'duel' || r.ph === 'intro') && still > STALL) { stalls.push({ at: +t.toFixed(1), sig: s }); sigT = t; if (stalls.length > 3) break; }
      if (r.ph === 'clear') { end = { t: +t.toFixed(1), losses: r.losses }; break; }
    }
    const o = { c, q: q.replace('autostart&fresh&', ''), end, gameSec: +t.toFixed(0), wallSec: Math.round((Date.now() - t0) / 1000), fights, losses, calls, tris, maxStillSec: +maxStill.toFixed(1), stalls, tickErrs, errs: errs.slice(0, 6), tickErr: await p.evaluate(() => window.__slice.tickErr || 0).catch(() => 'x') };
    console.log(JSON.stringify(o)); res.push(o); await p.close();
  }
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(res, null, 1));
  const bad = res.filter((o) => o.openErr || !o.end || o.stalls.length || o.tickErrs.length || o.errs.length);
  console.log('total', res.length, 'bad', bad.length, JSON.stringify(bad.map((o) => o.q)));
  await b.close();
})();
