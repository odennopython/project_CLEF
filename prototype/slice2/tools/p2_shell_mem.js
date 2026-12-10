// P2（docs/128 §8）：殻のページで S1 → S2 を入れ替える時の、メモリの峰と入れ替えの秒を測る。node tools/p2_shell_mem.js <B1|B2>
//   B1＝重ねる：S1 が遊んでいる間に S2 を隠して読み込み、できたら S1 を捨てる。B2＝順に：S1 の文脈を捨てて外し、殻の軽い描き手（ここでは代わりの小さい文脈）で待ち、S2 を読み込む。
//   数：heapMB（CDP JSHeapUsedSize、ページ全体）、gpuMB（各 frame の gpu_track の生きている量の和。文脈を捨てた frame は外したので数えない＝捨てたら戻る前提）、swapSec（S2 を作り始めてから遊べる状態まで）。
//   1 秒ごとに標本を取り、峰を出す。絵の数え方は tools/mem_stage.js と同じ
const { launch } = require('./harness'), { GPU_INIT } = require('./gpu_track'), fs = require('fs'), path = require('path');
const MODE = (process.argv[2] || 'B1').toUpperCase(), PROTO = path.join(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.ktx2': 'image/ktx2', '.vrm': 'model/gltf-binary', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.ogg': 'audio/ogg', '.webmanifest': 'application/manifest+json' };
(async () => { const b = await launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } }), errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 200)));
  await p.addInitScript(`(${GPU_INIT.toString()})()`);
  await p.route('http://slice.local/**', (r) => { const f = path.join(PROTO, decodeURIComponent(new URL(r.request().url()).pathname)); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' }); r.fulfill({ body: fs.readFileSync(f), contentType: MIME[path.extname(f)] || 'application/octet-stream' }); });
  const cdp = await p.context().newCDPSession(p); await cdp.send('Performance.enable');
  const heap = async () => { const o = {}; for (const x of (await cdp.send('Performance.getMetrics')).metrics) o[x.name] = x.value; return +(o.JSHeapUsedSize / 1048576).toFixed(1); };
  const gpu = async () => { let s = 0; for (const fr of p.frames()) { const g = await fr.evaluate(() => (window.__gpu ? window.__gpu.sum(0).liveMB : 0)).catch(() => 0); s += g; } return +s.toFixed(1); };
  const readyN = async () => (await Promise.all(p.frames().map((f) => f.evaluate(() => !!(window.__slice && window.__slice.ready)).catch(() => false)))).filter(Boolean).length;
  const rows = [], peak = { heapMB: 0, gpuMB: 0 }, t0 = Date.now(); const sample = async (lb) => { const r = { t: +((Date.now() - t0) / 1000).toFixed(1), lb, heapMB: await heap(), gpuMB: await gpu() }; peak.heapMB = Math.max(peak.heapMB, r.heapMB); peak.gpuMB = Math.max(peak.gpuMB, r.gpuMB); rows.push(r); return r; };
  await p.goto('http://slice.local/slice2/tools/fixtures/p2_shell_test.html');
  for (let i = 0; i < 400 && (await readyN()) < 1; i++) await p.waitForTimeout(1000);
  await p.waitForTimeout(6000); const one = await sample('S1');
  const s0 = Date.now();
  if (MODE === 'B1') await p.evaluate(() => { window.P2.b = window.P2.frame(2, true); });
  else { await p.evaluate(() => { window.P2.roadOn(); window.P2.drop(window.P2.a); }); await p.waitForTimeout(500); await sample('dropped'); await p.evaluate(() => { window.P2.b = window.P2.frame(2, true); }); }
  let swapSec = null; for (let i = 0; i < 400; i++) { await p.waitForTimeout(1000); await sample('load'); if ((await readyN()) >= 1 && p.frames().some((f) => /stage=2/.test(f.url()))) { const ok = await p.frames().find((f) => /stage=2/.test(f.url())).evaluate(() => !!(window.__slice && window.__slice.ready)).catch(() => false); if (ok) { swapSec = +((Date.now() - s0) / 1000).toFixed(1); break; } } }
  if (MODE === 'B1') await p.evaluate(() => { window.P2.drop(window.P2.a); window.P2.b.style.opacity = '1'; }); else await p.evaluate(() => { window.P2.b.style.opacity = '1'; window.P2.roadOff(); });
  await p.waitForTimeout(4000); const two = await sample('S2');
  console.log(JSON.stringify({ mode: MODE, one, two, peak, swapSec, errs: errs.slice(0, 5) })); fs.writeFileSync(path.join(__dirname, '..', 'shots', 'p2', `shell_${MODE}.json`), JSON.stringify({ mode: MODE, rows, peak, swapSec }, null, 0)); await b.close(); })();
