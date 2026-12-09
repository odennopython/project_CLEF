// 崖っぷちの合図の測り（docs/121 C-17）：S4 のボスの第二形へ飛び、主人公の命を P=90.5（唐竹を 1 回耐えた後と同じ）にして、bot（human）のまま崖を抜けるまで進める。
//   node tools/lowhp_probe.js [seed=1] [query 足し]   出力：shots/lowhp/probe_<seed>.json（25% を切った時刻・脈の山と谷・抜けた時刻・曲の絞りの呼び）と、崖の中と普通の 1 コマ（shots/lowhp の画（PLAIN=1 で普通の 1 コマ））
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const seed = process.argv[2] || '1', extra = process.argv[3] || '', OUT = path.join(SLICE2, 'shots', 'lowhp'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await launch();
  const probe = await open(b, 390, 844, 1, 'autostart&seed=7&q=low&noteach&fresh&stage=4'); const nF = await probe.p.evaluate(() => window.__slice.R.combat.FIGHTS.length); await probe.p.close();
  const { p, errs } = await open(b, 390, 844, 2, `autostart&bot=human&seed=${seed}&q=high&noteach&fresh&stage=4&duel=${nF}${extra ? '&' + extra : ''}`);
  const pre = await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 1500; i++) { L.tick(1 / 60, false); const S = L.R.combat.sim(); if (S && S.mode === 'stalk') break; } for (let i = 0; i < 20; i++) L.tick(1 / 60, false); return L.R.combat.sim().mode; });
  await p.evaluate(() => { window.__skPhase = 1; window.__slice.R.combat.sim().devKill(); });
  // 第二形が立つまで（1 回ずつ進めて、非同期の用意を待たせる）
  let st = null; for (let k = 0; k < 40; k++) { st = await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 30; i++) L.tick(1 / 60, i === 29); const S = L.R.combat.sim(); return { phase: S.phase, mode: S.mode, rt: S.rt, ph: L.R.state.phase }; }); if (st.phase === 2 && st.mode === 'stalk' || st.phase === 2 && st.mode === 'fight') break; }
  await p.evaluate(() => { const R = window.__slice.R; try { R.audio.unlock && R.audio.unlock(); } catch (e) { /* 無くてもよい */ } });
  if (process.env.PLAIN) { await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 40; i++) L.tick(1 / 60, i === 39); }); await p.screenshot({ path: path.join(OUT, '_plain.png') }); console.log('plain shot'); await b.close(); return; }   // PLAIN=1：ふつうの 1 コマだけ撮る
  if (process.env.PAIR) { const o = await p.evaluate(async () => { const L = window.__slice, R = L.R, S = R.combat.sim(); S.p.P = 80; S.p.lastHit = S.gt; for (let i = 0; i < 40; i++) L.tick(1 / 60, i === 39); S.p.P = 96; S.p.lastHit = S.gt; let h = null; for (let i = 0; i < 6; i++) { L.tick(1 / 60, true); h = R.hpbar.list.find((x) => x.role === 'hero'); if (h && h.lag - h.d > 0.03) break; } return h; });   // 20% → 4%：紅の遅れの帯＋珊瑚の残り
    await p.screenshot({ path: path.join(OUT, '_lag.png'), timeout: 100000 }); let best = null; const ps = [];
    for (let k = 0; k < 40 && !best; k++) { const r = await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 3; i++) L.tick(1 / 60, i === 2); return window.__slice.R.hpbar.list.find((x) => x.role === 'hero'); }); if (r) { ps.push(r.pulse); if (k > 4 && r.pulse < 0.87 && r.low > 0.99) { await p.screenshot({ path: path.join(OUT, '_cliff.png') }); best = r; } } }
    console.log(JSON.stringify({ lag: o || 'none', trough: best, pulseRange: [Math.min(...ps), Math.max(...ps)] })); await b.close(); return; }
  // 一度ぜんぶ進めてから、第二形のうちに 1 回だけ P を 90.5 にする（耐えた被弾の後）
  await p.evaluate(() => { const S = window.__slice.R.combat.sim(); S.p.P = 90.5; S.p.lastHit = S.gt; window.__t0 = S.rt; });
  const rows = []; let shot1 = false, shot2 = false, exitSeen = null;
  for (let f = 0; f < 60 * 25; f += 5) { const r = await p.evaluate(() => { const L = window.__slice, R = L.R, S = R.combat.sim(); for (let i = 0; i < 5; i++) L.tick(1 / 60, i === 4); const h = (R.hpbar.list || []).find((x) => x.role === 'hero'), A = R.audio;
      return { rt: +S.rt.toFixed(3), P: +S.p.P.toFixed(2), mode: S.mode, phase: S.phase, low: R.hpbar.low.on, hero: h || null, lp: A._debug ? A._debug().lp : null }; });
    rows.push(r); if (!shot1 && r.low && r.hero && r.hero.low > 0.99) { await p.screenshot({ path: path.join(OUT, '_cliff.png') }); shot1 = r; }
    if (r.low === false && rows.some((x) => x.low) && exitSeen === null) { exitSeen = r.rt; }
    if (exitSeen !== null && r.rt > exitSeen + 2.5) break;
    if (r.mode === 'defeat' || r.mode === 'victory') break; }
  const info = await p.evaluate(() => { const R = window.__slice.R; return { log: R.hpbar.low.log, audio: R.audio.low, dbg: R.audio._debug ? { state: R.audio._debug().state, lp: R.audio._debug().lp } : null }; });
  // 実時間で曲の低域通過が動くか（音の文脈が動いている時だけ意味がある）
  const lpwall = await p.evaluate(async () => { const A = window.__slice.R.audio, d = () => (A._debug ? A._debug().lp : null), w = (ms) => new Promise((r) => setTimeout(r, ms)); if (!A.lowHp || !A._debug || !A._debug().state) return { skip: 'ctx なし', state: A._debug && A._debug().state }; const o = { state: A._debug().state, a0: d() }; A.lowHp(true); await w(200); o.in200 = d(); await w(1800); o.in2000 = d(); A.lowHp(false); await w(300); o.out300 = d(); await w(2200); o.out2500 = d(); return o; });
  fs.writeFileSync(path.join(OUT, `probe_${seed}.json`), JSON.stringify({ seed, pre, st, info, lpwall, errs, rows }, null, 0));
  console.log(JSON.stringify({ seed, pre, st, log: info.log, audio: info.audio, lpwall, errs: errs.slice(0, 6), n: rows.length }, null, 1));
  await b.close(); })();
