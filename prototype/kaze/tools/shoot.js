// 風の試作の撮影と実入力の確認。使い方: node prototype/kaze/tools/shoot.js
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const url = 'file://' + path.resolve(__dirname, '..', 'index.html'), OUT = path.resolve(__dirname, '..', 'shots');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  const adv = (s) => p.evaluate((s) => KAZE.advance(s), s), shot = (n) => p.screenshot({ path: path.join(OUT, n + '.png') });
  const st = () => p.evaluate(() => { const S = KAZE.sim; return S && { mode: S.mode, hold: S.hold && S.hold.kind, msg: S.msg && S.msg.text, d: +S.dirPE().d.toFixed(2), px: +S.p.x.toFixed(2), pz: +S.p.z.toFixed(2), B: Math.round(S.e.B), P: Math.round(S.p.P), stats: S.stats, pa: S.pa && S.pa.kind }; });
  const res = { input: {} };
  // (1) マウスの実入力で教えを通す
  await p.goto(url + '?manual&mute&seed=7'); await shot('00_title');
  await p.mouse.click(195, 600); await adv(0.2);
  for (let i = 0; i < 600 && !(await st()).hold; i++) await adv(1 / 30);
  await adv(0.3); res.input.holdParry = await st(); await shot('01_teach_tap');
  await p.mouse.click(200, 650); await adv(1 / 60); await adv(0.05); await shot('02_parry'); await adv(0.1); await shot('02b_parry_after');
  for (let i = 0; i < 200 && (await st()).hold !== 'cut'; i++) await adv(1 / 30);
  await adv(0.2); res.input.holdCut = await st(); await shot('03_teach_cut');
  await p.mouse.move(200, 650); await p.mouse.down(); await p.mouse.move(200, 600, { steps: 2 }); await p.mouse.up();
  await adv(0.12); await shot('04_counter_air'); await adv(0.12); await shot('05_counter_hit'); await adv(0.25); res.input.afterCut = await st(); await shot('06_rule');
  // 置いて引く（マウス）
  const s0 = await st(); await p.mouse.move(200, 650); await p.mouse.down(); await p.waitForTimeout(220); await p.mouse.move(150, 650, { steps: 3 }); await adv(0.6); const s1 = await st(); await shot('07_drag_left'); await p.mouse.up();
  res.input.drag = { from: [s0.px, s0.pz], to: [s1.px, s1.pz], moved: +Math.hypot(s1.px - s0.px, s1.pz - s0.pz).toFixed(2) };
  // (2) タッチ（CDP）：触れる・はじく・置いて引く
  const cdp = await ctx.newCDPSession(p);
  const tp = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
  const before = (await st()).stats;
  await tp('touchStart', 300, 700); await tp('touchEnd'); await adv(0.5);
  await tp('touchStart', 300, 700); await tp('touchMove', 300, 740); await tp('touchEnd'); await adv(0.5);
  await tp('touchStart', 300, 700); await tp('touchMove', 350, 700); await tp('touchEnd'); await adv(0.5);
  const after = (await st()).stats; res.input.touch = { touch: (after.touch || 0) - (before.touch || 0), back: (after.backStart || 0) - (before.backStart || 0), dodge: (after.dodgeStart || 0) - (before.dodgeStart || 0) };
  // (3) bot の通し：出来事ごとに撮る
  await p.goto(url + '?manual&mute&autostart&bot=human&seed=7&noteach');
  const want = ['tell', 'parry', 'perfect', 'cut', 'mikiri', 'miss', 'hit', 'deflected', 'break', 'issen', 'block', 'stomp', 'flank', 'evaded'], got = {}; let n = 0, t = 0; const dl = [];
  while (t < 240) {
    const r = await p.evaluate(() => { KAZE.advance(1 / 60); const S = KAZE.sim; const ev = S.events.slice(-6).filter((e) => S.rt - e.rt < 1 / 60 + 1e-6).map((e) => e.type + (e.type === 'tell' ? ':' + e.name : '')); return { ev, done: S.done, d: S.dirPE().d, ei: S.ei, mode: S.mode, rt: S.rt, peril: S.action && S.action.peril, sh: S.action && !S.action.resolved && S.action.move.shape, u: S.action && !S.action.resolved ? (S.gt - S.action.t0) / (S.action.T - S.action.t0) : 0 }; });
    t += 1 / 60; if (Math.round(t * 60) % 12 === 0) dl.push([+t.toFixed(1), +r.d.toFixed(2), r.ei]);
    for (const e of r.ev) { const k = e.split(':')[0]; if (want.includes(k) && (got[e] || 0) < (k === 'cut' || k === 'parry' ? 2 : 1) && k !== 'tell') { got[e] = (got[e] || 0) + 1; await adv(k === 'issen' ? 0.5 : 0.05); t += k === 'issen' ? 0.5 : 0.05; await shot(`b${String(n++).padStart(2, '0')}_${r.ei}_${e}`); } }
    if (r.sh && r.u > 0.7 && !got['zone:' + r.sh + (r.peril || '')]) { got['zone:' + r.sh + (r.peril || '')] = 1; await shot(`b${String(n++).padStart(2, '0')}_${r.ei}_zone_${r.sh}${r.peril ? '_' + r.peril : ''}`); }
    if (r.d > 4.6 && !got['far' + r.ei]) { got['far' + r.ei] = 1; await shot(`b${String(n++).padStart(2, '0')}_${r.ei}_far`); }
    if (r.done) break;
  }
  res.bot = { seconds: +t.toFixed(1), done: await p.evaluate(() => KAZE.sim.done), losses: await p.evaluate(() => KAZE.sim.losses), cam: await p.evaluate(() => KAZE.camStats()), camMaxDegS: await p.evaluate(() => +KAZE.sim.camStat.maxDeg.toFixed(0)), shots: Object.keys(got) };
  fs.writeFileSync(path.join(OUT, 'distance_timeline.json'), JSON.stringify(dl));
  // (4) 調整のスライダー
  await p.setViewportSize({ width: 900, height: 844 }); await p.goto(url + '?tune&manual&mute');
  res.tune = await p.evaluate(() => { const el = document.getElementById('s_vmax'); el.value = 6; el.dispatchEvent(new Event('input')); return { n: document.querySelectorAll('#tune input').length, vmax: KAZE.CFG.vmax }; });
  await shot('09_tune'); await p.evaluate(() => document.getElementById('tReset').click());
  res.errors = errs; console.log(JSON.stringify(res, null, 1));
  fs.writeFileSync(path.join(OUT, 'shoot.json'), JSON.stringify(res, null, 1));
  await b.close();
})();
