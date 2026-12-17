// PF（docs/127 §8.34）：頁の頭から起動の始まり（loadInfo.t0）までの「js の読み」を割る。
//   取り（resource timing の js の数・最後の取り終わり・キャッシュ／網）と、同期の script の実行・module の評価（CPU の標本を js のファイルごとに）。
//   node tools/pf_jsload.js [query 既定 stage=3&card=1] [印]   環境変数 CPU（CDP で CPU を絞る倍、既定 1）・VIEW（既定 390x844）
const { open } = require('./harness'), path = require('path'), fs = require('fs');
const Q = process.argv[2] || 'stage=3&card=1', TAG = process.argv[3] || 'run', CPU = +(process.env.CPU || 1);
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const [VW, VH] = (process.env.VIEW || '390x844').split('x').map(Number); let cdp = null;
  const { p, errs } = await open(b, VW, VH, 1, `${Q}&bot=human&seed=7&q=low`, { live: true, pre: async (pg) => { const LAT = +(process.env.LAT || 0); if (LAT) await pg.route(/\.(js|mjs)(\?.*)?$/, async (rt) => { await new Promise((res) => setTimeout(res, LAT)); rt.fallback(); });   // LAT：js の取り 1 回ごとの遅れ（ms。網・sw の往復の代わり）
    cdp = await pg.context().newCDPSession(pg); if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU }); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start'); } });
  const r = await p.evaluate(() => { const li = window.__slice.loadInfo, res = performance.getEntriesByType('resource').filter((e) => /\.js(\?|$)/.test(e.name)), nav = performance.getEntriesByType('navigation')[0];
    const last = res.reduce((a, e) => Math.max(a, e.responseEnd), 0), cached = res.filter((e) => e.transferSize === 0).length;
    return { t0: li.t0, domInteractive: Math.round(nav.domInteractive), domContentLoaded: Math.round(nav.domContentLoadedEventStart), jsN: res.length, jsCached: cached, jsLastEnd: Math.round(last), jsFirstStart: Math.round(res.reduce((a, e) => Math.min(a, e.startTime), 1e9)), kb: Math.round(res.reduce((a, e) => a + (e.encodedBodySize || 0), 0) / 1024) }; });
  const { profile } = await cdp.send('Profiler.stop');
  // 標本を t0 までに限り、js のファイルごとの自分の時間（ms）
  const N = new Map(profile.nodes.map((n) => [n.id, n])); let t = profile.startTime; const first = profile.startTime; const per = new Map(); let tot = 0, idle = 0;
  // Profiler の時刻と頁の now の差：起動の始まりの boot 関数の最初の標本で合わせる
  const samp = profile.samples.map((id, i) => { t += profile.timeDeltas[i]; return [t / 1000, N.get(id)]; });
  const bs = samp.find(([, n]) => n.callFrame.functionName === 'boot' && /main\.js/.test(n.callFrame.url)); const off = bs ? bs[0] - r.t0 : first / 1000;
  for (const [ts, n] of samp) { const x = ts - off; if (x < 0 || x > r.t0) continue; tot++; const fn = n.callFrame.functionName; if (fn === '(idle)') { idle++; continue; } const u = (n.callFrame.url || fn).split('/').slice(-1)[0].replace(/\?.*$/, ''); per.set(u, (per.get(u) || 0) + 1); }
  const top = [...per].sort((a, c) => c[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${v}`);
  const out = Object.assign({ q: Q, cpu: CPU }, r, { samplesMs: tot, idleMs: idle, busyMs: tot - idle, top, errs: errs.slice(0, 3) });
  fs.writeFileSync(path.join(__dirname, '..', 'shots', 'perf', `pf_jsload_${TAG}.json`), JSON.stringify(out));
  console.log(JSON.stringify(out)); await b.close();
})();
