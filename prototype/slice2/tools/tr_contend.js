// TR（docs/156 §12）：殻の入れ替え（S1 → S2）が headless で遅いのは、前の遊び（道を走って描き続ける）と次の iframe の読み込みが
//   swiftshader（GPU の代わりの CPU）と本線を取り合うためか、を測る。node tools/tr_contend.js [nodraw]
//   nodraw：前の遊びに ?trnodraw を付ける（殻が次を読む間、道を描かない＝画は止まる。測るためだけの旗）
//   出力：プロセスの種類ごとの CPU 時間（CDP SystemInfo.getProcessInfo）の、入れ替えの始めから次の用意まで・入れ替え終わりまでの増え、殻の記録、次の文書の起動の内訳
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const ND = process.argv[2] === 'nodraw', OUT = path.join(SLICE2, 'shots', 'tr'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await launch(); const bc = await b.newBrowserCDPSession();
  const cpu = async () => { const { processInfo } = await bc.send('SystemInfo.getProcessInfo'); const o = {}; for (const x of processInfo) o[x.type] = +((o[x.type] || 0) + x.cpuTime).toFixed(2); return o; };
  const { p, errs } = await open(b, 390, 844, 1, 'stage=1&autostart&bot=human&seed=7&q=low&noteach' + (ND ? '&trnodraw' : ''), { shell: true, live: true });
  const pg = p.shellPage; await pg.waitForTimeout(5000);
  const c0 = await cpu(), t0 = Date.now();
  await p.evaluate(() => { try { sessionStorage.setItem('kz.card', '1'); } catch (e) { /* */ } window.RIDE.skFlow.next({ stage: window.RIDE.stages.n }); });   // クリアの時と同じ口
  let cR = null, tR = null; for (let i = 0; i < 600; i++) { await pg.waitForTimeout(250); const lg = await pg.evaluate(() => window.KZShell.log.slice()); if (!cR && lg.some((x) => x.ready != null)) { cR = await cpu(); tR = (Date.now() - t0) / 1000; } if (lg.some((x) => x.swapped != null)) break; }
  const c1 = await cpu(), t1 = (Date.now() - t0) / 1000; const d = (a, z) => { const o = {}; for (const k of Object.keys(z)) o[k] = +((z[k] || 0) - (a[k] || 0)).toFixed(1); return o; };
  const log = await pg.evaluate(() => window.KZShell.log);
  const brk = await p.evaluate(() => { const L = window.__slice || {}, li = L.loadInfo || {}, r = performance.getEntriesByType('resource'), js = r.filter((e) => /\.js(\?|$)/.test(e.name)).reduce((a, e) => Math.max(a, e.responseEnd), 0); return { jsFetched: +(js / 1000).toFixed(2), worldMs: li.worldMs, charsMs: li.charsMs, tex: li.tex && li.tex.ms }; }).catch(() => null);
  const out = { nodraw: ND, wall: { toReady: tR && +tR.toFixed(1), toSwap: +t1.toFixed(1) }, cpuToReady: cR && d(c0, cR), cpuToSwap: d(c0, c1), shellLog: log, newDoc: brk, errs: errs.slice(0, 4) };
  fs.writeFileSync(path.join(OUT, `contend_${ND ? 'nodraw' : 'draw'}.json`), JSON.stringify(out)); console.log(JSON.stringify(out)); await b.close(); })();
