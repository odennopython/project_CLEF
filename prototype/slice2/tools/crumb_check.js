// 落ちる直前の記録（docs/78 §44）の確認：(1) 1 秒ごとに slice.crumb が書かれる (2) 閉じる時 clean:true (3) 前回が clean でない＝異常終了と検出し、起動の段が 1 つ下がる (4) L.crumb()・L.prevCrumb が読める
//   node tools/crumb_check.js
const { open, launch } = require('./harness');
(async () => { const b = await launch(), out = {};
  // (1)(2)(4)：普通の起動
  let { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=human&seed=7&stage=1');
  await p.evaluate(async () => { const L = window.__slice; for (let i = 0; i < 300; i++) { L.tick(1 / 60, i % 6 === 0); L.crumbFeed(16); } await new Promise((r) => setTimeout(r, 1100)); L.crumbFeed(16); });
  out.running = await p.evaluate(() => { const L = window.__slice, c = L.crumb(); return { stored: JSON.parse(localStorage.getItem('slice.crumb')), api: { ph: c.ph, q: c.q, fps: c.fps, calls: c.calls, tris: c.tris, tex: c.tex, geo: c.geo, heapMB: c.heapMB, stage: c.stage, ei: c.ei, sec: c.sec }, prev: L.prevCrumb, abn: L.abnormalStart }; });
  await p.evaluate(() => dispatchEvent(new Event('pagehide')));
  out.afterHide = await p.evaluate(() => JSON.parse(localStorage.getItem('slice.crumb')).clean);
  await p.close();
  // (3)：前回が clean:false（落ちた）の記録を置いて起動
  const prev = { v: 1, clean: false, at: Date.now() - 5000, qlv: 6, abn: 0, ph: 'ready', stage: 2, ei: 4, sec: 123.4, q: 'low', fps: 41, calls: 70, tris: 80000, tex: 40, geo: 90, heapMB: 55 };
  ({ p, errs } = await open(b, 390, 844, 1, 'autostart&bot=human&seed=7&stage=1', { init: `try{localStorage.setItem('slice.crumb', ${JSON.stringify(JSON.stringify(prev))})}catch(e){}` }));
  out.afterCrash = await p.evaluate(() => { const L = window.__slice; return { prev: L.prevCrumb, abnormalStart: L.abnormalStart, q: L.Q.name, qlv: L.Q.level, texDrop: L.loadQ.texDrop, now: L.crumb().abn }; });
  console.log(JSON.stringify(out, null, 1), JSON.stringify(errs)); await b.close(); })();
