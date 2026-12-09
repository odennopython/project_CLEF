// meta_shots.js（docs/117）：成長と通貨の画面を 390×844 で撮る（ホームの状態表示・遊びの HUD・ステージクリアの結果（Lv アップ込み）・負けの結果・玉鋼を買う・開発者モードの欄）。
//   node tools/meta_shots.js [出力先=shots/meta] [画面の名,…]
//   console の error・warning と、44pt に満たない触れる所、横のはみ出しを数える。ブラウザは 1 本ずつ。
const { open, launch } = require('./harness'), path = require('path'), fs = require('fs');
const OUT = path.resolve(process.argv[2] || path.join(__dirname, '..', 'shots', 'meta')); fs.mkdirSync(OUT, { recursive: true });
const ONLY = process.argv[3] ? process.argv[3].split(',') : null;
const PROG = (o) => JSON.stringify(Object.assign({ v: 1, cleared: {}, st: {}, skills: {}, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } }, o));
const MID = PROG({ cleared: { 1: 1, 2: 1 }, st: { 1: { tries: 3, clears: 1, deaths: 2, maxSet: 11, bestSec: 201 }, 2: { tries: 2, clears: 1, deaths: 1, maxSet: 11, bestSec: 240 }, 3: { tries: 2, clears: 0, deaths: 2, maxSet: 7, bestSec: 0 } }, skills: { mawari: 1, kazenori: 1 }, shown: { cut: 1, mawari: 1, kaze: 1 } });
const META = (o) => JSON.stringify(Object.assign({ v: 1, lv: 12, xp: 230, total: 4200, tama: 1240, first: { 1: 1, 2: 1 }, ms: { 5: 1, 10: 1 }, ringBest: 0, bought: 0 }, o));
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const wait = (p, ms) => p.waitForTimeout(ms);
const audit = (p) => p.evaluate(() => { const vw = innerWidth, out = { small: [], overflow: [] };
  document.querySelectorAll('#ui .kz button, #ui button.tm, .mt-shop button').forEach((b) => { const r = b.getBoundingClientRect(); if (!r.width || getComputedStyle(b).visibility === 'hidden') return; if (r.height < 39.5 || r.width < 43.5) out.small.push((b.textContent || '').trim().slice(0, 12) + ' ' + Math.round(r.width) + '×' + Math.round(r.height)); if (r.right > vw + 0.5) out.overflow.push((b.textContent || '').trim().slice(0, 12)); });
  document.querySelectorAll('.mt-res *, .mt-home *, .mt-hud *').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && r.right > vw + 1) out.overflow.push(String(e.className).slice(0, 20)); });
  out.overflow = [...new Set(out.overflow)]; return out; });
// 戦いを進める：相手を倒す（開発者の口）→ 次の相手が来るまで進める
const killNext = async (p, n) => { for (let i = 0; i < n; i++) { for (let k = 0; k < 40; k++) { const ok = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && S.devKill ? S.devKill() : false; }); if (ok) break; await tick(p, 15); } await tick(p, 240); } };
const SCREENS = {
  home: { q: 'q=low', store: { 'kazekiri.progress.v1': MID, 'kazekiri.meta.v1': META({}) }, run: async (p) => { await tick(p, 8); await wait(p, 1900); await tick(p, 1); } },
  home_fresh: { q: 'q=low', store: {}, run: async (p) => { await tick(p, 8); await wait(p, 1900); await tick(p, 1); } },
  hud: { q: 'q=low&stage=2&autostart&seed=7', store: { 'kazekiri.progress.v1': MID, 'kazekiri.meta.v1': META({}) }, run: async (p) => { await tick(p, 8); await tick(p, 300); await tick(p, 240); } },
  forge_after: { q: 'q=low', store: { 'kazekiri.progress.v1': MID, 'kazekiri.meta.v1': META({}) }, run: async (p) => { await tick(p, 8); await p.evaluate(() => { sessionStorage.setItem('kazekiri.meta.after', 'forge'); location.reload(); }); await p.waitForLoadState('load'); await wait(p, 4000); await p.waitForFunction(() => window.__slice && window.__slice.tick, null, { timeout: 60000 }); for (let i = 0; i < 6; i++) { await tick(p, 20); await wait(p, 300); } console.log('FORGE', await p.evaluate(() => !!document.querySelector('.kz-fg'))); } },   // クリアの「鍛冶場で打つ」の後：ホームが出たら鍛冶場が開く
  hud_tama: { q: 'q=low&stage=2&autostart&seed=7', store: { 'kazekiri.progress.v1': MID, 'kazekiri.meta.v1': META({}) }, run: async (p) => { await tick(p, 8); await tick(p, 300); await killNext(p, 1); await p.evaluate(() => window.RIDE.meta.add('tama', 25, 'boss')); await tick(p, 20); } },   // 玉鋼が増えた直後：+n が 1.5 秒だけ出る（killNext の中で時間が進むので、撮る直前に 1 回足す）
  // クリア：ボスから始め、Lv 4 の終わり近く（節目の Lv 5 を越える）で倒す
  clear: { q: 'q=low&stage=1&set=boss&autostart&seed=7&noteach', store: { 'kazekiri.progress.v1': PROG({ st: { 1: { tries: 1, clears: 0, deaths: 0, maxSet: 11, bestSec: 0 } } }), 'kazekiri.meta.v1': META({ lv: 4, xp: 20, total: 120, tama: 160, first: {}, ms: {} }) },
    run: async (p) => { await tick(p, 8); await tick(p, 200); await killNext(p, 2); for (let i = 0; i < 40; i++) { const ph = await p.evaluate(() => window.RIDE.state.phase); if (ph === 'clear') break; await tick(p, 30); } await tick(p, 60); await wait(p, 400); for (let i = 0; i < 14; i++) { await tick(p, 30); await wait(p, 120); } await wait(p, 900); await tick(p, 1); } },
  clear_again: { q: 'q=low&stage=1&set=boss&autostart&seed=7&noteach', store: { 'kazekiri.progress.v1': PROG({ cleared: { 1: 1 }, skills: { mawari: 1 }, st: { 1: { tries: 3, clears: 1, deaths: 1, maxSet: 11, bestSec: 220 } } }), 'kazekiri.meta.v1': META({ lv: 10, xp: 40, total: 800, tama: 640, first: { 1: 1 }, ms: { 5: 1, 10: 1 }, tipStat: 1 }) },
    run: async (p) => { await tick(p, 8); await tick(p, 200); await killNext(p, 2); for (let i = 0; i < 40; i++) { const ph = await p.evaluate(() => window.RIDE.state.phase); if (ph === 'clear') break; await tick(p, 30); } await tick(p, 60); await wait(p, 400); for (let i = 0; i < 14; i++) { await tick(p, 30); await wait(p, 120); } await wait(p, 900); await tick(p, 1); } },
  lose: { q: 'q=low&stage=1&autostart&seed=7&noteach', store: { 'kazekiri.progress.v1': MID, 'kazekiri.meta.v1': META({ lv: 7, xp: 30, total: 300, tama: 420, ms: { 5: 1 } }) },
    run: async (p) => { await tick(p, 8); await tick(p, 200); await killNext(p, 2); await p.evaluate(() => { window.RIDE.combat.setPaused(true); window.RIDE.ui.defeat({ onRetry() {} }); }); for (let i = 0; i < 30; i++) { await tick(p, 20); await wait(p, 250); } await wait(p, 900); await tick(p, 1); } },
  shop: { q: 'q=low', store: { 'kazekiri.progress.v1': MID, 'kazekiri.meta.v1': META({}) }, run: async (p) => { await tick(p, 8); await wait(p, 1500); await p.evaluate(() => (document.querySelector('.kz-home .stat .tama') || { click: () => window.RIDE.home.openShop('home') }).click()); await wait(p, 1400); await tick(p, 1); } },
  shop_try: { q: 'q=low', store: { 'kazekiri.progress.v1': MID, 'kazekiri.meta.v1': META({}) }, run: async (p) => { await tick(p, 8); await wait(p, 1500); await p.evaluate(() => (document.querySelector('.kz-home .stat .tama') || { click: () => window.RIDE.home.openShop('home') }).click()); await wait(p, 1200); await p.evaluate(() => document.querySelectorAll('.mt-shop .buy')[1].click()); await wait(p, 900); await tick(p, 1); } },
  shop_dev: { q: 'q=low&dev', store: { 'kazekiri.progress.v1': MID, 'kazekiri.meta.v1': META({}) }, run: async (p) => { await tick(p, 8); await wait(p, 800); await p.evaluate(() => window.RIDE.dev.closePanel()); await wait(p, 800); await p.evaluate(() => (document.querySelector('.kz-home .stat .tama') || { click: () => window.RIDE.home.openShop('home') }).click()); await wait(p, 1200); await p.evaluate(() => document.querySelectorAll('.mt-shop .buy')[2].click()); await wait(p, 1500); await tick(p, 1); } },
  dev: { q: 'q=low&dev', store: { 'kazekiri.progress.v1': MID, 'kazekiri.meta.v1': META({}) }, run: async (p) => { await tick(p, 8); await wait(p, 1200); await p.evaluate(() => { const r = document.getElementById('devp'); const h = [...r.querySelectorAll('h3')].find((x) => /成長と通貨/.test(x.textContent)); if (h) r.scrollTop = h.offsetTop - 8; }); await wait(p, 300); } },
};
(async () => {
  const b = await launch(), rep = {};
  for (const [name, sc] of Object.entries(SCREENS)) { if (ONLY && !ONLY.includes(name)) continue;
    const init = `(() => { try { localStorage.clear(); const o = ${JSON.stringify(sc.store)}; for (const k in o) localStorage.setItem(k, o[k]); } catch (e) {} })()`;
    const { p, errs } = await open(b, 390, 844, 2, sc.q, { init });
    try { await sc.run(p); } catch (e) { errs.push('RUN ' + e.message); }
    const f = path.join(OUT, 'meta_' + name + '_390x844.jpg'); await p.screenshot({ path: f, type: 'jpeg', quality: 86 });
    rep[name] = { errs, audit: await audit(p).catch((e) => String(e)), meta: await p.evaluate(() => { const M = window.RIDE.meta; return M ? { lv: M.lv(), xp: M.xp(), tama: M.tama(), res: M.resState() && { kind: M.resState().kind, done: M.resState().done, s: M.resState().s } } : null; }).catch(() => null) };
    console.log(name, JSON.stringify(rep[name]));
    await p.close(); }
  fs.writeFileSync(path.join(OUT, 'meta_shots.json'), JSON.stringify(rep, null, 1)); await b.close();
})();
