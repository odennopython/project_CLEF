// qa_occ_tech.js（docs/115）：qa_occ.js の写し。隠れ率 0.12 越えのコマごとに、直前 15 コマの出来事（cut は label・big 付き）と相手の型を残す。
// 元の qa_occ.js：sk_budget.js の写し。隠れ率の最大のコマの内訳（by）を残し、越えの記録を 40 件まで出す。元は：
// 質感の層の予算の確かめ（docs/121 §4）。run3.js は 8 コマに 1 回しか描かないので、短い光（とどめの一文字など）を取りこぼす。
// ここでは、大きい瞬間（とどめ・斬り・崩し切り・弾き・一拍・被弾）の後の毎コマを描いて、描く回数・三角形・隠れ率を数える。
//   node tools/sk_budget.js [足す引数（例 'stage=4&skills=all'）] [最大コマ=4200] [bot=human] [seed=7]
const { open, launch } = require('./harness');
(async () => { const b = await launch(), q0 = process.argv[2] || '', MAX = +(process.argv[3] || 4200), bot = process.argv[4] || 'human', seed = process.argv[5] || '7';
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=${bot}&seed=${seed}&fresh&q=high&noteach${q0 ? '&' + q0 : ''}`);
  await p.evaluate(() => { const L = window.__slice; L._ev = []; L.R.bus.on('k', (e) => { if (e && e.type) L._ev.push(e.type); }); L._evd = []; L.R.bus.on('k', (e) => { if (e && e.type) L._evd.push(e.type === 'cut' ? 'cut:' + (e.label || '') + (e.big ? ':big' : '') : e.type); }); });
  const SHOT = +(process.env.SHOT || 0);   // SHOT=コマ番号：そのコマで画を撮って止まる（SHOT_PNG に保存）
  const agg = { frames: 0, drawn: 0, calls: 0, tris: 0, occ: [], occMax: 0, at: {}, n: {} }; let f = 0, left = 0, last = '', since = 0; agg.over = [];
  const BIG = { issen: 100, cut: 30, kuzushi: 40, parry: 24, perfect: 40, hit: 24, iaigiri: 30, deflected: 24 };
  while (f < MAX) {
    while (await p.evaluate(() => Object.keys(window.__slice.building || {}).length > 0)) await new Promise((ok) => setTimeout(ok, 250));
    const r = await p.evaluate(([n, draw]) => { const L = window.__slice, out = []; for (let i = 0; i < n; i++) { if (Object.keys(L.building || {}).length > 0) break; L.tick(1 / 60, draw); const ev = L._ev.splice(0); let occ = null; if (draw) { try { occ = L.occ(); } catch (e) { /* */ } } const evd = L._evd.splice(0); let who = null; if (draw && occ && occ.ratioD > 0.12) { const S = L.R.combat.sim(); who = S ? { ei: S.ei, mode: S.mode, name: S.E && S.E.name, id: S.E && S.E.id, kind: S.E && S.E.kind, waiters: S.waiters ? S.waiters().length : 0 } : null; } out.push({ evd, who, ev, info: draw ? L.info : null, occ: occ && occ.charPx > 300 ? occ.ratioD : null, by: occ && occ.ratioD > 0.1 ? occ.by : null, heavy: L.heavy && L.heavy.stat ? L.heavy.stat.n : null }); if (!draw && ev.length) break; } return { out, phase: L.R.state.phase, clash: L.clash.stat ? { stopF: L.clash.stat.fightStopF, fightF: L.clash.stat.fightF } : null, sub: L.subErr || 0 }; }, [left > 0 ? Math.min(left, 20, SHOT > f ? SHOT - f : 20) : Math.min(120, SHOT > f ? SHOT - f : 120), left > 0]);
    for (const o of r.out) { f++; agg.frames++; if (left > 0) left--; since++; for (const e of o.ev) { agg.n[e] = (agg.n[e] || 0) + 1; if (BIG[e]) { left = Math.max(left, BIG[e]); last = e; since = 0; } }
      if (o.info) { agg.drawn++; if (o.info.calls > agg.calls) { agg.calls = o.info.calls; agg.at.calls = f; agg.at.callsEv = last + '+' + since; } if (o.info.tris > agg.tris) { agg.tris = o.info.tris; agg.at.tris = f; } }
      agg.recent = (agg.recent || []).concat(o.evd.map((x) => [f, x])).filter((x) => f - x[0] <= 15); if (o.occ != null && o.occ > 0.12) (agg.o12 = agg.o12 || []).push({ f, occ: o.occ, ev: last + '+' + since, recent: agg.recent.map((x) => x[1]), who: o.who, by: o.by });
      if (o.occ != null) { agg.occ.push(o.occ); if (o.occ > 0.1) agg.over.push([last + '+' + since, o.occ, o.by]); if (o.occ > agg.occMax) { agg.occMax = o.occ; agg.at.occ = f; agg.at.occEv = last + '+' + since; agg.at.occBy = o.by; } } agg.heavy = o.heavy || agg.heavy; }
    agg.clash = r.clash; agg.subErr = r.sub; if (r.phase === 'clear' || r.phase === 'over') break;
    if (SHOT && f === SHOT) { await p.evaluate(() => { const L = window.__slice; L.renderer.setRenderTarget(null); if (L.night && L.night.pre && !L.noMirror && L.mem().theme === 'night') L.night.pre(L.scene, L.camera); L.post.render(L.scene, L.camera); }); await p.screenshot({ path: process.env.SHOT_PNG || `occ_f${SHOT}.png` }); console.log(JSON.stringify({ shot: SHOT, ev: last + '+' + since, png: process.env.SHOT_PNG })); break; } }
  const s = agg.occ.slice().sort((x, y) => x - y);
  console.log(JSON.stringify({ q: q0, bot, frames: agg.frames, drawn: agg.drawn, calls: agg.calls, tris: agg.tris, occN: s.length, occP95: s[Math.floor(s.length * 0.95)], occMax: agg.occMax, at: agg.at, stopPct: agg.clash && agg.clash.fightF ? +(100 * agg.clash.stopF / agg.clash.fightF).toFixed(2) : null, over: agg.over.slice(0, 40), ev: agg.n, heavy: agg.heavy, subErr: agg.subErr, o12: agg.o12 || [], errs: errs.slice(0, 5) }));
  await b.close(); })();
