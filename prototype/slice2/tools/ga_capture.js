// GA（鍛冶場のガチャ演出の作り直し）：演出を通しで撮る。node tools/ga_capture.js <印> [段の並び（例 0 / 3 / 0,0,1,0,2,0,0,1,0,3）] [間隔秒=0.5]
//   R.forge.demo で段を決めて演出を出し、結果の画面（.kz-show .res）が出るまで一定の間隔で撮って 1 枚に並べる。iPhone の縦（390×844、dpr2）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const TAG = process.argv[2] || 'ga', TIERS = (process.argv[3] || '0').split(',').map(Number), DT = +(process.argv[4] || 0.5), OUT = path.join(SLICE2, 'shots', 'ga'); fs.mkdirSync(OUT, { recursive: true });
const init = `(() => { if (window.name === 'kz-qa') return; window.name = 'kz-qa'; try { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1, 3: 1 }, st: {}, skills: { mawari: 1 } })); } catch (e) { /* */ } })();`;
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 2, 'q=low&seed=7' + (process.env.Q ? '&' + process.env.Q : ''), { init, live: true }); await p.waitForTimeout(2500);
  await p.evaluate((T) => { window.__gaT0 = performance.now(); window.RIDE.forge.demo(T); }, TIERS);
  const files = [], times = []; const t0 = Date.now(); let resAt = null;
  for (let i = 0; i < 60; i++) { const f = path.join(OUT, `_${TAG}_${i}.png`); await p.screenshot({ path: f }); files.push(f); const st = await p.evaluate(() => ({ t: (performance.now() - window.__gaT0) / 1000, res: !!document.querySelector('.kz-show .res, .kz-gs .res.on') }));
    times.push(+st.t.toFixed(1)); if (st.res) { if (resAt == null) resAt = st.t; else break; } await p.waitForTimeout(Math.max(0, DT * 1000 - 120)); }
  const pick = files.length <= 12 ? files : files.filter((_, i) => i % Math.ceil(files.length / 12) === 0 || i === files.length - 1);
  const sheet = path.join(OUT, `${TAG}.jpg`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet + '.png', ...pick], { env: Object.assign({}, process.env, { COLS: String(Math.min(6, pick.length)), H: '600' }) });
  execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('${sheet}.png').convert('RGB'); im.save('${sheet}', quality=84)`]); fs.unlinkSync(sheet + '.png');
  fs.copyFileSync(files[files.length - 1], path.join(OUT, `${TAG}_res.png`)); for (const f of files) fs.unlinkSync(f);
  console.log(JSON.stringify({ tag: TAG, tiers: TIERS, frames: files.length, times: pick.map((f) => times[files.indexOf(f)]), resAt: resAt && +resAt.toFixed(1), errs: errs.slice(0, 4) })); await b.close(); })();
