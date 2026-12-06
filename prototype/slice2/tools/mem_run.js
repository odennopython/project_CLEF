// 戦いを何度も流して、GPU の数（renderer.info.memory）・テクスチャ MB・JS ヒープが積み上がらないかを見る（docs/78 §42）
//   node tools/mem_run.js [stage=1] [game秒=300]   10 秒ごとに 1 行。bot は human、描画は 8 コマに 1 回
const { open, launch } = require('./harness');
(async () => { const b = await launch(), st = process.argv[2] || '1', LIMIT = +(process.argv[3] || 300);
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=${process.env.BOT || 'human'}&seed=7&q=high&fresh&stage=${st}` + (process.env.X || ''));
  const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable');
  const heap = async () => { const o = {}; for (const x of (await cdp.send('Performance.getMetrics')).metrics) o[x.name] = x.value; return +(o.JSHeapUsedSize / 1048576).toFixed(1); };
  const rows = []; let t = 0, fights = 0, lastEv = 0;
  while (t < LIMIT) {   // 8 コマずつ evaluate する（作り替えの Promise が進むには、コマの間にイベントループへ戻る必要がある）
    let r; for (let k = 0; k < 75; k++) { r = await p.evaluate(([steps, lastEv]) => { const L = window.__slice, C = L.R.combat; let f = 0;
      for (let i = 0; i < steps; i++) { L.tick(1 / 60, i === steps - 1); const S = C.sim(); if (S) { if (S.events.length < lastEv) lastEv = 0; while (lastEv < S.events.length) { if (S.events[lastEv++].type === 'fightEnd') f++; } } }
      { const el = document.querySelector('#ui .res'); if (L.R.state.phase === 'over' && el && el._go && L.R.time.real - L.R.ui._resAt > 1.0) el._go(); }   // 負けた後の画面は触れて戻る（stage_run と同じ）
      const m = L.mem(), i = L.info, S = C.sim();
      return { f, lastEv, geo: i.geometries, tex: i.textures, tris: i.tris, texMB: +(m.worldTexMB + m.skyMB + m.shadowMB + m.heroAtlasMB + m.enemyAtlasMB + (m.corpseAtlasMB || 0) + m.thMapMB * 2).toFixed(1), progs: L.renderer.info.programs.length, enemies: Object.keys(L.enemies).length, ei: S ? S.ei : -1, loss: S ? S.losses : 0, phase: L.R.state.phase }; }, [8, lastEv]); lastEv = r.lastEv; fights += r.f; if (r.phase === 'clear') break; }
    t += 10;
    const row = { t, fights, geo: r.geo, tex: r.tex, texMB: r.texMB, progs: r.progs, enemies: r.enemies, ei: r.ei, loss: r.loss, heapMB: await heap(), tris: r.tris }; rows.push(row); console.log(JSON.stringify(row));
    if (r.phase === 'clear') break; }
  console.log(JSON.stringify(errs)); await b.close(); })();
