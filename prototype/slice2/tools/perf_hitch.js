// 遊びの途中の長いコマ（引っかかり・止まり）を測って、原因ごとに分ける（docs/127）。
//   node tools/perf_hitch.js [stage=1] [game秒=上限 700] [出力の名=hitch]   環境変数 Q（足す問い。例 'perf=0'）、CPU（遅くする倍、既定 4）、QQ（画質、既定 low＝iPhone の起点）、PROF=0（標本の profiler を切る）
//   ・headless の Chromium（swiftshader）で ?autostart&manual&bot=human を開き、CPU を 4 倍遅くして、1 コマずつ L.tick(1/60, 描く) を回す（ステージの通し）。
//   ・コマごとに：tick の JS の時間（js）、描いた後に 1 画素を読んで GPU 側（swiftshader＝別の過程。遅くしない）を待った時間（gpu）、次のコマまでの間に走った別の仕事（Promise の続き・timer・音の解き。gap）。
//     長いコマ＝ js+gap が 33ms を越えた物（本体の止まり）。gpu はこの機械では CPU が描くので常に長い。中央値より 33ms 以上長いコマ（gpuSpike）だけを別に数える（shader の組み立て・絵の上げ）。
//   ・原因の見分け：renderer.info.programs の数の変化、gl の texImage/compressedTexImage（枚数・バイト）・bufferData（バイト）・compileShader/linkProgram の数と時間、
//     JS ヒープの減り（GC）、DOM の書き換えの数（MutationObserver）、音の解き（decodeAudioData・startRendering の始め／終わり）、模擬の出来事（fightStart・victory など）、
//     CPU の標本（Profiler、1ms おき）でそのコマの中の自分の時間の多い関数の上位。
//   ・出力：shots/perf/<名>_s<stage>.json（全コマの js/gpu/gap と長いコマの一覧と原因ごとの表）。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const ST = process.argv[2] || '1', LIMIT = +(process.argv[3] || 700), NAME = process.argv[4] || 'hitch', CPU = +(process.env.CPU || 4), QQ = process.env.QQ || 'low', PROF = process.env.PROF !== '0';
const OUT = path.join(SLICE2, 'shots', 'perf'); fs.mkdirSync(OUT, { recursive: true });

// ── ページの中の記録係（コマを回す・数える）──
const REC = (STOPTS) => {
  const L = window.__slice, R = L.R, gl = L.renderer.getContext(), info = L.renderer.info;
  const P = window.__ph = { rows: [], cur: null, dom: 0, audio: [], frame: 0 };
  const bucket = () => P.cur || (P.cur = { tex: 0, texB: 0, buf: 0, bufB: 0, comp: 0, link: 0, glMs: 0, au: 0 });
  const wrap = (name, f) => { const o = gl[name]; if (!o) return; gl[name] = function () { const t0 = performance.now(); const r = o.apply(this, arguments); const b = bucket(); b.glMs += performance.now() - t0; f(b, arguments); return r; }; };
  const bytesOf = (a) => { for (let i = a.length - 1; i >= 0; i--) { const x = a[i]; if (x && x.byteLength !== undefined) return x.byteLength; if (x && x.width && x.height) return x.width * x.height * 4; } return 0; };
  for (const n of ['texImage2D', 'texSubImage2D', 'compressedTexImage2D', 'compressedTexSubImage2D', 'texImage3D', 'texSubImage3D', 'texStorage2D']) wrap(n, (b, a) => { b.tex++; b.texB += n === 'texStorage2D' ? a[3] * a[4] * 4 : bytesOf(a); });
  for (const n of ['bufferData', 'bufferSubData']) wrap(n, (b, a) => { b.buf++; b.bufB += typeof a[1] === 'number' ? a[1] : bytesOf(a); });
  wrap('compileShader', (b) => { b.comp++; }); wrap('linkProgram', (b) => { b.link++; });
  new MutationObserver((ms) => { P.dom += ms.length; }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  const BA = window.BaseAudioContext || window.AudioContext; if (BA && BA.prototype.decodeAudioData) { const o = BA.prototype.decodeAudioData; BA.prototype.decodeAudioData = function (ab, ok, ng) { const t0 = performance.now(), sz = ab && ab.byteLength, rec = { f: P.frame, t0, sz }; P.audio.push(rec); bucket().au++; const done = (x) => { rec.ms = performance.now() - t0; rec.fe = P.frame; return x; }; const r = o.call(this, ab, ok && ((x) => ok(done(x))), ng); if (r && r.then) r.then(done, () => {}); return r; }; }
  const OAC = window.OfflineAudioContext; if (OAC && OAC.prototype.startRendering) { const o = OAC.prototype.startRendering; OAC.prototype.startRendering = function () { bucket().au++; return o.apply(this, arguments); }; }
  const px = new Uint8Array(4);
  // 辻風（docs/127 §8.27）：辻の数・札の間・地形の作り直し（R.tsuji.doRebuild）と巻き戻しの写し（R.afterDraw）の ms を、そのコマに付ける
  P.rb = 0; P.rw = 0; P.rwN = 0; { const T = R.tsuji; if (T && T.doRebuild && !T.doRebuild.__ph) { const o = T.doRebuild; T.doRebuild = function () { const t0 = performance.now(); try { return o.apply(this, arguments); } finally { P.rb += performance.now() - t0; } }; T.doRebuild.__ph = 1; } }
  if (R.afterDraw && !R.afterDraw.__ph) { const o = R.afterDraw; R.afterDraw = function () { const t0 = performance.now(); try { return o.apply(this, arguments); } finally { const d = performance.now() - t0; if (d > 0.3) { P.rw += d; P.rwN++; } } }; R.afterDraw.__ph = 1; }
  const yieldT = () => new Promise((res) => { const ch = new MessageChannel(); ch.port1.onmessage = () => res(); ch.port2.postMessage(0); });
  const heap = () => (performance.memory ? performance.memory.usedJSHeapSize : 0);
  let lastEv = 0;
  P.run = async (n, t0Game) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      // 前のコマの後の間（Promise の続き・timer）を数え終えた所から、このコマを始める
      const gapB = P.cur; P.cur = null; const dom0 = P.dom; P.dom = 0;
      const pr0 = info.programs ? info.programs.length : 0, tx0 = info.memory.textures, ge0 = info.memory.geometries, h0 = heap();
      const sec0 = L.secMs ? Object.assign({}, L.secMs) : null;   // ?perfhud の持ち場ごとの時間（main.js の G）：長いコマを「何の間か」に割る（docs/127 §8.21）
      const a = performance.now(); L.tick(1 / 60, true); const b = performance.now();
      let secD = null; if (sec0 && b - a > 60) { secD = Object.entries(L.secMs).map(([k, v]) => [k, +(v - (sec0[k] || 0)).toFixed(1)]).filter((x) => x[1] > 2).sort((x, y) => y[1] - x[1]).slice(0, 8); }
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const c = performance.now();
      const fb = P.cur; P.cur = null; const h1 = heap();
      const S = R.combat.sim(), ev = []; if (S) { if (S.events.length < lastEv) lastEv = 0; while (lastEv < S.events.length) { const e = S.events[lastEv++]; if (/^(fightStart|fightEnd|defeat|victory|arrived|issen|beginDuel|arrive)$/.test(e.type)) ev.push(e.type + (e.ei !== undefined ? e.ei : '')); } }
      { const el = document.querySelector('#ui .res'); if (R.state.phase === 'over' && el && el._go && R.time.real - R.ui._resAt > 1.0) el._go(); }
      const domTick = P.dom; P.dom = 0;
      const d = await yieldT(); const e2 = performance.now();
      // 間に走った別の仕事（yield の往復の分は 0.1ms ほど）
      const row = { f: P.frame++, t: +(R.time.real).toFixed(2), at: +a.toFixed(1), js: +(b - a).toFixed(2), gpu: +(c - b).toFixed(2), gap: +(e2 - c).toFixed(2),
        pr: (info.programs ? info.programs.length : 0) - pr0, tx: info.memory.textures - tx0, ge: info.memory.geometries - ge0, hp: h1 - h0, dom: dom0 + domTick, ph: R.state.phase, mode: S ? S.mode : '', ei: S ? S.ei : -1, calls: L.info ? L.info.calls : 0, tris: L.info ? L.info.tris : 0 };
      if (R.end && R.end.on && R.end.run) { row.ts = R.end.run.tsuji; if (R.end.ui) row.card = 1; if (row.ts !== P.lastTs) { P.lastTs = row.ts; (P.tlog = P.tlog || []).push({ f: row.f, ts: row.ts, boons: R.end.run.boons.slice(), rew: R.end.rew && R.end.rew() }); } }   /* 辻が変わった時の授け（一太刀の誓いがあると写しは 0.1 秒ごと）と写した回数 */ if (P.rb) { row.rb = +P.rb.toFixed(1); P.rb = 0; } if (P.rw) { row.rw = +P.rw.toFixed(1); P.rw = 0; }
      if (secD) row.sec = secD; if (fb) row.gl = fb; if (gapB) row.glGap = gapB; if (ev.length) row.ev = ev;
      out.push(row);
      if (R.state.phase === 'clear') { out.end = 'clear'; break; }
      if (STOPTS && R.end && R.end.run && R.end.run.tsuji >= STOPTS) { out.end = 'clear'; break; }
    }
    return out;
  };
  return true;
};

(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required'] });
  const TITLE = process.env.ENTRY === 'title';   // 遊ぶ人と同じ入り（タイトル→はじめる。docs/127 §8.24）：?autostart を付けず、タイトルを 5 秒回してから始める。始めのコマも数える（慣らしの 60 コマはタイトルの間）
  const q = `${TITLE ? '' : 'autostart&'}bot=human&seed=7&q=${QQ}&fresh&stage=${ST}${process.env.Q ? '&' + process.env.Q : ''}`;
  const [VW, VH] = (process.env.VIEW || '390x844').split('x').map(Number);   // 画面の大きさ。swiftshader の描画（GPU 側）は画素に比例して遅いので、全ステージの通しは 195x422 で回す（JS の重さはほぼ変わらない）
  const { p, errs, loadMs } = await open(b, VW, VH, 1, q);
  p.on('crash', () => console.error('CRASH'));
  const cdp = await p.context().newCDPSession(p);
  await p.evaluate(REC, +(process.env.STOPTS || 0)); await p.evaluate(() => { try { window.__slice.R.audio.unlock(); } catch (e) { /* 音なしでも進む */ } });
  // 起動の直後の重さ（読み込みの続き）を遊びと混ぜないため、CPU を遅くする前に 60 コマ回して落ち着かせる
  if (TITLE) { await p.evaluate(async () => { const L = window.__slice; await L.enemyP; for (let i = 0; i < 300; i++) { L.tick(1 / 60, i % 2 === 0); if (i % 30 === 29) await new Promise((r) => setTimeout(r, 0)); } window.__ph.frame = 0; L.R.combat.start(1); });   // タイトルの間（先の組み立て・相手の先描き）→ はじめる
    for (let i = 0; i < 40 && await p.evaluate(() => window.__slice.R.state.phase === 'title'); i++) await p.waitForTimeout(250); }   // 相手ができるのを待つ始め（main.js の R.combat.start の包み）
  else await p.evaluate(() => window.__ph.run(60));
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  if (PROF) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 1000 }); }
  const rows = [], prof = []; let t = 0, ended = false; const t0w = Date.now();
  while (!ended && t < LIMIT) {
    if (PROF) await cdp.send('Profiler.start');
    // 標本の時刻と performance.now をそろえる印：名のある関数を 3ms 回す
    const sync = await p.evaluate(() => { const f = function __phSync() { const a = performance.now(); while (performance.now() - a < 3); return a; }; return f(); });
    const r = await p.evaluate(() => window.__ph.run(300).then((o) => ({ o, end: o.end })));
    if (PROF) { const { profile } = await cdp.send('Profiler.stop'); const P = { sync, profile: slimProfile(profile) }; for (const x of r.o) if (x.js + x.gap > 60) x._top = topOf([P], x); }
    rows.push(...r.o); t = r.o.length ? r.o[r.o.length - 1].t : t; ended = r.end === 'clear';
    if (process.env.PART === '1') fs.writeFileSync(path.join(OUT, `${NAME}_s${ST}_part.json`), JSON.stringify(rows.filter((x) => x.js + x.gap > 60).map((x) => ({ f: x.f, t: x.t, js: x.js, gap: x.gap, gpu: x.gpu, ph: x.ph, mode: x.mode, ei: x.ei, ev: x.ev, gl: x.gl, top: x._top })).concat([{ n: rows.length, t }])));   // PART=1：途中で止まっても、そこまでの長いコマ（js+gap が 60ms 越え）が残る
    const last = r.o[r.o.length - 1] || {}; process.stderr.write(`s${ST} t=${t.toFixed(0)} f=${rows.length} ei=${last.ei} ${last.ph} wall=${((Date.now() - t0w) / 1000).toFixed(0)}s\n`);
  }
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const audio = await p.evaluate(() => window.__ph.audio.map((a) => ({ f: a.f, fe: a.fe, ms: a.ms && +a.ms.toFixed(1), kB: a.sz && Math.round(a.sz / 1024) })));
  const extra = await p.evaluate(() => { const L = window.__slice; return { seam: L.SEAM && L.SEAM.log, run: L.RUN && { mode: L.RUN.mode, fb: L.RUN.fb, log: L.RUN.log }, switchLog: L.switchLog, loadInfo: L.loadInfo, mem: L.mem(), progs: L.renderer.info.programs.length, geo: L.renderer.info.memory.geometries, tex: L.renderer.info.memory.textures, tlog: window.__ph && window.__ph.tlog, rew: L.R.end && L.R.end.rew && L.R.end.rew(), boons: L.R.end && L.R.end.run && L.R.end.run.boons }; });
  const res = analyze(rows, prof, audio);
  const out = Object.assign({ stage: ST, q, cpu: CPU, loadMs, frames: rows.length, end: ended, errs: errs.slice(0, 20) }, res, { extra, audio });
  fs.writeFileSync(path.join(OUT, `${NAME}_s${ST}.json`), JSON.stringify(out));
  if (rows.some((r) => r.ts != null)) fs.writeFileSync(path.join(OUT, `${NAME}_s${ST}_ts.json`), JSON.stringify(rows.map((r) => [r.f, r.t, r.js, r.gap, r.ts, r.card || 0, r.rb || 0, r.rw || 0, r.ph])));   // 辻風（§8.27）
  fs.writeFileSync(path.join(OUT, `${NAME}_s${ST}_frames.json`), JSON.stringify(rows.map((r) => [r.f, r.t, r.js, r.gpu, r.gap])));
  console.log(JSON.stringify({ stage: ST, frames: rows.length, end: ended, summary: res.summary, table: res.table }, null, 1));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });

// 標本を軽くする：長いコマ（js+gap>33）の時間の窓に入る標本だけを残し、関数ごとの自分の時間にまとめる
function slimProfile(pf) {
  const nodes = new Map(); for (const n of pf.nodes) nodes.set(n.id, n);
  const parent = new Map(); for (const n of pf.nodes) for (const c of n.children || []) parent.set(c, n.id);
  // 印の関数（__phSync）の最初の標本で、標本の時刻を performance.now へそろえる
  let tt = pf.startTime, syncUs = null; const ts = [];
  for (let i = 0; i < pf.samples.length; i++) { tt += pf.timeDeltas[i]; ts.push(tt); const n = nodes.get(pf.samples[i]); if (syncUs === null && n && n.callFrame.functionName === '__phSync') syncUs = tt; }
  return { nodes, parent, samples: pf.samples, ts, syncUs };
}
function topOf(prof, r) {
    for (const P of prof) { if (P.profile.syncUs === null) continue; const { nodes, parent, samples, ts, syncUs } = P.profile; const base = syncUs / 1000 - P.sync; // 標本の ms − base = performance.now
      const a = r.at, z = r.at + r.js + r.gpu + r.gap; if (ts.length === 0 || ts[0] / 1000 - base > z || ts[ts.length - 1] / 1000 - base < a) continue;
      const by = {}; for (let i = 0; i < samples.length; i++) { const tm = ts[i] / 1000 - base; if (tm < a || tm > z) continue; const n = nodes.get(samples[i]); if (!n) continue; const cf = n.callFrame; if (/^(readPixels|\(idle\)|\(program\)|__phSync)$/.test(cf.functionName)) continue; const nm = (cf.functionName || '(anon)') + '@' + (cf.url || '').split('/').pop() + ':' + (cf.lineNumber + 1);
        let chain = [], id = parent.get(n.id); for (let k = 0; k < 6 && id; k++) { const pn = nodes.get(id); const f = pn.callFrame; if (f.url && /slice2\/js\//.test(f.url)) chain.push((f.functionName || 'anon') + ':' + (f.lineNumber + 1) + '@' + f.url.split('/').pop()); id = parent.get(id); }
        const key = nm + (chain.length ? ' ← ' + chain.slice(0, 3).join(' ← ') : ''); by[key] = (by[key] || 0) + 1; }
      return Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, v]) => k + ' ×' + v); }
    return null; }
function analyze(rows, prof, audio) {
  const sorted = (a) => a.slice().sort((x, y) => x - y), pct = (a, q) => (a.length ? a[Math.min(a.length - 1, Math.floor(a.length * q))] : 0);
  const main = rows.map((r) => r.js + r.gap), gpus = sorted(rows.map((r) => r.gpu)), gmed = pct(gpus, 0.5);
  // 標本：長いコマごとに自分の時間の多い関数（と、その呼び手の鎖の短い名）

  const cause = (r) => {
    const g = r.gl || {}, gg = r.glGap || {}, top = (r._top || []).slice(0, 2).join(' ');
    if (/wear\.js/.test(top) && /paintPoncho|grimePoncho/.test(top)) return '合羽の絵を描く（wear.js）';
    if (/xfCapture/.test(top)) return '画の写し取り（xfCapture の drawImage）';
    if (/applyBoneTransform/.test((r._top || [])[1] || '') || /applyBoneTransform/.test(top)) return '骨つきの形の外接球（初めて見える人物）';
    if (/native\.js|chars\.js|lod\.js|GLTF|three-vrm/.test(top)) return '人物の組み立て';
    if (r.pr > 0 || g.link || gg.link) return 'shader の組み立て';
    if ((g.tex && g.texB > 256 * 1024) || (gg.tex && gg.texB > 256 * 1024)) return '絵の GPU への上げ';
    if (r.hp < -4e6) return 'GC';
    if (r.ge > 0 || (g.bufB || 0) + (gg.bufB || 0) > 512 * 1024) return '形（geometry）の上げ・組み立て';
    if ((g.au || 0) + (gg.au || 0) > 0 || audio.some((x) => x.f === r.f)) return '音の解き';
    if (r.dom > 20) return 'DOM の書き換え';
    if (r.gap > r.js) return 'コマの間の仕事（Promise・timer）';
    return 'その他（tick の中）';
  };
  // 長いコマ：CPU ×4 では、ふだんのコマ（中央値）がすでに 33ms 前後になるので、中央値を越えた分（突き出し）で数える。絶対の数は absN に残す
  const med = pct(sorted(main), 0.5), long = []; for (const r of rows) { const m = r.js + r.gap; if (m - med > 33) long.push(r); }
  const det = long.map((r) => ({ f: r.f, t: r.t, ms: +(r.js + r.gap).toFixed(1), over: +(r.js + r.gap - med).toFixed(1), js: r.js, gap: r.gap, gpu: r.gpu, pr: r.pr, tx: r.tx, ge: r.ge, hpMB: +(r.hp / 1048576).toFixed(1), dom: r.dom, ph: r.ph, mode: r.mode, ei: r.ei, ev: r.ev, gl: r.gl, glGap: r.glGap, cause: cause(r), top: r._top || null, sec: r.sec || undefined }));
  const table = {}; for (const d of det) { const c = table[d.cause] || (table[d.cause] = { n: 0, ms: 0, n50: 0, n100: 0, max: 0 }); c.n++; c.ms += d.ms; if (d.over > 50) c.n50++; if (d.over > 100) c.n100++; c.max = Math.max(c.max, d.over); }
  for (const d of det) { const c = table[d.cause]; c.over = (c.over || 0) + d.over; }
  for (const c of Object.values(table)) { c.ms = Math.round(c.ms); c.over = Math.round(c.over); }
  const gpuSpike = rows.filter((r) => r.gpu > gmed + 33).map((r) => ({ f: r.f, t: r.t, gpu: r.gpu, pr: r.pr, tx: r.tx, gl: r.gl, ev: r.ev, mode: r.mode }));
  const ms = sorted(main);
  return { summary: { frames: rows.length, medMain: +pct(ms, 0.5).toFixed(2), p95Main: +pct(ms, 0.95).toFixed(1), p99Main: +pct(ms, 0.99).toFixed(1), maxMain: +ms[ms.length - 1].toFixed(1), absN33: main.filter((x) => x > 33).length, absN50: main.filter((x) => x > 50).length, absN100: main.filter((x) => x > 100).length, n33: long.length, n50: long.filter((r) => r.js + r.gap - med > 50).length, n100: long.filter((r) => r.js + r.gap - med > 100).length, sumOver: Math.round(long.reduce((s, r) => s + r.js + r.gap - med, 0)), gpuMed: gmed, gpuSpikes: gpuSpike.length, gpuMax: gpus[gpus.length - 1], progs: rows.reduce((s, r) => s + Math.max(0, r.pr), 0) }, table, long: det, gpuSpike };
}
