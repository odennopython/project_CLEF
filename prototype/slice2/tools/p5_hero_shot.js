// P5（docs/130 §3）：主人公の画面を撮る。node tools/p5_hero_shot.js [印=p5a]   SIZE=375x667 などで大きさを変える
//   保存：Lv 12、玉鋼 1,240、ステージ 3（河川敷と鉄橋、夕方）の途中。刀は時雨（研ぎ ＋2）を装備。
//   撮る物：<印>_home（開く前のホーム）、<印>_hero（Lv に触れて開いた所。カメラの寄せが済んだ後）、<印>_hero_swap（刀の一覧で朱鞘に替えて戻った所。手の刀が替わる）、<印>_hero_back（閉じてカメラが戻った所）
//   カメラの寄せは実時間（1.0 秒）で、描くのはゲームを 1 コマ進めた時だけ（manual）なので、待つ間もコマを進める
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const TAG = process.argv[2] || 'p5a', OUT = path.join(SLICE2, 'shots', 'p4'), [VW, VH] = (process.env.SIZE || '390x844').split('x').map(Number), SZ = process.env.SIZE ? '_' + process.env.SIZE : '';
const PROG = JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1 }, skills: { mawari: 1, kazenori: 1 }, shown: { cut: 1, djmawari: 1, djkazenori: 1 }, st: { 3: { tries: 2, clears: 0, deaths: 2, maxSet: 7, bestSec: 0 } }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } });
const META = JSON.stringify({ v: 1, lv: 12, xp: 230, total: 4200, tama: 1240, first: { 1: 1, 2: 1 }, ms: { 5: 1, 10: 1 }, ringBest: 0, bought: 0, tipStat: 1 });
const tick = (p, k) => p.evaluate((k) => { const L = window.__slice; for (let i = 0; i < k; i++) L.tick(1 / 60, i === k - 1); }, k);
const run = async (p, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { await tick(p, 2); await p.waitForTimeout(30); } };
const shot = (p, n) => p.screenshot({ path: path.join(OUT, `${TAG}_${n}${SZ}.jpg`), type: 'jpeg', quality: 86 });
(async () => { const b = await launch(); const init = `(() => { try { if (!sessionStorage.getItem('__k')) { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(PROG)}); localStorage.setItem('kazekiri.meta.v1', ${JSON.stringify(META)}); sessionStorage.setItem('__k','1'); } } catch (e) {} })()`;
  const { p, errs } = await open(b, VW, VH, 2, 'q=low' + (process.env.QX ? '&' + process.env.QX : ''), { init }); await tick(p, 8);
  await p.evaluate((eqn) => { const S = window.RIDE.swords; for (const n of ['時雨', '朱鞘']) { const id = S.TABLE.find((s) => s.name === n).id; if (!S.has(id)) S.add(id); } const sg = S.TABLE.find((s) => s.name === '時雨').id; S.add(sg); S.add(sg); S.equip(sg); if (eqn) { const j = S.TABLE.find((s) => s.name === eqn).id; if (!S.has(j)) S.add(j); S.equip(j); } window.RIDE.home.refresh(); }, process.env.EQ || '');
  await run(p, 1500); await shot(p, 'home');
  const hit = await p.evaluate(() => { const h = document.querySelector('.kz-home .hero-hit'); if (!h) return null; const r = h.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; });
  const opened = await p.evaluate(() => { const b = document.querySelector('.kz-home .stat .lv'); if (!b || b.tagName !== 'BUTTON') return false; b.click(); return true; });
  await run(p, 1400); await shot(p, 'hero'); await require('./p3_dump').save(p, path.join(OUT, `${TAG}_hero${SZ}.jpg`));
  const cam1 = await p.evaluate(() => window.RIDE.heroScreen.cam());
  // 研ぎが上がると（sword:togi）札がその場で描き直すか
  const togi = await p.evaluate(() => { const S = window.RIDE.swords, q = () => (document.querySelector('.kz-hero .swd .tg') || {}).textContent || ''; const a = q(); S.add(S.equipped().id); return [a, q()]; });
  // 刀を替える：札に触れて刀の一覧 → 朱鞘の詳細 →「この刀にする」→ 閉じて戻る
  const swapped = await p.evaluate(async () => { const S = window.RIDE.swords, F = window.RIDE.forge, sleep = (ms) => new Promise((r) => setTimeout(r, ms)); document.querySelector('.kz-hero .swd').click(); await sleep(700);
    F.openDetail(S.TABLE.find((s) => s.name === '朱鞘').id); await sleep(700); const g = [...document.querySelectorAll('.kz-bar .go')].pop(); if (g) g.click(); await sleep(300);
    for (let i = 0; i < 2; i++) { const s = [...document.querySelectorAll('#ui > .kz-sheet')].pop(); if (s && s._back && !s.classList.contains('kz-hero')) s._back(); await sleep(500); } return S.equipped().name; });
  await run(p, 1200); await shot(p, 'hero_swap');
  // 閉じる：カメラが戻る
  await p.evaluate(() => { const s = document.querySelector('.kz-hero'); if (s && s._back) s._back(); }); await run(p, 1400); await shot(p, 'hero_back');
  const cam0 = await p.evaluate(() => window.RIDE.heroScreen.cam());
  // ホームの主人公に触れても開くか
  const hit2 = await p.evaluate(() => { const h = document.querySelector('.kz-home .hero-hit'); if (!h) return 'no-hit'; h.click(); return true; }); await run(p, 600);
  const hitOpened = await p.evaluate(() => !!document.querySelector('.kz-hero:not(.out)'));
  console.log(JSON.stringify({ opened, hit, hitOpened, cam1, cam0, swapped, togi }), 'errs=' + errs.length, errs.slice(0, 2).join(' / ')); await b.close(); })();
