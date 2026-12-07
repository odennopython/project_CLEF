// GPU メモリの足し上げ（docs/78 §44）：画質ごと・ステージごとに、生きている GPU 資源の合計と大きい順の内訳を出す。
//   node tools/gpu_budget.js [stage=1] [画質=low,mid,high]   環境変数 TICKS（決闘の途中まで進める数、既定 900）・VP（"390x844"）・DPR（端末の画素比、既定 3＝iPhone）
//   数え方は tools/gpu_track.js（確保量の合計。ドライバの余分を含まない＝実機より小さめ）。あわせて L.mem()（main.js の見積り）も出す。
const { open, launch } = require('./harness'), { GPU_INIT } = require('./gpu_track');
(async () => { const b = await launch(), st = process.argv[2] || '1', qs = (process.argv[3] || 'low,mid,high').split(','), TICKS = +(process.env.TICKS || 900), [vw, vh] = (process.env.VP || '390x844').split('x').map(Number), dpr = +(process.env.DPR || 3);
  for (const q of qs) { const { p, errs } = await open(b, vw, vh, dpr, `autostart&bot=human&seed=7&q=${q}&fresh&noauto&stage=${st}` + (process.env.X || ''), { init: GPU_INIT });
    await p.evaluate((n) => { for (let i = 0; i < n; i++) window.__slice.tick(1 / 60, i === n - 1); }, TICKS);
    await p.evaluate(() => new Promise((r) => setTimeout(r, 400)));
    const r = await p.evaluate(() => { const L = window.__slice, m = L.mem(); return { gpu: window.__gpu.sum(16), size: L.size, q: L.Q.name, info: L.info, mem: m }; });
    console.log(`\n== stage ${st} q=${q}（${r.q}）画面 ${r.size.join('x')}  GPU 生存 ${r.gpu.liveMB}MB（ピーク ${r.gpu.peakMB}MB、資源 ${r.gpu.count} 個）  draw ${r.info.calls} tris ${r.info.tris}  err ${errs.length}`);
    for (const t of r.gpu.top) console.log('   ' + t);
    console.log('   L.mem 見積り:', JSON.stringify({ worldTexMB: r.mem.worldTexMB, skyMB: r.mem.skyMB, shadowMB: r.mem.shadowMB, rtMB: r.mem.rtMB, heroAtlasMB: r.mem.heroAtlasMB, enemyAtlasMB: r.mem.enemyAtlasMB }));
    await p.close(); }
  await b.close(); })();
