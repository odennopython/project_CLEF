// 終幕を最後まで流してタイトルへ戻る動きの確認（docs/78 §38）：ステージ5のタイトルで stage:clear を出し、advance（クリア画面に触れた後と同じ口）を呼ぶ → 終幕（約 15 秒）→ 読み直し → タイトル。
//   node tools/ending_run.js → shots/ending_run_{2,6,10,13}s.png と ending_run_title.png。終幕の間の最大の文字数（画面の文字は 0 のはず）と、読み直し後のステージ・保存を出す。
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => { const b = await launch();
  const init = `try { if (!sessionStorage.getItem('__e')) { sessionStorage.setItem('__e', '1'); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, st: {}, skills: { mawari: 1, kazenori: 1 }, shown: {}, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } })); } } catch (e) {}`;
  const { p, errs } = await open(b, 390, 844, 1, 'q=low&stage=5', { init });
  await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 30; i++) L.tick(1 / 60, i === 29); window.RIDE.bus.emit('stage:clear', { win: true }); window.RIDE.stages.advance({ stage: 5 }); });
  const t0 = Date.now(); let nav = false, maxText = 0; const shots = [2, 6, 10, 13]; let si = 0;
  p.on('framenavigated', (f) => { if (f === p.mainFrame()) nav = true; });
  while (!nav && Date.now() - t0 < 40000) { const s = (Date.now() - t0) / 1000;
    if (si < shots.length && s >= shots[si]) { await p.screenshot({ path: path.join(SLICE2, 'shots', `ending_run_${shots[si]}s.png`) }); si++; }
    try { const n = await p.evaluate(() => { let c = 0; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let nd; while ((nd = w.nextNode())) { const el = nd.parentElement; if (el && !/^(SCRIPT|STYLE|TITLE)$/.test(el.tagName) && nd.nodeValue.trim() && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none') c += nd.nodeValue.trim().length; } return c; }); maxText = Math.max(maxText, n); } catch (e) { /* 読み直し中 */ }
    await p.waitForTimeout(250); }
  const endSec = (Date.now() - t0) / 1000;
  await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 120000, polling: 500 }).catch(() => errs.push('timeout'));
  await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 60; i++) L.tick(1 / 60, i === 59); });
  await p.screenshot({ path: path.join(SLICE2, 'shots', 'ending_run_title.png') });
  const r = await p.evaluate(() => ({ stage: window.RIDE.stages.n, phase: window.RIDE.state.phase, url: location.search, cleared: Object.keys(window.RIDE.stages.progress.cleared).join(',') }));
  console.log(JSON.stringify({ endSec: +endSec.toFixed(1), navigated: nav, shotsTaken: si, maxVisibleTextChars: maxText, after: r, errs })); await b.close(); })();
