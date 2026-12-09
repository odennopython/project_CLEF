// 通し試験（docs/115）：刀と鍛冶場（docs/119、js/swords.js・forge.js）。node tools/qa_forge.js   環境変数 QA_OUT（結果の置き場）
//   保存：ステージ 1 クリア済み（鍛冶場が開く）・玉鋼 2000 を足す。
//   1 ホーム → 入口「刀」→ 刀の一覧（行の数）→ 戻る
//   2 ホーム → 入口「鍛冶場」→ 「一振り打つ」→ 演出（.kz-show）→ 飛ばす → 結果 → 戻る：玉鋼 −100、持ち物が増える、演出の後に 3D の tick が戻る
//   3 「十振り打つ」→ 10 振り、玉鋼 −900、出た段の内訳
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
    log(k, { showOn, res, spent, got, closed, after: s2, tickBack, ok: showOn && !!res && spent === (n === 10 ? 900 : 100) && got === n && !s2.show && !errs.length, errs: errs.length ? errs.slice(0, 6) : 0 }); });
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
  fs.writeFileSync(path.join(process.env.QA_OUT || path.join(SLICE2, 'shots'), 'qa_forge.json'), JSON.stringify(out, null, 1)); await b.close();
})();
