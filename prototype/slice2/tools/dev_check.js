// 開発者モードの検査（docs/78 §45）：node tools/dev_check.js [A|B|C|D]（省略＝全部）
//   A 操作盤が出る（?dev）・大きさ・ボタンの高さ・画像（shots/dev_panel*.png）
//   B 途中から始める：ステージ 3 組 6／ステージ 1 組 5 の 2 人目／ステージ 4 組 6／ステージ 5 ボス／ステージ 2 組 8／環 → 風・景色・宵・街の灯・組・技・チェックポイント
//   C 隅の長押し（タッチ）：1 秒で開く・短い触れでは開かない・動かせば開かない（戦いへ flick が渡る）・開いた間に戦いが何も受けない・閉じる
//   D 通常起動に影響しない：?dev なしの描画呼び出し・三角形（同じ seed・同じコマ数）。dev.js あり／なしの比べは、git stash で外した版の出力と並べる
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const which = (process.argv[2] || 'ABCD').toUpperCase(), shot = (p, n) => p.screenshot({ path: path.join(SLICE2, 'shots', n) });
const ticks = (p, n, every = 4) => p.evaluate(([n, e]) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i % e === e - 1); }, [n, every]);
(async () => {
  const b = await launch(), out = {};
  if (which.includes('A')) {
    const { p, errs } = await open(b, 390, 844, 2, 'dev&q=low&stage=3', { touch: true });
    await ticks(p, 30); await p.waitForTimeout(300);
    const r = await p.evaluate(() => { const e = document.getElementById('devp'), rc = e.getBoundingClientRect(), bs = [...e.querySelectorAll('button')].filter((x) => x.offsetParent !== null), small = bs.filter((x) => { const r = x.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map((x) => x.textContent + ':' + Math.round(x.getBoundingClientRect().width) + 'x' + Math.round(x.getBoundingClientRect().height)); return { open: window.RIDE.dev.open, w: Math.round(rc.width), h: Math.round(rc.height), scrollW: e.scrollWidth, clientW: e.clientWidth, buttons: bs.length, small, txt: e.innerText.slice(0, 600) }; });
    await shot(p, 'dev_panel.jpg'); await p.evaluate(() => { document.getElementById('devp').scrollTop = 99999; }); await p.waitForTimeout(100); await shot(p, 'dev_panel_bottom.jpg');
    out.A = Object.assign(r, { errs }); console.log('A', JSON.stringify(out.A)); await p.context().close();
  }
  if (which.includes('B')) {
    const CASES = [
      { id: 'st3_set6', q: 'stage=3&set=6' }, { id: 'st1_set5_foe2', q: 'stage=1&set=5&foe=2' }, { id: 'st1_set1', q: 'stage=1&set=1' }, { id: 'st4_set6', q: 'stage=4&set=6' },
      { id: 'st5_boss', q: 'stage=5&set=boss' }, { id: 'st2_set8', q: 'stage=2&set=8&foe=2' }, { id: 'st3_boss', q: 'stage=3&set=11' }, { id: 'ring_L3', q: 'ring&set=11' }, { id: 'st3_set1_dayfresh', q: 'stage=3' },
    ];
    out.B = [];
    for (const c of CASES.filter((x) => !process.env.ONLY || x.id === process.env.ONLY)) {
      const { p, errs } = await open(b, 390, 844, 1, 'q=low&nosave=1&skills=&' + c.q, {});
      await ticks(p, 240);
      const r = await p.evaluate(() => { const R = window.RIDE, L = window.__slice, S = R.combat.sim(), F = R.combat.FIGHTS, U = L.R && null;
        return { stage: R.stages.n, ring: !!R.stages.ring, ei: S ? S.ei : -1, nF: F.length, set: R.state.set, foe: R.state.foe, phase: R.state.phase, windNow: +R.wind.level.toFixed(3), windTarget: +R.wind.target.toFixed(3), eve: L.EVE ? +(+L.EVE.v).toFixed(3) : null, s2: R.s2 ? R.s2.dusk && +R.s2.dusk.toFixed(3) : null, s3dusk: R.s3 ? +R.s3.dusk.toFixed(3) : null, s4out: R.s4 ? { out: +R.s4.out.toFixed(3), target: R.s4.target } : null, s5: R.s5 ? { phase: R.s5.phase, set: R.s5.set } : null, cps: F.checkpoints, skills: S ? { m: !!S.skills.mawari, k: !!S.skills.kazenori } : null, teach: S ? !!S.teach : null, skillTeach: S && S.skillTeach, hp: S ? S.p.P : null, saved: localStorage.getItem('kazekiri.progress.v1') }; });
      console.log('B', c.id, JSON.stringify(Object.assign(r, { errs: errs.length ? errs.slice(0, 3) : 0 }))); out.B.push(Object.assign({ id: c.id }, r, { errs }));
      await shot(p, 'dev_start_' + c.id + '.png'); await p.context().close();
    }
  }
  if (which.includes('C')) {
    const { p, errs } = await open(b, 390, 844, 1, 'q=low&stage=1&autostart&noteach&nosave=1&seed=7', { touch: true });
    await ticks(p, 200);
    const cdp = await p.context().newCDPSession(p), T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    const sn = () => p.evaluate(() => { const R = window.RIDE, S = R.combat.sim(), IN = R.combat.IN; return { open: R.dev.open, paused: !!R.state.paused, inId: IN.id, flick: S.events.filter((e) => e.type === 'swing' || e.type === 'dodgeStart' || e.type === 'touch').length, mode: S.mode, vis: document.getElementById('devp') ? getComputedStyle(document.getElementById('devp')).display : 'none' }; });
    const res = {}; res.before = await sn();
    await T('touchStart', 20, 20); await p.waitForTimeout(250); await T('touchEnd'); await p.waitForTimeout(100); res.shortTap = await sn();
    await T('touchStart', 20, 20); await p.waitForTimeout(300); await T('touchMove', 60, 20); await p.waitForTimeout(900); await T('touchEnd'); res.drift = await sn();
    await ticks(p, 30); await T('touchStart', 20, 20); await p.waitForTimeout(1250); res.holding = await sn(); await ticks(p, 20); await T('touchEnd'); await p.waitForTimeout(100); res.afterOpen = await sn();
    await shot(p, 'dev_longpress_open.jpg');
    // 開いている間に戦いが進まない（停止）：コマを進めても模擬の時間が変わらない
    const g0 = await p.evaluate(() => window.RIDE.combat.sim().gt); await ticks(p, 60); const g1 = await p.evaluate(() => window.RIDE.combat.sim().gt); res.simAdvancedWhileOpen = +(g1 - g0).toFixed(3);
    await T('touchStart', 20, 20); await p.waitForTimeout(1250); await T('touchEnd'); await p.waitForTimeout(100); res.closed = await sn();
    await ticks(p, 60); const g2 = await p.evaluate(() => window.RIDE.combat.sim().gt); res.simAdvancedAfterClose = +(g2 - g1).toFixed(3);
    // 閉じたあとも入力が生きている（指が乗ったままの状態が残っていない）：はじいて flick が通る
    await T('touchStart', 200, 500); await T('touchMove', 200, 440); await T('touchMove', 200, 400); await T('touchEnd'); await ticks(p, 10); res.afterFlick = await sn();
    out.C = Object.assign(res, { errs }); console.log('C', JSON.stringify(out.C, null, 1)); await p.context().close();
    // 題名では、隅の触れが「触れて始める」を押さない（長押しの途中で進まない）
    const t = await open(b, 390, 844, 1, 'q=low&stage=1', { touch: true }); await ticks(t.p, 20);
    const c2 = await t.p.context().newCDPSession(t.p); const tt = (type, x, y) => c2.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    await tt('touchStart', 20, 20); await t.p.waitForTimeout(400); const mid = await t.p.evaluate(() => window.RIDE.state.phase); await t.p.waitForTimeout(800); const op = await t.p.evaluate(() => window.RIDE.dev.open); await tt('touchEnd');
    const after = await t.p.evaluate(() => window.RIDE.state.phase); await shot(t.p, 'dev_title_longpress.jpg');
    out.C.title = { phaseDuringHold: mid, openAfter1s: op, phaseAfterRelease: after, errs: t.errs }; console.log('C-title', JSON.stringify(out.C.title)); await t.p.context().close();
  }
  if (which.includes('D')) {
    const run = async (q, label) => { const { p, errs } = await open(b, 390, 844, 1, 'q=low&stage=1&autostart&bot=human&seed=7&' + q, {}); const r = await p.evaluate(() => { const L = window.__slice, a = []; for (let i = 0; i < 600; i++) { L.tick(1 / 60, true); if (i % 100 === 99) a.push([L.info.calls, L.info.tris, L.info.textures]); } return { a, sp: window.RIDE.dev ? 1 : 0 }; }); console.log('D', label, JSON.stringify(r.a), 'errs', errs.length); await p.context().close(); return r.a; };
    out.D = { normal: process.env.ONLYDEV ? null : await run('', 'normal') };
    const { p, errs } = await open(b, 390, 844, 1, 'q=low&stage=1&autostart&bot=human&seed=7&dev', {});
    const r = await p.evaluate(() => { const L = window.__slice, a = []; for (let i = 0; i < 600; i++) { L.tick(1 / 60, true); if (i % 100 === 99) a.push([L.info.calls, L.info.tris, L.info.textures]); } return a; });
    console.log('D dev-open', JSON.stringify(r), 'errs', errs.length); out.D.devOpen = r; await p.context().close();
  }
  if (which.includes('E')) {   // 操作盤の操作：無敵・体力 1・相手を倒す・画質・ここから・解放・消去・保存を書かない・ログ
    const KEY = 'kazekiri.progress.v1', E = {};
    const btn = (p, label) => p.evaluate((l) => { const b = [...document.querySelectorAll('#devp button')].find((x) => x.textContent === l && x.offsetParent !== null); if (!b) return false; b.click(); return true; }, label);
    let { p, errs } = await open(b, 390, 844, 1, 'q=low&stage=1&set=1&seed=3&nosave=1&noteach=1&skills=&dev', {});
    await ticks(p, 30); E.autostart = await p.evaluate(() => ({ phase: window.RIDE.state.phase, open: window.RIDE.dev.open }));
    await btn(p, '無敵（体力ほぼ無限）'); await btn(p, '閉じて再開');
    await ticks(p, 1600, 8); E.god = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return { hp: +S.p.P.toFixed(1), over: window.RIDE.state.phase, mode: S.mode, losses: S.losses }; });
    const hit = await p.evaluate(() => window.RIDE.combat.sim().events.filter((e) => e.type === 'hit').length); E.god.hitsTaken = hit;
    await p.evaluate(() => { window.RIDE.dev.openPanel(); }); await btn(p, '相手の体力を 1 に'); E.hp1 = await p.evaluate(() => +window.RIDE.combat.sim().e.B.toFixed(1));
    await btn(p, '相手を倒す'); await ticks(p, 600, 8); E.kill = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return { ei: S.ei, mode: S.mode, fights: (S.fights || []).map((f) => f.won), paused: !!window.RIDE.state.paused }; });
    await p.evaluate(() => { window.RIDE.dev.openPanel(); }); await btn(p, 'mid'); E.q = await p.evaluate(() => ({ name: window.__slice.Q.name, auto: window.__slice.auto.on }));
    await p.evaluate(() => { const e = document.getElementById('devp'); e.scrollTop = 0; }); await p.evaluate(() => { [...document.querySelectorAll('#devp .row .b')].find((x) => x.textContent === '5').click(); });
    await p.evaluate(() => { [...document.querySelectorAll('#devp .grid .b')].find((x) => x.textContent === '7').click(); [...document.querySelectorAll('#devp .row .b')].find((x) => x.textContent === '2 人目').click(); });
    E.urlPreview = await p.evaluate(() => document.querySelector('#devp pre:nth-of-type(2)') && [...document.querySelectorAll('#devp pre')].map((x) => x.textContent).find((t) => /index\.html\?/.test(t)));
    await p.evaluate(() => { window.RIDE.dev.openPanel(); console.warn('テスト用の警告'); console.error('テスト用のエラー'); }); await p.waitForTimeout(50);
    E.log = await p.evaluate(() => window.RIDE.dev.logs.map((l) => l.k + ' ' + l.m));
    await shot(p, 'dev_panel_changed.jpg');
    const nav = p.waitForNavigation({ waitUntil: 'load', timeout: 60000 }); await btn(p, 'ここから'); await nav; await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 200000, polling: 500 });
    await ticks(p, 120); E.go = await p.evaluate(() => { const R = window.RIDE, S = R.combat.sim(); return { url: location.search, stage: R.stages.n, set: R.state.set, foe: R.state.foe, ei: S && S.ei, wind: +R.wind.level.toFixed(2), skills: S && { m: !!S.skills.mawari, k: !!S.skills.kazenori }, devOpen: R.dev.open }; });
    E.errsGod = errs.filter((x) => !/テスト用/.test(x)); await p.context().close();
    // 保存を書かない：?nosave=1 で 40 秒（bot）遊んでも保存は変わらない（保存なし → null のまま）／書く版は書く
    for (const ns of ['&nosave=1', '']) { const r = await open(b, 390, 844, 1, 'q=low&stage=1&autostart&bot=human&seed=7&fresh&dev=0' + ns, {}); await ticks(r.p, 60 * 30, 8); E['save' + (ns ? '_nosave' : '_normal')] = await r.p.evaluate((k) => localStorage.getItem(k), KEY); await r.p.context().close(); }
    // 進行：全部解放 → 保存が型どおり・次の起動で読める／消す（2 回押し）
    const r2 = await open(b, 390, 844, 1, 'q=low&dev', {}); await r2.p.evaluate(() => window.RIDE.dev.openPanel());
    const nv = r2.p.waitForNavigation({ waitUntil: 'load', timeout: 60000 }); await btn(r2.p, '全ステージ解放＋技'); await nv; await r2.p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 200000, polling: 500 });
    E.unlocked = await r2.p.evaluate((k) => ({ saved: JSON.parse(localStorage.getItem(k)), skills: window.RIDE.stages.skills(), next: window.RIDE.stages.next(), devOpen: window.RIDE.dev.open }), KEY);
    await r2.p.evaluate(() => window.RIDE.dev.openPanel()); await btn(r2.p, '進行を消す'); const mid = await r2.p.evaluate((k) => localStorage.getItem(k) != null, KEY);
    const n2 = r2.p.waitForNavigation({ waitUntil: 'load', timeout: 60000 }); await btn(r2.p, 'もう一度で消す'); await n2; await r2.p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 200000, polling: 500 });
    E.erased = await r2.p.evaluate((k) => ({ stillThere: localStorage.getItem(k), stage: window.RIDE.stages.n, skills: window.RIDE.stages.skills() }), KEY); E.erased.afterFirstTapStillSaved = mid; E.errs2 = r2.errs; await r2.p.context().close();
    out.E = E; console.log('E', JSON.stringify(E, null, 1));
  }
  fs.writeFileSync(path.join(SLICE2, 'shots', 'dev_check' + (process.env.TAG || '') + '.json'), JSON.stringify(out, null, 1)); await b.close();
})();
