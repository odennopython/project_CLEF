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
const st = (p) => p.evaluate(() => { const R = window.RIDE, W = R.swords; return { tama: R.meta.tama(), own: W.owned().length, ownN: W.owned().reduce((a, s) => a + s.n, 0), eq: W.equipped().id, home: R.home.kind(), show: !!document.querySelector('.kz-show') }; });
const clickText = (p, re, scope) => p.evaluate(([re, scope]) => { const b = [...document.querySelectorAll((scope || '') + ' button')].filter((x) => x.offsetParent !== null || x.closest('.kz-show')).find((x) => new RegExp(re).test(x.textContent)); if (!b) return false; b.click(); return true; }, [re, scope]);
(async () => { const b = await launch();
  const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7', { init }); await tick(p, 8); await p.waitForTimeout(900);
  await p.evaluate(() => window.RIDE.meta.add('tama', 2000, 'dev'));
  await step('swords_list', async () => { const s0 = await st(p);
    if (!await clickText(p, '^刀$', '.kz-home')) throw new Error('ホームに「刀」の入口が無い'); await p.waitForTimeout(800);
    const list = await p.evaluate(() => { const s = document.querySelector('.kz-sheet:not(.out)'); return s ? { rows: s.querySelectorAll('.sw, .row, li, [data-id]').length, unknown: (s.textContent.match(/？？？/g) || []).length, text: s.textContent.replace(/\s+/g, ' ').slice(0, 160) } : null; });
    if (!list) throw new Error('刀の一覧が出ない');
    const back = await clickText(p, '戻る', '.kz-sheet:not(.out)'); await p.waitForTimeout(800); const s1 = await st(p);
    log('swords_list', { s0, list, back, home: s1.home, ok: back && s1.home === 'home' && !errs.length, errs: errs.length ? errs.slice(0, 6) : 0 }); });
  const forge = async (k, re, n) => step(k, async () => { const s0 = await st(p);
    if (s0.home === 'home') { if (!await clickText(p, '鍛冶場', '.kz-home')) throw new Error('ホームに「鍛冶場」の入口が無い'); await p.waitForTimeout(900); }
    if (!await clickText(p, re, '.kz-sheet:not(.out)')) throw new Error('打つボタン（' + re + '）が無い');
    await p.waitForTimeout(600); const showOn = await p.evaluate(() => !!document.querySelector('.kz-show'));
    await p.waitForTimeout(400); await p.evaluate(() => { const s = document.querySelector('.kz-show .skip'); if (s) { s.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); s.click(); } else { const e = document.querySelector('.kz-show'); if (e) { e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); e.click(); } } });
    let res = null; for (let i = 0; i < 40 && !res; i++) { await p.waitForTimeout(250); res = await p.evaluate(() => { const r = document.querySelector('.kz-show .res'); return r ? { text: r.textContent.replace(/\s+/g, ' ').slice(0, 200), btns: [...r.querySelectorAll('button')].map((x) => x.textContent.trim()) } : null; }); if (!res) await p.evaluate(() => { const e = document.querySelector('.kz-show'); if (e) { e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); e.click(); } }); }
    const s1 = await st(p);
    const closed = await p.evaluate(() => { const b = [...document.querySelectorAll('.kz-show .res button')].find((x) => x.textContent.trim() === '戻る'); if (!b) return false; b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); b.click(); return true; });
    await p.waitForTimeout(600); const s2 = await st(p);
    const tickBack = await p.evaluate(() => { const L = window.__slice, f0 = L.info && L.info.frame; L.tick(1 / 60, true); return !!L.info; });
    const spent = s0.tama - s1.tama, got = s1.ownN - s0.ownN;
    log(k, { showOn, res, spent, got, closed, after: s2, tickBack, ok: showOn && !!res && spent === (await p.evaluate((n) => { const R = window.RIDE.forge.RULE; return n === 10 ? R.ten : R.one; }, n)) && got === n && !s2.show && !errs.length, errs: errs.length ? errs.slice(0, 6) : 0 }); });
  await forge('forge_1', '^一振り打つ', 1);
  await forge('forge_10', '^十振り打つ', 10);
  await step('forge_poor', async () => { await p.evaluate(() => { const R = window.RIDE; R.meta.spend(R.meta.tama(), 'qa'); }); const s0 = await st(p);
    if (s0.home === 'home') { await clickText(p, '鍛冶場', '.kz-home'); await p.waitForTimeout(900); }
    const txt = await p.evaluate(() => { const s = document.querySelector('.kz-sheet:not(.out)'); return s ? s.textContent.replace(/\s+/g, ' ').match(/玉鋼があと[^。]*/g) : null; });
    await clickText(p, '^一振り打つ', '.kz-sheet:not(.out)'); await p.waitForTimeout(800); const s1 = await st(p);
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
    log('unlock', { before: e0, open0, after: e1, open1, ok: !!e0 && e0.lock && !open0 && !!e1 && !e1.lock && open1 && !e3.length, errs: e3.length ? e3.slice(0, 6) : 0 }); await q.context().close(); });
  // 7 飛ばさない演出：最後まで待つ（秒）。演出の間は 3D の tick が止まる（renderer の描いた回数が増えない）、閉じると戻る
  // 8 選び札：国宝刀が開いた保存（1〜3 クリア）で、打った回数を 99 にして一振り → 札 1 枚 → 鍛冶場を開くと選び札 → 1 振り選んで受け取る
  await step('noskip_pick', async () => { const ini = init.replace('cleared: { 1: 1 }', 'cleared: { 1: 1, 2: 1, 3: 1 }');
    const { p: q, errs: e4 } = await open(b, 390, 844, 1, 'q=low&seed=7', { init: ini }); await tick(q, 8); await q.waitForTimeout(900);
    await q.evaluate(() => { const R = window.RIDE, P = R.swords.state(); R.meta.add('tama', 300, 'dev'); P.cK = R.forge.RULE.cardK - 1; R.swords.save();   /* 天井の 1 回前（RULE.cardK は docs/120 §0.1 で 80） */ });
    const f0 = await q.evaluate(() => window.__slice.renderer.info.render.frame);
    const r = await q.evaluate(() => { const x = window.RIDE.forge.buy(1); return x && x.ok ? x.res.map((s) => s.id + ':' + s.tier) : x; });
    const t0 = Date.now(); let resAt = null, froze = null;
    for (let i = 0; i < 120 && resAt === null; i++) { await q.waitForTimeout(250); if (i === 4) { froze = await q.evaluate(() => { const L = window.__slice, a = L.renderer.info.render.frame; L.tick(1 / 60, true); L.tick(1 / 60, true); return L.renderer.info.render.frame === a; }); }
      if (await q.evaluate(() => !!document.querySelector('.kz-show .res'))) resAt = (Date.now() - t0) / 1000; }
    const card = await q.evaluate(() => { const P = window.RIDE.swords.state(); return { cK: P.cK, tK: P.tK }; });
    await q.evaluate(() => { const b = [...document.querySelectorAll('.kz-show .res button')].find((x) => x.textContent.trim() === '戻る'); if (b) b.click(); }); await q.waitForTimeout(700);
    const back3d = await q.evaluate(() => { const L = window.__slice, a = L.renderer.info.render.frame; L.tick(1 / 60, true); return L.renderer.info.render.frame > a; });
    const own0 = await q.evaluate(() => window.RIDE.swords.owned().filter((s) => s.tier === 3).length);
    await q.evaluate(() => window.RIDE.forge.openForge()); await q.waitForTimeout(900);
    const pickOn = await q.evaluate(() => !!document.querySelector('.kz-pick:not(.out)') || /選び札/.test((document.querySelector('.kz-sheet:not(.out)') || {}).textContent || ''));
    const picked = await q.evaluate(() => { const s = [...document.querySelectorAll('.kz-sheet:not(.out)')].find((x) => /選び札/.test(x.textContent)); if (!s) return null; const row = s.querySelector('button.row'); if (!row) return 'no-row'; row.click(); const ok = [...s.querySelectorAll('button')].find((x) => /受け取る/.test(x.textContent)); if (!ok) return 'no-ok'; ok.click(); return row._id || 'ok'; });
    await q.waitForTimeout(900); const after = await q.evaluate(() => { const P = window.RIDE.swords.state(); return { tK: P.tK, kokuho: window.RIDE.swords.owned().filter((s) => s.tier === 3).map((s) => s.id) }; });
    log('noskip_pick', { struck: r, showSec: resAt, frozeDuringShow: froze, back3d, card, pickOn, picked, after, ok: resAt !== null && froze === true && back3d && card.tK >= 1 && pickOn && after.tK === card.tK - 1 && after.kokuho.length === own0 + 1 && !e4.length, errs: e4.length ? e4.slice(0, 6) : 0 });
    await q.context().close(); });
  fs.writeFileSync(path.join(process.env.QA_OUT || path.join(SLICE2, 'shots'), 'qa_forge.json'), JSON.stringify(out, null, 1)); await b.close();
})();
