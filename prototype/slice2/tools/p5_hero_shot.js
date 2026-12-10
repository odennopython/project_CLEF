// P5（docs/130 §3）：主人公の画面を撮る。node tools/p5_hero_shot.js [印=p5a]   SIZE=375x667 などで大きさを変える
//   保存：Lv 12、玉鋼 1,240、刀は時雨（研ぎ ＋2）を装備。ホームの左上の Lv に触れて開く。出力：shots/p4/<印>_hero[_SIZE].jpg と、開く前のホーム <印>_home.jpg
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const TAG = process.argv[2] || 'p5a', OUT = path.join(SLICE2, 'shots', 'p4'), [VW, VH] = (process.env.SIZE || '390x844').split('x').map(Number), SZ = process.env.SIZE ? '_' + process.env.SIZE : '';
const PROG = JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1 }, skills: { mawari: 1, kazenori: 1 }, shown: { cut: 1, djmawari: 1, djkazenori: 1 }, st: { 3: { tries: 2, clears: 0, deaths: 2, maxSet: 7, bestSec: 0 } }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } });
const META = JSON.stringify({ v: 1, lv: 12, xp: 230, total: 4200, tama: 1240, first: { 1: 1, 2: 1 }, ms: { 5: 1, 10: 1 }, ringBest: 0, bought: 0, tipStat: 1 });
const tick = (p, k) => p.evaluate((k) => { const L = window.__slice; for (let i = 0; i < k; i++) L.tick(1 / 60, i === k - 1); }, k);
(async () => { const b = await launch(); const init = `(() => { try { if (!sessionStorage.getItem('__k')) { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(PROG)}); localStorage.setItem('kazekiri.meta.v1', ${JSON.stringify(META)}); sessionStorage.setItem('__k','1'); } } catch (e) {} })()`;
  const { p, errs } = await open(b, VW, VH, 2, 'q=low' + (process.env.QX ? '&' + process.env.QX : ''), { init }); await tick(p, 8);
  await p.evaluate(() => { const S = window.RIDE.swords, id = S.TABLE.find((s) => s.name === '時雨').id; if (!S.has(id)) { S.add(id); S.add(id); S.add(id); } S.equip(id); window.RIDE.home.refresh(); });
  await p.waitForTimeout(1600); await tick(p, 1); await p.screenshot({ path: path.join(OUT, `${TAG}_home${SZ}.jpg`), type: 'jpeg', quality: 84 });
  const opened = await p.evaluate(() => { const b = document.querySelector('.kz-home .stat .lv'); if (!b || b.tagName !== 'BUTTON') return (document.querySelector('.kz-home .stat') || {}).outerHTML || ('nohome:' + (window.RIDE.home.kind ? window.RIDE.home.kind() : '')); b.click(); return true; });
  await p.waitForTimeout(1400); await tick(p, 1); await p.screenshot({ path: path.join(OUT, `${TAG}_hero${SZ}.jpg`), type: 'jpeg', quality: 86 });
  await require('./p3_dump').save(p, path.join(OUT, `${TAG}_hero${SZ}.jpg`));
  const hit = await p.evaluate(async () => { document.querySelectorAll('.kz-hero').forEach((e) => e._back && e._back()); await new Promise((r) => setTimeout(r, 900)); const h = document.querySelector('.kz-home .hero-hit'); if (!h) return 'no-hit'; const r = h.getBoundingClientRect(); h.click(); await new Promise((r) => setTimeout(r, 900)); return { w: Math.round(r.width), h: Math.round(r.height), opened: !!document.querySelector('.kz-hero:not(.out)') }; });   // ホームの主人公に触れても開くか
  console.log('hit=' + JSON.stringify(hit), 'opened=' + opened, 'errs=' + errs.length, errs.slice(0, 2).join(' / ')); await b.close(); })();
