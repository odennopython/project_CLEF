// 技の一覧の重さ（docs/149 §19、統括 2026-12-14「一覧を開くのが今より遅くならないこと」）：ホームから一覧を開いて、8 枚のタイルの絵が読めて描かれるまでの秒数と、開く前後で組まれた WebGL の program の数。
// node tools/dj_listweight.js [回数]   新しいページで毎回測る（初めて開く時）。live（rAF が回る）で測る
const { open, launch } = require('./harness');
const N = +(process.argv[2] || 3);
(async () => { const b = await launch(), res = [];
  for (let i = 0; i < N; i++) { const { p, errs } = await open(b, 390, 844, 1, 'q=low&skills=all&seed=7&allent=1', { live: true });
    await p.waitForFunction(() => !!document.querySelector('.kz-home') && window.RIDE && window.RIDE.dojo && window.RIDE.home && window.RIDE.home.sheet, null, { timeout: 120000 }); await p.waitForTimeout(3000);
    const r = await p.evaluate(async () => { const L = window.__slice, pr0 = L.renderer.info.programs ? L.renderer.info.programs.length : -1, t0 = performance.now();
      window.RIDE.dojo.open('home');
      const tiles = [...document.querySelectorAll('.kz-dojo .tile .anim')], urls = tiles.map((e) => (getComputedStyle(e).backgroundImage.match(/url\("?([^")]+)"?\)/) || [])[1]).filter(Boolean);
      await Promise.all(urls.map((u) => { const im = new Image(); im.src = u; return im.decode().catch(() => {}); }));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); const t1 = performance.now();
      await new Promise((r) => setTimeout(r, 1000)); const pr1 = L.renderer.info.programs ? L.renderer.info.programs.length : -1;
      const bytes = performance.getEntriesByType('resource').filter((e) => /assets\/tech\//.test(e.name)).reduce((a, e) => a + (e.encodedBodySize || e.transferSize || 0), 0);
      return { ms: Math.round(t1 - t0), tiles: tiles.length, programsBefore: pr0, programsAfter: pr1, newPrograms: pr1 - pr0, techBytes: bytes }; });
    res.push(r); console.log(JSON.stringify(r), 'errs=' + errs.length); await p.context().close(); }
  const ms = res.map((r) => r.ms).sort((a, b) => a - b); console.log('median ms', ms[Math.floor(ms.length / 2)]); await b.close(); })();
