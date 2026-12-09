// 体験の質感（docs/121 の C）の診断：起動 → ホーム → ステージ → ボス → クリア（負け）→ 結果 → 次のステージの最初の予兆、までを 1/60 秒ずつ進めて、
//   (1) 秒ごとの出来事の数（予兆・弾き・一拍・斬り・被弾・とどめ）、命、風、段、曲の気分、場面（phase・暗転・待ちの画面）
//   (2) 死に時間：触れても進まない間（ホームの出・負けの流れ・クリアの幕・暗転・読み直し）と、相手の居ない間（とどめ → 次の相手の最初の予兆）
//   を shots/sk/<名前>.json に書く。要所のコマ（<名前>_<番号>_<札>.png）も撮る。
//   node tools/sk_trace.js <名前> [stage=1] [seed=7] [足す query]     環境変数 LIMIT（ゲーム秒の上限、既定 900）、SHOTS=0 で撮らない、NEXT=0 で次のステージへ進まない
//   触れ方：待ちの画面では毎コマ「進む」を試す（＝いちばん早く触れる人）。受け付けられた時刻との差が「押しても反応しない間」。
//   進め方：1 回の呼び出しで 3 コマだけ進める（30 コマに 1 回描く）。まとめて 30 コマ進めると、その間は非同期の用意（次の相手の体を作る main.js の seamPrepare）が進まず、
//     相手が現れるのが遅れて見える（S5 で 10 秒。docs/121 C-5）。C-1〜C-4 の通しは 30 コマずつで撮ったので、切れ目の秒数に最大 0.5〜1 秒（S5 は 10 秒）の水増しがある。
//   注意：headless は曲の時計（AudioContext）が実時間で進むので、曲の拍と戦いの位置は測れない。読み込みの秒もこの機械の値（実機の値ではない）。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const name = process.argv[2] || 'x', stage = process.argv[3] || '1', seed = process.argv[4] || '7', extra = process.argv[5] || '';
const LIMIT = +(process.env.LIMIT || 900), SHOTS = process.env.SHOTS !== '0', NEXT = process.env.NEXT !== '0';
const OUT = path.join(SLICE2, 'shots', 'sk'); fs.mkdirSync(OUT, { recursive: true });
const install = () => { const L = window.__slice, R = L.R, T = window.__skT = { ev: [], marks: [], sec: [], shots: [], last: {}, acts: [], n: 0, cur: null, hits: 0 };
  const now = () => +R.time.real.toFixed(3), mark = (k, v) => T.marks.push({ t: now(), k, v });
  const KEEP = { fightStart: 1, arrived: 1, tell: 1, parry: 1, perfect: 1, block: 1, cut: 1, hit: 1, issen: 1, victory: 1, defeat: 1, fightEnd: 1, break: 1, teach: 1, phase: 1, turn: 1, group: 1, deflected: 1, eblock: 1, whiff: 1, evaded: 1, mikiri: 1, nagi: 1, mod: 1 };
  R.bus.on('k', (e) => { if (!e || !KEEP[e.type]) return; const o = { t: now(), y: e.type, ei: e.ei }; if (e.type === 'issen') o.f = !!e.final; if (e.type === 'fightEnd') o.w = !!e.won; if (e.type === 'fightStart') { o.rs = !!e.restart; o.rt = !!e.retry; } if (e.type === 'mod') { o.on = !!e.on; o.kind = e.kind; } T.ev.push(o); });
  for (const n of ['duel:start', 'duel:clear', 'set:clear', 'stage:clear', 'gameover', 'title', 'tier', 'ending', 'enemy:phase', 'sk:beat']) R.bus.on(n, (d) => { mark(n, d && (d.set != null ? d.set : d.value != null ? d.value : d.n != null ? d.n : d.kind || '')); if (n === 'stage:clear') for (const dt of [0, 1.2, 2.6, 4.2, 6]) T.shots.push({ at: now() + dt, lb: 'clear+' + dt }); if (n === 'set:clear') T.shots.push({ at: now() + 0.9, lb: 'set' + (d && d.set) }); if (n === 'duel:start' && d && d.kind === 'boss') { T.shots.push({ at: now() + 0.05, lb: 'boss+0' }); T.shots.push({ at: now() + 1.5, lb: 'boss+1.5' }); T.shots.push({ at: now() + 3.5, lb: 'boss+3.5' }); } if (n === 'duel:start' && d && d.n === 0) T.shots.push({ at: now() + 1.0, lb: 'start+1' }); if (n === 'gameover') for (const dt of [0.3, 2.4, 3.8]) T.shots.push({ at: now() + dt, lb: 'lose+' + dt }); });
  // 毎コマ：状態の変わり目を印に、秒ごとの箱に数を足す
  T.step = () => { const S = R.combat.sim(), st = R.state, H = R.home, A = R.audio || {}, sec = Math.floor(R.time.real);
    const cur = { phase: st.phase, mode: S ? S.mode : '', wipe: L.WIPE ? L.WIPE.st : '', wait: R.ui.waiting(), home: H && H.kind ? H.kind() : '', mood: A.mood || '', cine: L.cam && L.cam.cine ? 1 : 0, slow: R.time.scale < 0.999 ? 1 : 0, paused: st.paused ? 1 : 0, clearEl: document.querySelector('#ui .res.stclear') ? 1 : 0, vista: L.cam && L.cam.vistaBusy && L.cam.vistaBusy() ? 1 : 0, hold: st.hold || '' };
    for (const k in cur) if (cur[k] !== T.last[k]) { mark('~' + k, cur[k]); T.last[k] = cur[k]; }
    if (!T.cur || T.cur.s !== sec) { T.cur = { s: sec, n: {}, hp: 1, wind: 0, tier: 0, set: -1, ei: -1, mood: '', phase: '', spd: 0, scale: 0, k: 0 }; T.sec.push(T.cur); }
    const b = T.cur; while (T.n < T.ev.length) { const e = T.ev[T.n++]; b.n[e.y] = (b.n[e.y] || 0) + 1; }
    b.hp = st.hero && st.hero.maxHp ? +(st.hero.hp / st.hero.maxHp).toFixed(3) : 1; b.wind = +(R.windLevel || 0).toFixed(2); b.tier = st.tier | 0; b.set = st.set != null ? st.set | 0 : -1; b.ei = S ? S.ei : -1; b.mood = cur.mood; b.phase = cur.phase + (cur.wipe && cur.wipe !== 'off' ? '/wipe' : '') + (cur.home ? '/' + cur.home : ''); { const fk = A.flowK == null ? 1 : A.flowK; b.fk = b.fk == null ? fk : Math.min(b.fk, fk); } b.spd += R.roll && isFinite(R.roll.v) ? R.roll.v : 0; b.scale += R.time.scale; b.k++; };
  // いちばん早く触れる人：待ちの画面で毎コマ「進む」を試す。受け付けられたら記録
  T.act = () => { const H = R.home, hk = H && H.kind ? H.kind() : '', M = R.meta, acts = T.acts, t = now();
    const sc = document.querySelector('#ui .res.stclear');
    if (sc) { const rs = M && M.resState ? M.resState() : null; if (rs && rs.kind === 'clear' && !rs.done && M.resultSkip && document.querySelector('.mt-res.in')) { if (M.resultSkip()) acts.push({ t, a: 'resultSkip' }); return; }
      if (window.__skNoNext) return; if (sc._go && sc._go()) acts.push({ t, a: 'clearGo' }); return; }
    if (hk === 'home' || hk === 'card') { if (!T.homeAt) { T.homeAt = t; mark('homeShown', hk); } if (H.go()) acts.push({ t, a: hk + 'Go' }); return; }
    if (hk === 'lose') { const ls = H.loseState && H.loseState(), sk0 = ls ? ls.skip : -1; if (H.go()) { const l2 = H.loseState && H.loseState(); acts.push({ t, a: l2 && l2.gone ? 'loseRetry' : sk0 < 0 ? 'loseSkip' : 'loseRetry' }); } return; }
    if (R.ui.waiting() && R.ui.go()) acts.push({ t, a: 'uiGo' }); }; };
(async () => { const b = await launch(); let q = `bot=human&seed=${seed}&q=high&fresh&stage=${stage}${extra ? '&' + extra : ''}`;
  const pages = []; let shotN = 0, calls = 0, tris = 0, over = 0; const errsAll = [];
  const runPage = async (q, label, stopAfterFirstTell) => { const { p, errs, loadMs } = await open(b, 390, 844, 1, q); p.on('crash', () => errs.push('CRASH'));
    await p.evaluate(install); let t = 0, ended = '', navigated = false, clearAt = -1, tellAt = -1; p.on('framenavigated', (f) => { if (f === p.mainFrame() && t > 0.5) navigated = true; });
    if (!NEXT || stopAfterFirstTell) await p.evaluate(() => { window.__skNoNext = false; });
    if (SHOTS) await p.screenshot({ path: path.join(OUT, `${name}_${String(shotN++).padStart(2, '0')}_${label}-ready.png`) });
    while (t < LIMIT && !navigated) { let r;
      try { r = await p.evaluate((stopTell) => { const L = window.__slice, T = window.__skT, R = L.R; let shot = '', i = 0;
        for (; i < 3; i++) { const due = T.shots.findIndex((s) => R.time.real + 1 / 60 >= s.at), last = (T.fc = (T.fc || 0) + 1) % 30 === 0 || due >= 0; L.tick(1 / 60, last); T.step(); T.act(); if (due >= 0) { shot = T.shots[due].lb; T.shots.splice(due, 1); i++; break; } }
        const tell = T.ev.find((e) => e.y === 'tell'); return { n: i, shot, info: L.info, phase: R.state.phase, t: R.time.real, clear: T.marks.find((m) => m.k === 'stage:clear'), tell: tell ? tell.t : -1, err: (document.getElementById('err') || {}).textContent || '' }; }, stopAfterFirstTell); }
      catch (e) { if (/navigation|destroyed|closed/i.test(String(e))) { navigated = true; break; } throw e; }
      t = r.t; if (r.info) { calls = Math.max(calls, r.info.calls); tris = Math.max(tris, r.info.tris); if (r.info.calls > 145 || r.info.tris > 130000) over++; }
      if (r.err && !errs.includes('ERRBOX ' + r.err.slice(0, 200))) errs.push('ERRBOX ' + r.err.slice(0, 200));
      if (r.shot && SHOTS) await p.screenshot({ path: path.join(OUT, `${name}_${String(shotN++).padStart(2, '0')}_${label}-${r.shot}.png`) });
      if (r.clear && clearAt < 0) clearAt = r.clear.t;
      if (!NEXT && clearAt >= 0 && t > clearAt + 9) { ended = 'clear'; break; }
      if (stopAfterFirstTell && r.tell >= 0 && t > r.tell + 1.2) { ended = 'firstTell'; if (SHOTS) await p.screenshot({ path: path.join(OUT, `${name}_${String(shotN++).padStart(2, '0')}_${label}-firstTell.png`) }); break; } }
    let data = null; if (!navigated) data = await p.evaluate(() => { const T = window.__skT; return { ev: T.ev, marks: T.marks, sec: T.sec, acts: T.acts, wipeLog: window.__slice.wipeLog }; }); else ended = 'navigated';
    const url = p.url(); errsAll.push(...errs); return { p, label, q, loadMs, ended, t: +t.toFixed(2), data, url }; };
  // 1 ページ目：ステージの通し。次のステージへ読み直す直前までの記録は、読み直しで失われるので、毎回の束の後に写しておく必要がある → 読み直しを止めて拾う
  //   （location.replace を止める手段が無いので、クリアの幕の「進む」を道具の側で遅らせ、記録を拾ってから進める）
  const first = await (async () => { const { p, errs, loadMs } = await open(b, 390, 844, 1, q); p.on('crash', () => errs.push('CRASH')); await p.evaluate(install); await p.evaluate((hold) => { window.__skNoNext = hold; }, !NEXT);
    if (SHOTS) await p.screenshot({ path: path.join(OUT, `${name}_${String(shotN++).padStart(2, '0')}_a-ready.png`) });
    let t = 0, clearAt = -1, ended = '', goData = null, goAt0 = -1;
    while (t < LIMIT) { const r = await p.evaluate(() => { const L = window.__slice, T = window.__skT, R = L.R; let shot = '', i = 0;
        for (; i < 3; i++) { const due = T.shots.findIndex((s) => R.time.real + 1 / 60 >= s.at), last = (T.fc = (T.fc || 0) + 1) % 30 === 0 || due >= 0; L.tick(1 / 60, last); T.step(); T.act(); if (due >= 0) { shot = T.shots[due].lb; T.shots.splice(due, 1); break; } }
        const M = R.meta, rs = M && M.resState ? M.resState() : null, sc = document.querySelector('#ui .res.stclear');
        const go = T.acts.find((x) => x.a === 'clearGo'); return { go: go ? go.t : -1, data: go ? { ev: T.ev, marks: T.marks, sec: T.sec, acts: T.acts, wipeLog: L.wipeLog } : null, shot, info: L.info, t: R.time.real, clear: T.marks.find((m) => m.k === 'stage:clear'), resDone: !!(rs && rs.done), canGo: !!(sc && L.R && window.__slice && sc._go), err: (document.getElementById('err') || {}).textContent || '' }; });
      t = r.t; if (r.info) { calls = Math.max(calls, r.info.calls); tris = Math.max(tris, r.info.tris); if (r.info.calls > 145 || r.info.tris > 130000) over++; }
      if (r.err && !errs.includes('ERRBOX ' + r.err.slice(0, 200))) errs.push('ERRBOX ' + r.err.slice(0, 200));
      if (r.shot && SHOTS) await p.screenshot({ path: path.join(OUT, `${name}_${String(shotN++).padStart(2, '0')}_a-${r.shot}.png`) });
      if (r.clear && clearAt < 0) clearAt = r.clear.t;
      if (r.go >= 0) { ended = 'clear'; goData = r.data; goAt0 = r.go; break; }
      if (clearAt >= 0 && t > clearAt + 9) { ended = 'clear'; break; } }
    // クリアの幕：「進む」がいつから受け付けられるか（幕の時計 SR.t ≥ SR.hold）を、進めずに調べる → その後、実際に進める
    const data = goData || await p.evaluate(() => { const T = window.__skT; return { ev: T.ev, marks: T.marks, sec: T.sec, acts: T.acts, wipeLog: window.__slice.wipeLog }; });
    errsAll.push(...errs); return { p, loadMs, ended, t: +t.toFixed(2), data, clearAt, goAt0 }; })();
  pages.push({ label: 'a', q, loadMs: first.loadMs, ended: first.ended, t: first.t, data: first.data, clearAt: first.clearAt });
  // 次へ：クリアの幕を進める → 暗転 → 読み直し（location.replace）。読み直しの先は道具の query が落ちるので、同じ先を manual で開き直して最初の予兆まで測る
  if (NEXT && first.ended === 'clear') { const p = first.p; let nav = '', goAt = first.goAt0, t = first.t; p.on('framenavigated', (f) => { if (f === p.mainFrame() && !nav) nav = f.url(); });   // 最初の行き先だけ（保存の無い道具の通しでは、鍵の掛かったステージから更に戻される）
    const w0 = Date.now();
    for (let k = 0; k < 60 && !nav; k++) { await p.waitForTimeout(40); try { const r = await p.evaluate(() => { const L = window.__slice, T = window.__skT; for (let i = 0; i < 6; i++) { L.tick(1 / 60, i === 5); T.step(); T.act(); } const a = T.acts.find((x) => x.a === 'clearGo'); return { t: L.R.time.real, go: a ? a.t : -1, wipe: L.WIPE.st }; }); t = r.t; if (r.go >= 0 && goAt < 0) goAt = r.go; } catch (e) { break; } }
    await p.waitForTimeout(600); pages[0].next = { goAt, leftAt: +t.toFixed(2), nav: nav.replace(/^.*index\.html/, ''), wallMs: Date.now() - w0 };
    await p.close();
    const m = nav.match(/[?&]stage=(\d)/); if (m) { const r2 = await runPage(`bot=human&seed=${seed}&q=high&stage=${m[1]}&card=1${extra ? '&' + extra : ''}`, 'b', true); pages.push({ label: 'b', q: r2.q, loadMs: r2.loadMs, ended: r2.ended, t: r2.t, data: r2.data }); await r2.p.close(); } }
  else await first.p.close();
  const out = { name, stage, seed, extra, calls, tris, over, errs: errsAll.slice(0, 12), pages };
  fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(out)); console.log(JSON.stringify({ name, stage, calls, tris, over, errs: errsAll.slice(0, 6), pages: pages.map((x) => ({ label: x.label, loadMs: x.loadMs, ended: x.ended, t: x.t, next: x.next, acts: x.data && x.data.acts })) })); await b.close(); })();
