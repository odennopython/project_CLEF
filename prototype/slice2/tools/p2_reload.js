// P2（docs/128 §6）：読み直し（クリア → 次のステージ）で、止まった最後の画が何秒続くかを測る。CPU を RATE 倍に絞る（既定 4＝iPhone に近い重さの見立て）。
//   node tools/p2_reload.js [RATE=4] [回数=2]   止まった画＝読み直しを始めた時から、起動の一枚目が退き始める（#splash.done）まで
const { open, launch } = require('./harness');
(async () => { const RATE = +(process.argv[2] || 4), N = +(process.argv[3] || 2), b = await launch(), rows = [];
  for (let k = 0; k < N; k++) { const { p, errs } = await open(b, 390, 844, 1, `stage=1&autostart&bot=human&seed=7&q=high&noteach`, { live: true }); await p.waitForTimeout(3000);
    const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
    const t0 = Date.now(); await p.evaluate(() => { try { sessionStorage.setItem('kz.card', '1'); } catch (e) { /* */ } window.RIDE.skFlow.next({ stage: 1 }); });
    let hand = null, nav = null, done = null, ready = null;
    while (Date.now() - t0 < 900000) { await p.waitForTimeout(100).catch(() => {}); const s = await p.evaluate(() => { const sp = document.getElementById('splash'); return { url: location.search, hand: !!document.querySelector('#splash.hand'), done: !!(sp && sp.classList.contains('done')), ready: !!(window.__slice && window.__slice.ready) }; }).catch(() => null);
      if (!s) continue; const t = (Date.now() - t0) / 1000; if (nav === null && /stage=2/.test(s.url)) nav = t; if (hand === null && s.hand) hand = t; if (ready === null && s.ready) ready = t; if (nav !== null && s.done) { done = t; break; } }
    rows.push({ rate: RATE, navSec: nav, handSec: hand, readySec: ready, stillSec: done, errs: errs.slice(0, 3) }); await p.close(); }
  console.log(JSON.stringify(rows)); await b.close(); })();
