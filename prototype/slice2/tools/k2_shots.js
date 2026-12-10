// K2（docs/125 §14）：遊びの外の残りの画面を、前と後で同じ並びに撮る。node tools/k2_shots.js <印> [名,…]
//   置き場は shots/k2/。390×844、倍率 2、jpg。SIZE=375x667 で幅を変える。
//   場面：select（途中）・select_fresh（何もクリアしていない）・select_all（全部クリア）・card（ステージ 3 の章の札）・card_ring・shop（ホームの玉鋼から）・shop_dev（開発者モード＝値段の列あり）・shop_forge（鍛冶場で足りない時）・home_all（全部クリアの後のホーム）・clear_s5（最後のクリア）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const TAG = process.argv[2] || 'after', ONLY = process.argv[3] ? process.argv[3].split(',') : null;
const [VW, VH] = (process.env.SIZE || '390x844').split('x').map(Number);
const OUT = path.join(SLICE2, 'shots', 'k2'); fs.mkdirSync(OUT, { recursive: true });
const PROG = (o) => JSON.stringify(Object.assign({ v: 1, cleared: {}, st: {}, skills: {}, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } }, o));
const MID = PROG({ cleared: { 1: 1, 2: 1 }, skills: { mawari: 1, kazenori: 1 }, st: { 1: { tries: 3, clears: 1, deaths: 2, maxSet: 11, bestSec: 201 }, 2: { tries: 2, clears: 1, deaths: 1, maxSet: 11, bestSec: 240 }, 3: { tries: 2, clears: 0, deaths: 2, maxSet: 7, bestSec: 0 } } });
const ALL = PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, skills: { mawari: 1, kazenori: 1, kuzushi: 1 }, st: { 1: { tries: 3, clears: 2, deaths: 2, maxSet: 11, bestSec: 201 }, 2: { tries: 2, clears: 1, deaths: 1, maxSet: 11, bestSec: 240 }, 3: { tries: 4, clears: 1, deaths: 3, maxSet: 11, bestSec: 262 }, 4: { tries: 5, clears: 1, deaths: 4, maxSet: 11, bestSec: 300 }, 5: { tries: 6, clears: 1, deaths: 5, maxSet: 11, bestSec: 331 } }, ring: { best: 2, fights: 12, tries: 3, deaths: 3 } });
const S4 = PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1 }, skills: { mawari: 1, kazenori: 1, kuzushi: 1 }, st: {} });
const META = (o) => JSON.stringify(Object.assign({ v: 1, lv: 12, xp: 230, total: 4200, tama: 1240, first: { 1: 1, 2: 1 }, ms: { 5: 1, 10: 1 }, ringBest: 0, bought: 0, tipStat: 1 }, o));
const ST = (prog, m) => ({ 'kazekiri.progress.v1': prog, 'kazekiri.meta.v1': META(m || {}) });
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const wait = (p, ms) => p.waitForTimeout(ms);
const killNext = async (p, n) => { for (let i = 0; i < n; i++) { for (let k = 0; k < 40; k++) { const ok = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && S.devKill ? S.devKill() : false; }); if (ok) break; await tick(p, 15); } await tick(p, 240); } };
const sub = (p, t) => p.evaluate((t) => { const b = [...document.querySelectorAll('.kz-home button')].find((x) => (x.textContent.trim() || x.getAttribute('aria-label') || '').startsWith(t)); if (b) b.click(); return !!b; }, t);
const home = async (p) => { await tick(p, 8); await wait(p, 1900); await tick(p, 1); };
const toClear = async (p) => { await tick(p, 8); await tick(p, 200); await killNext(p, 2); for (let i = 0; i < 40; i++) { const ph = await p.evaluate(() => window.RIDE.state.phase); if (ph === 'clear') break; await tick(p, 30); } await tick(p, 60); await wait(p, 400); for (let i = 0; i < 14; i++) { await tick(p, 30); await wait(p, 120); } await wait(p, 900); await tick(p, 1); };
const sel = async (p) => { await home(p); await sub(p, 'ステージ'); await wait(p, 1400); await tick(p, 1); };
const SCREENS = {
  select: { q: 'q=low', store: ST(MID), run: sel },
  select_fresh: { q: 'q=low', store: ST(PROG({}), { lv: 1, xp: 0, total: 0, tama: 0, first: {}, ms: {} }), run: sel },
  select_all: { q: 'q=low', store: ST(ALL, { lv: 30 }), run: sel },
  card: { q: 'q=low&stage=3&card=1', store: ST(MID), run: async (p) => { await tick(p, 8); await wait(p, 2600); await tick(p, 1); } },
  card_ring: { q: 'q=low&ring=1&card=1', store: ST(ALL), run: async (p) => { await tick(p, 8); await wait(p, 2600); await tick(p, 1); } },
  shop: { q: 'q=low', store: ST(MID, { tama: 120 }), run: async (p) => { await home(p); await p.evaluate(() => { const b = document.querySelector('.kz-home .stat .tama'); if (b) b.click(); }); await wait(p, 1400); await tick(p, 1); } },
  shop_dev: { q: 'q=low&dev', store: ST(MID, { tama: 120 }), run: async (p) => { await home(p); await p.evaluate(() => { if (window.RIDE.dev && window.RIDE.dev.closePanel) window.RIDE.dev.closePanel(); const b = document.querySelector('.kz-home .stat .tama'); if (b) b.click(); }); await wait(p, 1400); await tick(p, 1); } },   // 値段の列が出る形（アプリと同じ並び）
  home_all: { q: 'q=low', store: ST(ALL, { lv: 30 }), run: home },
  clear_s5: { q: 'q=low&stage=5&set=boss&autostart&seed=7&noteach', store: ST(S4, { lv: 26, first: { 1: 1, 2: 1, 3: 1, 4: 1 } }), run: toClear },
};
(async () => {
  const b = await launch();
  for (const [name, sc] of Object.entries(SCREENS)) { if (ONLY && !ONLY.includes(name)) continue;
    const init = `(() => { try { if (!sessionStorage.getItem('__k')) { localStorage.clear(); const o = ${JSON.stringify(sc.store)}; for (const k in o) localStorage.setItem(k, o[k]); sessionStorage.setItem('__k', '1'); } } catch (e) {} })()`;
    const { p, errs } = await open(b, VW, VH, 2, sc.q + (process.env.QX ? '&' + process.env.QX : ''), { init });   // QX＝足す問い合わせ（例 ui3=0。P3）
    try { await sc.run(p); } catch (e) { errs.push('RUN ' + e.message); }
    await p.screenshot({ path: path.join(OUT, `${TAG}_${name}${process.env.SIZE ? '_' + process.env.SIZE : ''}.jpg`), type: 'jpeg', quality: 84 });
    await require('./p3_dump').save(p, path.join(OUT, `${TAG}_${name}${process.env.SIZE ? '_' + process.env.SIZE : ''}.jpg`));   // TXT=1：見えている文字を .txt.json に（docs/129）
    console.log(name, 'errs=' + errs.length, errs.slice(0, 2).join(' / ').slice(0, 300));
    await p.context().close(); }
  await b.close();
})();
