// 始めのコマの shader の組み立て（docs/127 §8.25）：タイトルの入り（perf_hitch の ENTRY=title と同じ）で、はじめる前にある program と、
//   始めのコマ（と続く N コマ）で新しく組まれた program を並べ、新しい物ごとに「どの物・材質か」「同じ材質がタイトルの間に別の鍵で組まれていたか（鍵のどこが違うか）」を出す。
//   node tools/pf_startsh.js [stage=7] [コマ=30] [タイトルのコマ=300]   環境変数 Q
const { open } = require('./harness');
const ST = process.argv[2] || '7', NF = +(process.argv[3] || 30), TF = +(process.argv[4] || 300);
(async () => { const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const { p, errs } = await open(b, 195, 422, 1, `bot=human&seed=7&q=low&fresh&stage=${ST}${process.env.Q ? '&' + process.env.Q : ''}`);
  await p.evaluate((w) => { window.__TW = w; }, +(process.env.TW || 16));
  const r = await p.evaluate(async ({ NF, TF }) => { const L = window.__slice, rd = L.renderer, info = rd.info;
    const ext = !!rd.extensions.has('KHR_parallel_shader_compile');
    await L.enemyP; const tE = performance.now(); let tEnd = null; for (let i = 0; i < TF; i++) { if (!tEnd && L.warm && L.warm.stop === 'end') tEnd = performance.now() - tE; L.tick(1 / 60, i % 2 === 0); await new Promise((r) => setTimeout(r, +(window.__TW || 0))); }
    const before = new Set(info.programs.map((x) => x.cacheKey)), byMat0 = new Map();
    L.scene.traverse((o) => { const ms = o.material ? [].concat(o.material) : []; for (const m of ms) { const pr = rd.properties.get(m); if (pr.programs) byMat0.set(m, [...pr.programs.values()].map((x) => x.cacheKey)); } });
    const warm = L.warm ? { n: L.warm.n, done: L.warm.done, stop: L.warm.stop, ms: L.warm.ms, endAfterEnemyMs: tEnd && Math.round(tEnd), titleMs: Math.round(performance.now() - tE) } : null, pre = L.precompile || null;
    L.R.combat.start(1); const out = []; let t = 0;
    for (let i = 0; i < NF; i++) { const a = performance.now(); L.tick(1 / 60, true); const ms = performance.now() - a; t += ms;
      if (i < 3) out.push({ f: i, ms: +ms.toFixed(1), first: 1 }); const nw = info.programs.filter((x) => !before.has(x.cacheKey)); if (nw.length) { for (const x of nw) before.add(x.cacheKey);
        const objs = []; L.scene.traverse((o) => { const mm = o.material ? [].concat(o.material) : []; for (const m of mm) { const pr = rd.properties.get(m); if (pr.currentProgram && nw.includes(pr.currentProgram)) { const old = byMat0.get(m) || []; const ck = pr.currentProgram.cacheKey;
          let diff = null; if (old.length) { const A = old[0].split(','), B = ck.split(','); diff = []; for (let k = 0; k < Math.max(A.length, B.length); k++) if (A[k] !== B[k]) diff.push(k + ':' + String(A[k]).slice(0, 24) + '→' + String(B[k]).slice(0, 24)); diff = diff.slice(0, 8); }
          objs.push({ obj: (o.name || o.type).slice(0, 30), par: o.parent ? (o.parent.name || o.parent.type).slice(0, 20) : '', mat: (m.name || m.type).slice(0, 30), vis: o.visible, prog: pr.currentProgram.name, hadBefore: old.length, diff }); } } });
        out.push({ f: i, ms: +ms.toFixed(1), n: nw.length, names: nw.map((x) => x.name), objs: objs.slice(0, 40) }); } }
    return { ext, warm, pre, progsBefore: before.size, out }; }, { NF, TF });
  console.log(JSON.stringify(r, null, 1)); console.log('errs', errs.length); await b.close(); })();
