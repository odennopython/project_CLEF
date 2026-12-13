// 修練の入りの時間（docs/127 §8.23）：殻・生の時間（manual でない）で、ホーム→修練の一覧→技のタイル→「見本」と触れ、
//   (a) 一覧のタイルの触れの応答（touchstart → タイルの .on が付く → その次の描き）、(b) 「見本」の触れ → 殻の入れ替えの終わり（溶かし終わり）・新しい遊びの最初のコマ、
//   (c) 触れから入れ替えの終わりまでの、見えている画（前の遊び＝道を走る）のコマの間隔の最長と 100ms 超の数 を出す。
//   node tools/pf_dojo_enter.js [回数=3] [足す問い]   例：'pre0=0'（前）。結果は 1 回ごとに 1 行の JSON
const Q = require('./qa_lib'), { open } = require('./harness');
const N = +(process.argv[2] || 3), XQ = process.argv[3] || '';
const ALL = Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 } });
// どの index.html にも：最初の遊びのコマの時刻（壁の時計）・rAF の間隔・touchstart の時刻・行き先へ足す問い
const INIT = (xq) => `(() => { try { if (/\\/index\\.html/.test(location.pathname) && ${JSON.stringify(xq)} && !location.search.includes(${JSON.stringify(xq)})) history.replaceState(null, '', location.pathname + location.search + '&' + ${JSON.stringify(xq)}); } catch (e) {}
  const E = () => performance.timeOrigin + performance.now(); const M = window.__pe = { ff: 0, raf: [], touch: [] };
  const iv = setInterval(() => { const L = window.__slice; if (L && L.frames > 0 && !M.ff) { M.ff = E(); clearInterval(iv); } }, 2);
  const loop = () => { M.raf.push(E()); if (M.raf.length > 4000) M.raf.splice(0, 2000); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  addEventListener('touchstart', () => M.touch.push(E()), { capture: true, passive: true }); })();`;
(async () => { const b = await Q.launch();
  for (let i = 0; i < N; i++) {
    const [VW, VH] = (process.env.VIEW || '195x422').split('x').map(Number); const r0 = await open(b, VW, VH, 1, 'q=low&seed=7', { shell: true, live: true, touch: true, init: Q.seed(ALL, Q.META()) + '\n' + INIT(XQ) });
    const page = r0.p.shellPage, r = { p: r0.p, page, cdp: await page.context().newCDPSession(page) };
    await page.waitForTimeout(3000);
    await Q.tapSel(r, '.kz-home .ent', ['技', '修練']); await page.waitForTimeout(1500);
    // (a) タイル
    await r.p.evaluate(() => { const t = document.querySelector('.kz-dojo .tile.t-kiri'); if (t) t.scrollIntoView({ block: 'center' }); const M = window.__pe; M.on = 0;
      new MutationObserver(() => { if (!M.on && t.classList.contains('on')) { M.on = performance.timeOrigin + performance.now(); requestAnimationFrame(() => { M.onDraw = performance.timeOrigin + performance.now(); }); } }).observe(t, { attributes: true }); });
    const nT = await r.p.evaluate(() => window.__pe.touch.length);
    await Q.tapSel(r, '.kz-dojo .tile.t-kiri', null); await page.waitForTimeout(800);
    const tile = await r.p.evaluate((n) => { const M = window.__pe, t0 = M.touch[n]; return { on: M.on ? +(M.on - t0).toFixed(1) : null, draw: M.onDraw ? +(M.onDraw - t0).toFixed(1) : null }; }, nT);
    // (b)(c) 見本
    const oldF = r.p.gameFrame(); const nT2 = await oldF.evaluate(() => window.__pe.touch.length);
    await Q.tapSel(r, '.kz-dojo .watch', null);
    const tap = await oldF.evaluate((n) => window.__pe.touch[n], nT2).catch(() => null); const ras = []; let last = 0;
    let sw = null; for (let k = 0; k < 600 && !sw; k++) { await page.waitForTimeout(100);
      const add = await oldF.evaluate((a) => window.__pe.raf.filter((x) => x > a), last).catch(() => null); if (add && add.length) { ras.push(...add); last = add[add.length - 1]; }
      sw = await page.evaluate(() => { const S = window.KZShell; const x = S && S.log.find((l) => l.swapped != null); return x && !S.busy ? { t0: performance.timeOrigin + S.t0, swapped: x.swapped } : null; }); }
    const nf = await r.p.gameFrame().evaluate(() => ({ ff: window.__pe.ff, q: location.search.slice(0, 80) })).catch(() => ({}));
    const end = sw ? sw.t0 + sw.swapped * 1000 : null;
    const inW = ras.filter((x) => x >= tap && x <= end); ras.length = 0; ras.push(...inW);
    const gaps = []; for (let k = 1; k < ras.length; k++) gaps.push(ras[k] - ras[k - 1]); gaps.sort((x, y) => y - x);
    console.log(JSON.stringify({ i, xq: XQ, tile, tapToSwapMs: tap && end ? Math.round(end - tap) : null, tapToFirstGameFrameMs: tap && nf.ff ? Math.round(nf.ff - tap) : null, oldFrames: ras.length, maxGap: gaps[0] && Math.round(gaps[0]), n100: gaps.filter((g) => g > 100).length, top3: gaps.slice(0, 3).map(Math.round), q: nf.q, errs: r0.errs.length }));
    await page.close();
  }
  await b.close(); })();
