// P4（docs/130）：ステージの地図を撮る。node tools/p4_map.js <印> [保存の型]   QX=ui4=0 で前の一覧
//   保存の型：mid（1・2 クリア、3 の 7 戦目。既定）・fresh（何もしていない）・all（全部クリア、エンドレス開き）
//   撮る物：<印>_map_<型>.jpg（開いた所）、<印>_map_<型>_top.jpg（一番上まで巻いた所）、mid だけ帯を選んだ時の動き <印>_map_pick_<ms>.jpg（ステージ 2 に触れて 0〜700ms）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const TAG = process.argv[2] || 'p4a', KIND = process.argv[3] || 'mid', OUT = path.join(SLICE2, 'shots', 'p4'); fs.mkdirSync(OUT, { recursive: true });
const P = (o) => JSON.stringify(Object.assign({ v: 1, cleared: {}, st: {}, skills: {}, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } }, o));
const SAVES = { mid: P({ cleared: { 1: 1, 2: 1 }, st: { 1: { tries: 3, clears: 1, deaths: 2, maxSet: 11, bestSec: 201 }, 2: { tries: 2, clears: 1, deaths: 1, maxSet: 11, bestSec: 240 }, 3: { tries: 2, clears: 0, deaths: 2, maxSet: 7, bestSec: 0 } } }),
  fresh: P({ st: { 1: { tries: 1, clears: 0, deaths: 1, maxSet: 3, bestSec: 0 } } }),
  all: P({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, st: { 1: { maxSet: 11, bestSec: 201, clears: 1, tries: 2 }, 2: { maxSet: 11, bestSec: 240, clears: 1, tries: 2 }, 3: { maxSet: 11, bestSec: 262, clears: 1, tries: 3 }, 4: { maxSet: 11, bestSec: 300, clears: 1, tries: 4 }, 5: { maxSet: 11, bestSec: 330, clears: 1, tries: 5 } }, ring: { best: 7, fights: 30, tries: 3, deaths: 3 } }) };
const tick = (p, k) => p.evaluate((k) => { const L = window.__slice; for (let i = 0; i < k; i++) L.tick(1 / 60, i === k - 1); }, k);
const shot = (p, n) => p.screenshot({ path: path.join(OUT, `${TAG}_${n}.jpg`), type: 'jpeg', quality: 84 });
(async () => { const b = await launch();
  const init = `(() => { try { if (!sessionStorage.getItem('__k')) { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(SAVES[KIND])}); localStorage.setItem('kazekiri.meta.v1', JSON.stringify({ v: 1, lv: 12, xp: 0, total: 900, tama: 400, first: {}, ms: {}, ringBest: 0, bought: 0, tipStat: 1 })); sessionStorage.setItem('__k','1'); } } catch (e) {} })()`;
  const { p, errs } = await open(b, 390, 844, 2, 'q=low' + (process.env.QX ? '&' + process.env.QX : ''), { init });
  await tick(p, 8); await p.waitForTimeout(1800);
  const opened = await p.evaluate(() => { const b = [...document.querySelectorAll('.kz-home button')].find((x) => x.textContent.trim().startsWith('ステージ')); if (b) { b.click(); return true; } const H = window.RIDE.home; return false; });
  await p.waitForTimeout(1600); await tick(p, 1); await shot(p, 'map_' + KIND);
  await p.evaluate(() => { const s = document.querySelector('.kz-map .mp') || document.querySelector('.kz-sel .list'); if (s) s.scrollTop = 0; }); await p.waitForTimeout(500); await shot(p, 'map_' + KIND + '_top');
  if (KIND === 'mid') { await p.evaluate(() => { const s = document.querySelector('.kz-map .mp'); if (s) s.scrollTop = 99999; }); await p.waitForTimeout(500);
    await p.evaluate(() => { const b = document.querySelector('.kz-map .bd[data-k="2"]'); if (b) { b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); b.click(); } });
    // 動きを止めて時刻を指定して撮る（撮る間に動きが終わらないように。css の transition を Web Animations で止め、currentTime を合わせる）
    await p.evaluate(() => { window.__an = document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.kz-map')); window.__an.forEach((a) => a.pause()); });
    for (const ms of [0, 120, 240, 400, 700]) { await p.evaluate((ms) => { (window.__an || []).forEach((a) => { a.currentTime = Math.min(ms, a.effect.getComputedTiming().endTime || ms); }); }, ms); await p.waitForTimeout(120); await shot(p, 'map_pick_' + ms); } }
  console.log(KIND, 'opened=' + opened, 'errs=' + errs.length, errs.slice(0, 2).join(' / ')); await b.close(); })();
