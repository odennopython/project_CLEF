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
  // ── 鍛冶 2（統括 2 巡目）：研ぎ・重ね・上限の変換。侍刀・名刀を全部「重ね 4（n=5）」で持ち、一部は研ぎ +99 にして 10 連を 2 回。
  //   記録（P.log）の順に、重ね → 研ぎ → 上限なら玉鋼へ、を自分で計算して、保存の差・玉鋼の差・結果の画の文字と比べる。読み直して残るか ──
  await step('forge2', async () => {
    const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(ALL, Q.META({ tama: 10000 })) }); const p = r.p; await Q.wait(p, 1500);
    await p.evaluate(() => { const W = window.RIDE.swords, own = {}; let i = 0; for (const s of W.TABLE) if (s.tier <= 1) own[s.id] = { n: 5, togi: i++ % 3 === 0 ? 99 : 7, at: 0 }; own.mumei = { n: 5, togi: 99, at: 0 };
      localStorage.setItem(W.KEY, JSON.stringify({ v: 1, own, eq: 'mumei', pulls: 0, cK: 0, cJ: 0, tK: 0, tJ: 0, seen: 0, log: [] })); });
    await (p.shellPage || p).reload(); await Q.waitReady(p); await Q.wait(p, 1500);
    const before = await p.evaluate(() => ({ P: JSON.parse(JSON.stringify(window.RIDE.swords.state())), tama: window.RIDE.meta.tama(), tier: Object.fromEntries(window.RIDE.swords.TABLE.map((s) => [s.id, s.tier])), refund: window.RIDE.forge.RULE.refund, TM: window.RIDE.swords.TOGI_MAX, KM: window.RIDE.swords.KAS_MAX }));
    await Q.tapSel(r, '.kz-home .ent', '鍛冶場'); await Q.wait(p, 1500); const texts = [];
    for (let k = 0; k < 2; k++) { await Q.tapSel(r, '.kz button.hit', ['10連で打つ', '十振り打つ']); await Q.wait(p, 2500);
      for (let i = 0; i < 40; i++) { const done = await p.evaluate(() => [...document.querySelectorAll('button')].some((b) => /もう 10 回|もう十振り|もう1回|もう 1 回/.test(b.textContent) && b.getBoundingClientRect().height > 0)); if (done) break; await Q.tap(r, 195, 420, 30); await Q.wait(p, 400); }
      await Q.wait(p, 800); await Q.shot(p, OUT, 'f2_res' + k); texts.push(await p.evaluate(() => { const el = [...document.querySelectorAll('.res, .kz-osame, .osame, [class*=res]')].filter((e) => e.getBoundingClientRect().height > 100).pop(); return (el || document.body).innerText.replace(/\s+/g, ' ').slice(0, 900); }));
      await Q.tapSel(r, 'button', ['戻る']); await Q.wait(p, 1200); }
    const after = await p.evaluate(() => ({ P: JSON.parse(JSON.stringify(window.RIDE.swords.state())), tama: window.RIDE.meta.tama() }));
    // 自分で計算：log の新しい 20 件の順に足す
    const own = JSON.parse(JSON.stringify(before.P.own)), ids = after.P.log.slice(-20); let refund = 0; const ev = [];
    for (const id of ids) { const o = own[id]; if (!o) { own[id] = { n: 1, togi: 0 }; ev.push(id + ':new'); continue; } o.n++; if (o.n - 1 <= before.KM) ev.push(id + ':kas' + (o.n - 1)); else if (o.togi < before.TM) { o.togi++; ev.push(id + ':togi' + o.togi); } else { refund += before.refund[before.tier[id]]; ev.push(id + ':cap+' + before.refund[before.tier[id]]); } }
    const mism = []; for (const id of Object.keys(own)) { const a = after.P.own[id] || {}; if (a.n !== own[id].n || a.togi !== own[id].togi) mism.push(id + ' 期待 ' + own[id].n + '/' + own[id].togi + ' 実 ' + a.n + '/' + a.togi); }
    const tamaWant = before.tama - 800 + refund;
    await (p.shellPage || p).reload(); await Q.waitReady(p); await Q.wait(p, 1000); const re = await p.evaluate(() => ({ P: JSON.parse(JSON.stringify(window.RIDE.swords.state())), tama: window.RIDE.meta.tama() }));
    log('forge2', { pulls: ids.length, ev, refund, tama: [before.tama, after.tama, tamaWant, re.tama], tamaOk: after.tama === tamaWant, mism, kept: JSON.stringify(re.P.own) === JSON.stringify(after.P.own) && re.tama === after.tama, texts, errs: r.errs.slice(0, 5) });
    await p.context().close(); });
  // ── 保存の壊れ（統括 2 巡目）：途中で読み直す（アプリを落とすのと同じ）。遊びの途中・クリアの後・鍛冶の演出の途中・買う途中・壊れた保存 ──
  await step('save', async () => { const out = {};
    const PRG = Q.PROG({ cleared: { 1: 1, 2: 1 }, st: { 1: { tries: 2, clears: 1, deaths: 1, maxSet: 11, bestSec: 200 }, 2: { tries: 1, clears: 1, deaths: 0, maxSet: 11, bestSec: 230 } } });
    const r = await Q.openQA(b, 'stage=3&card=1&seed=7&q=low', { init: Q.seed(PRG, Q.META()) }); const p = r.p, pg = p.shellPage || p; await Q.wait(p, 900); await Q.tap(r, 195, 520); await Q.wait(p, 1200);
    const snap = () => Q.saveSnap(p); const rel = async () => { await pg.reload(); await Q.waitReady(p); await Q.wait(p, 900); };
    // 1. 遊びの途中（無敵の bot で 3 戦ほど）→ 読み直す
    await p.evaluate(() => { const R = window.RIDE; R.combat.bot(true, 'human'); if (R.dev) R.dev.god = true; }); for (let i = 0; i < 60; i++) { await Q.tick(p, 30, false); await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) S.p.P = 0; }); }
    const a1 = await snap(), ei = (await Q.uiProbe(p)).ei; await rel(); const b1 = await snap();
    out.midPlay = { ei, st3: [a1.prog.st[3], b1.prog.st[3]], tama: [a1.tama, b1.tama], lv: [a1.lv, b1.lv], same: JSON.stringify(a1.prog) === JSON.stringify(b1.prog) && a1.tama === b1.tama };
    out.homeAfter = await p.evaluate(() => { const b = document.querySelector('.kz-home .primary'); return b ? b.innerText.replace(/\s+/g, ' ') : (window.RIDE.home.kind && window.RIDE.home.kind()); });
    await p.context().close();
    // 2. ボスに勝った直後（クリアの画）→ 読み直す
    { const r2 = await Q.openQA(b, 'stage=3&set=boss&seed=7&q=low&god=1', { init: Q.seed(PRG, Q.META()) }); const p2 = r2.p; await Q.wait(p2, 600); await p2.evaluate(() => window.RIDE.combat.bot(true, 'human'));
      for (let i = 0; i < 400; i++) { await Q.tick(p2, 30, false); await p2.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) S.p.P = 0; }); if ((await Q.uiProbe(p2)).phase === 'clear') break; } await Q.wait(p2, 2500);
      const a2 = await Q.saveSnap(p2); await (p2.shellPage || p2).reload(); await Q.waitReady(p2); await Q.wait(p2, 900); const b2 = await Q.saveSnap(p2);
      out.afterClear = { cleared3: [a2.prog.cleared[3], b2.prog.cleared[3]], tama: [a2.tama, b2.tama], lv: [a2.lv, b2.lv], same: JSON.stringify(a2.prog) === JSON.stringify(b2.prog) && a2.tama === b2.tama, diff: Object.keys(Object.assign({}, a2.prog, b2.prog)).filter((k) => JSON.stringify(a2.prog[k]) !== JSON.stringify(b2.prog[k])).map((k) => k + ' ' + JSON.stringify(a2.prog[k]).slice(0, 160) + ' → ' + JSON.stringify(b2.prog[k]).slice(0, 160)), homeLabel: await p2.evaluate(() => { const b = document.querySelector('.kz-home .primary, .kz-card .ttl'); return b ? b.innerText.replace(/\s+/g, ' ') : ''; }) };
      await p2.context().close(); }
    // 3. 鍛冶の 1 回打つ → 演出の途中（0.6 秒）で読み直す：玉鋼の減りと刀の増えが揃うか
    { const r3 = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(PRG, Q.META({ tama: 3000 })) }); const p3 = r3.p; await Q.wait(p3, 1500); const a3 = await Q.saveSnap(p3);
      await Q.tapSel(r3, '.kz-home .ent', '鍛冶場'); await Q.wait(p3, 1200); await Q.tapSel(r3, '.kz button.hit', ['1回打つ', '一振り打つ']); await Q.wait(p3, 600);
      await (p3.shellPage || p3).reload(); await Q.waitReady(p3); await Q.wait(p3, 900); const b3 = await Q.saveSnap(p3);
      const n = (x) => x.sw.own.reduce((t, s) => t + +s.split(':')[1].split('/')[0], 0); out.midForge = { tama: [a3.tama, b3.tama], swords: [n(a3), n(b3)], consistent: (a3.tama - b3.tama === 50 && n(b3) - n(a3) === 1) || (a3.tama === b3.tama && n(a3) === n(b3)) };
      // 4. 店：テスト購入に触れて 0.1 秒で読み直す：増えるか増えないか（半端にならない）
      await Q.tapSel(r3, '.kz-home button.tama', null); await Q.wait(p3, 1000); const a4 = await Q.saveSnap(p3); await Q.tapSel(r3, '.kz button', 'テスト購入する', { must: false }); await (p3.shellPage || p3).waitForTimeout(100);
      await (p3.shellPage || p3).reload(); await Q.waitReady(p3); await Q.wait(p3, 900); const b4 = await Q.saveSnap(p3); out.midBuy = { tama: [a4.tama, b4.tama], ok: [0, 120].includes(b4.tama - a4.tama) };
      await p3.context().close(); }
    // 5. 壊れた保存（JSON でない・型の違う値）で起動：落ちない・ホームか札が出る
    for (const [k, bad] of [['progress', '{"v":1,"cleared":'], ['meta', '"oops"'], ['swords', '{"v":1,"own":null,"eq":"nai"}']]) {
      const key = 'kazekiri.' + k + '.v1'; const r5 = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(PRG, Q.META(), `localStorage.setItem('${key}', ${JSON.stringify(bad)});`) }); const p5 = r5.p; await Q.wait(p5, 1500);
      const u5 = await Q.uiProbe(p5); await Q.shot(p5, OUT, 'sv_bad_' + k); out['bad_' + k] = { kind: u5.kind, err: u5.err.slice(0, 120), fail: u5.fail, errs: r5.errs.slice(0, 3), snap: await Q.saveSnap(p5).then((x) => ({ tama: x.tama, lv: x.lv, eq: x.sw && x.sw.eq, own: x.sw && x.sw.own.length })).catch((e) => String(e).slice(0, 80)) }; await p5.context().close(); }
    log('save', out); });
  // ── 開発者モードの全ステージ（統括 2 巡目）：ホーム（?dev）→ 隅の長押しで操作盤 → ステージを選ぶ →「ここから」→ 入って 6 秒遊ぶ。S1〜S7・環 ──
  await step('devall', async () => { const out = {};
    for (const k of (process.env.QA_DEV || '1,2,3,4,5,6,7,環').split(',')) {
      const r = await Q.openQA(b, 'q=low&seed=7&dev', { init: Q.seed(Q.PROG({ cleared: {} }), Q.META()) }); const p = r.p; await Q.wait(p, 1500);
      if (!(await p.evaluate(() => !!document.getElementById('devp') && getComputedStyle(document.getElementById('devp')).display !== 'none'))) { await Q.tap(r, 8, 8, 1200); await Q.wait(p, 800); }
      const pick = await p.evaluate((k) => { const bt = [...document.querySelectorAll('#devp button')].find((x) => x.textContent.trim() === k); /* 文書の順で最初＝ステージの列（後ろに組の格子が続く） */ if (!bt) return null; const b = bt.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; }, k);
      if (!pick) { out[k] = { miss: 1 }; await p.context().close(); continue; } await Q.tap(r, pick.x, pick.y); await Q.wait(p, 300);
      const l0 = await Q.loads(r); await Q.tapSel(r, '#devp .b.go', 'ここから'); await Q.wait(p, 2000); const rd = await Q.waitReady(p); await Q.wait(p, 1000);
      await p.evaluate(() => { const R = window.RIDE; R.combat.bot(true, 'human'); }); await Q.tick(p, 360, false); await Q.shot(p, OUT, 'dev_' + (k === '環' ? 'ring' : k));
      const u = await Q.uiProbe(p), h = await Q.heroProbe(p), stg = await p.evaluate(() => { const S = window.RIDE.stages; return S ? (S.ring ? 'ring' : S.n) : null; });
      out[k] = { ready: rd, loads: (await Q.loads(r)) - l0, stage: stg, url: u.url, ph: u.phase, mode: u.mode, foot: h && h.foot[1], err: u.err.slice(0, 80), fail: u.fail, errs: r.errs.slice(0, 3) }; await p.context().close(); }
    log('devall', out); });
  // ── 起き上がり（命 ＋1、RV。統括 2 巡目）：国宝刀を装備 → 道中で倒れる → その場で起き上がる → もう一度倒れる → 負け。ボス戦では起き上がらない ──
  await step('revive', async () => { const out = {};
    for (const [tag, q] of [['road', 'stage=2&card=1&seed=7&q=low&noteach'], ['boss', 'stage=2&set=boss&seed=7&q=low']]) {
      const r = await Q.openQA(b, q, { init: Q.seed(ALL, Q.META()) }); const p = r.p, pg = p.shellPage || p; await Q.wait(p, 900);
      const id = await p.evaluate(() => { const W = window.RIDE.swords, s = W.TABLE.find((x) => x.tier === W.LIFE_TIER); const P = W.state(); P.own[s.id] = { n: 1, togi: 0, at: 0 }; P.eq = s.id; W.save(); return s.id; });
      await pg.reload(); await Q.wait(p, 2500); await Q.waitReady(p); await Q.wait(p, 900); if (tag === 'road') { await Q.tap(r, 195, 520); await Q.wait(p, 1200); }
      const life0 = await p.evaluate(() => ({ eq: window.RIDE.swords.eqId(), left: window.RIDE.combat.lifeLeft ? window.RIDE.combat.lifeLeft() : null }));
      await p.evaluate(() => { const C = window.RIDE.combat; C.bot(true, 'human'); }); await Q.tick(p, 300, false);
      await p.evaluate(() => { const C = window.RIDE.combat; C.CFG.K.dmg = 400; C.bot(true, 'runner'); });
      const tl = []; let shots = 0, rv = 0;
      for (let i = 0; i < 300; i++) { await Q.tick(p, 10, false); const st = await p.evaluate(() => { const S = window.RIDE.combat.sim(), c = window.__slice.camera.position; if (!S) return { m: 'none', rv: false, revs: 0, P: 0, ph: window.RIDE.state.phase, cy: +c.y.toFixed(1) }; return { m: S.mode, rv: !!S.rv, revs: S.revives || 0, P: +S.p.P.toFixed(0), ph: window.RIDE.state.phase + (window.RIDE.state.paused ? '/paused' : ''), cy: +c.y.toFixed(1) }; });
        const key = st.ph + '/' + st.m + (st.rv ? '/rv' : '') + ' revs' + st.revs; if (!tl.length || tl[tl.length - 1].k !== key) tl.push({ i, k: key, P: st.P, cy: st.cy });
        if (st.rv && shots < 2 && i % 6 === 0) { await Q.shot(p, OUT, 'rv_' + tag + shots++); const u = await Q.uiProbe(p), h = await Q.heroProbe(p); out[tag + '_rvUi' + shots] = { layers: u.layers, dup: u.dup, over: u.over, foot: h && h.foot[1], body: h && h.body }; }
        if (st.rv) rv++; if (st.m === 'defeat' || st.ph === 'over') { await Q.wait(p, 2500); await Q.shot(p, OUT, 'rv_' + tag + '_lose'); break; } }
      out[tag] = { sword: id, life0, rvTicks: rv * 10, tl: tl.slice(0, 20), errs: r.errs.slice(0, 3), b: await btns(p) }; await p.context().close(); }
    log('revive', out); });
  // ── 通し（統括 5 巡目）：保存なしから、人の遊び方（bot human、無敵なし）で S1 → 次のステージ → … → S5 のクリアまで。負けたら「もう一度」に指で触れる。
  //   クリアごとに、結果の画の「＋N」と保存の玉鋼の差、クリアの印を比べる。止まり（150 ゲーム秒、戦いの番号も負けの数も変わらない）・固まり・errs・二重の層・はみ出し・足の帯を見る。
  //   S6・S7 は遊ぶ順に入っていない（ready:false）ので、QA_CAMP=6,7 で章の札（?ready=all）から 1 つずつ。QA_CAMP_MIN＝1 ステージの上限（ゲーム分、既定 12） ──
  await step('campaign', async () => { const only = (process.env.QA_CAMP || '').split(',').filter(Boolean), MAXG = 60 * +(process.env.QA_CAMP_MIN || 12), out = { stages: [] };
    const from = +(process.env.QA_CAMP_FROM || 0), q0 = only.length ? `stage=${only[0]}&card=1&seed=7&q=low&ready=all` : from ? `stage=${from}&card=1&seed=7&q=low` : 'q=low&seed=7';   // QA_CAMP_FROM＝そのステージの札から始め、後は「次のステージ」で進む（前のステージはクリア済みの保存）
    const r = await Q.openQA(b, q0, { init: Q.seed(only.length ? Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 } }) : from ? Q.PROG({ cleared: Object.fromEntries([1, 2, 3, 4, 5].filter((k) => k < from).map((k) => [k, 1])), st: {} }) : null, only.length || from ? Q.META() : null) }); const p = r.p; let left = only.slice(1); await Q.wait(p, 1500);
    for (let si = 0; si < 8; si++) { const st = { stage: null, deaths: 0, fights: 0, gameSec: 0, stuck: null, foot: [], dup: [], over: [], shots: [], clear: null };
      // 章の札に触れて入る
      const u0 = await Q.uiProbe(p); st.stage = await p.evaluate(() => { const S = window.RIDE.stages; return S ? (S.ring ? 'ring' : S.n) : null; }); st.start = u0.kind;
      await Q.shot(p, OUT, 'cp_s' + st.stage + '_start'); if (u0.kind === 'card') { await Q.tap(r, 195, 520); await Q.wait(p, 1500); } else if (u0.kind === 'home') { await Q.tapSel(r, '.kz-home .primary', null); await Q.wait(p, 2000); }
      await p.evaluate(() => window.RIDE.combat.bot(true, 'human')); let g = 0, lastKey = '', lastMove = 0, nextShot = 60, cleared = false;
      while (g < MAXG) { await Q.tick(p, 60, false); g += 1; const u = await Q.uiProbe(p);
        if (/^(stalk|approach|attack|staggered|retreat|open)$/.test(u.mode || '')) { const h = await Q.heroProbe(p); if (h && h.hPx <= 300) st.foot.push(h.foot[1]); }
        if (u.dup.length) st.dup.push(g + ':' + u.dup.join(',')); if (u.over.length && st.over.length < 5) st.over.push(g + ':' + JSON.stringify(u.over[0]));
        const key = u.ei + '/' + st.deaths; if (key !== lastKey) { lastKey = key; lastMove = g; st.fights = Math.max(st.fights, u.ei + 1); }
        if (g - lastMove > 150) { st.stuck = { g, mode: u.mode, ph: u.phase, ei: u.ei, layers: u.layers }; await Q.shot(p, OUT, 'cp_s' + st.stage + '_stuck'); break; }
        if (g >= nextShot) { nextShot += 60; await Q.shot(p, OUT, 'cp_s' + st.stage + '_' + g); st.shots.push(g); }
        if (u.phase === 'over' || u.kind === 'lose') { st.deaths++; await p.evaluate(() => window.RIDE.combat.bot(false));
          let v = null; for (let i = 0; i < 60; i++) { await Q.wait(p, 250); v = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /もう一度/.test(x.textContent)); if (!b) return null; let op = 1; for (let e = b; e; e = e.parentElement) op *= +getComputedStyle(e).opacity; const q = b.getBoundingClientRect(); return q.height > 0 && op > 0.95 ? { x: q.left + q.width / 2, y: q.top + q.height / 2 } : null; }); if (v) break; }
          if (st.deaths === 1) await Q.shot(p, OUT, 'cp_s' + st.stage + '_lose'); if (!v) { st.stuck = { g, why: 'もう一度が出ない' }; break; } await Q.tap(r, v.x, v.y); await Q.wait(p, 2500); await p.evaluate(() => window.RIDE.combat.bot(true, 'human')); lastMove = g; continue; }
        if (u.phase === 'clear') { cleared = true; break; } }
      st.gameSec = g;
      if (cleared) { const a = await Q.saveSnap(p); await Q.wait(p, 4000); await Q.shot(p, OUT, 'cp_s' + st.stage + '_clear'); const b2 = await Q.saveSnap(p);
        const txt = await p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ')); const plus = (txt.match(/[＋+]\s?([\d,]+)/) || [])[1];
        st.clear = { shownPlus: plus ? +plus.replace(/,/g, '') : null, tama: [a.tama, b2.tama], cleared: b2.prog && b2.prog.cleared && b2.prog.cleared[st.stage], btns: await btns(p) }; }
      const fy = st.foot.slice().sort((x, y) => x - y); st.foot = fy.length ? { n: fy.length, p50: +fy[fy.length >> 1].toFixed(3), p90: +fy[Math.floor(fy.length * 0.9)].toFixed(3) } : null;
      out.stages.push(st); console.log('campaign-stage', JSON.stringify(st).slice(0, 900));
      if (!cleared || st.stuck) break;
      // 次へ：指定があれば章の札の URL、無ければ「次のステージ」に触れる
      const l0 = await Q.loads(r);
      if (only.length) { if (!left.length) break; const n = left.shift(); await (p.shellPage || p).goto((p.shellPage ? 'http://slice.local/slice2/shell.html?' : 'http://slice.local/slice2/index.html?shell=0&') + `manual&stage=${n}&card=1&seed=7&q=low&ready=all`); }
      else { const nb = (st.clear.btns || []).find((x) => x === '次のステージ'); if (!nb) { out.end = st.clear.btns; break; } await Q.tapSel(r, 'button', '次のステージ'); }
      await Q.wait(p, 3000); const rd = await Q.waitReady(p); await Q.wait(p, 1500); st.nextLoads = (await Q.loads(r)) - l0; st.nextReady = rd;
      // 殻の入れ替えが終わるまで（KZShell.busy が下りるまで）待つ。入れ替えの間の触れは前の遊び（道を走って出ていく画）に当たる＝人も札が見えるまで触れない
      if (p.shellPage) for (let i = 0; i < 160; i++) { const busy = await p.shellPage.evaluate(() => !!(window.KZShell && window.KZShell.busy)).catch(() => false); if (!busy) break; await Q.wait(p, 250); } await Q.wait(p, 800); }
    out.errs = r.errs.slice(0, 8); out.saveEnd = await Q.saveSnap(p).then((x) => ({ tama: x.tama, lv: x.lv, cleared: x.prog && x.prog.cleared })).catch(() => null);
    log('campaign', out); await p.context().close(); });
  // ── 長く走る（統括 6 巡目、Q9 の直しの確かめ）：S1〜S5・環を、無敵の bot で QA_LONG_SEC（既定 660）ゲーム秒。60 秒ごとに、主人公の足元の前後（+30〜−200 m）を道と地面の帯が覆うか（世界の箱）、
  //   画の下半分に空の色が出ていないか（道の所が空と同じ色＝空の画素の割合）を測り、120 秒ごとに撮る。帯の送りの前後（1,600 m ごと）の継ぎ目も撮る ──
  await step('longrun', async () => { const out = {}, SEC = +(process.env.QA_LONG_SEC || 660);
    for (const n of (process.env.QA_STAGES || '1,2,3,4,5,ring').split(',')) {
      const r = await Q.openQA(b, (n === 'ring' ? 'ring=1' : 'stage=' + n) + '&autostart&seed=7&q=low&god=1', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 600);
      await p.evaluate(() => { const R = window.RIDE; R.combat.bot(true, 'human'); if (R.dev) R.dev.god = true; });
      const rows = []; let lastRoadZ = null, moves = 0;
      for (let g = 0; g < SEC; g += 10) { await Q.tick(p, 600, false); await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) S.p.P = 0; });
        const c = await p.evaluate(() => { const L = window.__slice, W = L.world, cz = L.ride.position.z + L.hero.root.position.z;
          const box = (k) => { const m = W.meshes[k]; if (!m || !m.visible) return null; m.geometry.computeBoundingBox(); m.updateMatrixWorld(true); const bb = m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld); return [Math.round(bb.max.z), Math.round(bb.min.z)]; };
          const rd = box('road'), gd = box('gnd'), cov = (bx) => !!bx && bx[0] >= cz + 30 && bx[1] <= cz - 200;
          return { cz: Math.round(cz), road: rd, gnd: gd, ok: cov(rd) && cov(gd), roadZ: W.meshes.road ? Math.round(W.meshes.road.position.z) : null }; });
        if (lastRoadZ != null && c.roadZ !== lastRoadZ) { moves++; await Q.shot(p, OUT, 'lr_' + n + '_move' + moves); } lastRoadZ = c.roadZ;
        if ((g + 10) % 60 === 0) { const sp = await Q.shot(p, OUT, 'lr_' + n + '_' + (g + 10)); const sky = await new Promise((res) => require('child_process').execFile('python3', ['-c', "import sys\nfrom PIL import Image\nim=Image.open(sys.argv[1]).convert('RGB');w,h=im.size\nsky=im.crop((0,int(h*.06),w,int(h*.14))).resize((1,1)).getpixel((0,0))\nb=im.crop((40,int(h*.80),w-40,int(h*.95))).resize((35,15))\npx=b.load();n=sum(1 for y in range(15) for x in range(35) if sum(abs(px[x,y][i]-sky[i]) for i in range(3))<40)\nprint(round(n/525,2))", sp], (e, so) => res(e ? null : +so))); rows.push(Object.assign({ g: g + 10, skyLike: sky }, c)); } }
      const bad = rows.filter((x) => !x.ok || x.skyLike > 0.3);
      out[n] = { sec: SEC, roadMoves: moves, bad: bad.slice(0, 5), lastCz: rows.length ? rows[rows.length - 1].cz : null, errs: r.errs.slice(0, 3) }; console.log('longrun', n, JSON.stringify(out[n]).slice(0, 600)); await p.context().close(); }
    log('longrun', out); });
  // ── 主の戦い（統括 7 巡目）：S1〜S7 の主を、人の遊び方（bot human、無敵なし）で 2 回ずつ（種を替える）。国宝刀（命 ＋1）を装備＝ボス戦では起き上がらない事も見る。
  //   0.25 秒ごとに：段・寄せ（cam.cine）・回り込み（cam.gl.orbit）・主人公の足と頭の画面の位置・体の向き。寄せでも回り込みでもない画で、主人公が画の外（足 x<0.02・>0.98、y>0.99）・正面（体 >135°）のコマを数える。負けたら「もう一度」まで撮る ──
  const getBtn = (p, re) => p.evaluate((src) => { const R = new RegExp(src); for (const b of document.querySelectorAll('button')) { if (!R.test(b.textContent.trim())) continue; let op = 1; for (let e = b; e; e = e.parentElement) op *= +getComputedStyle(e).opacity; const q = b.getBoundingClientRect(); if (q.height > 0 && op > 0.5) return { x: q.left + q.width / 2, y: q.top + q.height / 2, op: +op.toFixed(2) }; } return null; }, re.source);   // 同じ名の釦が隠れて残る（一時停止の「ホーム」等）ので、見えている最初の 1 つ
  await step('boss', async () => { const out = {};
    for (const n of (process.env.QA_STAGES || '1,2,3,4,5,6,7').split(',')) for (const seed of (process.env.QA_SEEDS || '7,11').split(',')) {
      const r = await Q.openQA(b, `stage=${n}&set=boss&seed=${seed}&q=low&ready=all`, { init: Q.seed(ALL, Q.META()) }); const p = r.p, pg = p.shellPage || p; await Q.wait(p, 600);
      await p.evaluate(() => { const W = window.RIDE.swords, s2 = W.TABLE.find((x) => x.tier === W.LIFE_TIER); const P = W.state(); P.own[s2.id] = { n: 1, togi: 0, at: 0 }; P.eq = s2.id; W.save(); }); await pg.reload(); await Q.wait(p, 1500); await Q.waitReady(p); await Q.wait(p, 800);
      await p.evaluate(() => window.RIDE.combat.bot(true, 'human')); const o = { n: 0, cine: 0, orbit: 0, off: 0, front: 0, revive: 0, outcome: null, sec: 0, offAt: [], frontAt: [] }; let shots = 0;
      for (let i = 0; i < 4 * 240; i++) { await Q.tick(p, 15, false);
        const c = await p.evaluate(() => { const L = window.__slice, C = L.cam, S = L.R.combat.sim(); return { m: S && S.mode, ph: L.R.state.phase, cine: !!C.cine, orbit: !!(C.gl && C.gl.orbit), rv: !!(S && S.rv) }; });
        o.n++; if (c.cine) o.cine++; if (c.orbit) o.orbit++; if (c.rv) o.revive++;
        if (!c.cine && !c.orbit && /^(stalk|approach|attack|staggered|retreat|open)$/.test(c.m || '')) { const h = await Q.heroProbe(p); if (h) { const off = h.foot[0] < 0.02 || h.foot[0] > 0.98 || h.foot[1] > 0.99 || h.head[1] < 0; if (off) { o.off++; if (o.offAt.length < 4) o.offAt.push((i / 4).toFixed(1) + 's ' + c.m + ' ' + h.foot.join(',')); }
          if (h.body > 135) { o.front++; if (o.frontAt.length < 4) o.frontAt.push((i / 4).toFixed(1) + 's ' + c.m + ' ' + h.body); if (shots < 2) { await Q.shot(p, OUT, `bf_s${n}_${seed}_front${shots}`); shots++; } } } }
        if (i % 40 === 20 && (c.cine || c.orbit)) await Q.shot(p, OUT, `bf_s${n}_${seed}_${c.cine ? 'cine' : 'orbit'}${i}`);
        if (c.ph === 'clear') { o.outcome = 'win'; break; } if (c.ph === 'over' || c.m === 'defeat') { o.outcome = 'lose'; break; } }
      o.sec = +(o.n / 4).toFixed(1); await Q.wait(p, 3000); await Q.shot(p, OUT, `bf_s${n}_${seed}_end`);
      if (o.outcome === 'lose') { let v = null; for (let i = 0; i < 60 && !v; i++) { await Q.wait(p, 250); v = await getBtn(p, /もう一度/); } o.retryLabel = v ? 'ok' : 'もう一度が出ない'; }
      o.errs = r.errs.slice(0, 3); out['S' + n + '_' + seed] = o; console.log('boss', n, seed, JSON.stringify(o).slice(0, 500)); await p.context().close(); }
    log('boss', out); });
  // ── 移りを崩す（統括 7 巡目、TR の速くなった移り）：(1) クリア →「ホーム」を 3 回続けて (2) 負け →「もう一度」を 3 回続けて、移りの途中に画面へ触れる (3) 修練 → 一覧の「戻る」(ホームへ) を 3 回 (4) クリア →「次のステージ」を 2 回と途中の触れ。
  //   見る：読み込みの数（各 1 か 0）、行き先の画面の種類、二重の層、固まり、errs ──
  await step('trmash', async () => { const out = {};
    const mash = async (r, p, re, k, gap) => { const v = await getBtn(p, re); if (!v) return false; for (let i = 0; i < k; i++) { await Q.tap(r, v.x, v.y, 30); await (p.shellPage || p).waitForTimeout(gap); } return true; };
    const settle = async (r, p) => { await Q.wait(p, 2500); await Q.waitReady(p); if (p.shellPage) for (let i = 0; i < 160; i++) { const busy = await p.shellPage.evaluate(() => !!(window.KZShell && window.KZShell.busy)).catch(() => false); if (!busy) break; await Q.wait(p, 250); } await Q.wait(p, 1500); return Q.uiProbe(p); };
    const toClear = async (n) => { const r = await Q.openQA(b, `stage=${n}&set=boss&seed=7&q=low&god=1`, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 600); await p.evaluate(() => window.RIDE.combat.bot(true, 'human'));
      for (let i = 0; i < 400; i++) { await Q.tick(p, 30, false); await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) S.p.P = 0; }); if ((await Q.uiProbe(p)).phase === 'clear') break; } for (let i = 0; i < 60; i++) { if (await getBtn(p, /ホーム/)) break; await Q.wait(p, 250); } return { r, p }; };
    // (1)
    { const { r, p } = await toClear(2); const l0 = await Q.loads(r); const ok = await mash(r, p, /^ホーム$/, 3, 60); await Q.tap(r, 195, 400, 30); const u = await settle(r, p); out.clearHome = { tapped: ok, loads: (await Q.loads(r)) - l0, kind: u.kind, layers: u.layers, dup: u.dup, errs: r.errs.slice(0, 3) }; await Q.shot(p, OUT, 'tm_clearHome'); await p.context().close(); }
    // (2)
    { const r = await Q.openQA(b, 'stage=2&card=1&seed=7&q=low', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 900); await Q.tap(r, 195, 520); await Q.wait(p, 1500);
      await p.evaluate(() => { const C = window.RIDE.combat; C.CFG.K.dmg = 400; C.bot(false); }); for (let i = 0; i < 600; i++) { await Q.tick(p, 10, false); if ((await Q.uiProbe(p)).mode === 'defeat') break; }   /* 触れずに打たれる（runner は間の上限 Q6 の後は打たれにくい） */ await p.evaluate(() => { const C = window.RIDE.combat; C.bot(false); C.CFG.K.dmg = 1; });
      for (let i = 0; i < 60; i++) { if (await getBtn(p, /もう一度/)) break; await Q.wait(p, 250); } const l0 = await Q.loads(r); const ok = await mash(r, p, /もう一度/, 3, 60); for (let i = 0; i < 4; i++) { await Q.tap(r, 195, 300 + i * 80, 30); await (p.shellPage || p).waitForTimeout(80); }
      const tl = []; for (let i = 0; i < 16; i++) { await Q.wait(p, 250); const u = await Q.uiProbe(p); tl.push(u.phase + '/' + u.mode + '/' + u.ei + '/' + u.layers.join('+')); }
      out.loseRetry = { tapped: ok, loads: (await Q.loads(r)) - l0, tl: tl.filter((x, i) => !i || tl[i - 1] !== x), errs: r.errs.slice(0, 3) }; await Q.shot(p, OUT, 'tm_loseRetry'); await p.context().close(); }
    // (3)
    { const r = await Q.openQA(b, 'q=low&seed=7', { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1500); await Q.tapSel(r, '.kz-home .ent', ['技', '修練']); await Q.wait(p, 1200); await Q.tapSel(r, '.kz-dojo .go', null); const u0 = await settle(r, p);
      await Q.tapSel(r, '#kzDojo .dj-back', null); await Q.wait(p, 900); const l0 = await Q.loads(r); const ok = await mash(r, p, /^戻る$/, 3, 60); await Q.tap(r, 195, 400, 30); const u = await settle(r, p);
      out.dojoHome = { entered: u0.url, tapped: ok, loads: (await Q.loads(r)) - l0, kind: u.kind, layers: u.layers, dup: u.dup, url: u.url, errs: r.errs.slice(0, 3) }; await Q.shot(p, OUT, 'tm_dojoHome'); await p.context().close(); }
    // (4)
    { const { r, p } = await toClear(2); const l0 = await Q.loads(r); const ok = await mash(r, p, /次のステージ/, 2, 40); for (let i = 0; i < 6; i++) { await Q.tap(r, 195, 520, 30); await (p.shellPage || p).waitForTimeout(300); } const u = await settle(r, p);
      out.clearNext = { tapped: ok, loads: (await Q.loads(r)) - l0, kind: u.kind, phase: u.phase, url: u.url, layers: u.layers, dup: u.dup, errs: r.errs.slice(0, 3) }; await Q.shot(p, OUT, 'tm_clearNext'); await p.context().close(); }
    log('trmash', out); });
  // ── 並べ画（統括 8 巡目：bot の PASS と人の目が食い違う所を、目で探す）：各ステージで場面ごとに 0.1 秒（6 コマ）おきに 24 枚撮り、1 枚の並べ画にする。
  //   場面：kill＝相手が崩れて（broken）から倒れ・次の登場まで、parry＝主人公が弾いて（相手 staggered）返すまで、boss＝主の戦いのとどめ。無敵の bot（human）。出力 strip_s<n>_<場面>.jpg と各コマの段・体の向き ──
  await step('strips', async () => { const out = {}, py = path.join(__dirname, 'sheet.py');
    const grab = async (p, tag, n) => { const fs2 = [], meta = []; for (let k = 0; k < 24; k++) { const f = path.join(OUT, `st_${tag}_${String(k).padStart(2, '0')}.png`); await Q.tick(p, 1, true); await (p.shellPage || p).screenshot({ path: f }); fs2.push(f); const h = await Q.heroProbe(p), u = await Q.uiProbe(p); meta.push(k + ':' + u.mode + ':' + (h ? h.body : '-')); await Q.tick(p, 5, false); }
      require('child_process').execFileSync('python3', [py, path.join(OUT, 'strip_' + tag + '.jpg'), ...fs2], { env: Object.assign({}, process.env, { H: '300', COLS: '12' }) }); return meta; };
    for (const n of (process.env.QA_STAGES || '1,2,3,4,5,6,7').split(',')) { const o = {};
      for (const [sc, q] of [['kill', `stage=${n}&autostart&seed=7&q=low&ready=all&god=1`], ['parry', `stage=${n}&autostart&seed=11&q=low&ready=all&god=1`], ['boss', `stage=${n}&set=boss&seed=7&q=low&ready=all&god=1`]]) {
        const r = await Q.openQA(b, q, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 600); await p.evaluate(() => window.RIDE.combat.bot(true, 'human'));
        const want = sc === 'parry' ? (S) => S.mode === 'staggered' : sc === 'boss' ? (S) => S.mode === 'broken' : (S) => S.mode === 'broken';
        const hit = await p.evaluate((src) => { const L = window.__slice, C = L.R.combat, f = new Function('S', 'return (' + src + ')(S)'); for (let i = 0; i < 60 * 120; i++) { L.tick(1 / 60, false); const S = C.sim(); if (S) { S.p.P = 0; if (f(S)) return i; } } return -1; }, want.toString());
        if (hit < 0) { o[sc] = 'not found'; await p.context().close(); continue; }
        o[sc] = await grab(p, `s${n}_${sc}`, n); await p.context().close(); }
      out['S' + n] = o; console.log('strips', n, JSON.stringify(o).slice(0, 300)); }
    log('strips', out); });
  // ── 中断の再開（統括 10 巡目、RV docs/159）：S1・S2・S4・S5 で 4 つの場面（road＝倒した直後の間・fight＝戦いの最中・boss2＝主の第二形・pair2＝2 人の組の 2 人目）から、
  //   一時停止 →「ホーム」→「つづきから」。再開した直後から 2 秒を、触れずに 0.1 秒ごとに撮る（並べ画）。各コマ：主人公の体力 P・相手の体幹 B・打たれた数・人物の高さと画面の位置・風の段 ──
  await step('resume', async () => { const out = {}, py = path.join(__dirname, 'sheet.py');
    const st = (p) => p.evaluate(() => { const C = window.RIDE.combat, S = C.sim(); return S ? { ei: S.ei, mode: S.mode, P: +S.p.P.toFixed(1), B: +S.e.B.toFixed(1), phase: S.phase, wind: +(+window.RIDE.wind.level).toFixed(3), resumed: window.RIDE.run ? window.RIDE.run.stat.resumed : -1, applied: window.RIDE.run ? window.RIDE.run.stat.applied || null : null } : null; }).catch(() => null);
    const kill = (p) => p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S && S.devKill && !/intro|arrive/.test(S.mode)) S.devKill(); });
    const reach = async (p, f) => { for (let i = 0; i < 500; i++) { const s2 = await st(p); if (s2 && f(s2)) return s2; await Q.tick(p, 15, false); } return null; };
    const people = (p) => p.evaluate(() => { const L = window.__slice, T = L.THREE, cam = L.camera, o = []; cam.updateMatrixWorld(true); const seen = new Set();
      for (const [k, c] of [['hero', L.hero], ...Object.entries(L.enemies || {}), ['enemy', L.enemy]]) { if (!c || !c.root || seen.has(c) || !c.root.visible) continue; seen.add(c); let vis = false; c.root.traverse((m) => { if (m.isMesh && m.visible) vis = true; }); if (!vis) continue;
        const w = c.root.getWorldPosition(new T.Vector3()), q = w.clone().project(cam); o.push({ k, y: +(w.y - L.ride.position.y).toFixed(2), sx: +(q.x * 0.5 + 0.5).toFixed(2), sy: +(0.5 - q.y * 0.5).toFixed(2), z: q.z < 1 }); } return o; });
    for (const n of (process.env.QA_STAGES || '1,2,4,5').split(',')) for (const sc of (process.env.QA_SC || 'road,fight,boss2,pair2').split(',')) {
      const r = await Q.openQA(b, `stage=${n}&autostart&bot=human&seed=7&q=low&noteach&ready=all`, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1200); const o = { sc };
      const F = await p.evaluate(() => window.RIDE.combat.FIGHTS.map((f) => ({ set: f.set, foe: f.foe, boss: !!f.boss, ph: (f.E && f.E.phases) || 1 })));
      let pre = null;
      if (sc === 'road') { await reach(p, (s2) => s2.ei >= 2 && /stalk|approach|attack/.test(s2.mode)); await kill(p); pre = await reach(p, (s2) => /falling|victory/.test(s2.mode)); }
      else if (sc === 'fight') { pre = await reach(p, (s2) => { if (s2.ei < 3) return false; return /attack|stalk/.test(s2.mode); }); await p.evaluate(() => { window.RIDE.combat.bot(false); const S = window.RIDE.combat.sim(); S.p.P = 40; S.p.lastHit = S.gt + 999; S.e.B = 50; S.e.lastPressure = S.gt + 999; }); await Q.tick(p, 3, true); pre = await st(p); }
      else if (sc === 'boss2') { const bi = F.findIndex((f) => f.boss); if (F[bi].ph < 2) { o.skip = '主は 1 形'; out['S' + n + '_' + sc] = o; await p.context().close(); continue; }
        for (let i = 0; i < 600; i++) { const s2 = await st(p); if (s2 && s2.ei >= bi && s2.phase >= 2 && /stalk|approach|attack/.test(s2.mode)) { pre = s2; break; } if (s2 && (s2.ei < bi || (s2.phase < 2 && /stalk|approach|attack/.test(s2.mode)))) await kill(p); await Q.tick(p, 15, false); }
        await p.evaluate(() => { window.RIDE.combat.bot(false); const S = window.RIDE.combat.sim(); S.e.B = 40; S.e.lastPressure = S.gt + 999; }); await Q.tick(p, 3, true); pre = await st(p); }
      else if (sc === 'pair2') { const pi = F.findIndex((f, i) => i > 0 && f.foe > 0 && !f.boss); if (pi < 0) { o.skip = '2 人の組なし'; out['S' + n + '_' + sc] = o; await p.context().close(); continue; }
        for (let i = 0; i < 600; i++) { const s2 = await st(p); if (s2 && s2.ei >= pi && /stalk|approach|attack/.test(s2.mode)) { pre = s2; break; } if (s2 && s2.ei < pi) await kill(p); await Q.tick(p, 15, false); } await p.evaluate(() => window.RIDE.combat.bot(false)); }
      if (!pre) { o.skip = '場面に届かない'; out['S' + n + '_' + sc] = o; await p.context().close(); continue; }
      await p.evaluate(() => window.RIDE.combat.bot(false)); await Q.shot(p, OUT, `rs_s${n}_${sc}_pre`); o.pre = pre; o.prePeople = await people(p);
      // 一時停止 → ホーム → つづきから
      await Q.tapSel(r, '[aria-label="一時停止"]', null); await Q.wait(p, 700); await Q.tapSel(r, '.kz-pause button', ['ホーム', 'ホームへ']); await Q.wait(p, 2500); await Q.waitReady(p); await Q.wait(p, 1200);
      o.card = await p.evaluate(() => { const b = document.querySelector('.kz-home .primary'); return b ? b.innerText.replace(/\s+/g, ' ') : null; }); await Q.shot(p, OUT, `rs_s${n}_${sc}_home`);
      await Q.tapSel(r, '.kz-home .primary', null); await Q.wait(p, 2500); await Q.waitReady(p);
      if (p.shellPage) for (let i = 0; i < 160 && await p.shellPage.evaluate(() => !!(window.KZShell && window.KZShell.busy)).catch(() => false); i++) await Q.wait(p, 250);
      let res = null; for (let i = 0; i < 80; i++) { const s2 = await st(p); if (s2 && s2.resumed > 0) { res = s2; break; } const c2 = await p.evaluate(() => !!document.querySelector('.kz-card')).catch(() => false); if (c2) await Q.tap(r, 195, 520); await Q.tick(p, 2, true); await Q.wait(p, 150); }
      if (!res) { o.skip = '再開しない'; out['S' + n + '_' + sc] = o; await p.context().close(); continue; }
      await p.evaluate(() => { window.RIDE.combat.bot(false); window.__hits = 0; window.RIDE.bus.on('k', (e) => { if (e && /^(hit|hurt)$/.test(e.type)) window.__hits++; }); });
      const fr = [], tl = []; for (let k = 0; k < 20; k++) { const f = path.join(OUT, `rs_s${n}_${sc}_${String(k).padStart(2, '0')}.png`); await Q.tick(p, 1, true); await (p.shellPage || p).screenshot({ path: f }); fr.push(f);
        const s2 = await st(p), pp = await people(p); tl.push({ k, mode: s2 && s2.mode, P: s2 && s2.P, B: s2 && s2.B, hits: await p.evaluate(() => window.__hits), people: pp.map((x) => x.k + '@' + x.sx + ',' + x.sy + (Math.abs(x.y) > 1.5 ? ' y' + x.y : '')).join(' ') }); await Q.tick(p, 5, false); }
      require('child_process').execFileSync('python3', [py, path.join(OUT, `rstrip_s${n}_${sc}.jpg`), ...fr], { env: Object.assign({}, process.env, { H: '300', COLS: '10' }) });
      o.applied = res.applied; o.windPre = pre.wind; o.windPost = (await st(p)).wind; o.hits2s = tl[tl.length - 1].hits; o.tl = tl.filter((x, i) => i % 4 === 0 || x.hits); o.errs = r.errs.slice(0, 3);
      out['S' + n + '_' + sc] = o; console.log('resume', n, sc, JSON.stringify({ pre: o.pre, applied: o.applied, card: o.card, hits: o.hits2s, wind: [o.windPre, o.windPost], errs: o.errs }).slice(0, 600)); await p.context().close(); }
    log('resume', out); });
  // ── S6・S7 を開発者モードで通し（統括 11 巡目）：?dev、無敵の bot（human）でクリアまで。45 秒ごとと、道の帯が送られた時・主の第二形の始め・寄せ（S6 の段の見下ろし dropLook を含む）の始めに、
  //   0.1 秒ごと 24 枚の並べ画（strip_d<n>_<何>.jpg）。各コマ：主人公が画の外・人物が主人公の足元から 3 m 超の上下（宙・すり抜け）・寄せでない画の正面・止まり ──
  await step('dev67', async () => { const out = {}, py = path.join(__dirname, 'sheet.py');
    const snap = (p) => p.evaluate(() => { const L = window.__slice, T = L.THREE, C = L.cam, S = L.R.combat.sim(), cam = L.camera; cam.updateMatrixWorld(true); const hw = L.hero.root.getWorldPosition(new T.Vector3()), o = [];
      for (const [k, c] of [['hero', L.hero], ...Object.entries(L.enemies || {}), ['enemy', L.enemy]]) { if (!c || !c.root || !c.root.visible || o.some((x) => x.c === c)) continue; let vis = false; c.root.traverse((m) => { if (m.isMesh && m.visible) vis = true; }); if (!vis) continue; const w = c.root.getWorldPosition(new T.Vector3()), q = w.clone().project(cam); o.push({ c, k, dy: +(w.y - hw.y).toFixed(1), sx: +(q.x * 0.5 + 0.5).toFixed(2), sy: +(0.5 - q.y * 0.5).toFixed(2) }); }
      const M = S && S.M; return { ei: S ? S.ei : -1, mode: S && S.mode, phase: S && S.phase, drop: M && M.type === 'drop2' ? (M.st || '-') : null, hsy: (() => { const q = L.hero.root.getWorldPosition(new T.Vector3()).project(cam); return +(0.5 - q.y * 0.5).toFixed(2); })(), ph: L.R.state.phase, cine: !!C.cine, orbit: !!(C.gl && C.gl.orbit), roadZ: L.world.meshes.road ? Math.round(L.world.meshes.road.position.z) : null, ppl: o.map((x) => ({ k: x.k, dy: x.dy, sx: x.sx, sy: x.sy })) }; });
    for (const n of (process.env.QA_STAGES || '6,7').split(',')) { const o = { strips: [], flags: [], meta: {} }; const r = await Q.openQA(b, `stage=${n}&dev&autostart&seed=7&q=low&god=1`, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 1200);
      if (await p.evaluate(() => { const d = document.getElementById('devp'); return !!d && getComputedStyle(d).display !== 'none'; })) { await Q.tapSel(r, '#devp button', '閉じる'); await Q.wait(p, 600); }   /* ?dev は操作盤を開いて起きる（開いている間は戦いが止まり、画を覆う） */ o.panelOpenAfterClose = await p.evaluate(() => { const d = document.getElementById('devp'); return !!d && getComputedStyle(d).display !== 'none'; });
      await p.evaluate(() => { const R = window.RIDE; R.combat.bot(true, 'human'); if (R.dev) R.dev.god = true; });
      const strip = async (tag, every = 6) => { if (o.meta[tag]) tag += 'b'; const fr = [], meta = []; for (let k = 0; k < 24; k++) { const f = path.join(OUT, `d${n}_${tag}_${String(k).padStart(2, '0')}.png`); await Q.tick(p, 1, true); await (p.shellPage || p).screenshot({ path: f }); fr.push(f); const s0 = await snap(p), h = await Q.heroProbe(p);
          const hero = s0.ppl.find((x) => x.k === 'hero'), fl = []; if (hero && (hero.sx < 0 || hero.sx > 1 || hero.sy > 1.02)) fl.push('主人公が画の外'); for (const x of s0.ppl) if (x.k !== 'hero' && Math.abs(x.dy) > 3) fl.push(x.k + ' 上下 ' + x.dy + 'm'); if (!s0.cine && !s0.orbit && h && h.body > 135 && /stalk|approach|attack|staggered|retreat|open|broken/.test(s0.mode || '')) fl.push('正面 ' + h.body);
          meta.push(k + ':' + s0.mode + (s0.drop ? '/drop:' + s0.drop : '') + (s0.cine ? '/寄' : '') + ' y' + s0.hsy + (fl.length ? ' ' + fl.join(',') : '')); if (fl.length) o.flags.push(tag + '#' + k + ' ' + fl.join(',')); if (every > 1) await Q.tick(p, every - 1, false); }
        o.meta[tag] = meta; require('child_process').execFileSync('python3', [py, path.join(OUT, `strip_d${n}_${tag}.jpg`), ...fr], { env: Object.assign({}, process.env, { H: '300', COLS: '12' }) }); o.strips.push(tag); return meta; };
      let g = 0, last = await snap(p), lastMove = 0, lastKey = '', nextT = 30, done = false, cineSeen = 0, ph2 = false;
      while (g < 60 * 20 && !done) { await Q.tick(p, 30, false); g += 0.5; await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) S.p.P = 0; }); const s0 = await snap(p);
        const key = s0.ei + '/' + s0.phase; if (key !== lastKey) { lastKey = key; lastMove = g; }
        if (g - lastMove > 150) { o.stuck = { g, s0: { ei: s0.ei, mode: s0.mode, ph: s0.ph } }; await Q.shot(p, OUT, `d${n}_stuck`); break; }
        if (last.roadZ != null && s0.roadZ !== last.roadZ && o.strips.filter((x) => x.startsWith('road')).length < 2) await strip('road' + Math.round(g));
        else if (s0.drop && s0.drop !== 'done' && !o.dropSeen) { o.dropSeen = g; await strip('drop' + Math.round(g), 3); await strip('dropb' + Math.round(g), 3); }
        else if (s0.phase >= 2 && !ph2) { ph2 = true; await strip('boss2_' + Math.round(g)); }
        else if (s0.cine && !last.cine && cineSeen < 4 && (s0.phase >= 2 || cineSeen < 2)) { cineSeen++; await strip('cine' + Math.round(g)); }
        else if (g >= nextT) { nextT += 45; await strip('t' + Math.round(g)); }
        if (s0.ph === 'clear') done = true; last = s0; }
      o.gameSec = g; o.cleared = done; o.errs = r.errs.slice(0, 5); out['S' + n] = o; console.log('dev67', n, JSON.stringify({ gameSec: g, cleared: done, stuck: o.stuck, strips: o.strips, flags: o.flags.slice(0, 20), errs: o.errs }).slice(0, 1500)); await p.context().close(); }
    log('dev67', out); });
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
