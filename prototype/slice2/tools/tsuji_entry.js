// 飆の入り口の確かめ（docs/150 §18.13、統括 2026-12-13）：?ready・?dev 無しの普通の入り方で、保存の段ごとに
//   (a) ステージ 3 クリア前：ホームの一覧に飆の枠が開いていない・?stage=1&tsuji=1 を直に開いても飆にならない
//   (b) 全部クリア後：ホームの主の釦 → 飆に入る（R.end.on、入る時の一枚）。一覧の枠の名・最深の辻・aria-label
//   (c) 画面に「エンドレス」の文字が無い（document.body の innerText と全部の aria-label・title・alt。ホーム・一覧・飆の中）
//   KZ_SHELL=0|1 node tools/tsuji_entry.js → shots/tsuji/entry_<plain|shell>_*.png・entry_<plain|shell>.json。FAIL があれば終了の値 1
const Q = require('./qa_lib'), path = require('path'), fs = require('fs');
const SHELL = process.env.KZ_SHELL === '1', TAG = SHELL ? 'shell' : 'plain', OUT = path.join(__dirname, '..', 'shots', 'tsuji');
fs.mkdirSync(OUT, { recursive: true });
const TSUJI_REC = `try { if (window.top === window) localStorage.setItem('kazekiri.tsuji.v1', JSON.stringify({ v: 1, best: 4, tries: 3, seen: {}, combos: {} })); } catch (e) {}`;
// 画面の文字（innerText・aria-label・title・alt）に「エンドレス」が無いか。全部の遊びの文書（殻の時は iframe も）
const endless = async (p) => { const out = []; for (const f of Q.games(p).concat(p.shellPage ? [p.shellPage.mainFrame()] : [])) { const r = await f.evaluate(() => { const t = [document.body ? document.body.innerText : ''];
  for (const e of document.querySelectorAll('[aria-label],[title],[alt]')) t.push(e.getAttribute('aria-label') || '', e.getAttribute('title') || '', e.getAttribute('alt') || ''); return t.join('\n'); }).catch(() => ''); if (/エンドレス/.test(r)) out.push(r.split('\n').filter((x) => /エンドレス/.test(x)).slice(0, 3).join(' / ')); } return out; };
const endOn = async (p) => { for (const f of Q.games(p)) { const r = await f.evaluate(() => { const R = window.RIDE; return { on: !!(R && R.end && R.end.on), world: !!(R && R.tsuji && R.tsuji.on), url: location.search, intro: !!document.querySelector('.kz-tsuji-name, .kz-end-name') }; }).catch(() => null); if (r) return r; } return null; };
(async () => { const b = await Q.launch(), log = { shell: SHELL }, fail = [];
  { // (a) ステージ 1・2 だけクリア：飆は閉じている
    const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(Q.PROG({ cleared: { 1: 1, 2: 1 }, st: {} }), Q.META()) + '\n' + TSUJI_REC }); const p = r.p; await Q.wait(p, 2500);
    await Q.tapSel(r, '.kz-home .ent', 'ステージ', { must: false }); await Q.wait(p, 1500); await Q.shot(p, OUT, `entry_${TAG}_locked_list`);
    log.locked = await (p.shellPage || p).evaluate(() => { const d = [...document.querySelectorAll('.bd.endl')].concat(...[...document.querySelectorAll('iframe')].map((f) => { try { return [...f.contentDocument.querySelectorAll('.bd.endl')]; } catch (e) { return []; } })); return d.map((e) => ({ lock: e.classList.contains('lock'), role: e.getAttribute('role'), text: e.innerText.trim() })); });
    if (log.locked.some((x) => !x.lock)) fail.push('locked: 飆の枠が開いている'); await r.p.close(); }
  { // (a') 閉じている保存で ?stage=1&tsuji=1 を直に開く（dev 無し）
    const r = await Q.openQA(b, 'q=low&seed=7&stage=1&tsuji=1&tworld=1', { init: Q.seed(Q.PROG({ cleared: { 1: 1, 2: 1 }, st: {} }), Q.META()) }); const p = r.p; await Q.wait(p, 3000);
    log.lockedUrl = await endOn(p); log.lockedUrl.ringOpen = await Q.games(p)[0].evaluate(() => !!(window.RIDE.stages && window.RIDE.stages.ringOpen())).catch(() => null);
    // 測りの道具（qa_lib・harness）は必ず ?manual を付ける＝end.js の開発者扱い（条件なし）。なので、ここでは「保存が閉じている（ringOpen＝false）」だけを確かめ、入れた事は記録だけ（dev 無しの実機の門は end.js の 1 行：DEV か ringOpen）
    if (log.lockedUrl.ringOpen !== false) fail.push('locked url: ringOpen が false でない'); await r.p.close(); }
  { // (b) 全部クリア＋飆の最深 4：ホーム → 一覧の枠 → 主の釦で飆へ
    const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 } }), Q.META()) + '\n' + TSUJI_REC }); const p = r.p; await Q.wait(p, 2500);
    await Q.shot(p, OUT, `entry_${TAG}_home`); log.homeEndless = await endless(p);
    log.homeText = await (p.shellPage || p).evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 200)).catch(() => '');
    await Q.tapSel(r, '.kz-home .ent', 'ステージ', { must: false }); await Q.wait(p, 1500); await Q.shot(p, OUT, `entry_${TAG}_list`); log.listEndless = await endless(p);
    const tile = async () => { for (const f of Q.games(p).concat(p.shellPage ? [p.shellPage.mainFrame()] : [])) { const t = await f.evaluate(() => { const e = document.querySelector('.bd.endl'); return e ? { text: e.innerText.replace(/\s+/g, ' ').trim(), aria: e.getAttribute('aria-label'), lock: e.classList.contains('lock') } : null; }).catch(() => null); if (t) return t; } return null; };
    log.tile = await tile(); if (!log.tile || log.tile.lock || !/飆/.test(log.tile.text) || !/辻 ?4/.test(log.tile.text)) fail.push('tile: ' + JSON.stringify(log.tile));
    await Q.tapSel(r, '.bd.endl', null, { must: false }); await Q.wait(p, 1200); await Q.shot(p, OUT, `entry_${TAG}_pick`); log.pickEndless = await endless(p);
    await Q.tapSel(r, '.kz-map .go, .kz-home .go, button', '飆へ', { must: false }); await Q.tapSel(r, 'button', 'はじめる', { must: false });
    for (let i = 0; i < 60; i++) { await Q.wait(p, 500); const e = await endOn(p); if (e && e.on) break; }
    if (p.shellPage) for (let i = 0; i < 160; i++) { if (!(await p.shellPage.evaluate(() => !!(window.KZShell && window.KZShell.busy)).catch(() => false))) break; await Q.wait(p, 250); }   // 殻の入れ替えが終わるまで
    const cardTxt = async () => { for (const f of Q.games(p)) { const t = await f.evaluate(() => { const c = document.querySelector('.kz-card'); return c ? c.innerText.replace(/\s+/g, ' ').trim() : null; }).catch(() => null); if (t != null) return t; } return null; };
    let tapped = false; for (let i = 0; i < 8; i++) { await Q.wait(p, 1500); await Q.shot(p, OUT, `entry_${TAG}_in${i}`); const ct = await cardTxt(); if (ct != null && !tapped) { log.card = ct; await Q.wait(p, 800); await Q.tapSel(r, '.kz-card', null, { must: false }); tapped = true; } }   // 章の札（飆）を読んで、触れて始める
    log.in = await endOn(p); log.inEndless = await endless(p); log.playing = await Q.games(p)[0].evaluate(() => window.RIDE.state.phase).catch(() => null);
    if (!log.card || !/飆/.test(log.card)) fail.push('card: ' + log.card);
    if (!log.in || !log.in.on) fail.push('in: 飆に入らなかった ' + JSON.stringify(log.in));
    await r.p.close(); }
  for (const k of ['homeEndless', 'listEndless', 'pickEndless', 'inEndless']) if (log[k] && log[k].length) fail.push(k + ': ' + log[k].join(' | '));
  log.fail = fail; fs.writeFileSync(path.join(OUT, `entry_${TAG}.json`), JSON.stringify(log, null, 1)); console.log(JSON.stringify(log, null, 1)); console.log(fail.length ? 'FAIL ' + fail.length : 'PASS');
  await b.close(); process.exit(fail.length ? 1 : 0); })();
