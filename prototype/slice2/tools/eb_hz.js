// eb_hz.js（docs/161 §15.9、担当 EB）：道の上の物（S.hz）の画。物が出た時から、遊ぶ画面 1 枚（390×844）を一定の秒ごとに撮って並べる。
//   node tools/eb_hz.js <名前> [stage=4] [set=2] [type=fall|side|barrel]   途中開始の組を human bot で進め、その型の物が出たら撮る（教えの 1 回目でも撮る）。
//   BOT＝bot（既定 human）、KEY・FROM＝その時刻の FROM 秒から撮る。N＝コマの数（既定 8）、STEP＝コマの間の tick（既定 12＝0.2 秒）。出力：shots/arms/hz_<名前>.jpg・.json（コマごとの gt・物の時刻・主人公の x・つまずき）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
(async () => {
  const [name, st = '4', set = '2', type = 'fall'] = process.argv.slice(2);
  const b = await launch();
  const { p, errs } = await open(b, 390, 844, 2, `autostart&bot=${process.env.BOT || 'human'}&seed=${process.env.SEED || 7}&q=high&fresh&noteach&stage=${st}&set=${set}&hz=1&hk_hz=1,1,1${process.env.Q ? '&' + process.env.Q : ''}`);
  const OUT = path.join(SLICE2, 'shots', 'arms'); fs.mkdirSync(OUT, { recursive: true });
  let ok = false; for (let chunk = 0; chunk < 400 && !ok; chunk++) {
    ok = await p.evaluate(([ty, nt]) => { const L = window.__slice; for (let i = 0; i < 60; i++) { L.tick(1 / 60, i % 6 === 5); const S = L.R.combat.sim(); if (S && S.hz && S.hz.type === ty && S.gt - S.hz.t0 < 0.05 && !(nt && S.hz.teach)) return true; } return false; }, [type, !!process.env.NOTEACH]); }
  if (!ok) { console.log(JSON.stringify({ name, err: 'no hazard', errs })); await b.close(); return; }
  if (process.env.KEY) await p.evaluate(([key, from]) => { const L = window.__slice; for (let i = 0; i < 2000; i++) { const S = L.R.combat.sim(), H = S && S.hz; if (!H || H[key] == null || S.gt >= H[key] + from) break; L.tick(1 / 60, false); } }, [process.env.KEY, +(process.env.FROM || -0.3)]);   /* KEY＝tA|tB|tF（物の着く・倒れる時刻）、FROM 秒前から撮る */
  const files = [], rows = [], n = +(process.env.N || 8), step = +(process.env.STEP || 12);
  for (let k = 0; k < n; k++) {
    if (k > 0) await p.evaluate((st) => { const L = window.__slice; for (let i = 0; i < st; i++) L.tick(1 / 60, false); }, step);
    const r = await p.evaluate(() => { const L = window.__slice; L.tick(1 / 60, true); const S = L.R.combat.sim(), H = S.hz;
      return { gt: +S.gt.toFixed(2), rel: H ? +(S.gt - H.t0).toFixed(2) : null, type: H && H.type, x: +S.p.x.toFixed(2), stumble: S.gt < (S.stumbleUntil || 0), foeHit: !!(H && H.foeHit), mode: S.mode, info: L.info ? [L.info.calls, L.info.tris] : null }; });
    rows.push(r); const f = path.join(OUT, `_h_${name}_${k}.png`); await p.screenshot({ path: f }); files.push(f);
  }
  execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(OUT, `hz_${name}.jpg`), ...files], { env: Object.assign({}, process.env, { COLS: '4', H: '700' }) });
  for (const f of files) fs.unlinkSync(f);
  fs.writeFileSync(path.join(OUT, `hz_${name}.json`), JSON.stringify({ name, rows, errs }, null, 1));
  console.log(JSON.stringify({ name, errs: errs.length, err0: errs[0], maxInfo: rows.reduce((m, r) => (r.info ? [Math.max(m[0], r.info[0]), Math.max(m[1], r.info[1])] : m), [0, 0]), rows: rows.map((r) => [r.rel, r.x, r.stumble ? 'S' : '']) }));
  await b.close();
})();
