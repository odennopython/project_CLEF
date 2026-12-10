// メモリの峰を測る（P2・P1 で共用、docs/128 §8）：ステージを開いて遊び、JS heap と絵の合計の今の値と峰を出す。
//   node tools/mem_stage.js [stage=1] [遊ぶ秒=60]   環境変数 X='&seam=0' などで旗を足す。
//   数え方（P1 の tools/mem_run.js と同じ）：
//     texMB＝L.mem() の worldTex＋sky＋shadow＋heroAtlas＋enemyAtlas＋corpseAtlas＋thMap×2
//     gpuMB＝tools/gpu_track.js が数えた、生きているテクスチャとレンダーバッファの合計（ドライバの内部の余分は含まない＝比べる用）
//     heapMB＝CDP Performance.getMetrics の JSHeapUsedSize（GC の前の値。峰を見る）
//   出力：5 秒ごとに 1 行と、最後に峰の 1 行（{ peak: { heapMB, texMB, gpuMB } }）。
const { open, launch } = require('./harness'), { GPU_INIT } = require('./gpu_track');
(async () => { const b = await launch(), st = process.argv[2] || '1', LIMIT = +(process.argv[3] || 60);
  const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=${process.env.BOT || 'human'}&seed=7&q=high&noteach&stage=${st}` + (process.env.X || ''), { init: `(${GPU_INIT.toString()})()` });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable');
  const heap = async () => { const o = {}; for (const x of (await cdp.send('Performance.getMetrics')).metrics) o[x.name] = x.value; return +(o.JSHeapUsedSize / 1048576).toFixed(1); };
  const snap = () => p.evaluate(() => { const L = window.__slice, m = L.mem(), i = L.info || {}, g = window.__gpu ? window.__gpu.sum(0) : null;
    return { texMB: +(m.worldTexMB + m.skyMB + m.shadowMB + m.heroAtlasMB + m.enemyAtlasMB + (m.corpseAtlasMB || 0) + m.thMapMB * 2).toFixed(1), gpuMB: g ? g.liveMB : null, gpuPeakMB: g ? g.peakMB : null, tex: i.textures, geo: i.geometries, phase: L.R.state.phase }; });
  const peak = { heapMB: 0, texMB: 0, gpuMB: 0 }, rows = []; let t = 0;
  const take = async () => { const r = Object.assign({ t, heapMB: await heap() }, await snap()); rows.push(r); peak.heapMB = Math.max(peak.heapMB, r.heapMB); peak.texMB = Math.max(peak.texMB, r.texMB); peak.gpuMB = Math.max(peak.gpuMB, r.gpuPeakMB || r.gpuMB || 0); console.log(JSON.stringify(r)); };
  await take();
  while (t < LIMIT) { for (let k = 0; k < 38; k++) await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 8; i++) L.tick(1 / 60, i === 7); });   // 8 コマずつ戻る（作り替えの Promise を進める）＝約 5 秒
    t += 5; await take(); }
  console.log(JSON.stringify({ stage: st, peak, errs: errs.slice(0, 5) })); await b.close(); })();
