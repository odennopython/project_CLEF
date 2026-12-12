// コマの頭（main.js の topRide）で乗り物の行列だけを作り直した時、乗り物の下の物の古い行列（matrixWorld）を、作り直される前に誰が読むかを数える（docs/127 §8.14）。
//   node tools/perf_stale.js [stage=1] [コマ=600] [問い]   出力：読んだ所（three の外の最初の呼び元）ごとの回数と、読まれた物の名
//   作り直し（updateMatrixWorld・updateWorldMatrix をその物で呼ぶ）が済んだ物は数えない。three の中の読みは、その物の作り直しの途中なら数えない。
const { open } = require('./harness');
const ST = process.argv[2] || '1', N = +(process.argv[3] || 600), XQ = process.argv[4] || '';
(async () => {
  const b = await require('playwright').chromium.launch({ args: ['--use-gl=swiftshader', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const { p, errs } = await open(b, 120, 260, 1, `autostart&bot=human&seed=7&q=low&fresh&stage=${ST}${XQ ? '&' + XQ : ''}`);
  const r = await p.evaluate(async (N) => {
    const L = window.__slice, R = L.R, T = L.THREE, O = T.Object3D.prototype; const stale = new Set(); let busy = 0; const st = { where: {}, objs: {}, frames: 0, readFrames: 0 };
    const nm = (o) => { const a = []; let x = o; while (x && x !== L.ride) { a.push(x.name || x.type); x = x.parent; } return a.reverse().slice(0, 3).join('/'); };
    const clear = (o) => { if (stale.size) o.traverse((c) => stale.delete(c)); };
    const u1 = O.updateMatrixWorld, u2 = O.updateWorldMatrix;
    O.updateMatrixWorld = function (f) { stale.delete(this); if (f || this.matrixAutoUpdate || this.matrixWorldNeedsUpdate) clear(this); busy++; try { return u1.call(this, f); } finally { busy--; } };
    O.updateWorldMatrix = function (up, ch, f) { if (up) { let x = this; while (x) { stale.delete(x); x = x.parent; } } else stale.delete(this); if (ch) clear(this); busy++; try { return u2.call(this, up, ch, f); } finally { busy--; } };
    let readThis = false; const objs = []; L.ride.traverse((o) => { if (o !== L.ride) objs.push(o); });
    const hook = (o) => { if (o.__mwHooked) return; o.__mwHooked = true; let mw = o.matrixWorld; Object.defineProperty(o, 'matrixWorld', { configurable: true, get() { if (stale.has(o) && !busy) { const s = new Error().stack.split('\n').slice(2).find((l) => !/three\.(core|module)|three-vrm/.test(l)) || '?'; const w = s.trim().replace(/^at /, '').replace(/\(.*\/js\//, '(').replace(/:\d+\)$/, ')'); st.where[w] = (st.where[w] || 0) + 1; const k = nm(o); st.objs[k] = (st.objs[k] || 0) + 1; readThis = true; } return mw; }, set(v) { mw = v; } }); };
    window.__pf2top = (ride) => { ride.updateWorldMatrix(false, false); objs.length = 0; ride.traverse((o) => { if (o !== ride) { objs.push(o); hook(o); stale.add(o); } }); };
    for (let i = 0; i < N; i++) { readThis = false; L.tick(1 / 60, true); stale.clear(); st.frames++; if (readThis) st.readFrames++; if (R.state.phase === 'clear' || R.state.phase === 'over') break; if (i % 5 === 0) await new Promise((r) => setTimeout(r, 0)); }
    const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
    return { frames: st.frames, readFrames: st.readFrames, where: top(st.where, 30), objs: top(st.objs, 25) }; }, N);
  console.log(JSON.stringify({ stage: ST, ...r, errs: errs.slice(0, 5) }, null, 1));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
