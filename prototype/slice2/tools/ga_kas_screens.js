// 重ねの段の灯りを、刀の詳細と主人公の画面で撮る（docs/135 §19）。node tools/ga_kas_screens.js [印]
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
const TAG = process.argv[2] || 'ga_kas_screens';
const init = `(() => { if (window.name === 'kz-qa') return; window.name = 'kz-qa'; try { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1 }, st: {}, skills: { mawari: 1 } })); localStorage.setItem('kazekiri.home.v1', '1');
  localStorage.setItem('kazekiri.swords.v1', JSON.stringify({ v: 1, own: { mumei: { n: 1, togi: 0, at: 0 }, shigure: { n: 3, togi: 0, at: 1 }, nagi: { n: 9, togi: 4, at: 2 } }, eq: 'shigure', pulls: 0, cK: 0, cJ: 0, tK: 0, tJ: 0, seen: 0, log: [] })); } catch (e) { /* */ } })();`;
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 2, 'q=low&seed=7', { init, live: true }); await p.waitForTimeout(2500);
  const shots = [];
  for (const [k, fn] of [['hero', () => window.RIDE.heroScreen.open('home')], ['shigure', () => window.RIDE.forge.openDetail('shigure')], ['nagi', () => window.RIDE.forge.openDetail('nagi')]]) {
    await p.evaluate(fn); await p.waitForTimeout(900); const f = path.join(SLICE2, 'shots', 'ga', `_${k}.png`); await p.screenshot({ path: f }); shots.push(f);
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].reverse().find((x) => /戻る|閉じる/.test(x.textContent) && x.offsetParent); if (b) b.click(); }); await p.waitForTimeout(600); }
  const st = await p.evaluate(() => ({ kas: [...document.querySelectorAll('.kas')].length, k: ['shigure', 'nagi'].map((id) => window.RIDE.swords.kas(id)) }));
  require('child_process').execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...shots.flatMap((f) => ['-i', f]), '-filter_complex', shots.map((_, i) => `[${i}]scale=390:-1[s${i}]`).join(';') + ';' + shots.map((_, i) => `[s${i}]`).join('') + `hstack=${shots.length}`, '-q:v', '3', path.join(SLICE2, 'shots', 'ga', TAG + '.jpg')]);
  for (const f of shots) require('fs').unlinkSync(f);
  console.log(JSON.stringify({ tag: TAG, st, errs: errs.slice(0, 3) })); await b.close(); })();
