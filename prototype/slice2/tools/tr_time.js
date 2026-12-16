// TR（docs/156）：画面の移りの待ちを数える。押してから、画が動き出す・触れる・落ち着くまでの秒と、その内訳。
//   node tools/tr_time.js <case> [印]
//   case：clear_home（遊び→クリア→ホーム）／home_select（ホーム→ステージ選択）／select_play（ステージ選択→別のステージ）／select_same（ステージ選択→同じステージ）
//         lose_retry（負け→もう一度）／lose_home（負け→ホーム）／forge（ホーム→鍛冶場→ホーム）／clear_next（クリア→次のステージ）
//   環境変数：KZ_SHELL=1（殻を通す）・CPU=4（CDP で CPU を絞る）・SHOTS=1（0.25 秒ごとに撮って shots/tr/ に並べる。撮る分だけ秒は延びるので、秒は SHOTS 無しで測る）・Q=（足す問い）
//   出力：1 行の JSON（press・react・touch・settle は押した時からの秒。brk＝次の遊びの起動の内訳）。shots/tr/tr_<case>_<印>.json にも置く。
//   機械は headless の Chromium＋swiftshader（描画も CPU）。iPhone の秒ではない。前と後を同じ条件で比べるための物。
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const CASE = process.argv[2] || 'clear_home', TAG = process.argv[3] || 'run', OUT = path.join(SLICE2, 'shots', 'tr'); fs.mkdirSync(OUT, { recursive: true });
const SHELL = process.env.KZ_SHELL === '1', CPU = +(process.env.CPU || 1), SHOTS = !!process.env.SHOTS;
// 全部の文書（殻・各 iframe）に入れる：GL の重い呼び出しの時間、音の解きの時間、__slice の生まれた時刻と ready の時刻、待ちの条件の見張り
const INIT = (saves) => `(() => {
  ${saves}
  ${process.env.LSSET ? "try { " + process.env.LSSET.split(',').map((kv) => { const [k, v] = kv.split('='); return 'localStorage.setItem(' + JSON.stringify(k) + ',' + JSON.stringify(v) + ');'; }).join('') + ' } catch (e) {}' : ''}   // PF：LSSET=k=v,k=v（試しの旗を移った先の頁にも）
  const ep = () => performance.timeOrigin + performance.now();
  const T = window.__trT = { link: 0, gpp: 0, comp: 0, tex: 0, ctex: 0, texN: 0, ctexN: 0, audio: 0, audioN: 0, sliceAt: null, readyAt: null, t0: performance.timeOrigin };
  const wrap = (P, k, key) => { const f = P && P[k]; if (!f) return; P[k] = function (...a) { const t = performance.now(); try { return f.apply(this, a); } finally { T[key] += performance.now() - t; T[key + 'N'] = (T[key + 'N'] || 0) + 1; } }; };
  if (window.WebGL2RenderingContext) { const P = WebGL2RenderingContext.prototype; wrap(P, 'linkProgram', 'link'); wrap(P, 'getProgramParameter', 'gpp'); wrap(P, 'compileShader', 'comp'); for (const k of ['texImage2D', 'texSubImage2D', 'texStorage2D', 'texImage3D', 'texSubImage3D', 'texStorage3D']) wrap(P, k, 'tex'); for (const k of ['compressedTexImage2D', 'compressedTexSubImage2D']) wrap(P, k, 'ctex'); }
  if (window.BaseAudioContext) { const f = BaseAudioContext.prototype.decodeAudioData; BaseAudioContext.prototype.decodeAudioData = function (...a) { const t = performance.now(); T.audioN++; const p = f.apply(this, a); Promise.resolve(p).then(() => { T.audio += performance.now() - t; }, () => {}); return p; }; }
  let sl; Object.defineProperty(window, '__slice', { configurable: true, get: () => sl, set: (v) => { sl = v; if (T.sliceAt == null) T.sliceAt = ep(); let rd = v.ready; try { Object.defineProperty(v, 'ready', { configurable: true, get: () => rd, set: (x) => { rd = x; if (x && T.readyAt == null) { T.readyAt = ep(); T.rf = []; const f = () => { T.rf.push(ep()); if (T.rf.length < 8) requestAnimationFrame(f); }; requestAnimationFrame(f); } } }); } catch (e) {} } });
  // 長い仕事（docs/178）：押してから触れるまでの間の、一番長い仕事と 50ms 超の数（殻・各 iframe・読み直しの先をまたいで sessionStorage に足す）
  try { new PerformanceObserver((l) => { let L = []; try { L = JSON.parse(sessionStorage.getItem('tr.lt') || '[]'); } catch (e) {} for (const e of l.getEntries()) L.push([performance.timeOrigin + e.startTime, Math.round(e.duration)]); if (L.length > 400) L = L.slice(-400); sessionStorage.setItem('tr.lt', JSON.stringify(L)); }).observe({ entryTypes: ['longtask'] }); } catch (e) {}
  // 押した時：pointerdown（捕まえる段）の時刻と、その後の 2 つ目の rAF（1 コマ目が出た後）の時刻
  addEventListener('pointerdown', () => { let w; try { w = sessionStorage.getItem('tr.want'); } catch (e) {} if (!w || sessionStorage.getItem('tr.press')) return; sessionStorage.setItem('tr.press', String(ep())); try { sessionStorage.setItem('tr.gp', performance.timeOrigin + '|' + window.RIDE.time.real); } catch (e) {} requestAnimationFrame(() => requestAnimationFrame(() => { if (!sessionStorage.getItem('tr.react')) sessionStorage.setItem('tr.react', String(ep())); })); }, true);
  // 見張り：今の文書が「触れる」「落ち着いた」を満たした時刻を書く
  const vis = () => { if (window.parent === window) return true; const f = window.frameElement; return !!(f && !f.classList.contains('wait') && f.style.visibility !== 'hidden'); };
  const shellIdle = () => { try { return window.parent === window || !window.parent.KZShell || !window.parent.KZShell.busy; } catch (e) { return true; } };
  const finite = (sel) => { const el = document.querySelector(sel); if (!el) return false; return !document.getAnimations().some((a) => a.playState === 'running' && a.effect && a.effect.target && el.contains(a.effect.target) && a.effect.getComputedTiming().iterations !== Infinity && a.effect.getComputedTiming().endTime !== Infinity); };
  const C = {
    home: () => { const R = window.RIDE; return vis() && R && R.home && R.home.kind && R.home.kind() === 'home' && !!document.querySelector('.kz-home.in');  },
    select: () => vis() && !!document.querySelector('.kz-map.in, .kz-sel.in'),
    card: () => { const R = window.RIDE; return vis() && R && R.home && R.home.kind && R.home.kind() === 'card' && !!document.querySelector('.kz-card.in'); },
    play: () => { const R = window.RIDE; return vis() && R && R.state && /^(ride|intro|duel)$/.test(R.state.phase) && !(R.home && R.home.kind && R.home.kind()) && !document.querySelector('.kz-lose, .kz-card, .kz-home'); },   // 走り出した（自分で動かせる）
    forge: () => vis() && !!document.querySelector('.kz-fg.in'),
  };
  const SET = { home: '.kz-home', select: '.kz-map, .kz-sel', card: '.kz-card', play: '#ui', forge: '.kz-fg' };
  setInterval(() => { if (T.spDone == null && document.querySelector('#splash.done')) T.spDone = ep();
    let w = null; try { w = sessionStorage.getItem('tr.want'); } catch (e) { return; } if (!w || !C[w]) return; let ok = false; try { ok = C[w](); } catch (e) { ok = false; }
    if (ok && !sessionStorage.getItem('tr.seen')) { const sp = document.querySelector('#splash'); const cov = sp && getComputedStyle(sp).display !== 'none' && !sp.classList.contains('done'); let shc = false; try { const c = window.parent !== window && window.parent.document.getElementById('kzCurtain'); shc = !!(c && +getComputedStyle(c).opacity > 0.5); } catch (e) {} if (!cov && !shc) sessionStorage.setItem('tr.seen', String(ep())); }   /* 見える（docs/178）：触れる上に、起動の一枚目・殻の幕が退いた */
    if (!ok) return; if (!sessionStorage.getItem('tr.touch')) { sessionStorage.setItem('tr.touch', String(ep())); try { sessionStorage.setItem('tr.gt', performance.timeOrigin + '|' + window.RIDE.time.real); } catch (e) {} }
    if (!sessionStorage.getItem('tr.settle') && shellIdle() && finite(SET[w])) sessionStorage.setItem('tr.settle', String(ep())); }, 20);
})();`;
const SAVE_C1 = `if (!sessionStorage.getItem('tr.init')) { sessionStorage.setItem('tr.init', '1'); try { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1 }, st: { 1: { tries: 1, maxSet: 11 } }, skills: { mawari: 1 }, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } })); localStorage.setItem('kazekiri.home.v1', '1'); localStorage.setItem('kazekiri.seen.card', '1'); localStorage.setItem('kazekiri.seen.snd', '1'); } catch (e) {} }`;
const SAVE_0 = `if (!sessionStorage.getItem('tr.init')) { sessionStorage.setItem('tr.init', '1'); try { localStorage.clear(); localStorage.setItem('kazekiri.home.v1', '1'); localStorage.setItem('kazekiri.seen.card', '1'); localStorage.setItem('kazekiri.seen.snd', '1'); } catch (e) {} }`;
(async () => { const b = await launch();
  const C = CASE, live = { shell: SHELL, live: true };
  const q0 = 'seed=7&q=low&noteach' + (process.env.Q ? '&' + process.env.Q : '');
  const TST = +(process.env.TSTAGE || 0);   // PF（docs/127 §8.33）：TSTAGE=N で、選択→ステージは N を選ぶ（保存は 1〜6 クリア＝全部開く）、終わり→次は N−1 の終わりから N へ。省けば前のとおり
  const qOf = { clear_home: 'stage=1&set=boss&autostart&bot=human&' + q0, clear_next: 'stage=' + (TST > 1 ? TST - 1 : 1) + '&set=boss&autostart&bot=human&' + q0, lose_retry: 'stage=1&duel=2&autostart&bot=runner&' + q0, lose_home: 'stage=1&duel=2&autostart&bot=runner&' + q0 }[C] || q0;
  const { p, errs } = await open(b, 390, 844, 1, qOf, Object.assign({ init: INIT(/^clear|^lose/.test(C) ? SAVE_0 : (TST ? SAVE_C1.replace('cleared: { 1: 1 }', TST === 7 ? 'cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }' : 'cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 }') : SAVE_C1)) }, live));
  const pg = p.shellPage || p; const cdp = await pg.context().newCDPSession(pg);
  const ss = (k) => pg.evaluate((k) => sessionStorage.getItem(k), k);
  const clickSel = async (fn, arg) => { const r = await p.evaluate(fn, arg); if (!r) return false; await pg.mouse.click(r.x, r.y); return true; };   // 本物の指（pointerdown→click）で押す。iframe は画面いっぱいなので座標は同じ
  const rectOf = ([sel, re]) => { const b = [...document.querySelectorAll(sel)].filter((x) => x.offsetParent !== null && (!re || new RegExp(re).test(x.textContent))).pop(); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const waitFor = async (fn, ms, arg) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg).catch(() => false)) return true; await pg.waitForTimeout(150); } return false; };
  // 起動の一枚目が退くまで待つ
  await waitFor(() => !document.querySelector('#splash') || getComputedStyle(document.querySelector('#splash')).opacity === '0' || document.querySelector('#splash').hidden, 120000);
  await pg.waitForTimeout(2500);
  const ff = (n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, false); return window.RIDE.state.phase; }, n).catch(() => '');
  // ── 押す前の状態を作る ──
  if (C === 'clear_home' || C === 'clear_next') {
    for (let i = 0; i < 3 && (await ff(1)) !== 'clear'; i++) { for (let k = 0; k < 40; k++) { const ok = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && S.devKill ? S.devKill() : false; }).catch(() => false); if (ok) break; await ff(30); } for (let k = 0; k < 12 && (await ff(60)) !== 'clear'; k++); }
    await ff(600); await p.evaluate(() => window.RIDE.meta && window.RIDE.meta.resultSkip && window.RIDE.meta.resultSkip()); await pg.waitForTimeout(1500);
  }
  if (C === 'lose_retry' || C === 'lose_home') { await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 60; const S = window.RIDE.combat.sim(); if (S) S.lifeLeft = () => 0; }); let ph = ''; for (let t = 0; t < 140 && ph !== 'over'; t++) ph = await ff(16); for (let i = 0; i < 12; i++) { await ff(30); } await pg.waitForTimeout(1200);
    await p.evaluate(() => { const el = document.querySelector('#ui .res'); if (el && el._skip) el._skip(); }); await ff(200); await pg.waitForTimeout(+(process.env.LOSEWAIT || 15000)); }   // 人は記録の一枚を読む間（遊びの 3.5 秒より長い）に、戻り先の相手が後ろでできる。headless は作るのが遅いので、実時間で待ってから押す
  if (C === 'select_play' || C === 'select_same') { await clickSel(rectOf, ['.kz-home .ent', 'ステージ']); await waitFor(() => !!document.querySelector('.kz-map.in, .kz-sel.in'), 20000); await pg.waitForTimeout(1500);
    const want = C === 'select_same' ? null : (TST ? String(TST) : '1');   // 保存はステージ 1 クリア済み＝ホームの景はステージ 2。別のステージ＝1
    if (want) { const on = await p.evaluate((k) => { const e = document.querySelector(`.kz-map .bd[data-k="${k}"]`); if (!e) return null; e.scrollIntoView({ block: 'center' }); return e.classList.contains('on'); }, want); await pg.waitForTimeout(400);   // PF：地図の外・開いた札の下にかかる札を、真ん中へ寄せてから押す。既に選ばれている札は押さない（押すと閉じる）
      if (on === false) { await clickSel(rectOf, [`.kz-map .bd[data-k="${want}"]`]); await pg.waitForTimeout(1500); } await p.evaluate(() => { const g = document.querySelector('.kz-map .go, .kz-sel .go'); if (g) g.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(400); } }
  if (C === 'forge') { /* ホームのまま */ }
  await p.evaluate(() => Promise.race([Promise.resolve(window.__slice && window.__slice.enemyP), new Promise((r) => setTimeout(r, 60000))])).catch(() => {});   // 起動の後に作る最初の相手（docs/121 A-17）ができてから押す（人はホームを見ている間に済む）
  // ふだんのコマの間（押す前の 1.5 秒の rAF の間の中央値）。headless は描画も CPU なので、反応の秒はこれより短くならない
  const frameMs = await pg.evaluate(() => new Promise((res) => { const a = []; let l = 0; const f = (t) => { if (l) a.push(t - l); l = t; if (a.length < 400 && (a.reduce((x, y) => x + y, 0) < 1500)) requestAnimationFrame(f); else { a.sort((x, y) => x - y); res(Math.round(a[a.length >> 1] || 0)); } }; requestAnimationFrame(f); }));
  // ── 押す ──
  const target = { clear_home: ['.acts .go.home', null], clear_next: ['.acts .go', '次のステージ'], home_select: ['.kz-home .ent', 'ステージ'], select_play: ['.kz-map .go, .kz-sel .go', null], select_same: ['.kz-map .go, .kz-sel .go', null], lose_retry: ['#ui button, [data-kind] button', 'もう一度'], lose_home: ['.kz-exit, #ui button, [data-kind] button', 'ホーム'], forge: ['.kz-home .ent', '鍛冶'] }[C];
  const want = { clear_home: 'home', clear_next: 'card', home_select: 'select', select_play: 'card', select_same: 'play', lose_retry: 'play', lose_home: 'home', forge: 'forge' }[C];
  await pg.evaluate((w) => { for (const k of ['tr.press', 'tr.react', 'tr.touch', 'tr.settle', 'tr.gp', 'tr.gt', 'tr.lt', 'tr.seen']) sessionStorage.removeItem(k); sessionStorage.setItem('tr.want', w); }, want);
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const shots = []; let shotOn = SHOTS; const shoot = async () => { let i = 0; while (shotOn && i < 160) { const f = path.join(OUT, `_tr_${C}_${TAG}_${i}.png`); const t = Date.now(); await pg.screenshot({ path: f }).catch(() => {}); shots.push([f, t]); i++; await pg.waitForTimeout(Math.max(0, 250 - (Date.now() - t))); } };
  // STRIP=1（docs/178）：CDP の画の流れ（描いたコマごと、時刻つき）を取り、押してから 0.1 秒刻みの帯を作る。撮りより軽い（秒への影響が小さい）
  const cast = []; if (process.env.STRIP) { cdp.on('Page.screencastFrame', (f) => { cast.push([f.metadata.timestamp * 1000, f.data]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); }); const sc0 = () => cdp.send('Page.startScreencast', { format: 'jpeg', quality: 70, maxWidth: 150, maxHeight: 325, everyNthFrame: 1 }).catch(() => {}); await sc0(); pg.on('framenavigated', (f) => { if (f === pg.mainFrame()) setTimeout(sc0, 50); }); }   /* 読み直しの後は流れが止まる＝始め直す */
  const tPress = Date.now(); const r = await p.evaluate(rectOf, target); if (!r) { console.log(JSON.stringify({ C, err: 'ボタンが無い', target })); await b.close(); return; }
  const shotP = SHOTS ? shoot() : null; await pg.mouse.click(r.x, r.y);
  // ── 待つ ──
  let res = {}; const T0 = Date.now(); for (;;) { await pg.waitForTimeout(200); const v = await pg.evaluate(() => ['tr.press', 'tr.react', 'tr.touch', 'tr.settle'].map((k) => sessionStorage.getItem(k))).catch(() => null); if (v && v[3]) { res = v; break; } if (Date.now() - T0 > (+process.env.TMAX || 240000)) { res = v || []; res.timeout = 1; break; } }
  if (C === 'forge') { // 鍛冶場 → 戻る（ホーム）
    const t1 = res; await pg.waitForTimeout(800); await pg.evaluate(() => { for (const k of ['tr.press', 'tr.react', 'tr.touch', 'tr.settle']) sessionStorage.removeItem(k); sessionStorage.setItem('tr.want', 'home'); });
    const r2 = await p.evaluate(rectOf, ['.kz-fg button', '戻る']); if (r2) await pg.mouse.click(r2.x, r2.y); let v = null; for (let i = 0; i < 200; i++) { await pg.waitForTimeout(150); v = await pg.evaluate(() => ['tr.press', 'tr.react', 'tr.touch', 'tr.settle'].map((k) => sessionStorage.getItem(k))); if (v[3]) break; }
    res = t1; res.back = v; }
  await pg.waitForTimeout(1200); shotOn = false; if (shotP) await shotP;
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const sec = (v) => (v && res[0] ? +((+v - +res[0]) / 1000).toFixed(2) : null);
  const out = { case: C, shell: SHELL, cpu: CPU, frameMs, react: sec(res[1]), touch: sec(res[2]), settle: sec(res[3]), timeout: res.timeout || 0 };
  { const sn = await pg.evaluate(() => sessionStorage.getItem('tr.seen')).catch(() => null); out.seen = sec(sn); }
  { await pg.waitForTimeout(600); const L = JSON.parse(await pg.evaluate(() => sessionStorage.getItem('tr.lt')).catch(() => '[]') || '[]'), a = +res[0], z = +res[2] || a + 1e9, In = L.filter(([st, d]) => st + d >= a && st <= z); out.ltMax = In.reduce((m, x) => Math.max(m, x[1]), 0); out.ltN = In.length; }   /* 押してから触れるまでの一番長い仕事（ms）と長い仕事の数 */
  if (res.back) { const b0 = res.back; const s2 = (v) => (v && b0[0] ? +((+v - +b0[0]) / 1000).toFixed(2) : null); out.back = { react: s2(b0[1]), touch: s2(b0[2]), settle: s2(b0[3]) }; }
  // 内訳：今の遊びの文書（入れ替えた後なら新しい物）。読み込みの秒は押した時から
  out.brk = await p.evaluate((press) => { const T = window.__trT || {}, L = window.__slice || {}, li = L.loadInfo || {}, ep0 = performance.timeOrigin, s = (x) => +(x / 1000).toFixed(2);
    const res = performance.getEntriesByType('resource'), nav = performance.getEntriesByType('navigation')[0];
    const mods = res.filter((e) => /\.js(\?|$)/.test(e.name)); const lastJs = mods.reduce((a, e) => Math.max(a, e.responseEnd), 0);
    return { newDoc: ep0 > press, navStart: s(ep0 - press), fetchN: res.length, fetchMB: +(res.reduce((a, e) => a + (e.transferSize || e.encodedBodySize || 0), 0) / 1048576).toFixed(1), jsFetched: s(lastJs), allFetched: s(res.reduce((a, e) => Math.max(a, e.responseEnd), 0)), domInteractive: nav ? s(nav.domInteractive) : null,
      sliceAt: T.sliceAt ? s(T.sliceAt - ep0) : null, worldMs: li.worldMs, vrmMs: li.vrmMs, charsMs: li.charsMs, tex: li.tex && li.tex.ms, readyAt: T.readyAt ? s(T.readyAt - ep0) : null, t0: li.t0 != null ? s(li.t0) : null, frame1: T.rf && T.rf[1] ? s(T.rf[1] - ep0) : null, frame4: T.rf && T.rf[4] ? s(T.rf[4] - ep0) : null, splashDone: T.spDone ? s(T.spDone - ep0) : null, firstPaint: (() => { const e = performance.getEntriesByName('first-paint')[0]; return e ? s(e.startTime) : null; })(),
      gl: { linkS: s(T.link), waitProgS: s(T.gpp), compS: s(T.comp), texS: s(T.tex + T.ctex), texN: (T.texN || 0) + (T.ctexN || 0) }, audio: { n: T.audioN, decodeS: s(T.audio) } }; }, +res[0]).catch((e) => ({ err: String(e.message).slice(0, 120) }));
  if (SHELL) out.shellLog = await pg.evaluate(() => window.KZShell && window.KZShell.log).catch(() => null);
  { const g = await pg.evaluate(() => [sessionStorage.getItem('tr.gp'), sessionStorage.getItem('tr.gt')]).catch(() => [null, null]); if (g[0] && g[1]) { const [o0, a] = g[0].split('|'), [o1, c] = g[1].split('|'); out.gameTouch = o0 === o1 ? +(+c - +a).toFixed(2) : null; } }   // 同じ文書の中の移り：遊びの時計で何秒（headless は 1 コマ 0.05 秒までしか進まない＝実機の 60fps では遊びの秒＝実の秒）
  if (out.timeout) out.state = await p.evaluate(() => ({ url: location.search, kind: window.RIDE && window.RIDE.home && window.RIDE.home.kind(), cls: [...document.querySelectorAll('[data-kind]')].map((e) => e.className), want: sessionStorage.getItem('tr.want'), phase: window.RIDE && window.RIDE.state.phase, fe: window.frameElement ? window.frameElement.className + '|' + window.frameElement.style.visibility : 'top' })).catch((e) => String(e.message).slice(0, 100));
  if (out.react == null && out.brk && out.brk.newDoc && out.brk.firstPaint != null) out.react = +(out.brk.navStart + out.brk.firstPaint).toFixed(2);   // 読み直し：前の文書は 2 コマ目を出さずに消える。新しい文書の最初の描画を反応とする
  out.errs = errs.slice(0, 6);
  if (shots.length) { const t0 = +res[0] ? +res[0] : tPress; const pick = shots.filter((_, i) => i % Math.max(1, Math.ceil(shots.length / 10)) === 0).slice(0, 10); const sheet = path.join(OUT, `tr_${C}_${TAG}.jpg`);
    execFileSync('python3', [path.join(__dirname, 'sheet.py'), sheet + '.png', ...pick.map((x) => x[0])], { env: Object.assign({}, process.env, { COLS: String(Math.min(5, pick.length)), H: '420' }) });
    execFileSync('python3', ['-c', `from PIL import Image; Image.open('${sheet}.png').convert('RGB').save('${sheet}', quality=80)`]); fs.unlinkSync(sheet + '.png'); out.shots = pick.map((x) => +((x[1] - tPress) / 1000).toFixed(2)); for (const [f] of shots) fs.unlinkSync(f); }
  if (process.env.STRIP) { await pg.screenshot({ path: path.join(OUT, `final_${C}_${TAG}.png`) }).catch(() => {}); out.castLast = cast.length ? +((Math.max(...cast.map((c) => c[0])) - +res[0]) / 1000).toFixed(2) : null; }
  if (cast.length) { await cdp.send('Page.stopScreencast').catch(() => {}); const t0 = res[0] ? +res[0] : tPress, tt = res[2] ? +res[2] : t0 + 3000, dir = path.join(OUT, `_strip_${C}_${TAG}`); fs.mkdirSync(dir, { recursive: true }); cast.sort((x, y) => x[0] - y[0]); if (process.env.STRIPALL) for (const c of cast) fs.mkdirSync(dir + '_all', { recursive: true }), fs.writeFileSync(path.join(dir + '_all', 'all_' + String(Math.round(c[0] - t0)).padStart(6, '0') + '.jpg'), Buffer.from(c[1], 'base64'));   /* STRIPALL=1：全部のコマを押してからの ms の名で残す（調べる用） */ const at = (t) => { let best = null; for (const c of cast) if (c[0] <= t + 1) best = c; else break; return best; };   /* 各刻みの時刻に画面に出ていたコマ */
    const rows = [], grid = []; for (let t = 0; t <= 2000; t += 100) grid.push(t0 + t); const g2 = []; for (let t = -1000; t <= 2000; t += 100) g2.push(Math.max(t0, tt + t)); const files = []; let i = 0;
    for (const t of grid.concat(g2)) { const c = at(t); const f = path.join(dir, String(i++).padStart(3, '0') + '.jpg'); if (c) fs.writeFileSync(f, Buffer.from(c[1], 'base64')); else fs.copyFileSync(files.length ? files[files.length - 1] : f, f); files.push(f); }
    const sheet = path.join(OUT, `strip_${C}_${TAG}.jpg`); execFileSync('python3', ['-c', `import sys\nfrom PIL import Image, ImageDraw\nfs=sys.argv[2:]; n1=${grid.length}; ims=[Image.open(f).convert('RGB') for f in fs]; w,h=ims[0].size; W=min(1600,max(n1,len(fs)-n1)*w); cols=W//w\nrows=[ims[:n1], ims[n1:]]; R=sum((len(r)+cols-1)//cols for r in rows); o=Image.new('RGB',(cols*w,R*(h+14)),(20,20,30)); d=ImageDraw.Draw(o); y=0\nlab=[[f'+{k*0.1:.1f}' for k in range(n1)],[f'touch{(k-10)*0.1:+.1f}' for k in range(len(fs)-n1)]]\nfor ri,r in enumerate(rows):\n  for k,im in enumerate(r):\n    x=(k%cols)*w; yy=y+(k//cols)*(h+14); o.paste(im,(x,yy+14)); d.text((x+2,yy+1),lab[ri][k],fill=(220,220,220))\n  y+=((len(r)+cols-1)//cols)*(h+14)\no.save(sys.argv[1],quality=82)`, sheet, ...files]); fs.rmSync(dir, { recursive: true, force: true }); out.strip = path.relative(SLICE2, sheet); out.castN = cast.length; }
  fs.writeFileSync(path.join(OUT, `tr_${C}_${TAG}.json`), JSON.stringify(out)); console.log(JSON.stringify(out)); await b.close(); })();
