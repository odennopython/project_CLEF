// P2（docs/128 §9）：殻のページで「クリア → 次のステージ」を通しで撮り、測る。node tools/p2_shell_run.js [from=1] [印=run]
//   殻（shell.html）を live で開き、S<from> を遊んでから、クリアの時と同じ口（R.skFlow.next）で次へ。入れ替えの間 0.5 秒ごとに撮る。
//   出力：shots/p2/shell_<印>.jpg（コマの並び）、JSON（GPU の生きている量の和の峰：殻と各 iframe、JS heap の峰、殻の記録＝捨てた・用意ができた・入れ替えた秒、エラー）
const { open, launch, SLICE2 } = require('./harness'), { GPU_INIT } = require('./gpu_track'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const FROM = +(process.argv[2] || 1), TAG = process.argv[3] || 'run', OUT = path.join(SLICE2, 'shots', 'p2'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await launch();
  const CLEAR = !!process.env.CLEAR;   // CLEAR=1：ボスを倒してクリアの画面まで進め、触れて次へ（実の流れ）。無ければ遊びの途中からクリアの口で次へ
  const { p, errs } = await open(b, 390, 844, 1, `stage=${FROM}&autostart&bot=human&seed=7&q=high&noteach` + (CLEAR ? '&set=boss' : '') + (process.env.Q ? '&' + process.env.Q : ''), { shell: true, live: true, init: `(${GPU_INIT.toString()})()` });
  const pg = p.shellPage, cdp = await pg.context().newCDPSession(pg); await cdp.send('Performance.enable');
  const heap = async () => { const o = {}; for (const x of (await cdp.send('Performance.getMetrics')).metrics) o[x.name] = x.value; return +(o.JSHeapUsedSize / 1048576).toFixed(1); };
  const gpu = async () => { let s = 0; for (const fr of pg.frames()) s += await fr.evaluate(() => (window.__gpu ? window.__gpu.sum(0).liveMB : 0)).catch(() => 0); return +s.toFixed(1); };
  await pg.waitForTimeout(5000); const peak = { heapMB: 0, gpuMB: 0 }, rows = [], files = [];
  const take = async (lb) => { const r = { lb, t: +((Date.now() - t0) / 1000).toFixed(1), heapMB: await heap(), gpuMB: await gpu(), gt: await Promise.all(pg.frames().filter((f) => /\/slice2\/index\.html/.test(f.url())).map((f) => f.evaluate(() => (window.__slice && window.__slice.R ? +window.__slice.R.time.real.toFixed(2) : null)).catch(() => null))) }; /* gt：各 iframe の遊びの実時間（P1：前の遊びが読み込みの間も進むか） */ peak.heapMB = Math.max(peak.heapMB, r.heapMB); peak.gpuMB = Math.max(peak.gpuMB, r.gpuMB); rows.push(r); const f = path.join(OUT, `_sr_${TAG}_${files.length}.png`); await pg.screenshot({ path: f }); files.push(f); return r; };
  let t0 = Date.now(); await take('play');
  const ff = (n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, false); return window.RIDE.state.phase; }, n).catch(() => '');   // 早送り（live の swiftshader は 1 秒に数コマなので、倒れる・形態の替わりを描かずに進める）
  if (CLEAR) { for (let i = 0; i < 3 && (await ff(1)) !== 'clear'; i++) { for (let k = 0; k < 40; k++) { const ok = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && S.devKill ? S.devKill() : false; }).catch(() => false); if (ok) break; await ff(30); } for (let k = 0; k < 12 && (await ff(60)) !== 'clear'; k++); }
    await ff(240); await pg.waitForTimeout(1500); await take('clear'); const went = await p.evaluate(() => { const el = document.querySelector('#ui .stclear'); return !!(el && el._go && el._go()); }); if (!went) console.error('clear: 触れても進まない'); }   // クリアの画面は 1.6 秒（遊びの時間）経つまで触れても進まない   // クリアの画面に触れる
  else await p.evaluate(() => { try { sessionStorage.setItem('kz.card', '1'); } catch (e) { /* */ } window.RIDE.skFlow.next({ stage: window.RIDE.stages.n }); });   // クリアの時と同じ口
  t0 = Date.now(); let done = false;
  for (let i = 0; i < 120 && !done; i++) { await pg.waitForTimeout(i < 8 ? 250 : 600); await take('swap'); done = await pg.evaluate(() => !window.KZShell.busy).catch(() => false); }
  await pg.waitForTimeout(1500); await take('after');
  const newLoad = await p.evaluate(() => { const L = window.__slice; return L && L.loadInfo ? JSON.parse(JSON.stringify(L.loadInfo, (k, v) => (typeof v === 'number' ? Math.round(v) : v))) : null; }).catch(() => null);   // 次の遊びの起動の中身（絵の取得と解き・世界の組み立て・相手の組み立て等）
  const log = await pg.evaluate(() => window.KZShell.log.concat(sessionStorage.getItem('kz.fb') ? [{ fellBack: sessionStorage.getItem('kz.fb') }] : [])); const url = pg.url();
  const pick = files.length <= 10 ? files : files.filter((_, i) => i === 0 || i === files.length - 1 || i % Math.ceil(files.length / 8) === 0).slice(0, 10);
  const sheet = path.join(OUT, `shell_${TAG}.jpg`); execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet + '.png', ...pick], { env: Object.assign({}, process.env, { COLS: String(pick.length), H: '420' }) });
  execFileSync('python3', ['-c', `from PIL import Image; Image.open('${sheet}.png').convert('RGB').save('${sheet}', quality=82)`]); fs.unlinkSync(sheet + '.png'); for (const f of files) fs.unlinkSync(f);
  const res = { from: FROM, url, peak, shellLog: log, newLoad, rows, errs: errs.slice(0, 8) }; fs.writeFileSync(path.join(OUT, `shell_${TAG}.json`), JSON.stringify(res, null, 0));
  console.log(JSON.stringify({ from: FROM, url, peak, shellLog: log, newLoad, errs: res.errs })); await b.close(); })();
