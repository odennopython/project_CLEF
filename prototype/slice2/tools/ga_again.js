// GA：本当の 10 連（見本でない）の一覧を撮る。玉鋼が足りる時は「もう1回」が出る。node tools/ga_again.js <印> [玉鋼=1000]
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
const TAG = process.argv[2] || 'ga_again', TAMA = +(process.argv[3] || 1000);
const init = `(() => { if (window.name === 'kz-qa') return; window.name = 'kz-qa'; try { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1, 3: 1 }, st: {}, skills: { mawari: 1 } })); } catch (e) { /* */ } })();`;
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 2, 'q=low&seed=7', { init, live: true }); await p.waitForTimeout(2500);
  const r = await p.evaluate((n) => { const R = window.RIDE; R.meta.add('tama', n, 'dev'); const x = R.forge.buy(10); return x && x.ok ? x.res.length : 0; }, TAMA);
  await p.waitForTimeout(400); await p.evaluate(() => { const s = document.querySelector('.kz-gs .skip'); if (s) s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  await p.waitForSelector('.kz-gs .res.list.on', { timeout: 15000 }); await p.waitForTimeout(900);
  const st = await p.evaluate(() => ({ tama: window.RIDE.meta.get ? window.RIDE.meta.get('tama') : null, btns: [...document.querySelectorAll('.kz-gs .res.list button')].map((x) => x.textContent.trim()) }));
  await p.screenshot({ path: path.join(SLICE2, 'shots', 'ga', `${TAG}.png`) }); console.log(JSON.stringify({ tag: TAG, n: r, st, errs: errs.slice(0, 3) })); await b.close(); })();
