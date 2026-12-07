// カメラの受け口の確かめ（docs/78 §49）：mod:rest・mod:on iai／siege・nagi／nagi:end・finish を R.bus に手で出し、画角と位置の動き・エラー 0 を見る。node tools/cam_recv.js
const { open, launch } = require('./harness');
(async () => { const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, 'q=low&seed=7&autostart&bot=novice&stage=1');
  const run = (fn) => p.evaluate(fn);
  await run(() => { const L = window.__slice; for (let i = 0; i < 240; i++) L.tick(1 / 60, i % 30 === 0); });
  const res = await run(() => { const L = window.__slice, C = L.cam, R = L.R, cam = L.camera, out = {}; const step = (n) => { let mn = 1e9, mx = -1e9; for (let i = 0; i < n; i++) { L.tick(1 / 60, i % 30 === 0); mn = Math.min(mn, cam.fov); mx = Math.max(mx, cam.fov); } return [+mn.toFixed(2), +mx.toFixed(2)]; };
    out.base = step(30); R.bus.emit('mod:on', { kind: 'siege', from: 'back' }); step(60); out.sv0 = +C.md.sv.toFixed(2); out.m0 = R.combat.sim().mode; R.bus.emit('mod:off', { kind: 'siege' }); R.bus.emit('mod:on', { kind: 'iai' }); let im = 0; for (let i = 0; i < 90; i++) { step(1); im = Math.max(im, C.md.iv); } out.iv0 = +im.toFixed(2); R.bus.emit('mod:off', { kind: 'iai' }); R.bus.emit('nagi', { depth: 1 }); out.nagi = step(120); out.nb = +C.nb.toFixed(2); R.bus.emit('nagi:end', { why: 'cut' }); out.nagiEnd = step(20); out.nbEnd = +C.nb.toFixed(2); step(80); out.nbBack = +C.nb.toFixed(2);
    R.bus.emit('mod:rest', { dur: 1.5 }); out.cine0 = !!C.cine; out.mode0 = R.combat.sim().mode; out.rest = step(120); out.restMd = C.stat.mdMax; out.cine1 = !!C.cine; out.glideN = C.stat.glideN;
    R.bus.emit('mod:on', { kind: 'siege', from: 'back' }); step(90); out.sv = +C.md.sv.toFixed(2); R.bus.emit('mod:off', { kind: 'siege' }); step(60); out.svOff = +C.md.sv.toFixed(2);
    R.bus.emit('mod:on', { kind: 'iai' }); step(90); out.iv = +C.md.iv.toFixed(2); R.bus.emit('mod:off', { kind: 'iai' });
    R.bus.emit('finish', { grade: 2 }); out.grade = C.grade.v; out.grades = C.stat.grades; return out; });
  console.log(JSON.stringify({ res, errs: errs.slice(0, 5) })); await b.close(); })();
