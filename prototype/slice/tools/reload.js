// 読み込みの時間と、2回目（IndexedDB に置いた VRM の写し）の時間。node tools/reload.js [q]
// 1回目は外（headless では手元の写しを返す）から、同じページを読み直して2回目。L.loadInfo（焼いた絵・VRM・人物を整える時刻）を並べる。
const { open, launch } = require('./harness');
(async () => {
  const q = process.argv[2] || 'q=high'; const b = await launch(); const { p, errs, loadMs } = await open(b, 960, 540, 1, q); const first = await p.evaluate(() => window.__slice.loadInfo);
  await new Promise((r) => setTimeout(r, 3000));   // 写しを置き終わるのを待つ
  const stored = await p.evaluate(() => window.__slice.loadInfo);
  const t0 = Date.now(); await p.reload(); await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 400000, polling: 200 }); const second = await p.evaluate(() => window.__slice.loadInfo);
  console.log(JSON.stringify({ q, first: Object.assign({ wallMs: loadMs }, first), stored: { A: stored.A && stored.A.stored, B: stored.B && stored.B.stored }, second: Object.assign({ wallMs: Date.now() - t0 }, second), errs }, null, 1)); await b.close();
})();
