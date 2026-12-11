// 鍛冶の割合の鍵（docs/135 §16）を撮る：クリアしたステージ（既定 1）で鍛冶場と提供割合の画面。node tools/ga_lock.js <印> [クリア=1] [見た段=]
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
const TAG = process.argv[2] || 'lock', CL = (process.argv[3] || '1').split(',').filter(Boolean).map(Number), SEEN = process.argv[4];
const init = `(() => { if (window.name === 'kz-qa') return; window.name = 'kz-qa'; try { localStorage.clear(); sessionStorage.clear(); const c = {}; ${JSON.stringify(CL)}.forEach((n) => c[n] = 1); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: c, st: {}, skills: { mawari: 1 } })); localStorage.setItem('kazekiri.home.v1', '1'); ${SEEN != null ? `localStorage.setItem('kazekiri.forge.open.v1', ${JSON.stringify(JSON.stringify(SEEN.split(',').filter(Boolean).map(Number)))});` : ''} } catch (e) { /* */ } })();`;
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 2, 'q=low&seed=7', { init, live: true }); await p.waitForTimeout(2500);
  await p.evaluate(() => { window.RIDE.meta.add('tama', 600, 'dev'); window.RIDE.forge.openForge(); }); await p.waitForTimeout(+(process.env.AT || 450));
  await p.screenshot({ path: path.join(SLICE2, 'shots', 'ga', `${TAG}_a.png`) });
  const st = await p.evaluate(() => ({ cells: [...document.querySelectorAll('.kz-fg .rt5 > div')].map((d) => d.textContent.replace(/\s+/g, ' ').trim()), unlocked: window.RIDE.forge.unlocked(), fly: document.querySelectorAll('.kz-fg .rt5 .lkm.fly').length }));
  await p.waitForTimeout(1500); await p.evaluate(() => window.RIDE.forge.openRates()); await p.waitForTimeout(700);
  await p.screenshot({ path: path.join(SLICE2, 'shots', 'ga', `${TAG}_b.png`) });
  const rs = await p.evaluate(() => [...document.querySelectorAll('.kz-rates summary')].map((d) => d.textContent.replace(/\s+/g, ' ').trim()));
  console.log(JSON.stringify({ tag: TAG, st, rs, errs: errs.slice(0, 3) })); await b.close(); })();
