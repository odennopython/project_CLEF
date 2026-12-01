// 実入力（マウス／タッチ）での通し確認と撮影。node prototype/core/tools/shoot.js
const { chromium } = require('playwright'); const path = require('path');
const url = 'file://' + path.resolve(__dirname, '..', 'index.html'); const out = path.resolve(__dirname, '..', 'shots');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch();
  // 1) マウスで教えを通す（見習い→定速会の最初の合速）
  let ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 }); let p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(url + '?mute&seed=5'); await sleep(300); await p.screenshot({ path: out + '/01_title.png' });
  const st = () => p.evaluate(() => { const s = CORE.G.sim; return { t: s.t, e: s.E.type, est: s.E.st, ehp: s.E.hp, pst: s.P.st, php: s.P.hp, c: s.charge(), tc: s.E.tc, tut: CORE.G.tutParry, idx: s.idx }; });
  const log = [];
  await p.mouse.move(400, 200); await p.mouse.down(); await sleep(700); await p.screenshot({ path: out + '/02_hold.png' }); await sleep(450); await p.mouse.up(); await sleep(120); await p.screenshot({ path: out + '/03_cut.png' }); log.push(['after first cut', await st()]);
  await sleep(600); await p.mouse.down(); await sleep(1500); await p.screenshot({ path: out + '/04_edge.png' }); await sleep(120); await p.mouse.up(); await sleep(150); log.push(['after edge cut', await st()]);
  await sleep(900); await p.mouse.down(); await sleep(600); await p.mouse.up(); await sleep(250); await p.screenshot({ path: out + '/05_finish.png' }); log.push(['after finisher', await st()]);
  // 定速会：教えの止めで待ってくれる → 押して合速 → 押したまま溜めて離す
  for (let i = 0; i < 400; i++) { const s = await st(); if (s.e === 'teiso' && s.est === 'windup') break; await sleep(30); }
  await sleep(350); await p.screenshot({ path: out + '/06_tell.png' });
  for (let i = 0; i < 400; i++) { const s = await st(); if (s.est === 'burst' && s.tc - s.t < 0.1) break; await sleep(15); }
  await sleep(500); await p.screenshot({ path: out + '/07_freeze.png' }); log.push(['frozen (waiting for press)', await st()]);
  await p.mouse.down(); await sleep(60); await p.screenshot({ path: out + '/08_parry.png' }); log.push(['after press', await st()]);
  await sleep(900); await p.screenshot({ path: out + '/09_flowhold.png' }); await p.mouse.up(); await sleep(140); await p.screenshot({ path: out + '/10_flowcut.png' }); log.push(['after flow cut', await st()]);
  // 溜めすぎ→失速
  await sleep(2600); await p.mouse.down(); await sleep(2000); await p.screenshot({ path: out + '/11_stall.png' }); log.push(['stall?', await st()]); await p.mouse.up();
  for (const l of log) console.log(l[0], JSON.stringify(l[1]));
  await ctx.close();
  // 2) タッチ（CDP）で押す／離すが通るか
  ctx = await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.goto(url + '?mute&seed=5'); await sleep(300); const cdp = await ctx.newCDPSession(p);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 700, y: 300 }] }); await sleep(1100);
  const mid = await p.evaluate(() => ({ pst: CORE.G.sim.P.st, c: CORE.G.sim.charge() }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(200);
  const aft = await p.evaluate(() => ({ pst: CORE.G.sim.P.st, ehp: CORE.G.sim.E.hp, cuts: CORE.G.sim.fs.cuts }));
  console.log('touch hold', JSON.stringify(mid), 'after release', JSON.stringify(aft)); await ctx.close();
  // 3) ボットの実演を撮る（出来事の瞬間）
  for (const [bot, start] of [['human', 'neko'], ['expert', 'mufu']]) {
    ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 }); p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.goto(url + `?mute&seed=11&bot=${bot}&start=${start}&manual`);
    const want = { tell: 1, parry: 1, counter: 1, cut: 1, hit: 1, broken: 1, finish: 1, guarded: 1 }; const got = {};
    for (let f = 0; f < 60 * 70; f++) {
      const evs = await p.evaluate(() => { const s = CORE.G.sim; const before = s.ev.length; const orig = s.emit; const seen = []; s.emit = function (k, d) { seen.push(k); return orig.call(this, k, d); }; CORE.frame(1 / 60); s.emit = orig; return { seen, hold: s.P.st === 'hold' ? s.charge() : 0, est: s.E.st, done: s.done }; });
      for (const k of evs.seen) if (want[k] && !got[k]) { got[k] = 1; for (let j = 0; j < (k === 'tell' ? 24 : 3); j++) await p.evaluate(() => CORE.frame(1 / 60)); await p.screenshot({ path: `${out}/${bot}_${k}.png` }); }
      if (evs.hold > 0.9 && !got.hold) { got.hold = 1; await p.screenshot({ path: `${out}/${bot}_hold.png` }); }
      if (evs.done) break;
    }
    console.log(bot, 'shots', Object.keys(got).join(',')); await ctx.close();
  }
  // 4) ?tune の画面
  ctx = await b.newContext({ viewport: { width: 844, height: 390 } }); p = await ctx.newPage(); await p.goto(url + '?mute&tune&bot=human&start=teiso'); await sleep(2500); await p.screenshot({ path: out + '/12_tune.png' });
  const n = await p.evaluate(() => document.querySelectorAll('#tune input[type=range]').length); console.log('tune sliders', n);
  await p.evaluate(() => { const el = document.querySelector('#tune input[data-k=chargeTime]'); el.value = 1.5; el.dispatchEvent(new Event('input', { bubbles: true })); }); console.log('chargeTime now', await p.evaluate(() => CORE.T.chargeTime));
  if (errs.length) console.log('ERRORS', errs); await b.close();
})();
