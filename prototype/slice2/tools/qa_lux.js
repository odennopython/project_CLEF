// 鍛冶の演出（forge_lux、GA）を人の流れで通す（docs/154 §18）：ホーム →「鍛冶場」→ 打つの釦に指で触れる → 演出の時計（forgeOsame._clock）を 0.1 秒ずつ進めて撮る → 結果 →「戻る」。
//   単発 3 回・十連 3 回。単発の 3 回目と十連の 3 回目は 1.0 秒で「スキップ」に触れる。十連の 1 回目は「全部開ける」、2 回目は箱の所を指で続けて触れる。
//   コマごとに：演出の中の文字（.kz-gs の中の字のある要素）どうしの重なり・画の外へのはみ出しを数える。結果までの秒、かぶり（重ね・研ぎ）の種類も記録。
//   node tools/qa_lux.js → shots/qa/lux/strip_{one|ten}{1..3}_{n}.jpg・lux.json
const Q = require('./qa_lib.js'), path = require('path'), fs = require('fs'), cp = require('child_process');
const OUT = path.join(__dirname, '..', 'shots/qa/lux'); fs.mkdirSync(OUT, { recursive: true });
const ALL = Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 } }), MAXS = +(process.env.MAXS || 25);
const sheet = (f, fr) => fr.length && cp.execFileSync('python3', [path.join(__dirname, 'sheet.py'), f, ...fr], { env: Object.assign({}, process.env, { H: '300', COLS: '10' }) });
(async () => { const b = await Q.launch(), out = { runs: [] };
  const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(ALL, Q.META({ tama: 20000 })) }); const p = r.p; await Q.wait(p, 1500);
  // かぶりが出るように、侍刀・名刀（段 0・1）を 1 本ずつ持たせる（研ぎ 0〜5）
  await p.evaluate(() => { const W = window.RIDE.swords, own = {}; let i = 0; for (const s of W.TABLE) if (s.tier <= 1) own[s.id] = { n: 1, togi: i++ % 6, at: 0 }; own.mumei = own.mumei || { n: 1, togi: 0, at: 0 };
    localStorage.setItem(W.KEY, JSON.stringify({ v: 1, own, eq: 'mumei', pulls: 0, cK: 0, cJ: 0, tK: 0, tJ: 0, seen: 0, log: [] })); });
  await (p.shellPage || p).reload(); await Q.waitReady(p); await Q.wait(p, 1500);
  await Q.tapSel(r, '.kz-home .ent', '鍛冶場'); await Q.wait(p, 1500);
  const raf = () => p.evaluate(() => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(() => res()))));
  const probe = () => p.evaluate(() => { const g = document.querySelector('.kz-gs'); if (!g) return { open: false };
    const els = [...g.querySelectorAll('*')].filter((e) => { if (!e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return false; const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none') return false; let op = 1; for (let x = e; x && x !== document.body; x = x.parentElement) op *= +getComputedStyle(x).opacity; const b = e.getBoundingClientRect(); return op > 0.3 && b.width > 0 && b.height > 0; });
    const bx = els.map((e) => { const b = e.getBoundingClientRect(); return { t: e.textContent.trim().slice(0, 12), x0: b.left, y0: b.top, x1: b.right, y1: b.bottom }; });
    const ov = []; for (let i = 0; i < bx.length; i++) for (let j = i + 1; j < bx.length; j++) { const a = bx[i], c = bx[j]; if (a.x0 < c.x1 - 2 && a.x1 > c.x0 + 2 && a.y0 < c.y1 - 2 && a.y1 > c.y0 + 2) { const ea = els[i], ec = els[j]; if (ea.contains(ec) || ec.contains(ea)) continue; ov.push(a.t + '×' + c.t); } }
    const outside = bx.filter((a) => a.x0 < -1 || a.x1 > innerWidth + 1 || a.y0 < -1 || a.y1 > innerHeight + 1).map((a) => a.t);
    const btn = [...g.querySelectorAll('button')].filter((e) => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0).map((e) => e.textContent.trim());
    const C = window.RIDE.forgeOsame && window.RIDE.forgeOsame.cur(), al = g.querySelector('button.all'); return { allOn: !!(al && al.classList.contains('on') && +getComputedStyle(al).opacity > 0.5), allVis: !!(al && +getComputedStyle(al).opacity > 0.3 && getComputedStyle(al).display !== 'none'), open: true, ov, outside, btn, res: !!g.querySelector('.res, .list, .rk'), kind: C && C.pl ? C.pl.kind : null, tRes: C && C.pl && C.pl.tRes != null ? +(+C.pl.tRes).toFixed(2) : null }; });
  const run = async (tag, ten, how) => { const o = { tag, ten, how, ov: {}, outside: {}, frames: 0 }, fr = [];
    const s0 = await Q.saveSnap(p);
    await p.evaluate(() => { const R = window.RIDE; if (R.forgeShow) R.forgeShow._clock = 0; if (R.forgeOsame) R.forgeOsame._clock = 0; });
    await Q.tapSel(r, '.kz button.hit', ten ? ['10連で打つ', '十振り打つ', '10回打つ'] : ['1回打つ', '一振り打つ'], { must: false }); await raf();
    let t = 0, resAt = null, backAt = null;
    for (let k = 0; k < MAXS * 10; k++) { t = +(k * 0.1).toFixed(2); await p.evaluate((t) => { const R = window.RIDE; if (R.forgeShow) R.forgeShow._clock = t; if (R.forgeOsame) R.forgeOsame._clock = t; }, t); await raf();
      const s = await probe(); if (!s.open) { o.closed = t; break; } if (k === 2) { o.kind = s.kind; o.tRes = s.tRes; }
      const f = path.join(OUT, `${tag}_${String(k).padStart(3, '0')}.png`); await p.screenshot({ path: f }); fr.push(f); o.frames++;
      for (const x of s.ov) o.ov[x] = (o.ov[x] || 0) + 1; for (const x of s.outside) o.outside[x] = (o.outside[x] || 0) + 1; if (o.allAt != null && s.allVis) o.allVisAfter = (o.allVisAfter || 0) + 1;
      if (how === 'skip' && Math.abs(t - 1.0) < 0.05) { await p.evaluate(() => { const s = document.querySelector('.kz-gs .skip'); if (s) s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); o.skipAt = t; }
      if (how === 'ghost' && [0.5, 1.0, 1.5, 2.0].some((x) => Math.abs(t - x) < 0.05)) { const g0 = await p.evaluate(() => { const a = document.querySelector('.kz-gs button.all'), C = window.RIDE.forgeOsame.cur(); if (!a) return null; const b = a.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, on: a.classList.contains('on'), op: +getComputedStyle(a).opacity, n: C && C.nOpen ? C.nOpen() : null }; });
        if (g0 && !g0.on) { await Q.tap(r, g0.x, g0.y, 40); await Q.tap(r, g0.x, g0.y, 40); (o.ghost = o.ghost || []).push({ t, op: g0.op, nBefore: g0.n }); } }
      if (how === 'ghost' && o.ghost && o.ghostAfter == null && s.allOn) o.ghostAfter = await p.evaluate(() => { const C = window.RIDE.forgeOsame.cur(); return C && C.nOpen ? C.nOpen() : null; });   // 見えるまでに開いた箱の数（0 なら見えない間の触れは効かない）
      if ((how === 'all' || how === 'ghost') && s.allOn && o.allAt == null && (how === 'all' || o.ghostAfter != null)) { await Q.tapSel(r, '.kz-gs button.all', null, { must: false }); o.allAt = t; }
      if (how === 'tap' && ten && t >= 2 && k % 2 === 0 && !s.btn.includes('戻る')) { const i = (o.taps = (o.taps || 0) + 1) - 1, G = []; for (let y = 250; y <= 650; y += 50) for (let x = 40; x <= 350; x += 45) G.push([x, y]); const P = G[i % G.length];   /* 箱の並びは版で変わるので、箱の所を格子で順に触れる（外れた触れは何も起きない） */ await Q.tap(r, P[0], P[1], 40); }   /* 箱を 1 つずつ指で開ける（上の段 5・下の段 5） */
      if (s.btn.includes('戻る') && resAt == null) { resAt = t; o.resBtns = s.btn; }
      if (resAt != null && t - resAt >= 1.5) { backAt = t; break; } }
    o.resAt = resAt; const s1 = await Q.saveSnap(p); o.tamaSpent = s0.tama - s1.tama;
    for (let i = 0; i < fr.length; i += 60) sheet(path.join(OUT, `strip_${tag}_${i / 60}.jpg`), fr.slice(i, i + 60));
    await Q.tapSel(r, '.kz-gs button', '戻る', { must: false }); await Q.wait(p, 1200); o.backOk = !(await p.evaluate(() => !!document.querySelector('.kz-gs')));
    console.log(JSON.stringify(o)); out.runs.push(o); };
  const RUNS = (process.env.RUNS || 'one1,one2,one3,ten1,ten2,ten3,ten4').split(',');
  for (const [tag, how] of [['one1', 'auto'], ['one2', 'auto'], ['one3', 'skip']]) if (RUNS.includes(tag)) await run(tag, false, how);
  for (const [tag, how] of [['ten1', 'all'], ['ten2', 'tap'], ['ten3', 'skip'], ['ten4', 'ghost']]) if (RUNS.includes(tag)) await run(tag, true, how);
  out.errs = r.errs.slice(0, 5); console.log('errs', JSON.stringify(out.errs));
  fs.writeFileSync(path.join(OUT, 'lux_' + (process.env.RUNS || 'all').replace(/,/g, '') + '.json'), JSON.stringify(out, null, 1)); await b.close(); })();
