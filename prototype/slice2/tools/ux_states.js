// UX（docs/136 の残り）：状態の画。node tools/ux_states.js <印> [名,…]
//   forge3・forge4・forge5（率の段が 3・4・5 開いた鍛冶場）・forge_poor（玉鋼 30）・forge_one（玉鋼 120＝1 回は打てるが 10 連は足りない）・dojo_min（弾きだけ）・list_min（無銘だけ）・hero（主人公の画面）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const TAG = process.argv[2] || 'st', ONLY = process.argv[3] ? process.argv[3].split(',') : null, OUT = path.join(SLICE2, 'shots', 'p4');
const P = (o) => JSON.stringify(Object.assign({ v: 1, cleared: { 1: 1, 2: 1 }, skills: { mawari: 1, kazenori: 1 }, shown: { cut: 1 }, st: {}, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } }, o));
const M = (o) => JSON.stringify(Object.assign({ v: 1, lv: 12, xp: 230, total: 4200, tama: 1240, first: { 1: 1, 2: 1 }, ms: { 5: 1 }, ringBest: 0, bought: 0, tipStat: 1 }, o));
const SC = {
  forge_poor: { p: P(), m: M({ tama: 30 }), run: (p) => p.evaluate(() => window.RIDE.forge.openForge()) },
  forge_one: { p: P(), m: M({ tama: 120 }), run: (p) => p.evaluate(() => window.RIDE.forge.openForge()) },
  dojo_min: { p: P({ cleared: {}, skills: {} }), m: M({ lv: 1 }), run: (p) => p.evaluate(() => { const b = [...document.querySelectorAll('.kz-home button')].find((x) => /^技/.test(x.textContent.trim())); if (b) b.click(); }) },
  list_min: { p: P({ cleared: { 1: 1 } }), m: M(), reset: true, run: (p) => p.evaluate(() => window.RIDE.forge.openSwords()) },
  shop_wal: { p: P(), m: M({ tama: 1240, paid: 650 }), run: (p) => p.evaluate(() => window.RIDE.meta.openShop('home')) },   // 区分表示と表示の頁の口（docs/171 §7）
  shop_end: { p: P(), m: M({ tama: 1240, paid: 650 }), run: (p) => p.evaluate(() => window.RIDE.meta.openShop('home')), after: (p) => p.evaluate(() => { const b = document.querySelector('.mt-shop .body'); if (b) b.scrollTop = 9999; }) },   // 下まで送った所（表示の頁の口）
  shop_375: { p: P(), m: M({ tama: 1240, paid: 650 }), w: 375, q: '&contnative=1&cont=3', run: (p) => p.evaluate(() => window.RIDE.meta.openShop('home')) },   // 375 幅・札は数える決まり（アプリと同じ）
  set_legal: { p: P(), m: M(), run: (p) => p.evaluate(() => { const b = document.querySelector('.kz-home button[aria-label="設定"]'); if (b) b.click(); }) },
  forge_yen: { p: P(), m: M(), run: (p) => p.evaluate(() => window.RIDE.forge.openForge()) },   // およその円（docs/171 §1.5）
  forge_noyen: { p: P(), m: M(), q: '&yen=0', run: (p) => p.evaluate(() => window.RIDE.forge.openForge()) },
  forge3: { p: P({ cleared: { 1: 1, 2: 1 } }), m: M(), run: (p) => p.evaluate(() => window.RIDE.forge.openForge()) },
  forge4: { p: P({ cleared: { 1: 1, 2: 1, 3: 1 } }), m: M(), run: (p) => p.evaluate(() => window.RIDE.forge.openForge()) },
  forge5: { p: P({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 } }), m: M(), run: (p) => p.evaluate(() => window.RIDE.forge.openForge()) },
  hero_life: { p: P(), m: M(), q: '&sword=kikoku', run: (p) => p.evaluate(() => window.RIDE.heroScreen && window.RIDE.heroScreen.open('home')) },   // 命 ＋1（国宝刀を装備）
  detail_life: { p: P(), m: M(), q: '&sword=kikoku', run: (p) => p.evaluate(() => window.RIDE.forge.openDetail('kikoku')) },
  res_cont: { p: P(), m: M(), q: '&stage=1&autostart', run: (p) => p.evaluate(() => { const M = window.RIDE.meta; M.add('tama', 300, 'first'); M.run.cont = 1; M.result('clear', document.getElementById('ui')); }), wait: 160 },   // 復活の札を手に入れた結果の画面
  hero: { p: P(), m: M(), run: (p) => p.evaluate(() => window.RIDE.heroScreen && window.RIDE.heroScreen.open('home')) },
};
(async () => { const b = await launch();
  for (const [n, sc] of Object.entries(SC)) { if (ONLY && !ONLY.includes(n)) continue;
    const init = `(() => { try { if (!sessionStorage.getItem('__k')) { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(sc.p)}); localStorage.setItem('kazekiri.meta.v1', ${JSON.stringify(sc.m)}); sessionStorage.setItem('__k','1'); } } catch (e) {} })()`;
    const { p, errs } = await open(b, sc.w || 390, 844, 2, 'q=low' + (sc.q || ''), { init }); const tick = (k) => p.evaluate((k) => { const L = window.__slice; for (let i = 0; i < k; i++) L.tick(1 / 60, i === k - 1); }, k);
    await tick(8); if (sc.reset) await p.evaluate(() => { window.RIDE.swords.reset(); window.RIDE.home.refresh(); }); await p.waitForTimeout(1000);
    await sc.run(p); for (let i = 0; i < (sc.wait || 40); i++) { await tick(2); await p.waitForTimeout(30); } if (sc.after) { await sc.after(p); await p.waitForTimeout(300); }
    await p.screenshot({ path: path.join(OUT, `${TAG}_${n}.jpg`), type: 'jpeg', quality: 84 }); console.log(n, 'errs=' + errs.length); await p.close(); }
  await b.close(); })();
