// main.js：起動と毎コマの進行。模块の呼び出し順だけを持つ。
(() => {
  const R = window.RIDE, host = document.getElementById('game');
  // 起動に失敗したら（WebGL が使えない・three.js を読めなかった）、黒い画面のままにせず理由を出す
  const fail = (msg) => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;color:#fff;background:#1b1c4a;font:16px/1.8 -apple-system,sans-serif;z-index:999'; d.textContent = msg; document.body.appendChild(d); };
  try { R.gfx.init(host); } catch (e) { fail(window.THREE ? 'この端末・ブラウザでは 3D（WebGL）を表示できませんでした。ほかのタブやアプリを閉じて、ページを読み込み直してください。' : '読み込みに失敗しました。通信を確かめて、ページを読み込み直してください。'); throw e; }
  R.world.init(R.gfx.scene); R.ui.init(document.getElementById('ui')); if (R.audio.init) R.audio.init(); R.combat.init({ host });
  // ── iOS Safari への備え ──
  // 1) ゲーム画面の上では、既定の動き（スクロール・拡大・左端からの「戻る」・長押しのメニュー）を止める。UI（#ui）のボタンの click は殺さない
  { const np = { passive: false }, stop = (e) => { if (e.cancelable) e.preventDefault(); };
    document.addEventListener('touchstart', (e) => { if (host.contains(e.target)) stop(e); }, np); document.addEventListener('touchmove', stop, np);
    ['gesturestart', 'gesturechange', 'gestureend', 'contextmenu', 'selectstart'].forEach((n) => document.addEventListener(n, stop, np)); }
  // 2) WebGL の文脈を失ったら（裏に回して戻ったとき等）：休止して待ち、戻ったら大きさを合わせ直す。three.js が資源を作り直す
  let glLost = false;
  R.gfx.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); glLost = true; if (!R.state.paused && (R.state.phase === 'duel' || R.state.phase === 'intro')) R.combat.setPaused(true); });
  R.gfx.canvas.addEventListener('webglcontextrestored', () => { glLost = false; if (R.gfx.skyTex) R.gfx.skyTex.needsUpdate = true; R.gfx.resize(); });
  let last = performance.now(), fcount = 0;
  R.speedMul = 1;
  R.tick = (rdt) => {
    R.time.rdt = rdt; R.time.real += rdt; const dt = rdt * R.time.scale; R.time.dt = dt; R.time.t += dt;
    R.world.update(dt, R.cfg.speed * R.speedMul); R.combat.update(dt, rdt); R.gfx.update(dt, rdt); R.gfx.render(rdt); if (R.ui.update) R.ui.update(rdt);
  };
  const portrait = () => window.innerHeight > window.innerWidth * 1.05;
  // 重いと感じたら、画質を一段ずつ自動で下げる（上げはしない）。コマの間隔の移動平均が 26ms（約38fps）を超え続けたら下げる
  const AQ = { sum: 0, n: 0, lastDown: 0 };
  function adapt(realDt) {
    if (R.query.has('hq') || AQ.off || R.state.paused || R.state.phase === 'title') return;
    if (realDt > 0.1) { AQ.sum = 0; AQ.n = 0; return; }   // 裏から戻った直後・景色の作り直しの一拍は数えない（重さの判定を狂わせる）
    AQ.sum += realDt; AQ.n++;
    if (AQ.n >= 90) { const avg = AQ.sum / AQ.n; AQ.sum = 0; AQ.n = 0; const q = R.cfg.quality || 'mid';
      // 下げても速くならなかった＝重さの原因は画質ではない（省電力モードの 30fps 制限など）。元の画質へ戻して、以後は触らない
      if (AQ.from && avg > AQ.was * 0.88) { const bq = AQ.from; AQ.from = null; AQ.off = true; R.cfg.quality = bq; R.bus.emit('quality', { value: bq }); console.log('[auto quality] no gain, back to', bq, avg.toFixed(3)); return; }
      AQ.from = null;
      if (avg > 0.026 && q !== 'low' && performance.now() - AQ.lastDown > 4000) { const nq = q === 'high' ? 'mid' : 'low'; AQ.lastDown = performance.now(); AQ.from = q; AQ.was = avg; R.cfg.quality = nq; R.bus.emit('quality', { value: nq }); console.log('[auto quality]', q, '->', nq, avg.toFixed(3)); } }
  }
  function frame(now) {
    const real = (now - last) / 1000, rdt = Math.min(0.05, real); last = now; requestAnimationFrame(frame);
    const pt = portrait(); R.ui.rotateOverlay(pt);
    if (pt && !R.state.paused && (R.state.phase === 'duel' || R.state.phase === 'intro')) R.combat.setPaused(true);   // 縦に持ち替えたら、見えないまま進めない
    if ((++fcount & 31) === 0 && (host.clientWidth !== R.gfx.W || host.clientHeight !== R.gfx.H)) R.gfx.resize();      // 回転・ツールバーの出入りで resize が来ない／早すぎる場合の保険
    if (glLost) return;
    R.tick(rdt); adapt(real);
  }
  const start = () => { R.state.phase = 'title'; R.ui.showTitle({ onStart: () => { if (R.audio.unlock) R.audio.unlock(); R.combat.start(1); } }); };
  if (R.query.has('autostart')) { R.combat.start(1); } else start();
  if (!R.query.has('manual')) requestAnimationFrame(frame);
  window.__ride = R;
})();
