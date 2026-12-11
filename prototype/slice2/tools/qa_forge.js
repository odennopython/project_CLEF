// 通し試験（docs/115）：刀と鍛冶場（docs/119、js/swords.js・forge.js）。node tools/qa_forge.js   環境変数 QA_OUT（結果の置き場）
//   保存：ステージ 1 クリア済み（鍛冶場が開く）・玉鋼 2000 を足す。
//   1 ホーム → 入口「刀」→ 刀の一覧（行の数）→ 戻る
//   2 ホーム → 入口「鍛冶場」→ 「一振り打つ」→ 演出（.kz-show）→ 飛ばす → 結果 → 戻る：玉鋼 −100、持ち物が増える、演出の後に 3D の tick が戻る
//   3 「十振り打つ」→ 10 振り、玉鋼 −RULE.ten（800）、出た段の内訳
//   4 玉鋼を 0 にして鍛冶場：打てない（玉鋼は減らない・演出は出ない）
//   5 打った刀を装備 → ステージ 1 を始めて 5 秒：エラー 0、主人公の刀が装備と同じ
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const out = []; const log = (k, v) => { out.push(Object.assign({ k }, v)); console.log(k, JSON.stringify(v)); };
const step = async (k, f) => { try { await f(); } catch (e) { log(k, { ok: false, why: String(e.message || e).split('\n')[0].slice(0, 300) }); } };
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const init = `(() => { if (window.name === 'kz-qa') return; window.name = 'kz-qa'; try { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1 }, st: {}, skills: { mawari: 1 }, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } })); } catch (e) {} })();`;
const st = (p) => p.evaluate(() => { const R = window.RIDE, W = R.swords; return { tama: R.meta.tama(), own: W.owned().length, ownN: W.owned().reduce((a, s) => a + s.n, 0), eq: W.equipped().id, home: R.home.kind(), show: !!document.querySelector('.kz-show, .kz-gs') }; });
const clickText = (p, re, scope) => p.evaluate(([re, scope]) => { const b = [...document.querySelectorAll((scope || '') + ' button')].filter((x) => x.offsetParent !== null || x.closest('.kz-show, .kz-gs')).find((x) => new RegExp(re).test(x.textContent)); if (!b) return false; b.click(); return true; }, [re, scope]);
(async () => { const b = await launch();
  const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7', { init }); await tick(p, 8); await p.waitForTimeout(900);
  await p.evaluate(() => window.RIDE.meta.add('tama', 2000, 'dev'));
  await step('swords_list', async () => { const s0 = await st(p);
    if (!await clickText(p, '^刀$', '.kz-home')) await p.evaluate(() => window.RIDE.forge.openSwords()); await p.waitForTimeout(800);   // K3：「刀」の入口は初めて打った後に現れる（docs/125 §15）。無い間は口から開く
    const list = await p.evaluate(() => { const s = document.querySelector('.kz-sheet:not(.out)'); return s ? { rows: s.querySelectorAll('.sw, .row, li, [data-id]').length, unknown: (s.textContent.match(/？？？/g) || []).length, text: s.textContent.replace(/\s+/g, ' ').slice(0, 160) } : null; });
    if (!list) throw new Error('刀の一覧が出ない');
    const back = await clickText(p, '戻る', '.kz-sheet:not(.out)'); await p.waitForTimeout(800); const s1 = await st(p);
    log('swords_list', { s0, list, back, home: s1.home, ok: back && s1.home === 'home' && !errs.length, errs: errs.length ? errs.slice(0, 6) : 0 }); });
  await step('list_fresh', async () => {   // 持ち始め（無銘だけ）：使っている刀・1 / 35・案内の 1 文だけ。空の行も「？？？」も無い。「鍛冶場へ」で鍛冶場が開く
    const f = await p.evaluate(async () => { const R = window.RIDE, L = R.forge.openSwords(); await new Promise((r) => setTimeout(r, 700)); const b = L.querySelector('.body');
      return { rows: b.querySelectorAll('.rw, .pnl').length, lead: (b.querySelector('.lead') || {}).textContent || '', own: (b.querySelector('.own') || {}).textContent || '', hero: (b.querySelector('.hero .nm') || {}).textContent || '', unknown: (b.textContent.match(/？？？/g) || []).length, go: [...L.querySelectorAll('.kz-bar button')].map((x) => x.textContent.trim()) }; });
    const went = await clickText(p, '^\\s*鍛冶場', '.kz-sw:not(.out)'); await p.waitForTimeout(800); const onForge = await p.evaluate(() => !!document.querySelector('.kz-fg:not(.out)'));
    await p.evaluate(() => { for (let i = 0; i < 2; i++) { const s = [...document.querySelectorAll('#ui > .kz-sheet')].pop(); if (s && s._back) s._back(); } }); await p.waitForTimeout(900); const s1 = await st(p);
    log('list_fresh', { f, went, onForge, home: s1.home, ok: f.rows === 0 && (f.lead === '' || /鍛冶場で刀を打つと/.test(f.lead)) && /^所持\s*1$/.test(f.own.trim()) && /無銘/.test(f.hero) && f.unknown === 0 && went && onForge && s1.home === 'home' && !errs.length, errs: errs.length ? errs.slice(0, 6) : 0 }); });
  const forge = async (k, re, n) => step(k, async () => { const s0 = await st(p);
    if (s0.home === 'home') { if (!await clickText(p, '鍛冶場', '.kz-home')) throw new Error('ホームに「鍛冶場」の入口が無い'); await p.waitForTimeout(900); }
    if (!await clickText(p, re, '.kz-sheet:not(.out)')) throw new Error('打つボタン（' + re + '）が無い');
    await p.waitForTimeout(600); const showOn = await p.evaluate(() => !!document.querySelector('.kz-show, .kz-gs'));
    await p.waitForTimeout(400); await p.evaluate(() => { const s = document.querySelector('.kz-show .skip, .kz-gs .skip'); if (s) { s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); s.click(); } else { const e = document.querySelector('.kz-show'); if (e) { e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); e.click(); } } });
    let res = null; for (let i = 0; i < 40 && !res; i++) { await p.waitForTimeout(250); res = await p.evaluate(() => { const r = document.querySelector('.kz-show .res, .kz-gs .res'); return r ? { text: r.textContent.replace(/\s+/g, ' ').slice(0, 200), btns: [...r.querySelectorAll('button')].map((x) => x.textContent.trim()) } : null; }); if (!res) await p.evaluate(() => { const e = document.querySelector('.kz-show'); if (e) { e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); e.click(); } }); }
    const s1 = await st(p);
    const closed = await p.evaluate(() => { const b = [...document.querySelectorAll('.kz-show .res button, .kz-gs .res button')].find((x) => x.textContent.trim() === '戻る'); if (!b) return false; b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); b.click(); return true; });
    await p.waitForTimeout(600); const s2 = await st(p);
    const tickBack = await p.evaluate(() => { const L = window.__slice, f0 = L.info && L.info.frame; L.tick(1 / 60, true); return !!L.info; });
    const spent = s0.tama - s1.tama, got = s1.ownN - s0.ownN;
    log(k, { showOn, res, spent, got, closed, after: s2, tickBack, ok: showOn && !!res && spent === (await p.evaluate((n) => { const R = window.RIDE.forge.RULE; return n === 10 ? R.ten : R.one; }, n)) && got === n && !s2.show && !errs.length, errs: errs.length ? errs.slice(0, 6) : 0 }); });
  await forge('forge_1', '^(1 ?回打つ|一振り打つ)', 1);
  await forge('forge_10', '^(10連で打つ|10 回打つ|十振り打つ)', 10);
  // 10 連で同じ刀が 2 振り出た時の状態（GA、docs/135 §8）：一覧の各行の状態が、実際に与えた物（初入手／研ぎ／玉鋼）と同じ。同じ 10 連の中の同じ刀は「初入手」が 1 振りまで。玉鋼が足りれば「もう1回」が出る
  await step('forge_10_dup', async () => { let dup = null, rounds = 0, bad = [], again = null;
    for (let k = 0; k < 6 && !dup; k++) { rounds++; await p.evaluate(() => window.RIDE.meta.add('tama', 3000, 'dev'));
      const own0 = await p.evaluate(() => Object.fromEntries(window.RIDE.swords.owned().map((s) => [s.id, s.togi])));
      const r = await p.evaluate(() => { const x = window.RIDE.forge.buy(10); return x && x.ok ? x.res.map((q) => ({ id: q.id, isNew: !!q.isNew, togi: q.togi, refund: q.refund || 0 })) : null; }); if (!r) throw new Error('10 連が打てない');
      await p.waitForTimeout(400); await p.evaluate(() => { const s = document.querySelector('.kz-gs .skip'); if (s) s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
      let rows = null; for (let i = 0; i < 40 && !rows; i++) { await p.waitForTimeout(250); rows = await p.evaluate(() => { const l = document.querySelector('.kz-gs .res.list.on'); return l ? [...l.querySelectorAll('.row')].map((x) => ({ nm: x.querySelector('.nm').textContent, st: x.querySelector('.st').textContent })) : null; }); }
      if (!rows) throw new Error('10 連の一覧が出ない');
      if (again === null) again = await p.evaluate(() => !![...document.querySelectorAll('.kz-gs .res.list button')].find((b) => b.textContent.trim() === 'もう1回'));
      const seen = {}; r.forEach((q, i) => { const exp = q.isNew ? '初入手' : q.refund ? `玉鋼 ＋${q.refund}` : `研ぎ ＋${q.togi}`; if (rows[i].st !== exp) bad.push({ i, id: q.id, exp, got: rows[i].st });
        if (q.isNew && (seen[q.id] || own0[q.id] != null)) bad.push({ i, id: q.id, why: '同じ刀か持っていた刀が初入手' }); if (seen[q.id]) dup = dup || q.id; seen[q.id] = 1; });
      await p.evaluate(() => { const b = [...document.querySelectorAll('.kz-gs .res button')].find((x) => x.textContent.trim() === '戻る'); if (b) b.click(); }); await p.waitForTimeout(600); }
    log('forge_10_dup', { rounds, dup, again, bad: bad.slice(0, 6), ok: !!dup && !bad.length && again === true && !errs.length, errs: errs.length ? errs.slice(0, 6) : 0 }); });
  await step('forge_poor', async () => { await p.evaluate(() => { const R = window.RIDE; R.meta.spend(R.meta.tama(), 'qa'); }); const s0 = await st(p);
    if (s0.home === 'home') { await clickText(p, '鍛冶場', '.kz-home'); await p.waitForTimeout(900); }
    const txt = await p.evaluate(() => { const s = document.querySelector('.kz-sheet:not(.out)'); return s ? s.textContent.replace(/\s+/g, ' ').match(/玉鋼があと[^。]*/g) : null; });
    await clickText(p, '^(1 ?回打つ|一振り打つ)', '.kz-sheet:not(.out)'); await p.waitForTimeout(800); const s1 = await st(p);
    const shopped = await p.evaluate(() => !!document.querySelector('.mt-shop:not(.out)'));
    log('forge_poor', { tama: s0.tama, need: txt, show: s1.show, own: [s0.ownN, s1.ownN], shopOpened: shopped, ok: !s1.show && s1.ownN === s0.ownN && s1.tama === 0 && !errs.length, errs: errs.length ? errs.slice(0, 6) : 0 }); });
  const ownList = await p.evaluate(() => window.RIDE.swords.owned());
  await p.context().close();
  await step('equip_play', async () => { const pick = ownList.filter((s) => s.id !== 'mumei').sort((a, b) => b.tier - a.tier)[0]; if (!pick) throw new Error('打った刀が無い');
    const keep = `(() => { const k = 'kz-qa2'; if (window.name === k) return; window.name = k; })();`;
    const { p: q, errs: e2 } = await open(b, 390, 844, 1, 'stage=1&autostart&bot=human&seed=7&q=high&noteach', { init: init + keep });
    const eq = await q.evaluate((s) => { const W = window.RIDE.swords; W.add(s.id); return W.equip(s.id); }, pick);
    for (let i = 0; i < 5; i++) await tick(q, 60);
    const r = await q.evaluate(() => { const W = window.RIDE.swords, S = window.RIDE.combat.sim(); return { eq: W.equipped().id, stat: W.stat(), mods: W.mods(), phase: window.RIDE.state.phase, mode: S && S.mode, info: window.__slice.info }; });
    const heroSw = r.stat && r.stat.hero && (r.stat.hero.id || r.stat.hero);
    log('equip_play', { pick, equipOk: eq, eq: r.eq, heroSw, mods: r.mods, phase: r.phase, mode: r.mode, calls: r.info && r.info.calls, tris: r.info && r.info.tris, ok: eq && r.eq === pick.id && !e2.length, errs: e2.length ? e2.slice(0, 6) : 0 });
    await q.context().close(); });
  // 6 解放：クリア無しの保存では鍛冶場の入口に鍵 → ステージ 1 クリアの記録（R.stages.noteClear）→ 読み直すと開く
  await step('unlock', async () => { const ini = `(() => { if (sessionStorage.getItem('kz-u')) return; sessionStorage.setItem('kz-u', '1'); try { localStorage.clear(); } catch (e) {} })();`;
    const { p: q, errs: e3 } = await open(b, 390, 844, 1, 'q=low&seed=7', { init: ini }); await tick(q, 8); await q.waitForTimeout(900);
    const ent = () => q.evaluate(() => { const b = [...document.querySelectorAll('.kz-home button')].find((x) => /鍛冶場/.test(x.textContent)); return b ? { lock: b.classList.contains('lock') || b.getAttribute('aria-disabled') === 'true' || b.disabled, text: b.textContent.trim().slice(0, 40) } : null; });
    const e0 = await ent(); const open0 = await q.evaluate(() => window.RIDE.forge.forgeOpen());
    await q.evaluate(() => window.RIDE.stages.noteClear(1, 200)); await q.reload(); await q.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 300000 }); await tick(q, 8); await q.waitForTimeout(900);
    const e1 = await ent(); const open1 = await q.evaluate(() => window.RIDE.forge.forgeOpen());
    log('unlock', { before: e0, open0, after: e1, open1, ok: (!e0 || e0.lock) && !open0 && !!e1 && !e1.lock && open1 && !e3.length, errs: e3.length ? e3.slice(0, 6) : 0 }); await q.context().close(); });
  // 7 飛ばさない演出：最後まで待つ（秒）。演出の間は 3D の tick が止まる（renderer の描いた回数が増えない）、閉じると戻る
  // 8 確定の一振り：国宝刀が開いた保存（1〜3 クリア）で、打った回数を天井の 1 回前にして一振り → 確定の一振りが 1 つたまる → 鍛冶場に「確定の一振りを打つ」→ 打つ（玉鋼は減らない・鎚は一度）→ 国宝刀が 1 振り増える
  await step('noskip_sure', async () => { const ini = init.replace('cleared: { 1: 1 }', 'cleared: { 1: 1, 2: 1, 3: 1 }');
    const { p: q, errs: e4 } = await open(b, 390, 844, 1, 'q=low&seed=7', { init: ini }); await tick(q, 8); await q.waitForTimeout(900);
    await q.evaluate(() => { const R = window.RIDE, P = R.swords.state(); R.meta.add('tama', 300, 'dev'); P.cK = R.forge.RULE.cardK - 1; R.swords.save();   /* 天井の 1 回前（RULE.cardK は docs/120 §0.1 で 80） */ });
    const f0 = await q.evaluate(() => window.__slice.renderer.info.render.frame);
    const r = await q.evaluate(() => { const x = window.RIDE.forge.buy(1); return x && x.ok ? x.res.map((s) => s.id + ':' + s.tier) : x; });
    const t0 = Date.now(); let resAt = null, froze = null;
    for (let i = 0; i < 120 && resAt === null; i++) { await q.waitForTimeout(250); if (i === 4) { froze = await q.evaluate(() => { const L = window.__slice, a = L.renderer.info.render.frame; L.tick(1 / 60, true); L.tick(1 / 60, true); return L.renderer.info.render.frame === a; }); }
      if (await q.evaluate(() => !!document.querySelector('.kz-show .res, .kz-gs .res'))) resAt = (Date.now() - t0) / 1000; }
    const card = await q.evaluate(() => { const P = window.RIDE.swords.state(); return { cK: P.cK, tK: P.tK }; });
    await q.evaluate(() => { const b = [...document.querySelectorAll('.kz-show .res button, .kz-gs .res button')].find((x) => x.textContent.trim() === '戻る'); if (b) b.click(); }); await q.waitForTimeout(700);
    const back3d = await q.evaluate(() => { const L = window.__slice, a = L.renderer.info.render.frame; L.tick(1 / 60, true); return L.renderer.info.render.frame > a; });
    const own0 = await q.evaluate(() => window.RIDE.swords.owned().filter((s) => s.tier === 3).length);
    await q.evaluate(() => window.RIDE.forge.openForge()); await q.waitForTimeout(900);
    const sureBtn = await q.evaluate(() => { const s = document.querySelector('.kz-fg:not(.out)'), b = s && [...s.querySelectorAll('button')].find((x) => /確定の一振りを打つ|確定で打つ/.test(x.textContent)); return b ? { shown: b.offsetParent !== null, text: b.textContent.trim() } : null; });
    const tama0 = await q.evaluate(() => window.RIDE.meta.tama());
    const struck2 = await clickText(q, '確定の一振りを打つ|確定で打つ', '.kz-fg:not(.out)'); await q.waitForTimeout(500);
    const sureShow = await q.evaluate(() => { const st = window.RIDE.forge.cur(); return st ? { sure: !!st.pl.sure, tier: st.pl.best, strikes: st.pl.strikes.length, text: ((document.querySelector('.kz-show .sure') || {}).textContent || '').replace(/\s+/g, ' ') } : null; });
    let res2 = false; for (let i = 0; i < 60 && !res2; i++) { await q.waitForTimeout(250); res2 = await q.evaluate(() => !!document.querySelector('.kz-show .res.on, .kz-gs .res.on')); }
    const resText = await q.evaluate(() => ((document.querySelector('.kz-show .res, .kz-gs .res') || {}).textContent || '').replace(/\s+/g, ' ').slice(0, 120));
    await q.evaluate(() => { const b = [...document.querySelectorAll('.kz-show .res button, .kz-gs .res button')].find((x) => x.textContent.trim() === '戻る'); if (b) b.click(); }); await q.waitForTimeout(800);
    const after = await q.evaluate(() => { const P = window.RIDE.swords.state(), s = document.querySelector('.kz-fg:not(.out)'), b = s && [...s.querySelectorAll('button')].find((x) => /確定の一振りを打つ|確定で打つ/.test(x.textContent)); return { tK: P.tK, tama: window.RIDE.meta.tama(), kokuho: window.RIDE.swords.owned().filter((s) => s.tier === 3).map((s) => s.id), btnShown: !!b && b.offsetParent !== null, noPick: !window.RIDE.forge.openPick && !document.querySelector('.kz-pick') }; });
    log('noskip_sure', { struck: r, showSec: resAt, frozeDuringShow: froze, back3d, card, sureBtn, struck2, sureShow, resText, after, ok: resAt !== null && froze === true && back3d && card.tK >= 1 && !!sureBtn && sureBtn.shown && struck2 && !!sureShow && sureShow.sure && sureShow.tier === 3 && sureShow.strikes === 1 && res2 && after.tK === card.tK - 1 && after.kokuho.length === own0 + 1 && after.tama === tama0 && !after.btnShown && after.noPick && !e4.length, errs: e4.length ? e4.slice(0, 6) : 0 });
    // 9 一覧の格：上の段から並ぶ・段ごとに行の高さが違う（侍刀 44・名刀 56・宝刀 84・国宝刀 148・神器刀 214）・持っていない刀は並ばない・持っていない刀の詳細は開かない
    await q.evaluate(() => { const b = document.querySelector('.kz-fg:not(.out)'); if (b && b._back) b._back(); }); await q.waitForTimeout(600);
    const tiers = await q.evaluate(async () => { const R = window.RIDE, S = R.swords; R.forge.D.unlockAll = true; for (const n of ['朱鞘', '時雨', '凪', '叢雲']) { const s = S.TABLE.find((z) => z.name === n); if (!S.has(s.id)) S.add(s.id); } S.save();
      const L = R.forge.openSwords(); await new Promise((r) => setTimeout(r, 700)); const body = L.querySelector('.body');
      const hs = {}; for (const [k, c] of [['samurai', '.sr'], ['meito', '.mr'], ['houtou', '.hb'], ['kokuhou', '.kp'], ['jingi', '.jp']]) { const e = body.querySelector(c); hs[k] = e ? Math.round(e.getBoundingClientRect().height) : null; }
      const heads = [...body.querySelectorAll('.sh')].map((e) => e.firstChild.textContent), rows = body.querySelectorAll('.rw, .pnl').length, own = S.owned().length;
      const un = S.TABLE.find((z) => !S.has(z.id)), n0 = document.querySelectorAll('#ui > .kz-sheet').length, d = R.forge.openDetail(un.id), n1 = document.querySelectorAll('#ui > .kz-sheet').length;
      return { hs, heads, rows, own, unknown: (body.textContent.match(/？？？|まだ持っていない/g) || []).length, unownedDetail: d === null && n0 === n1 }; });
    log('list_tiers', { tiers, ok: tiers.hs.samurai === 44 && tiers.hs.meito === 56 && tiers.hs.houtou === 84 && tiers.hs.kokuhou === 148 && tiers.hs.jingi === 214 && tiers.heads[0] === '神器刀' && tiers.heads[tiers.heads.length - 1] === '侍刀' && tiers.rows === tiers.own && tiers.unknown === 0 && tiers.unownedDetail && !e4.length, errs: e4.length ? e4.slice(0, 6) : 0 });
    await q.context().close(); });
  // 確定の不具合の回帰（統括、docs/135 §14）
  // 3) 演出を閉じた後に GPU の物が残らない：10 連 3 回・単発 3 回の後の geometries（renderer.info.memory）が始めと同じ
  const { p: pf, errs: ef } = await open(b, 390, 844, 1, 'q=low&seed=7', { init }); await tick(pf, 8); await pf.waitForTimeout(900);
  await step('show_free', async () => { const p = pf, errs = ef; const geo = () => p.evaluate(() => { const r = window.__slice && window.__slice.renderer; return r ? r.info.memory.geometries : -1; });
    const close = async () => { await p.waitForTimeout(300); await p.evaluate(() => { const s = document.querySelector('.kz-gs .skip'); if (s) s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await p.waitForTimeout(900);
      await p.evaluate(() => { const b = [...document.querySelectorAll('.kz-gs .res button')].find((x) => x.textContent.trim() === '戻る'); if (b) b.click(); }); await p.waitForTimeout(500); };
    await close(); const g0 = await geo(), g = [];
    for (let k = 0; k < 3; k++) { await p.evaluate(() => window.RIDE.forge.demo([0, 0, 1, 0, 2, 0, 0, 1, 0, 3])); await close(); g.push(await geo()); }
    for (let k = 0; k < 3; k++) { await p.evaluate(() => window.RIDE.forge.demo([3])); await close(); g.push(await geo()); }
    log('show_free', { g0, g, ok: g0 >= 0 && g.every((x) => x <= g0) && !errs.length }); });
  // 2) 玉鋼を買った後の結果：「今回の獲得」（meta.run.tama）に購入・テスト購入・鍛冶の返しが混ざらず、戦いの物（kill）は数える
  await step('run_tally', async () => { const p = pf; const r = await p.evaluate(() => { const M = window.RIDE.meta; M.runReset(); M.add('tama', 650, 'web-test'); M.add('tama', 120, 'iap'); M.add('tama', 30, 'forge:refund'); M.add('tama', 100, 'dev'); const a = M.run.tama; M.add('tama', 12, 'kill'); M.add('tama', 5, 'sword:kurozaya'); const b = M.run.tama; M.runReset(); return { a, b }; });
    log('run_tally', Object.assign(r, { ok: r.a === 0 && r.b === 17 })); });
  // 6) 払った後に打つのが失敗した時：玉鋼を戻す（R.swords.add を一時的に壊して確かめる）
  await step('buy_undo', async () => { const r = await pf.evaluate(() => { const R = window.RIDE, W = R.swords, add0 = W.add; R.meta.add('tama', 500, 'dev'); const t0 = R.meta.tama(); W.add = () => { throw new Error('qa'); }; let x = null; try { x = R.forge.buy(1); } finally { W.add = add0; } return { t0, t1: R.meta.tama(), x }; });
    log('buy_undo', Object.assign(r, { ok: r.t1 === r.t0 && r.x && r.x.ok === false })); });
  // 1) 続きの品：1 組目で負けた時は、続ける先が無料のもう一度と同じなので出さない（品を減らさない）
  await step('cont_first', async () => { const { p: q, errs: e2 } = await open(b, 390, 844, 1, 'q=low&seed=7&stage=1&autostart&bot=human&cont=3', { init });
    let ok0 = false; for (let i = 0; i < 60 && !ok0; i++) { await q.waitForTimeout(500); ok0 = await q.evaluate(() => { const S = window.RIDE.combat.sim && window.RIDE.combat.sim(); return !!(S && S.contTarget); }); }
    const r = await q.evaluate(() => { const C = window.RIDE.combat, S = C.sim(), fo = S.fightOver, n0 = window.RIDE.cont.n(); S.fightOver = { won: false }; const can = C.canCont(), ct = S.contTarget(), rt = S.restartTarget(), ei = S.ei; S.fightOver = fo; return { ei, ct, rt, can, n0, n1: window.RIDE.cont.n() }; });
    log('cont_first', Object.assign(r, { ok: ok0 && r.ct === r.rt && r.can === false && r.n1 === r.n0 && !e2.length, errs: e2.length ? e2.slice(0, 4) : 0 })); await q.context().close(); });
  // かぶりの演出（docs/135 §15）：単発の初入手・かぶり・上限で拍が違う（かぶりと上限は鋼を打ち込む拍 tHit がある）。スキップしても結果まで行く
  await step('dup_show', async () => { const e0 = ef.length, kinds = {}; for (const [k, r] of [['new', { tier: 0, id: 'kurozaya', isNew: true, togi: 0, refund: 0 }], ['dup', { tier: 0, id: 'mumei', isNew: false, togi: 7, refund: 0 }], ['cap', { tier: 0, id: 'mumei', isNew: false, togi: 100, refund: 10 }], ['dupK', { tier: 3, id: 'kunikuzushi', isNew: false, togi: 2, refund: 0 }]]) {
      const g = await pf.evaluate((r) => { const c = window.RIDE.forge.demo([r.tier], { res: [r] }); return c && c.pl ? { kind: c.pl.kind, tHit: c.pl.tHit, tRes: +c.pl.tRes.toFixed(2) } : null; }, r);
      await pf.waitForTimeout(300); await pf.evaluate(() => { const s = document.querySelector('.kz-gs .skip'); if (s) s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await pf.waitForTimeout(900);
      g.res = await pf.evaluate(() => { const e = document.querySelector('.kz-gs .res.on .ln'); return e ? e.textContent : null; }); await pf.evaluate(() => { const b = [...document.querySelectorAll('.kz-gs .res button')].find((x) => x.textContent.trim() === '戻る'); if (b) b.click(); }); await pf.waitForTimeout(400); kinds[k] = g; }
    const ok = kinds.new.kind === 'new' && kinds.new.tHit < 0 && kinds.dup.kind === 'dup' && kinds.dup.tHit > 0 && kinds.cap.kind === 'cap' && kinds.cap.tHit > 0 && kinds.dupK.kind === 'dup' && kinds.dup.tRes <= 4.5 && kinds.dupK.tRes <= 6 && /研ぎ ＋7/.test(kinds.dup.res || '') && /玉鋼 ＋10/.test(kinds.cap.res || '') && /初入手/.test(kinds.new.res || '');
    log('dup_show', { kinds, ok: ok && ef.length === e0, errs: ef.length > e0 ? ef.slice(e0, e0 + 4) : 0 }); });
  // 10 連のかぶりのまとめ：一覧の行の印（初入手＝輪、かぶり＝山形、上限＝粒）と状態が合い、まとめの数が合う。スキップしても残る。10 連は 8 秒まで
  await step('ten_marks', async () => { const e0 = ef.length, res = [['mumei', 0, 0, 8, 0], ['shigure', 1, 1, 0, 0], ['mumei', 0, 0, 9, 0], ['nagi', 2, 0, 3, 0], ['kurozaya', 0, 1, 0, 0], ['shigure', 1, 0, 1, 0], ['shuzaya', 0, 0, 100, 10], ['nowaki', 0, 1, 0, 0], ['mumei', 0, 0, 10, 0], ['kunikuzushi', 3, 1, 0, 0]].map(([id, tier, nw, togi, refund]) => ({ id, tier, isNew: !!nw, togi, refund }));
    const g = await pf.evaluate((res) => { const c = window.RIDE.forge.demo(res.map((r) => r.tier), { res }); return c && c.pl ? { tEnd: +c.pl.tEnd.toFixed(2), ups: c.pl.ups.length } : null; }, res);
    await pf.waitForTimeout(300); await pf.evaluate(() => { const s = document.querySelector('.kz-gs .skip'); if (s) s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await pf.waitForTimeout(1000);
    const L = await pf.evaluate(() => { const l = document.querySelector('.kz-gs .res.list.on'); return l ? { mk: [...l.querySelectorAll('.row .mk')].map((m) => m.className.replace('mk ', '')), sum: [...l.querySelectorAll('.sum > span')].map((x) => x.textContent) } : null; });
    await pf.evaluate(() => { const b = [...document.querySelectorAll('.kz-gs .res button')].find((x) => x.textContent.trim() === '戻る'); if (b) b.click(); }); await pf.waitForTimeout(400);
    const want = res.map((r) => (r.isNew ? 'new' : r.refund ? 'cap' : 'up'));
    log('ten_marks', { g, L, ok: !!g && !!L && g.tEnd <= 8 && g.ups === 6 && JSON.stringify(L.mk) === JSON.stringify(want) && L.sum.length === 3 && /^4/.test(L.sum[0]) && /^5/.test(L.sum[1]) && /^1/.test(L.sum[2]) && ef.length === e0 }); });
  await pf.context().close();
  // 割合の表の鍵（docs/135 §16）：ステージ 1 だけクリアの時、宝刀・国宝刀・神器刀の欄に鍵と「ステージ n」。提供割合の画面にも 5 段とも出る。解けた時は、鍛冶に入った最初の 1 回だけ鍵が外れる
  await step('rate_lock', async () => { const mk = (cl, seen) => `(() => { if (window.name === 'kz-qa') return; window.name = 'kz-qa'; try { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: ${JSON.stringify(cl)}, st: {}, skills: { mawari: 1 } })); ${seen ? `localStorage.setItem('kazekiri.forge.open.v1', '${JSON.stringify(seen)}');` : ''} } catch (e) {} })();`;
    const { p: q1, errs: e1 } = await open(b, 390, 844, 1, 'q=low&seed=7', { init: mk({ 1: 1 }) }); await tick(q1, 8); await q1.waitForTimeout(600);
    const a = await q1.evaluate(() => { window.RIDE.forge.openForge(); const cells = [...document.querySelectorAll('.kz-fg .rt5 > div')].map((d) => ({ t: +d.dataset.t, lock: !!d.querySelector('.lkm'), txt: d.textContent.replace(/\s+/g, '') })); return { cells, un: window.RIDE.forge.unlocked() }; });
    const rr = await q1.evaluate(() => { window.RIDE.forge.openRates(); return [...document.querySelectorAll('.kz-rates summary')].map((d) => ({ lock: !!d.querySelector('.lkm'), txt: d.textContent.replace(/\s+/g, '') })); });
    await q1.context().close();
    const { p: q2, errs: e2 } = await open(b, 390, 844, 1, 'q=low&seed=7', { init: mk({ 1: 1, 2: 1, 3: 1 }, [0, 1, 2]) }); await tick(q2, 8); await q2.waitForTimeout(600);
    const u = await q2.evaluate(() => { window.RIDE.forge.openForge(); const r = { un: window.RIDE.forge.unlocked(), fly: document.querySelectorAll('.kz-fg .rt5 [data-t="3"] .lkm.fly').length, lock3: !!document.querySelector('.kz-fg .rt5 [data-t="3"] b .lkm'), seen: localStorage.getItem('kazekiri.forge.open.v1') }; return r; });
    await q2.evaluate(() => { const b = [...document.querySelectorAll('.kz-fg button')].find((x) => /戻る/.test(x.textContent)); if (b) b.click(); }); await q2.waitForTimeout(500);
    const u2 = await q2.evaluate(() => { window.RIDE.forge.openForge(); return window.RIDE.forge.unlocked(); }); await q2.context().close();
    const L = (t) => a.cells.find((c) => c.t === t) || {};
    const ok = L(0).lock === false && L(1).lock === false && L(2).lock && /ステージ2/.test(L(2).txt) && L(3).lock && /ステージ3/.test(L(3).txt) && L(4).lock && /ステージ5/.test(L(4).txt) && rr.length === 5 && rr.filter((x) => x.lock).length === 3 && a.un === 0 && u.un === 1 && u.fly === 1 && !u.lock3 && u2 === 1 && !e1.length && !e2.length;
    log('rate_lock', { a, rr, u, u2, ok, errs: (e1.length + e2.length) ? e1.concat(e2).slice(0, 4) : 0 }); });
  fs.writeFileSync(path.join(process.env.QA_OUT || path.join(SLICE2, 'shots'), 'qa_forge.json'), JSON.stringify(out, null, 1)); await b.close();
})();
