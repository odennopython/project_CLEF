// 実入力の確認（390×844、マウスとタッチ）。教えの止めの中で 触れる → 上へはじく、その後 置いて引く／左右・下へはじく。タイトルと教えの画も撮る。
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => { const b = await launch(); const out = {};
  const { p, errs } = await open(b, 390, 844, 1, 'seed=7&q=high', { touch: true });
  const tick = (n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); const S = L.R.combat.sim(); return S ? { mode: S.mode, hold: S.hold && S.hold.kind, stats: S.stats, p: [+S.p.x.toFixed(2), +S.p.z.toFixed(2)], B: +S.e.B.toFixed(1), pa: S.pa && S.pa.kind, stick: [S.stick.x, S.stick.y] } : { phase: L.R.state.phase }; }, n);
  const shot = (n) => p.screenshot({ path: path.join(SLICE2, 'shots', n) });
  await tick(30); await shot('in_00_title.png'); out.title = await tick(1);
  await p.mouse.click(195, 600); let r = await tick(2); out.started = r.mode;
  for (let i = 0; i < 400 && !(r = await tick(2)).hold; i++); out.hold1 = r.hold; await tick(20); await shot('in_01_teach_tap.png');
  await p.mouse.click(200, 650); r = await tick(3); out.afterTap = { touch: r.stats.touch, pa: r.pa };
  for (let i = 0; i < 200 && !(r = await tick(2)).hold; i++); out.parry = (r.stats.parry || 0) + (r.stats.perfect || 0); out.hold2 = r.hold; await tick(15); await shot('in_02_teach_cut.png');
  await p.mouse.move(200, 650); await p.mouse.down(); await p.mouse.move(200, 630, { steps: 2 }); await p.mouse.move(200, 590, { steps: 2 }); await p.mouse.up(); r = await tick(4); out.afterFlick = { pa: r.pa, swing: r.stats.swing };
  for (let i = 0; i < 30; i++) r = await tick(2); out.cut = r.stats.cut; out.B = r.B; await shot('in_03_rule.png');
  // 置いて引く：置いて 220ms 待ってから左へ
  const p0 = r.p; await p.mouse.move(200, 680); await p.mouse.down(); await new Promise((q) => setTimeout(q, 230)); await p.mouse.move(180, 680, { steps: 2 }); await p.mouse.move(140, 680, { steps: 3 }); r = await tick(2); out.stick = r.stick; for (let i = 0; i < 18; i++) r = await tick(2); await shot('in_04_drag.png'); await p.mouse.up(); r = await tick(2); out.dragMoved = [+(r.p[0] - p0[0]).toFixed(2), +(r.p[1] - p0[1]).toFixed(2)]; out.stickAfter = r.stick;
  // タッチ：触れる／下へはじく／右へはじく
  const cdp = await p.context().newCDPSession(p), tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const s0 = Object.assign({}, r.stats);
  await tp('touchStart', 200, 700); await tp('touchEnd'); r = await tick(30);
  await tp('touchStart', 200, 700); await tp('touchMove', 200, 715); await tp('touchMove', 200, 740); await tp('touchEnd'); r = await tick(30);
  await tp('touchStart', 200, 700); await tp('touchMove', 215, 700); await tp('touchMove', 240, 700); await tp('touchEnd'); r = await tick(6); await shot('in_05_dodge.png'); r = await tick(30);
  out.touch = { touch: (r.stats.touch || 0) - (s0.touch || 0), back: (r.stats.backStart || 0) - (s0.backStart || 0), dodge: (r.stats.dodgeStart || 0) - (s0.dodgeStart || 0) };
  // 休止：右上のボタン
  await p.mouse.click(390 - 28, 61); r = await tick(5); out.paused = await p.evaluate(() => window.RIDE.state.paused); await shot('in_06_pause.png'); await p.mouse.click(195, 400); await tick(3); out.resumed = !(await p.evaluate(() => window.RIDE.state.paused));
  out.errs = errs; out.err = await p.evaluate(() => document.getElementById('err').textContent); console.log(JSON.stringify(out)); await b.close(); })();
