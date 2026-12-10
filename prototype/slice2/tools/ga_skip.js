// GA：演出の途中でスキップを押した時の画を撮る。node tools/ga_skip.js <印> <段の並び> [押す秒=1.0]
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
const TAG = process.argv[2] || 'skip', TIERS = (process.argv[3] || '3').split(',').map(Number), AT = +(process.argv[4] || 1.0);
const init = `(() => { if (window.name === 'kz-qa') return; window.name = 'kz-qa'; try { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1, 3: 1 }, st: {}, skills: { mawari: 1 } })); } catch (e) { /* */ } })();`;
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 2, 'q=low&seed=7', { init, live: true }); await p.waitForTimeout(2500);
  const raf = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await p.evaluate(([T, AT]) => { const F = window.RIDE.forgeShow; F._clock = AT; window.RIDE.forge.demo(T); }, [TIERS, AT]); await raf();
  const r = await p.evaluate(() => { const s = document.querySelector('.kz-gs .skip'); if (!s) return null; s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return true; }); await raf(); await p.waitForTimeout(700); await raf();
  const st = await p.evaluate(() => ({ res: !!document.querySelector('.kz-gs .res.on'), skipShown: !!(document.querySelector('.kz-gs .skip') && document.querySelector('.kz-gs .skip').style.display !== 'none') }));
  await p.screenshot({ path: path.join(SLICE2, 'shots', 'ga', `${TAG}.png`) }); console.log(JSON.stringify({ tag: TAG, pressed: r, st, errs: errs.slice(0, 3) })); await b.close(); })();
