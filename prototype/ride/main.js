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
  // 3) 設定の画質（既定 mid＝画素比 1.5 まで）を起動時から効かせる（これまでは最初の設定変更まで画素比 2 のままだった）
  R.bus.emit('quality', { value: R.cfg.quality || 'mid' });
  // 4) 主人公は先に作って、タイトルの裏で数コマ描いておく（シェーダの翻訳と生成の引っかかりを、START の瞬間から外す）
  if (!R.hero && !R.query.has('autostart')) { try { R.hero = R.char.createHero(); R.gfx.scene.add(R.hero.root); } catch (e) { R.hero = null; console.error('[main] prewarm', e); } }
  // 5) タイトルが画面を不透明に覆っている間は、裏の 3D を描かない（出てから 1.5 秒は描く＝シェーダの準備）。発熱と電池の節約
  const cov = { el: null, ok: false, t: 0 };
  const covered = () => {
    if (R.state.phase !== 'title') { cov.el = null; return false; }
    if (!cov.el || !cov.el.isConnected) { const el = document.querySelector('#ui .ti'); if (el !== cov.el) { cov.el = el; cov.t = R.time.real; cov.ok = !!el && /^rgb\(/.test(getComputedStyle(el).backgroundColor); } }
    return cov.ok && !!cov.el && R.time.real - cov.t > 1.5;
  };
  let last = performance.now(), fcount = 0;
  R.speedMul = 1;
  R.tick = (rdt) => {
    R.time.rdt = rdt; R.time.real += rdt; const dt = rdt * R.time.scale; R.time.dt = dt; R.time.t += dt;
    R.world.update(dt, R.cfg.speed * R.speedMul); R.combat.update(dt, rdt); R.gfx.update(dt, rdt); if (!covered()) R.gfx.render(rdt); if (R.ui.update) R.ui.update(rdt);
  };
  // ?stats：画面の左上に、fps・コマの間隔・JS の内訳（world／combat／gfx／ui）・描画の発行（render）・描画回数・三角形・資源の数・景色の先作りの状況を出す（実機で読むための計器。0.5 秒ごとに更新）
  // render は「描画命令を出すまで」の CPU 時間で、GPU が実際に描く時間は含まない（ブラウザからは測れない）。GPU が重いときは、JS が小さいのに fps が落ちる
  let stats = null;
  if (R.query.has('stats')) {
    const el = document.createElement('pre'); el.style.cssText = 'position:fixed;left:max(6px,env(safe-area-inset-left));top:4px;margin:0;padding:3px 6px;z-index:9999;pointer-events:none;background:rgba(0,0,0,.62);color:#b6ff9a;font:10px/1.3 ui-monospace,Menlo,Consolas,monospace;white-space:pre;border-radius:3px'; document.body.appendChild(el);
    const S = stats = { el, n: 0, t0: performance.now(), acc: [0, 0, 0, 0, 0], jsMax: 0, dtMax: 0, slow: 0, calls: 0, tris: 0 }, now = () => performance.now();
    const wrap = (o, k, i) => { const fn = o[k]; if (typeof fn !== 'function') return; o[k] = function () { const t = now(), r = fn.apply(this, arguments); S.acc[i] += now() - t; return r; }; };
    wrap(R.world, 'update', 0); wrap(R.combat, 'update', 1); wrap(R.gfx, 'update', 2); wrap(R.gfx, 'render', 3); wrap(R.ui, 'update', 4);
    const plain = R.tick;
    R.tick = (rdt) => { const a = now(); plain(rdt); const d = now() - a; if (d > S.jsMax) S.jsMax = d; S.n++; const inf = R.gfx.renderer.info; if (inf.render.calls > S.calls) S.calls = inf.render.calls; if (inf.render.triangles > S.tris) S.tris = inf.render.triangles; };
    S.frame = (real) => {
      const ms = real * 1000; if (ms > S.dtMax) S.dtMax = ms; if (ms > 20) S.slow++; const t = now(); if (t - S.t0 < 500 || !S.n) return;
      const n = S.n, A = S.acc, f = (x) => (x / n).toFixed(2), inf = R.gfx.renderer.info, W = R.world, nx = W.next, lb = W.lastBuild, pr = R.gfx.renderer.getPixelRatio();
      el.textContent = `${(n * 1000 / (t - S.t0)).toFixed(0)}fps  ${((t - S.t0) / n).toFixed(1)}ms  max ${S.dtMax.toFixed(0)}  >20ms:${S.slow}\n`
        + `JS ${f(A[0] + A[1] + A[2] + A[4])} (world ${f(A[0])} combat ${f(A[1])} gfx ${f(A[2])} ui ${f(A[4])})  render ${f(A[3])}  max ${S.jsMax.toFixed(1)}\n`
        + `draw ${S.calls}  tri ${(S.tris / 1000).toFixed(0)}k  geo ${inf.memory.geometries} tex ${inf.memory.textures} prog ${inf.programs ? inf.programs.length : 0}\n`
        + `q ${R.cfg.quality || 'mid'} x${pr} ${Math.round(R.gfx.W * pr)}x${Math.round(R.gfx.H * pr)}  ${R.state.phase}:${R.state.duel}  chunks ${W.drawn === undefined ? '-' : W.drawn}/7\n`
        + `pre ${nx ? nx.theme + (nx.staged ? ' ready' : nx.built ? ' built' : ' ' + nx.steps + 'st') + ' ' + nx.ms.toFixed(0) + 'ms max ' + nx.maxStep.toFixed(1) : '-'}  swap ${lb ? lb.theme + (lb.pre ? ' pre ' : ' SYNC ') + lb.swapMs.toFixed(0) + 'ms' : '-'}`;
      S.n = 0; S.t0 = t; A.fill(0); S.jsMax = 0; S.dtMax = 0; S.slow = 0; S.calls = 0; S.tris = 0;
    };
  }
  const portrait = () => window.innerHeight > window.innerWidth * 1.05;
  // 重いと感じたら、画質を一段ずつ自動で下げる（上げはしない）。コマの間隔の移動平均が 26ms（約38fps）を超え続けたら下げる
  const AQ = { sum: 0, n: 0, lastDown: 0 };
  function adapt(realDt) {
    if (R.query.has('hq') || AQ.off || R.state.paused || R.state.phase === 'title') return;
    if (realDt > 0.1) { AQ.sum = 0; AQ.n = 0; return; }   // 裏から戻った直後・景色の作り直しの一拍は数えない（重さの判定を狂わせる）
    AQ.sum += realDt; AQ.n++;
    if (AQ.n >= 90) { const avg = AQ.sum / AQ.n; AQ.sum = 0; AQ.n = 0; const q = R.cfg.quality || 'mid';
      // 下げても速くならなかった＝重さの原因は画質ではない（省電力モードの 30fps 制限など）。元の画質へ戻して、以後は触らない
      if (AQ.from && avg > AQ.was * 0.94) { const bq = AQ.from; AQ.from = null; AQ.off = true; R.cfg.quality = bq; R.bus.emit('quality', { value: bq }); console.log('[auto quality] no gain, back to', bq, avg.toFixed(3)); return; }
      AQ.from = null;
      if (avg > 0.026 && q !== 'low' && performance.now() - AQ.lastDown > 4000) { const nq = q === 'high' ? 'mid' : 'low'; AQ.lastDown = performance.now(); AQ.from = q; AQ.was = avg; R.cfg.quality = nq; R.bus.emit('quality', { value: nq }); console.log('[auto quality]', q, '->', nq, avg.toFixed(3)); } }
  }
  function frame(now) {
    const real = (now - last) / 1000, rdt = Math.min(0.05, real); last = now; requestAnimationFrame(frame);
    const pt = portrait(); R.ui.rotateOverlay(pt);
    if (pt && !R.state.paused && (R.state.phase === 'duel' || R.state.phase === 'intro')) R.combat.setPaused(true);   // 縦に持ち替えたら、見えないまま進めない
    if ((++fcount & 31) === 0 && (host.clientWidth !== R.gfx.W || host.clientHeight !== R.gfx.H)) window.dispatchEvent(new Event('resize'));      // 回転・ツールバーの出入りで resize が来ない／早すぎる場合の保険
    if (glLost) return;
    R.tick(rdt); adapt(real); if (stats) stats.frame(real);
  }
  const start = () => { R.state.phase = 'title'; R.ui.showTitle({ onStart: () => { if (R.audio.unlock) R.audio.unlock(); R.combat.start(1); } }); };
  if (R.query.has('autostart')) { R.combat.start(1); } else start();
  if (!R.query.has('manual')) requestAnimationFrame(frame);
  window.__ride = R;
})();
