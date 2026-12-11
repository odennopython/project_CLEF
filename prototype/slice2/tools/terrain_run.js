// 高低差のステージを bot で通し、拍合わせを測る（docs/137 §2.5）。node tools/terrain_run.js [stage=6] [bot=human] [seed=7] [maxSec=600]
//   段（steps）を越えた時に戦いの最中だったか、組ごとの流れの倍の最小・帯の終わりを越えた量、戦いの最中の |dh| の最大（高さの理の閾値 0.8m との比べ）、
//   宙の回数、着地の速さ、描く回数・三角形の最大、クリアまでの秒を出す。UI の払い（実時間のタイマー）が進むよう、0.5 秒ずつ evaluate を分ける（stage_run.js と同じ）
const { open, launch } = require('./harness');
(async () => { const st = process.argv[2] || '6', bot = process.argv[3] || 'human', seed = process.argv[4] || '7', maxSec = +(process.argv[5] || 600);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=${bot}&seed=${seed}&q=high&stage=${st}${process.env.KZ_Q ? '&' + process.env.KZ_Q : ''}`);
  await p.evaluate(() => { const L = window.__slice, T = L.R.terrain, R = L.R; L.tick(1 / 60, false);
    const G = window.__tr = { steps: [], sets: {}, air: 0, land: [], clear: null, over: 0, inFight: true, set: 0, prevS: T.sOf(R.roll.z), wasAir: false, t: 0, calls: 0, tris: 0, dhMax: 0, hlT: 0, duelT: 0, phases: {} };
    R.bus.on('duel:start', (d) => { G.foe = [d.set, d.foe, d.name || d.title || '', d.look || ''].join('|'); G.inFight = true; if (G.set !== d.set) (G.setT = G.setT || {})[d.set] = +G.t.toFixed(1); G.set = d.set; }); R.bus.on('set:clear', () => { G.inFight = false; }); R.bus.on('terrain:land', (d) => G.land.push([+d.v.toFixed(2), +T.sOf(R.roll.z).toFixed(1), G.set, +T.stretch.E.toFixed(1)])); });
  for (let t = 0; t < maxSec; t += 0.5) {
    const done = await p.evaluate(() => { const L = window.__slice, T = L.R.terrain, R = L.R, G = window.__tr;
      for (let i = 0; i < 30; i++) { L.tick(1 / 60, i === 29); G.t += 1 / 60; const s = T.sOf(R.roll.z), fight = G.inFight && R.state.phase !== 'clear';
        for (const x of T.steps) if (G.prevS < x.s && s >= x.s) G.steps.push({ s: +x.s.toFixed(0), dh: x.dh, fight, set: G.set, t: +G.t.toFixed(1) });
        const k = G.sets[G.set] = G.sets[G.set] || { kMin: 9, kMax: 0, over: 0 }; k.kMin = Math.min(k.kMin, T.flow.k); k.kMax = Math.max(k.kMax, T.flow.k); const bd = T.bands[Math.max(0, G.set)]; if (fight && bd) k.over = Math.max(k.over, +(s - bd.b).toFixed(1));
        if (fight && R.state.phase === 'duel') { const Sm = R.combat.sim && R.combat.sim(), near = Sm && Sm.e && Sm.p && Math.hypot(Sm.e.x - Sm.p.x, Sm.e.z - Sm.p.z) < 5, dhc = near ? T.dh() + ((Sm.e.hy) || 0) : 0;   /* 斬り合いの間合い（5m）の内だけ数える */ G.dhMax = Math.max(G.dhMax, Math.abs(dhc)); G.duelT += 1 / 60; if (Math.abs(dhc) >= 0.8) { G.hlT += 1 / 60; G.hlSet = G.hlSet || {}; G.hlSet[G.set] = (G.hlSet[G.set] || 0) + 1 / 60; G.hlFoe = G.hlFoe || {}; const fk = G.foe + '|' + (Sm.e.id || Sm.e.kind || '') + '|lane=' + (T.laneAt && T.laneAt(R.roll.z) ? 1 : 0); G.hlFoe[fk] = (G.hlFoe[fk] || 0) + 1 / 60; } }   /* combat の高さの理と同じ dh（地形の差＋相手の帯の高さ En.hy） */   /* hlT＝高さの理が効いていた秒 */
        if (T.body.air && !G.wasAir) G.air++; G.wasAir = T.body.air; G.prevS = s; G.phases[R.state.phase] = 1;
        if (R.state.phase === 'clear' && !G.clear) { G.clear = +G.t.toFixed(1); return true; } }
      G.calls = Math.max(G.calls, L.info.calls); G.tris = Math.max(G.tris, L.info.tris);
      const el = document.querySelector('#ui .res'); if (R.state.phase === 'over' && el && el._go && R.time.real - R.ui._resAt > 1.0) { G.over++; el._go(); }
      return false; });
    if (done) break; }
  const r = await p.evaluate(() => { const G = window.__tr; for (const k in G.sets) { G.sets[k].kMin = +G.sets[k].kMin.toFixed(2); G.sets[k].kMax = +G.sets[k].kMax.toFixed(2); } G.dhMax = +G.dhMax.toFixed(2); const { steps, sets, air, land, clear, over, calls, tris, dhMax, t, setT } = G; const hlT = +G.hlT.toFixed(1), duelT = +G.duelT.toFixed(0), hlSet = G.hlSet || {}, hlFoe = {}; for (const k in (G.hlFoe || {})) hlFoe[k] = +G.hlFoe[k].toFixed(2); for (const k in hlSet) hlSet[k] = +hlSet[k].toFixed(2); return { hlT, hlSet, hlFoe, duelT, clear, t: +t.toFixed(0), over, setT, steps, sets, air, land, calls, tris, dhMax }; });
  console.log(JSON.stringify(r)); console.log('errs', errs.slice(0, 5)); await b.close(); })();
