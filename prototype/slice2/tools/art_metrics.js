// 画の測り（docs/147、docs/68 §5 の T2・T3・T13）：同じ条件で撮り（art_pair.js と同じ固めた時計）、空だけの画も撮って空の画素を決める。
//   node tools/art_metrics.js <出力の場所> "<名>=<query>;…" [秒の列=3,20,40]  → <名>_<秒>.png と <名>_<秒>_sky.png。数は tools/art_metrics.py で出す
//   空だけの画：世界・人物・効果の材質を隠し（区間の塊は毎コマ見せ直されるので、物でなく材質の visible を切る）、空の丸天井（userData.dome）だけを残す。全体の画との差が小さい画素を「空」とする（遠景の描いた板＝山は空に入れない）
const path = require('path'), fs = require('fs'); const outd = path.resolve(process.argv[2] || '.'), list = (process.argv[3] || 's6=stage=6').split(';').map((s) => s.split(/=(.*)/s).slice(0, 2)), secs = (process.argv[4] || '3,20,40').split(',').map(Number);
const { open, launch } = require('./harness');
const init = `(() => { let s = 12345; Math.random = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); const t0 = 1000; let k = 0; performance.now = () => t0 + (k += 0.001); Date.now = () => 1765000000000 + Math.floor(k); })();`;
(async () => { fs.mkdirSync(outd, { recursive: true }); const b = await launch();
  for (const [name, q] of list) { const { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=human&seed=7&q=high&fresh&' + q, { init }); let t = 0;
    for (const sec of secs) { await p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, Math.round((sec - t) * 60)); t = sec;
      await p.evaluate(() => { const c = document.querySelector('canvas'); for (const e of document.body.querySelectorAll('*')) if (e !== c && !e.contains(c)) e.style.visibility = 'hidden'; });
      await p.screenshot({ path: path.join(outd, name + '_' + sec + '.png') });
      await p.evaluate(() => { const L = window.__slice; L.__hid = []; L.scene.traverse((o) => { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.visible) { let d = false; for (let x = o; x; x = x.parent) if (x.userData && x.userData.dome) d = true; if (!d) for (const m of [].concat(o.material || [])) if (m.visible) { m.visible = false; L.__hid.push(m); } } }); L.tick(0, true); });
      await p.screenshot({ path: path.join(outd, name + '_' + sec + '_sky.png') });
      await p.evaluate(() => { const L = window.__slice; for (const m of L.__hid) m.visible = true; for (const e of document.body.querySelectorAll('*')) e.style.visibility = ''; }); }
    console.log(name, 'errs', errs.length); await p.close(); }
  await b.close(); })();
