// 遊びの外の画面の「前と後」を同じ並びで撮る（docs/125）。node tools/off125_shots.js <印> [名,…]
//   印＝ファイル名の頭（before・after・alt…）。置き場は shots/off125/。390×844、倍率 2、jpg。
//   場面：home・home_fresh・select・clear（初クリア＝成長の欄と技を覚えた知らせ）・clear_again・lose・dojo_list・dojo_open・dojo_watch・dojo_try・settings・settings2（下の方）・credits・pause・help（一時停止の「操作」）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const TAG = process.argv[2] || 'after', ONLY = process.argv[3] ? process.argv[3].split(',') : null;
const [VW, VH] = (process.env.SIZE || '390x844').split('x').map(Number);   // SIZE=375x667 などで幅を変えて撮る（名の終わりに大きさを付ける）
const OUT = path.join(SLICE2, 'shots', 'off125');
// 採らなかった案（docs/125 §2・§4）：同じ場面に css を差し込んで撮る。node tools/off125_shots.js alt（clear_B・clear_C・dojo_B・dojo_C だけを撮る）
const ALT = {
  clear_B: ['clear', `.mt-res.clear{background:linear-gradient(0deg,rgba(24,17,46,.8) 0%,rgba(24,17,46,.55) 50%,rgba(24,17,46,0) 70%)!important}.mt-res.clear .box{top:auto!important;bottom:calc(var(--bot) + 190px);right:var(--gutR)!important}#ui .stclear .kz-learn{top:calc(var(--top) + 250px)!important}`],   // 下に寄せる：空と題だけを上に残し、得た物はボタンのすぐ上
  clear_C: ['clear', `.mt-res.clear .box{top:calc(var(--top) + 150px)!important;right:var(--gutR)!important}.mt-res .lvn{font-size:128px!important;font-family:var(--f-min)!important;font-weight:500!important}.mt-res .lvrow{min-height:130px!important}.mt-res .ttl .t{font-size:22px!important}#ui .stclear .kz-learn{top:calc(var(--top) + 470px)!important}#ui .stclear .kz-learn .nm{font-size:26px!important}`],   // 数が主役：Lv を負けの「何戦目」と同じ大きさで
  dojo_B: ['dojo_list', `.kz-dojo .grp.tech{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding-right:44px}.kz-dojo .tq .lb{flex-direction:column;align-items:flex-start;gap:6px;min-height:132px!important;padding:14px 12px;background:rgba(245,236,224,.05);border-radius:4px}.kz-dojo .tq .more,.kz-dojo .tq .cv{display:none!important}.kz-dojo .tq .nm{font-size:19px!important}`],   // 札の格子：指の跡を札に。触れるとすぐ試す
  dojo_C: ['dojo_list', `.kz-dojo .tq:not(.lock) .more{display:block!important}.kz-dojo .tq .cv{display:none}.kz-dojo .tq .nm{font-size:21px!important}.kz-dojo .tq .lb{min-height:64px!important}`],   // 全部開く：説明とボタンを全部の行に出す（開く手間は無いが、長い）
}; fs.mkdirSync(OUT, { recursive: true });
const PROG = (o) => JSON.stringify(Object.assign({ v: 1, cleared: {}, st: {}, skills: {}, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } }, o));
const MID = PROG({ cleared: { 1: 1, 2: 1 }, skills: { mawari: 1, kazenori: 1 }, st: { 1: { tries: 3, clears: 1, deaths: 2, maxSet: 11, bestSec: 201 }, 2: { tries: 2, clears: 1, deaths: 1, maxSet: 11, bestSec: 240 }, 3: { tries: 2, clears: 0, deaths: 2, maxSet: 7, bestSec: 0 } } });
const META = (o) => JSON.stringify(Object.assign({ v: 1, lv: 12, xp: 230, total: 4200, tama: 1240, first: { 1: 1, 2: 1 }, ms: { 5: 1, 10: 1 }, ringBest: 0, bought: 0 }, o));
const ST = (m) => ({ 'kazekiri.progress.v1': MID, 'kazekiri.meta.v1': META(m || {}) });
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const wait = (p, ms) => p.waitForTimeout(ms);
const killNext = async (p, n) => { for (let i = 0; i < n; i++) { for (let k = 0; k < 40; k++) { const ok = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && S.devKill ? S.devKill() : false; }); if (ok) break; await tick(p, 15); } await tick(p, 240); } };
const sub = (p, t) => p.evaluate((t) => { const b = [...document.querySelectorAll('.kz-home button')].find((x) => (x.textContent.trim() || x.getAttribute('aria-label') || '').startsWith(t)); if (b) b.click(); return !!b; }, t);
const home = async (p) => { await tick(p, 8); await wait(p, 1900); await tick(p, 1); };
const toClear = async (p) => { await tick(p, 8); await tick(p, 200); await killNext(p, 2); for (let i = 0; i < 40; i++) { const ph = await p.evaluate(() => window.RIDE.state.phase); if (ph === 'clear') break; await tick(p, 30); } await tick(p, 60); await wait(p, 400); for (let i = 0; i < 14; i++) { await tick(p, 30); await wait(p, 120); } await wait(p, 900); await tick(p, 1); };
const SCREENS = {
  home: { q: 'q=low', store: ST(), run: home },
  home_fresh: { q: 'q=low', store: {}, run: home },
  select: { q: 'q=low', store: ST(), run: async (p) => { await home(p); await sub(p, 'ステージ'); await wait(p, 1400); await tick(p, 1); } },
  clear: { q: 'q=low&stage=1&set=boss&autostart&seed=7&noteach', store: { 'kazekiri.progress.v1': PROG({ st: { 1: { tries: 1, clears: 0, deaths: 0, maxSet: 11, bestSec: 0 } } }), 'kazekiri.meta.v1': META({ lv: 4, xp: 20, total: 120, tama: 160, first: {}, ms: {} }) }, run: toClear },
  clear_again: { q: 'q=low&stage=1&set=boss&autostart&seed=7&noteach', store: { 'kazekiri.progress.v1': PROG({ cleared: { 1: 1 }, skills: { mawari: 1 }, st: { 1: { tries: 3, clears: 1, deaths: 1, maxSet: 11, bestSec: 220 } } }), 'kazekiri.meta.v1': META({ lv: 10, xp: 40, total: 800, tama: 640, first: { 1: 1 }, ms: { 5: 1, 10: 1 }, tipStat: 1 }) }, run: toClear },
  clear_s3: { q: 'q=low&stage=3&set=boss&autostart&seed=7&noteach', store: { 'kazekiri.progress.v1': PROG({ cleared: { 1: 1, 2: 1 }, skills: { mawari: 1, kazenori: 1 }, st: {} }), 'kazekiri.meta.v1': META({ lv: 14, xp: 20, total: 3000, tama: 300, first: { 1: 1, 2: 1 }, ms: { 5: 1, 10: 1 }, tipStat: 1 }) }, run: toClear },   // 夕方の空の上で、上の 2 行が読めるか
  clear_s4: { q: 'q=low&stage=4&set=boss&autostart&seed=7&noteach', store: { 'kazekiri.progress.v1': PROG({ cleared: { 1: 1, 2: 1, 3: 1 }, skills: { mawari: 1, kazenori: 1, kuzushi: 1 }, st: {} }), 'kazekiri.meta.v1': META({ lv: 20, xp: 20, total: 6000, tama: 300, first: { 1: 1, 2: 1, 3: 1 }, ms: { 5: 1, 10: 1 }, tipStat: 1 }) }, run: toClear },   // 夜
  lose: { q: 'q=low&stage=1&autostart&seed=7&noteach', store: ST({ lv: 7, xp: 30, total: 300, tama: 420, ms: { 5: 1 } }),
    run: async (p) => { await tick(p, 8); await tick(p, 200); await killNext(p, 2); await p.evaluate(() => { window.RIDE.combat.setPaused(true); window.RIDE.ui.defeat({ onRetry() {} }); }); for (let i = 0; i < 30; i++) { await tick(p, 20); await wait(p, 250); } await wait(p, 900); await tick(p, 1); } },
  dojo_list: { q: 'q=low', store: ST(), run: async (p) => { await home(p); (await sub(p, '技')) || (await sub(p, '修練')); await wait(p, 1400); await tick(p, 1); } },
  dojo_open: { q: 'q=low', store: ST(), run: async (p) => { await home(p); (await sub(p, '技')) || (await sub(p, '修練')); await wait(p, 1200); await p.evaluate(() => { const r = document.querySelectorAll('.kz-dojo .tq')[1]; const t = r && (r.querySelector('.lb') || r); if (t) t.click(); }); await wait(p, 700); await tick(p, 1); } },
  dojo_open_low: { q: 'q=low', store: ST(), run: async (p) => { await home(p); (await sub(p, '技')) || (await sub(p, '修練')); await wait(p, 1200); const r = await p.evaluate(() => new Promise((ok) => { const rs = [...document.querySelectorAll('.kz-dojo .tq:not(.lock)')], r = rs[rs.length - 1]; (r.querySelector('.lb') || r).click(); setTimeout(() => { const b = document.querySelector('.kz-dojo .body').getBoundingClientRect(), t = [...r.querySelectorAll('button')].filter((x) => x.offsetParent).pop(), q = t ? t.getBoundingClientRect() : null; ok({ body: [Math.round(b.top), Math.round(b.bottom)], btn: q ? [t.textContent.trim(), Math.round(q.top), Math.round(q.bottom)] : null, seen: !!q && q.bottom <= b.bottom && q.top >= b.top }); }, 600); })); console.log('dojo_open_low ' + JSON.stringify(r)); await tick(p, 1); } },   // 下の行を開く＝「試す」まで自動で送られるか（docs/125 §13）
  dojo_list2: { q: 'q=low', store: ST(), run: async (p) => { await home(p); (await sub(p, '技')) || (await sub(p, '修練')); await wait(p, 1200); await p.evaluate(() => { const b = document.querySelector('.kz-dojo .body'); if (b) b.scrollTop = 99999; }); await wait(p, 500); await tick(p, 1); } },
  dojo_watch: { q: 'q=low&stage=1&dojo=hajiki&dm=watch&autostart=1&seed=7&skills=all', store: ST(), run: async (p) => { await tick(p, 8); for (let i = 0; i < 12; i++) { await tick(p, 30); await wait(p, 60); } } },
  dojo_try: { q: 'q=low&stage=1&dojo=kiri&dm=try&autostart=1&seed=7&skills=all', store: ST(), run: async (p) => { await tick(p, 8); for (let i = 0; i < 10; i++) { await tick(p, 30); await wait(p, 60); } } },
  settings: { q: 'q=low', store: ST(), run: async (p) => { await home(p); await sub(p, '設定'); await wait(p, 1400); await tick(p, 1); } },
  settings2: { q: 'q=low', store: ST(), run: async (p) => { await home(p); await sub(p, '設定'); await wait(p, 1200); await p.evaluate(() => { const b = document.querySelector('.kz-set .body') || document.querySelector('.kz-sheet .body'); if (b) b.scrollTop = 99999; }); await wait(p, 500); await tick(p, 1); } },
  credits: { q: 'q=low', store: ST(), run: async (p) => { await home(p); await sub(p, '設定'); await wait(p, 900); await p.evaluate(() => { const r = [...document.querySelectorAll('.kz-set .kz-item')].find((x) => /クレジット/.test(x.textContent)); const b = r && r.querySelector('button'); if (b) b.click(); }); await wait(p, 1500); await tick(p, 1); } },
  pause: { q: 'q=low&stage=3&autostart&seed=7', store: ST(), run: async (p) => { await tick(p, 8); await wait(p, 300); await tick(p, 200); await p.evaluate(() => window.RIDE.ui.doPause()); await wait(p, 1400); await tick(p, 1); } },
  help: { q: 'q=low&stage=3&autostart&seed=7', store: ST(), run: async (p) => { await tick(p, 8); await wait(p, 300); await tick(p, 200); await p.evaluate(() => window.RIDE.ui.doPause()); await wait(p, 1000); await p.evaluate(() => window.RIDE.dojo.help('pause')); await wait(p, 1200); await tick(p, 1); } },
};
(async () => {
  const b = await launch(), rep = {};
  const LIST = TAG === 'alt' ? Object.keys(ALT).map((k) => [k, SCREENS[ALT[k][0]], ALT[k][1]]) : Object.entries(SCREENS);
  for (const [name, sc, altCss] of LIST) { if (ONLY && !ONLY.includes(name)) continue;
    const init = `(() => { try { if (!sessionStorage.getItem('__k')) { localStorage.clear(); const o = ${JSON.stringify(sc.store)}; for (const k in o) localStorage.setItem(k, o[k]); sessionStorage.setItem('__k', '1'); } } catch (e) {} })()`;
    const { p, errs } = await open(b, VW, VH, 2, sc.q + (process.env.QX ? '&' + process.env.QX : ''), { init });   // QX＝足す問い合わせ（例 ui3=0。P3）
    try { await sc.run(p); if (process.env.PAUSEAT) { await p.evaluate((t) => { document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t; }); }, +process.env.PAUSEAT); await wait(p, 150); }   // PAUSEAT＝css の動きを止める時刻 ms（P4：修練のタイルの印を写す）
      if (altCss) { await p.evaluate((c) => { const st = document.createElement('style'); st.textContent = c; document.head.appendChild(st); }, altCss); await wait(p, 400); } } catch (e) { errs.push('RUN ' + e.message); }
    await p.screenshot({ path: path.join(OUT, `${TAG}_${name}${process.env.SIZE ? '_' + process.env.SIZE : ''}.jpg`), type: 'jpeg', quality: 84 });
    await require('./p3_dump').save(p, path.join(OUT, `${TAG}_${name}${process.env.SIZE ? '_' + process.env.SIZE : ''}.jpg`));   // TXT=1：見えている文字を .txt.json に（docs/129）
    rep[name] = errs.length; console.log(name, 'errs=' + errs.length, errs.slice(0, 2).join(' / ').slice(0, 300));
    await p.context().close(); }
  await b.close();
})();
