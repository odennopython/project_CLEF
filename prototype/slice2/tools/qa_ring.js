// 通し試験（docs/115）：エンドレス（環）を描きながら bot に遊ばせ、決めた層まで止まり・例外・詰まりなく進むかを見る。
//   node tools/qa_ring.js [layers=5] [seed=7]   環境変数 DMG＝受ける被害の倍率を上書き（bot の腕で負けて流れの確かめが途切れる時に 0.2 などにする）、LIMIT＝ゲーム秒の上限（既定 1500）
//   勝った戦いは番号ごとに 1 回だけ数える（出来事の列が詰め直されると、同じ戦いの終わりを重ねて読むことがある）。
//   出す物：到達した層・勝った戦いの数・負けの有無・描く回数と三角形の最大・最後に出来事が進んでからのゲーム秒の最大（詰まりの目安）・console の error/warning
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => { const b = await launch(); const want = +(process.argv[2] || 5), seed = process.argv[3] || '7', LIMIT = +(process.env.LIMIT || 1500), DMG = process.env.DMG ? +process.env.DMG : null;
  const { p, errs, loadMs } = await open(b, 390, 844, 1, `ring=1&skills=all&autostart&bot=human&seed=${seed}&q=high&fresh&noteach`);
  p.on('crash', () => errs.push('CRASH'));
  let t = 0, lastEv = 0, wins = 0, won = new Set(), layers = 0, lastProg = 0, stallMax = 0, calls = 0, tris = 0, over = null; const log = [];
  while (t < LIMIT) {
    const r = await p.evaluate(([lastEv, DMG]) => { const L = window.__slice, C = L.R.combat; if (DMG !== null && !window.__qd) { window.__qd = 1; C.CFG.K.dmg *= DMG; } const out = [];
      for (let i = 0; i < 8; i++) { L.tick(1 / 60, i === 7); const S = C.sim(); if (S) { if (S.events.length < lastEv) lastEv = 0; while (lastEv < S.events.length) { const e = S.events[lastEv++]; if (['fightStart', 'fightEnd', 'defeat', 'victory'].includes(e.type)) out.push(e.type + ':' + (e.won ? 'won' : '') + ':' + e.ei); } } }
      const S = C.sim(); return { out, lastEv, info: L.info, phase: L.R.state.phase, ei: S ? S.ei : -1, mode: S && S.mode, err: (document.getElementById('err') || {}).textContent || '' }; }, [lastEv, DMG]);
    lastEv = r.lastEv; t += 8 / 60; if (r.info) { calls = Math.max(calls, r.info.calls); tris = Math.max(tris, r.info.tris); }
    if (r.out.length) { stallMax = Math.max(stallMax, t - lastProg); lastProg = t; }
    for (const e of r.out) { log.push([+t.toFixed(1), e]); if (/^fightEnd:won/.test(e)) { won.add(e.split(':')[2]); wins = won.size; layers = Math.floor(wins / 5); } }
    if (r.err) errs.push('ERRBOX ' + r.err.slice(0, 200));
    if (r.phase === 'over') { over = { t: +t.toFixed(1), ei: r.ei }; break; }
    if (layers >= want) break;
  }
  stallMax = Math.max(stallMax, t - lastProg);
  const out = { want, seed, dmg: DMG, loadMs, t: +t.toFixed(1), wins, layers, pass: layers >= want && !errs.length, over, stallSec: +stallMax.toFixed(1), calls, tris, errs: errs.slice(0, 12), tail: log.slice(-8) };
  fs.writeFileSync(path.join(process.env.QA_OUT || path.join(SLICE2, 'shots'), `qa_ring_${seed}.json`), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out)); await b.close(); })();
