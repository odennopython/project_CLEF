// 解放の技（回り斬り・風乗り）を撮る（docs/78 §34）。node tools/skills_shot.js [mawari|kaze|mikiri|teach|unlock]
//   bot（human）で差が開くのを待ち、その瞬間に bot を止めて技の入力を入れ、数コマおきに 8 枚撮る。出力：shots/skill_<名>_<n>.png と、使った後の数（被害・体幹・位置）の JSON。
//   teach＝教えの止め（指の形が出る）、unlock＝ステージ1クリアの演出（光と輪）。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => { const b = await launch(), what = process.argv[2] || 'mawari';
  const q = what === 'teach' ? 'stage=1&fresh&skills=mawari,kazenori&autostart&bot=&seed=11&q=high&noflow=0' : 'autostart&bot=human&seed=7&q=high&stage=1&fresh&skills=mawari,kazenori&noteach';
  const { p, errs } = await open(b, 390, 844, 1, q); const out = { what };
  if (what === 'unlock') {
    await p.evaluate(() => { const R = window.RIDE; R.stages.progress.cleared = {}; });
    await p.evaluate(() => { const L = window.__slice, R = L.R; R.combat.bot(false); R.ui.result({ win: true, unlock: 'mawari' }, { onNext() {}, onRetry() {} }); for (let i = 0; i < 60 * 1.2; i++) L.tick(1 / 60, false); });
    for (let k = 0; k < 4; k++) { await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 48; i++) L.tick(1 / 60, i === 47); }); await p.screenshot({ path: path.join(SLICE2, 'shots', `skill_unlock_${k}.png`) }); }
    console.log('errs', errs.length, errs.slice(0, 3)); await b.close(); return;
  }
  if (what === 'teach') {   // 教えの止め：bot で差が開くのを待つと、時間が止まって指の形が出る（回り斬り＝左右へ）。止まったまま 0.5 秒ごとに 3 枚撮る
    const q = 'autostart&seed=11&q=high&stage=1&fresh&skills=mawari,kazenori&noteach'; await p.close(); const { p: p2, errs: e2 } = await open(b, 390, 844, 1, q);
    const r = await p2.evaluate(() => { const L = window.__slice, C = L.R.combat; C.bot(true, 'human'); const L0 = C.live; let n = 0; while (n++ < 60 * 300) { L.tick(1 / 60, false); if (L.R.state.hold === 'mawari' || L.R.state.hold === 'kaze') { const h = L.R.state.hold; C.bot(false); return { n, hold: h }; } } return null; });
    out.hold = r; if (r) for (let k = 0; k < 3; k++) { await p2.evaluate(() => { const L = window.__slice; for (let i = 0; i < 40; i++) L.tick(1 / 60, i === 39); }); await p2.screenshot({ path: path.join(SLICE2, 'shots', `skill_teach_${k}.png`) }); }
    out.errs = e2.slice(0, 3); console.log(JSON.stringify(out)); await b.close(); return; }
  const found = await p.evaluate(([what]) => { const L = window.__slice, C = L.R.combat; let n = 0;
    while (n++ < 60 * 400) { L.tick(1 / 60, false); const S = C.sim(); if (!S) continue;
      if (what === 'mikiri' ? (S.mode !== 'intro' && S.gt < S.counterUntil - 0.5 && S.counterKind === 'mikiri') : (S.mode === 'staggered' && S.gapLeft() > 0.7 && S.dirPE().d < 3.2 && S.mode !== 'arrive')) { C.bot(false); return { n, d: S.dirPE().d, mode: S.mode }; } }
    return null; }, [what]); out.found = found;
  if (!found) { console.log('見つからず', errs.slice(0, 2)); await b.close(); return; }
  const info = await p.evaluate(([what]) => { const L = window.__slice, C = L.R.combat, S = C.sim(); const B0 = S.e.B, P0 = { x: S.p.x, z: S.p.z }, E0 = { x: S.e.x, z: S.e.z };
    if (what === 'kaze') { S.e.z += 3.2; S.e.tw = null; }
    C.input('flick', what === 'mawari' ? 'R' : 'U'); return { B0, P0, E0, d: S.dirPE().d, pa: S.pa && S.pa.kind }; }, [what]); out.start = info;
  for (let k = 0; k < 8; k++) { await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 9; i++) L.tick(1 / 60, i === 8); }); await p.screenshot({ path: path.join(SLICE2, 'shots', `skill_${what}_${k}.png`) });
    out['f' + k] = await p.evaluate(() => { const S = window.__slice.R.combat.sim(); return { pa: S.pa && S.pa.kind, B: +S.e.B.toFixed(1), d: +S.dirPE().d.toFixed(2), bearing: +S.bearing().toFixed(0), px: +S.p.x.toFixed(2), pz: +S.p.z.toFixed(2), mode: S.mode, scale: +S.scale.toFixed(2) }; }); }
  out.errs = errs.slice(0, 4); fs.writeFileSync(path.join(SLICE2, 'shots', `skill_${what}.json`), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out)); await b.close(); })();
