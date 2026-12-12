// 画の並べ比べ（docs/147）：同じ条件・同じ秒でステージを撮る。node tools/art_pair.js <出力の場所> "<名>=<query>;<名>=<query>…" [秒の列=3,20]
//   条件は tools/pixel_same.js と同じ（Math.random・時計を固める、390×844・倍率 1、UI を隠す）。1 本の起動で秒の列を順に進めて撮る（<名>_<秒>.png）。
//   例：node tools/art_pair.js /tmp/x "s1=stage=1;s2=stage=2;s6=stage=6" 3,20
const path = require('path'), fs = require('fs'); const outd = path.resolve(process.argv[2] || '.'), list = (process.argv[3] || 's1=stage=1;s6=stage=6').split(';').map((s) => s.split(/=(.*)/s).slice(0, 2)), secs = (process.argv[4] || '3,20').split(',').map(Number);
const { open, launch } = require('./harness');
const init = `(() => { let s = 12345; Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); const t0 = 1000; let k = 0; performance.now = () => t0 + (k += 0.001); Date.now = () => 1765000000000 + Math.floor(k); })();`;
(async () => { fs.mkdirSync(outd, { recursive: true }); const b = await launch(); const res = {};
  for (const [name, q] of list) { const { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=human&seed=7&q=high&fresh&' + q, { init }); let t = 0; res[name] = {}; if (process.env.PRE) await p.evaluate(process.env.PRE);   // PRE：撮る前に一度だけ評価する式（確かめ用。例：材質ごとに隠す）
    for (const sec of secs) { const r = await p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); return { calls: L.info.calls, tris: L.info.tris, z: +L.R.roll.z.toFixed(1) }; }, Math.round((sec - t) * 60)); t = sec;
      await p.evaluate(() => { const c = document.querySelector('canvas'); for (const e of document.body.querySelectorAll('*')) if (e !== c && !e.contains(c)) e.style.visibility = 'hidden'; });
      await p.screenshot({ path: path.join(outd, name + '_' + sec + '.png') }); res[name][sec] = r;
      if (process.env.WIDE && process.env.WIDE.split(',').includes(String(sec))) { await p.evaluate(() => { const L = window.__slice, C = L.camera, v = C.view; L.__v = { ...v }; C.setViewOffset(v.fullWidth * 1.6, v.fullHeight * 1.6, 0, v.offsetY + v.fullHeight * 0.3, v.width, v.height); C.updateProjectionMatrix(); L.tick(0, true); });   // WIDE=秒の列：その秒だけ、同じコマを左上へ広げた画も撮る（画の端で切れた物の確かめ）
        await p.screenshot({ path: path.join(outd, name + '_' + sec + '_w.png') }); await p.evaluate(() => { const L = window.__slice, v = L.__v; L.camera.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX, v.offsetY, v.width, v.height); L.camera.updateProjectionMatrix(); }); }
      await p.evaluate(() => { for (const e of document.body.querySelectorAll('*')) e.style.visibility = ''; }); }
    res[name].errs = errs.slice(0, 5); await p.close(); }
  console.log(JSON.stringify(res)); await b.close(); })();
