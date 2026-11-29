// main.js：起動と毎コマの進行。模块の呼び出し順だけを持つ。
(() => {
  const R = window.RIDE, host = document.getElementById('game');
  R.gfx.init(host); R.world.init(R.gfx.scene); R.ui.init(document.getElementById('ui')); if (R.audio.init) R.audio.init(); R.combat.init({ host });
  let last = performance.now();
  R.speedMul = 1;
  R.tick = (rdt) => {
    R.time.rdt = rdt; R.time.real += rdt; const dt = rdt * R.time.scale; R.time.dt = dt; R.time.t += dt;
    R.world.update(dt, R.cfg.speed * R.speedMul); R.combat.update(dt, rdt); R.gfx.update(dt, rdt); R.gfx.render(rdt); if (R.ui.update) R.ui.update(rdt);
  };
  const portrait = () => window.innerHeight > window.innerWidth * 1.05;
  // 重いと感じたら、画質を一段ずつ自動で下げる（上げはしない）。コマの間隔の移動平均が 26ms（約38fps）を超え続けたら下げる
  const AQ = { sum: 0, n: 0, lastDown: 0 };
  function adapt(realDt) {
    if (R.query.has('hq') || R.state.paused || R.state.phase === 'title') return; AQ.sum += realDt; AQ.n++;
    if (AQ.n >= 90) { const avg = AQ.sum / AQ.n; AQ.sum = 0; AQ.n = 0; const q = R.cfg.quality || 'mid';
      if (avg > 0.026 && q !== 'low' && performance.now() - AQ.lastDown > 4000) { const nq = q === 'high' ? 'mid' : 'low'; AQ.lastDown = performance.now(); R.cfg.quality = nq; R.bus.emit('quality', { value: nq }); console.log('[auto quality]', q, '->', nq, avg.toFixed(3)); } }
  }
  function frame(now) { const real = (now - last) / 1000, rdt = Math.min(0.05, real); last = now; R.ui.rotateOverlay(portrait()); R.tick(rdt); adapt(real); requestAnimationFrame(frame); }
  const start = () => { R.state.phase = 'title'; R.ui.showTitle({ onStart: () => { if (R.audio.unlock) R.audio.unlock(); R.combat.start(1); } }); };
  if (R.query.has('autostart')) { R.combat.start(1); } else start();
  if (!R.query.has('manual')) requestAnimationFrame(frame);
  window.__ride = R;
})();
