// qa_sweep.js（QA、docs/149）：人の遊び方で全部の道を通し、コマを撮って測る。見るのは人（撮った画）。測りは手掛かり。
//   node tools/qa_sweep.js [段,段…]     段：stages boss lose home dojo forge shop hide mean（省けば全部）
//   KZ_SHELL=1 で殻を通す。出力：$QA_OUT（既定 shots/qa/<shell|plain>/）に画と sweep.json
const Q = require('./qa_lib'), path = require('path'), fs = require('fs');
const SHELL = process.env.KZ_SHELL === '1';
const OUT = process.env.QA_OUT || path.join(Q.SLICE2, 'shots', 'qa', SHELL ? 'shell' : 'plain'); fs.mkdirSync(OUT, { recursive: true });
const ONLY = (process.argv[2] || '').split(',').filter(Boolean);
const STAGES = (process.env.QA_STAGES || '1,2,3,4,5,6,7,ring').split(',');
const res = {}; const log = (k, v) => { res[k] = v; console.log(k, JSON.stringify(v).slice(0, 1500)); };
const ALL = Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 } });
const btns = (p) => p.evaluate(() => [...document.querySelectorAll('button, [role=button]')].filter((b) => { const r = b.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0 && getComputedStyle(b).visibility !== 'hidden')) return false; for (let e = b; e; e = e.parentElement) if (+getComputedStyle(e).opacity < 0.05 || getComputedStyle(e).display === 'none') return false; return true; }).map((b) => (b.textContent.trim() || b.getAttribute('aria-label') || b.className).slice(0, 14)));
// 遊びを bot で進め、0.5 秒ごとに主人公を測る。shotAt（ゲーム秒）で撮る
async function play(r, tag, sec, o = {}) { const p = r.p, samples = [];
  await p.evaluate((god) => { const R = window.RIDE; R.combat.bot(true, 'human'); if (god && R.dev) R.dev.god = true; }, !!o.god);
  for (let t = 0; t < sec * 2; t++) { await Q.tick(p, 30, false);
    if (o.god) await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) { S.p.P = 0; if (S.dev) S.dev.god = true; } });
    const h = await Q.heroProbe(p), u = await Q.uiProbe(p); samples.push({ t: t / 2, mode: u.mode, ph: u.phase, ei: u.ei, fy: h && h.foot[1], fx: h && h.foot[0], hy: h && h.head[1], body: h && h.body, hPx: h && h.hPx, camY: h && h.camY });
    if ((o.shotAt || []).includes(t / 2)) await Q.shot(p, OUT, tag + '_' + String(t / 2).replace('.', 'p'));
    if (o.until && o.until(u)) break; }
  return samples; }
const band = (s, k) => { const v = s.map((x) => x[k]).filter((x) => x != null).sort((a, b) => a - b); if (!v.length) return null; const q = (f) => +v[Math.min(v.length - 1, Math.floor(v.length * f))].toFixed(3); return { p10: q(0.1), p50: q(0.5), p90: q(0.9), min: v[0], max: v[v.length - 1] }; };
let B = null;
const step = async (k, f) => { if (ONLY.length && !ONLY.some((o) => k === o || k.startsWith(o + ':'))) return; const t0 = Date.now(); try { await f(); } catch (e) { log(k + ':fail', { why: String(e.message || e).split('\n').slice(0, 2).join(' ').slice(0, 400) }); for (const c of B.contexts()) await Promise.race([c.close().catch(() => {}), new Promise((r) => setTimeout(r, 10000))]); } console.log('  (' + ((Date.now() - t0) / 1000).toFixed(0) + 's)'); };
(async () => {
  const b = B = await Q.launch();
  // ── 各ステージ：章の札に触れて入り、道中を 24 秒（bot）。足と頭の画面の帯、体の向き、二重の層、はみ出し ──
  for (const n of STAGES) await step('stages:' + n, async () => {
    const q = (n === 'ring' ? 'ring=1' : 'stage=' + n) + '&card=1&seed=7&q=low&ready=all';
    const r = await Q.openQA(b, q, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 900);
    const card = await Q.uiProbe(p); await Q.shot(p, OUT, 'st' + n + '_card');
    await Q.tap(r, 195, 520); let u; for (let i = 0; i < 40; i++) { await Q.wait(p, 150); u = await Q.uiProbe(p); if (u.phase !== 'title') break; }
    const s = await play(r, 'st' + n, 24, { shotAt: [2, 9, 17, 23.5], god: true });
    const sfx = await Q.sfxTake(p);
    const ride = s.filter((x) => /ride|arrive|stalk|approach/.test(x.mode || '')), all = s;
    log('stages:' + n, { card: card.kind, after: u.phase, foot: band(all, 'fy'), footRide: band(ride, 'fy'), head: band(all, 'hy'), hPx: band(all, 'hPx'), body: band(all, 'body'), camY: band(all, 'camY'), front: all.filter((x) => x.body > 135).length + '/' + all.length, offscreen: all.filter((x) => x.fy > 0.98 || x.fy < 0.02 || x.fx < 0 || x.fx > 1).length, sfx: sfx && { n: sfx.n, dbl: sfx.dbl.slice(0, 10) }, dup: (await Q.uiProbe(p)).dup, over: (await Q.uiProbe(p)).over, errs: r.errs.slice(0, 5), modes: [...new Set(s.map((x) => x.mode))].join(' '), tl: s.map((x) => [x.t, x.mode, x.fy, x.body, x.hPx, x.camY]) });
    await p.context().close(); });
  // ── ボス：?set=boss から、勝つまで（無敵）。クリアの画 → 触れる → 次 ──
  for (const n of STAGES.filter((x) => x !== 'ring')) await step('boss:' + n, async () => {
    const r = await Q.openQA(b, 'stage=' + n + '&set=boss&seed=7&q=low&ready=all&god=1', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 600);
    const s = await play(r, 'bs' + n, 150, { god: true, shotAt: [3, 12], until: (u) => u.phase === 'clear' || u.phase === 'over' || /victory/.test(u.mode || '') });
    const last = s[s.length - 1]; await Q.wait(p, 2500); await Q.shot(p, OUT, 'bs' + n + '_end');
    const u1 = await Q.uiProbe(p), b1 = await btns(p), save = await Q.saveSnap(p);
    await Q.wait(p, 3500); await Q.shot(p, OUT, 'bs' + n + '_res');
    const u2 = await Q.uiProbe(p), b2 = await btns(p);
    log('boss:' + n, { secs: last.t, end: last.mode + '/' + last.ph, foot: band(s, 'fy'), body: band(s, 'body'), front: s.filter((x) => x.body > 135).length + '/' + s.length, u1: { ph: u1.phase, layers: u1.layers, dup: u1.dup, over: u1.over }, b1, u2: { ph: u2.phase, layers: u2.layers, over: u2.over }, b2, tama: save.tama, loads: await Q.loads(r), tl: s.map((x) => [x.t, x.mode, x.fy, x.body, x.hPx, x.camY]), errs: r.errs.slice(0, 5), sfx: await Q.sfxTake(p).then((x) => x && { n: x.n, dbl: x.dbl.slice(0, 10) }) });
    await p.context().close(); });
  // ── ホーム → 設定・主人公・ステージ選択 → 別のステージへ（読み直し／殻の入れ替えの数）──
  await step('home', async () => {
    const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1500); await Q.shot(p, OUT, 'h_home');
    const h0 = await Q.uiProbe(p), hb = await btns(p), sv0 = await Q.saveSnap(p);
    await Q.tapSel(r, '.kz-home button', '設定'); await Q.wait(p, 900); await Q.shot(p, OUT, 'h_cfg'); const cfg = { u: await Q.uiProbe(p), b: await btns(p) };
    await Q.tapSel(r, '.kz button', ['閉じる', '戻る']); await Q.wait(p, 700);
    let hero = null; if ((await btns(p)).some((x) => /主人公|Lv/.test(x))) { await Q.tapSel(r, '.kz-home button', ['主人公', 'Lv ' + sv0.lv + '。主人公'], { must: false }); await Q.wait(p, 1500); await Q.shot(p, OUT, 'h_hero'); hero = { u: await Q.uiProbe(p), b: await btns(p) }; await Q.tapSel(r, '.kz button', '戻る', { must: false }); await Q.wait(p, 900); }
    const back1 = await Q.uiProbe(p);
    await Q.tapSel(r, '.kz-home .ent', 'ステージ'); await Q.wait(p, 1200); await Q.shot(p, OUT, 'h_map'); const map = { u: await Q.uiProbe(p), b: await btns(p) };
    // 戻るを連打（意地悪）
    for (let i = 0; i < 3; i++) await Q.tapSel(r, '.kz button', '戻る', { must: false, dur: 30 }); await Q.wait(p, 900); const mash = await Q.uiProbe(p); await Q.shot(p, OUT, 'h_mash');
    await Q.tapSel(r, '.kz-home .ent', 'ステージ'); await Q.wait(p, 1200);
    await p.evaluate(() => { const m = document.querySelector('.kz-map .bd[data-k="3"]'); if (m) m.scrollIntoView({ block: 'center' }); }); await Q.wait(p, 300);
    await Q.tapSel(r, '.kz-map .bd[data-k="3"] .nm, .kz-map .bd[data-k="3"]', null); await Q.wait(p, 700); await Q.shot(p, OUT, 'h_map3');
    const l0 = await Q.loads(r); const go2 = await Q.tapSel(r, '.kz-bar .go, .kz-map .go', null); await Q.tapSel(r, '.kz-bar .go, .kz-map .go', null, { must: false, dur: 20 });   // 二度押し
    await Q.wait(p, 2500); const rd = await Q.waitReady(p); await Q.wait(p, 1500); await Q.shot(p, OUT, 'h_card3');
    const c3 = await Q.uiProbe(p);
    log('home', { h0: { kind: h0.kind, layers: h0.layers, over: h0.over }, hb, cfg: { kind: cfg.u.kind, layers: cfg.u.layers, over: cfg.u.over, b: cfg.b }, hero: hero && { kind: hero.u.kind, over: hero.u.over, b: hero.b }, back1: back1.kind + '/' + back1.layers, map: { kind: map.u.kind, layers: map.u.layers, over: map.u.over, b: map.b.slice(0, 12) }, mash: mash.kind + '/' + mash.layers.join(','), go2, loads: (await Q.loads(r)) - l0, ready: rd, card3: { kind: c3.kind, url: c3.url, layers: c3.layers }, errs: r.errs.slice(0, 5), sfx: await Q.sfxTake(p) });
    await p.context().close(); });
  // ── 負け → 結果 → やり直し（二度押し）→ ホームへ ──
  await step('lose', async () => {
    const r = await Q.openQA(b, 'stage=2&card=1&seed=7&q=low', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 900); await Q.tap(r, 195, 520); await Q.wait(p, 1500);
    await p.evaluate(() => { const C = window.RIDE.combat; C.bot(true, 'human'); }); await Q.tick(p, 600, false);
    await p.evaluate(() => { const C = window.RIDE.combat; C.CFG.K.dmg = 400; C.bot(true, 'runner'); });
    let u; for (let i = 0; i < 80; i++) { await Q.tick(p, 15, false); u = await Q.uiProbe(p); if (u.mode === 'defeat') break; }
    await p.evaluate(() => { const C = window.RIDE.combat; C.bot(false); C.CFG.K.dmg = 1; }); const atLose = u; await Q.wait(p, 1200); await Q.shot(p, OUT, 'l_down');
    const vis = () => p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /もう一度/.test(x.textContent)); if (!b) return null; let op = 1; for (let e = b; e; e = e.parentElement) op *= +getComputedStyle(e).opacity; const r = b.getBoundingClientRect(); return r.height > 0 ? { op, x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; });
    let v = null; for (let i = 0; i < 60; i++) { await Q.wait(p, 250); v = await vis(); if (v && v.op > 0.95) break; }
    await Q.shot(p, OUT, 'l_res'); const res1 = { u: await Q.uiProbe(p), b: await btns(p), lose: await p.evaluate(() => window.RIDE.home.loseState && window.RIDE.home.loseState()) };
    const sv = await Q.saveSnap(p);
    // やり直し：釦を二度押し（意地悪）。6 秒の間の段を記録
    const l0 = await Q.loads(r); if (v) { await Q.tap(r, v.x, v.y); await Q.tap(r, v.x, v.y, 20); }
    const tl = []; for (let i = 0; i < 24; i++) { await Q.wait(p, 250); const u = await Q.uiProbe(p); tl.push(u.phase + '/' + u.mode + '/' + u.ei + '/' + u.layers.join('+')); if (i === 10) await Q.shot(p, OUT, 'l_retry'); }
    const after = { u: await Q.uiProbe(p), b: await btns(p) };
    log('lose', { atLose: atLose.mode + ' ei' + atLose.ei, res1: { ph: res1.u.phase, kind: res1.u.kind, layers: res1.u.layers, over: res1.u.over, b: res1.b, lose: res1.lose }, deaths: sv.prog && sv.prog.st && sv.prog.st[2], after: { ph: after.u.phase, kind: after.u.kind, mode: after.u.mode, ei: after.u.ei, layers: after.u.layers, b: after.b }, tl: tl.filter((x, i) => i === 0 || tl[i - 1] !== x), loads: (await Q.loads(r)) - l0, errs: r.errs.slice(0, 5), sfx: await Q.sfxTake(p) });
    await p.context().close(); });
  // ── 修練：一覧 → 試す → 木人を倒す（主人公の向き）→ 戻る（読み直しの数）→ 見本 ──
  await step('dojo', async () => {
    const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1500);
    await Q.tapSel(r, '.kz-home .ent', ['技', '修練']); await Q.wait(p, 1200); await Q.shot(p, OUT, 'd_list'); const list = { u: await Q.uiProbe(p), b: await btns(p) };
    await Q.tapSel(r, '.kz-dojo .tile', '切る', { must: false }); await Q.wait(p, 400);
    const l0 = await Q.loads(r); await Q.tapSel(r, '.kz-dojo .go', null); await Q.wait(p, 2500); const rd = await Q.waitReady(p); await Q.wait(p, 2000); await Q.shot(p, OUT, 'd_try');
    const t0 = { u: await Q.uiProbe(p), h: await Q.heroProbe(p), loads: (await Q.loads(r)) - l0 };
    await p.evaluate(() => window.RIDE.combat.bot(true, 'human')); const face = []; let shotN = 0;
    for (let i = 0; i < 90; i++) { await Q.tick(p, 20, false); const u = await Q.uiProbe(p), h = await Q.heroProbe(p); face.push([i, u.mode, h && h.body, h && h.foot[1]]); if (/falling/.test(u.mode) && shotN < 3 && h && h.body > 120) await Q.shot(p, OUT, 'd_face' + shotN++); }
    await p.evaluate(() => window.RIDE.combat.bot(false));
    const l1 = await Q.loads(r); await Q.tapSel(r, '#kzDojo .dj-back', null); await Q.wait(p, 2500); const rd2 = await Q.waitReady(p); await Q.wait(p, 2500); await Q.shot(p, OUT, 'd_back');
    const back = { u: await Q.uiProbe(p), loads: (await Q.loads(r)) - l1 };
    log('dojo', { list: { kind: list.u.kind, over: list.u.over, b: list.b }, ready: rd, try: { url: t0.u.url, layers: t0.u.layers, foot: t0.h && t0.h.foot, body: t0.h && t0.h.body, loads: t0.loads }, fall: face.filter((x) => /falling|victory/.test(x[1])).map((x) => x[2]), faceAll: face, back: { kind: back.u.kind, layers: back.u.layers, url: back.u.url, loads: back.loads, ready: rd2 }, errs: r.errs.slice(0, 5) });
    await p.context().close(); });
  // ── 鍛冶：1 回・10 連、玉鋼の減り、持ち物の増え、重ね・研ぎ、読み直しで残るか。刀の一覧・装備 ──
  await step('forge', async () => {
    const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(ALL, Q.META({ tama: 5000 })) }); const p = r.p; await Q.wait(p, 1500);
    const s0 = await Q.saveSnap(p); const rule = await p.evaluate(() => ({ one: window.RIDE.forge.RULE.one, ten: window.RIDE.forge.RULE.ten }));
    await Q.tapSel(r, '.kz-home .ent', '鍛冶場'); await Q.wait(p, 1500); await Q.shot(p, OUT, 'f_forge'); const fg = { u: await Q.uiProbe(p), b: await btns(p) };
    await Q.tapSel(r, '.kz button.hit', ['1回打つ', '一振り打つ'], { must: false }); await Q.tapSel(r, '.kz button.hit', ['1回打つ', '一振り打つ'], { must: false, dur: 20 });   // 二度押し
    await Q.wait(p, 2500); await Q.shot(p, OUT, 'f_show1'); const sh1 = { u: await Q.uiProbe(p), b: await btns(p) };
    for (let i = 0; i < 12; i++) { await Q.tap(r, 195, 420, 30); await Q.wait(p, 500); } await Q.shot(p, OUT, 'f_res1'); const re1 = { u: await Q.uiProbe(p), b: await btns(p) };
    const s1 = await Q.saveSnap(p);
    await Q.tapSel(r, 'button', ['戻る', '閉じる'], { must: false }); await Q.wait(p, 1200); await Q.shot(p, OUT, 'f_back1');
    await Q.tapSel(r, '.kz button.hit', ['10連で打つ', '十振り打つ'], { must: false }); await Q.wait(p, 3000); await Q.shot(p, OUT, 'f_show10');
    for (let i = 0; i < 30; i++) { await Q.tap(r, 195, 420, 30); await Q.wait(p, 400); } await Q.shot(p, OUT, 'f_res10'); const re10 = { u: await Q.uiProbe(p), b: await btns(p) };
    const s2 = await Q.saveSnap(p);
    await Q.tapSel(r, 'button', ['戻る', '閉じる'], { must: false }); await Q.wait(p, 1200); await Q.tapSel(r, 'button', ['戻る'], { must: false }); await Q.wait(p, 1200); await Q.shot(p, OUT, 'f_back2');
    // 刀の一覧 → 詳細 → 装備
    const sw = { u0: await Q.uiProbe(p) }; await Q.tapSel(r, '.kz-home .ent', '刀', { must: false }); await Q.wait(p, 1500); await Q.shot(p, OUT, 'f_swords'); sw.u = await Q.uiProbe(p); sw.b = await btns(p);
    const pickId = await p.evaluate(() => { const W = window.RIDE.swords, o = W.owned().filter((x) => x.id !== W.eqId()).sort((a, b) => b.tier - a.tier)[0]; return o && o.id; });
    if (pickId) { await p.evaluate((id) => window.RIDE.forge.openDetail(id), pickId); await Q.wait(p, 1200); await Q.shot(p, OUT, 'f_detail'); sw.db = await btns(p); await Q.tapSel(r, 'button', ['装備する', '装備'], { must: false }); await Q.wait(p, 800); sw.eqAfter = await p.evaluate(() => window.RIDE.swords.eqId()); await Q.shot(p, OUT, 'f_equip'); }
    // 読み直して残るか
    await (p.shellPage || p).reload(); await Q.waitReady(p); await Q.wait(p, 1200); const s3 = await Q.saveSnap(p);
    const dOwn = (a, b) => { const m = (x) => Object.fromEntries((x.sw.own || []).map((s) => s.split(':'))); const A = m(a), B = m(b); let n = 0; for (const k of Object.keys(B)) n += (+B[k].split('/')[0]) - (+((A[k] || '0/0').split('/')[0])); return n; };
    log('forge', { rule, tama: [s0.tama, s1.tama, s2.tama, s3.tama], spent1: s0.tama - s1.tama, spent10: s1.tama - s2.tama, got1: dOwn(s0, s1), got10: dOwn(s1, s2), own: s2.sw.own.length, keptAfterReload: JSON.stringify(s2.sw.own) === JSON.stringify(s3.sw.own) && s2.tama === s3.tama && s3.sw.eq === (sw.eqAfter || s2.sw.eq),   /* 装備は読み直しの前に替えたので、替えた後と比べる */ eq: [s0.sw.eq, pickId, sw.eqAfter, s3.sw.eq], fg: { kind: fg.u.kind, over: fg.u.over, b: fg.b }, sh1: { kind: sh1.u.kind, layers: sh1.u.layers, b: sh1.b }, re1: { kind: re1.u.kind, layers: re1.u.layers, dup: re1.u.dup, b: re1.b }, re10: { kind: re10.u.kind, layers: re10.u.layers, dup: re10.u.dup, b: re10.b }, swords: { kind: sw.u.kind, over: sw.u.over, b: (sw.b || []).slice(0, 10), db: sw.db }, errs: r.errs.slice(0, 5), sfx: await Q.sfxTake(p) });
    await p.context().close(); });
  // ── 店：玉鋼に触れる → 買う画面 → 試しの購入 → 数の増え ──
  await step('shop', async () => {
    const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1500); const s0 = await Q.saveSnap(p);
    await Q.tapSel(r, '.kz-home button.tama', null); await Q.wait(p, 1200); await Q.shot(p, OUT, 's_shop'); const sh = { u: await Q.uiProbe(p), b: await btns(p) };
    const packs = await p.evaluate(() => window.RIDE.meta.PACKS.map((x) => [x.id, x.tama, x.bonus]));
    const pk = await p.evaluate(() => { const b = [...document.querySelectorAll('.kz button')].find((x) => /円|購入|買う|無料/.test(x.textContent) && x.getBoundingClientRect().height > 0); return b ? b.textContent.trim().slice(0, 30) : null; });
    if (pk) { const t = await Q.tapSel(r, '.kz button', pk); await Q.tap(r, t.x, t.y, 20); }
    await Q.wait(p, 2500); await Q.shot(p, OUT, 's_bought'); const s1 = await Q.saveSnap(p); const after = { u: await Q.uiProbe(p), b: await btns(p) };
    log('shop', { kind: sh.u.kind, over: sh.u.over, b: sh.b, packs, tapped: pk, tama: [s0.tama, s1.tama], d: s1.tama - s0.tama, after: { kind: after.u.kind, layers: after.u.layers, dup: after.u.dup, b: after.b }, errs: r.errs.slice(0, 5) });
    await p.context().close(); });
  // ── 中断・再開：遊びの途中でページを隠す・戻す。二本指の一時停止 → ホームへ ──
  await step('hide', async () => {
    const r = await Q.openQA(b, 'stage=1&card=1&seed=7&q=low', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 900); await Q.tap(r, 195, 520); await Q.wait(p, 1500);
    await p.evaluate(() => window.RIDE.combat.bot(true, 'human')); await Q.tick(p, 400, false); const a = await Q.uiProbe(p); const rt0 = await p.evaluate(() => window.RIDE.time.real);
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    await Q.tick(p, 120, false); const hid = await p.evaluate(() => ({ paused: !!window.RIDE.state.paused, rt: window.RIDE.time.real }));
    await p.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); document.dispatchEvent(new Event('visibilitychange')); });
    await Q.wait(p, 1200); await Q.shot(p, OUT, 'p_back'); const back = { u: await Q.uiProbe(p), b: await btns(p), paused: await p.evaluate(() => !!window.RIDE.state.paused) };
    await Q.tapSel(r, '.kz-pause button', ['再開する', 'つづける'], { must: false }); await Q.wait(p, 800); const res = await Q.uiProbe(p);
    // 一時停止の釦 → ホームへ（遊びの途中から）
    await Q.tapSel(r, '#ui button, .pzb', '一時停止', { must: false }); await Q.wait(p, 900); await Q.shot(p, OUT, 'p_pause'); const pz = { u: await Q.uiProbe(p), b: await btns(p) };
    const l0 = await Q.loads(r); await Q.tapSel(r, '.kz-pause button', ['ホームへ', 'ホーム'], { must: false }); await Q.tapSel(r, '.kz-pause button', ['ホームへ', 'ホーム'], { must: false, dur: 20 }); await Q.wait(p, 3000); await Q.waitReady(p); await Q.wait(p, 2500); await Q.shot(p, OUT, 'p_home');
    const home = await Q.uiProbe(p);
    log('hide', { before: a.mode, hidden: hid, rtAdv: +(hid.rt - rt0).toFixed(2), back: { kind: back.u.kind, layers: back.u.layers, paused: back.paused, b: back.b }, resumed: res.phase + '/' + res.mode + '/' + res.layers, pause: { kind: pz.u.kind, b: pz.b, over: pz.u.over }, home: { kind: home.kind, layers: home.layers, url: home.url }, loads: (await Q.loads(r)) - l0, errs: r.errs.slice(0, 5) });
    await p.context().close(); });
  // ── 最初の起動（保存なし）：札 → 1 戦目 → 開発者モード（隅の長押し）──
  await step('fresh', async () => {
    const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(null, null) }); const p = r.p; await Q.wait(p, 1500); await Q.shot(p, OUT, 'n_first'); const a = { u: await Q.uiProbe(p), b: await btns(p) };
    await Q.tap(r, 195, 520); await Q.tap(r, 195, 520, 20); await Q.wait(p, 2500); await Q.tick(p, 240, false); await Q.shot(p, OUT, 'n_play'); const c = await Q.uiProbe(p), h = await Q.heroProbe(p);
    await Q.tap(r, 8, 8, 1200); await Q.wait(p, 900); await Q.shot(p, OUT, 'n_dev'); const dv = { u: await Q.uiProbe(p), b: await btns(p), open: await p.evaluate(() => !!(window.RIDE.dev && window.RIDE.dev.open)) };
    log('fresh', { first: { kind: a.u.kind, layers: a.u.layers, b: a.b }, play: { ph: c.phase, mode: c.mode, foot: h && h.foot, body: h && h.body }, dev: { open: dv.open, over: dv.u.over, b: dv.b.slice(0, 30) }, errs: r.errs.slice(0, 5), sfx: await Q.sfxTake(p) });
    await p.context().close(); });
  fs.writeFileSync(path.join(OUT, 'sweep_' + (ONLY.join('_') || 'all') + '.json'), JSON.stringify(res, null, 1)); await b.close();
})();
