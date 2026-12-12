// 遊びの途中で組み立てる shader（program）を、出来た時のコマ・出来事・材質の名と一緒に書き出す（docs/127 §8）。
//   node tools/perf_progs.js [stage=1] [コマ=2400] [問い]   環境変数 VIEW（既定 120x260。program は画の大きさによらない）
const { open } = require('./harness');
const ST = process.argv[2] || '1', N = +(process.argv[3] || 2400), XQ = process.argv[4] || '', TITLE = +(process.env.TITLE || 0);   // TITLE=秒：autostart にせず題名を秒だけ回してから始める（ふだんの流れ。題名の間の先組みを含む）
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const [W, H] = (process.env.VIEW || '120x260').split('x').map(Number);
  const { p, errs } = await open(b, W, H, 1, `${TITLE ? '' : 'autostart&'}bot=human&seed=7&q=low&fresh&stage=${ST}${XQ ? '&' + XQ : ''}`);
  const r = await p.evaluate(async ({ N, TITLE }) => {
    const L = window.__slice, R = L.R, info = L.renderer.info; let title = null;
    if (TITLE) { const t0 = performance.now(); for (let i = 0; i < TITLE * 60; i++) { L.tick(1 / 60, true); await new Promise((r) => setTimeout(r, 20)); } title = { progs: info.programs.length, warm: L.warm || null, pre: L.precompile || null, ms: Math.round(performance.now() - t0) }; R.combat.start(1); for (let i = 0; i < 2000 && R.state.phase === 'title'; i++) { L.tick(1 / 60, true); await new Promise((r) => setTimeout(r, 5)); } } const seen = new Set(info.programs.map((x) => x.id)); const out = []; let evI = 0; const evs = [];
    const gl = L.renderer.getContext(); const px = new Uint8Array(4);
    for (let i = 0; i < N; i++) { const a = performance.now(); L.tick(1 / 60, true); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const ms = performance.now() - a;
      const S = R.combat.sim(); if (S && S.events) { if (S.events.length < evI) evI = 0; while (evI < S.events.length) { const e = S.events[evI++]; evs.push([i, e.type]); } }
      const fresh = info.programs.filter((pr) => !seen.has(pr.id)); const who = new Map(); if (fresh.length) { const props = L.renderer.properties; L.scene.traverse((o) => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) { const cp = props.get(m).currentProgram; if (cp && fresh.includes(cp) && !who.has(cp)) { let pa = [], x = o; for (let k = 0; k < 3 && x; k++) { pa.push(x.name || x.type); x = x.parent; } who.set(cp, m.type + ':' + (m.name || '') + ' @' + pa.join('<')); } } }); }
      for (const pr of info.programs) if (!seen.has(pr.id)) { seen.add(pr.id); out.push({ f: i, t: +R.time.real.toFixed(2), ms: Math.round(ms), name: pr.name, who: who.get(pr) || '?', key: String(pr.cacheKey).slice(0, 4000), mode: S ? S.mode : '', ph: R.state.phase, ev: evs.filter((e) => i - e[0] < 30).map((e) => e[1]).slice(-4) }); }
      if (R.state.phase === 'clear' || R.state.phase === 'over') break; if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0)); }
    // 名ごとに、場面の中のどの材質か
    const byName = {}; L.scene.traverse((o) => { const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; for (const m of ms) { const k = m.name || m.type; byName[k] = (byName[k] || 0) + 1; } });
    return { n: out.length, total: info.programs.length, out, frames: N, title };
  }, { N, TITLE });
  console.log(JSON.stringify(r, null, 1)); if (errs.length) console.log('errs', errs.slice(0, 5));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
