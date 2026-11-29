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
  function frame(now) { const rdt = Math.min(0.05, (now - last) / 1000); last = now; R.ui.rotateOverlay(portrait()); R.tick(rdt); requestAnimationFrame(frame); }
  const start = () => { R.state.phase = 'title'; R.ui.showTitle({ onStart: () => { if (R.audio.unlock) R.audio.unlock(); R.combat.start(1); } }); };
  if (R.query.has('autostart')) { R.combat.start(1); } else start();
  if (!R.query.has('manual')) requestAnimationFrame(frame);
  window.__ride = R;
})();
