// qa_ui.js（docs/115 の通し試験）：ui_flow.js の写し。呼び名の変更（景を巡る→ステージ選択）に合わせ、ボタンは「どれかの名」で探し、
//   1 つの段が落ちても残りの段を続ける（落ちた段は ok:false と理由を出す）。最後に ホームの入口の一覧（新しい画面の入口が増えたかの目安）を出す。
//   node tools/qa_ui.js   → shots/ui/qa_ui.json
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const KEY = 'kazekiri.progress.v1';
const MID = JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1 }, st: { 1: { tries: 3, clears: 1, deaths: 2, maxSet: 11, bestSec: 201 }, 2: { tries: 2, clears: 1, deaths: 1, maxSet: 11, bestSec: 240 }, 3: { tries: 2, clears: 0, deaths: 2, maxSet: 7, bestSec: 0 } }, skills: { mawari: 1, kazenori: 1 }, shown: { cut: 1 }, ring: { best: 4, fights: 22, tries: 3, deaths: 3 } });
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const st = (p) => p.evaluate(() => { const R = window.RIDE, S = R.combat.sim && R.combat.sim(); return { kind: R.home.kind(), phase: R.state.phase, ei: S ? S.ei : -1, set: R.state.set, paused: !!R.state.paused, speedMul: +(R.speedMul || 0).toFixed(2) }; });
const click = async (p, sel, text) => { const names = Array.isArray(text) ? text : [text]; const ok = await p.evaluate(([sel, names]) => { const b = [...document.querySelectorAll(sel)].find((x) => !names[0] || names.includes(x.textContent.trim())); if (!b) return false; b.click(); return true; }, [sel, names]); if (!ok) throw new Error('ボタンが無い ' + sel + ' ' + names.join('|')); return true; };
const out = []; const log = (k, v) => { out.push(Object.assign({ k }, v)); console.log(k, JSON.stringify(v)); };
const ONLY = (process.env.QA_ONLY || '').split(',').filter(Boolean);   // QA_ONLY=pause で、その段だけ回す（重い時に繰り返す用）
const step = async (k, f) => { if (ONLY.length && !ONLY.includes(k)) return; try { await f(); } catch (e) { log(k, { ok: false, why: String(e.message || e).split('\n')[0].slice(0, 300) }); } };
(async () => {
  const b = await launch();
  const init = (store) => `(() => { if (window.name === 'kz-flow') return; window.name = 'kz-flow'; try { localStorage.clear(); sessionStorage.clear(); ${store ? `localStorage.setItem('${KEY}', ${JSON.stringify(store)});` : ''} } catch (e) {} window.__nav = []; })();`;
  // 1. 保存なし：ホーム → 「はじめる」→ 遊びが始まる
  await step('fresh_start', async () => { const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7', { init: init(null) }); await tick(p, 8); await p.waitForTimeout(900);
    // docs/125 §15 案 B：新しい保存はホームでなく章の札から。札に触れると 1 戦目へ（選ぶ物 0）
    const a = await st(p); const label = await p.evaluate(() => { const t = document.querySelector('.kz-card .ttl'); return t ? t.textContent : null; });
    await p.evaluate(() => { const c = document.querySelector('.kz-card'); if (c) c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); let c; for (let i = 0; i < 40; i++) { await p.waitForTimeout(150); await tick(p, 10); c = await st(p); if (c.phase !== 'title') break; }   // 札が退いて遊びが始まるまで（5 秒まで）
    log('fresh_start', { card: a, label, after: c, ok: a.kind === 'card' && c.phase !== 'title' && !errs.length, errs: errs.length ? errs : 0 }); await p.context().close(); });
  // 2. 途中の保存：ホームの「つづきから」＝ステージ 3 の区切り（半ば＝組 6）から、読み直さずに始まる
  await step('resume_cp', async () => { const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7', { init: init(MID) }); await tick(p, 8); await p.waitForTimeout(900);
    const label = await p.evaluate(() => document.querySelector('.kz-home .primary span').textContent); const url0 = p.url();
    await click(p, '.kz-home .primary'); let c; for (let i = 0; i < 40; i++) { await p.waitForTimeout(150); await tick(p, 10); c = await st(p); if (c.phase !== 'title') break; }   // ホームを閉じる動き（約 1.5 秒）を待つ。5 秒過ぎても title なら止まり
    log('resume_cp', { label, after: c, sameUrl: p.url() === url0, errs: errs.length ? errs : 0 }); await p.context().close(); });
  // 3. 景を巡る：未解放は押せない／同じ景の「主の前から」は読み直さずに始まる／別の景は ?stage=2&card=1 へ読み直す
  await step('select', async () => { const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7', { init: init(MID) }); await tick(p, 8); await p.waitForTimeout(800);
    await click(p, '.kz-home .subs button', ['ステージ選択', 'ステージ', '景を巡る']); await p.waitForTimeout(700);
    const rows = await p.evaluate(() => [...document.querySelectorAll('.kz-row, .kz-map .bd')].map((r) => (r.dataset.k ? r.dataset.k + ':' : '') + (r.disabled || r.classList.contains('lock') ? 'x' : 'o') + (r.classList.contains('clr') ? '済' : '') + (r.classList.contains('on') ? '＊' : '')).join(' '));   // P4：地図（.kz-map .bd）でも数える
    const cps = await p.evaluate(() => [...document.querySelectorAll('.kz-sel .cps button')].map((x) => x.textContent + (x.disabled ? '(x)' : '') + (x.classList.contains('on') ? '＊' : '')).join(' '));
    // 別の景（二）を選ぶ → 行き先
    await p.evaluate(() => { const m = document.querySelector('.kz-map .bd[data-k="2"]'); if (m) { m.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); m.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); m.click(); } else document.querySelectorAll('.kz-row')[1].click(); }); await p.waitForTimeout(600);   // P4：地図はステージ 2 の帯に触れる
    const nav = p.waitForEvent('framenavigated', { timeout: 8000 }).then((f) => f.url()).catch(() => null);
    await click(p, '.kz-bar .go'); const url = await nav;
    log('select', { rows, cps, navTo: url && url.replace(/^.*\?/, '?'), errs: errs.length ? errs : 0 });
    await p.context().close(); });
  // 4. 章の札（?stage=3&cp=5&card=1）：触れると「半ば」（組 6）から
  await step('card', async () => { const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7&stage=3&cp=5&card=1', { init: init(MID), touch: true }); await tick(p, 8); await p.waitForTimeout(900);
    const a = await st(p); await p.touchscreen.tap(195, 500); await p.waitForTimeout(300); let c; for (let i = 0; i < 40; i++) { await tick(p, 10); await p.waitForTimeout(150); c = await st(p); if (c.phase !== 'title') break; }   // 暗転の中の用意を待つ（5 秒まで。短い待ちでは機械の遅さで揺れた＝docs/125 §15）
    log('card', { before: a, after: c, errs: errs.length ? errs : 0 }); await p.context().close(); });
  // 5. 一時停止：二本の指で軽く触れる（CDP のタッチ）→ 幕 → つづける。一本指のはじきでは出ない。区切りからやり直す
  await step('pause', async () => { const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7&stage=3&autostart', { init: init(MID), touch: true }); await tick(p, 8); await tick(p, 240);
    const cdp = await p.context().newCDPSession(p);
    // 指の時刻（ms）を渡すと、その時刻で触れた・離れたことにする（CDP の timestamp）。渡さないと、前の指の処理が済んでから送るので、重い時は二本の指が実際に離れて着いたことになる（2026-12-11）
    let T0 = 0; const touch = async (type, pts, at) => cdp.send('Input.dispatchTouchEvent', Object.assign({ type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i + 1 })) }, at != null ? { timestamp: T0 + at / 1000 } : {}));
    // 一本指のはじき（上へ 60px）
    await touch('touchStart', [[195, 600]]); await touch('touchMove', [[195, 570]]); await touch('touchMove', [[195, 540]]); await touch('touchEnd', []); await tick(p, 4);
    const one = await st(p);
    // 二本指で軽く
    T0 = Date.now() / 1000; await touch('touchStart', [[150, 500]], 0); await touch('touchStart', [[150, 500], [250, 520]], 20); await p.waitForTimeout(80); await touch('touchEnd', [], 100); await tick(p, 4);   // 人の速さ：二本目は 20ms 後、0.1 秒で離す
    await p.waitForSelector('.kz-pause .primary', { timeout: 10000 }).catch(() => {});   // 決まった秒ではなく、止めた画面のボタンが出るまで待つ（上限 10 秒）。出なければ下の two に paused:false が残る
    const two = await st(p);
    // 二本指で動かす（誤爆しない）
    await click(p, '.kz-pause .primary'); await p.waitForTimeout(400); await tick(p, 4); const res = await st(p);
    T0 = Date.now() / 1000; await touch('touchStart', [[150, 500]], 0); await touch('touchStart', [[150, 500], [250, 520]], 20); await touch('touchMove', [[150, 440], [250, 460]], 60); await touch('touchEnd', [], 100); await tick(p, 4); await p.waitForTimeout(300);
    const swipe2 = await st(p);
    // 裏へ回る → 止まる
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); }); await tick(p, 2); await p.waitForTimeout(400);
    const hid = await st(p);
    // 区切りからやり直す
    const rlabel = await p.evaluate(() => { const b = document.querySelectorAll('.kz-pause .rows button')[0]; return b && b.textContent; });
    await click(p, '.kz-pause .rows button', rlabel); await p.waitForTimeout(300); for (let i = 0; i < 12; i++) { await tick(p, 10); await p.waitForTimeout(60); }
    log('pause', { oneFinger: one, twoFinger: two, resumed: res, twoFingerSwipe: swipe2, hidden: hid, restartLabel: rlabel, afterRestart: await st(p), errs: errs.length ? errs : 0 }); await p.context().close(); });
  // 6. 設定：音量の線を動かす → 保存・音の口が呼ばれる。画質「低」→ 保存、次の起動で ?q=low 相当
  await step('settings', async () => { const { p, errs } = await open(b, 390, 844, 1, 'seed=7', { init: init(MID) + "window.__vol=[];" }); await tick(p, 8); await p.waitForTimeout(800);
    await p.evaluate(() => { const A = window.RIDE.audio, f = A.setVolume; A.setVolume = function (...a) { window.__vol.push(a.map((x) => (typeof x === 'number' ? +x.toFixed(2) : x))); return f.apply(this, a); }; });
    await p.evaluate(() => { const b = document.querySelector('.kz-home button[aria-label="設定"]') || [...document.querySelectorAll('.kz-home .subs button')].find((x) => x.textContent.trim() === '設定'); if (!b) throw new Error('設定の入口が無い'); b.click(); }); await p.waitForTimeout(700);
    const box = await p.evaluate(() => { const r = document.querySelector('.kz-sl').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
    await p.mouse.move(box[0] + box[2] * 0.8, box[1] + box[3] / 2); await p.mouse.down(); await p.mouse.move(box[0] + box[2] * 0.25, box[1] + box[3] / 2, { steps: 5 }); await p.mouse.up();
    await click(p, '.kz-seg button', '低'); await p.waitForTimeout(200);
    const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('kazekiri.settings.v1')));
    const q = await p.evaluate(() => window.__slice.Q && window.__slice.Q.name); const vol = await p.evaluate(() => window.__vol);
    await p.goto(p.url()); await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 200000 });
    const q2 = await p.evaluate(() => ({ q: window.RIDE.query.get('q'), level: window.__slice.Q.name }));
    log('settings', { vol, saved, qLive: q, qNextBoot: q2, errs: errs.length ? errs : 0 }); await p.context().close(); });
    await step('home_entries', async () => { const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7', { init: init(MID) }); await tick(p, 8); await p.waitForTimeout(800);
    const entries = await p.evaluate(() => [...document.querySelectorAll('.kz-home button')].map((x) => (x.textContent.trim() || x.getAttribute('aria-label') || '').slice(0, 20) + (x.disabled || x.classList.contains('lock') ? '(x)' : '')));
    // タイトル（ホーム）のコマも予算の対象（描く回数 145・三角形 130k）：10 秒ぶん毎コマ描いて最大を取る
    const title = await p.evaluate(() => { const L = window.__slice; let calls = 0, tris = 0; for (let i = 0; i < 600; i++) { L.tick(1 / 60, true); if (L.info) { calls = Math.max(calls, L.info.calls); tris = Math.max(tris, L.info.tris); } } return { calls, tris, phase: window.RIDE.state.phase }; });
    log('home_entries', { entries, title, titleOver: title.calls > 145 || title.tris > 130000, errs: errs.length ? errs : 0 }); await p.context().close(); });
  fs.writeFileSync(path.join(process.env.QA_OUT || path.join(SLICE2, 'shots/ui'), 'qa_ui.json'), JSON.stringify(out, null, 1)); await b.close();
})();
