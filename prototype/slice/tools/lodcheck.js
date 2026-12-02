// 街の塊の手（後ろ・遠くを描かない・遠い塊は簡略版）が画を変えないかを、同じページ・同じコマで「手なし」と「手あり」を描いて比べる（走りごとのずれが入らない）。
// node tools/lodcheck.js OUT [frames] [q] [WxH]
const fs = require('fs'); const { open, launch } = require('./harness');
const out = process.argv[2], F = (process.argv[3] || '30,266,592,648,1184,1840').split(',').map(Number), q = process.argv[4] || 'q=high&bot=human&seed=7', size = (process.argv[5] || '960x540').split('x').map(Number);
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await launch(); const { p, errs } = await open(b, size[0], size[1], 1, 'autostart&' + q); let f = 0; const res = [];
  for (const T of F) {
    await p.evaluate(([a, z]) => { const L = window.__slice; for (let i = a + 1; i <= z; i++) { L.f = i; L.tick(1 / 60, false); } }, [f, T]); f = T;
    for (const mode of ['off', 'on']) {
      const r = await p.evaluate((mode) => { const L = window.__slice, C = L.CITY, s = [C.farCull, C.lod]; if (mode === 'off') { C.farCull = 1e9; C.lod = 1e9; } L.cityLod(); L.renderer.info.reset(); L.post.render(L.scene, L.camera); const i = { calls: L.renderer.info.render.calls, tris: L.renderer.info.render.triangles }; C.farCull = s[0]; C.lod = s[1]; return i; }, mode);
      await p.screenshot({ path: `${out}/${mode}_f${String(T).padStart(4, '0')}.png` }); res.push(Object.assign({ f: T, mode }, r));
    }
  }
  console.log(JSON.stringify({ q, res, errs })); await b.close();
})();
