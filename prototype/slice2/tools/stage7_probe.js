// ステージ7 の峠（組6）と降り打ち（組8）の測り（docs/137 ST7 §24）。node tools/stage7_probe.js <名前> [set=4] [上限秒=200]
//  bot（BOT＝human）で通し、組6・組8 の戦いの間、毎コマ：流れの倍 T.flow.k の最小、高さの差 T.dh() が +0.8 以上・−0.8 以下だった秒、解きの合図（onRelease）の時刻（組の始まりから）を記録。
//  止めコマ（遊ぶカメラ）：組6＝相手が上（dh≥0.8）になった最初の時と、棟を越えて相手が下（dh≤−0.8）になった最初の時。組8＝相手が越屋根の上（dh≥0.8）になった最初の時と、その 0.5 秒後
//  出力：shots/probe7_<名前>_<組>_<印>.jpg
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => {
  const name = process.argv[2] || 'v', set = process.argv[3] || '4', LIM = +(process.argv[4] || 200);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'autostart&bot=' + (process.env.BOT || 'human') + '&seed=7&q=high&stage=7&fresh&set=' + set);
  await p.evaluate(() => { const R = window.__slice.R, T = R.terrain; const W = window.__p = { set: -1, t0: 0, end: 0, st: {}, shots: [] };
    R.bus.on('duel:start', (d) => { if (d && d.set !== W.set) { W.set = d.set; W.t0 = R.time.real; } }); R.bus.on('stage:clear', () => { W.end = 1; });
    const f0 = T.onRelease; T.onRelease = (d) => { const s = W.st[W.set] = W.st[W.set] || {}; (s.release = s.release || []).push({ t: +(R.time.real - W.t0).toFixed(2), ridge: !!(d && d.ridge), s: +T.sOf(window.__slice.ride.position.z).toFixed(1) }); if (f0) f0(d); }; });
  let t = 0; const out = [];
  while (t < LIM) {
    const r = await p.evaluate(() => { const L = window.__slice, R = L.R, T = R.terrain, W = window.__p, want = [];
      for (let i = 0; i < 20; i++) { const on = W.set === 5 || W.set === 7; L.tick(1 / 60, on);
        if (!on || R.state.phase !== 'duel') continue; const s = W.st[W.set] = W.st[W.set] || { up: 0, down: 0, kmin: 9, n: 0, dmax: 0, dmin: 0 }; const dh = T.dh(), k = T.flow.k, el = R.time.real - W.t0;
        s.n++; s.kmin = Math.min(s.kmin === undefined ? 9 : s.kmin, k); s.dmax = Math.max(s.dmax || 0, dh); s.dmin = Math.min(s.dmin || 0, dh); if (dh >= 0.8) { s.up = (s.up || 0) + 1 / 60; if (s.upT == null) s.upT = +el.toFixed(2); } if (dh <= -0.8) { s.down = (s.down || 0) + 1 / 60; if (s.downT == null) s.downT = +el.toFixed(2); }
        const tag = W.set === 5 ? (dh >= 0.8 && !s.shotU ? 'up' : dh <= -0.8 && !s.shotD ? 'down' : null) : (dh >= 0.8 && !s.shotU ? 'up' : s.upT != null && !s.shotD && el > s.upT + 0.5 ? 'after' : null);
        if (tag) { if (tag === 'up') s.shotU = 1; else s.shotD = 1; want.push({ set: W.set, tag, dh: +dh.toFixed(2), el: +el.toFixed(2), k: +k.toFixed(2) }); break; } }
      return { want, t: R.time.real, end: W.end, set: W.set }; });
    t = r.t;
    for (const w of r.want) { const f = `probe7_${name}_${w.set + 1}_${w.tag}.jpg`; await p.screenshot({ path: path.join(SLICE2, 'shots', f), type: 'jpeg', quality: 82 }); out.push({ f, ...w }); }
    if (r.end || r.set >= 8) break;
  }
  const st = await p.evaluate(() => { const W = window.__p, o = {}; for (const k in W.st) { const s = W.st[k]; o['組' + (+k + 1)] = { release: s.release, kmin: s.kmin != null ? +s.kmin.toFixed(2) : null, up秒: +(s.up || 0).toFixed(2), down秒: +(s.down || 0).toFixed(2), upT: s.upT, downT: s.downT, dmax: +(s.dmax || 0).toFixed(2), dmin: +(s.dmin || 0).toFixed(2), duel秒: +((s.n || 0) / 60).toFixed(1) }; } return o; });
  console.log(JSON.stringify({ t: +t.toFixed(0), st, out, errs: errs.slice(0, 5) }, null, 1)); await b.close();
})();
