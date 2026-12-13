// 決めの画の置き場選び（cam.js の C.pick・C.score・OCC.seg）の時間と、速い OCC.seg が前と同じ答えを返すか（docs/127 §8.20）。
//   node tools/perf_pick.js [stage=1] [コマ=7500]   C.pick を包み、呼ぶたびに今の O.seg（速い版）と O.segOld（前）で 2 度選び、選んだ候補と点が同じかを比べる。時間は 1 度目（今の既定）
const { open } = require('./harness');
const ST = process.argv[2] || '1', N = +(process.argv[3] || 7500);
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const { p, errs } = await open(b, 195, 422, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}${process.env.XQ ? '&' + process.env.XQ : ''}`);
  const r = await p.evaluate(async ({ N }) => {
    const L = window.__slice, C = L.cam, O = C.occ, st = { calls: 0, same: 0, diff: [], msNew: [], msOld: [], segN: 0, segSame: 0, segDiff: 0 };
    const pk = C.pick; C.pick = function (cands, mk, subj, taus) {
      const keepStat = JSON.stringify(C.stat.kc); let t = performance.now(); const a = pk.call(this, cands, mk, subj, taus); const tn = performance.now() - t; const ka = C.stat.kc;
      let sb = null; if (O.segOld && O.seg !== O.segOld) { const f = O.seg; O.seg = O.segOld; t = performance.now(); const b2 = pk.call(this, cands, mk, subj, taus); st.msOld.push(performance.now() - t); O.seg = f; sb = b2; C.stat.kc = ka; C.stat.kcN--; if (b2 && b2.s >= 100) C.stat.kcBad--; }
      st.calls++; st.msNew.push(tn); if (sb) { if (a.c === sb.c && a.s === sb.s && JSON.stringify(a.why) === JSON.stringify(sb.why)) st.same++; else if (st.diff.length < 5) st.diff.push([a.s, sb.s]); }
      return a; };
    // 単体の線でも比べる（場面の当たり表を使い、ランダムな線 2 万本）
    for (let i = 0; i < N; i++) { L.tick(1 / 60, i % 10 === 0);
      if (i % 600 === 599 && O.ok && O.segOld && O.seg !== O.segOld) { let s = 12345; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 20000; k++) { const a = [rnd() * 12 - 6, rnd() * 5, rnd() * 30 - 10, rnd() * 12 - 6, rnd() * 5, rnd() * 30 - 10, rnd() * 2, rnd()]; st.segN++; if (O.seg(...a) === O.segOld(...a)) st.segSame++; else st.segDiff++; } }
      if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0)); }
    const q = (a, f) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(s.length * f))].toFixed(1); };
    return { calls: st.calls, same: st.same, diff: st.diff, segN: st.segN, segSame: st.segSame, segDiff: st.segDiff, newMs: { p50: q(st.msNew, 0.5), p90: q(st.msNew, 0.9), max: q(st.msNew, 1) }, oldMs: { p50: q(st.msOld, 0.5), p90: q(st.msOld, 0.9), max: q(st.msOld, 1) } }; }, { N });
  console.log(JSON.stringify({ stage: ST, ...r, errs: errs.slice(0, 3) }));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
