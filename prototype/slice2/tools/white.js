// 白い残りを毎コマ測る（docs/78 §17）。効果（fx.js の光）が画面に作る「白い画素の面積」と「続いた時間」を、種類ごとに数える。
//   node tools/white.js run   <名前> [query='autostart&bot=human&seed=7&q=high'] [秒=90] [描く間隔=2]   通し（bot）
//   node tools/white.js mash  <名前> [duel=1] [秒=12] [描く間隔=2]                                     連打（毎コマでたらめにはじく）→ 止めて 2.5 秒 → 負け →「もう一度」
//   node tools/white.js scen  <名前> [duel=1] [描く間隔=1]                                             決め打ち：構え・弾き・一拍・斬り 3 連・見切り→反撃・弾かれ・斬られ・とどめ
//  測り方（描いたコマごと）：
//   (1) 画面：最終の絵（8bit）と、効果の板（fx.group）だけを隠して描き直した絵を比べる。「効果の白」＝輝度 0.80 以上で、効果なしより 0.063 以上明るい画素。「効果の明るみ」＝効果なしより 0.094 以上明るい画素
//   (2) 種類ごと：fx.parts() の板を 1 種類ずつ半分の大きさの描画先に描き、明るい画素（HDR の最大の色 > 0.5）と白熱の画素（緑 > 1.5＝白〜金に見える）を数える（画面の画素数に直す）
//  続いた時間：面積が閾（既定 24 画素）以上のコマが続いた長さ（途切れ 2 コマまではつなぐ）。0.5 秒を超えた物を「残り」として出す。残りの最中の画を shots/white_<名前>_*.png に撮る
//  残りの判定（主）：「最後に効果を出した呼び出し（flare・burst・trailStart・trailTint・finLine・backGlow）から何秒、効果の白が画面に残ったか」の最大。0.5 秒以下なら残りなし。続けて出した効果は「残り」に数えない
//  出力：shots/white_<名前>.json（要約と残りの一覧、毎コマの列）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const INIT = () => { const L = window.__slice, T = L.THREE, r = L.renderer, gl = r.getContext(), W = gl.drawingBufferWidth, H = gl.drawingBufferHeight;
  const A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4), w2 = W >> 1, h2 = H >> 1, rt = new T.WebGLRenderTarget(w2, h2, { type: T.HalfFloatType, depthBuffer: false }), P = new Uint16Array(w2 * h2 * 4);
  let lastEv = 0, spawned = 0; for (const k of ['flare', 'burst', 'trailStart', 'trailTint', 'finLine', 'backGlow']) { const f0 = L.fx[k]; if (f0) L.fx[k] = function () { spawned++; return f0.apply(this, arguments); }; }   // 効果を出した呼び出しを数える（「最後に効果を出してから何秒、白が残ったか」を測る）
  const lum = (px, i) => 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
  window.__wm = { redraw: () => L.post.render(L.scene, L.camera),
    step: (n, flick) => { const C = L.R.combat, out = []; const dirs = ['D', 'U', 'L', 'R', 'D', 'U'];
      for (let i = 0; i < n; i++) { const S0 = C.sim(); if (flick && S0 && S0.flick) S0.flick(dirs[(Math.random() * dirs.length) | 0]); L.tick(1 / 60, i === n - 1); const S = C.sim(); if (S) { if (S.events.length < lastEv) lastEv = 0; while (lastEv < S.events.length) { const e = S.events[lastEv++]; out.push(e.type + (e.type === 'swing' ? ':' + e.kind : '')); } } }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, A);
      const parts = L.fx.parts(), kinds = {}, g = L.fx.group, anyVis = g.children.some((m) => m.visible); let whiteFx = 0, litFx = 0, white = 0;
      for (let i = 0; i < W * H * 4; i += 4) if (lum(A, i) >= 234.6) white++;
      if (anyVis) {
        g.visible = false; const dt0 = L.post.dt; L.post.dt = 0.001; L.post.render(L.scene, L.camera); L.post.dt = dt0; g.visible = true;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, B);
        for (let i = 0; i < W * H * 4; i += 4) { const a = lum(A, i), d = a - lum(B, i); if (d >= 24) { litFx++; if (a >= 204 && d >= 16) whiteFx++; } else if (a >= 204 && d >= 16) whiteFx++; }
        const vis = g.children.map((m) => m.visible), cc = new T.Color(); r.getClearColor(cc); const ca = r.getClearAlpha();
        for (const name in parts) { const m = parts[name], mi = m ? g.children.indexOf(m) : -1; if (mi < 0 || !vis[mi]) continue; for (const c of g.children) c.visible = c === m;
          r.setRenderTarget(rt); r.setClearColor(0x000000, 1); r.clear(); r.render(g, L.camera); r.readRenderTargetPixels(rt, 0, 0, w2, h2, P); let lit = 0, hot = 0;
          for (let i = 0; i < P.length; i += 4) { const R0 = P[i], G0 = P[i + 1], B0 = P[i + 2]; if ((R0 > 0x3800 && R0 < 0x8000) || (G0 > 0x3800 && G0 < 0x8000) || (B0 > 0x3800 && B0 < 0x8000)) { lit++; if (G0 > 0x3e00 && G0 < 0x8000) hot++; } }
          if (lit) kinds[name] = [lit * 4, hot * 4]; }
        g.children.forEach((c, i) => { c.visible = vis[i]; }); r.setRenderTarget(null); r.setClearColor(cc, ca);
      }
      const S = C.sim(), ui = L.R.state.phase; let went = false;
      if ((ui === 'over' || ui === 'clear') && document.querySelector('#ui .res')) { const el = document.querySelector('#ui .res'); if (el._go && L.R.time.real - L.R.ui._resAt > 1.0 && window.__wmGo) { el._go(); went = true; } }
      const sp = spawned + (L.fx.state.trailLive ? 1 : 0); spawned = 0;   /* 刃を振っている間の軌跡は「いま出している」に数える */ return { spawn: sp, out, white, whiteFx, litFx, kinds, mode: S && S.mode, pa: S && S.pa ? S.pa.kind : '', sc: S ? +S.scale.toFixed(2) : 1, phase: ui, wipe: L.WIPE.st, ei: S ? S.ei : -1, cnt: L.fx.count(), calls: L.info.calls, tris: L.info.tris, kick: +L.post.comp.uKick.value.toFixed(2), uWhite: +L.post.comp.uWhite.value.toFixed(2), went, err: document.getElementById('err').textContent }; } }; };
(async () => { const kind = process.argv[2] || 'run', name = process.argv[3] || kind, b = await launch(); let q, sec, every, duel = 1;
  if (kind === 'run') { q = process.argv[4] || 'autostart&bot=human&seed=7&q=high'; sec = +(process.argv[5] || 90); every = +(process.argv[6] || 2); }
  else if (kind === 'mash') { duel = +(process.argv[4] || 1); sec = +(process.argv[5] || 12); every = +(process.argv[6] || 2); q = `autostart&seed=5&q=high&noteach&duel=${duel}`; }
  else { duel = +(process.argv[4] || 1); every = +(process.argv[5] || 1); sec = 600; q = `autostart&seed=${process.env.SEED || 11}&q=high&noteach&duel=${duel}`; }
  if (process.env.Q) q += '&' + process.env.Q;
  const { p, errs } = await open(b, 390, 844, 1, q, process.env.MOTION ? { init: `try { localStorage.setItem('slice.motion', JSON.stringify({ flash: '${process.env.MOTION}', shake: 'on' })); } catch (e) {}` } : {});
  await p.evaluate(INIT);
  const THR = +(process.env.THR || 24), LONG = +(process.env.LONG || 0.5), MAXSHOT = +(process.env.MAXSHOT || 14), rows = [], runs = {}, long = []; let t = 0, shotN = 0, label = '', lastSpawn = -9, lagMax = { 秒: 0 }, lagOver = 0, lagShots = 0, lagShotT = -9;
  const close = (k, R) => { const dur = R.last - R.t0 + every / 60; if (dur > LONG) long.push({ 種類: k, 始まり: +R.t0.toFixed(2), 秒: +dur.toFixed(2), 最大の面積: R.max, 場面: R.label, 出来事: R.ev, mode: R.mode, pa: R.pa, 画: R.shot || '' }); delete runs[k]; };
  const feed = async (r) => { t += every / 60; r.t = +t.toFixed(3); r.label = label; rows.push(r); if (r.spawn || r.kinds['きらり'] || r.kinds['構えの刃の光'] || r.kinds['得物の光']) lastSpawn = t;   /* きらり・構えの刃の光・得物の光は、出ている間は毎コマ置き直す物＝出ているコマは「いま出した」に数える */ if (r.whiteFx >= THR) { const lag = t - lastSpawn; if (lag > lagMax.秒) lagMax = { 秒: +lag.toFixed(2), t: r.t, 場面: label, 面積: r.whiteFx, mode: r.mode, pa: r.pa }; if (lag > LONG) { lagOver++; if (lagShots < 6 && t - lagShotT > 1) { lagShotT = t; const f = `white_${name}_lag${lagShots++}_t${t.toFixed(1)}.png`; await p.evaluate(() => window.__wm.redraw()); await p.screenshot({ path: path.join(SLICE2, 'shots', f) }); } } }
    const vals = { 画面の白: r.whiteFx }; for (const k in r.kinds) { vals[k + '（明）'] = r.kinds[k][0]; vals[k + '（白熱）'] = r.kinds[k][1]; }
    for (const k in vals) if (vals[k] >= THR) { const R = runs[k] || (runs[k] = { t0: t, max: 0, label, ev: recent.slice(-4).join(','), mode: r.mode, pa: r.pa, gap: 0 }); R.last = t; R.max = Math.max(R.max, vals[k]); R.gap = 0;
      if (!R.shot && t - R.t0 > LONG && shotN < MAXSHOT && !/（明）/.test(k)) { R.shot = `white_${name}_${String(shotN++).padStart(2, '0')}_t${t.toFixed(1)}.png`; await p.evaluate(() => window.__wm.redraw()); await p.screenshot({ path: path.join(SLICE2, 'shots', R.shot) }); } }
    for (const k in runs) if (!(vals[k] >= THR)) { if (++runs[k].gap > 2) close(k, runs[k]); }
    for (const e of r.out) { recent.push(e); if (recent.length > 12) recent.shift(); } };
  const recent = [];
  const step = async (n = every, flick = false) => { const r = await p.evaluate(([n, f]) => window.__wm.step(n, f), [n, flick]); await feed(r); return r; };
  const run = async (s, flick) => { const n = Math.round(s * 60 / every); let r; for (let i = 0; i < n; i++) r = await step(every, flick); return r; };
  // 描かずに進める（条件まで）。条件は模擬 S の式
  const until = (cond, max = 3000) => p.evaluate(([c, max]) => { const L = window.__slice, S = () => L.R.combat.sim(), f = new Function('S', 'return ' + c); for (let i = 0; i < max; i++) { L.tick(1 / 60, false); if (f(S())) return true; } return false; }, [cond, max]).then((ok) => { t += 0; return ok; });
  const act = (code) => p.evaluate((c) => { const S = window.__slice.R.combat.sim(); return new Function('S', 'L', c)(S, window.__slice); }, code);
  if (kind === 'run') { await p.evaluate(() => { window.__wmGo = true; }); while (t < sec) { const r = await step(); label = 'd' + (r.ei + 1); if (r.phase === 'clear') { await run(2.5); break; } } }
  else if (kind === 'mash') { label = '連打'; await run(sec, true); label = '止めた後'; await run(2.5, false); label = '負け'; await act('S.p.P = 99'); let r; for (let i = 0; i < 1200; i++) { r = await step(); if (r.phase === 'over') break; }
    await run(1.5); await p.evaluate(() => { window.__wmGo = true; }); label = 'もう一度'; for (let i = 0; i < 400; i++) { r = await step(); if (r.went) break; } await run(3); }
  else { const parry = async (pre) => { await until("S.mode === 'stalk'", 900); await until(`S.action && !S.action.resolved && !S.action.peril && !S.action.move.rush && S.gt >= S.action.T - ${pre}`, 6000); await act("S.flick('D')"); };
    await until("S.mode === 'stalk'", 600);
    label = '構え'; await act("S.flick('D')"); await run(1.2);
    label = '弾き'; await parry(0.12); await run(1.6);
    label = '弾き→斬り3連'; await parry(0.12); await run(0.25); for (let i = 0; i < 3; i++) { await act("S.flick('U')"); await run(0.42); } await run(1.2);
    label = '一拍'; await parry(0.02); await run(1.8);
    label = '一拍→反撃'; await parry(0.02); await run(0.3); await act("S.flick('U')"); await run(1.6);
    label = '見切り→反撃'; await until("S.mode === 'stalk'", 900); await until("S.action && !S.action.resolved && S.gt >= S.action.T - 0.1", 6000); await act("S.flick('R')"); await run(0.7); await act("S.flick('U')"); await run(1.6);
    label = '空振り・弾かれ'; await until("S.mode === 'stalk' && !S.action", 900); for (let i = 0; i < 3; i++) { await act("S.flick('U')"); await run(0.7); }
    label = '跳び斬り'; await until("S.mode === 'stalk' && S.dirPE().d > 3.6 && !S.action", 3000); await act("S.flick('U')"); await run(1.5);
    label = '斬られ'; await until("S.action && !S.action.resolved && S.gt >= S.action.T - 0.05", 6000); await run(1.6);
    label = 'とどめ'; await parry(0.12); await run(0.2); await act("S.e.B = 97; S.phase = S.E.phases; S.flick('U')"); await until("S.mode === 'broken'", 300); await run(0.3); await act("S.flick('U')"); await run(5.5);
  }
  for (const k in runs) close(k, runs[k]);
  const mx = {}, total = {}; let callsMax = 0, trisMax = 0; for (const r of rows) { callsMax = Math.max(callsMax, r.calls); trisMax = Math.max(trisMax, r.tris); const vals = { 画面の白: r.whiteFx, 画面の明るみ: r.litFx }; for (const k in r.kinds) { vals[k + '（明）'] = r.kinds[k][0]; vals[k + '（白熱）'] = r.kinds[k][1]; }
    for (const k in vals) { mx[k] = Math.max(mx[k] || 0, vals[k]); if (vals[k] >= THR) total[k] = +((total[k] || 0) + every / 60).toFixed(2); } }
  const fin = await p.evaluate(() => { const L = window.__slice; return { peak: L.fx.peak, cap: L.fx.CAP, now: L.fx.count(), err: document.getElementById('err').textContent }; });
  const whiteLong = long.filter((l) => !/（明）/.test(l.種類));
  const sum = { kind, q, 秒: +t.toFixed(1), コマ: rows.length, 閾の画素: THR, 効果を出してから白が残った最大: lagMax, 効果を出してから0_5秒を超えて白かったコマ: lagOver, 最大の面積: mx, 出ていた秒の合計: total, 白い残り_0_5秒超: whiteLong, 明るい粒の残り_0_5秒超: long.filter((l) => /（明）/.test(l.種類)).length, 描画最大: callsMax, 三角形最大: trisMax, 効果の数: fin, errs };
  fs.writeFileSync(path.join(SLICE2, 'shots', `white_${name}.json`), JSON.stringify({ sum, long, rows }));
  console.log(JSON.stringify(sum, null, 1)); await b.close(); })();
