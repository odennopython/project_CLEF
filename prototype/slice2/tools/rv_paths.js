// 命 ＋1 の起き上がりの道の確かめ（RV、docs/149）。国宝刀（?sword=kunikuzushi）を持ち、S1〜S7 の決めた戦いで受ける傷を大きくして倒れ、
//   倒れた瞬間ごとに「起き上がった（revive）／負けになった（defeat）」と、その時の戦い・型（ボス・囲み）・相手の様子・死に方を記録する。
//   場面：first＝ステージの 1 戦目／grp＝囲み（2 人目以降の番で倒れる）／boss＝ボス戦（起きないのが正しい）／again＝1 回使って負け、1 戦目から（新しい挑戦）でまた起きる
//   誤り：命が残っていてボス戦でないのに defeat／ボス戦で revive／待ちが明けない（rvTouch が来ない）／起きた直後 0.8 秒以内にまた倒れる
//   node tools/rv_paths.js [stages=1234567] [場面=first,grp,boss]   殻あり：KZ_SHELL=1 node tools/rv_paths.js   旗：RVQ='&rv=0'（前の作り）・RVTOUCH=0（触れずに待つ）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const stages = (process.argv[2] || '1234567').split('').map(Number), kinds = (process.argv[3] || 'first,grp,boss').split(',');
const tick = (p, n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
const init = `(() => { if (window.name === 'kz-rv') return; window.name = 'kz-rv'; try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} })()`;
const FTS = { 1: '0 1 2 3g 4g 5 6g 7g 8 9g 10g 11 12 13g 14 15 16g 17g 18 19g 20B', 2: '0 1 2 3 4 5 6 7 8g 9 10g 11 12g 13g 14B', 3: '0 1 2 3 4 5 6 7g 8g 9 10 11g 12g 13 14g 15B',
  4: '0 1 2 3 4 5g 6 7 8g 9 10g 11 12g 13 14B', 5: '0 1 2 3g 4 5 6g 7 8 9g 10 11 12g 13 14g 15g 16B', 6: '0 1 2 3 4 5 6g 7 8g 9 10g 11 12 13g 14B', 7: '0 1 2 3g 4 5 6 7 8 9g 10 11g 12g 13 14g 15g 16B' };
const rows = [], shell = process.env.KZ_SHELL === '1' ? 1 : 0, touchOn = process.env.RVTOUCH !== '0';
(async () => { const b = await launch();
  for (const st of stages) for (const kind of kinds) {
    const f = FTS[st].split(' '), boss = f.findIndex((x) => /B/.test(x)), g = f.findIndex((x) => /g/.test(x)) - 1;   // g：最初の囲みの 1 人目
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
      await p.evaluate(([touchOn]) => { const S = window.RIDE.combat.sim(); if (!S) return; const K = window.RIDE.combat.CFG.K; const on = S.ei >= window.__dmgAt; K.dmg = on ? 60 : 1; if (on && !window.__run) { window.__run = 1; window.RIDE.combat.bot(true, 'runner'); }   // 決めた戦いまでは傷を小さく、そこから受ける bot（runner）へ
        if (touchOn && S.rv && S.rv.wait && S.rt - S.rv.w0 > 1.2) window.RIDE.combat.rvTouch(); }, [touchOn]);
      if (ph === 'over' && lastPh !== 'over') { overs++; if (overs >= 2) break; }
      if (ph === 'over') await p.evaluate(() => { const L = window.__slice, el = document.querySelector('#ui .res'); if (el && el._go && L.R.time.real - (L.R.ui._resAt || 0) > 1.0) el._go(); });
      lastPh = ph; }
    const ev = await p.evaluate(() => window.__rv).catch(() => []);
    const deaths = ev.filter((e) => e.t === 'revive' || e.t === 'defeat');
    for (const e of deaths) { const i = ev.indexOf(e), nx = ev.slice(i + 1), tch = e.t === 'revive' ? nx.find((x) => x.t === 'rvTouch') : null, up = e.t === 'revive' ? nx.find((x) => x.t === 'reviveUp') : null, nd = nx.find((x) => x.t === 'revive' || x.t === 'defeat');
      const why = []; if (e.t === 'defeat' && !e.used && !e.boss) why.push('命が残るのに負け'); if (e.t === 'revive' && e.boss) why.push('ボス戦で起きた');
      if (e.t === 'revive' && (!tch || !up)) why.push('待ちが明けない'); if (e.t === 'revive' && up && nd && nd.rt - up.rt < 0.8) why.push('起きてすぐ倒れた');
      rows.push({ shell, st, kind, ei: e.ei, boss: e.boss, grp: e.grp, foe: e.foe, res: e.t, by: e.by ? e.by.t + (e.by.why ? '.' + e.by.why : '') : '', mode: e.mode, wait: tch ? +(tch.rt - e.rt).toFixed(2) : null, auto: tch ? tch.auto : null, ok: !why.length, why: why.join('・') }); }
    console.log(JSON.stringify({ st, kind, duel, sec: t, end: ph, ev: ev.filter((e) => e.t !== 'rvWait').map((e) => `${e.t}@${e.ei}${e.boss ? 'B' : ''}${e.foe ? 'g' + e.foe : ''}:${e.mode}`).join(' '), errs: errs.length ? errs.slice(0, 4) : 0 }));
    if (errs.length) rows.push({ shell, st, kind, res: 'errs', ok: false, why: errs.slice(0, 2).join(' | ') });
    await p.context().close(); }
  await b.close();
  const out = path.join(SLICE2, 'shots', 'rv', 'paths' + (shell ? '_shell' : '') + (process.env.RVQ ? '_old' : '') + '.json'); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, JSON.stringify(rows, null, 1));
  const bad = rows.filter((r) => !r.ok); console.log('rows', rows.length, 'revive', rows.filter((r) => r.res === 'revive').length, 'defeat', rows.filter((r) => r.res === 'defeat').length, 'bad', bad.length, bad.length ? JSON.stringify(bad.slice(0, 8)) : '');
})();
