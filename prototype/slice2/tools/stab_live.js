// 止まりの網・実時間（docs/102）：本物の rAF・本物のタイマー・CDP のタッチで、遊びの外と中の道を一つずつ通し、「画が進むか・遊びが進むか・指が届くか」を毎段で確かめる。
//   node tools/stab_live.js [段…]   段：home select settings start pause hide freeze resize mash idle lose cpretry homeback ring（既定は全部、この順）
//   環境変数 Q（画質、既定 low）・SEED（7）・OUT（結果の JSON）・SHOTS（撮る所。空なら撮らない）
//   確かめる物（各段の終わり）：L.frames が 1 秒で増える（画が固まっていない）・R.time.real が進む・遊びの中なら模擬の出来事が 25 秒以内に増える・
//   画面の下 2/3 の点に指を置いた時に一番上にある物が canvas（＝はじきが届く）・L.tickErr が増えていない・pageerror／console error が無い。
const { open, launch } = require('./harness'), fs = require('fs'), path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MID = JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1 }, st: { 1: { tries: 3, clears: 1, deaths: 2, maxSet: 11, bestSec: 201 }, 2: { tries: 2, clears: 1, deaths: 1, maxSet: 11, bestSec: 240 }, 3: { tries: 2, clears: 0, deaths: 2, maxSet: 7, bestSec: 0 } }, skills: { mawari: 1, kazenori: 1 }, shown: { cut: 1, mawari: 1, kaze: 1 }, ring: { best: 1, fights: 6, tries: 1, deaths: 1 } });
(async () => {
  const ALL = ['home', 'select', 'settings', 'start', 'pause', 'hide', 'freeze', 'resize', 'mash', 'idle', 'lose', 'cpretry', 'homeback', 'ring'];
  const want = process.argv.slice(2).length ? process.argv.slice(2) : ALL, Qq = process.env.Q || 'low', SEED = process.env.SEED || '7', SH = process.env.SHOTS || '';
  const b = await launch(), out = []; let fails = 0;
  const init = `(() => { if (window.name === 'kz-stab') return; window.name = 'kz-stab'; try { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(MID)}); } catch (e) {} })();`;
  let P = null;
  const page = async (q) => { if (P) await P.p.close().catch(() => {}); const o = await open(b, 390, 844, 1, `q=${Qq}&seed=${SEED}&` + q, { live: true, touch: true, init }); o.cdp = await o.p.context().newCDPSession(o.p); P = o; await sleep(1500); return o; };
  const ev = (fn, a) => P.p.evaluate(fn, a);
  const st = () => ev(() => { const L = window.__slice, R = L.R, S = R.combat.sim && R.combat.sim(); return { frames: L.frames, real: +R.time.real.toFixed(2), phase: R.state.phase, paused: !!R.state.paused, kind: R.home.kind(), wait: R.ui.waiting(), ei: S ? S.ei : -1, mode: S ? S.mode : '', evN: S ? S.events.length : 0, tickErr: L.tickErr || 0, ctxLost: L.ctxLost || 0, size: L.size, url: location.search }; });
  const touch = (type, pts) => P.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i + 1 })) });
  const tap = async (x, y) => { await touch('touchStart', [[x, y]]); await sleep(40); await touch('touchEnd', []); };
  const flick = async (x, y, dx, dy) => { await touch('touchStart', [[x, y]]); for (let k = 1; k <= 3; k++) { await touch('touchMove', [[x + dx * k / 3, y + dy * k / 3]]); await sleep(12); } await touch('touchEnd', []); };
  const tapEl = async (sel, text) => { const r = await ev(([sel, text]) => { const e = [...document.querySelectorAll(sel)].find((x) => (!text || x.textContent.trim().startsWith(text)) && x.getBoundingClientRect().width > 0); if (!e) return null; const c = e.getBoundingClientRect(); return [c.left + c.width / 2, c.top + c.height / 2]; }, [sel, text]); if (!r) return false; await tap(r[0], r[1]); return true; };
  // 指が届くか：画面の下 2/3 に 12 点、一番上の要素が canvas か（pointer-events の抜け）
  const reach = () => ev(() => { const bad = []; const W = innerWidth, H = innerHeight; for (const fx of [0.2, 0.5, 0.8]) for (const fy of [0.4, 0.55, 0.7, 0.85]) { const e = document.elementFromPoint(W * fx, H * fy); if (!e || e.tagName !== 'CANVAS') bad.push(`${fx},${fy}:${e ? e.tagName + '.' + (e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className) : 'null'}`); } return bad; });
  // 画と遊びが進むか（ms の間）
  const alive = async (ms = 1500) => { const a = await st(); await sleep(ms); const z = await st(); return { a, z, draw: z.frames - a.frames, real: +(z.real - a.real).toFixed(2), ev: z.evN - a.evN }; };
  const shot = async (n) => { if (SH) await P.p.screenshot({ path: path.join(SH, 'live_' + n + '.jpg'), quality: 60 }); };
  const rec = (name, ok, d) => { if (!ok) fails++; const o = Object.assign({ step: name, ok }, d, { errs: P ? P.errs.splice(0) : [] }); if (o.errs.length) { o.ok = false; if (ok) fails++; } out.push(o); console.log(JSON.stringify(o)); };
  const inPlay = async (sec = 25) => { const t0 = Date.now(); let s = await st(); while (!(s.phase === 'duel' || s.phase === 'intro') && Date.now() - t0 < sec * 1000) { await sleep(500); s = await st(); } return s; };
  // 遊びが進む（出来事が増える）まで待つ
  const progresses = async (sec = 25) => { const a = await st(); const t0 = Date.now(); let z = a; while (Date.now() - t0 < sec * 1000) { await sleep(1000); z = await st(); if (z.evN !== a.evN || z.ei !== a.ei) return { ok: true, a, z, sec: (Date.now() - t0) / 1000 }; } return { ok: false, a, z }; };
  try {
    for (const s of want) {
      if (s === 'home') { await page(''); const al = await alive(); rec('home', al.draw > 0 && al.real > 0 && al.a.kind === 'home', al); await shot('home'); }
      if (s === 'select') { if (!P) await page(''); await tapEl('.kz-home .subs button', 'ステージ選択'); await sleep(900); const k1 = (await st()).kind; await tapEl('.kz-row:not([disabled])', ''); await sleep(300); await shot('select'); await tapEl('.kz-bar .back'); await sleep(700); const al = await alive(); rec('select', k1 === 'select' && al.z.kind === 'home' && al.draw > 0, { k1, al }); }
      if (s === 'settings') { if (!P) await page(''); await tapEl('.kz-home .subs button', '設定'); await sleep(900); const k1 = (await st()).kind; await tapEl('.kz-seg button', '弱め'); await tapEl('.kz-seg button', '標準'); await tapEl('.kz-set .act', '見る'); await sleep(800); const k2 = (await st()).kind; await tapEl('.kz-bar .back'); await sleep(600); await tapEl('.kz-bar .back'); await sleep(700); const al = await alive(); rec('settings', k1 === 'settings' && k2 === 'credits' && al.z.kind === 'home' && al.draw > 0, { k1, k2, al }); }
      if (s === 'start') { if (!P) await page(''); await tapEl('.kz-home .primary'); const z = await inPlay(); const pr = await progresses(); const r = await reach(); rec('start', (z.phase === 'duel' || z.phase === 'intro') && pr.ok && !r.length, { z, pr, reach: r }); }
      if (s === 'pause') { if (!P || !['duel', 'intro'].includes((await st()).phase)) { await page('stage=1&autostart&bot=human'); await inPlay(); }
        await sleep(3000); const okBtn = await tapEl('#ui .pzb.on'); await sleep(700); const a = await st(); const al1 = await alive(1500);
        await tapEl('.kz-pause .rows button', '設定'); await sleep(800); const k2 = (await st()).kind; await tapEl('.kz-bar .back'); await sleep(600);
        await tapEl('.kz-pause .primary'); await sleep(800); const z = await st(); const pr = await progresses(); const r = await reach();
        rec('pause', okBtn && a.paused && a.kind === 'pause' && al1.ev === 0 && al1.draw > 0 && k2 === 'settings' && !z.paused && pr.ok && !r.length, { okBtn, a, pausedEv: al1.ev, pausedDraw: al1.draw, k2, z, pr, reach: r }); }
      if (s === 'hide') { if (!P || !['duel', 'intro'].includes((await st()).phase)) { await page('stage=2&autostart&bot=human'); await inPlay(); }
        await sleep(2000);
        await ev(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
        await sleep(2500); const a = await st(); const ac = await ev(() => window.RIDE.audio && window.RIDE.audio.ctx ? window.RIDE.audio.ctx.state : null).catch(() => null);
        await ev(() => { delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: false })); });
        await sleep(800); const k = (await st()).kind; await tapEl('.kz-pause .primary'); await sleep(800); const z = await st(); const pr = await progresses(); const r = await reach();
        rec('hide', a.paused && k === 'pause' && !z.paused && pr.ok && !r.length, { a, audioHidden: ac, k, z, pr, reach: r }); }
      if (s === 'freeze') { if (!P || !['duel', 'intro'].includes((await st()).phase)) { await page('stage=3&autostart&bot=human'); await inPlay(); }
        await sleep(2000); await P.cdp.send('Page.setWebLifecycleState', { state: 'frozen' }); await sleep(4000); await P.cdp.send('Page.setWebLifecycleState', { state: 'active' }); await sleep(1000);
        const s1 = await st(); if (s1.paused) { await tapEl('.kz-pause .primary'); await sleep(800); }
        const al = await alive(); const pr = await progresses(); const r = await reach(); rec('freeze', al.draw > 0 && pr.ok && !r.length, { s1, al, pr, reach: r }); }
      if (s === 'resize') { if (!P || !['duel', 'intro'].includes((await st()).phase)) { await page('stage=4&autostart&bot=human'); await inPlay(); }
        const sizes = [[844, 390], [390, 844], [430, 932], [375, 667], [320, 568], [390, 664], [390, 844]], rs = [];
        for (const [w, h] of sizes) { await P.p.setViewportSize({ width: w, height: h }); await sleep(1200); const x = await st(); rs.push({ w, h, size: x.size, paused: x.paused, kind: x.kind }); if (x.paused && w < h) { await tapEl('.kz-pause .primary'); await sleep(600); } }
        const al = await alive(); const pr = await progresses(); const r = await reach(); await shot('resize'); rec('resize', al.draw > 0 && pr.ok && !r.length && rs[0].paused, { rs, al, pr, reach: r }); }
      if (s === 'mash') { await page('stage=1&autostart'); await inPlay(); const t0 = Date.now(); let n = 0; const dirs = [[0, 90], [0, -90], [90, 0], [-90, 0]];
        while (Date.now() - t0 < 15000) { const d = dirs[(Math.random() * 4) | 0]; await flick(195 + (Math.random() - 0.5) * 120, 560 + (Math.random() - 0.5) * 200, d[0], d[1]); n++; if (Math.random() < 0.3) await tap(100 + Math.random() * 190, 400 + Math.random() * 300); }
        const inN = await ev(() => (window.RIDE.combat.sim() || { events: [] }).events.filter((e) => e.type === 'input' || e.type === 'flick' || e.type === 'swing' || e.type === 'guardStart').length);
        const al = await alive(); const r = await reach(); rec('mash', al.draw > 0 && !r.length, { flicks: n, inN, al, reach: r }); }
      if (s === 'idle') { await page('stage=2&autostart'); await inPlay(); const t0 = Date.now(); let z = await st(); while (Date.now() - t0 < 150000 && z.wait !== 'defeat' && z.kind !== 'lose') { await sleep(2000); z = await st(); }
        const al = await alive(); rec('idle', (z.wait === 'defeat' || z.kind === 'lose') && al.draw > 0, { z, al, sec: (Date.now() - t0) / 1000 }); await shot('idle_lose'); }
      if (s === 'lose') { let z = await st(); if (!(z.wait === 'defeat' || z.kind === 'lose')) { rec('lose', false, { why: 'no defeat', z }); continue; }
        // 負けの流れは R.time.real（ゲームの実時間）で進む：2 秒より前の触れは効かない・記録が出て 0.4 秒から戻る。機械が遅いと壁の時計と合わないので、戻るまで 1.5 秒おきに触れる（最長 180 秒）
        { const t0 = Date.now(); let x = await st(); while ((x.kind === 'lose' || x.wait === 'defeat') && Date.now() - t0 < 180000) { await tap(195, 500); await sleep(1500); x = await st(); } }
        await sleep(1500); const a = await st(); const pr = await progresses(); const r = await reach(); rec('lose', (a.phase === 'duel' || a.phase === 'intro') && a.kind !== 'lose' && pr.ok && !r.length, { a, pr, reach: r }); }
      if (s === 'cpretry') { await page('stage=3&autostart&bot=human'); await inPlay(); await sleep(4000); await tapEl('#ui .pzb.on'); await sleep(700); const lb = await ev(() => { const x = document.querySelectorAll('.kz-pause .rows button')[0]; return x && x.textContent; });
        await tapEl('.kz-pause .rows button', lb); await sleep(1500); const a = await st(); const pr = await progresses(30); const r = await reach(); rec('cpretry', !a.paused && pr.ok && !r.length, { lb, a, pr, reach: r }); }
      if (s === 'homeback') { if (!P || !['duel', 'intro'].includes((await st()).phase)) { await page('stage=1&autostart&bot=human'); await inPlay(); }
        await sleep(2000); await tapEl('#ui .pzb.on'); await sleep(700); const nav = P.p.waitForNavigation({ timeout: 20000 }).catch(() => null); await tapEl('.kz-pause .rows button', 'ホームへ'); await nav;
        await P.p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 300000, polling: 1000 }).catch(() => {}); await sleep(2000); const al = await alive(); rec('homeback', al.z.kind === 'home' && al.draw > 0, { al }); }
      if (s === 'ring') { await page('ring&autostart&bot=human'); await inPlay(); const pr = await progresses(30); const al = await alive(); rec('ring', pr.ok && al.draw > 0, { pr, al }); }
    }
  } catch (e) { rec('EXC', false, { e: String(e.stack || e).slice(0, 600) }); }
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
  console.log('fails', fails); await b.close();
})();
