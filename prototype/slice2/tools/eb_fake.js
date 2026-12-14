// eb_fake.js（docs/161 §14、担当 EB）：偽の崩れ（?feint=1）の画。弾いた直後の崩れの頭から 0.1 秒ごとに撮る。feintp=1（必ず偽）と feintp=0（本物）を同じ種で撮って並べる。
//   node tools/eb_fake.js <名前> [stage=4] [set=2] [feintp=1]   途中開始の組を human bot で進め、弾いた直後の崩れの頭から撮る（偽の印は別の乱数なので、弾くまでは feintp に依らず同じ場面）。
//   STEP＝コマの間の tick 数（既定 5）、KEEP=1 でコマの png を残す（帯の作り直し用）。
//   出力：shots/arms/t_<名前>.jpg・_zoom.jpg・.json（コマごとの時刻 gt＝ゲームの時計（弾きのスローで遅れる）・rt＝実時間・slow＝スロー中、型・動き・句の数え）。帯の画の秒は rt で記す
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => {
  const [name, st = '4', set = '2', fp = '1'] = process.argv.slice(2);
  const b = await launch();
  const { p, errs } = await open(b, 390, 844, 2, `autostart&bot=human&seed=${process.env.SEED || 7}&q=high&fresh&noteach&mob=0&stage=${st}&set=${set}&foe=1&feint=1&feintp=${fp}${process.env.Q ? '&' + process.env.Q : ''}`);
  const OUT = path.join(SLICE2, 'shots', 'arms'); fs.mkdirSync(OUT, { recursive: true });
  let ok = false; for (let chunk = 0; chunk < 240 && !ok; chunk++) { if (chunk) await p.waitForTimeout(60);
    ok = await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 60; i++) { L.tick(1 / 60, i % 6 === 5); const S = L.R.combat.sim(); if (S && S.mode === 'staggered' && S.gt - S.modeStart < 0.02 && (S.lastResult === 'parry' || S.lastResult === 'perfect')) return true; } return false; }); }
  if (!ok) { console.log(JSON.stringify({ name, err: 'no gap', errs })); await b.close(); return; }
  const files = [], rows = [], n = +(process.env.N || 24);
  for (let k = 0; k < n; k++) {
    if (k > 0) await p.evaluate((STEP) => { const L = window.__slice; for (let i = 0; i < STEP; i++) L.tick(1 / 60, false); }, +(process.env.STEP || 5));
    const r = await p.evaluate(() => { const L = window.__slice; L.tick(1 / 60, true); const S = L.R.combat.sim(), a = S.action, e = L.enemyNow ? L.enemyNow() : L.R.enemy;
      return { gt: +S.gt.toFixed(3), rt: +S.rt.toFixed(3), slow: S.rt < (S.slowUntil || 0), ph: S.phase, mode: S.mode, fake: S.fakeUntil > S.gt, res: S.lastResult, act: a ? a.name + (a.henka ? '(変化)' : '') + (a.held ? '(溜め)' : '') : '', res: a && a.resolved ? a.res : '', anim: e && e.animRaw, info: L.info ? [L.info.calls, L.info.tris] : null }; });
    rows.push(r); const f = path.join(OUT, `_t_${name}_${k}.png`); await p.screenshot({ path: f }); files.push(f);
    const c = await p.evaluate(() => { const L = window.__slice, T = L.THREE, e = L.enemyNow ? L.enemyNow() : L.R.enemy; const q = e.root.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0.9, 0)).project(L.camera); return [(q.x * 0.5 + 0.5) * innerWidth, (0.5 - q.y * 0.5) * innerHeight]; });
    const W = 170, H = 220, x = Math.max(0, Math.min(390 - W, c[0] - W / 2)), y = Math.max(0, Math.min(844 - H, c[1] - H / 2)), fz = path.join(OUT, `_z_${name}_${k}.png`); await p.screenshot({ path: fz, clip: { x, y, width: W, height: H } }); (files.z = files.z || []).push(fz);
  }
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, `t_${name}.jpg`), ...files], { env: Object.assign({}, process.env, { COLS: '8', H: '560' }) });
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, `t_${name}_zoom.jpg`), ...files.z], { env: Object.assign({}, process.env, { COLS: '8', H: '440' }) });
  if (!process.env.KEEP) for (const f of files.concat(files.z)) fs.unlinkSync(f);
  fs.writeFileSync(path.join(OUT, `t_${name}.json`), JSON.stringify({ name, rows, errs }, null, 1));
  console.log(JSON.stringify({ name, errs: errs.length, err0: errs[0], maxInfo: rows.reduce((m, r) => (r.info ? [Math.max(m[0], r.info[0]), Math.max(m[1], r.info[1])] : m), [0, 0]) }));
  await b.close();
})();
