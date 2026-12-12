// 命 ＋1 の起き上がりの道の確かめ（RV、docs/149）。国宝刀（?sword=kunikuzushi）を持ち、S1〜S7 の決めた戦いで受ける傷を大きくして倒れ、
//   倒れた瞬間ごとに「起き上がった（revive）／負けになった（defeat）」と、その時の戦い・型（ボス・囲み）・相手の様子・死に方を記録する。
//   場面：first＝ステージの 1 戦目／grp＝囲み（2 人目以降の番で倒れる）／boss＝ボス戦（起きないのが正しい）／again＝1 回使って負け、1 戦目から（新しい挑戦）でまた起きる
//   誤り：命が残っていてボス戦でないのに defeat／ボス戦で revive／待ちが明けない（rvTouch が来ない）／起きた直後 0.8 秒以内にまた倒れる
//   node tools/rv_paths.js [stages=1234567] [場面=first,grp,boss]   殻あり：KZ_SHELL=1 node tools/rv_paths.js   旗：RVQ='&rv=0'（前の作り）・RVTOUCH=0（触れずに待つ）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const stages = (process.argv[2] || '1234567').split('').map(Number), kinds = (process.argv[3] || 'first,grp,boss').split(',');
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const init = `(() => { if (window.name === 'kz-rv') return; window.name = 'kz-rv'; try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} })()`;
const FT = {}, rows = [], shell = process.env.KZ_SHELL === '1' ? 1 : 0, touchOn = process.env.RVTOUCH !== '0';
(async () => { let b = await launch();
  for (const st of stages) for (const kind of kinds) { try {
    if (!FT[st]) { const { p } = await open(b, 390, 844, 1, `stage=${st}&seed=5&q=low&noteach`, { init }); FT[st] = await p.evaluate(() => window.RIDE.combat.FIGHTS.map((F) => (F.boss ? 'B' : '') + (F.foe ? 'g' : ''))); await p.context().close(); }   // 囲みの組は seed で変わるので、同じ seed の戦いの並びを先に読む
    const f = FT[st], boss = f.findIndex((x) => /B/.test(x)), g = f.findIndex((x) => /g/.test(x)) - 1;   // g：最初の囲みの 1 人目
    const duel = kind === 'boss' ? boss + 1 : kind === 'grp' ? g + 1 : 1, dmgAt = kind === 'grp' ? g + 1 : 0;   // 囲み：2 人目の番になってから傷を大きく
    const q = `stage=${st}&duel=${duel}&autostart&bot=human&seed=5&q=low&noteach&sword=kunikuzushi&cont=0` + (process.env.RVQ || '');
    const { p, errs } = await open(b, 390, 844, 1, q, { init });
    await p.evaluate(([dmgAt]) => { const K = window.RIDE.combat.CFG.K; window.__k0 = K.dmg; window.__dmgAt = dmgAt; window.__rv = [];
      window.RIDE.bus.on('k', (e) => { if (!e) return; const t = e.type; const S = window.RIDE.combat.sim(), F = window.RIDE.combat.FIGHTS[S.ei] || {};
        if (t === 'hit' || t === 'block') { window.__last = { t, why: e.why || '', mode: S.mode, P: +S.p.P.toFixed(0) }; return; }
        if (!['revive', 'defeat', 'rvTouch', 'reviveUp', 'rvWait'].includes(t)) return;
        window.__rv.push({ t, ei: S.ei, boss: !!F.boss, foe: F.foe | 0, mode: S.mode, grp: !!S.G, used: !!S.lifeUsed, left: window.RIDE.combat.lifeLeft(), by: window.__last || null, rt: +S.rt.toFixed(2), auto: !!e.auto }); }); }, [dmgAt]);
    let t = 0, ph = '', lastPh = '', overs = 0;
    while (t < 150) { await tick(p, 30); t += 0.5; ph = await p.evaluate(() => window.RIDE.state.phase).catch(() => 'gone');
      if (ph === 'clear' || ph === 'gone') break;
      await p.evaluate(([touchOn]) => { const S = window.RIDE.combat.sim(); if (!S) return; const K = window.RIDE.combat.CFG.K, on = S.ei >= window.__dmgAt; K.dmg = on ? 60 : 1;
        if (!on && S.devKill && S.mode !== 'intro' && S.mode !== 'arrive') S.devKill();   // 決めた戦いの前は開発者の「斬る」で進める
        if (on && !window.__run) { window.__run = 1; window.RIDE.combat.bot(false); }   // 決めた戦いからは何もしない（受ける）
        if (touchOn && S.rv && S.rv.wait && S.rt - S.rv.w0 > 1.2) window.RIDE.combat.rvTouch(); }, [touchOn]);
      if (ph === 'over' && lastPh !== 'over') { overs++; if (overs >= 2) break; }
      if (ph === 'over') await p.evaluate(() => { const L = window.__slice, el = document.querySelector('#ui .res'); if (el && el._go && L.R.time.real - (L.R.ui._resAt || 0) > 1.0) el._go(); });
      lastPh = ph; }
    const ev = await p.evaluate(() => window.__rv).catch(() => []);
    const deaths = ev.filter((e) => e.t === 'revive' || e.t === 'defeat');
    for (const e of deaths) { const i = ev.indexOf(e), nx = ev.slice(i + 1), tch = e.t === 'revive' ? nx.find((x) => x.t === 'rvTouch') : null, up = e.t === 'revive' ? nx.find((x) => x.t === 'reviveUp') : null, nd = nx.find((x) => x.t === 'revive' || x.t === 'defeat');
      const why = []; if (e.t === 'defeat' && !e.used && !e.boss) why.push('命が残るのに負け'); if (e.t === 'revive' && e.boss) why.push('ボス戦で起きた');
      if (e.t === 'revive' && (!up || (!process.env.RVQ && !tch))) why.push('待ちが明けない');   // 前の作り（RVQ='&rv=0'）は待たない（rvTouch が無い） if (e.t === 'revive' && up && nd && nd.rt - up.rt < 0.8) why.push('起きてすぐ倒れた');
      rows.push({ shell, st, kind, ei: e.ei, boss: e.boss, grp: e.grp, foe: e.foe, res: e.t, by: e.by ? e.by.t + (e.by.why ? '.' + e.by.why : '') : '', mode: e.mode, wait: tch ? +(tch.rt - e.rt).toFixed(2) : null, auto: tch ? tch.auto : null, ok: !why.length, why: why.join('・') }); }
    console.log(JSON.stringify({ st, kind, duel, sec: t, end: ph, ev: ev.filter((e) => e.t !== 'rvWait').map((e) => `${e.t}@${e.ei}${e.boss ? 'B' : ''}${e.foe ? 'g' + e.foe : ''}:${e.mode}`).join(' '), errs: errs.length ? errs.slice(0, 4) : 0 }));
    if (errs.length) rows.push({ shell, st, kind, res: 'errs', ok: false, why: errs.slice(0, 2).join(' | ') });
    await p.context().close(); } catch (e) { console.log(JSON.stringify({ st, kind, crash: String(e.message || e).split('\n')[0].slice(0, 160) })); rows.push({ shell, st, kind, res: 'crash', ok: false, why: '道具の落ち（' + String(e.message || e).split('\n')[0].slice(0, 80) + '）' }); try { await b.close(); } catch (er) { /* */ } b = await launch(); } }
  await b.close();
  const out = path.join(SLICE2, 'shots', 'rv', 'paths' + (shell ? '_shell' : '') + (process.env.RVQ ? '_old' : '') + (touchOn ? '' : '_notouch') + '.json'); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(rows, null, 1));
  const bad = rows.filter((r) => !r.ok); console.log('rows', rows.length, 'revive', rows.filter((r) => r.res === 'revive').length, 'defeat', rows.filter((r) => r.res === 'defeat').length, 'bad', bad.length, bad.length ? JSON.stringify(bad.slice(0, 8)) : '');
})();
