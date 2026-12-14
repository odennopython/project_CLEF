// TR（docs/156 §19.10）：起動（ホームの文書）の中身を割る。網の無い形（relserve を手元で、遅れ無し）で 1 回開き、
//   (1) 起動から ready までの CPU の見本（CDP Profiler）を、main.js の節目（crumbMark：world・vrm・hero・chars・ready）で段に分け、段ごとに関数・ファイルの自分の時間を出す。
//   (2) ホームが出た時に組んである program（renderer.info.programs）と、ホームの画を描く N コマで実際に使われた program（gl.useProgram）を突き合わせる。
//   node tools/tr_bootprof.js [印]   環境変数：Q（問い、既定 q=low&seed=7&noteach）・VW/VH（既定 195×422）・FR（ホームで数えるコマ、既定 60）
//   出力：shots/tr/bootprof_<印>.json。秒は headless の CPU（実機ではない）＝前と後の比べにだけ使う。
const path = require('path'), fs = require('fs');
const { serve } = require('./relserve');
const TAG = process.argv[2] || 'run', Q = process.env.Q || 'q=low&seed=7&noteach', VW = +(process.env.VW || 195), VH = +(process.env.VH || 422), FR = +(process.env.FR || 60);
const OUT = path.join(__dirname, '..', 'shots', 'tr'); fs.mkdirSync(OUT, { recursive: true });
const PORT = 8990 + Math.floor(Math.random() * 100);
const INIT = `(() => {
  try { if (!sessionStorage.getItem('bp.init')) { sessionStorage.setItem('bp.init', '1'); localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1 }, st: { 1: { tries: 1, maxSet: 11 } }, skills: { mawari: 1 }, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } })); localStorage.setItem('kazekiri.home.v1', '1'); localStorage.setItem('kazekiri.seen.card', '1'); localStorage.setItem('kazekiri.seen.snd', '1'); } } catch (e) {}
  const M = window.__bpM = [['nav', 0]];
  let sl; Object.defineProperty(window, '__slice', { configurable: true, get: () => sl, set: (v) => { sl = v; M.push(['slice', performance.now()]);
    let cm; try { Object.defineProperty(v, 'crumbMark', { configurable: true, get: () => cm, set: (f) => { cm = (ph) => { M.push([ph, performance.now()]); return f(ph); }; } }); } catch (e) {}
    let rd = v.ready; try { Object.defineProperty(v, 'ready', { configurable: true, get: () => rd, set: (x) => { rd = x; if (x) M.push(['readyFlag', performance.now()]); } }); } catch (e) {} } });
  // program の使い：useProgram で渡された WebGLProgram を数える（ホームの N コマの間だけ）
  const U = window.__bpU = { on: false, used: new Map() };
  const LK = window.__bpLink = []; if (window.WebGL2RenderingContext) { const P = WebGL2RenderingContext.prototype, lf = P.linkProgram; P.linkProgram = function (p) { LK.push([performance.now(), p]); return lf.call(this, p); }; }   // link した時刻（その program の）
  setInterval(() => { if (!window.__bpHome && document.querySelector('.kz-home.in')) window.__bpHome = performance.now(); }, 10);
  if (window.WebGL2RenderingContext) { const P = WebGL2RenderingContext.prototype, f = P.useProgram; P.useProgram = function (p) { if (U.on && p) U.used.set(p, (U.used.get(p) || 0) + 1); return f.call(this, p); }; }
})();`;
(async () => {
  const R = await serve(PORT);
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--host-resolver-rules=MAP fonts.googleapis.com 127.0.0.1:9, MAP fonts.gstatic.com 127.0.0.1:9'] });
  const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
  await page.goto(`http://127.0.0.1:${PORT}/project_CLEF/prototype/slice2/index.html?shell=0&nosw&${Q}`, { waitUntil: 'commit' });
  await cdp.send('Profiler.start'); const t0 = await page.evaluate(() => performance.now()).catch(() => 0);   // 見本の時刻とページの時刻を合わせる基準
  await page.waitForFunction(() => window.__slice && window.__slice.ready, null, { timeout: 300000, polling: 50 });
  const { profile: P } = await cdp.send('Profiler.stop');
  await page.waitForFunction(() => !!document.querySelector('.kz-home.in'), null, { timeout: 120000, polling: 100 }).catch(() => {});
  const marks = await page.evaluate(() => window.__bpM);
  // 見本を段へ：見本の時刻（µs、P.startTime からの累計）→ ページの ms（t0 から）
  const byId = new Map(P.nodes.map((n) => [n.id, n])); let tt = P.startTime; const seg = {}, segFile = {}, segFn = {};
  const ms = marks.filter((m) => m[0] !== 'nav').sort((a, b) => a[1] - b[1]);
  const segOf = (t) => { let s = 'boot'; for (const [k, at] of ms) if (t >= at) s = 'after_' + k; return s; };
  for (let i = 0; i < P.samples.length; i++) { tt += P.timeDeltas[i]; const tPage = t0 + (tt - P.startTime) / 1000, s = segOf(tPage), d = (P.timeDeltas[i + 1] || P.timeDeltas[i]) / 1000;
    const cf = byId.get(P.samples[i]).callFrame, file = (cf.url || '').replace(/^.*\//, '') || cf.functionName, fn = (cf.functionName || '(anon)') + ' ' + file + ':' + (cf.lineNumber + 1);
    seg[s] = (seg[s] || 0) + d; (segFile[s] = segFile[s] || {})[file] = (segFile[s][file] || 0) + d; (segFn[s] = segFn[s] || {})[fn] = (segFn[s][fn] || 0) + d; }
  const top = (o, n) => Object.entries(o || {}).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => [k, Math.round(v)]);
  const out = { tag: TAG, q: Q, view: VW + 'x' + VH, marks: marks.map(([k, v]) => [k, Math.round(v)]), segMs: Object.fromEntries(Object.entries(seg).map(([k, v]) => [k, Math.round(v)])), segFile: {}, segFn: {} };
  for (const s of Object.keys(seg)) { out.segFile[s] = top(segFile[s], 12); out.segFn[s] = top(segFn[s], 15); }
  // (2) program：今ある全部と、ホームの FR コマで使われた物
  await page.evaluate(() => { window.__bpU.used.clear(); window.__bpU.on = true; });
  await page.evaluate((n) => new Promise((res) => { let k = 0; const f = () => { if (++k >= n) res(); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), FR);
  out.progs = await page.evaluate(() => { const U = window.__bpU; U.on = false; const L = window.__slice, ps = L.renderer.info.programs || [];
    const who = new Map(); L.scene.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) { let pr = null; try { pr = L.renderer.properties.get(m).currentProgram; } catch (e) { pr = null; } if (!pr) continue; const a = who.get(pr) || []; if (a.length < 3) a.push((o.name || o.type) + '/' + (m.name || m.type) + (o.visible ? '' : '(隠)')); who.set(pr, a); } });   // その program を使う物（3 つまで）
    const lt = new Map(window.__bpLink.map(([t, p]) => [p, t])), H = window.__bpHome || 0, RD = (window.__bpM.find((m) => m[0] === 'ready') || [0, 0])[1];
    return ps.map((p) => ({ link: Math.round(lt.get(p.program) || -1), when: !lt.has(p.program) ? '?' : lt.get(p.program) < RD ? 'beforeReady' : lt.get(p.program) <= H ? 'readyToHome' : 'afterHome', name: p.name || '', key: String(p.cacheKey || '').split(',').slice(0, 3).join(','), used: U.used.get(p.program) || 0, uses: p.usedTimes, who: who.get(p) || [] })); });
  out.progN = out.progs.length; out.progUsed = out.progs.filter((p) => p.used > 0).length;
  out.unused = out.progs.filter((p) => !p.used).map((p) => p.when + ' ' + p.link + 'ms ' + p.name + ' ' + p.key + ' ← ' + p.who.join(' | '));
  out.home = await page.evaluate(() => Math.round(window.__bpHome || 0)); out.when = {}; for (const p of out.progs) { const k = p.when + (p.used ? ':used' : ':unused'); out.when[k] = (out.when[k] || 0) + 1; }
  fs.writeFileSync(path.join(OUT, `bootprof_${TAG}.json`), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ marks: out.marks, home: out.home, segMs: out.segMs, progN: out.progN, progUsed: out.progUsed, when: out.when }));
  await b.close(); await R.close();
})().catch((e) => { console.error(e); process.exit(1); });
