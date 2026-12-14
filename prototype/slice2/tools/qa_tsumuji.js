// 飆をふつうの入り口から（docs/154 §27、main ba0f46d）。dev・?tsuji を付けず、遊ぶ人と同じ道：ホーム →「ステージ」の一覧 → 飆の枠 →「飆へ」→ 章の札 → 遊び → 負け → 巻き戻し →「もう一度」→ … →「ホーム」。
//   報い：辻ごとの玉鋼（30＋10×辻）・最深を越えた上乗せ・最深 3 の倍数で復活の札。ホームへ戻った時と、始まりの頁から開き直した後で、保存（玉鋼・札・最深）が同じか。
//   「エンドレス」の文字（innerText・aria-label・title・alt）が、ホーム・一覧・枠・札・遊び・負けのどこにも無いか。閉じた保存（S1・S2 だけ）で枠が閉じているか。
//   LONG=1：倒れない bot で TSUJI 辻まで長く回し、頁の落ち（page の crash・pageerror）とかくつき（1 コマの tick が 100ms 超）を数える。
//   注：測りの道具は必ず ?manual を付ける＝end.js の開発者扱い。「dev 無しの門」は ringOpen（保存）でだけ確かめる（tools/tsuji_entry.js と同じ）。
//   KZ_SHELL=0|1 node tools/qa_tsumuji.js → shots/qa/tsumuji/{plain|shell}/*.png・tsumuji.json
const Q = require('./qa_lib.js'), path = require('path'), fs = require('fs'), cp = require('child_process');
const TAG = (process.env.KZ_SHELL === '1' ? 'shell' : 'plain') + (process.env.LONG === '1' ? '_long' : '') + (process.env.QX ? '_' + process.env.QX.replace(/\W+/g, '_') : ''), OUT = path.join(__dirname, '..', 'shots/qa/tsumuji', TAG); fs.mkdirSync(OUT, { recursive: true });
const NT = +(process.env.TSUJI || (process.env.LONG === '1' ? 20 : 3));
const sheet = (f, fr, cols = 10) => fr.length && cp.execFileSync('python3', [path.join(__dirname, 'sheet.py'), f, ...fr], { env: Object.assign({}, process.env, { H: '300', COLS: String(cols) }) });
(async () => { const b = await Q.launch(), o = { endless: {}, tsuji: [], errs: [], crash: 0, hitch: 0 };
  const endless = async (p) => { const out = []; for (const f of Q.games(p).concat(p.shellPage ? [p.shellPage.mainFrame()] : [])) { const t = await f.evaluate(() => { const a = [document.body ? document.body.innerText : '']; for (const e of document.querySelectorAll('[aria-label],[title],[alt]')) a.push(e.getAttribute('aria-label') || '', e.getAttribute('title') || '', e.getAttribute('alt') || ''); return a.join('\n'); }).catch(() => ''); for (const l of t.split('\n')) if (/エンドレス/.test(l)) out.push(l.slice(0, 60)); } return out; };
  const shellWait = async (p) => { if (!p.shellPage) return; for (let i = 0; i < 160; i++) { if (!(await p.shellPage.evaluate(() => !!(window.KZShell && window.KZShell.busy)).catch(() => false))) break; await Q.wait(p, 250); } await Q.wait(p, 600); };
  const QX = process.env.QX ? '&' + process.env.QX : '';   // 足す問い（例 contnative=1：Web でも復活の札を数える）
  const snap = (p) => p.evaluate(() => { const g = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }; const M = window.RIDE && window.RIDE.meta, C = window.RIDE && window.RIDE.cont; return { tama: M ? M.tama() : null, cont: C ? C.count() : null, tsujiRec: g('kazekiri.tsuji.v1'), metaSave: (g('kazekiri.meta.v1') || {}).tama }; }).catch(() => null);
  const endOn = async (p) => { for (const f of Q.games(p)) { const r = await f.evaluate(() => ({ on: !!(window.RIDE && window.RIDE.end && window.RIDE.end.on), sim: !!(window.RIDE.combat && window.RIDE.combat.sim && window.RIDE.combat.sim()), ph: window.__slice && window.__slice.R.state.phase })).catch(() => null); if (r) return r; } return null; };
  const goTsumuji = async (r, p, tag) => { await Q.tapSel(r, '.kz-home .ent', 'ステージ', { must: false }); await Q.wait(p, 1500); await Q.shot(p, OUT, `${tag}_list`); o.endless[tag + '_list'] = await endless(p);
    const tile = await (p.shellPage || p).evaluate(() => { const e = document.querySelector('.bd.endl'); return e ? { text: e.innerText.replace(/\s+/g, ' ').trim(), lock: e.classList.contains('lock'), aria: e.getAttribute('aria-label') } : null; }).catch(() => null);
    await Q.tapSel(r, '.bd.endl', null, { must: false }); await Q.wait(p, 1200); await Q.shot(p, OUT, `${tag}_pick`); o.endless[tag + '_pick'] = await endless(p);
    await Q.tapSel(r, 'button', ['飆へ', 'はじめる'], { must: false }); await Q.wait(p, 2500); await shellWait(p);
    let card = null; for (let i = 0; i < 40; i++) { await Q.wait(p, 500); const c = await Q.games(p)[0].evaluate(() => { const c = document.querySelector('.kz-card'); return c ? c.innerText.replace(/\s+/g, ' ').trim() : null; }).catch(() => null); if (c) { card = c; await Q.shot(p, OUT, `${tag}_card`); o.endless[tag + '_card'] = await endless(p); await Q.wait(p, 800); await Q.tapSel(r, '.kz-card', null, { must: false }); break; } const e = await endOn(p); if (e && e.sim && e.on) break; }
    for (let i = 0; i < 40; i++) { const e = await endOn(p); if (e && e.sim && /duel|intro/.test(e.ph)) break; await Q.wait(p, 500); }
    return { tile, card, in: await endOn(p) }; };
  const pickCard = async (r, p) => { await p.waitForTimeout(900); await Q.tick(p, 1, true); const gf = Q.games(p)[0]; const cs = await gf.evaluate(() => [...document.querySelectorAll('.kz-end .row3 .bc, .kz-drop .row4 .bc')].map((c) => { const q = c.getBoundingClientRect(); return { vow: c.classList.contains('vow'), x: q.left + q.width / 2, y: q.top + q.height / 2 }; })); const drop = await gf.evaluate(() => !!document.querySelector('.kz-drop'));
    const c = cs.find((x) => !x.vow) || cs[0]; if (drop || !c) await Q.tapSel(r, '.kz-end .skip', null, { must: false }); else await Q.tap(r, c.x, c.y, 80); await p.waitForTimeout(900); };
  // ── 1. 閉じた保存（S1・S2 だけ）：枠は閉じている・文字 ──
  if (process.env.LONG !== '1') { const r = await Q.openQA(b, 'q=low&seed=7' + QX, { init: Q.seed(Q.PROG({ cleared: { 1: 1, 2: 1 }, st: {} }), Q.META()) }); const p = r.p; await Q.wait(p, 2500); await shellWait(p);
    o.endless.locked_home = await endless(p); await Q.tapSel(r, '.kz-home .ent', 'ステージ', { must: false }); await Q.wait(p, 1500); await Q.shot(p, OUT, 'locked_list'); o.endless.locked_list = await endless(p);
    o.locked = await (p.shellPage || p).evaluate(() => { const e = document.querySelector('.bd.endl'); return e ? { lock: e.classList.contains('lock'), text: e.innerText.replace(/\s+/g, ' ').trim(), aria: e.getAttribute('aria-label') } : null; }).catch(() => null);
    o.lockedRingOpen = await Q.games(p)[0].evaluate(() => !!(window.RIDE.stages && window.RIDE.stages.ringOpen && window.RIDE.stages.ringOpen())).catch(() => null);
    await Q.tapSel(r, '.bd.endl', null, { must: false }); await Q.wait(p, 1200); await Q.shot(p, OUT, 'locked_tap'); o.lockedTapBtns = await (p.shellPage || p).evaluate(() => [...document.querySelectorAll('button')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => e.textContent.trim().slice(0, 8))).catch(() => null);
    console.log('locked', JSON.stringify({ locked: o.locked, ringOpen: o.lockedRingOpen, btns: o.lockedTapBtns, endless: [o.endless.locked_home, o.endless.locked_list] })); await p.context().close(); }
  // ── 2. 全部クリアの保存（飆の記録なし）：ホーム → 枠 → 札 → 遊び ──
  const r = await Q.openQA(b, 'q=low&seed=7' + QX, { init: Q.seed(Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 } }), Q.META({ tama: 1000 })) }); const p = r.p; await Q.wait(p, 2500); await shellWait(p);
  for (const pg of [p, p.shellPage].filter(Boolean)) { pg.on('crash', () => { o.crash++; }); }
  o.endless.home = await endless(p); await Q.shot(p, OUT, 'home'); o.s0 = await snap(Q.games(p)[0]);
  o.enter = await goTsumuji(r, p, 'go'); console.log('enter', JSON.stringify(o.enter));
  await Q.games(p)[0].evaluate(() => { window.RIDE.combat.bot(true, 'human'); window.__god = true; });
  const G = () => Q.games(p)[0]; let g = 0, k = 0, god = true, lastEi = -1, lastMove = 0;
  while (g < 60 * +(process.env.MIN || 30)) {
    const s = await G().evaluate((god) => { const L = window.__slice, out = { slow: 0 }; for (let i = 0; i < 60; i++) { const S = L.R.combat.sim(); if (S && god) S.p.P = 0; const t0 = performance.now(); L.tick(1 / 60, i % 6 === 0); if (performance.now() - t0 > 100) out.slow++; }   // 6 コマごとに描く（巻き戻しの絵は描いたコマから取る）
      const S = L.R.combat.sim(); return Object.assign(out, { ei: S ? S.ei : -1, ph: L.R.state.phase, end: !!document.querySelector('.kz-end'), lose: !!document.querySelector('.kz-tsuji-lose.in') }); }, god).catch((e) => ({ err: String(e).slice(0, 80) }));
    g += 1; if (s.err) { o.evalErr = s.err; await Q.wait(p, 3000); if (!Q.games(p)[0]) break; continue; } o.hitch += s.slow || 0;
    if (s.ei !== lastEi) { lastEi = s.ei; lastMove = g; } if (g - lastMove > 150 && !s.end) { o.stuck = { g, ei: s.ei, ph: s.ph }; await Q.shot(p, OUT, 'stuck'); break; }
    if (s.end) { k++; const before = await snap(G()); await Q.shot(p, OUT, `tsuji${k}`); o.endless['tsuji' + k] = k <= 2 ? await endless(p) : undefined; await pickCard(r, p); if (await G().evaluate(() => !!document.querySelector('.kz-drop'))) await pickCard(r, p); const after = await snap(G()); o.tsuji.push({ k, g, before, after }); console.log('辻', k, JSON.stringify({ tama: [before && before.tama, after && after.tama], cont: [before && before.cont, after && after.cont], best: after && after.tsujiRec && after.tsujiRec.best }));
      if (k >= NT && god) { god = false; await G().evaluate(() => window.RIDE.combat.bot(false)); o.handsOff = g; } continue; }
    if (s.lose) break; }
  o.gameSec = g;
  if (process.env.LONG !== '1' && !o.stuck) { await p.waitForTimeout(1500); const fr = []; const t0 = Date.now(); for (let i = 0; i < 30; i++) { const f = path.join(OUT, `lose_${String(i).padStart(2, '0')}.png`); await p.screenshot({ path: f }); fr.push(f); await p.waitForTimeout(100); } o.loseShotMs = Date.now() - t0; sheet(path.join(OUT, 'strip_lose.jpg'), fr);
    o.endless.lose = await endless(p); o.loseText = await G().evaluate(() => { const t = document.querySelector('.kz-tsuji-lose'); return t ? t.innerText.replace(/\s+/g, ' ') : null; }).catch(() => null); o.sLose = await snap(G());
    let v = null; for (let i = 0; i < 40; i++) { await Q.tick(p, 30, i % 4 === 3); await Q.wait(p, 200); v = await G().evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /もう一度/.test(x.textContent)); if (!b) return null; let op = 1; for (let e = b; e; e = e.parentElement) op *= +getComputedStyle(e).opacity; const q = b.getBoundingClientRect(); return q.height > 0 && op > 0.95 ? { x: q.left + q.width / 2, y: q.top + q.height / 2 } : null; }).catch(() => null); if (v) break; }
    if (v) { await Q.tap(r, v.x, v.y); await Q.wait(p, 3000); await Q.tick(p, 120, true); o.retry = { in: await endOn(p), ei: await G().evaluate(() => window.RIDE.combat.sim() && window.RIDE.combat.sim().ei).catch(() => null), hud: await G().evaluate(() => { const H = document.querySelector('.kz-endhud'); return H ? H.querySelectorAll('canvas').length : null; }).catch(() => null) }; await Q.shot(p, OUT, 'retry'); }
    // もう一度の後、すぐ手を離して負け → 負けの画の「ホーム」でホームへ
    await G().evaluate(() => window.RIDE.combat.bot(false)).catch(() => {}); for (let i = 0; i < 120; i++) { await Q.tick(p, 30, i % 4 === 3); if (await G().evaluate(() => !!document.querySelector('.kz-tsuji-lose.in')).catch(() => false)) break; }
    for (let i = 0; i < 30; i++) { await Q.tick(p, 30, i % 4 === 3); await Q.wait(p, 200); if (await G().evaluate(() => [...document.querySelectorAll('button')].some((x) => /ホーム/.test(x.textContent) && x.getBoundingClientRect().height > 0)).catch(() => false)) break; }
    await Q.tapSel(r, 'button', ['ホーム', 'ホームへ'], { must: false }); await Q.wait(p, 3000); await shellWait(p); o.homeAfter = { kind: (await Q.uiProbe(p)).kind, snap: await snap(G()), endless: await endless(p) }; await Q.shot(p, OUT, 'home_after');
    o.tileAfter = await (p.shellPage || p).evaluate(() => { const e = document.querySelector('.bd.endl'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }).catch(() => null);
    // 開き直し（始まりの頁から）
    await (p.shellPage || p).goto((p.shellPage ? 'http://slice.local/slice2/shell.html?' : 'http://slice.local/slice2/index.html?shell=0&') + 'manual&q=low&seed=7' + QX); await Q.waitReady(p); await Q.wait(p, 2500); await shellWait(p);
    o.reopen = { kind: (await Q.uiProbe(p)).kind, snap: await snap(G()), endless: await endless(p) }; await Q.shot(p, OUT, 'reopen');
    await Q.tapSel(r, '.kz-home .ent', 'ステージ', { must: false }); await Q.wait(p, 1500); o.reopenTile = await (p.shellPage || p).evaluate(() => { const e = document.querySelector('.bd.endl'); return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }).catch(() => null); await Q.shot(p, OUT, 'reopen_list'); }
  o.errs = r.errs.slice(0, 10); const ends = Object.entries(o.endless).filter(([, v]) => v && v.length);
  console.log('end', JSON.stringify({ g: o.gameSec, tsuji: o.tsuji.length, stuck: o.stuck, crash: o.crash, evalErr: o.evalErr, hitch: o.hitch, lose: o.loseText, sLose: o.sLose, retry: o.retry, homeAfter: o.homeAfter && { kind: o.homeAfter.kind, snap: o.homeAfter.snap }, tileAfter: o.tileAfter, reopen: o.reopen && { kind: o.reopen.kind, snap: o.reopen.snap }, reopenTile: o.reopenTile, endlessFound: ends, errs: o.errs }));
  fs.writeFileSync(path.join(OUT, 'tsumuji.json'), JSON.stringify(o, null, 1)); await b.close(); })();
