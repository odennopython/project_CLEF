// 通し試験（docs/115）：成長と通貨の画面（docs/117）の流れ。node tools/qa_meta.js [A|B|C]（省略＝全部）   環境変数 QA_OUT（結果の置き場）・DUEL（A の始める戦い、既定 11＝ボス）
//   A クリア → 結果の画面：?stage=1&duel=N から bot で勝ち切り、.mt-res.clear が出る・経験値と玉鋼が増える・触れると飛ばせる・もう一度で先へ進む（例外 0）
//   B 負け → 結果の画面：撃破の経験値を 1 回足してから、受ける傷を大きくして負ける → 負けの記録の下に .mt-res.lose が出る → 「もう一度」で戦いが始め直る
//   C 玉鋼を買う：ホームの玉鋼（aria-label=玉鋼を買う）→ 包み 4 つ → ブラウザは「テスト購入（無料）」で玉鋼が増える（GA、docs/135）→ 戻るでホーム。?dev でも買えて玉鋼が増える
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const want = (process.argv[2] || 'ABCDEFG').toUpperCase(), out = []; const log = (k, v) => { out.push(Object.assign({ k }, v)); console.log(k, JSON.stringify(v)); };
const step = async (k, f) => { try { await f(); } catch (e) { log(k, { ok: false, why: String(e.message || e).split('\n')[0].slice(0, 300) }); } };
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const metaOf = (p) => p.evaluate(() => { const M = window.RIDE.meta; return M ? { lv: M.lv(), xp: M.xp(), tama: M.tama(), res: M.resState ? (M.resState() ? { kind: M.resState().kind, done: M.resState().done } : null) : 'no-resState' } : null; });
const initC = `(() => { if (window.name === 'kz-qa') return; window.name = 'kz-qa'; try { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1 }, st: {}, skills: { mawari: 1 }, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } })); localStorage.setItem('kazekiri.meta.v1', JSON.stringify({ v: 1, lv: 2, xp: 10, total: 60, tama: 40, first: { 1: 1 }, ms: {}, ringBest: 0, bought: 0 })); } catch (e) {} })();`;   // 買う画面：Lv・玉鋼はホームに最初に増えた時から出る（docs/125 §15）ので、少し持っている人で始める
const init = `(() => { if (window.name === 'kz-qa') return; window.name = 'kz-qa'; try { localStorage.clear(); sessionStorage.clear(); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1 }, st: {}, skills: { mawari: 1 }, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } })); } catch (e) {} })();`;
(async () => { const b = await launch();
  if (want.includes('A')) await step('clear_result', async () => {
    const { p, errs } = await open(b, 390, 844, 1, `stage=1&duel=${process.env.DUEL || 11}&autostart&bot=human&seed=7&q=low&noteach`, { init });
    const m0 = await metaOf(p); let t = 0, ph = '';
    while (t < 400) { await tick(p, 16); t += 16 / 60; ph = await p.evaluate(() => window.RIDE.state.phase); if (ph === 'clear') break;
      await p.evaluate(() => { const L = window.__slice, el = document.querySelector('#ui .res'); if (L.R.state.phase === 'over' && el && el._go && L.R.time.real - L.R.ui._resAt > 1.0) el._go(); }); }
    if (ph !== 'clear') throw new Error('クリアに届かない（' + t.toFixed(0) + ' 秒、phase ' + ph + '）');
    for (let i = 0; i < 10; i++) { await tick(p, 12); await p.waitForTimeout(40); }   // 2 秒：結果の画面は 1.4 秒たってから触れを受ける
    const shown = await p.evaluate(() => !!document.querySelector('.mt-res.clear')); const r1 = await metaOf(p);
    await p.mouse.click(195, 600); await p.waitForTimeout(100); await tick(p, 4); const afterSkip = await metaOf(p);
    for (let i = 0; i < 30; i++) { await tick(p, 10); await p.waitForTimeout(30); }
    const nav = p.waitForEvent('framenavigated', { timeout: 15000 }).then((f) => f.url().replace(/^.*\?/, '?')).catch(() => null);
    const went = await p.evaluate(() => { const el = document.querySelector('#ui .res') || document.querySelector('#ui .stclear'); if (el && el._go) { el._go(); return 'go'; } return 'no-go'; });
    for (let i = 0; i < 40; i++) { await tick(p, 10).catch(() => {}); await p.waitForTimeout(60); }
    const url = await nav; const after = await p.evaluate(() => ({ phase: window.RIDE.state.phase, kind: window.RIDE.home && window.RIDE.home.kind && window.RIDE.home.kind() })).catch((e) => 'nav ' + e.message.slice(0, 60));
    log('clear_result', { gameSec: +t.toFixed(1), m0, atClear: r1, shown, afterSkip, went, navTo: url, after, ok: shown && r1.xp + r1.lv * 1e6 > m0.xp + m0.lv * 1e6 && r1.tama > m0.tama && afterSkip.res && afterSkip.res.done && !errs.length, errs: errs.length ? errs.slice(0, 8) : 0 });
    await p.context().close(); });
  if (want.includes('B')) await step('lose_result', async () => {
    const { p, errs } = await open(b, 390, 844, 1, 'stage=1&duel=2&autostart&bot=masher&seed=3&q=low&noteach', { init });
    await p.evaluate(() => { const M = window.RIDE.meta; M.add('xp', 30, 'kill'); M.add('tama', 10, 'kill'); window.RIDE.combat.CFG.K.dmg = 60; });
    let t = 0, ph = ''; while (t < 120) { await tick(p, 16); t += 16 / 60; ph = await p.evaluate(() => window.RIDE.state.phase); if (ph === 'over') break; }
    if (ph !== 'over') throw new Error('負けに届かない（phase ' + ph + '）');
    for (let i = 0; i < 40; i++) { await tick(p, 10); await p.waitForTimeout(40); }
    const shown = await p.evaluate(() => !!document.querySelector('.mt-res.lose')); const r = await metaOf(p);
    const again = await p.evaluate(() => { const b = [...document.querySelectorAll('#ui button, .kz-lose button, [data-kind] button')].find((x) => /もう一度/.test(x.textContent)); if (b) { b.click(); return 'button'; } const el = document.querySelector('#ui .res'); if (el && el._go) { el._go(); return '_go'; } return null; });
    const tA = Date.now(), gA = await p.evaluate(() => window.RIDE.time.real); let tGo = null;   // 負けの「もう一度」から次の遊びが動く（intro か duel）までの秒（実時間と遊びの時間。docs/128 §20）
    let st = null; for (let i = 0; i < 40; i++) { await tick(p, 10); await p.waitForTimeout(40); st = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return { phase: window.RIDE.state.phase, ei: S ? S.ei : -1, restarts: S ? S.restarts || 0 : 0 }; }); if (st.phase === 'duel' || st.phase === 'intro') { tGo = { realSec: +((Date.now() - tA) / 1000).toFixed(2), gameSec: +((await p.evaluate(() => window.RIDE.time.real)) - gA).toFixed(2) }; break; } }
    log('lose_result', { gameSec: +t.toFixed(1), shown, meta: r, again, after: st, againToPlay: tGo, ok: shown && !!again && (st.phase === 'duel' || st.phase === 'intro') && !errs.length, errs: errs.length ? errs.slice(0, 8) : 0 });
    await p.context().close(); });
  if (want.includes('C')) for (const dev of [false, true]) await step('shop' + (dev ? '_dev' : ''), async () => {
    const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7' + (dev ? '&dev' : ''), { init: initC }); await tick(p, 8); await p.waitForTimeout(900);
    const m0 = await metaOf(p);
    const opened = await p.evaluate(() => { const b = document.querySelector('.kz-home [aria-label$="玉鋼を買う"], .kz-home [aria-label$="玉鋼の購入"]') || document.querySelector('[aria-label$="玉鋼を買う"], [aria-label$="玉鋼の購入"]'); if (!b) return false; b.click(); return true; });
    if (!opened) throw new Error('ホームに玉鋼の入口（aria-label=玉鋼を買う）が無い'); await p.waitForTimeout(700);
    const sheet = await p.evaluate(() => { const s = document.querySelector('.mt-shop'); return s ? { packs: s.querySelectorAll('.pk:not(.cont)').length, buys: s.querySelectorAll('.pk:not(.cont) .buy').length, cont: s.querySelectorAll('.pk.cont').length, contBuy: s.querySelectorAll('.pk.cont .buy').length, prices: [...s.querySelectorAll('.buy b')].map((x) => x.textContent), msg: (s.querySelector('.msg') || {}).textContent } : null; });
    if (!sheet) throw new Error('買う画面（.mt-shop）が出ない');
    // Web（開発者モードでない）は買う列を出さない（docs/125 §14）。押す物が無いので押さない
    if (sheet.buys) { await p.evaluate(() => document.querySelector('.mt-shop .buy').click()); await p.waitForTimeout(800); await tick(p, 4); }
    const res = await p.evaluate(() => ({ btn: (document.querySelector('.mt-shop .buy') || {}).textContent || null, msg: document.querySelector('.mt-shop .msg').textContent })); const m1 = await metaOf(p);
    const back = await p.evaluate(() => { const b = [...document.querySelectorAll('.mt-shop button')].find((x) => /戻る/.test(x.textContent) || x.getAttribute('aria-label') === '戻る'); if (!b) return false; b.click(); return true; });
    await p.waitForTimeout(800); await tick(p, 4); const home = await p.evaluate(() => ({ kind: window.RIDE.home.kind(), shop: !!document.querySelector('.mt-shop:not(.out)') }));
    const gained = m1.tama - m0.tama;
    log('shop' + (dev ? '_dev' : ''), { sheet, res, gained, back, home, ok: sheet.packs === 4 && sheet.cont === 1 && sheet.contBuy === (dev ? 1 : 0) && (dev ? gained > 0 && sheet.buys === 4 : gained > 0 && sheet.buys === 4 && /テスト購入（無料）/.test(sheet.msg))   /* GA（docs/135）：ブラウザはテスト購入（無料）で何回でも足せる */ && back && home.kind === 'home' && !errs.length, errs: errs.length ? errs.slice(0, 8) : 0 });
    await p.context().close(); });
  // D 命 ＋1 と復活の札の順（docs/01 2026-12-11）：国宝刀（?sword=kunikuzushi）と札 1 枚（?cont=1）で、受ける傷を大きくして倒れる。
  //   1 回目：負けにならず、その場で起き上がる（revive → reviveRise → reviveUp の後に体力は満ちる・命 ＋1 の残りは 0）。2 回目：負けの画面に「復活する」が出る → 押すと同じ戦いから続く（札は 0）
  if (want.includes('D')) await step('life_order', async () => {
    const { p, errs } = await open(b, 390, 844, 1, 'stage=1&duel=2&autostart&bot=masher&seed=3&q=low&noteach&sword=kunikuzushi&cont=1', { init });
    const life0 = await p.evaluate(() => window.RIDE.combat.lifeLeft());
    await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 60; window.__rv = []; window.RIDE.bus.on('k', (e) => { if (e && (e.type === 'revive' || e.type === 'defeat')) window.__rv.push(e.type); }); });
    let t = 0, ph = '', rv = null; while (t < 120) { await tick(p, 16); t += 16 / 60; ph = await p.evaluate(() => window.RIDE.state.phase); if (!rv) rv = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S && S.revives && !S.rv ? { ei: S.ei, P: S.p.P, left: window.RIDE.combat.lifeLeft(), phase: window.RIDE.state.phase } : null; }); if (ph === 'over') break; }
    if (ph !== 'over') throw new Error('負けに届かない（phase ' + ph + '）');
    for (let i = 0; i < 30; i++) { await tick(p, 10); await p.waitForTimeout(40); }
    const lose = await p.evaluate(() => { const b = document.querySelector('.kz-lose .acts .cont'); return { ev: window.__rv.slice(), contBtn: b ? b.textContent.trim() : null, n: window.RIDE.cont.n(), ei: window.RIDE.combat.sim().ei }; });
    const used = await p.evaluate(() => window.RIDE.home.loseCont());
    let st = null; for (let i = 0; i < 40; i++) { await tick(p, 10); await p.waitForTimeout(40); st = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return { phase: window.RIDE.state.phase, ei: S ? S.ei : -1, conts: S ? S.conts || 0 : 0, n: window.RIDE.cont.n(), left: window.RIDE.combat.lifeLeft() }; }); if (st.phase === 'duel' || st.phase === 'intro') break; }
    log('life_order', { life0, revive: rv, lose, used, after: st, ok: life0 === 1 && !!rv && rv.P === 0 && rv.left === 0 && rv.phase === 'duel' && lose.ev[0] === 'revive' && lose.ev[1] === 'defeat' && /復活する/.test(lose.contBtn || '') && used && st.conts === 1 && st.n === 0 && st.ei === lose.ei && (st.phase === 'duel' || st.phase === 'intro') && !errs.length, errs: errs.length ? errs.slice(0, 8) : 0 });
    await p.context().close(); });
  // D2 神器刀の命 ＋2（オーナー 2026-12-15、docs/183）：八咫（神器刀）で、倒れる → 起き上がる（残り 1）→ 倒れる → 起き上がる（残り 0）→ 負け、の順。国宝刀（國崩し）は上の life_order のまま 1 回
  if (want.includes('D')) await step('life_order2', async () => {
    const { p, errs } = await open(b, 390, 844, 1, 'stage=1&duel=2&autostart&bot=masher&seed=3&q=low&noteach&sword=yata&cont=1', { init });
    const life0 = await p.evaluate(() => window.RIDE.combat.lifeLeft()), info = await p.evaluate(() => { const W = window.RIDE.swords; const f = W.lifeInfo && W.lifeInfo('yata'), k = W.lifeInfo && W.lifeInfo('kunikuzushi'); return { jingi: f && f.short, kokuhou: k && k.short, text: f && f.text }; });
    await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 60; window.__rv = []; window.RIDE.bus.on('k', (e) => { if (e && (e.type === 'revive' || e.type === 'defeat')) window.__rv.push(e.type + (e.type === 'revive' ? ':' + e.left : '')); }); });
    let t = 0, ph = ''; while (t < 150) { await tick(p, 16); t += 16 / 60; ph = await p.evaluate(() => window.RIDE.state.phase); if (ph === 'over') break; }
    const ev = await p.evaluate(() => window.__rv.slice()), used = await p.evaluate(() => window.RIDE.combat.sim().lifeUsed);
    log('life_order2', { life0, info, ev, used, ok: life0 === 2 && info.jingi === '＋2' && info.kokuhou === '＋1' && /2 回/.test(info.text || '') && ev.join(',') === 'revive:1,revive:0,defeat' && used === 2 && ph === 'over' && !errs.length, errs: errs.length ? errs.slice(0, 8) : 0 });
    await p.context().close(); });
  // E 復活の札が遊びで手に入る（docs/01 2026-12-11）：まだクリアしていないステージ 2 の初めてのクリアで 1 枚（2 回目のクリアでは増えない）、エンドレスの自己最高が 5 層の節目を越えると 1 枚。
  //   結果の画面に札の行（.mt-cont）が出て、演出の終わりに灯る（.on）
  if (want.includes('E')) await step('cont_earn', async () => {
    const { p, errs } = await open(b, 390, 844, 1, 'stage=2&q=low&seed=7&noteach&cont=0', { init }); await tick(p, 8);
    const n0 = await p.evaluate(() => window.RIDE.cont.n());
    await p.evaluate(() => window.RIDE.bus.emit('stage:clear', {})); for (let i = 0; i < 4; i++) { await tick(p, 4); await p.waitForTimeout(40); }
    const n1 = await p.evaluate(() => window.RIDE.cont.n()), row = await p.evaluate(() => !!document.querySelector('.mt-res .mt-cont'));
    await p.evaluate(() => window.RIDE.meta.resultSkip()); await p.waitForTimeout(200); const lit = await p.evaluate(() => !!document.querySelector('.mt-res .mt-cont.on'));
    await p.evaluate(() => window.RIDE.bus.emit('stage:clear', {})); await p.waitForTimeout(100); const n2 = await p.evaluate(() => window.RIDE.cont.n());
    await p.evaluate(() => { window.RIDE.bus.emit('ring:layer', { layer: 4 }); window.RIDE.bus.emit('ring:layer', { layer: 5 }); window.RIDE.bus.emit('ring:layer', { layer: 5 }); }); const n3 = await p.evaluate(() => window.RIDE.cont.n());
    log('cont_earn', { n0, first: n1, row, lit, again: n2, ring5: n3, ok: n1 === n0 + 1 && row && lit && n2 === n1 && n3 === n2 + 1 && !errs.length, errs: errs.length ? errs.slice(0, 8) : 0 });
    await p.context().close(); });
  // F 試し遊び（Web）の札は何枚でも（docs/134 §10）：Web は 2 回続けて「続ける」が使え、数は減らない（無限の印）。
  //   アプリの決まり（?contnative=1、数は ?cont=3）では、1 回使うと同じ挑戦ではもう出ない（数は 1 減る）
  if (want.includes('F')) for (const nat of [false, true]) await step('cont_' + (nat ? 'native' : 'web'), async () => {
    const { p, errs } = await open(b, 390, 844, 1, 'stage=1&duel=2&autostart&seed=3&q=low&noteach' + (nat ? '&contnative=1&cont=3' : ''), { init });
    await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 60; });
    const die = async () => { let t = 0, ph = ''; while (t < 120) { await tick(p, 16); t += 16 / 60; ph = await p.evaluate(() => window.RIDE.state.phase); if (ph === 'over') break; } for (let i = 0; i < 30; i++) { await tick(p, 10); await p.waitForTimeout(30); } return ph; };
    const look = () => p.evaluate(() => { const b = document.querySelector('.kz-lose .acts .cont'); return { btn: !!b, inf: !!(b && b.querySelector('svg.inf')), n: window.RIDE.cont.n(), free: !!window.RIDE.cont.free }; });
    const back = async () => { for (let i = 0; i < 40; i++) { await tick(p, 10); await p.waitForTimeout(30); const ph = await p.evaluate(() => window.RIDE.state.phase); if (ph === 'duel' || ph === 'intro') return ph; } return null; };
    const r = []; for (let k = 0; k < 2; k++) { const ph = await die(); const l = await look(); const used = l.btn ? await p.evaluate(() => window.RIDE.home.loseCont()) : false; const ph2 = used ? await back() : null; r.push(Object.assign({ ph }, l, { used, back: ph2 })); if (!used) break; }
    const conts = await p.evaluate(() => (window.RIDE.combat.sim() || {}).conts || 0);
    const ok = nat ? r[0].btn && r[0].used && !r[0].free && r[1] && !r[1].btn && r[1].n === 2 && conts === 1 : r.length === 2 && r.every((x) => x.btn && x.inf && x.used && x.back && x.free && x.n === Infinity) && conts === 2;
    log('cont_' + (nat ? 'native' : 'web'), { r: r.map((x) => Object.assign(x, { n: x.n === Infinity ? 'inf' : x.n })), conts, ok: ok && !errs.length, errs: errs.length ? errs.slice(0, 8) : 0 });
    await p.context().close(); });
  // G 有償と無償の玉鋼（docs/171 §1.5）：paid の欄が無い前の保存（玉鋼 500）を読むと、全部が無償になる。開発者の口で有償を 650 足し、200 使う。
  //   有償から使う順（既定）では有償が 450・無償が 500、?tamaorder=free では無償が 300・有償が 650。読み直しても内訳が残る。打ち損じの戻し（forge:undo）は同じ内訳に戻す
  if (want.includes('G')) for (const ord of ['', 'free']) await step('tama_wallet' + (ord ? '_' + ord : ''), async () => {
    const old = JSON.stringify({ v: 1, lv: 7, xp: 10, total: 900, tama: 500, first: { 1: 1 }, ms: {}, ringBest: 0, bought: 0, tipStat: 1 });
    const initG = `(() => { if (sessionStorage.getItem('kz-qa-g')) return; sessionStorage.setItem('kz-qa-g', '1'); try { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', JSON.stringify({ v: 1, cleared: { 1: 1 }, st: {}, skills: {}, shown: { cut: 1 }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } })); localStorage.setItem('kazekiri.meta.v1', ${JSON.stringify(old)}); } catch (e) {} })();`;
    const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7' + (ord ? '&tamaorder=' + ord : ''), { init: initG }); await tick(p, 8);
    const W = () => p.evaluate(() => window.RIDE.meta.wallet());
    const w0 = await W(); await p.evaluate(() => window.RIDE.meta.dev.addPaid(650)); const w1 = await W();
    await p.evaluate(() => window.RIDE.meta.spend(200, 'qa')); const w2 = await W();
    await p.evaluate(() => { window.RIDE.meta.spend(50, 'forge'); window.RIDE.meta.add('tama', 50, 'forge:undo'); }); const w3 = await W();
    await p.reload(); await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 200000 }); await tick(p, 8); const w4 = await W();
    const saved = await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('kazekiri.meta.v1') || '{}'); return { tama: o.tama, paid: o.paid }; });
    const want2 = ord === 'free' ? { paid: 650, free: 300 } : { paid: 450, free: 500 };
    const ok = w0.paid === 0 && w0.free === 500 && w1.paid === 650 && w1.total === 1150 && w2.paid === want2.paid && w2.free === want2.free && w3.paid === w2.paid && w3.free === w2.free && w4.paid === w2.paid && w4.total === w2.total && saved.paid === w2.paid && saved.tama === w2.total;
    log('tama_wallet' + (ord ? '_' + ord : ''), { migrated: w0, addPaid: w1, spent200: w2, undo: w3, reload: w4, saved, ok: ok && !errs.length, errs: errs.length ? errs.slice(0, 8) : 0 });
    await p.context().close(); });
  fs.writeFileSync(path.join(process.env.QA_OUT || path.join(SLICE2, 'shots'), 'qa_meta.json'), JSON.stringify(out, null, 1)); await b.close();
})();
