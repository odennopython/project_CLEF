// 鍛冶場の長い仕事を測る（docs/127）。node tools/perf_forge.js [名=forge]   環境変数 Q（足す問い。例 'perf=0'）、CPU（既定 4）
//   ホーム（?manual＝3D の毎コマを止めて、鍛冶場の仕事だけを見る）で、鍛冶場を開く → 一振り打つ（演出を最後まで見る）→ 戻る → 十振り打つ → 戻る。
//   本体のスレッドの長い仕事（longtask：50ms 超）を全部記録し、CPU の標本で中身の上位を付ける。rAF の間隔も残す（swiftshader の描画が混ざるので参考）。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const NAME = process.argv[2] || 'forge', CPU = +(process.env.CPU || 4), OUT = path.join(SLICE2, 'shots', 'perf'); fs.mkdirSync(OUT, { recursive: true });
const init = `(() => { if (window.name === 'kz-pf') return; window.name = 'kz-pf'; try { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1 }, st: {}, skills: { mawari: 1 }, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } })); } catch (e) {} })();`;
const clickText = (p, re, scope) => p.evaluate(([re, scope]) => { const b = [...document.querySelectorAll((scope || '') + ' button')].filter((x) => x.offsetParent !== null || x.closest('.kz-show')).find((x) => new RegExp(re).test(x.textContent)); if (!b) return false; b.click(); return true; }, [re, scope]);
(async () => {
  const b = await launch(); const { p, errs } = await open(b, 195, 422, 1, 'q=low&seed=7' + (process.env.Q ? '&' + process.env.Q : ''), { init });   // manual：3D の毎コマは回さない（遊びの 3D は perf_hitch で測る）。鍛冶場の演出は自前の rAF と CSS で動く
  await p.waitForTimeout(4000); await p.evaluate(() => window.RIDE.meta.add('tama', 3000, 'dev'));
  await p.evaluate(() => { const P = window.__pf = { lt: [], raf: [], mark: [] }; new PerformanceObserver((l) => { for (const e of l.getEntries()) P.lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] });
    let last = performance.now(); const f = (t) => { P.raf.push(+(t - last).toFixed(1)); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); P.m = (k) => P.mark.push([k, Math.round(performance.now())]); });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start');
  const sync = await p.evaluate(() => (function __phSync() { const a = performance.now(); while (performance.now() - a < 3); return a; })());
  const mk = (k) => p.evaluate((k) => window.__pf.m(k), k);
  await mk('open'); if (!await clickText(p, '鍛冶場', '.kz-home')) await p.evaluate(() => window.RIDE.forge.openForge()); await p.waitForTimeout(3000);
  for (const [k, re] of [['one', '一振り|1 ?回打つ'], ['ten', '十振り|10連|10 回打つ']]) {
    await mk(k); if (!await clickText(p, re, '.kz-sheet:not(.out)')) { console.error('打つボタンが無い', re); continue; }
    let res = false; for (let i = 0; i < 120 && !res; i++) { await p.waitForTimeout(500); res = await p.evaluate(() => !!document.querySelector('.kz-show .res')); if (!res && i > 40) await p.evaluate(() => { const e = document.querySelector('.kz-show'); if (e) { e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); e.click(); } }); }
    await mk(k + ':res'); await p.waitForTimeout(1500);
    await p.evaluate(() => { const b = [...document.querySelectorAll('.kz-show .res button')].find((x) => x.textContent.trim() === '戻る'); if (b) { b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); b.click(); } });
    await p.waitForTimeout(2500); }
  await mk('end'); console.error('cardStat', JSON.stringify(await p.evaluate(() => window.RIDE.forge.cardStat)));
  const { profile } = await cdp.send('Profiler.stop'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const P = await p.evaluate(() => window.__pf);
  // 標本で長い仕事の中身
  const nodes = new Map(); for (const n of profile.nodes) nodes.set(n.id, n); const par = new Map(); for (const n of profile.nodes) for (const c of n.children || []) par.set(c, n.id);
  let t = profile.startTime, syncUs = null; const ts = []; for (let i = 0; i < profile.samples.length; i++) { t += profile.timeDeltas[i]; ts.push(t); if (syncUs === null && nodes.get(profile.samples[i]).callFrame.functionName === '__phSync') syncUs = t; }
  const base = syncUs / 1000 - sync, phase = (tm) => { let k = 'before'; for (const [n, at] of P.mark) if (tm >= at) k = n; return k; };
  const long = P.lt.filter((x) => x[1] > 50).map(([st, du]) => { const by = {}; for (let i = 0; i < ts.length; i++) { const tm = ts[i] / 1000 - base; if (tm < st || tm > st + du) continue; let x = profile.samples[i], ch = []; for (let k = 0; k < 10 && x; k++) { const f = nodes.get(x).callFrame; if (f.url && /slice2\/js\//.test(f.url)) ch.push((f.functionName || 'anon') + ':' + (f.lineNumber + 1) + '@' + f.url.split('/').pop()); x = par.get(x); } const nm = nodes.get(profile.samples[i]).callFrame.functionName; if (/^\(idle\)|^\(program\)$/.test(nm)) continue; const key = (nm || 'anon') + (ch.length ? ' ← ' + ch.slice(0, 3).join(' ← ') : ''); by[key] = (by[key] || 0) + 1; }
    return { at: phase(st), ms: du, top: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => k + ' ×' + v) }; });
  const rs = P.raf.slice().sort((a, b) => a - b), pct = (q) => rs[Math.min(rs.length - 1, Math.floor(rs.length * q))];
  const out = { q: process.env.Q || '', cpu: CPU, raf: { n: rs.length, med: pct(0.5), p95: pct(0.95), p99: pct(0.99), max: rs[rs.length - 1] }, long: { n50: long.length, n100: long.filter((x) => x.ms > 100).length, max: Math.max(0, ...long.map((x) => x.ms)), sum: long.reduce((s, x) => s + x.ms, 0) }, list: long.sort((a, b) => b.ms - a.ms), errs };
  fs.writeFileSync(path.join(OUT, NAME + '.json'), JSON.stringify(out, null, 1)); console.log(JSON.stringify(Object.assign({}, out, { list: out.list.slice(0, 12) }), null, 1)); await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
