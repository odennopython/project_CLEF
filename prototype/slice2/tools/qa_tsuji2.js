// 飆（end.js、?tsuji=1&dev=1&tworld=1）を人の遊び方で約 10 辻（docs/154 §26）。戦いは bot human（倒れない）、辻と手放しの画は指で。
//   辻の画：授けの札の数・字の重なり・長押し（0.6 秒）で説明が出て、離しても選ばれないか → 触れて選ぶ（誓いは避ける）。
//   手放しの画（授けが 4 つの時）：1 回目は「やめる」（持ち物が変わらないか）、2 回目からは下の 1 つに触れて入れ替える。手放した授けが、その後の辻の札に再び出ないか。
//   辻の後 2 秒を 0.1 秒おきに撮る（区間の継ぎ目）。毎コマ、寄せの外のカメラの跳び（1.5m 超）・主人公が画の外。
//   最後に手を離して負ける → 負けの札（巻き戻し）を実時間 0.1 秒おきに 40 枚 →「もう一度」→ 授けが初めに戻るか（上の印の数）。
//   KZ_SHELL=0|1 ES=7 TSUJI=10 node tools/qa_tsuji2.js → shots/qa/tsuji2/{plain|shell}/*.png・strip_*.jpg・tsuji2.json
const Q = require('./qa_lib.js'), path = require('path'), fs = require('fs'), cp = require('child_process');
const TAG = process.env.KZ_SHELL === '1' ? 'shell' : 'plain', OUT = path.join(__dirname, '..', 'shots/qa/tsuji2', TAG); fs.mkdirSync(OUT, { recursive: true });
const NT = +(process.env.TSUJI || 10), ES = process.env.ES || 7, W = process.env.TWORLD === '0' ? '' : '&tworld=1';
const sheet = (f, fr, cols = 10) => fr.length && cp.execFileSync('python3', [path.join(__dirname, 'sheet.py'), f, ...fr], { env: Object.assign({}, process.env, { H: '300', COLS: String(cols) }) });
(async () => { const b = await Q.launch(), o = { tsuji: [], drops: [], cam: [], camN: 0, offscreen: 0, errs: [] }; let gone = [], held = [];
  const r = await Q.openQA(b, `stage=1&dev=1&tsuji=1${W}&es=${ES}&autostart&seed=7&q=low`, { init: Q.seed(Q.PROG(), Q.META()) }); const p = r.p; await Q.wait(p, 2500);
  if (await p.evaluate(() => { const d = document.getElementById('devp'); return !!d && getComputedStyle(d).display !== 'none'; })) { await Q.tapSel(r, '#devp button', '閉じる'); await Q.wait(p, 600); }
  for (let i = 0; i < 40; i++) { if (await p.evaluate(() => !!(window.RIDE.combat.sim && window.RIDE.combat.sim()))) break; await Q.wait(p, 500); }
  await p.evaluate(() => { window.RIDE.combat.bot(true, 'human'); window.__jp = null; }); let god = true;
  const probe = (sel) => p.evaluate((sel) => { const root = document.querySelector(sel); if (!root) return null; const els = [...root.querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.3);
    const bx = els.map((e) => { const q = e.getBoundingClientRect(); return { e, t: e.textContent.trim().slice(0, 14), x0: q.left, y0: q.top, x1: q.right, y1: q.bottom, fs: parseFloat(getComputedStyle(e).fontSize) }; }), ov = [];
    for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) { const a = bx[i], c = bx[j]; if (a.e.contains(c.e) || c.e.contains(a.e)) continue; if (a.x0 < c.x1 - 1 && a.x1 > c.x0 + 1 && a.y0 < c.y1 - 1 && a.y1 > c.y0 + 1) ov.push(a.t + '×' + c.t); }
    const cards = (s) => [...root.querySelectorAll(s)].map((c) => { const q = c.getBoundingClientRect(); return { t: c.textContent.trim(), vow: c.classList.contains('vow'), x: Math.round(q.left + q.width / 2), y: Math.round(q.top + q.height / 2), w: Math.round(q.width) }; });
    return { ov, outside: bx.filter((a) => a.x0 < -1 || a.x1 > innerWidth + 1 || a.y0 < -1 || a.y1 > innerHeight + 1).map((a) => a.t), small: bx.filter((a) => a.fs < 11).map((a) => a.t + ' ' + a.fs), cards: cards('.row3 .bc, .row4 .bc'), nw: cards('.nw .bc'), btns: [...root.querySelectorAll('button')].map((x) => x.textContent.trim()) }; }, sel);
  const ui = () => p.evaluate(() => window.RIDE.end && window.RIDE.end.ui ? JSON.parse(JSON.stringify(window.RIDE.end.ui, (k, v) => (typeof v === 'function' ? undefined : v))) : null);
  const hudN = () => p.evaluate(() => { const H = document.querySelector('.kz-endhud'); return H ? H.querySelectorAll('canvas').length : null; });
  const longPress = async (x, y) => { const c = r.cdp; await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] }); await p.waitForTimeout(700); const tip = await p.evaluate(() => { const t = document.querySelector('.kz-end .tip.on, .kz-drop .tip.on'); return t ? t.textContent.trim() : null; }); const f = await Q.shot(p, OUT, `hold_${o.tsuji.length + o.drops.length}`); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(500); return { tip, shot: path.basename(f) }; };
  const camTick = (n) => p.evaluate((n) => { const L = window.__slice, T = L.THREE, cam = L.camera, ev = []; let off = 0;
    for (let i = 0; i < n; i++) { const S = L.R.combat.sim(); if (S && window.__god) S.p.P = 0; L.tick(1 / 60, !!window.__drawEvery && i % window.__drawEvery === 0); cam.updateMatrixWorld(true); const c = cam.getWorldPosition(new T.Vector3()), h = L.hero.root.getWorldPosition(new T.Vector3()), cine = !!(L.cam && L.cam.cine), P = window.__jp; window.__jp = { c: [c.x, c.y, c.z], h: [h.x, h.y, h.z], cine };
      if (P && !cine && !P.cine) { const j = Math.hypot(c.x - P.c[0] - (h.x - P.h[0]), c.y - P.c[1] - (h.y - P.h[1]), c.z - P.c[2] - (h.z - P.h[2])); if (j > 1.5) ev.push({ mode: S && S.mode, ei: S && S.ei, j: +j.toFixed(1) }); }
      if (i % 15 === 0 && !cine) { const q = h.clone().project(cam); if (q.x < -1 || q.x > 1 || q.y < -1 || q.y > 1) off++; } }
    return { ev, off, ph: L.R.state.phase, end: !!document.querySelector('.kz-end'), lose: !!document.querySelector('.kz-tsuji-lose.in'), ei: L.R.combat.sim() ? L.R.combat.sim().ei : -1 }; }, n);
  await p.evaluate((d) => { window.__god = true; window.__drawEvery = d; }, +(process.env.DRAW || 0));   // DRAW＝N コマごとに描く（巻き戻しの絵は描いたコマから取るので、確かめる時は 6）
  let g = 0, k = 0, lastEi = -1, lastMove = 0, stripNext = false;
  while (g < 60 * 45) { const s = await camTick(60); g += 1; o.camN += s.ev.length; for (const e of s.ev) if (o.cam.length < 60) o.cam.push(Object.assign({ g }, e)); o.offscreen += s.off;
    if (s.ei !== lastEi) { lastEi = s.ei; lastMove = g; } if (g - lastMove > 150 && !s.end) { o.stuck = { g, ei: s.ei, ph: s.ph }; await Q.shot(p, OUT, 'stuck'); break; }
    if (s.end) { await p.waitForTimeout(900); await Q.tick(p, 1, true); const isDrop = await p.evaluate(() => !!document.querySelector('.kz-drop'));
      if (!isDrop) { k++; const t = { k, g, ui: await ui(), probe: await probe('.kz-end') }; t.shot = path.basename(await Q.shot(p, OUT, `tsuji${k}`)); t.reoffer = (t.ui && t.ui.cards || []).filter((id) => gone.includes(id));
        const cs = t.probe.cards; if (cs.length) { t.hold = await longPress(cs[0].x, cs[0].y); t.afterHoldStill = await p.evaluate(() => !!document.querySelector('.kz-end:not(.kz-drop)')); }
        const idx = cs.findIndex((c, i) => !c.vow && i === (k % cs.length)) >= 0 ? k % cs.length : cs.findIndex((c) => !c.vow); const pick = cs[idx >= 0 ? idx : 0];
        if (!cs.length) { await Q.tapSel(r, '.kz-end .skip', null, { must: false }); t.picked = '取らない（札 0）'; await p.waitForTimeout(900); o.tsuji.push(t); console.log('辻', JSON.stringify({ k, g, cards: [], action: t.picked })); continue; }
        if (pick) { await Q.tap(r, pick.x, pick.y, 80); t.picked = t.ui && t.ui.cards ? t.ui.cards[idx >= 0 ? idx : 0] : pick.t; } await p.waitForTimeout(900);
        o.tsuji.push(t); console.log('辻', JSON.stringify({ k, g, cards: t.ui && t.ui.cards, reoffer: t.reoffer, ov: t.probe.ov, outside: t.probe.outside, small: t.probe.small, tip: t.hold && t.hold.tip, stillAfterHold: t.afterHoldStill, picked: t.picked }));
        if (!(await p.evaluate(() => !!document.querySelector('.kz-drop')))) { held.push(t.picked); stripNext = true; } continue; }
      const d = { k, g, ui: await ui(), probe: await probe('.kz-drop') }; d.shot = path.basename(await Q.shot(p, OUT, `drop${o.drops.length + 1}`)); const h0 = d.ui && d.ui.held ? d.ui.held.slice() : held.slice();
      const rc = d.probe.cards; if (rc.length) d.hold = await longPress(rc[1 % rc.length].x, rc[1 % rc.length].y); d.stillAfterHold = await p.evaluate(() => !!document.querySelector('.kz-drop'));
      if (o.drops.length === 0) { await Q.tapSel(r, '.kz-drop .skip', null); d.action = 'やめる'; await p.waitForTimeout(900); held = h0; }
      else { const c = rc[0]; await Q.tap(r, c.x, c.y, 80); d.action = '手放す ' + h0[0]; await p.waitForTimeout(700); d.mid = path.basename(await Q.shot(p, OUT, `drop${o.drops.length + 1}_b`)); await p.waitForTimeout(600); gone.push(h0[0]); held = h0.slice(1).concat([d.ui && d.ui.add]); }
      d.closed = !(await p.evaluate(() => !!document.querySelector('.kz-end'))); d.hud = await hudN(); o.drops.push(d); stripNext = true;
      console.log('手放し', JSON.stringify({ k, held: h0, add: d.ui && d.ui.add, cards4: rc.map((c) => c.t), nw: d.probe.nw.map((c) => c.t), btns: d.probe.btns, ov: d.probe.ov, tip: d.hold && d.hold.tip, still: d.stillAfterHold, action: d.action, closed: d.closed, hud: d.hud })); continue; }
    if (stripNext) { stripNext = false; const fr = []; for (let i = 0; i < 20; i++) { await p.evaluate(() => { const L = window.__slice; for (let j = 0; j < 6; j++) { const S = L.R.combat.sim(); if (S) S.p.P = 0; L.tick(1 / 60, j === 5); } }); const f = path.join(OUT, `seam${k}_${String(i).padStart(2, '0')}.png`); await p.screenshot({ path: f }); fr.push(f); } sheet(path.join(OUT, `strip_seam${k}.jpg`), fr); }
    if (k >= NT && god) { god = false; await p.evaluate(() => { window.__god = false; window.RIDE.combat.bot(false); }); o.handsOff = g; }
    if (s.lose) break; }
  o.gameSec = g; o.hudBefore = await hudN();
  if (!o.stuck) { await p.waitForTimeout(1500); const fr = []; for (let i = 0; i < 40; i++) { const f = path.join(OUT, `lose_${String(i).padStart(2, '0')}.png`); await p.screenshot({ path: f }); fr.push(f); await p.waitForTimeout(100); } sheet(path.join(OUT, 'strip_lose.jpg'), fr);
    o.lose = { probe: await probe('.kz-tsuji-lose'), text: await p.evaluate(() => { const t = document.querySelector('.kz-tsuji-lose'); return t ? t.innerText.replace(/\s+/g, ' ') : null; }) };
    let v = null; for (let i = 0; i < 40; i++) { await Q.tick(p, 30, i % 4 === 3); await Q.wait(p, 200); v = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /もう一度/.test(x.textContent)); if (!b) return null; let op = 1; for (let e = b; e; e = e.parentElement) op *= +getComputedStyle(e).opacity; const q = b.getBoundingClientRect(); return q.height > 0 && op > 0.95 ? { x: q.left + q.width / 2, y: q.top + q.height / 2 } : null; }); if (v) break; }
    if (v) { await Q.tap(r, v.x, v.y); await Q.wait(p, 3000); await Q.tick(p, 60, true); o.retry = { hud: await hudN(), ei: await p.evaluate(() => window.RIDE.combat.sim() && window.RIDE.combat.sim().ei), loseGone: !(await p.evaluate(() => !!document.querySelector('.kz-tsuji-lose'))) }; await Q.shot(p, OUT, 'retry'); } else o.retry = { noBtn: true }; }
  o.errs = r.errs.slice(0, 10); console.log('end', JSON.stringify({ g: o.gameSec, tsuji: o.tsuji.length, drops: o.drops.length, stuck: o.stuck, camN: o.camN, cam: o.cam.slice(0, 8), offscreen: o.offscreen, gone, lose: o.lose && o.lose.text, loseOv: o.lose && o.lose.probe && o.lose.probe.ov, hudBefore: o.hudBefore, retry: o.retry, errs: o.errs }));
  fs.writeFileSync(path.join(OUT, 'tsuji2.json'), JSON.stringify(o, null, 1)); await b.close(); })();
