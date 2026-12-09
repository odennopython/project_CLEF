// 装い（docs/116）：囲みの人物ごとに、いま描いている形の名と三角形を並べる（描画回数の内訳）。node tools/wear_draws.js [stage=4] [mob=3] [秒=20]   環境変数 X（足す問い）
const { open, launch } = require('./harness');
(async () => { const [stage = '4', mob = '3', sec = '20'] = process.argv.slice(2); const b = await launch();
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&stage=${stage}&mob=${mob}&q=high&fresh${process.env.X || ''}`);
  const r = await p.evaluate((sec) => { const L = window.__slice; let best = null;
    for (let i = 0; i < 60 * sec; i++) { L.tick(1 / 60, i % 8 === 7); if (i % 8 !== 7) continue; const info = L.info || {}, calls = (info.render || info).calls || 0; if (best && calls <= best.calls) continue;
      const roots = []; L.scene.traverse((o) => { if (o.name === 'poncho' && o.parent && o.parent.parent) roots.push(o.parent.parent); });
      const chars = roots.map((root) => { const list = []; let vis = true; for (let q = root; q; q = q.parent) if (!q.visible) vis = false; if (!vis) return null;
        root.traverse((o) => { if (!o.isMesh) return; let v = true; for (let q = o; q && q !== root.parent; q = q.parent) if (!q.visible) v = false; if (!v) return; const n = Array.isArray(o.material) ? o.material.length : 1; list.push((o.material.name || (o.material[0] && o.material[0].name) || o.name || '?').replace(/^[FM]00_\d+_\d*_?/, '') + (n > 1 ? '×' + n : '') + ':' + Math.round((o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * n)); });
        return { n: list.length, list: list.join(' ') }; }).filter(Boolean);
      best = { calls, tris: (info.render || info).triangles || info.tris, t: i / 60, chars }; }
    return { best, info: L.info }; }, +sec);
  console.log(JSON.stringify(r, null, 1), JSON.stringify(errs)); await b.close(); })();
