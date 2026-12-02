// 3戦の通しを headless で回す（docs/75 §14）。node tools/run3.js --q "bot=human&seed=7" --out DIR [--every 60（N コマに1回描いて数える）] [--max 260] [--size 960x540] [--noshots]
// 1/60 秒ずつ進め、出来事を全部記録する。撮るのは出来事に合わせたコマ：各戦の入場・最初の予兆（3種）・最初の弾き・とどめ・暗転（区画の切り替え）・無風の鏡・宵の進み・結果。
// 区画ごとに描画回数・三角形・テクスチャ（L.mem の見積もり）と、WebGL の確保（tools/budget.js と同じ横取り）を数える。
const fs = require('fs'), path = require('path'); const { open, launch } = require('./harness');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
// WebGL の確保を数える（テクスチャ。描画先の色の面も texImage2D／texStorage2D で来る）：テクスチャごとに大きさを覚え、deleteTexture で消す。読み込みの前に差し込む
const GPUHOOK = `(() => { const P = WebGL2RenderingContext.prototype, sizes = new Map(); let cur = null;
  const fmtB = (f) => ({ 0x881A: 8, 0x8D62: 8, 0x8814: 16, 0x822F: 4, 0x8229: 1, 0x822D: 2, 0x81A5: 2, 0x81A6: 4, 0x88F0: 4, 0x8CAC: 4, 0x8058: 4, 0x8C43: 4, 0x8051: 3, 0x8C41: 3 }[f] || 4);
  const tyB = (t) => (t === 0x140B ? 8 : t === 0x1406 ? 16 : t === 0x1403 ? 2 : 4);
  const add = (b, lv) => { if (!cur) return; const m = sizes.get(cur) || {}; m[lv] = b; sizes.set(cur, m); };
  const bt = P.bindTexture; P.bindTexture = function (tg, t) { cur = t; return bt.call(this, tg, t); };
  const ti = P.texImage2D; P.texImage2D = function (...a) { try { if (a.length >= 8 && typeof a[3] === 'number') add(a[3] * a[4] * (a[7] === 0x1401 ? fmtB(a[2]) : tyB(a[7])), a[1]); else if (a.length === 6 && a[5] && a[5].width) add(a[5].width * a[5].height * 4, a[1]); } catch (e) {} return ti.apply(this, a); };
  const ts = P.texStorage2D; P.texStorage2D = function (tg, lv, fmt, w, h) { let s = 0, ww = w, hh = h; for (let i = 0; i < lv; i++) { s += ww * hh * fmtB(fmt); ww = Math.max(1, ww >> 1); hh = Math.max(1, hh >> 1); } add(s, 'st'); return ts.call(this, tg, lv, fmt, w, h); };
  const ct = P.compressedTexImage2D; P.compressedTexImage2D = function (...a) { try { const d = a[a.length - 1]; add(d && d.byteLength || 0, a[1]); } catch (e) {} return ct.apply(this, a); };
  const dt = P.deleteTexture; P.deleteTexture = function (t) { sizes.delete(t); return dt.call(this, t); };
  window.__gpuTexMB = () => { let s = 0; for (const m of sizes.values()) for (const v of Object.values(m)) s += v; return +(s / 1048576).toFixed(1); }; })();`;
(async () => {
  const out = arg('out', '/tmp/slice_run3'), q = arg('q', 'bot=human&seed=7'), every = +arg('every', '60'), maxT = +arg('max', '260'), size = arg('size', '960x540').split('x').map(Number), shots = !process.argv.includes('--noshots');
  fs.mkdirSync(out, { recursive: true });
  const b = await launch(); const { p, errs, loadMs } = await open(b, size[0], size[1], 1, (q.includes('title') ? '' : 'autostart&') + q, { init: GPUHOOK });
  await p.evaluate(() => { const L = window.__slice, R = L.R; L.ev = []; L.f = 0; const em = R.bus.emit; R.bus.emit = (e, d) => { if (e !== 'input' && e !== 'score' && e !== 'juice') L.ev.push({ f: L.f | 0, t: +R.time.real.toFixed(3), e, d: d && JSON.parse(JSON.stringify(d)) }); return em.call(R.bus, e, d); };
  });
  const want = (name, f) => ({ name, f });
  const caps = []; const done = new Set(); const t0 = Date.now(); let f = 0; const total = Math.round(maxT * 60); const stat = []; let lastWipe = 'off', firstTell = {}, nextEveShot = 0;
  const snap = async (name) => { if (!shots) return; await p.evaluate(() => { const L = window.__slice; L.tick(0, true); }); await p.screenshot({ path: path.join(out, name + '.jpg'), quality: 82, type: 'jpeg' }); caps.push({ name, f }); };
  const st = await p.evaluate(() => ({ mem: window.__slice.mem(), info: window.__slice.info }));
  let pending = q.includes('duel=') ? [] : [[70, 'd1_a_enter']];   // [frameToShoot, name]（1戦目の入場は出来事の横取りより前に始まるので、時刻で撮る）
  while (f < total) {
    const nextP = pending.length ? Math.min(...pending.map((x) => x[0])) : 1e9, nextS = Math.ceil((f + 1) / every) * every, target = Math.min(nextP, nextS, f + 30, total);
    const r = await p.evaluate(([from, to]) => { const L = window.__slice, R = L.R, S = R.combat.debug(); const e0 = L.ev.length;
      for (let i = from; i <= to; i++) { L.f = i; L.tick(1 / 60, false); if (S.mode === 'clear') break; }
      const E = S.E; return { f: L.f, mode: S.mode, duel: S.duel, est: E ? E.st : '', phase: E ? E.phase : 0, hp: S.hp, ev: L.ev.slice(e0).map((x) => [x.f, x.e, x.d && (x.d.attack || x.d.n || x.d.kind || x.d.perfect)]), wipe: L.WIPE.st, ready: L.WIPE.ready, theme: L.THEME.name, eve: +L.EVE.v.toFixed(2) }; }, [f + 1, target]);
    f = r.f;
    for (const [ef, e, d] of r.ev) {
      if (e === 'duel:start') { pending.push([ef + 70, `d${r.duel + 1}_a_enter`]); firstTell = {}; }
      if (e === 'enemy:tell' && !firstTell[d]) { firstTell[d] = 1; pending.push([ef + Math.round(0.55 * 60 * 0.6), `d${r.duel + 1}_b_tell_${d}`]); }
      if (e === 'parry' && !done.has('parry' + r.duel)) { done.add('parry' + r.duel); pending.push([ef + 2, `d${r.duel + 1}_c_parry`]); }
      if (e === 'finisher:slash' && !done.has('fin' + r.duel)) { done.add('fin' + r.duel); pending.push([ef + 4, `d${r.duel + 1}_d_finisher`]); }
      if (e === 'enemy:phase') pending.push([ef + 100, `d3_e_phase2`]);
      if (e === 'gameover') pending.push([ef + 90, `x_gameover_d${r.duel + 1}_f${ef}`]);
    }
    if (r.wipe !== lastWipe) { if (r.wipe === 'out') pending.push([f + 30, `w${r.duel + 1}_dark`]); if (r.wipe === 'in') pending.push([f + 12, `w${r.duel + 1}_open`]); lastWipe = r.wipe; }
    if (r.theme === 'yoi' && r.mode === 'fight' && f >= nextEveShot) { nextEveShot = f + 360; pending.push([f + 1, `d2_y_eve${String(r.eve).replace('.', '')}`]); }
    const due = pending.filter((x) => x[0] <= f); pending = pending.filter((x) => x[0] > f);
    for (const [, name] of due) await snap(name);
    if (f % every === 0 || due.length) { const s = await p.evaluate(() => { const L = window.__slice; L.tick(0, true); return { info: L.info, mem: L.mem(), gpu: window.__gpuTexMB ? window.__gpuTexMB() : -1 }; }); stat.push({ f, duel: r.duel, theme: r.theme, mode: r.mode, calls: s.info.calls, tris: s.info.tris, gpuTexMB: s.gpu, est: +(s.mem.worldTexMB + s.mem.skyMB + s.mem.shadowMB + s.mem.heroAtlasMB + s.mem.enemyAtlasMB).toFixed(1), held: s.mem.enemiesHeld }); }
    if (r.mode === 'clear') { for (let k = 0; k < 3; k++) await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 40; i++) L.tick(1 / 60, false); }); await snap('z_result'); break; }
    if (f % 600 < 30) process.stderr.write(`f${f} d${r.duel + 1} ${r.mode} ${r.theme} eve${r.eve} hp${r.hp} ${((Date.now() - t0) / 1000).toFixed(0)}s\n`);
  }
  const ev = await p.evaluate(() => window.__slice.ev), mem = await p.evaluate(() => window.__slice.mem()), li = await p.evaluate(() => window.__slice.loadInfo), sw = await p.evaluate(() => window.__slice.switchLog), wl = await p.evaluate(() => window.__slice.wipeLog);
  const by = {}; for (const s of stat) { const k = s.theme; const o = by[k] = by[k] || { n: 0, maxCalls: 0, maxTris: 0, maxGpuTexMB: 0, maxEstMB: 0, maxHeld: 0 }; o.n++; o.maxCalls = Math.max(o.maxCalls, s.calls); o.maxTris = Math.max(o.maxTris, s.tris); o.maxGpuTexMB = Math.max(o.maxGpuTexMB, s.gpuTexMB); o.maxEstMB = Math.max(o.maxEstMB, s.est); o.maxHeld = Math.max(o.maxHeld, s.held); }
  const cnt = (e) => ev.filter((x) => x.e === e).length, perDuel = [0, 1, 2].map((n) => { const a = ev.findIndex((x) => x.e === 'duel:start' && x.d.n === n); return a < 0 ? null : { startF: ev[a].f, tells: 0 }; });
  const sum = { q, loadMs, frames: f, realSec: +(f / 60).toFixed(1), end: (await p.evaluate(() => window.__slice.R.combat.debug().mode)), errs, events: { duelStart: cnt('duel:start'), tell: cnt('enemy:tell'), parry: cnt('parry'), slash: cnt('slash'), playerHit: cnt('playerHit'), gameover: cnt('gameover'), finisher: cnt('finisher:slash'), phase: cnt('enemy:phase'), clear: cnt('stage:clear') }, byTheme: by, switchLog: sw, wipeLog: wl, loadInfo: li, mem, caps: caps.map((c) => c.name), wallSec: (Date.now() - t0) / 1000, perDuel };
  fs.writeFileSync(path.join(out, 'run3.json'), JSON.stringify({ sum, stat, ev }, null, 0));
  console.log(JSON.stringify(sum, null, 1)); await b.close();
})();
