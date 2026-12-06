// ステージの読み直しを同じタブで連続して流し、GPU の数・テクスチャ MB・JS ヒープ・文書／ノード／リスナの数が積み上がらないかを見る（docs/78 §42）
//   node tools/trans5.js [1,2,3,4,5,1,2,3,4,5]   各ページで 20 秒進めて 1 行
const { open, launch } = require('./harness');
(async () => { const b = await launch(), seq = (process.argv[2] || '1,2,3,4,5,1,2,3,4,5').split(','), Qx = process.env.X || '';
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=7&q=high&fresh&stage=${seq[0]}` + Qx);
  const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable');
  for (let k = 0; k < seq.length; k++) {
    if (k > 0) { await p.goto(`http://slice.local/slice2/index.html?manual&autostart&bot=human&seed=7&q=high&fresh&stage=${seq[k]}` + Qx); await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 400000, polling: 500 }).catch(() => errs.push('timeout')); }
    const r = await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 60 * 20; i++) L.tick(1 / 60, i % 30 === 0); L.tick(1 / 60, true); const m = L.mem(), i = L.info;
      return { geo: i.geometries, tex: i.textures, progs: L.renderer.info.programs.length, texMB: +(m.worldTexMB + m.skyMB + m.shadowMB + m.heroAtlasMB + m.enemyAtlasMB + m.thMapMB * 2).toFixed(1), rtMB: m.rtMB, tris: i.tris, calls: i.calls }; });
    const o = {}; for (const x of (await cdp.send('Performance.getMetrics')).metrics) o[x.name] = x.value;
    console.log(JSON.stringify({ k, stage: seq[k], ...r, heapMB: +(o.JSHeapUsedSize / 1048576).toFixed(1), docs: o.Documents, nodes: o.Nodes, listeners: o.JSEventListeners })); }
  console.log(JSON.stringify(errs)); await b.close(); })();
