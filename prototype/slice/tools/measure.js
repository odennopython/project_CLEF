// 追走の絵の数値：T2（空の面積。検査用の描き方 uDbg で空だけが白になる）、1コマの時間（swiftshader）、描画回数・三角形。 node tools/measure.js OUT
const fs = require('fs'); const { open, launch } = require('./harness'); const { PNG } = (() => { try { return require('pngjs'); } catch (e) { return {}; } })();
const out = process.argv[2] || '/tmp/slice_m'; fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await launch(); const { p, errs } = await open(b, 960, 540, 1, 'autostart&bot=human&seed=7'); const res = [];
  for (const [f, name] of [[200, 'chase_tell'], [700, 'chase_idle'], [1500, 'chase_tell2'], [2000, 'chase_late']]) {
    const r = await p.evaluate((f) => { const L = window.__slice; while ((L.f || 0) < f) { L.f = (L.f || 0) + 1; L.tick(1 / 60, false); }
      const t0 = performance.now(); L.tick(1 / 60, true); const ms = performance.now() - t0; const info = L.info; L.U.uDbg.value = 1; L.post.render(L.scene, L.camera); return { ms: Math.round(ms), info }; }, f);
    await p.screenshot({ path: `${out}/dbg_${name}.png` });
    await p.evaluate(() => { const L = window.__slice; L.U.uDbg.value = 0; L.post.render(L.scene, L.camera); });
    await p.screenshot({ path: `${out}/img_${name}.png` }); res.push(Object.assign({ f, name }, r));
  }
  fs.writeFileSync(out + '/m.json', JSON.stringify({ res, errs }, null, 1)); console.log(JSON.stringify({ res, errs })); await b.close();
})();
