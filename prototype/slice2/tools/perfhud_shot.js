// ?perfhud（docs/127 §8）の確かめ：headless で遊びを live（rAF）で回し、まとめの 1 枚を撮る。
//   node tools/perfhud_shot.js [stage=1] [実秒=40] [出力=shots/perf/perfhud.png]   環境変数 VIEW=390x844、KZ_SHELL=1 で殻を通す
const { open, SLICE2 } = require('./harness'), path = require('path');
const ST = process.argv[2] || '1', SEC = +(process.argv[3] || 40), OUT = process.argv[4] || path.join(SLICE2, 'shots', 'perf', 'perfhud.png');
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const [W, H] = (process.env.VIEW || '390x844').split('x').map(Number);
  const { p, errs } = await open(b, W, H, +(process.env.DPR || 1), `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}&perfhud${process.env.PHK ? '&phk=' + process.env.PHK : ''}`, {});
  await p.waitForFunction('window.__slice && window.__slice.phud', null, { timeout: 300000 }).catch(async () => { console.error('no phud', errs, await p.evaluate(() => [location.href, !!window.__slice, window.__slice && window.__slice.ready])); process.exit(1); });
  // manual：loop と同じ順で 1 コマずつ回す（間隔＝前のコマからの実の時間。swiftshader の描きの待ちを含む）
  await p.evaluate(async (N) => { const L = window.__slice, gl = L.renderer.getContext(), px = new Uint8Array(4); let last = performance.now();
    for (let i = 0; i < N; i++) { const now = performance.now(), ms = now - last; last = now; const ta = performance.now(); L.tick(1 / 60, true); L.phud.frame(ms * (+(new URLSearchParams(location.search).get('phk')) || 1), performance.now() - ta, L.secMs); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); await new Promise((r) => setTimeout(r, 0)); } }, SEC * 60);
  await (p.shellPage || p).setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300);
  const d = await p.evaluate(() => { const L = window.__slice; L.manual = true; /* 遊びを止めてから撮る（swiftshader は描くのが遅い） */ L.phud.show('cur'); const A = L.phud.data(); return { secs: A.secs.length, nF: A.nF, nLong: A.nLong, cause: A.cause }; });
  await p.waitForTimeout(500);
  await (p.shellPage || p).screenshot({ path: OUT });
  console.log(JSON.stringify({ d, errs: errs.slice(0, 10) }));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
