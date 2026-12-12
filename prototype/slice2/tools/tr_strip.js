// TR（docs/149 §3）：クリアの画面で「ホーム」を押してから、遊びの時間の刻みで撮る（読み直さずに戻るホーム）。node tools/tr_strip.js [印]
//   手で 1 コマずつ進めて毎コマ描く（溶かしの写しは描いたコマで取る）。→ shots/tr/strip_home_<印>.jpg（1600px 以下）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const TAG = process.argv[2] || 'after', OUT = path.join(SLICE2, 'shots', 'tr'); fs.mkdirSync(OUT, { recursive: true });
const AT = (process.env.AT || '0,0.05,0.1,0.2,0.3,0.45,0.7,1.0,1.5,2.0').split(',').map(Number);
const init = `if (!sessionStorage.getItem('tr.init')) { sessionStorage.setItem('tr.init', '1'); try { localStorage.clear(); localStorage.setItem('kazekiri.home.v1', '1'); localStorage.setItem('kazekiri.seen.card', '1'); } catch (e) {} }`;
(async () => { const b = await launch();
  const { p, errs } = await open(b, 390, 844, 1, 'stage=1&set=boss&autostart&bot=human&seed=7&q=low&noteach' + (process.env.Q ? '&' + process.env.Q : ''), { init });
  const tick = (n, every) => p.evaluate(([n, e]) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1 || (e && i % e === e - 1)); return window.RIDE.state.phase; }, [n, every || 0]);
  for (let k = 0; k < 40; k++) { const ok = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && S.devKill ? S.devKill() : false; }); if (ok) break; await tick(30); }
  for (let k = 0; k < 20 && (await tick(60)) !== 'clear'; k++); await tick(400, 20); await p.evaluate(() => window.RIDE.meta.resultSkip && window.RIDE.meta.resultSkip()); await tick(120, 10);
  const files = []; const shot = async () => { const f = path.join(OUT, `_st_${TAG}_${files.length}.png`); await p.screenshot({ path: f }); files.push(f); };
  await tick(1, 1); await shot();   // 押す前
  const ok = await p.evaluate(() => { const b = [...document.querySelectorAll('.acts .go')].find((x) => /ホーム/.test(x.textContent)); if (!b) return false; b.click(); return true; });
  let t = 0; for (const at of AT) { const n = Math.round((at - t) * 60); if (n > 0) await tick(n, 1); t = at; await shot(); }
  const st = await p.evaluate(() => ({ kind: window.RIDE.home.kind(), phase: window.RIDE.state.phase }));
  const sheet = path.join(OUT, `strip_home_${TAG}.jpg`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet + '.png', ...files], { env: Object.assign({}, process.env, { COLS: String(Math.ceil(files.length / 2)), H: '360' }) });
  execFileSync('python3', ['-c', `from PIL import Image\nim=Image.open('${sheet}.png').convert('RGB')\nif im.width>1600: im=im.resize((1600,round(im.height*1600/im.width)),Image.LANCZOS)\nim.save('${sheet}',quality=82)`]); fs.unlinkSync(sheet + '.png'); for (const f of files) fs.unlinkSync(f);
  console.log(JSON.stringify({ ok, st, at: ['押す前', ...AT], out: sheet, errs: errs.slice(0, 4) })); await b.close(); })();
