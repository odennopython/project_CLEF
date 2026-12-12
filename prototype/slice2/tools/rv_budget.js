// 命 ＋1 の起き上がりの間の予算（RV、docs/153）：倒れた瞬間から、待ち（1.5 秒）・触れる・起きて走る 1 秒まで、毎コマ描いて
//   描く回数（L.info.calls）・三角形（L.info.tris）・隠れ率（L.occ().ratioD、人物が 300px 以上の時）の最大を出す。上限は 145・130k・0.12。
//   node tools/rv_budget.js [案=1] [刀=kunikuzushi] [stage=1] [duel=2] [q=high]   前の作りと比べる：RVQ='&rv=0'
const { open, launch } = require('./harness');
const [k = '1', sword = 'kunikuzushi', stage = '1', duel = '2', q = 'high'] = process.argv.slice(2);
const tick = (p, n, draw) => p.evaluate(([n, draw]) => { const L = window.__slice, out = []; for (let i = 0; i < n; i++) { L.tick(1 / 60, draw); if (draw) { let occ = null; try { occ = L.occ(); } catch (e) { /* */ } out.push({ calls: L.info.calls, tris: L.info.tris, occ: occ && occ.charPx > 300 ? occ.ratioD : null, by: occ && occ.ratioD > 0.1 ? occ.by : null }); } } const S = window.RIDE.combat.sim(); return { out, rv: !!(S && S.rv), wait: !!(S && S.rv && S.rv.wait) }; }, [n, draw]);
(async () => { const b = await launch();
  const { p, errs } = await open(b, 390, 844, 1, `stage=${stage}&duel=${duel}&autostart&bot=runner&seed=5&noteach&sword=${sword}&cont=0&rvk=${k}&q=${q}` + (process.env.RVQ || ''));
  await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 1; }); await tick(p, 120, false); await p.evaluate(() => { window.RIDE.combat.CFG.K.dmg = 60; });
  let r = null; for (let i = 0; i < 3000; i++) { r = await tick(p, 2, false); if (r.rv) break; }
  if (!r || !r.rv) { console.log('倒れに届かない'); await b.close(); return; }
  await p.evaluate(() => window.RIDE.combat.bot(false));
  const all = []; for (let i = 0; i < 6; i++) all.push(...(await tick(p, 20, true)).out);   // 倒れ〜待ち 2 秒
  await p.evaluate(() => window.RIDE.combat.rvTouch());
  for (let i = 0; i < 6; i++) { const x = await tick(p, 20, true); all.push(...x.out); }   // 触れてから 2 秒（起きて走るまで）
  const mx = (f) => all.reduce((m, o) => (f(o) != null && f(o) > m ? f(o) : m), 0), occs = all.map((o) => o.occ).filter((v) => v != null);
  const res = { k, sword, q, frames: all.length, calls: mx((o) => o.calls), tris: mx((o) => o.tris), occMax: +mx((o) => o.occ).toFixed(3), occN: occs.length, by: (all.find((o) => o.by) || {}).by || null, errs: errs.length ? errs.slice(0, 3) : 0 };
  res.over = all.map((o, i) => [i, o.occ]).filter((x) => x[1] > 0.12).map((x) => x[0] + ':' + x[1].toFixed(2)).slice(0, 30).join(' ');
  res.ok = res.calls <= 145 && res.tris <= 130000 && res.occMax <= 0.12 && !errs.length; console.log(JSON.stringify(res)); await b.close(); })();
