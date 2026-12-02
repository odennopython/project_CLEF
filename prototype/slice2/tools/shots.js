// 通しの中の場面を撮る。node tools/shots.js <query> <out-prefix> <seconds> [events,comma] [everySec]
//  events：模擬の出来事の名前（parry,perfect,cut,tell,...）。それぞれ最初の maxPer 回、起きた 0.05 秒後（止めの中）に撮る。everySec を渡すと一定間隔でも撮る。
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => { const b = await launch(); const q = process.argv[2], pre = process.argv[3], sec = +process.argv[4], evs = (process.argv[5] || '').split(',').filter(Boolean), every = +(process.argv[6] || 0), maxPer = +(process.env.MAXPER || 1), delay = +(process.env.DELAY || 0.05);
  const { p, errs } = await open(b, 390, 844, +(process.env.DPR || 1), q);
  const seen = {}; let t = 0, lastShot = -9, n = 0, lastEv = 0; const pending = [];
  while (t < sec) {
    const r = await p.evaluate(async ([steps, lastEv]) => { const L = window.__slice, C = L.R.combat; let S = C.sim(); const out = []; for (let i = 0; i < steps; i++) { L.tick(1 / 60, i === steps - 1); S = C.sim(); if (S) { if (S.events.length < lastEv) lastEv = 0; while (lastEv < S.events.length) { const e = S.events[lastEv++]; out.push(e.type + (e.type === 'tell' ? ':' + e.name : e.type === 'swing' ? ':' + e.kind : '')); } } } return { out, lastEv, mode: S && S.mode, done: S && S.done, phase: L.R.state.phase, ei: S && S.ei }; }, [3, lastEv]);
    lastEv = r.lastEv; t += 3 / 60;
    for (const e of r.out) { const base = e.split(':')[0]; for (const want of evs) if ((want === e || want === base) && (seen[e] = (seen[e] || 0) + 1) <= maxPer) pending.push({ at: t + delay, name: e.replace(':', '_') + (maxPer > 1 ? seen[e] : '') }); }
    for (let i = pending.length - 1; i >= 0; i--) if (t >= pending[i].at) { const f = `${pre}_${String(n++).padStart(2, '0')}_${pending[i].name}.png`; await p.screenshot({ path: path.join(SLICE2, 'shots', f) }); console.log(t.toFixed(2), f); pending.splice(i, 1); }
    if (every && t - lastShot >= every) { lastShot = t; const f = `${pre}_t${String(Math.round(t)).padStart(3, '0')}.png`; await p.screenshot({ path: path.join(SLICE2, 'shots', f) }); console.log(t.toFixed(2), f, r.mode, r.phase, r.ei); }
    if (r.phase === 'clear' || r.phase === 'over') { if (process.env.STOPEND) break; }
  }
  const fin = await p.evaluate(() => { const L = window.__slice; return { cam: L.cam.stats(), anims: L.present.stat.anims, info: L.info, err: document.getElementById('err').textContent }; });
  console.log(JSON.stringify(fin), JSON.stringify(errs.slice(0, 10))); await b.close(); })();
