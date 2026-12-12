// 通し試験（docs/115）：修練（docs/118、js/dojo.js）。node tools/qa_dojo.js [秒=20] [技,技…（省略＝全部）]   環境変数 QA_OUT（結果の置き場）
//   1 ホーム → 入口「修練」→ 一覧に技が 8 つ（覚えていない技は鍵）→ 戻る
//   2 技ごとに ?stage=1&dojo=<技>&dm=watch と dm=try（dojo.js の urlDojo と同じく autostart=1。覚えていない技は一覧で開けないので skills=all）を開き、決めた秒だけ進める：例外 0・出来事が進む（見るは手本が技を出す）・描く回数 145／三角形 130k を越えない
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const SEC = +(process.argv[2] || 20), ONLY = process.argv[3] ? process.argv[3].split(',') : null, out = [];
const IDS = ['hajiki', 'ippaku', 'kiri', 'issen', 'mawari', 'kazenori', 'kuzushi', 'iaigiri'];
const log = (k, v) => { out.push(Object.assign({ k }, v)); console.log(k, JSON.stringify(v)); };
const step = async (k, f) => { try { await f(); } catch (e) { log(k, { ok: false, why: String(e.message || e).split('\n')[0].slice(0, 300) }); } };
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const KEY = 'kazekiri.progress.v1', SAVE = JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1, 3: 1, 4: 1 }, st: { 1: { tries: 1, clears: 1, maxSet: 11 }, 2: { tries: 1, clears: 1, maxSet: 11 }, 3: { tries: 1, clears: 1, maxSet: 11 }, 4: { tries: 1, clears: 1, maxSet: 11 } }, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 }, shown: { cut: 1 } });
const INIT = `(() => { try { if (!sessionStorage.getItem('qd.init')) { sessionStorage.setItem('qd.init', '1'); localStorage.clear(); localStorage.setItem('${KEY}', ${JSON.stringify(SAVE)}); localStorage.setItem('kazekiri.home.v1', '1'); } } catch (e) {} })();`;   // 一覧の段：ステージ 4 までクリアの保存（初めての保存ではホームが出ず章の札から＝入口が無い。docs/147）
(async () => { const b = await launch();
  if (!ONLY) await step('list', async () => {
    const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7', { init: INIT }); await tick(p, 8); await p.waitForTimeout(900);
    const entries = await p.evaluate(() => [...document.querySelectorAll('.kz-home button')].map((x) => (x.textContent.trim() || x.getAttribute('aria-label') || '').slice(0, 16)));
    const opened = await p.evaluate(() => { const b = [...document.querySelectorAll('.kz-home button')].find((x) => /修練|^技/.test(x.textContent.trim())); if (!b) return false; b.click(); return true; });
    if (!opened) throw new Error('ホームに「修練」の入口が無い（' + entries.join('・') + '）'); await p.waitForTimeout(800); await tick(p, 4);
    const list = await p.evaluate(() => { const s = document.querySelector('.kz-sheet:not(.out)'); return s ? { text: s.textContent.replace(/\s+/g, ' ').slice(0, 400), btns: [...s.querySelectorAll('button')].map((x) => x.textContent.trim()).filter(Boolean) } : null; });
    if (!list) throw new Error('修練の一覧が出ない');
    const names = ['弾き', '一拍', '斬り', '一閃', '回り斬り', '風乗り', /崩し[切斬]り/, /居合[切斬]り/].filter((n) => (typeof n === 'string' ? list.text.includes(n) : n.test(list.text)));
    const back = await p.evaluate(() => { const b = [...document.querySelectorAll('.kz-sheet:not(.out) button')].find((x) => /戻る/.test(x.textContent)); if (!b) return false; b.click(); return true; });
    await p.waitForTimeout(800); await tick(p, 4); const kind = await p.evaluate(() => window.RIDE.home.kind());
    log('list', { names: names.map(String), nNames: names.length, watchBtns: list.btns.filter((x) => x === '見る' || x === '見本').length, tryBtns: list.btns.filter((x) => x === '試す').length, back, kind, ok: names.length === 8 && back && kind === 'home' && !errs.length, errs: errs.length ? errs.slice(0, 6) : 0 });
    await p.context().close(); });
  for (const id of (ONLY || IDS)) for (const dm of ['watch', 'try']) await step(id + ':' + dm, async () => {
    const { p, errs } = await open(b, 390, 844, 1, `stage=1&dojo=${id}&dm=${dm}&autostart=1&seed=7&q=high&skills=all`);
    let lastEv = 0, evs = {}, calls = 0, tris = 0, over = 0, t = 0;
    while (t < SEC) { const r = await p.evaluate((lastEv) => { const L = window.__slice, C = L.R.combat, o = []; for (let i = 0; i < 8; i++) { L.tick(1 / 60, i === 7); const S = C.sim(); if (S) { if (S.events.length < lastEv) lastEv = 0; while (lastEv < S.events.length) { const e = S.events[lastEv++]; o.push(e.type + (e.type === 'swing' ? ':' + e.kind : '')); } } } return { o, lastEv, info: L.info, phase: L.R.state.phase }; }, lastEv);
      lastEv = r.lastEv; t += 8 / 60; for (const e of r.o) evs[e] = (evs[e] || 0) + 1; if (r.info) { calls = Math.max(calls, r.info.calls); tris = Math.max(tris, r.info.tris); if (r.info.calls > 145 || r.info.tris > 130000) over++; } }
    const ui = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent).map((x) => x.textContent.trim()).filter(Boolean); return { btns: b.slice(0, 8), phase: window.RIDE.state.phase }; });
    const nEv = Object.values(evs).reduce((a, x) => a + x, 0);
    log(id + ':' + dm, { evs, calls, tris, overFrames: over, ui, ok: !errs.length && !over && (dm === 'try' || nEv > 0), errs: errs.length ? errs.slice(0, 6) : 0 });
    await p.context().close(); });
  // 修練の場の中：戻る → その場の一覧 → 別の技の見本（読み直さない。docs/147 §4）
  if (!ONLY) await step('inplace', async () => {
    const { p, errs } = await open(b, 390, 844, 1, 'stage=1&dojo=hajiki&dm=try&autostart=1&seed=7&q=low&skills=all'); await tick(p, 30); await p.evaluate(() => { window.__qd = 1; });
    const tapq = (sel, txt) => p.evaluate(([sel, txt]) => { const b = [...document.querySelectorAll(sel)].find((x) => !txt || x.textContent.trim().includes(txt)); if (!b) return false; for (const t of ['pointerdown', 'pointerup']) b.dispatchEvent(new PointerEvent(t, { bubbles: true })); b.click(); return true; }, [sel, txt]);
    const back = await tapq('#kzDojo .dj-back'); await p.waitForTimeout(600); await tick(p, 4);
    const list = await p.evaluate(() => !!document.querySelector('.kz-sheet.kz-dojo:not(.out)'));
    await tapq('.kz-sheet .tile.t-kazenori'); const sw = await tapq('.kz-sheet .kz-bar button', '見本'); await p.waitForTimeout(600); await tick(p, 120);
    const r = await p.evaluate(() => ({ same: window.__qd === 1, nm: document.querySelector('#kzDojo .dj-nm').textContent, mode: window.RIDE.dojo.mode(), url: location.search, sheet: !!document.querySelector('.kz-sheet.kz-dojo:not(.out)') }));
    log('inplace', Object.assign({ back, list, sw }, r, { ok: back && list && sw && r.same && r.nm === '風乗り' && r.mode === 'watch' && !r.sheet && /dojo=kazenori/.test(r.url) && !errs.length, errs: errs.length ? errs.slice(0, 6) : 0 }));
    await p.context().close(); });
  fs.writeFileSync(path.join(process.env.QA_OUT || path.join(SLICE2, 'shots'), 'qa_dojo.json'), JSON.stringify(out, null, 1)); await b.close();
})();
