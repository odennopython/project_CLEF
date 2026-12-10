// P4（docs/130）：ステージの地図を巻いた時のコマの間を測る。P1 の perf_hitch.js と同じく CPU を 4 倍遅くする（CDP の Emulation.setCPUThrottlingRate）。
//   node tools/p4_scroll_perf.js   環境変数 CPU（既定 4）・QX（足す問い。例 ui4=0 で前の一覧）
//   地図を開き、3 秒かけて一番下から一番上まで巻き（rAF ごとに scrollTop を進める）、3 秒かけて戻す。rAF の間（ms）の中央値・95%・33ms を越えた数・最大を出す。
//   注意：headless の Chromium（swiftshader）なので、描く重さは実機の GPU と違う。主の仕事（JS・様式・配置）の重さの目安
const { open, launch } = require('./harness');
const CPU = +(process.env.CPU || 4);
const PROG = JSON.stringify({ v: 1, cleared: { 1: 1, 2: 1 }, skills: {}, shown: { cut: 1 }, st: { 1: { maxSet: 11, bestSec: 201, clears: 1, tries: 2 }, 2: { maxSet: 11, bestSec: 240, clears: 1, tries: 2 }, 3: { tries: 2, clears: 0, deaths: 2, maxSet: 7, bestSec: 0 } }, ring: { best: 0, fights: 0, tries: 0, deaths: 0 } });
const tick = (p, k) => p.evaluate((k) => { const L = window.__slice; for (let i = 0; i < k; i++) L.tick(1 / 60, i === k - 1); }, k);
(async () => { const b = await launch(); const init = `(() => { try { if (!sessionStorage.getItem('__k')) { localStorage.clear(); localStorage.setItem('kazekiri.progress.v1', ${JSON.stringify(PROG)}); sessionStorage.setItem('__k','1'); } } catch (e) {} })()`;
  const { p, errs } = await open(b, 390, 844, 2, 'q=low' + (process.env.QX ? '&' + process.env.QX : ''), { init }); await tick(p, 8); await p.waitForTimeout(1500);
  await p.evaluate(() => { const b = [...document.querySelectorAll('.kz-home button')].find((x) => x.textContent.trim().startsWith('ステージ')); b.click(); }); await p.waitForTimeout(1500);
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  const r = await p.evaluate(() => new Promise((ok) => { const sc = document.querySelector('.kz-map .mp') || document.querySelector('.kz-sel .list') || document.scrollingElement, max = sc.scrollHeight - sc.clientHeight, gaps = []; let t0 = 0, last = 0;
    const step = (t) => { if (!t0) { t0 = t; last = t; sc.scrollTop = max; } else { gaps.push(t - last); last = t; } const u = (t - t0) / 3000; sc.scrollTop = u < 1 ? max * (1 - u) : max * (u - 1); if (u < 2) requestAnimationFrame(step); else ok({ max, gaps }); }; requestAnimationFrame(step); }));
  const g = r.gaps.slice().sort((a, b) => a - b), q = (x) => g[Math.min(g.length - 1, Math.floor(g.length * x))];
  console.log(JSON.stringify({ cpu: CPU, scrollPx: r.max, frames: g.length, median: +q(0.5).toFixed(1), p95: +q(0.95).toFixed(1), over33: g.filter((x) => x > 33.4).length, max: +g[g.length - 1].toFixed(1), errs: errs.length }));
  await b.close(); })();
