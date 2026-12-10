// P3（docs/129 §10）：画面の出入りと押した時の反応を、時刻を追って撮る。node tools/p3_motion.js <印>   QX=ui3=0 で前
//   場面：home_in（ホームの字が入る：0・150・300・500・900ms）、press（主のボタンを押した間と離した後）、sheet（設定を開く：0・100・250・450・800ms）
//   置き場は shots/p3/motion/<印>_<場面>_<n>.jpg。css の動きは実時間なので、waitForTimeout で待つ（ゲームの時計は進めない）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const TAG = process.argv[2] || 'p3a', OUT = path.join(SLICE2, 'shots', 'p3', 'motion'); fs.mkdirSync(OUT, { recursive: true });
const ST = { 'kazekiri.progress.v1': JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1 }, st: { 3: { tries: 2, clears: 0, deaths: 2, maxSet: 7, bestSec: 0 } }, skills: { mawari: 1, kazenori: 1 }, shown: { cut: 1, djmawari: 1, djkazenori: 1, entswords: 1, entforge: 1, entdojo: 1, entstage: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } }), 'kazekiri.meta.v1': JSON.stringify({ v: 1, lv: 12, xp: 230, total: 4200, tama: 1240, first: { 1: 1, 2: 1 }, ms: { 5: 1, 10: 1 }, ringBest: 0, bought: 0, tipStat: 1 }) };
const tick = (p, k) => p.evaluate((k) => { const L = window.__slice; for (let i = 0; i < k; i++) L.tick(1 / 60, i === k - 1); }, k);
const shot = (p, n) => p.screenshot({ path: path.join(OUT, `${TAG}_${n}.jpg`), type: 'jpeg', quality: 80 });
(async () => { const b = await launch();
  const init = `(() => { try { if (!sessionStorage.getItem('__k')) { localStorage.clear(); const o = ${JSON.stringify(ST)}; for (const k in o) localStorage.setItem(k, o[k]); sessionStorage.setItem('__k', '1'); } } catch (e) {} })()`;
  const { p, errs } = await open(b, 390, 844, 1, 'q=low' + (process.env.QX ? '&' + process.env.QX : ''), { init });
  await tick(p, 8);
  // ホームを出し直して、字が入る所を撮る
  await p.evaluate(() => { const L = document.querySelector('.kz-home'); if (L) { L.classList.remove('in'); void L.offsetWidth; L.classList.add('in'); } });
  let t0 = Date.now(); for (const ms of [0, 150, 300, 500, 900]) { const w = ms - (Date.now() - t0); if (w > 0) await p.waitForTimeout(w); await shot(p, 'home_in_' + ms); }
  await p.waitForTimeout(800);
  // 押した時：主のボタンに pointerdown（離さない）→ 撮る → pointerup の後
  await p.evaluate(() => { const b = document.querySelector('.kz-home .primary'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  await p.waitForTimeout(140); await shot(p, 'press_down');
  await p.evaluate(() => { const b = document.querySelector('.kz-home .primary'); b.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true })); b.dispatchEvent(new PointerEvent('pointerleave', { bubbles: true })); b.classList.remove('down'); });
  await p.waitForTimeout(200); await shot(p, 'press_up');
  // 設定を開く
  await p.evaluate(() => { const b = document.querySelector('.kz-home .cfg'); b.click(); });
  t0 = Date.now(); for (const ms of [0, 100, 250, 450, 800]) { const w = ms - (Date.now() - t0); if (w > 0) await p.waitForTimeout(w); await shot(p, 'sheet_' + ms); }
  console.log('motion errs=' + errs.length, errs.slice(0, 2).join(' / ')); await b.close(); })();
