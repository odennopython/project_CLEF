// PF（docs/127 §8.33）：起動（頁の頭から ready まで）の JS の標本を、区間（js の読み・世界・人物の読み・人物の組み立て・ready）ごとに、関数と js のファイルの自分の時間で割る。
//   node tools/pf_bootprof.js [query 既定 stage=3&card=1] [印]   live・殻なし・195x422。標本は 0.5ms おき
const { open } = require('./harness'), path = require('path'), fs = require('fs');
const Q = process.argv[2] || 'stage=3&card=1', TAG = process.argv[3] || 'run';
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  let cdp = null;
  const { p, errs } = await open(b, 195, 422, 1, `${Q}&bot=human&seed=7&q=low`, { live: true, pre: async (pg) => { cdp = await pg.context().newCDPSession(pg); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start'); } });
  const li = await p.evaluate(() => { const L = window.__slice; return Object.assign({ origin: performance.timeOrigin }, L.loadInfo); });
  const { profile } = await cdp.send('Profiler.stop');
  // 標本の時刻（μs、Profiler の時計）は performance.now と同じ単調な時計（Chromium）。頁の now(ms)＝ts/1000 − origin の差は、最初の標本で合わせず、そのまま ms として扱う
  const N = new Map(profile.nodes.map((n) => [n.id, n])); const par = new Map(); for (const n of profile.nodes) for (const c of n.children || []) par.set(c, n.id);
  const nm = (n) => { const f = n.callFrame; return (f.functionName || '(anon)') + '@' + (f.url || '').split('/').pop() + ':' + (f.lineNumber + 1); };
  const file = (n) => { const u = n.callFrame.url || ''; return u ? u.split('/').slice(-2).join('/') : n.callFrame.functionName; };
  let t = profile.startTime; const samp = profile.samples.map((id, i) => { t += profile.timeDeltas[i]; return [t / 1000, N.get(id)]; });
  // 頁の now(ms) に合わせる：Profiler の時刻は TimeTicks（μs）。performance.now は timeOrigin からの ms。両者の差を ready の印で合わせられないので、t0（起動の始まり）の前後を標本の中の main.js の boot の始まりで合わせる
  const bootStart = samp.find(([, n]) => /main\.js/.test(n.callFrame.url || '') && n.callFrame.functionName === 'boot'); const off = bootStart ? bootStart[0] - li.t0 : 0;
  const cuts = [['js', -1e9, li.t0], ['world', li.t0, li.t0 + li.worldMs], ['vrm', li.t0 + li.worldMs, li.t0 + li.vrmMs], ['chars', li.t0 + li.vrmMs, li.t0 + li.charsMs], ['ready', li.t0 + li.charsMs, li.t0 + li.charsMs + 400]];
  const out = { q: Q, li: { t0: li.t0, worldMs: li.worldMs, vrmMs: li.vrmMs, charsMs: li.charsMs }, seg: {} };
  for (const [k, a, z] of cuts) { const fn = new Map(), fl = new Map(); let n = 0, idle = 0;
    for (const [ts, node] of samp) { const x = ts - off; if (x < a || x >= z) continue; n++; const f = node.callFrame.functionName; if (f === '(idle)') { idle++; continue; } fn.set(nm(node), (fn.get(nm(node)) || 0) + 1); fl.set(file(node), (fl.get(file(node)) || 0) + 1); }
    const top = (m) => [...m].sort((u, v) => v[1] - u[1]).slice(0, 12).map(([s, c]) => (c * 0.5).toFixed(0) + 'ms ' + s);
    // 含み（その関数の中で使った時間）：js/ の関数だけ、1 標本につき 1 度
    const inc = new Map(); for (const [ts, node] of samp) { const x = ts - off; if (x < a || x >= z || node.callFrame.functionName === '(idle)') continue; const seen = new Set(); for (let q = node.id; q; q = par.get(q)) { const nn = N.get(q), u = nn.callFrame.url || ''; if (!/\/js\//.test(u)) continue; const k = nm(nn); if (!seen.has(k)) { seen.add(k); inc.set(k, (inc.get(k) || 0) + 1); } } }
    out.seg[k] = { ms: Math.round(z - Math.max(a, 0)), samples: n, idleMs: Math.round(idle * 0.5), fn: top(fn), files: top(fl), inc: [...inc].sort((u, v) => v[1] - u[1]).slice(0, 30).map(([s2, c]) => (c * 0.5).toFixed(0) + 'ms ' + s2) }; }
  fs.writeFileSync(path.join(__dirname, '..', 'shots', 'perf', `pf_bootprof_${TAG}.json`), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ q: Q, li: out.li, errs: errs.slice(0, 3) }));
  for (const [k, v] of Object.entries(out.seg)) { console.log(`== ${k} ${v.ms}ms 標本 ${v.samples} 待ち ${v.idleMs}ms`); console.log('  files: ' + v.files.slice(0, 8).join(' | ')); console.log('  fn:    ' + v.fn.slice(0, 8).join(' | ')); }
  await b.close();
})();
