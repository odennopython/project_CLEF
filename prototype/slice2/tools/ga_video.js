// GA：作り直した演出（forge_show.js）を、時刻を決めて一定の間隔で撮り、短い動画（mp4）と止めたコマの並び（jpg）にする。
//   node tools/ga_video.js <印> <段の並び（例 3）> [fps=15] [並びのコマの秒（例 0.3,1.1,2.0,2.7,3.1,3.8,4.6,5.4）]
//   RES='[{"tier":0,"id":"mumei","isNew":false,"togi":12,"refund":0}]' で結果をそのまま渡す（かぶり・上限を撮る）。IDS=刀の id,…（段の並びと同じ数）で刀を決める。iPhone の縦（390×844、dpr2）。R.forgeShow._clock で時刻を進める（実時間に頼らない＝headless でも滑らか）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const TAG = process.argv[2] || 'v', TIERS = (process.argv[3] || '3').split(',').map(Number), FPS = +(process.argv[4] || 15), PICK = process.argv[5] ? process.argv[5].split(',').map(Number) : null;
const OUT = path.join(SLICE2, 'shots', 'ga'), TMP = path.join(OUT, '_v_' + TAG); fs.mkdirSync(TMP, { recursive: true });
const init = `(() => { if (window.name === 'kz-qa') return; window.name = 'kz-qa'; try { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1, 3: 1 }, st: {}, skills: { mawari: 1 } })); } catch (e) { /* */ } })();`;
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 2, 'q=low&seed=7', { init, live: true }); await p.waitForTimeout(2500); if (process.env.NOTEXT) await p.evaluate(() => { window.__noText = true; });
  const pl = await p.evaluate(([T, IDS, RES]) => { const F = window.RIDE.forgeShow; F._clock = 0; if (window.RIDE.forgeOsame) window.RIDE.forgeOsame._clock = 0; if (window.__noText) { F._noText = true; const st = document.createElement('style'); st.textContent = '.kz-gs .mei,.kz-gs .res,.kz-gs .skip{visibility:hidden!important}'; document.head.appendChild(st); } const g = window.RIDE.forge.demo(T, RES ? { res: RES } : IDS ? { ids: IDS.slice() } : {}); return g && g.pl ? { tRes: g.pl.tRes, beats: g.pl.beats } : null; }, [TIERS, process.env.IDS ? process.env.IDS.split(',') : null, process.env.RES ? JSON.parse(process.env.RES) : null]);
  if (!pl) throw new Error('新しい演出が出ない');
  const raf = () => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const end = pl.tRes + 1.2, files = []; let i = 0;
  for (let t = 0; t <= end + 1e-6; t += 1 / FPS, i++) { await p.evaluate((t) => { window.RIDE.forgeShow._clock = t; if (window.RIDE.forgeOsame) window.RIDE.forgeOsame._clock = t; }, t); await raf(); const f = path.join(TMP, String(i).padStart(4, '0') + '.jpg'); await p.screenshot({ path: f, type: 'jpeg', quality: 86 }); files.push([t, f]); }
  const mp4 = path.join(OUT, `${TAG}.mp4`); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(TMP, '%04d.jpg'), '-vf', 'scale=390:844', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '24', mp4]);
  const want = PICK || [0.3, pl.beats[0] + 0.05, pl.beats[1] + 0.05, pl.beats[Math.max(0, pl.beats.length - 5)] + 0.05, pl.beats[pl.beats.length - 4] + 0.15, pl.beats[pl.beats.length - 3] + 0.4, pl.beats[pl.beats.length - 2] + 0.3, pl.tRes + 0.6];
  const pick = want.map((wt) => files.reduce((a, c) => (Math.abs(c[0] - wt) < Math.abs(a[0] - wt) ? c : a))[1]);
  const sheet = path.join(OUT, `${TAG}.jpg`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet + '.png', ...pick], { env: Object.assign({}, process.env, { COLS: '4', H: '640' }) });
  execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('${sheet}.png').convert('RGB'); im.save('${sheet}', quality=84)`]); fs.unlinkSync(sheet + '.png');
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(JSON.stringify({ tag: TAG, tiers: TIERS, frames: files.length, tRes: +pl.tRes.toFixed(2), beats: pl.beats.map((v) => +v.toFixed(2)), picked: want.map((v) => +v.toFixed(2)), mp4: path.relative(SLICE2, mp4), sheet: path.relative(SLICE2, sheet), errs: errs.slice(0, 4) })); await b.close(); })();
