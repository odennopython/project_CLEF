// eb_pair.js（docs/161 §10、担当 EB）：同時に 2 人（?pair=1）の待ち手の予兆の頭から 0.1 秒ごとに全画面で撮る。eb_tell.js と同じ遊びの画（390×844）。
//   node tools/eb_pair.js <名前> [stage=4] [set=6]   その組から human bot で進め（群れを切る mob=0 は付けない）、最初の待ち手の予兆の頭から撮る。
//   出力：shots/arms/t_<名前>.jpg・_zoom.jpg・.json（コマごとの時刻 gt＝ゲームの時計（弾きのスローで遅れる）・rt＝実時間・slow＝スロー中、型・動き・句の数え）。帯の画の秒は rt で記す
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => {
  const [name, st = '4', set = '6', ph = '1', skip = '0'] = process.argv.slice(2);
  const b = await launch();
  const { p, errs } = await open(b, 390, 844, 2, `autostart&bot=human&seed=${process.env.SEED || 7}&q=high&fresh&noteach&stage=${st}&set=${set}&foe=1&pair=1${process.env.Q ? '&' + process.env.Q : ''}`);   /* mob=0 を付けない（群れを切ると待ち手が居ない＝前の撮りはこれで一度も起きなかった。docs/161 §13.4） */
  const OUT = path.join(SLICE2, 'shots', 'arms'); fs.mkdirSync(OUT, { recursive: true });
  let ok = false; for (let chunk = 0; chunk < 600 && !ok; chunk++) { if (chunk) await p.waitForTimeout(60);
    ok = await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 60; i++) { L.tick(1 / 60, i % 12 === 11); const S = L.R.combat.sim(); if (S && S.act2 && S.gt - S.act2.t0 < 0.03) return true; } return false; }); }
  if (!ok) { console.log(JSON.stringify({ name, err: 'no pair', errs })); await b.close(); return; }
  if (+skip > 0) await p.evaluate((sk) => { const L = window.__slice; for (let i = 0; i < Math.round(sk * 60); i++) L.tick(1 / 60, i % 6 === 5); }, +skip);
  const files = [], rows = [], n = +(process.env.N || 24);
  for (let k = 0; k < n; k++) {
    if (k > 0) await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 5; i++) L.tick(1 / 60, false); });
    const r = await p.evaluate(() => { const L = window.__slice; L.tick(1 / 60, true); const S = L.R.combat.sim(), a = S.action, e = L.enemyNow ? L.enemyNow() : L.R.enemy;
      return { gt: +S.gt.toFixed(3), rt: +S.rt.toFixed(3), slow: S.rt < (S.slowUntil || 0), ph: S.phase, mode: S.mode, pair: S.act2 ? S.act2.name + ':' + (S.act2.T - S.gt).toFixed(2) : '', glint: !!(S.act2 && S.act2.glinted), act: a ? a.name + (a.henka ? '(変化)' : '') + (a.held ? '(溜め)' : '') : '', res: a && a.resolved ? a.res : '', anim: e && e.animRaw, info: L.info ? [L.info.calls, L.info.tris] : null }; });
    rows.push(r); const f = path.join(OUT, `_t_${name}_${k}.png`); await p.screenshot({ path: f }); files.push(f);
    const c = await p.evaluate(() => { const L = window.__slice, T = L.THREE, e = L.enemyNow ? L.enemyNow() : L.R.enemy; const q = e.root.getWorldPosition(new T.Vector3()).add(new T.Vector3(0, 0.9, 0)).project(L.camera); return [(q.x * 0.5 + 0.5) * innerWidth, (0.5 - q.y * 0.5) * innerHeight]; });
    const W = 170, H = 220, x = Math.max(0, Math.min(390 - W, c[0] - W / 2)), y = Math.max(0, Math.min(844 - H, c[1] - H / 2)), fz = path.join(OUT, `_z_${name}_${k}.png`); await p.screenshot({ path: fz, clip: { x, y, width: W, height: H } }); (files.z = files.z || []).push(fz);
  }
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, `t_${name}.jpg`), ...files], { env: Object.assign({}, process.env, { COLS: '8', H: '560' }) });
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, `t_${name}_zoom.jpg`), ...files.z], { env: Object.assign({}, process.env, { COLS: '8', H: '440' }) });
  for (const f of files.concat(files.z)) fs.unlinkSync(f);
  fs.writeFileSync(path.join(OUT, `t_${name}.json`), JSON.stringify({ name, rows, errs }, null, 1));
  console.log(JSON.stringify({ name, errs: errs.length, err0: errs[0], maxInfo: rows.reduce((m, r) => (r.info ? [Math.max(m[0], r.info[0]), Math.max(m[1], r.info[1])] : m), [0, 0]) }));
  await b.close();
})();
