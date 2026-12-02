// 一戦を headless で通す。 node tools/play.js --q "bot=human&seed=7" --out DIR [--draw N（N コマに1回描く。0＝描かない）] [--caps caps.json（撮るコマの番号の一覧）] [--occ] [--max 150]
// 1/60 秒ずつ進める。出来事（バス）を全部記録し、描いたコマでは描画回数・三角形、--occ なら隠れ率も測る。
const fs = require('fs'), path = require('path'); const { open, launch } = require('./harness');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
(async () => {
  const out = arg('out', '/tmp/slice_out'), q = arg('q', 'bot=human&seed=7'), drawN = +arg('draw', '0'), maxT = +arg('max', '150'), occ = process.argv.includes('--occ'), size = arg('size', '960x540').split('x').map(Number);
  const caps = arg('caps') ? JSON.parse(fs.readFileSync(arg('caps'))) : {}; fs.mkdirSync(out, { recursive: true });
  const b = await launch(); const { p, errs, loadMs } = await open(b, size[0], size[1], 1, 'autostart&' + q);
  await p.evaluate(() => { const L = window.__slice, R = L.R; L.ev = []; const em = R.bus.emit; R.bus.emit = (e, d) => { if (e !== 'input' && e !== 'score' && e !== 'juice') L.ev.push({ f: L.f | 0, t: +R.time.real.toFixed(3), e, d: d && JSON.parse(JSON.stringify(d)) }); return em.call(R.bus, e, d); }; L.f = 0; });
  const frames = [], capList = Object.keys(caps).map(Number).sort((a, b) => a - b); let ci = 0, f = 0; const t0 = Date.now();
  const total = Math.round(maxT * 60);
  while (f < total) {
    const nextCap = ci < capList.length ? capList[ci] : 1e9, nextDraw = drawN > 0 ? Math.ceil((f + 1) / drawN) * drawN : 1e9, target = Math.min(nextCap, nextDraw, total);
    const r = await p.evaluate(([from, to, wantOcc]) => { const L = window.__slice, R = L.R, S = R.combat.debug(); const rows = [];
      let ms = 0; for (let i = from; i < to; i++) { L.f = i; const t0 = i === to - 1 ? performance.now() : 0; L.tick(1 / 60, i === to - 1); if (i === to - 1) { L.renderer.getContext().finish(); ms = performance.now() - t0; } const E = S.E; rows.push([i, +R.time.real.toFixed(3), S.mode, E ? E.st : '', +R.time.scale.toFixed(3), +S.duo.toFixed(3), +S.duoH.toFixed(3), S.hp, E ? +E.posture.toFixed(3) : 0, E ? Math.round(E.hp) : 0, +L.post.comp.uWhite.value.toFixed(2)]); if (S.mode === 'clear' || S.mode === 'over') break; }
      const o = wantOcc && S.mode !== 'off' ? L.occ() : null; return { rows, ms, info: L.info, occ: o, done: S.mode === 'clear' || S.mode === 'over', mode: S.mode }; }, [f + 1, target + 1, occ]);
    frames.push(...r.rows.map((x) => x.concat([null]))); f = r.rows[r.rows.length - 1][0];
    const last = frames[frames.length - 1]; last[11] = { calls: r.info && r.info.calls, tris: r.info && r.info.tris, occ: r.occ, ms: +r.ms.toFixed(1) };
    if (caps[f]) { await p.screenshot({ path: path.join(out, caps[f] + '.png') }); ci++; while (ci < capList.length && capList[ci] <= f) ci++; }
    else if (ci < capList.length && capList[ci] <= f) ci++;
    if (r.done) { // 結果の画面を少し見せてから終わる
      for (let k = 0; k < 2; k++) { await p.evaluate(() => { const L = window.__slice; for (let i = 0; i < 60; i++) L.tick(1 / 60, i === 59); }); }
      await p.screenshot({ path: path.join(out, 'z_end.png') }); break; }
    if (f % 600 < 2) process.stderr.write(`f${f} ${r.mode} ${((Date.now() - t0) / 1000).toFixed(0)}s\n`);
  }
  const travel = await p.evaluate(() => window.__slice.travel()); const ev = await p.evaluate(() => window.__slice.ev), mem = await p.evaluate(() => window.__slice.mem());
  const drawn = frames.filter((x) => x[11] && x[11].calls);
  const sum = { q, loadMs, frames: frames.length, realSec: frames.length / 60, end: frames[frames.length - 1][2], errs, maxCalls: Math.max(...drawn.map((x) => x[11].calls)), maxTris: Math.max(...drawn.map((x) => x[11].tris)), drawn: drawn.length, mem, wallSec: (Date.now() - t0) / 1000, travelM: +travel.toFixed(1) };
  { const ms = drawn.map((x) => x[11].ms).sort((a, b) => a - b); sum.frameMs = { median: ms[ms.length >> 1], p90: ms[Math.floor(ms.length * 0.9)], max: ms[ms.length - 1] }; }
  const oc = drawn.filter((x) => x[11].occ && x[11].occ.charPx > 200); if (oc.length) { const all = oc.map((x) => x[11].occ.ratio), tell = oc.filter((x) => x[11].occ.tell).map((x) => x[11].occ.ratio); sum.occ = { n: all.length, max: Math.max(...all), mean: +(all.reduce((a, b) => a + b, 0) / all.length).toFixed(4), over10: all.filter((v) => v > 0.1).length, tellN: tell.length, tellMax: tell.length ? Math.max(...tell) : 0, darkMax: Math.max(...oc.map((x) => x[11].occ.darkRatio || 0)), darkTellMax: Math.max(0, ...oc.filter((x) => x[11].occ.tell).map((x) => x[11].occ.darkRatio || 0)), worst: oc.sort((a, b) => b[11].occ.ratio - a[11].occ.ratio).slice(0, 5).map((x) => [x[0], x[2], x[3], x[11].occ]) }; }
  fs.writeFileSync(path.join(out, 'play.json'), JSON.stringify({ sum, ev, frames }, null, 0));
  console.log(JSON.stringify(sum, null, 1)); await b.close();
})();
