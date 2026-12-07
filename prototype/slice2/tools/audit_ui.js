// 監査（docs/89）：画面の流れの要所を撮る。休止（右上）→ 設定 → 再開／横向き／負け（暗転・待ちの輪・やり直し）／戻るチェックポイント。
//   node tools/audit_ui.js → shots/audit/ui/*.jpg と ui.json
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const OUT = path.join(SLICE2, 'shots', 'audit', 'ui'); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'q=mid&seed=5&stage=1&set=6&cpnorm=1&nosave=1', { touch: true }); const out = {};
  const tick = (n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); const S = L.R.combat.sim(); return { phase: L.R.state.phase, paused: !!L.R.state.paused, wait: L.R.ui.waiting(), mode: S && S.mode, ei: S && S.ei, P: S && S.p.P }; }, n);
  const shot = (n) => p.screenshot({ path: path.join(OUT, n + '.jpg'), type: 'jpeg', quality: 75 });
  await tick(240); await shot('01_fight');
  // 休止のボタンの位置と大きさ
  out.pzb = await p.evaluate(() => { const e = document.querySelector('#ui .pzb'); const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, op: getComputedStyle(e).opacity }; });
  await p.touchscreen.tap(out.pzb.x + out.pzb.w / 2, out.pzb.y + out.pzb.h / 2); out.afterPause = await tick(3); await shot('02_pause');
  out.pauseItems = await p.evaluate(() => { const z = document.querySelector('#ui .pz'); return z ? Array.from(z.querySelectorAll('button,svg')).length : 0; });
  await p.touchscreen.tap(195, 300); out.afterResume = await tick(3);
  // 横向き
  await p.setViewportSize({ width: 844, height: 390 }); await tick(10); await shot('03_landscape'); out.landscape = await tick(1); await p.setViewportSize({ width: 390, height: 844 }); await tick(10);
  // 負け：体力を尽きさせる（次の被弾で倒れる）
  await p.evaluate(() => { const S = window.__slice.R.combat.sim(); S.p.P = 99.5; });
  let r; for (let i = 0; i < 400; i++) { r = await tick(4); if (r.wait === 'defeat') break; } out.defeatAt = r;
  for (const s of [0.3, 0.8, 1.5, 2.5]) { await tick(Math.round(s * 60) - (s > 0.3 ? 0 : 0)); await shot('04_defeat_' + s); }
  out.eiBefore = r.ei; await p.touchscreen.tap(195, 500); r = await tick(30); await shot('05_retry_0.5'); for (let i = 0; i < 6; i++) { r = await tick(30); } await shot('06_retry_3.5'); out.eiAfter = r.ei; out.after = r;
  out.errs = errs; fs.writeFileSync(path.join(OUT, 'ui.json'), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out)); await b.close();
})();
