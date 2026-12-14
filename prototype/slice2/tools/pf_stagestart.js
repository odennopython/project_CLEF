// PF（docs/127 §8.29・docs/156 §19 の描きの側）：ステージ選択で選んだ後の頁（?stage=N&card=1＝章の札）で、札に触れてから 10 秒の本体の止まりと、その時の GL の仕事。
//   node tools/pf_stagestart.js <stage 1..7> [札を見ている秒=1.5] [印]   環境変数：VIEW（既定 390x844）・Q（足す問い）・KZ_SHELL=1（殻を通す）
//   ・live（rAF で回す）で開き、章の札が出てから WAIT 秒待って、本物の指（mouse.click）で札に触れる。warmSpread（perf2.js）は札の間（phase＝title）だけ走るので、早く触れるほど組み残しが始まりへ回る。
//   ・本体の止まり：longtask（50ms 超の仕事）を PerformanceObserver で取る。swiftshader の描き（GPU の過程）は本体の外なので、rAF の間（描きを含む）とは別に数える。
//   ・GL の仕事：compileShader・linkProgram・getProgramParameter（組み立ての待ち）・texImage2D 等（上げ）の ms を、触れた時から 0.1 秒ごとの箱に足す。longtask と時刻で重ねる。
//   ・出力：1 行の JSON。shots/perf/pf_stagestart_<stage>_<印>.json
const { open } = require('./harness'), path = require('path'), fs = require('fs');
const ST = process.argv[2] || '1', WAIT = +(process.argv[3] || 1.5), TAG = process.argv[4] || 'run';
const INIT = () => `(() => {
  const G = window.__pg = { lt: [], bins: {}, t0: null, prog: 0 };
  const bin = (k, ms) => { if (G.t0 == null) { G.pre = G.pre || {}; G.pre[k] = (G.pre[k] || 0) + ms; return; } const b = Math.floor((performance.now() - G.t0) / 100); const o = G.bins[b] || (G.bins[b] = {}); o[k] = (o[k] || 0) + ms; };
  const wrap = (P, k, key) => { const f = P && P[k]; if (!f) return; P[k] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { bin(key, performance.now() - t); if (key === 'link') G.prog++; } }; };
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) { if (!C) continue; const P = C.prototype; wrap(P, 'compileShader', 'comp'); wrap(P, 'linkProgram', 'link'); wrap(P, 'getProgramParameter', 'gpp');
    for (const k of ['texImage2D', 'texSubImage2D', 'texStorage2D', 'compressedTexImage2D', 'compressedTexSubImage2D', 'texImage3D', 'texSubImage3D', 'generateMipmap']) wrap(P, k, 'tex'); wrap(P, 'readPixels', 'read'); }
  if (${process.env.GLALL === '1'}) { const P = WebGL2RenderingContext.prototype; G.gla = {}; for (const k of Object.getOwnPropertyNames(P)) { let f; try { f = P[k]; } catch (e) { continue; } if (typeof f !== 'function' || k === 'constructor') continue; P[k] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { const d = performance.now() - t; if (G.t0 != null && t - G.t0 < 5000 && d > 0.2) { const o = G.gla[k] || (G.gla[k] = [0, 0, 0]); o[0] += d; o[1]++; o[2] = Math.max(o[2], d); } } }; } }   // GLALL=1：押してから 1.5 秒の gl の呼び出しを名ごとに（0.2ms 超の物）
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) G.lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  const raf = () => { if (G.t0 != null) { (G.raf || (G.raf = [])).push(performance.now() - G.t0); const L = window.__slice, n = L && L.renderer && L.renderer.info.programs ? L.renderer.info.programs.length : 0; if (G.np != null && n > G.np) { bin('newProg', n - G.np); const ps = L.renderer.info.programs; for (let i = G.np; i < n; i++) { let u = ''; try { const gl = L.renderer.getContext(), sh = gl.getAttachedShaders(ps[i].program); const src = sh.map((x) => gl.getShaderSource(x)).join('\\n'); u = [...new Set((src.match(/uniform\\s+\\w+\\s+(\\w+)/g) || []).map((m) => m.split(/\\s+/).pop()))].filter((n) => !/^(modelMatrix|modelViewMatrix|projectionMatrix|viewMatrix|normalMatrix|cameraPosition|isOrthographic)$/.test(n)).slice(0, 8).join(','); } catch (e) { u = 'x'; } (G.pn || (G.pn = [])).push([+((performance.now() - G.t0) / 1000).toFixed(2), ps[i].name || '', String(ps[i].cacheKey).slice(0, 12), u]); } } G.np = n; } requestAnimationFrame(raf); }; requestAnimationFrame(raf);
})();`;
const BT = { cdp: null, ev: [] };
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--enable-blink-features=LongTaskTiming'] });
  const [VW, VH] = (process.env.VIEW || '390x844').split('x').map(Number);
  const { p, errs } = await open(b, VW, VH, 1, `stage=${ST}&card=1&bot=human&seed=7&q=low${process.env.Q ? '&' + process.env.Q : ''}`, { live: true, init: INIT(), pre: process.env.TRACEBOOT === '1' ? async (pg) => { BT.cdp = await pg.context().newCDPSession(pg); BT.cdp.on('Tracing.dataCollected', (e) => { for (const x of e.value) if (x.ph === 'M' || x.ph === 'B' || x.ph === 'E' || (x.ph === 'X' && x.dur >= 300)) BT.ev.push(x); }); await BT.cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'gpu', 'cc', 'toplevel', 'v8.execute'] } }); } : undefined });
  await p.waitForFunction(() => !!document.querySelector('.kz-card.in'), null, { timeout: 120000, polling: 100 }).catch(() => errs.push('no card'));
  const cardAt = await p.evaluate(() => (window.__pg.cardAt = performance.now()));
  if (BT.cdp) { const done = new Promise((r) => BT.cdp.once('Tracing.tracingComplete', r)); await BT.cdp.send('Tracing.end'); await done; const tev = BT.ev;
    const nm = {}; for (const e of tev) if (e.ph === 'M' && e.name === 'thread_name') nm[e.pid + ':' + e.tid] = e.args.name;
    const cnt = {}; for (const e of tev) { const k = e.pid + ':' + e.tid; if (nm[k] === 'CrRendererMain') cnt[k] = (cnt[k] || 0) + 1; }
    const main = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0], M = tev.filter((e) => e.pid + ':' + e.tid === main && e.ph === 'X');
    { const st = []; for (const e of tev) { if (e.pid + ':' + e.tid !== main) continue; if (e.ph === 'B') st.push(e); else if (e.ph === 'E' && st.length) { const b = st.pop(); if (e.ts - b.ts >= 300) M.push({ name: b.name, ts: b.ts, dur: e.ts - b.ts, ph: 'X' }); } } }
    const T = M.filter((e) => e.name === 'ThreadControllerImpl::RunTask' && e.dur > 300000).sort((a, b) => b.dur - a.dur).slice(0, 3);
    const W = M.filter((e) => /WaitForGetOffset/.test(e.name));
    BT.out = T.map((t) => { let w = 0; for (const x of W) if (x.ts >= t.ts && x.ts <= t.ts + t.dur) w += x.dur; const agg = {}; for (const e of M) if (e !== t && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur + 1) agg[e.name] = (agg[e.name] || 0) + e.dur; return { ms: Math.round(t.dur / 1000), wait: Math.round(w / 1000), top: Object.entries(agg).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, d]) => k + ' ' + Math.round(d / 1000)) }; }); }
  const TR = process.env.TRACE === '1'; let trc = null, tev = [];   // 札が出た所から取り、押した時に console.timeStamp('PF_TAP') で印を付ける
  if (TR) { trc = await (p.shellPage || p).context().newCDPSession(p.shellPage || p); trc.on('Tracing.dataCollected', (e) => { for (const x of e.value) if (x.ph === 'M' || x.ph === 'B' || x.ph === 'E' || (x.ph === 'X' && x.dur >= 300) || x.name === 'TimeStamp') tev.push(x); }); await trc.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'gpu', 'cc', 'toplevel'] } }); }
  await new Promise((r) => setTimeout(r, WAIT * 1000));
  const diag = await p.evaluate(() => { const L = window.__slice, r = L.renderer, out = []; L.scene.traverse((o) => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) if ((m.isShaderMaterial || /^F00/.test(m.name)) && !r.properties.get(m).currentProgram) { let top = o; while (top.parent && top.parent !== L.scene) top = top.parent; const who = top === (L.hero && L.hero.root) ? 'hero' : top === (L.enemy && L.enemy.root) ? 'enemy' : (top.name || top.type);  let vis = true; for (let x = o; x; x = x.parent) if (!x.visible) vis = false; out.push([m.name || Object.keys(m.uniforms || {}).slice(0, 4).join(','), o.type, o.visible, vis, who]); } }); return out; });
  const warm0 = await p.evaluate(() => { const L = window.__slice, w = L.warm; window.__pg.t0 = performance.now(); window.__pg.prog0 = window.__pg.prog; return w ? { n: w.n, done: w.done, first: w.first, stop: w.stop, mk: w.mk || 0 } : (L.precompile || null); });
  const cdp = process.env.PROF === '0' ? null : await (p.shellPage || p).context().newCDPSession(p.shellPage || p);
  if (cdp) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); await cdp.send('Profiler.start'); }
  if (TR) await p.evaluate(() => console.timeStamp('PF_TAP'));
  const pg = p.shellPage || p; await pg.mouse.click(VW / 2, VH * 0.6);
  await new Promise((r) => setTimeout(r, 12000));
  const r = await p.evaluate(() => { const G = window.__pg, L = window.__slice, R = L.R;
    const ltc = G.lt.filter(([s]) => s >= G.cardAt && s < G.t0 - 50).map(([s, d]) => Math.round(d)); const lt = G.lt.filter(([s]) => s >= G.t0 - 50).map(([s, d]) => { const a = Math.floor((s - G.t0) / 100), z = Math.floor((s + d - G.t0) / 100), gl = {}; for (let i = a; i <= z; i++) for (const k in (G.bins[i] || {})) gl[k] = +((gl[k] || 0) + G.bins[i][k]).toFixed(1); return { at: +((s - G.t0) / 1000).toFixed(2), ms: Math.round(d), gl }; });
    const tot = {}; for (const i in G.bins) for (const k in G.bins[i]) tot[k] = +((tot[k] || 0) + G.bins[i][k]).toFixed(1);
    const ra = G.raf || [], gaps = ra.slice(1).map((t, i) => t - ra[i]).filter((x, i) => ra[i + 1] <= 10000); const sg = gaps.slice().sort((a, b) => a - b);
    const ltp = G.lt.filter(([s]) => s < G.cardAt).map(([s, d]) => Math.round(d)); return { switchLog: L.switchLog, seam: L.SEAM && { nightMs: L.SEAM.nightMs }, pre: { p1: L.loadInfo.pre1, p2: L.loadInfo.pre2, readyMs: L.loadInfo.readyMs, ltMax: Math.max(0, ...ltp), lt100: ltp.filter((d) => d > 100).length, ltSum: ltp.reduce((a, b) => a + b, 0) }, gla: G.gla && Object.entries(G.gla).sort((a, b) => b[1][0] - a[1][0]).slice(0, 12).map(([k, v]) => k + ' ' + v[0].toFixed(1) + 'ms ×' + v[1] + ' max ' + v[2].toFixed(1)), ltCard: { n: ltc.length, over100: ltc.filter((d) => d > 100).length, max: Math.max(0, ...ltc) }, li: { enemyDeferMs: L.loadInfo && L.loadInfo.enemyDeferMs, warmAt: L.warm && L.warm.at }, progNames: G.pn || [], phase: R.state.phase, newProgs: G.prog - G.prog0, glAfter: tot, glBefore: G.pre, lt10: lt.filter((x) => x.at <= 10), rafN: gaps.length, rafMed: +(sg[sg.length >> 1] || 0).toFixed(1), rafMax: +(sg[sg.length - 1] || 0).toFixed(1), warmEnd: L.warm ? { n: L.warm.n, done: L.warm.done, ms: L.warm.ms, mk: L.warm.mk, variants: L.warm.variants, vdone: L.warm.vdone } : null };
  });
  if (cdp) { const { profile } = await cdp.send('Profiler.stop'); const t0 = await p.evaluate(() => window.__pg.t0 + performance.timeOrigin);
    // 標本の時刻（μs、Profiler の時計）を頁の時計に合わせる：最初の標本＝profile.startTime。頁の t0 との差は、押す前に始めたので、最初の longtask の重なりで合わせず、壁の時計で近似する
    const N = new Map(profile.nodes.map((n) => [n.id, n])), par = new Map(); for (const n of profile.nodes) for (const c of n.children || []) par.set(c, n.id);
    const name = (id) => { const n = N.get(id), f = n.callFrame; return (f.functionName || '(anon)') + '@' + (f.url || '').split('/').pop() + ':' + (f.lineNumber + 1); };
    const chain = (id) => { const a = []; for (let x = id, k = 0; x && k < 4; x = par.get(x), k++) { const f = N.get(x).callFrame; if (f.functionName === '(root)') break; a.push(name(x)); } return a.join(' ← '); };
    let t = profile.startTime; const samp = profile.samples.map((id, i) => { t += profile.timeDeltas[i]; return [t, id]; });
    r.profT0 = profile.startTime; r.lt10.forEach((x) => { x.top = []; });
    const wall0 = samp.length ? samp[0][0] : 0;   // 押す直前に始めた＝最初の標本 ≈ 押した時（ずれは数 ms）
    for (const x of r.lt10) { const a = wall0 + x.at * 1e6, z = a + x.ms * 1000, c = new Map(); for (const [ts, id] of samp) if (ts >= a && ts <= z) { const k = chain(id); c.set(k, (c.get(k) || 0) + 1); } x.top = [...c].sort((u, v) => v[1] - u[1]).slice(0, 5).map(([k, n]) => n + 'ms ' + k); } }
  let split = null;
  if (trc) { const done = new Promise((r) => trc.once('Tracing.tracingComplete', r)); await trc.send('Tracing.end'); await done;
    // 本体の文書の主な糸（CrRendererMain のうち事の多い物）で、50ms 超の仕事を「描き終わりの待ち（WaitForGetOffset）」と「本体の仕事（own）」に分ける
    const nm = {}; for (const e of tev) if (e.ph === 'M' && e.name === 'thread_name') nm[e.pid + ':' + e.tid] = e.args.name;
    const cnt = {}; for (const e of tev) { const k = e.pid + ':' + e.tid; if (nm[k] === 'CrRendererMain') cnt[k] = (cnt[k] || 0) + 1; }
    const main = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0], M = tev.filter((e) => e.pid + ':' + e.tid === main && e.ph === 'X');
    { const st = []; for (const e of tev) { if (e.pid + ':' + e.tid !== main) continue; if (e.ph === 'B') st.push(e); else if (e.ph === 'E' && st.length) { const b = st.pop(); if (e.ts - b.ts >= 300) M.push({ name: b.name, ts: b.ts, dur: e.ts - b.ts, ph: 'X' }); } } }   // B/E の対も X に
    const tap = (tev.find((e) => e.name === 'TimeStamp' && e.args && e.args.data && e.args.data.message === 'PF_TAP') || {}).ts;
    const W = M.filter((e) => e.name === 'CommandBufferProxyImpl::WaitForGetOffset').sort((a, b) => a.ts - b.ts);
    const rows = M.filter((e) => e.name === 'ThreadControllerImpl::RunTask' && e.dur > 50000).map((t) => { let w = 0; for (const x of W) { if (x.ts > t.ts + t.dur) break; if (x.ts >= t.ts) w += x.dur; } return { at: +((t.ts - tap) / 1e6).toFixed(2), ms: Math.round(t.dur / 1000), wait: Math.round(w / 1000), own: Math.round((t.dur - w) / 1000) }; });
    const sum = (a) => { const w = a.map((r) => r.wait).sort((x, y) => x - y); return { n: a.length, own100: a.filter((r) => r.own > 100).length, own50: a.filter((r) => r.own > 50).length, ownMax: Math.max(0, ...a.map((r) => r.own)), wait200: a.filter((r) => r.wait > 200).length, waitMed: w[w.length >> 1] || 0, waitMax: w[w.length - 1] || 0 }; };
    for (const r of rows) if (r.at >= -0.5 && r.at <= 10 && (r.own > 50 || r.wait > 200)) { const t0 = tap + r.at * 1e6, t1 = t0 + r.ms * 1000, agg = {}; for (const e of M) if (e.ts >= t0 - 1 && e.ts + e.dur <= t1 + 1 && !/RunTask|BeginMainFrame|WaitForGetOffset|WaitForCmd|CommandBufferHelper::Finish/.test(e.name)) agg[e.name] = (agg[e.name] || 0) + e.dur; r.top = Object.entries(agg).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, d]) => k + ' ' + Math.round(d / 1000)); }
    split = { card: sum(rows.filter((r) => r.at < 0)), start: sum(rows.filter((r) => r.at >= 0 && r.at <= 10)), big: rows.filter((r) => r.at >= -0.5 && r.at <= 10 && (r.own > 50 || r.wait > 200)) }; }
  const out = Object.assign({ boot: BT.out, split, diag, stage: ST, wait: WAIT, shell: process.env.KZ_SHELL === '1', cardS: +(cardAt / 1000).toFixed(2), warm0 }, r, { drawProgs: r.newProgs - Math.max(0, ((r.warmEnd && r.warmEnd.mk) || 0) - ((warm0 && warm0.mk) || 0)), over100: r.lt10.filter((x) => x.ms > 100).length, maxLt: Math.max(0, ...r.lt10.map((x) => x.ms)), errs: errs.slice(0, 5) });
  fs.writeFileSync(path.join(__dirname, '..', 'shots', 'perf', `pf_stagestart_${ST}_${TAG}.json`), JSON.stringify(out));
  console.log(JSON.stringify(out));
  await b.close();
})();
