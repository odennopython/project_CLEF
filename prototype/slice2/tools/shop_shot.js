// 店（玉鋼の購入）の画を撮る。node tools/shop_shot.js <印> [dev=0|1] [押す行=-1]
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
const TAG = process.argv[2] || 'shop', DEV = process.argv[3] === '1', PRESS = +(process.argv[4] || -1);
const init = `(() => { if (window.name === 'kz-qa') return; window.name = 'kz-qa'; try { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1, 3: 1 }, st: {}, skills: { mawari: 1 } })); } catch (e) { /* */ } })();`;
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 2, 'q=low&seed=7' + (DEV ? '&dev=1' : ''), { init, live: true }); await p.waitForTimeout(2500);
  await p.evaluate(() => window.RIDE.meta.openShop()); await p.waitForTimeout(900);
  if (PRESS >= 0) { await p.evaluate((i) => { const b = document.querySelectorAll('.mt-shop .buy')[i]; if (b) b.click(); }, PRESS); await p.waitForTimeout(700); }
  const st = await p.evaluate(() => ({ rows: [...document.querySelectorAll('.mt-shop .pk')].map((r) => r.innerText.replace(/\s+/g, ' ').trim()), msg: (document.querySelector('.mt-shop .msg') || {}).textContent }));
  await p.screenshot({ path: path.join(SLICE2, 'shots', 'ga', `${TAG}.png`) }); console.log(JSON.stringify({ tag: TAG, st, errs: errs.slice(0, 3) })); await b.close(); })();
