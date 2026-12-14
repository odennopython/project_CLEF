// 画面に言葉が出ていないことを、毎コマ DOM で数える（docs/78 §14.5）。node tools/notext.js [bot=reader] [seed=7] [秒=75]
//  数え方：document.body の下の文字のノードのうち、見えている物（display・visibility・不透明度（親まで掛けた値）・字の大きさ・画面の中の矩形）の文字数を、題名（「風切」「KAZEKIRI」）とそれ以外に分けて数える。
//  bot：教えの間は icon（指の形が出た時だけ、同じ向きへはじく。他は何もしない）。教えの後は reader（novice の腕）に替えて通す。
//  流れ：タイトル（触れる前）→ 触れて始める → 教えの止め（下）→ 弾き → 教えの止め（上）→ 斬り → 通し。途中で 休止を開く・わざと負ける・触れてやり直す も数える。場面ごとに撮る。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => { const b = await launch(); const bot = process.argv[2] || 'icon', seed = process.argv[3] || '7', SEC = +(process.argv[4] || 75);
  const { p, errs } = await open(b, 390, 844, 1, `bot=${bot}&seed=${seed}&q=high`);
  const shot = (n) => p.screenshot({ path: path.join(SLICE2, 'shots', 'nt_' + n + '.png') });
  const step = (n) => p.evaluate((n) => { const L = window.__slice, C = L.R.combat; let ev = []; window.__ntEv = window.__ntEv || 0;
    const TITLE = /^(風切|KAZAKIRI|KAZEKIRI)$/; let title = 0, other = 0, tF = 0, oF = 0, tOut = 0, stopAt = -1; const found = []; const stop = window.__ntStop ? new Function('r', 'return ' + window.__ntStop) : null;
    for (let i = 0; i < n; i++) { L.tick(1 / 60, i === n - 1); const S = C.sim(); if (S) { if (S.events.length < window.__ntEv) window.__ntEv = 0; while (window.__ntEv < S.events.length) { const e = S.events[window.__ntEv++]; ev.push(e.type + (e.kind ? ':' + e.kind : '')); } }
    // 見えている文字を数える（毎コマ）
    let title1 = 0, other1 = 0;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let nd;
    while ((nd = w.nextNode())) { const t = nd.nodeValue.replace(/\s+/g, ''); if (!t) continue; let el = nd.parentElement; if (!el || /^(SCRIPT|STYLE|TITLE)$/.test(el.tagName)) continue;
      const cs = getComputedStyle(el); if (parseFloat(cs.fontSize) < 1) continue; let op = 1, vis = true; for (let q = el; q && q !== document.documentElement; q = q.parentElement) { const c = getComputedStyle(q); if (c.display === 'none' || c.visibility === 'hidden') { vis = false; break; } op *= parseFloat(c.opacity); }
      if (!vis || op < 0.02) continue; const rg = document.createRange(); rg.selectNodeContents(nd); const rc = rg.getBoundingClientRect(); if (rc.width < 1 || rc.height < 1 || rc.bottom < 0 || rc.top > innerHeight || rc.right < 0 || rc.left > innerWidth) continue;
      if (TITLE.test(t)) title1 += t.length; else { other1 += t.length; if (found.length < 5) found.push(t.slice(0, 30)); } }
    title = Math.max(title, title1); other = Math.max(other, other1); if (title1) { tF++; if (L.R.state.phase !== 'title' && L.R.state.phase !== 'clear') tOut++; } if (other1) oF++;
    if (stop) { const S2 = C.sim(); if (stop({ ev, hold: S2 && S2.hold ? S2.hold.kind : '', mode: S2 && S2.mode, B: S2 ? S2.e.B : 0 })) { stopAt = i + 1; n = i + 1; break; } } }
    const S = C.sim(), st = L.R.state, q = (s) => { const e = document.querySelector(s); return e ? +getComputedStyle(e).opacity : 0; };
    return { n, stopAt, tF, oF, tOut, ev, title, other, found, phase: st.phase, mode: S && S.mode, hold: S && S.hold ? S.hold.kind : '', rt: S ? +S.rt.toFixed(2) : 0, ei: S ? S.ei : -1, hp: st.hero ? st.hero.hp : 100, B: S ? +S.e.B.toFixed(0) : 0, hint: q('#ui .hint'), vg: q('#ui .vg'), dark: q('#ui .dark'), tap: q('#ui .tap'), wait: L.R.ui.waiting(), stats: S && S.stats, teach: S && S.teach ? S.teach.shown : null, fx: L.fx.count(), bars: document.querySelectorAll('#ui .bar, #ui .hp, #ui .po').length }; }, n);
  const out = { bot, seed, frames: 0, otherMax: 0, otherFrames: 0, found: {}, titleFrames: 0, titleOutsideTitle: 0, scenes: {}, times: {} }; let t = 0, r;
  const note = (r, scene) => { out.frames += r.n; out.otherFrames += r.oF; out.otherMax = Math.max(out.otherMax, r.other); for (const f of r.found) out.found[f] = (out.found[f] || 0) + 1; out.titleFrames += r.tF; out.titleOutsideTitle += r.tOut; out.bars = Math.max(out.bars || 0, r.bars); const s = out.scenes[scene] = out.scenes[scene] || { frames: 0, title: 0, other: 0 }; s.frames += r.n; s.title = Math.max(s.title, r.title); s.other = Math.max(s.other, r.other); };
  // run：sec 秒ぶん進める。cond（ページの中で毎コマ見る式。r＝{ ev, hold, mode, B }）が真になったコマで止める。描くのは DRAW コマに 1 回（文字は毎コマ数える）
  const DRAW = +(process.env.DRAW || 10);
  const run = async (sec, scene, cond) => { await p.evaluate((c) => { window.__ntStop = c || ''; }, cond || ''); let left = Math.max(1, Math.round(sec * 60)); while (left > 0) { r = await step(Math.min(DRAW, left)); left -= r.n; t += r.n / 60; note(r, scene); if (r.stopAt > 0) return true; } return false; };
  const settle = () => p.waitForTimeout(350);   // CSS のなじみ（実時間）を待ってから撮る
  // 1) タイトル
  await run(1.0, 'タイトル'); await settle(); await shot('00_title'); out.titleText = r.title; out.titleTap = r.tap;
  await p.mouse.click(195, 640); await run(0.2, '始まり'); const T0 = r.rt;
  // 2) 教えの止め（下）
  await run(12, '始まり', "r.hold === 'parry'"); out.times.hold1 = +(r.rt - T0).toFixed(2); await run(0.5, '止め（下）'); await settle(); await shot('01_hold_down'); out.hold1 = { hint: r.hint, mode: r.mode };
  await run(6, '止め（下）', "r.ev.some((e) => /^(parry|perfect)/.test(e))"); out.times.parry = +(r.rt - T0).toFixed(2); await run(0.1, '弾き'); await shot('02_parry');
  // 3) 教えの止め（上）
  await run(4, '弾き', "r.hold === 'cut'"); await run(0.5, '止め（上）'); await settle(); await shot('03_hold_up'); out.hold2 = { hint: r.hint, up: await p.evaluate(() => document.querySelector('#ui .hint').classList.contains('up')) };
  await run(6, '止め（上）', "r.ev.includes('cut')"); out.times.cut = +(r.rt - T0).toFixed(2); await run(0.08, '斬り'); await shot('04_cut');
  // 4) 2 回目の技（指の形は出ない。ゆっくりだけ）
  await run(14, '2 回目', "r.mode === 'attack'"); const g0 = await p.evaluate(() => { const S = window.__slice.R.combat.sim(); return { gt: S.gt, rt: S.rt, T: S.action ? S.action.T : 0 }; });
  await run(14, '2 回目', "r.ev.some((e) => /^(parry|perfect|hit|block)/.test(e))"); const g1 = await p.evaluate(() => { const S = window.__slice.R.combat.sim(); return { gt: S.gt, rt: S.rt }; }); await shot('05_second');
  out.second = { hint: r.hint, shown: r.teach, ev: r.ev.join(','), 予兆の実時間: +(g1.rt - g0.rt).toFixed(2), 予兆の模擬の時間: +(g1.gt - g0.gt).toFixed(2) };   // 2 回目：指の形は出ない。届く前だけゆっくり（実時間が模擬の時間より長い）
  // 4b) 何もしない人：2 回続けて斬られたら、もう一度 止めと指の形
  if (bot === 'icon') { const again = await run(25, '取りこぼし', "r.hold === 'parry'"); await run(0.4, '取りこぼし'); await settle(); await shot('05b_again'); out.again = { held: again, hint: r.hint, shown: r.teach, hits: r.stats.hit, hp: r.hp, vg: r.vg }; await run(4, '取りこぼし', "r.ev.some((e) => /^(parry|perfect)/.test(e))"); }
  await p.evaluate(() => window.__slice.R.combat.bot(true, 'reader'));
  // 5) 30 秒まで、その後 SEC まで通し（途中で 3 秒ごとに撮る）
  let nx = 0, n = 0, brk = false; while (r.rt - T0 < SEC && r.phase !== 'clear') { await run(DRAW / 60, r.rt - T0 < 30 ? '最初の 30 秒' : 'その後'); if (r.rt - T0 >= nx) { nx += r.rt - T0 < 30 ? 3 : 8; await shot('10_t' + String(n++).padStart(2, '0')); } if (!brk && r.B >= 70 && r.fx.sparks && r.mode !== 'broken') { brk = true; await shot('06_strain'); out.strain = { B: r.B, sparks: r.fx.sparks, mode: r.mode }; }
    if (r.wait === 'defeat' && t > 0) { await run(1.0, '倒れた'); p.evaluate(() => window.__slice.R.ui.go()); } }
  out.at30 = r.stats; out.endEi = r.ei;
  // 6) 休止
  if (r.phase === 'duel' || r.phase === 'intro') { await p.mouse.click(390 - 28, 61); await run(0.3, '休止'); await settle(); await shot('07_pause'); out.paused = await p.evaluate(() => window.RIDE.state.paused);
    await p.mouse.click(120, 780); await run(0.1, '休止'); await p.mouse.click(260, 780); await run(0.1, '休止'); out.motion = await p.evaluate(() => JSON.stringify(window.RIDE.cfg.motion)); await settle(); await shot('07_pause_set'); await p.mouse.click(260, 780); await p.mouse.click(260, 780); await p.mouse.click(120, 780); await p.mouse.click(120, 780);
    await p.mouse.click(195, 400); await run(0.2, '休止'); out.resumed = !(await p.evaluate(() => window.RIDE.state.paused)); }
  // 7) わざと傷を負う → 視界の端、わざと負ける → 暗転 → 触れてやり直す（倒れてから戦いが動き出すまでの実時間）
  await p.evaluate(() => { const L = window.__slice; L.R.combat.bot(false); const S = L.R.combat.sim(); S.p.P = 70; S.p.lastHit = S.gt; }); await run(0.5, '深手'); await settle(); await shot('08_hurt'); out.hurt = { vg: r.vg, hp: r.hp };
  await p.evaluate(() => { const S = window.__slice.R.combat.sim(); S.p.P = 99; });
  if (await run(30, '深手', "r.mode === 'defeat'")) { const real0 = await p.evaluate(() => window.__slice.R.time.real); await run(0.75, '倒れた'); await settle(); await shot('09_defeat_a'); await p.mouse.click(195, 640);
    const ok = await run(6, '倒れた', "r.mode === 'stalk' || r.mode === 'attack' || r.mode === 'approach'"); const real1 = await p.evaluate(() => window.__slice.R.time.real); out.retry = { ok, sec: +(real1 - real0).toFixed(2), phase: r.phase, mode: r.mode, hp: r.hp }; await shot('09_defeat_c_retry');
    // 触れずに待つ時の画（暗転と輪）
    await p.evaluate(() => { const S = window.__slice.R.combat.sim(); S.p.P = 99; }); if (await run(30, '深手', "r.mode === 'defeat'")) { await run(3.0, '倒れた'); await settle(); await shot('09_defeat_b_wait'); out.wait = { dark: r.dark, tap: r.tap, phase: r.phase }; } }
  out.errs = errs; out.err = await p.evaluate(() => document.getElementById('err').textContent);
  fs.writeFileSync(path.join(SLICE2, 'shots', `notext_${bot}_${seed}.json`), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 1)); await b.close(); })();
