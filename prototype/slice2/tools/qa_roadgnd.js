// 道（road）と地面（gnd）の取り違え（docs/154 Q16）：S3 の 64 秒から 0.1 秒おき 40 コマ。HIDE=gnd で地面を消すと、平らな画が出なくなる。node tools/qa_roadgnd.js（HIDE=gnd／road）
const Q = require('./qa_lib.js'), path = require('path'), fs = require('fs');
const OUT = path.join(__dirname, '..', 'shots/qa/roadgnd', process.env.HIDE || 'none'); fs.mkdirSync(OUT, { recursive: true });
(async () => { const b = await Q.launch();
  const r = await Q.openQA(b, 'stage=3&dev&autostart&seed=7&q=low&god=1', { init: Q.seed([1,2,3,4,5,6,7], Q.META()) }); const p = r.p; await Q.wait(p, 1200);
  if (await p.evaluate(() => { const d = document.getElementById('devp'); return !!d && getComputedStyle(d).display !== 'none'; })) { await Q.tapSel(r, '#devp button', '閉じる'); await Q.wait(p, 600); }
  await p.evaluate(() => { window.RIDE.combat.bot(true, 'human'); });
  let g = 0; while (g < 64) { await Q.tick(p, 30, false); g += 0.5; await p.evaluate(() => { const S = window.RIDE.combat.sim(); if (S) S.p.P = 0; }); }
  const info = await p.evaluate(() => { const c = document.querySelector('canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl'); return { pdb: gl && gl.getContextAttributes().preserveDrawingBuffer, raf: typeof window.__slice.manual }; }); console.log(JSON.stringify(info));
  if (process.env.HIDE) await p.evaluate((h) => { window.__slice.world.meshes[h].visible = false; }, process.env.HIDE);
  for (let k = 0; k < 40; k++) { await Q.tick(p, 6, true); await p.screenshot({ path: path.join(OUT, `${String(k).padStart(2, '0')}.png`) }); }
  await b.close(); })();
