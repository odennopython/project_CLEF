// P2（docs/128 §19）：殻の入れ替えの間、主のスレッドの時間をどの関数が使っているかを CPU のプロファイルで集める。node tools/p2_swap_prof.js [from=1] [秒=20]
//   次の iframe の作り（P1 の受け持ち）が前の遊びの道のコマを止めている所を、関数と URL の自己時間で並べる
const { open, launch } = require('./harness');
const FROM = process.argv[2] || '1', SEC = +(process.argv[3] || 20);
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `stage=${FROM}&autostart&bot=human&seed=7&q=high&noteach` + (process.env.Q ? '&' + process.env.Q : ''), { shell: true, live: true });
  const pg = p.shellPage, cdp = await pg.context().newCDPSession(pg); await pg.waitForTimeout(5000);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
  await p.evaluate(() => { try { sessionStorage.setItem('kz.card', '1'); } catch (e) { /* */ } window.RIDE.skFlow.next({ stage: window.RIDE.stages.n }); });
  await pg.waitForTimeout(SEC * 1000); const { profile } = await cdp.send('Profiler.stop');
  const byId = new Map(profile.nodes.map((n) => [n.id, n])), self = new Map(), dt = profile.timeDeltas; let tot = 0;
  for (let i = 0; i < profile.samples.length; i++) { const n = byId.get(profile.samples[i]), cf = n.callFrame, d = (dt[i] || 0) / 1000; tot += d; const k = (cf.functionName || '(anon)') + ' ' + (cf.url || '').split('/').slice(-1)[0] + ':' + (cf.lineNumber + 1); self.set(k, (self.get(k) || 0) + d); }
  const par = new Map(); for (const n of profile.nodes) for (const c of n.children || []) par.set(c, n); const callers = {}; for (let i = 0; i < profile.samples.length; i++) { let n = byId.get(profile.samples[i]); if (!/^(drawImage|getImageData|getProgramParameter|createObjectURL)$/.test(n.callFrame.functionName)) continue; const nm = n.callFrame.functionName; const chain = []; let q = par.get(n.id); while (q && chain.length < (+process.env.DEPTH || 3)) { chain.push((q.callFrame.functionName || '(anon)') + ' ' + (q.callFrame.url || '').split('/').slice(-1)[0] + ':' + (q.callFrame.lineNumber + 1)); q = par.get(q.id); } const k = nm + ' <- ' + chain.join(' <- '); callers[k] = (callers[k] || 0) + (dt[i] || 0) / 1000; }
  const top = [...self.entries()].sort((a, c) => c[1] - a[1]).slice(0, 30).map(([k, ms]) => [k, Math.round(ms)]);
  console.log(JSON.stringify({ totMs: Math.round(tot), top, callers: Object.entries(callers).sort((a, c) => c[1] - a[1]).slice(0, 10).map(([k, v]) => [k, Math.round(v)]), errs: errs.slice(0, 3) }, null, 0)); await b.close(); })();
