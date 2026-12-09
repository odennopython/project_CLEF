// K3（docs/125 §15）：初回の流れの場面を撮る。node tools/k3_shots.js <印> [名,…] → shots/k3/<印>_<名>.jpg
//   card_first（新しい保存の起動：章の札と音の印）・second（S1 で負けた後の 2 回目の起動＝また札）・home_dead（ホームを開いた印あり・負けたことがある＝修練だけ）
//   home_s1（S1 クリアの後の最初のホーム：入口が吹き込む途中）・home_s1_end（吹き込みの後）・home_s1_again（2 回目＝吹き込まない）・lose2（同じ所で 2 回目の負け＝副に修練）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const TAG = process.argv[2] || 'after', ONLY = process.argv[3] ? process.argv[3].split(',') : null, OUT = path.join(SLICE2, 'shots', 'k3'); fs.mkdirSync(OUT, { recursive: true });
const PROG = (o) => JSON.stringify(Object.assign({ v: 1, cleared: {}, st: {}, skills: {}, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } }, o));
const META = (o) => JSON.stringify(Object.assign({ v: 1, lv: 1, xp: 0, total: 0, tama: 0, first: {}, ms: {}, ringBest: 0, bought: 0 }, o));
const DEAD = PROG({ st: { 1: { tries: 2, clears: 0, deaths: 2, maxSet: 3, bestSec: 0 } } });
const S1 = PROG({ cleared: { 1: 1 }, skills: { mawari: 1 }, st: { 1: { tries: 2, clears: 1, deaths: 1, maxSet: 11, bestSec: 230 } } });
const S1M = META({ lv: 6, xp: 40, total: 700, tama: 493, first: { 1: 1 }, ms: { 5: 1 }, tipStat: 1 });
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const freeze = (p, sel, ms) => p.evaluate(([sel, ms]) => { document.querySelectorAll(sel).forEach((e) => e.getAnimations().forEach((a) => { a.pause(); a.currentTime = ms; })); }, [sel, ms]);
const SC = {
  card_first: { q: 'q=low', store: {}, run: async (p) => { await tick(p, 8); await p.waitForTimeout(1500); await tick(p, 1); await freeze(p, '.kz-snd', 1400); } },   // 撮影の時計は速いので、動きをその時刻で止めて撮る
  second: { q: 'q=low', store: { 'kazekiri.progress.v1': DEAD, 'kazekiri.seen.card': '1', 'kazekiri.seen.snd': '1' }, run: async (p) => { await tick(p, 8); await p.waitForTimeout(2600); await tick(p, 1); } },
  home_dead: { q: 'q=low', store: { 'kazekiri.progress.v1': DEAD, 'kazekiri.home.v1': '1', 'kazekiri.ent.v1': '{}', 'kazekiri.meta.v1': META({ lv: 1, xp: 30, total: 30, tama: 10 }) }, run: async (p) => { await tick(p, 8); await p.waitForTimeout(2600); await tick(p, 1); } },
  home_s1: { q: 'q=low', store: { 'kazekiri.progress.v1': S1, 'kazekiri.meta.v1': S1M, 'kazekiri.ent.v1': '{}' }, run: async (p) => { await tick(p, 8); await p.waitForTimeout(1800); await tick(p, 1); await freeze(p, '.kz-home .ent.arrive', 1350); } },
  home_s1_end: { q: 'q=low', store: { 'kazekiri.progress.v1': S1, 'kazekiri.meta.v1': S1M, 'kazekiri.ent.v1': '{}' }, run: async (p) => { await tick(p, 8); await p.waitForTimeout(3400); await tick(p, 1); } },
  home_s1_again: { q: 'q=low', store: { 'kazekiri.progress.v1': S1, 'kazekiri.meta.v1': S1M, 'kazekiri.ent.v1': '{"forge":1,"dojo":1,"stage":2}' }, run: async (p) => { await tick(p, 8); await p.waitForTimeout(1250); await tick(p, 1); } },
  lose2: { q: 'q=low&stage=1&autostart&seed=7&noteach', store: { 'kazekiri.progress.v1': DEAD, 'kazekiri.home.v1': '1', 'kazekiri.lose.v1': '{"k":"1:1","c":1}' },
    run: async (p) => { await tick(p, 8); await tick(p, 200); await p.evaluate(() => { window.RIDE.combat.setPaused(true); window.RIDE.ui.defeat({ onRetry() {} }); }); for (let i = 0; i < 30; i++) { await tick(p, 20); await p.waitForTimeout(200); } await p.waitForTimeout(700); await tick(p, 1); } },
};
(async () => { const b = await launch();
  for (const [name, sc] of Object.entries(SC)) { if (ONLY && !ONLY.includes(name)) continue;
    const init = `(() => { try { if (!sessionStorage.getItem('__k')) { localStorage.clear(); const o = ${JSON.stringify(sc.store)}; for (const k in o) localStorage.setItem(k, o[k]); sessionStorage.setItem('__k', '1'); } } catch (e) {} })()`;
    const { p, errs } = await open(b, 390, 844, 2, sc.q, { init });
    try { await sc.run(p); } catch (e) { errs.push('RUN ' + e.message); }
    await p.screenshot({ path: path.join(OUT, `${TAG}_${name}.jpg`), type: 'jpeg', quality: 84 });
    const st = await p.evaluate(() => ({ kind: window.RIDE.home.kind(), ents: [...document.querySelectorAll('.kz-home .ent')].map((e) => e.dataset.id + (e.classList.contains('arrive') ? '*' : '') + (e.querySelector('.new') ? '•' : '')).join(' '), lose: [...document.querySelectorAll('.kz-lose .acts button')].map((b) => b.textContent.trim()).join('|'), seen: localStorage.getItem('kazekiri.ent.v1') }));
    console.log(name, 'errs=' + errs.length, JSON.stringify(st), errs.slice(0, 2).join(' / ').slice(0, 200)); await p.context().close(); }
  await b.close(); })();
