// ステージ 6 の止めたコマ（docs/137 §3.8）：bot に通しで遊ばせ、決めた瞬間に撮る。node tools/s6_shots.js [出力の前置き=docs/shots/st6/play] [seed=7]
//   撮る瞬間：段の手前（段まで 14m、戦いの外）を 3 つ、組 3・組 8 の戦いの最中（予兆の出た所）、とどめの寄せの画を 1 つ。描く回数・三角形の峰も出す
const { open, launch } = require('./harness'), path = require('path');
(async () => { const pre = process.argv[2] || path.join(__dirname, '..', '..', '..', 'docs', 'shots', 'st6', 'play'), seed = process.argv[3] || '7';
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=${seed}&q=high&stage=6`);
  await p.evaluate(() => { const L = window.__slice, R = L.R, T = R.terrain; L.tick(1 / 60, false);
    const G = window.__s6 = { t: 0, set: 0, inFight: true, want: null, took: {}, calls: 0, tris: 0, kill: 0 };
    R.bus.on('duel:start', (d) => { G.set = d.set; G.inFight = true; }); R.bus.on('set:clear', () => { G.inFight = false; }); R.bus.on('finisher:slash', (d) => { if (d && d.kill && G.set >= 3 && !G.kill) G.kill = G.t; }); });
  const shots = [];
  for (let t = 0; t < 900; t += 0.25) {
    const r = await p.evaluate(() => { const L = window.__slice, R = L.R, T = R.terrain, G = window.__s6;
      for (let i = 0; i < 15; i++) { L.tick(1 / 60, i === 14); G.t += 1 / 60; }
      G.calls = Math.max(G.calls, L.info.calls); G.tris = Math.max(G.tris, L.info.tris);
      const el = document.querySelector('#ui .res'); if (R.state.phase === 'over' && el && el._go && R.time.real - R.ui._resAt > 1.0) el._go();
      const s = T.sOf(R.roll.z); let want = null;
      for (const x of T.steps) { const d = x.s - s; if (d > 8 && d < 16 && !G.took['step' + x.s] && Object.keys(G.took).filter((k) => k.startsWith('step')).length < 4) { want = 'step' + x.s; break; } }
      if (!want && G.inFight && R.state.phase === 'duel' && R.state.tell && (G.set === 2 || G.set === 7 || G.set === 4) && !G.took['fight' + G.set]) want = 'fight' + G.set;
      if (!want && G.kill && G.t - G.kill > 0.25 && !G.took.kill) want = 'kill';
      if (want) G.took[want] = 1;
      return { want, s: +s.toFixed(0), set: G.set, phase: R.state.phase, h: +T.ref.toFixed(1), done: R.state.phase === 'clear', calls: G.calls, tris: G.tris, mode: R.combat.debug && R.combat.debug().mode }; });
    if (r.want) { const f = pre + '_' + r.want + '.png'; await p.screenshot({ path: f }); shots.push(Object.assign({ f: path.basename(f) }, r)); }
    if (r.done) { shots.push(r); break; } }
  console.log(JSON.stringify(shots)); console.log('errs', errs.slice(0, 5)); await b.close(); })();
