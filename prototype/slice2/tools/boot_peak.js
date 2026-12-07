// 起動中（読み込み〜最初の 1 コマ）のメモリの山を測る（docs/78 §44）。
//   node tools/boot_peak.js [stage=1] [画質=low]   環境変数 N（繰り返し、既定 1）・X（URL に足す）
//   出す物：renderer／GPU プロセスの RSS の最大（外から 100ms ごと。swiftshader の GL 資源は GPU プロセスに載る）、ページ内の JS ヒープ最大（50ms ごと）、GPU 確保量のピーク（gpu_track）、読み込みにかかった時間
//   RSS は起動前の値（空のページ）との差も出す。絶対値でなく、変更の前後を比べる用。
const { open, launch } = require('./harness'), { execSync } = require('child_process'), { GPU_INIT } = require('./gpu_track');
let OLD = new Set(); const pids = () => { try { return execSync('ps -eo pid,rss,args', { encoding: 'utf8' }).split('\n').filter((l) => /chrom|headless_shell/.test(l)).map((l) => l.trim()); } catch (e) { return []; } };   // この実行より前から居る chromium（残り物）は数えない
const rss = () => { const o = { renderer: 0, gpu: 0 }; try { for (const l0 of pids()) { const [pid, r, ...a] = l0.split(/\s+/); if (OLD.has(pid)) continue; const l = a.join(' '); const k = +r / 1024; if (/--type=renderer/.test(l)) o.renderer += k; else if (/--type=gpu-process/.test(l)) o.gpu += k; } } catch (e) { /* */ } return o; };
const HEAP = () => { const H = window.__heapPeak = { peak: 0 }; setInterval(() => { try { const m = performance.memory.usedJSHeapSize / 1048576; if (m > H.peak) H.peak = m; } catch (e) { /* */ } }, 40); };
(async () => { const st = process.argv[2] || '1', q = process.argv[3] || 'low', N = +(process.env.N || 1);
  for (let n = 0; n < N; n++) { OLD = new Set(pids().map((l) => l.split(/\s+/)[0])); const b = await launch(); const base = rss(); let peak = { renderer: 0, gpu: 0, sum: 0 };
    const tm = setInterval(() => { const r = rss(); peak.renderer = Math.max(peak.renderer, r.renderer); peak.gpu = Math.max(peak.gpu, r.gpu); peak.sum = Math.max(peak.sum, r.renderer + r.gpu); }, 100);
    const t0 = Date.now(); const { p, errs } = await open(b, 390, 844, 3, `autostart&bot=human&seed=7&q=${q}&fresh&noauto&stage=${st}` + (process.env.X || ''), { init: `(${GPU_INIT.toString()})();(${HEAP.toString()})();` });
    const ms = Date.now() - t0; await p.evaluate(() => { for (let i = 0; i < 180; i++) window.__slice.tick(1 / 60, i % 6 === 0); }); await new Promise((r) => setTimeout(r, 1500)); const settle = rss(); clearInterval(tm);   // 最初の描画（絵を GPU へ送る）まで含める
    const ex = await p.evaluate(() => ({ heap: window.__heapPeak && +window.__heapPeak.peak.toFixed(1), gpu: window.__gpu && window.__gpu.sum(3), li: window.__slice.loadInfo }));
    console.log(JSON.stringify({ stage: st, q, loadMs: ms, rssBase: Object.fromEntries(Object.entries(base).map(([k, v]) => [k, Math.round(v)])), rssPeak: Object.fromEntries(Object.entries(peak).map(([k, v]) => [k, Math.round(v)])), rssSettled: { renderer: Math.round(settle.renderer), gpu: Math.round(settle.gpu) }, jsHeapPeakMB: ex.heap, gpuPeakMB: ex.gpu && ex.gpu.peakMB, gpuLiveMB: ex.gpu && ex.gpu.liveMB, vrm: [ex.li.A, ex.li.B], errs: errs.length }));
    await b.close(); } })();
