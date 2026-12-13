// 骨つきの形の外接球（docs/127 §8.12）と箱（§8.15）：three の元の computeBoundingSphere / computeBoundingBox と perf2.js の速い版が、場面の全部の骨つきの形でビット単位で同じ球を作るか、と時間。
//   node tools/perf_sphere.js [stage=5] [コマ=900] [何コマおきに比べる=150]
const { open } = require('./harness');
const ST = process.argv[2] || '5', N = +(process.argv[3] || 900), EV = +(process.argv[4] || 150);
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const { p, errs } = await open(b, 120, 260, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}`);
  const r = await p.evaluate(async ({ N, EV }) => {
    const L = window.__slice; const out = { checks: 0, meshes: 0, same: 0, diff: [], tOrig: 0, tFast: 0, verts: 0, boxSame: 0, boxDiff: [], bOrig: 0, bFast: 0, morph: 0 };
    for (let i = 0; i < N; i++) { L.tick(1 / 60, i % 10 === 0);
      if (i % EV === EV - 1) { const ms = []; L.scene.traverse((o) => { if (o.isSkinnedMesh && o.skeleton) ms.push(o); }); out.checks++;
        for (const m of ms) { const keep = m.boundingSphere; const f = m.computeBoundingSphere, orig = f.orig; out.meshes++; out.verts += m.geometry.attributes.position.count; if (m.geometry.morphAttributes.position && m.morphTargetInfluences) out.morph++;
          m.boundingSphere = null; let t = performance.now(); orig.call(m); out.tOrig += performance.now() - t; const a = m.boundingSphere.clone();
          m.boundingSphere = null; t = performance.now(); f.call(m); out.tFast += performance.now() - t; const c = m.boundingSphere.clone();
          m.boundingSphere = keep;
          const kb = m.boundingBox, fb = m.computeBoundingBox, ob = fb.orig;
          m.boundingBox = null; t = performance.now(); ob.call(m); out.bOrig += performance.now() - t; const ba = m.boundingBox.clone();
          m.boundingBox = null; t = performance.now(); fb.call(m); out.bFast += performance.now() - t; const bc = m.boundingBox.clone(); m.boundingBox = kb;
          if (ba.min.equals(bc.min) && ba.max.equals(bc.max)) out.boxSame++; else if (out.boxDiff.length < 5) out.boxDiff.push([m.name, ba.min.toArray(), ba.max.toArray(), bc.min.toArray(), bc.max.toArray()]);
          if (a.center.x === c.center.x && a.center.y === c.center.y && a.center.z === c.center.z && a.radius === c.radius) out.same++; else if (out.diff.length < 5) out.diff.push([m.name, a.center.toArray(), a.radius, c.center.toArray(), c.radius]); } }
      if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0)); }
    out.tOrig = Math.round(out.tOrig); out.tFast = Math.round(out.tFast); out.bOrig = Math.round(out.bOrig); out.bFast = Math.round(out.bFast); return out; }, { N, EV });
  console.log(JSON.stringify({ stage: ST, ...r, errs }));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
