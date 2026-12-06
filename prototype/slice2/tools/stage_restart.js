// 負けたら最初のセットへ戻る検査（headless。docs/78 §31）：?duel=2（2 戦目＝人物の置き場が最初と違う）から、受ける被害を極端に大きくして bot（runner＝守らない）に負けさせ、
//   戻り先の用意（暗転の中の prepare）→ 戦いの番号 0・風 0・エラー 0 を確かめる。node tools/stage_restart.js
const { open, launch } = require('./harness');
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'autostart&duel=2&bot=runner&seed=3&q=high&fresh');
  const log = []; let lastMode = '';
  for (let i = 0; i < 160; i++) {
    const r = await p.evaluate(async () => { const L = window.__slice, C = L.R.combat; if (!window.__k) { window.__k = 1; C.CFG.K.dmg = 60; L.R.wind.set(0.4, { instant: true }); } for (let k = 0; k < 30; k++) L.tick(1 / 60, k === 29);
      const S = C.sim(), el = document.querySelector('#ui .res'); if (L.R.state.phase === 'over' && el && el._go && L.R.time.real - L.R.ui._resAt > 0.8) el._go(); return { ei: S.ei, mode: S.mode, losses: S.losses, wind: +L.R.windLevel.toFixed(2), wipe: L.WIPE.st, ph: L.R.state.phase, enemy: L.enemy && L.enemy.role, rst: S.restarts || 0 }; });
    const key = r.ei + '/' + r.ph + '/' + r.wipe; if (key !== lastMode) { log.push(Object.assign({ i }, r)); lastMode = key; }
    if (r.rst > 0 && r.ph === 'duel') break;
  }
  console.log(JSON.stringify({ log, errs })); await b.close(); })();
