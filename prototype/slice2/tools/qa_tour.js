// 通しの旅（docs/154 §21）：殻あり（KZ_SHELL=1）でホームから S1→S7 を人の遊び方で 1 回。戦いは bot human、画面の釦は指で触れる。
//   挟む物：S2 で一度手を離して負ける →「もう一度」。S3・S6 の戦いの最中に 一時停止 → ホーム → つづきから。S2 の後に十連、S4 の後に単発（ホーム →「鍛冶場」）。
//   毎コマ：カメラの跳び（主人公の動きを引いた 1 コマの動き 1.5m 超）・向きの急な変わり（内積 0.8 未満）を寄せ（cine）の外で数える。毎秒：字の重なり・はみ出し（uiProbe）、止まり（戦いの番号が 150 秒進まない）。30 秒ごとに撮る。
//   KZ_SHELL=1 node tools/qa_tour.js → shots/qa/tour/*.png・tour.json
const Q = require('./qa_lib.js'), path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '..', 'shots/qa/tour', (process.env.KZ_SHELL === '1' ? 'shell' : 'plain') + '_' + (process.env.BOT || 'human')); fs.mkdirSync(OUT, { recursive: true });
const RDY = process.env.NOREADY === '1' ? '' : '&ready=all', RELOAD_AT = +(process.env.RELOAD_AT || 0), MAXG = 60 * +(process.env.MIN || 14), LOSE_AT = +(process.env.LOSE_AT || 2), RES_AT = (process.env.RES_AT || '3,6').split(',').map(Number), ONLY = process.env.ONLY === '1', SEED = process.env.SEED || 7;
(async () => { const b = await Q.launch(), out = { stages: [], gacha: [], resume: [], loses: [] };
  const FROM = process.env.FROM, CL = Object.fromEntries((process.env.CLEARED || '').split(',').filter(Boolean).map((k) => [k, 1]));   // FROM＝そのステージの札から（CLEARED＝済んだステージ）
  const r = await Q.openQA(b, FROM ? `stage=${FROM}&card=1&q=low&seed=${SEED}${RDY}` : `q=low&seed=${SEED}${RDY}`, { init: Q.seed(Q.PROG(Object.assign({ cleared: CL, st: {} }, Object.keys(CL).length ? {} : { skills: {} })), Q.META({ tama: 3000 })) + `\n;window.__tourBot = ${JSON.stringify(process.env.BOT || 'human')};`   /* BOT=novice などで戦いの腕を替える */ }); const p = r.p; await Q.wait(p, 2500);
  const shellWait = async () => { if (!p.shellPage) return; for (let i = 0; i < 160; i++) { const busy = await p.shellPage.evaluate(() => !!(window.KZShell && window.KZShell.busy)).catch(() => false); if (!busy) break; await Q.wait(p, 250); } await Q.wait(p, 800); };
  const kind = async () => (await Q.uiProbe(p)).kind;
  // 章の札が出るまで待ってから触れる（殻の入れ替えの間に触れると、ホームの絵に当たる）。遊びが始まった（sim がある・phase が duel/intro）ら返す
  const enter = async () => { for (let i = 0; i < 120; i++) { await Q.wait(p, 250); const u = await Q.uiProbe(p); if (u.kind === 'card') { await Q.wait(p, 600); await Q.tap(r, 195, 620); await Q.wait(p, 1500); continue; }
      const ok = await p.evaluate(() => { const S = window.RIDE && window.RIDE.combat && window.RIDE.combat.sim && window.RIDE.combat.sim(); return !!S && /duel|intro/.test(window.__slice.R.state.phase); }).catch(() => false); if (ok) return i; } return -1; };
  const camTick = (n) => p.evaluate((n) => { const L = window.__slice, T = L.THREE, cam = L.camera, ev = []; let prev = window.__tourPrev || null;
    for (let i = 0; i < n; i++) { const S = L.R.combat.sim(); L.tick(1 / 60, false); cam.updateMatrixWorld(true); const c = cam.getWorldPosition(new T.Vector3()), d = cam.getWorldDirection(new T.Vector3()), h = L.hero.root.getWorldPosition(new T.Vector3()), cine = !!(L.cam && L.cam.cine);
      if (prev && !cine && !prev.cine) { const jump = Math.hypot(c.x - prev.c[0] - (h.x - prev.h[0]), c.y - prev.c[1] - (h.y - prev.h[1]), c.z - prev.c[2] - (h.z - prev.h[2])), dot = d.x * prev.d[0] + d.y * prev.d[1] + d.z * prev.d[2];
        if (jump > 1.5 || dot < 0.8) ev.push({ mode: S && S.mode, ei: S && S.ei, jump: +jump.toFixed(1), dot: +dot.toFixed(2) }); }
      prev = { c: [c.x, c.y, c.z], d: [d.x, d.y, d.z], h: [h.x, h.y, h.z], cine }; }
    window.__tourPrev = prev; return ev; }, n).catch((e) => [{ err: String(e).slice(0, 80) }]);
  const gacha = async (ten) => { const o = { ten }; await shellWait(); if ((await kind()) !== 'home') { o.notHome = await kind(); out.gacha.push(o); return; }
    await Q.tapSel(r, '.kz-home .ent', '鍛冶場'); await Q.wait(p, 1500); const s0 = await Q.saveSnap(p);
    await Q.tapSel(r, '.kz button.hit', ten ? ['10連で打つ', '十振り打つ', '10回打つ'] : ['1回打つ', '一振り打つ'], { must: false });
    let back = null; for (let i = 0; i < 80; i++) { await Q.wait(p, 400); const s = await p.evaluate(() => { const g = document.querySelector('.kz-gs'); if (!g) return { open: false }; const bt = [...g.querySelectorAll('button')].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).display !== 'none'); const al = g.querySelector('button.all'); return { open: true, btn: bt.map((e) => e.textContent.trim()), allOn: !!(al && al.classList.contains('on')) }; });
      if (!s.open) { o.closed = i; break; } if (s.allOn && !o.all) { await Q.tapSel(r, '.kz-gs button.all', null, { must: false }); o.all = i; }
      if (s.btn.includes('戻る')) { back = s.btn; o.resSec = +(i * 0.4).toFixed(1); await Q.shot(p, OUT, `gacha_${ten ? 'ten' : 'one'}`); o.ui = await Q.uiProbe(p); await Q.tapSel(r, '.kz-gs button', '戻る'); await Q.wait(p, 1200); break; } }
    o.backBtns = back; const s1 = await Q.saveSnap(p); o.spent = s0.tama - s1.tama;
    await Q.tapSel(r, 'button', ['戻る', '閉じる'], { must: false }); await Q.wait(p, 1500); o.after = await kind(); out.gacha.push(o); console.log('gacha', JSON.stringify(o).slice(0, 500)); };
  for (let si = 0; si < 9; si++) {
    await shellWait(); const u0 = await Q.uiProbe(p), st = { start: u0.kind, title: await p.evaluate(() => { const t = document.querySelector('.ttl'); return t ? t.textContent.trim() : null; }), cam: [], over: [], dup: [], stuck: null, deaths: 0, shots: [] };
    if (u0.kind === 'home') { await Q.tapSel(r, '.kz-home .primary', null); await Q.wait(p, 2500); await shellWait(); } st.enter = await enter();
    st.stage = await p.evaluate(() => window.RIDE.stages && window.RIDE.stages.n); if (out.stages.some((x) => x.stage === st.stage && x.clear)) { st.repeat = true; out.stages.push(st); break; }
    await p.evaluate(() => { window.__tourPrev = null; window.RIDE.combat.bot(true, window.__tourBot || 'human'); }); let g = 0, lastKey = '', lastMove = 0, cleared = false, handsOff = false, paused = false;
    while (g < MAXG) { const ev = await camTick(60); g += 1; for (const e of ev) if (st.cam.length < 40) st.cam.push(Object.assign({ g }, e)); st.camN = (st.camN || 0) + ev.length;
      const u = await Q.uiProbe(p); if (u.dup.length && st.dup.length < 5) st.dup.push(g + ':' + u.dup.join(',')); if (u.over.length && st.over.length < 5) st.over.push(g + ':' + JSON.stringify(u.over[0]).slice(0, 160));
      { const ph = await p.evaluate(() => { const S = window.RIDE.combat.sim(), F = window.RIDE.combat.FIGHTS; return S ? { ph: S.phase, boss: !!(F && F[S.ei] && F[S.ei].boss), ei: S.ei, mode: S.mode, P: +S.p.P.toFixed(0) } : null; }).catch(() => null);
        if (ph && ph.boss) { const k = ph.ei + ':' + ph.ph; if (!(st.bossSeen || []).includes(k) && /stalk|attack|approach/.test(ph.mode || '')) { (st.bossSeen = st.bossSeen || []).push(k); st.bossAt = st.bossAt || {}; st.bossAt[k] = g; await p.evaluate(() => window.__slice.tick(1 / 60, true)); await Q.shot(p, OUT, `s${st.stage}_boss_${ph.ph}_${SEED}`); } } }
      const key = u.ei + '/' + st.deaths; if (key !== lastKey) { lastKey = key; lastMove = g; }
      if (g - lastMove > 150) { st.stuck = { g, mode: u.mode, ph: u.phase, ei: u.ei, layers: u.layers }; await Q.shot(p, OUT, `s${st.stage}_${SEED}_stuck`); break; }
      if (g % 30 === 0) { await p.evaluate(() => window.__slice.tick(1 / 60, true)); st.shots.push(path.basename(await Q.shot(p, OUT, `s${st.stage}_${SEED}_${g}`))); }
      if (st.stage === LOSE_AT && !handsOff && u.ei >= 2 && /stalk|approach/.test(u.mode || '')) { handsOff = true; await p.evaluate(() => window.RIDE.combat.bot(false)); st.handsOff = g; }   // 手を離して負ける
      if (RES_AT.includes(st.stage) && !paused && u.ei >= 3 && /attack|stalk/.test(u.mode || '')) { paused = true; const pre = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return { ei: S.ei, mode: S.mode, P: +S.p.P.toFixed(1), B: +S.e.B.toFixed(1) }; }); const o = { stage: st.stage, g, pre };
        await Q.tapSel(r, '[aria-label="一時停止"]', null); await Q.wait(p, 900); await Q.shot(p, OUT, `s${st.stage}_${SEED}_pause`); await Q.tapSel(r, '.kz-pause button', ['ホーム', 'ホームへ']); await Q.wait(p, 2500); await shellWait();
        o.home = await kind(); o.primary = await p.evaluate(() => { const b = document.querySelector('.kz-home .primary'); return b ? b.innerText.replace(/\s+/g, ' ') : null; }); await Q.shot(p, OUT, `s${st.stage}_${SEED}_home`);
        o.hit = await p.evaluate(() => { const b = document.querySelector('.kz-home .primary'), q = b.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return { onBtn: !!t && b.contains(t), top: t ? String(t.className) : null, x: q.left + q.width * 0.88, y: q.top + q.height / 2 }; });
        if (o.hit.onBtn) await Q.tapSel(r, '.kz-home .primary', null); else await Q.tap(r, o.hit.x, o.hit.y);   /* 真ん中が別の物に覆われている時は、釦の右の端に触れる（覆いは台帳に書く） */
        await Q.wait(p, 2500); await shellWait(); o.enter = await enter(); o.cardTitle = await p.evaluate(() => { const t = document.querySelector('.ttl'); return t ? t.textContent.trim() : null; });
        await Q.tick(p, 30, true); o.post = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S ? { ei: S.ei, mode: S.mode, P: +S.p.P.toFixed(1), B: +S.e.B.toFixed(1), stage: window.RIDE.stages.n } : null; }); await Q.shot(p, OUT, `s${st.stage}_${SEED}_resumed`);
        await p.evaluate(() => { window.__tourPrev = null; window.RIDE.combat.bot(true, window.__tourBot || 'human'); }); out.resume.push(o); console.log('resume', JSON.stringify(o)); lastMove = g; continue; }
      if (u.phase === 'over' || u.kind === 'lose') { st.deaths++; const lo = { stage: st.stage, g }; await p.evaluate(() => window.RIDE.combat.bot(false));
        let v = null; for (let i = 0; i < 60; i++) { await Q.tick(p, 15, i % 4 === 3); await Q.wait(p, 200); v = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /もう一度/.test(x.textContent)); if (!b) return null; let op = 1; for (let e = b; e; e = e.parentElement) op *= +getComputedStyle(e).opacity; const q = b.getBoundingClientRect(); return q.height > 0 && op > 0.95 ? { x: q.left + q.width / 2, y: q.top + q.height / 2 } : null; }); if (v) { v.t = i; break; } }
        lo.shot = path.basename(await Q.shot(p, OUT, `s${st.stage}_${SEED}_lose${st.deaths}`)); lo.ui = await Q.uiProbe(p); lo.btnAfter = v ? v.t : null; if (!v) { st.stuck = { g, why: 'もう一度が出ない' }; out.loses.push(lo); break; }
        const l0 = await Q.loads(r); await Q.tap(r, v.x, v.y); await Q.wait(p, 2500); await shellWait(); lo.loads = (await Q.loads(r)) - l0; lo.after = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S ? { ei: S.ei, mode: S.mode } : null; }); out.loses.push(lo); console.log('lose', JSON.stringify(lo).slice(0, 400));
        await p.evaluate(() => { window.__tourPrev = null; window.RIDE.combat.bot(true, 'human'); }); lastMove = g; continue; }
      if (u.phase === 'clear') { cleared = true; break; } }
    st.gameSec = g; st.clear = cleared;
    if (cleared) { await Q.wait(p, 4000); await Q.shot(p, OUT, `s${st.stage}_${SEED}_clear`); st.clearUi = await Q.uiProbe(p); st.btns = await p.evaluate(() => [...document.querySelectorAll('button')].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden').map((e) => e.textContent.trim().slice(0, 10))); }
    out.stages.push(st); console.log('stage', JSON.stringify({ bossAt: st.bossAt, stage: st.stage, start: st.start, clear: st.clear, g: st.gameSec, deaths: st.deaths, stuck: st.stuck, camN: st.camN, cam: st.cam.slice(0, 6), over: st.over, dup: st.dup, btns: st.btns }).slice(0, 1500));
    if (!cleared || st.stuck) break;
    if (ONLY) { const nb = (st.btns || []).find((x) => /次のステージ/.test(x)); if (nb) { await Q.tapSel(r, 'button', '次のステージ'); await Q.wait(p, 4000); await shellWait(); } else { await Q.tapSel(r, 'button', ['ホーム', 'ホームへ'], { must: false }); await Q.wait(p, 3000); await shellWait(); }
      st.after = { via: nb ? '次のステージ' : 'ホーム', kind: await kind(), stage: await p.evaluate(() => window.RIDE.stages && window.RIDE.stages.n).catch(() => null), title: await p.evaluate(() => { const t = document.querySelector('.ttl'); return t ? t.textContent.trim() : null; }).catch(() => null), primary: await p.evaluate(() => { const b = document.querySelector('.kz-home .primary'); return b ? b.innerText.replace(/\s+/g, ' ') : null; }).catch(() => null) };
      await Q.shot(p, OUT, `s${st.stage}_after_${SEED}`); console.log('after', JSON.stringify(st.after)); break; }
    // 保存の再開：RELOAD_AT のステージをクリアした後、ホームへ出てから頁を読み直す（アプリを閉じて開き直す代わり）
    if (RELOAD_AT && st.stage === RELOAD_AT) { await Q.tapSel(r, 'button', ['ホーム', 'ホームへ'], { must: false }); await Q.wait(p, 2500); await shellWait(); const s0 = await Q.saveSnap(p);
      await (p.shellPage || p).goto((p.shellPage ? 'http://slice.local/slice2/shell.html?' : 'http://slice.local/slice2/index.html?shell=0&') + `manual&q=low&seed=${SEED}${RDY}`); await Q.waitReady(p);   /* 開き直し：?stage の無い始まりの頁から（アプリを閉じて開き直すのと同じ） */ await Q.wait(p, 2500); await shellWait(); const s1 = await Q.saveSnap(p);
      out.reload = { after: st.stage, kind: await kind(), primary: await p.evaluate(() => { const b = document.querySelector('.kz-home .primary'); return b ? b.innerText.replace(/\s+/g, ' ') : null; }).catch(() => null), home: await p.evaluate(() => { const H = document.querySelector('.kz-home'); const m = H && H.innerText.match(/ステージ\s*\S+\s*\S+/); return m ? m[0] : null; }).catch(() => null), same: JSON.stringify(s0.prog && s0.prog.cleared) === JSON.stringify(s1.prog && s1.prog.cleared) && s0.tama === s1.tama };
      await Q.shot(p, OUT, `reload_${SEED}`); console.log('reload', JSON.stringify(out.reload)); continue; }
    // 終わり：「次のステージ」が無い（終幕）なら、30 秒（実時間）見て撮る
    if (!(st.btns || []).some((x) => /次のステージ/.test(x)) && !(st.stage === 2 || st.stage === 4)) { const fin = { stage: st.stage, btns: st.btns, frames: [] };
      for (let i = 0; i < 10; i++) { await Q.tick(p, 90, true); await Q.wait(p, 1500); const t = await p.evaluate(() => ({ ph: window.__slice && window.__slice.R.state.phase, layers: [...document.querySelectorAll('.kz[data-kind]')].map((e) => e.dataset.kind), text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 120) })).catch(() => null); fin.frames.push(t); await Q.shot(p, OUT, `fin_${SEED}_${i}`); }
      out.fin = fin; console.log('fin', JSON.stringify(fin).slice(0, 1200)); break; }
    if (st.stage === 2 || st.stage === 4) { await Q.tapSel(r, 'button', ['ホーム', 'ホームへ'], { must: false }); await Q.wait(p, 2500); await shellWait(); await gacha(st.stage === 2); continue; }
    const nb = (st.btns || []).find((x) => /次のステージ/.test(x)); if (nb) { await Q.tapSel(r, 'button', '次のステージ'); await Q.wait(p, 3000); await Q.waitReady(p); await Q.wait(p, 1500); }
    else { await Q.tapSel(r, 'button', ['ホーム', 'ホームへ'], { must: false }); await Q.wait(p, 2500); } }
  out.errs = r.errs.slice(0, 10); out.loads = await Q.loads(r); out.save = await Q.saveSnap(p).then((x) => ({ tama: x.tama, lv: x.lv, cleared: x.prog && x.prog.cleared })).catch(() => null);
  console.log('end', JSON.stringify({ stages: out.stages.map((s) => [s.stage, s.clear, s.gameSec, s.deaths, s.camN, !!s.stuck]), errs: out.errs, loads: out.loads, save: out.save }));
  fs.writeFileSync(path.join(OUT, 'tour' + (FROM ? '_from' + FROM : '') + '_' + SEED + (process.env.KZ_SHELL === '1' ? '_shell' : '') + '.json'), JSON.stringify(out, null, 1)); await b.close(); })();
