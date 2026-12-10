// K2（docs/125 §14 案 A）：S5 の初回クリア → 結果（行き先の列が無い）→ 触れる → 終幕 → 題字 → ホーム（主がエンドレス）を通しで確かめる。
//   node tools/k2_finale.js → shots/k2/finale_{result,run6,logo,home}.jpg と、各段の値（JSON）。
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
const OUT = path.join(SLICE2, 'shots', 'k2');
const PROG = JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1, 3: 1, 4: 1 }, st: {}, skills: { mawari: 1, kazenori: 1, kuzushi: 1 }, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } });
const META = JSON.stringify({ v: 1, lv: 26, xp: 20, total: 9000, tama: 1240, first: { 1: 1, 2: 1, 3: 1, 4: 1 }, ms: { 5: 1, 10: 1 }, ringBest: 0, bought: 0, tipStat: 1 });
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
(async () => { const b = await launch(), out = {};
  const init = `(() => { try { if (!sessionStorage.getItem('__k')) { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(PROG)}); localStorage.setItem('kazekiri.meta.v1', ${JSON.stringify(META)}); sessionStorage.setItem('__k', '1'); } } catch (e) {} })()`;
  const { p, errs } = await open(b, 390, 844, 2, 'q=low&stage=5&set=boss&autostart&seed=7&noteach', { init });
  await tick(p, 8); await tick(p, 200);
  for (let i = 0; i < 2; i++) { for (let k = 0; k < 40; k++) { const ok = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && S.devKill ? S.devKill() : false; }); if (ok) break; await tick(p, 15); } await tick(p, 240); }
  for (let i = 0; i < 40; i++) { if (await p.evaluate(() => window.RIDE.state.phase) === 'clear') break; await tick(p, 30); }
  for (let i = 0; i < 30; i++) { await tick(p, 30); await p.waitForTimeout(100); }
  out.result = await p.evaluate(() => ({ acts: !!document.querySelector('.mt-res .acts'), finale: !!document.querySelector('.mt-res.finale'), exitVisible: (() => { const e = document.querySelector('.kz-exit'); return !!(e && e.offsetParent); })(), saved5: !!JSON.parse(localStorage.getItem('kazekiri.progress.v1')).cleared[5] }));
  await p.screenshot({ path: path.join(OUT, 'finale_result.jpg'), type: 'jpeg', quality: 84 });
  let nav = false; p.on('framenavigated', (f) => { if (f === p.mainFrame()) nav = true; });
  const SH = p.shellPage;   // KZ_SHELL=1（docs/128 §9）：読み直しの代わりに殻が iframe を入れ替える。入れ替えが始まったら nav とみなす
  const shNav = async () => { if (SH && !nav) nav = await SH.evaluate(() => !!(window.KZShell && window.KZShell.busy)).catch(() => false); };
  await p.mouse.click(195, 500); for (let i = 0; i < 12; i++) { await tick(p, 10); await p.waitForTimeout(50); } out.endingOn = await p.evaluate(() => !!(window.RIDE.s5 && window.RIDE.s5.ending));
  // 終幕は rAF の実時間で進む（manual の tick とは別）
  const t0 = Date.now(); const shot = { 6: 'run6', 12.6: 'logo' }; const done = {};
  while (!nav && Date.now() - t0 < 45000) { const s = (Date.now() - t0) / 1000; for (const k of Object.keys(shot)) if (!done[k] && s >= +k) { done[k] = 1; try { await p.screenshot({ path: path.join(OUT, `finale_${shot[k]}.jpg`), type: 'jpeg', quality: 84 }); } catch (e) { /* 読み直し中 */ } }
    try { await tick(p, 4); } catch (e) { /* 読み直し中 */ } await shNav(); await p.waitForTimeout(150); }
  if (SH) for (let i = 0; i < 300; i++) { const ok = await SH.evaluate(() => !window.KZShell.busy).catch(() => false) && await p.evaluate(() => !!(window.__slice && window.__slice.ready)).catch(() => false); if (ok) break; await SH.waitForTimeout(1000); }
  out.navSec = +((Date.now() - t0) / 1000).toFixed(1); out.navigated = nav;
  await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 300000, polling: 1000 }).catch(() => errs.push('timeout'));
  await tick(p, 8); await p.waitForTimeout(1900); await tick(p, 1);
  out.home = await p.evaluate(() => ({ url: location.search, ring: window.RIDE.stages.ring, kind: window.RIDE.home.kind(), over: (document.querySelector('.kz-home .kz-over') || {}).textContent, primary: (document.querySelector('.kz-home .primary span') || {}).textContent }));
  await p.screenshot({ path: path.join(OUT, 'finale_home.jpg'), type: 'jpeg', quality: 84 });
  out.errs = errs; console.log(JSON.stringify(out)); await b.close(); })();
