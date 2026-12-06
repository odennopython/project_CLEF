// タイトルの環の入口を撮る（docs/78 §34）。node tools/title_ring_shot.js → shots/title_ring_{normal,ring}.png
//   保存（localStorage）に「ステージ1クリア済み・到達 5 層」を入れてから開く。普通のタイトル（輪が薄い）と ?ring のタイトル（輪が灯る）。
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => { const b = await launch(); const init = `localStorage.setItem('kazekiri.progress.v1', JSON.stringify({v:1,cleared:{1:1},st:{},skills:{mawari:1},shown:{mawari:1},ring:{best:5,fights:27,tries:3,deaths:2}}))`;
  for (const [nm, q] of [['normal', 'q=low&stage=1'], ['ring', 'q=low&ring']]) {
    const { p, errs } = await open(b, 390, 844, 1, q, { init }); await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 90; i++) L.tick(1 / 60, i === 89); });
    await p.screenshot({ path: path.join(SLICE2, 'shots', `title_ring_${nm}.png`) });
    console.log(nm, 'errs', errs.length, errs.slice(0, 2), await p.evaluate(() => ({ ring: !!document.querySelector('#ui .ring'), on: !!document.querySelector('#ui .ring.on'), phase: window.RIDE.state.phase, stage: window.RIDE.stages.n, isRing: window.RIDE.stages.ring }))); await p.close(); }
  await b.close(); })();
