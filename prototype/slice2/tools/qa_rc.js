// qa_rc.js（QA、発売候補の外回り、docs/154 §37）：遊びの外回りを人の指で通し、画とはみ出しを測る。
//   node tools/qa_rc.js            環境変数 KZ_SHELL=1・RC_SIZES（既定 "375x667,390x844,440x956"）・QA_OUT
//   1. 初回起動（保存なし）：ホーム → はじめる → 章の札 → 60 秒（bot human）
//   2. 設定：音・振動・光と揺れ・言語（英 → 日）を触り、画を撮る
//   3. 玉鋼の購入の入口（左上の玉鋼）：買う画面と、表示の頁（プライバシー・特商法・資金決済法）の口の href
//   4. 戦いの最中に背景へ回して戻す（visibilitychange）：止まる・音の文脈・時間・入力が戻る
//   5. 画面の大きさごとに、ホーム・設定・買う画面・一時停止で、画の外へはみ出す釦と字を数える
const H = require('./harness'), QL = require('./qa_lib'), path = require('path'), fs = require('fs');
const OUT = process.env.QA_OUT || path.join(H.SLICE2, 'shots', 'qa', 'rc'); fs.mkdirSync(OUT, { recursive: true });
const SH = process.env.KZ_SHELL === '1' ? 'shell' : 'plain';
const SIZES = (process.env.RC_SIZES || '375x667,390x844,440x956').split(',').map((s) => s.split('x').map(Number));
const res = { sh: SH, steps: {}, errs: [] };
const log = (k, v) => { res.steps[k] = v; console.log(k, JSON.stringify(v).slice(0, 700)); };
const G = (p) => (p.gameFrame ? p.gameFrame() : p);
const shot = (p, n) => (p.shellPage || p).screenshot({ path: path.join(OUT, `${SH}_${n}.png`) }).catch(() => {});
const tick = (p, n, draw = true) => G(p).evaluate(([n, d]) => { const L = window.__slice; if (!L || !L.tick) return; for (let i = 0; i < n; i++) { const S = L.R.combat.sim && L.R.combat.sim(); if (S && window.__god) S.p.P = 0; L.tick(1 / 60, d && i === n - 1); } }, [n, draw]).catch(() => {});
const wait = async (p, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { await tick(p, 6); await (p.shellPage || p).waitForTimeout(40); } };
// 字の要素で文字を含む物のうち、画の外へ出る物（左右 1px・上下 1px の余り）と、箱の中で字が切れる物（scrollWidth > clientWidth＋2、overflow が隠し）を数える
const OVER = () => { const W = innerWidth, Hh = innerHeight, out = [], cut = [];
  for (const e of document.querySelectorAll('button, a, .btn, [role=button], h1, h2, h3, p, span, b, small, label, .nm, .ttl')) {
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue; let hid = false; for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) { hid = true; break; } } if (hid) continue;
    const t = (e.innerText || '').trim(); if (!t || e.children.length > 3) continue; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    if (r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > Hh + 1) out.push(t.slice(0, 16) + ` @${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}`);
    if ((cs.overflow === 'hidden' || cs.textOverflow === 'ellipsis' || cs.whiteSpace === 'nowrap') && e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0) cut.push(t.slice(0, 16) + ` ${e.scrollWidth}>${e.clientWidth}`); }
  return { out: [...new Set(out)].slice(0, 12), cut: [...new Set(cut)].slice(0, 12) }; };
const tapText = async (p, sel, re) => { const f = G(p); const hit = await f.evaluate(([sel, re]) => { const rx = new RegExp(re); const b = [...document.querySelectorAll(sel)].find((x) => rx.test((x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ''))); if (!b) return null; const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, t: (b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 20) }; }, [sel, re]).catch(() => null);
  if (!hit) return null; const pg = p.shellPage || p; let ox = 0, oy = 0; if (p.shellPage) { const fr = await pg.evaluate(() => { const f = document.querySelector('iframe'); if (!f) return null; const r = f.getBoundingClientRect(); return { x: r.left, y: r.top }; }); if (fr) { ox = fr.x; oy = fr.y; } }
  await pg.mouse.click(hit.x + ox, hit.y + oy); return hit.t; };
(async () => {
  const b = await H.launch();
  // 1. 初回起動（保存なし）
  { const { p, errs } = await H.open(b, 390, 844, 1, 'q=low&seed=7', {}); await wait(p, 2500);
    const home = await G(p).evaluate(() => ({ kind: window.RIDE && window.RIDE.home && window.RIDE.home.kind && window.RIDE.home.kind(), ents: [...document.querySelectorAll('.kz-home button, .kz-home .ent')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 12), keys: Object.keys(localStorage).filter((k) => /^kazekiri\./.test(k)) })).catch((e) => ({ err: e.message }));
    await shot(p, 'first_home'); const t1 = await tapText(p, '.kz-home button, .kz-home .ent, .kz-home .primary', 'はじめる|ステージ1|つづき'); await wait(p, 2500); await shot(p, 'first_after_tap');
    const card = await tapText(p, '.kz-card, .kz-card button', '.'); await wait(p, 2500);
    await G(p).evaluate(() => { window.__god = true; window.RIDE.combat.bot(true, 'human'); }).catch(() => {});
    const t0 = Date.now(); let st = null; for (let k = 0; k < 60; k++) { await tick(p, 60, k % 10 === 9); if (k === 5 || k === 30 || k === 59) await shot(p, 'first_t' + k); }
    st = await G(p).evaluate(() => { const S = window.RIDE.combat.sim(); return { phase: window.RIDE.state.phase, stage: window.RIDE.stages && window.RIDE.stages.n, ei: S ? S.ei : -1, kills: S ? S.ei : 0 }; }).catch((e) => ({ err: e.message }));
    log('first_launch', { home, tapped: t1, card, after60: st, errs: errs.slice(0, 5), realSec: Math.round((Date.now() - t0) / 1000) }); res.errs.push(...errs);
    // 4. 背景へ回して戻す（戦いの最中）
    const vis = await G(p).evaluate(async () => { const L = window.__slice, R = window.RIDE, A = R.audio || R.sfx || {}; const ctx = (A.ctx || A.ac || (A.engine && A.engine.ctx)) || null;
      const set = (h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); };
      const b0 = { phase: R.state.phase, paused: !!R.state.paused, gt: R.combat.sim() ? R.combat.sim().gt : null, ctx: ctx ? ctx.state : 'none' };
      set(true); await new Promise((r) => setTimeout(r, 400)); for (let i = 0; i < 30; i++) L.tick(1 / 60, false); const hid = { paused: !!R.state.paused, gt: R.combat.sim() ? R.combat.sim().gt : null, ctx: ctx ? ctx.state : 'none', pauseUI: !!document.querySelector('.kz-pause') };
      set(false); await new Promise((r) => setTimeout(r, 400)); const back = { paused: !!R.state.paused, ctx: ctx ? ctx.state : 'none', pauseUI: !!document.querySelector('.kz-pause') };
      return { b0, hid, back }; }).catch((e) => ({ err: e.message }));
    await shot(p, 'vis_back'); const resumed = await tapText(p, '.kz-pause button', '再開|続ける|もどる|戻る'); await wait(p, 800);
    const after = await G(p).evaluate(() => { const S = window.RIDE.combat.sim(); return { paused: !!window.RIDE.state.paused, phase: window.RIDE.state.phase, gt: S ? S.gt : null }; }).catch(() => null);
    await tick(p, 60); const after2 = await G(p).evaluate(() => { const S = window.RIDE.combat.sim(); return { gt: S ? S.gt : null }; }).catch(() => null);
    log('visibility', { vis, resumed, after, after2, errs: errs.length }); await p.context().close(); }
  // 2・3・5. 画面の大きさごと：ホーム・設定（言語を英へ・日へ戻す）・買う画面・一時停止
  for (const [w, h] of SIZES) { const tag = `${w}x${h}`;
    const { p, errs } = await H.open(b, w, h, 1, 'q=low&seed=7', { init: QL.seed(QL.PROG({ cleared: { 1: 1, 2: 1, 3: 1 }, st: {} }), QL.META({ tama: 1000 })) }); await wait(p, 2500);
    const o = { home: await G(p).evaluate(OVER).catch((e) => e.message) }; await shot(p, tag + '_home');
    o.setTap = await tapText(p, '.kz-home button, .kz-home .ent', '設定'); await wait(p, 900); o.settings = await G(p).evaluate(OVER).catch((e) => e.message); await shot(p, tag + '_settings');
    o.setItems = await G(p).evaluate(() => [...document.querySelectorAll('.kz-set button, .kz-set .row, .kz-set label, [class*=set] button')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 30)).catch(() => null);
    if (w === 390) { o.en = await tapText(p, 'button, label, .opt', '^English$'); await (p.shellPage || p).waitForTimeout(3000); await H.waitReady ? 0 : 0; await (p.shellPage || p).waitForFunction('1', null, {}).catch(() => {}); await (p.shellPage || p).waitForTimeout(4000); await wait(p, 1500);
      o.homeEn = await G(p).evaluate(OVER).catch((e) => e.message); await shot(p, tag + '_home_en'); o.setEn = await tapText(p, '.kz-home button, .kz-home .ent', 'Settings'); await wait(p, 900); o.settingsEn = await G(p).evaluate(OVER).catch((e) => e.message); await shot(p, tag + '_settings_en');
      o.shopEnTap = await tapText(p, 'button', '^Close$|^Back$'); await wait(p, 600); await tapText(p, '.kz-home button.tama, .kz-home .tama', '.'); await wait(p, 1500); o.shopEn = await G(p).evaluate(OVER).catch((e) => e.message); await shot(p, tag + '_shop_en');
      o.linksEn = await G(p).evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.innerText.replace(/\s+/g, ' ').trim() + ' → ' + a.getAttribute('href')).filter((s) => /privacy|legal/.test(s)).slice(0, 8)).catch(() => null);
      await tapText(p, 'button', '^Close$|^Back$'); await wait(p, 600); await tapText(p, '.kz-home button, .kz-home .ent', 'Settings'); await wait(p, 900); o.ja = await tapText(p, 'button, label, .opt', '^日本語$'); await (p.shellPage || p).waitForTimeout(6000); await wait(p, 1500); }
    o.close = await tapText(p, 'button', '^閉じる$|^戻る$|^Close$|^Back$'); await wait(p, 900);
    o.shopTap = await tapText(p, '.kz-home button.tama, .kz-home .tama', '.'); await wait(p, 1500); o.shop = await G(p).evaluate(OVER).catch((e) => e.message); await shot(p, tag + '_shop');
    o.links = await G(p).evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.innerText.replace(/\s+/g, ' ').trim() + ' → ' + a.getAttribute('href')).filter((s) => /privacy|legal/.test(s)).slice(0, 8)).catch(() => null);
    o.close2 = await tapText(p, 'button', '^閉じる$|^戻る$'); await wait(p, 900);
    log('size_' + tag, Object.assign(o, { errs: errs.slice(0, 5) })); res.errs.push(...errs); await p.context().close(); }
  // 一時停止の画（戦いの最中）を大きさごとに
  for (const [w, h] of SIZES) { const tag = `${w}x${h}`; const { p, errs } = await H.open(b, w, h, 1, 'stage=1&autostart&bot=human&seed=7&q=low&noteach', {}); await wait(p, 2500); await tick(p, 240);
    const pz = await tapText(p, '[aria-label="一時停止"]', '一時停止'); await (p.shellPage || p).waitForTimeout(700); const ov = await G(p).evaluate(OVER).catch((e) => e.message); await shot(p, tag + '_pause');
    log('pause_' + tag, { pz, ov, errs: errs.slice(0, 5) }); res.errs.push(...errs); await p.context().close(); }
  fs.writeFileSync(path.join(OUT, `rc_${SH}.json`), JSON.stringify(res, null, 1)); console.log('errs', JSON.stringify(res.errs.slice(0, 10)));
  await b.close();
})();
