// ui_shots.js（docs/91 §6）：遊びの外の画面を端末の大きさごとに撮る（shots/ui/）。console の error・warning と、44pt に満たない触れる所、横のはみ出しを数える。
//   node tools/ui_shots.js [390x844,430x932,375x667] [画面の名,…]
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const KEY = 'kazekiri.progress.v1';
const prog = (o) => JSON.stringify(Object.assign({ v: 1, cleared: {}, st: {}, skills: {}, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } }, o));
const MID = prog({ cleared: { 1: 1, 2: 1 }, st: { 1: { tries: 3, clears: 1, deaths: 2, maxSet: 11, bestSec: 201 }, 2: { tries: 2, clears: 1, deaths: 1, maxSet: 11, bestSec: 240 }, 3: { tries: 2, clears: 0, deaths: 2, maxSet: 7, bestSec: 0 } }, skills: { mawari: 1, kazenori: 1 }, ring: { best: 4, fights: 22, tries: 3, deaths: 3 } });
const SIZES = (process.argv[2] || '390x844,430x932,375x667').split(',').map((s) => s.split('x').map(Number));
const ONLY = process.argv[3] ? process.argv[3].split(',') : null;
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const wait = (p, ms) => p.waitForTimeout(ms);
// 触れる所（button）の大きさ・はみ出し・題名の位置
const audit = (p) => p.evaluate(() => { const vw = innerWidth, out = { small: [], overflow: [], n: 0 };
  document.querySelectorAll('#ui .kz button, .kz-exit').forEach((b) => { const r = b.getBoundingClientRect(), cs = getComputedStyle(b); if (!r.width || cs.visibility === 'hidden' || b.closest('[style*="visibility: hidden"]')) return; out.n++;
    if (r.height < 43.5 || r.width < 43.5) out.small.push((b.textContent || b.getAttribute('aria-label') || b.className).trim().slice(0, 12) + ' ' + Math.round(r.width) + '×' + Math.round(r.height));
    if (r.right > vw + 0.5 || r.left < -0.5) out.overflow.push((b.textContent || '').trim().slice(0, 12)); });
  document.querySelectorAll('#ui .kz *').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && (r.right > vw + 1) && getComputedStyle(e).position !== 'fixed') out.overflow.push(e.className && String(e.className).slice(0, 20)); });
  out.overflow = [...new Set(out.overflow)].slice(0, 6); return out; });
const SCREENS = {
  splash: { q: 'q=low', store: null, run: async (p) => { await p.evaluate(() => { const i = document.querySelector('#splash .sp-line i'); i.style.transition = 'none'; i.style.transform = 'scaleX(.46)'; }); await wait(p, 1300); } },
  home_fresh: { q: 'q=low', store: null, run: async (p) => { await tick(p, 8); await wait(p, 1900); await tick(p, 1); } },
  home_mid: { q: 'q=low', store: MID, run: async (p) => { await tick(p, 8); await wait(p, 1900); await tick(p, 1); } },
  select: { q: 'q=low', store: MID, run: async (p) => { await tick(p, 8); await wait(p, 1500); await p.evaluate(() => [...document.querySelectorAll('.kz-home .subs button')].find((b) => b.textContent === '景を巡る').click()); await wait(p, 1400); await tick(p, 1); } },
  select_s5: { q: 'q=low', store: MID, run: async (p) => { await tick(p, 8); await wait(p, 1500); await p.evaluate(() => [...document.querySelectorAll('.kz-home .subs button')].find((b) => b.textContent === '景を巡る').click()); await wait(p, 900); await p.evaluate(() => document.querySelectorAll('.kz-row')[1].click()); await wait(p, 1200); await tick(p, 1); } },
  select_fresh: { q: 'q=low', store: null, run: async (p) => { await tick(p, 8); await wait(p, 1500); await p.evaluate(() => [...document.querySelectorAll('.kz-home .subs button')].find((b) => b.textContent === '景を巡る').click()); await wait(p, 1400); await tick(p, 1); } },
  settings: { q: 'q=low', store: MID, run: async (p) => { await tick(p, 8); await wait(p, 1500); await p.evaluate(() => [...document.querySelectorAll('.kz-home .subs button')].find((b) => b.textContent === '設定').click()); await wait(p, 1400); await tick(p, 1); } },
  credits: { q: 'q=low', store: MID, run: async (p) => { await tick(p, 8); await wait(p, 1500); await p.evaluate(() => [...document.querySelectorAll('.kz-home .subs button')].find((b) => b.textContent === '設定').click()); await wait(p, 700); await p.evaluate(() => [...document.querySelectorAll('.kz-set button')].find((b) => b.textContent === '見る').click()); await wait(p, 1500); await tick(p, 1); } },
  card: { q: 'q=low&stage=3&cp=5&card=1', store: MID, run: async (p) => { await tick(p, 8); await wait(p, 2400); await tick(p, 1); } },
  pause: { q: 'q=low&stage=3&autostart&seed=7', store: MID, run: async (p) => { await tick(p, 8); await wait(p, 300); await tick(p, 200); await p.evaluate(() => window.RIDE.ui.doPause()); await wait(p, 1400); await tick(p, 1); } },
  defeat: { q: 'q=low&autostart&seed=7', store: MID, run: async (p) => { await tick(p, 8); await tick(p, 120); await p.evaluate(() => window.RIDE.ui.defeat({ onRetry() {} })); for (let i = 0; i < 6; i++) { await tick(p, 20); await wait(p, 400); } } },
  rot: { q: 'q=low', store: MID, land: true, run: async (p) => { await tick(p, 8); await wait(p, 1800); } },
};
(async () => {
  const b = await launch(); const res = [];
  for (const [w, h] of SIZES) for (const [id, S] of Object.entries(SCREENS)) {
    if (ONLY && !ONLY.includes(id)) continue;
    const init = `(() => { try { localStorage.clear(); sessionStorage.clear(); ${S.store ? `localStorage.setItem('${KEY}', ${JSON.stringify(S.store)});` : ''} } catch (e) {} })();`;
    const W = S.land ? h : w, Hh = S.land ? w : h;
    const { p, errs } = await open(b, W, Hh, 2, S.q, { init });
    await S.run(p);
    const a = await audit(p);
    const file = `ui_${id}_${w}x${h}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots/ui', file), quality: 88, type: 'jpeg' });
    const info = await p.evaluate(() => ({ kind: window.RIDE.home && window.RIDE.home.kind(), calls: (window.__slice.info || {}).calls, tris: (window.__slice.info || {}).tris, tex: (window.__slice.info || {}).textures }));
    const r = Object.assign({ id, size: w + 'x' + h, errs: errs.length ? errs.slice(0, 3) : 0 }, info, a); res.push(r); console.log(JSON.stringify(r));
    await p.context().close();
  }
  fs.writeFileSync(path.join(SLICE2, 'shots/ui', 'ui_shots.json'), JSON.stringify(res, null, 1)); await b.close();
})();
