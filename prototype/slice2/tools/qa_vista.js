// 勝ちの見晴らしの画（docs/115）：ステージを bot で通し、戦い EI に勝った後の数秒を毎コマ描いて、三角形が一番多いコマの画を撮る。
//   node tools/qa_vista.js [stage=2] [seed=7] [EI=13]   環境変数 WIN（勝った後に毎コマ描く秒数、既定 6）、QA_OUT（置き場。既定 shots/）
//   進め方は qa_stage.js と同じ（勝つまでは 8 コマに 1 回描く）。出力：qa_vista_<stage>_<seed>_ei<EI>.png と .json（描く回数・三角形の最大と、そのコマの場面）。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => { const b = await launch(); const stage = process.argv[2] || '2', seed = process.argv[3] || '7', EI = +(process.argv[4] || 13), WIN = +(process.env.WIN || 6), LIMIT = +(process.env.LIMIT || 900);
  const OUT = process.env.QA_OUT || path.join(SLICE2, 'shots'), base = path.join(OUT, `qa_vista_${stage}_${seed}_ei${EI}`);
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=${seed}&q=high&fresh&stage=${stage}`);
  let t = 0, lastEv = 0, winAt = null, best = null, scanBest = { tris: 0 }, calls = 0, tris = 0;
  while (t < LIMIT) {
    const SCAN = !!process.env.SCAN, AT = +(process.env.AT || 0), inWin = winAt !== null, n = SCAN ? 1 : (AT ? (t >= AT - 0.3 ? 1 : 8) : (inWin ? 1 : 8));
    const r = await p.evaluate(([lastEv, n, every]) => { const L = window.__slice, C = L.R.combat, out = [];
      for (let i = 0; i < n; i++) { L.tick(1 / 60, every || i === n - 1); const S = C.sim(); if (S) { if (S.events.length < lastEv) lastEv = 0; while (lastEv < S.events.length) { const e = S.events[lastEv++]; if (e.type === 'fightEnd' && e.won) out.push(e.ei); } } }
      const S = C.sim(), ui = L.R.state.phase, el = document.querySelector('#ui .res'); if (ui === 'over' && el && el._go && L.R.time.real - L.R.ui._resAt > 1.0) el._go();
      return { out, lastEv, info: { calls: L.info.calls, tris: L.info.tris }, phase: ui, ei: S ? S.ei : -1, mode: S && S.mode, err: (document.getElementById('err') || {}).textContent || '' }; }, [lastEv, n, SCAN || inWin || (AT && t >= AT - 0.3)]);
    lastEv = r.lastEv; t += n / 60;
    calls = Math.max(calls, r.info.calls); tris = Math.max(tris, r.info.tris);
    if (winAt === null && r.out.includes(EI)) winAt = t;
    if (r.phase === 'clear' && (SCAN || AT)) break;
    if (SCAN) { if (r.info.tris > scanBest.tris) scanBest = { t: +t.toFixed(2), calls: r.info.calls, tris: r.info.tris, ei: r.ei, mode: r.mode, phase: r.phase }; if (scanBest.tris > 100000 && process.env.SNAP) { await p.evaluate(() => { const L = window.__slice; L.renderer.setRenderTarget(null); if (L.night && L.night.pre && !L.noMirror && L.mem().theme === 'night') L.night.pre(L.scene, L.camera); L.post.render(L.scene, L.camera); }); await p.screenshot({ path: base + '_scan.png' }); } }   // SNAP=1：全コマ描く走りの中で、三角形が最大を更新したコマ（10 万超）の画を残す（描く間隔で走りが変わるので、後から AT で撮り直せない）
    else if (AT) { if (t >= AT - 0.3 && (!best || r.info.tris > best.tris) && t <= AT + 0.3) { best = { t: +t.toFixed(2), calls: r.info.calls, tris: r.info.tris, ei: r.ei, mode: r.mode, phase: r.phase }; await p.evaluate(() => { const L = window.__slice; L.renderer.setRenderTarget(null); if (L.night && L.night.pre && !L.noMirror && L.mem().theme === 'night') L.night.pre(L.scene, L.camera); L.post.render(L.scene, L.camera); }); await p.screenshot({ path: base + '.png' }); } if (t > AT + 0.3) break; }
    else if (inWin) {
      if (!best || r.info.tris > best.tris) { best = { t: +t.toFixed(2), since: +(t - winAt).toFixed(2), calls: r.info.calls, tris: r.info.tris, ei: r.ei, mode: r.mode, phase: r.phase };
        await p.evaluate(() => { const L = window.__slice; L.renderer.setRenderTarget(null); if (L.night && L.night.pre && !L.noMirror && L.mem().theme === 'night') L.night.pre(L.scene, L.camera); L.post.render(L.scene, L.camera); });
        await p.screenshot({ path: base + '.png' }); }
      if (t - winAt > WIN) break; }
    if (r.err && !errs.includes('ERRBOX ' + r.err.slice(0, 200))) errs.push('ERRBOX ' + r.err.slice(0, 200));
    if (r.phase === 'clear' && !inWin) break;
  }
  const out = { stage, seed, EI, t: +t.toFixed(1), won: winAt !== null, scanBest, calls, tris, best, png: best ? base + '.png' : null, errs: errs.slice(0, 12) };
  fs.writeFileSync(base + '.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out)); await b.close(); })();
