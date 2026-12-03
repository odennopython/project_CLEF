// 連打とやり直しで、光の効果が溜まらないことを数える（docs/78 §12.2）。node tools/mash.js [duel=1] [連打の秒=15]
//  (1) 毎コマ、でたらめな向きへはじく（模擬の入口 S.flick を毎コマ呼ぶ）。描いたコマごとに種類ごとの数（fx.count）と白飛びを記録
//  (2) 入力を止め、わざと負ける → 結果の画面 →「もう一度」→ 戦いの始まりの数（0 付近へ戻るか）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => { const b = await launch(); const duel = +(process.argv[2] || 1), sec = +(process.argv[3] || 15);
  const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=5&q=high&noteach&duel=${duel}`);
  const step = (n, mash) => p.evaluate(([n, mash]) => { const L = window.__slice, C = L.R.combat; const dirs = ['D', 'U', 'L', 'R', 'D', 'U']; let mx = {};
    for (let i = 0; i < n; i++) { const S = C.sim(); if (mash && S && S.flick) S.flick(dirs[(Math.random() * dirs.length) | 0]); L.tick(1 / 60, i === n - 1); const c = L.fx.count(); for (const k in c) mx[k] = Math.max(mx[k] || 0, c[k]); }
    const gl = L.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let white = 0; for (let i = 0; i < w * h; i++) if ((0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255 >= 0.92) white++;
    const S = C.sim(); if ((L.R.state.phase === 'over' || L.R.state.phase === 'clear') && document.querySelector('#ui .res')) { const el = document.querySelector('#ui .res'); if (el._go && L.R.time.real - L.R.ui._resAt > 1.0) el._go(); }
    return { mx, now: L.fx.count(), white: white / (w * h), mode: S && S.mode, phase: L.R.state.phase, wipe: L.WIPE.st, P: S ? +S.p.P.toFixed(0) : 0, calls: L.info.calls, tris: L.info.tris, cleared: L.fx.cleared, stats: S && S.stats, losses: S ? S.losses : 0 }; }, [n, mash]);
  const agg = (rows) => { const mx = {}; let w = []; for (const r of rows) { for (const k in r.mx) mx[k] = Math.max(mx[k] || 0, r.mx[k]); w.push(r.white); } w.sort((a, b) => a - b); return { 最大の数: mx, 白飛び中央: +(w[w.length >> 1] * 100).toFixed(2), 白飛び95: +(w[Math.floor(w.length * 0.95)] * 100).toFixed(2), 白飛び最大: +(w[w.length - 1] * 100).toFixed(2), 描画最大: Math.max(...rows.map((r) => r.calls)), 三角形最大: Math.max(...rows.map((r) => r.tris)), コマ: rows.length }; };
  const out = {}; let rows = [], r;
  for (let t = 0; t < 1.5; t += 4 / 60) r = await step(4, false);
  for (let t = 0; t < sec; t += 4 / 60) { r = await step(4, true); rows.push(r); if (Math.abs(t - sec * 0.5) < 2 / 60) await p.screenshot({ path: path.join(SLICE2, 'shots', `mash_d${duel}_mid.png`) }); }
  out.連打 = agg(rows); out.連打の後 = { stats: r.stats, mode: r.mode, phase: r.phase }; await p.screenshot({ path: path.join(SLICE2, 'shots', `mash_d${duel}_end.png`) });
  // 連打をやめて 2 秒：数が引くか
  rows = []; for (let t = 0; t < 2; t += 4 / 60) { r = await step(4, false); rows.push(r); } out.止めて2秒後 = r.now;
  // わざと負ける → もう一度
  await p.evaluate(() => { const S = window.__slice.R.combat.sim(); if (S) S.p.P = 99; });
  let seenOver = false, startCnt = null, c0 = r.cleared; for (let t = 0; t < 40 && !startCnt; t += 4 / 60) { r = await step(4, false); if (r.phase === 'over' || r.losses > 0) seenOver = true;   /* 負けの後は結果の画面を挟まず、触れたらすぐ始まる（docs/78 §14.4）＝'over' の間が 1 コマも無い事がある */ if (seenOver && r.wipe === 'off' && (r.mode === 'intro' || r.mode === 'stalk') && r.phase !== 'over') startCnt = r.now; }
  out.やり直し = { 負けた: seenOver, 始まりの数: startCnt, 掃除の回数: [c0, r.cleared] }; await p.screenshot({ path: path.join(SLICE2, 'shots', `mash_d${duel}_retry.png`) });
  out.errs = errs; out.err = await p.evaluate(() => document.getElementById('err').textContent);
  fs.writeFileSync(path.join(SLICE2, 'shots', `mash_d${duel}.json`), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1)); await b.close(); })();
