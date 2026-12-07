// 途中落ちの調査（docs/78 §44）：ステージを bot で通しで流し、戦いが終わるたびに「増えている物」を数える。
//   node tools/leak_run.js [stage=1] [game秒の上限=700]   環境変数 Q（画質、既定 low）・BOT（human）・SEED（7）・X（URL に足す）
//   数える物：JS ヒープ（GC 後）・DOM ノード・イベントリスナ・renderer.info（geometries/textures/programs）・描画先（RT）の数と MB・
//   setTimeout/setInterval の未解決数・canvas の生成数・AudioNode（作った数・start したが stop していない音源）・IndexedDB の書き込み
const { open, launch } = require('./harness'), { execSync } = require('child_process');
// Chromium の各プロセスの RSS（MB）：renderer（JS・canvas・デコード済み画像）と GPU プロセス（swiftshader の GL 資源がここに載る＝実機の GPU メモリの近似。値は絶対値でなく増え方を見る）
const rss = () => { const o = { renderer: 0, gpu: 0, other: 0 }; try { for (const l of execSync('ps -eo rss,args', { encoding: 'utf8' }).split('\n')) { if (!/chrom|headless_shell/.test(l)) continue; const k = +l.trim().split(/\s+/)[0] / 1024; if (/--type=renderer/.test(l)) o.renderer += k; else if (/--type=gpu-process/.test(l)) o.gpu += k; else o.other += k; } } catch (e) { /* */ } for (const k in o) o[k] = Math.round(o[k]); return o; };
const INIT = () => {
  const S = window.__leak = { timers: new Set(), intervals: new Set(), tmTotal: 0, canvas: 0, nodes: 0, srcStart: 0, srcStop: 0, srcLive: 0, srcNoStop: new Set(), ctx: 0 };
  const st = window.setTimeout, ct = window.clearTimeout, si = window.setInterval, ci = window.clearInterval;
  window.setTimeout = function (f, ms, ...a) { S.tmTotal++; let id; const w = typeof f === 'function' ? function () { S.timers.delete(id); return f.apply(this, arguments); } : f; id = st.call(window, w, ms, ...a); S.timers.add(id); return id; };
  window.clearTimeout = function (id) { S.timers.delete(id); return ct.call(window, id); };
  window.setInterval = function (f, ms, ...a) { const id = si.call(window, f, ms, ...a); S.intervals.add(id); return id; };
  window.clearInterval = function (id) { S.intervals.delete(id); return ci.call(window, id); };
  const ce = document.createElement.bind(document); document.createElement = function (t) { if (String(t).toLowerCase() === 'canvas') S.canvas++; return ce(t); };
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) {
    const P = AC.prototype; for (const k of ['createOscillator', 'createBufferSource', 'createGain', 'createBiquadFilter', 'createStereoPanner', 'createDynamicsCompressor', 'createConvolver', 'createDelay', 'createWaveShaper', 'createPanner', 'createAnalyser']) { const o = P[k]; if (o) P[k] = function () { S.nodes++; return o.apply(this, arguments); }; }
    const A = window.AudioScheduledSourceNode && AudioScheduledSourceNode.prototype;
    if (A) { const s0 = A.start, s1 = A.stop; A.start = function () { S.srcStart++; S.srcNoStop.add(this); return s0.apply(this, arguments); }; A.stop = function () { S.srcStop++; S.srcNoStop.delete(this); return s1.apply(this, arguments); };
      const BS = window.AudioBufferSourceNode && AudioBufferSourceNode.prototype; if (BS) { const bs = BS.start; BS.start = function () { if (!this.loop && arguments.length < 3) { /* 長さ指定なしの非ループ＝自然に終わる */ S.srcNoStop.delete(this); } return bs.apply(this, arguments); }; } }
    const oc = window.AudioContext; window.AudioContext = function () { S.ctx++; return new oc(...arguments); }; window.AudioContext.prototype = oc.prototype;
  }
};
(async () => {
  const b = await launch(), st = process.argv[2] || '1', LIMIT = +(process.argv[3] || 700), Qq = process.env.Q || 'low';
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=${process.env.BOT || 'human'}&seed=${process.env.SEED || 7}&q=${Qq}&fresh&stage=${st}` + (process.env.X || ''), { init: INIT });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable'); await cdp.send('HeapProfiler.enable');
  await p.evaluate(() => { const h = document.getElementById('game'); h.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });   // 音を起こす
  const metrics = async () => { await cdp.send('HeapProfiler.collectGarbage'); const o = {}; for (const x of (await cdp.send('Performance.getMetrics')).metrics) o[x.name] = x.value; return { heap: +(o.JSHeapUsedSize / 1048576).toFixed(1), domNodes: o.Nodes, listeners: o.JSEventListeners, docs: o.Documents }; };
  const snap = async (tag) => { const m = await metrics(); const s = await p.evaluate(() => { const L = window.__slice, I = L.renderer.info, S = window.__leak, mm = L.mem();
    return { geo: I.memory.geometries, tex: I.memory.textures, progs: I.programs.length, rtMB: mm.rtMB, texMB: +(mm.worldTexMB + mm.skyMB + mm.shadowMB + mm.heroAtlasMB + mm.enemyAtlasMB + (mm.corpseAtlasMB || 0)).toFixed(1), timers: S.timers.size, intervals: S.intervals.size, tmTotal: S.tmTotal, canvas: S.canvas, nodes: S.nodes, ctx: S.ctx, srcStart: S.srcStart, srcNoStop: S.srcNoStop.size, dom: document.getElementsByTagName('*').length, enemies: Object.keys(L.enemies).length, ei: (L.R.combat.sim() || {}).ei, perfMem: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null }; });
    const row = Object.assign({ tag }, m, s, { rss: rss() }); console.log(JSON.stringify(row)); return row; };
  const rows = [await snap('start')]; let t = 0, fights = 0, lastEv = 0, since = 0, phase = '';
  while (t < LIMIT) {
    const r = await p.evaluate(([steps, lastEv]) => { const L = window.__slice, C = L.R.combat; let f = 0;
      for (let i = 0; i < steps; i++) { L.tick(1 / 60, i === steps - 1); const S = C.sim(); if (S) { if (S.events.length < lastEv) lastEv = 0; while (lastEv < S.events.length) { if (S.events[lastEv++].type === 'fightEnd') f++; } } }
      const el = document.querySelector('#ui .res'); if (L.R.state.phase === 'over' && el && el._go && L.R.time.real - L.R.ui._resAt > 1.0) el._go();
      return { f, lastEv, phase: L.R.state.phase }; }, [8, lastEv]);
    lastEv = r.lastEv; t += 8 / 60; fights += r.f; phase = r.phase;
    if (r.f && fights % (+process.env.EVERY || 1) === 0) { await p.evaluate(() => { for (let i = 0; i < 90; i++) window.__slice.tick(1 / 60, i === 89); }); t += 1.5; rows.push(await snap('fight' + fights + '@' + t.toFixed(0))); }
    if (phase === 'clear') break;
  }
  rows.push(await snap('end'));
  console.log('errs', JSON.stringify(errs.slice(0, 5)));
  const a = rows[1] || rows[0], z = rows[rows.length - 1]; const d = {}; for (const k of ['rss','heap', 'domNodes', 'listeners', 'geo', 'tex', 'progs', 'timers', 'intervals', 'canvas', 'nodes', 'srcNoStop', 'dom', 'ctx']) d[k] = k === 'rss' ? [a.rss, z.rss] : [a[k], z[k]];
  console.log('first-fight → last', JSON.stringify(d), 'fights', fights, 'game秒', t.toFixed(0));
  await b.close(); })();
