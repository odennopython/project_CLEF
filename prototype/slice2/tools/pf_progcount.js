// PF（docs/127 §8.32）：遊びの中で、主人公・相手・合羽の系（gear・board・poncho とその線）が使う program の数を数える。
//   node tools/pf_progcount.js <stage> [コマ=900] [印]   環境変数 Q（足す問い）。?autostart&manual で 1/60 秒ずつ回し（2 コマに 1 度描く）、最後に場面の材質の currentProgram を持ち主ごとに数える。
const { open } = require('./harness');
const ST = process.argv[2] || '1', N = +(process.argv[3] || 900);
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const { p, errs } = await open(b, 195, 422, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}${process.env.Q ? '&' + process.env.Q : ''}`);
  const r = await p.evaluate(async (N) => { const L = window.__slice, R = L.R, rr = L.renderer;
    for (let i = 0; i < N; i++) { L.tick(1 / 60, i % 2 === 0); if (i % 60 === 0) await new Promise((r) => setTimeout(r, 0)); }
    const sets = { hero: new Set(), enemy: new Set(), wear: new Set() }, root = (o) => { let t = o; while (t.parent && t.parent !== L.scene) t = t.parent; return t; };
    const hr = L.hero && L.hero.root, er = L.enemy && L.enemy.root;
    L.scene.traverse((o) => { if (!o.material) return; const t = root(o); for (const m of (Array.isArray(o.material) ? o.material : [o.material])) { const pr = m && rr.properties.get(m).currentProgram; if (!pr) continue;
      const up = (r) => { for (let x = o; x; x = x.parent) if (x === r) return true; return false; }; if (/^(gear|board|poncho)(_line)?$/.test(m.name)) sets.wear.add(pr); else if (hr && up(hr)) sets.hero.add(pr); else if (er && up(er)) sets.enemy.add(pr); } });
    return { phase: R.state.phase, hero: sets.hero.size, enemy: sets.enemy.size, wear: sets.wear.size, all: rr.info.programs.length }; }, N);
  console.log(JSON.stringify(Object.assign({ stage: ST, q: process.env.Q || '' }, r, { errs: errs.slice(0, 3) })));
  await b.close();
})();
