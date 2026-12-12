// カメラの発散の元を捕まえる（CM、docs/149・docs/154 Q1）：qa_sweep.js の lose の段と同じ手で負けまで遊び、毎コマ cam.update の後にカメラの値を見張る。
//   値が 500m を越えるか有限でなくなった最初のコマで、その前後のカメラの中の状態（寄せの画・負けの画・状況の円・迎えの画・滑り）を書き出す。
//   node tools/cam_diverge.js [回数=3] [stage=2] [dmg=400]
const Q = require('./qa_lib');
const N = +(process.argv[2] || 3), STAGE = process.argv[3] || '2', DMG = +(process.argv[4] || 400);
const ALL = Q.PROG({ cleared: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1, 7: 1 }, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 } });
(async () => { const b = await Q.launch();
  for (let run = 0; run < N; run++) {
    const r = await Q.openQA(b, `stage=${STAGE}&card=1&seed=${7 + run}&q=low`, { init: Q.seed(ALL, Q.META()) }); const p = r.p; await Q.wait(p, 900); await Q.tap(r, 195, 520); await Q.wait(p, 1500);
    await p.evaluate(() => { const L = window.__slice, C = L.cam, R = window.RIDE, W = window.__dv = { hit: null, hist: [], n: 0, max: 0 };
      const snap = () => { const S = R.combat.sim(), h = L.hero && L.hero.root, e = R.enemy && R.enemy.root, cam = L.camera, f = (v) => (v && v.length ? v.map((x) => +(+x).toPrecision(5)) : v);
        return { n: W.n, t: +(R.time.real || 0).toFixed(3), mode: S && S.mode, ph: R.state.phase, C: f([C.px, C.py, C.pz, C.lx, C.ly, C.lz, C.fov]), cam: f([cam.position.x, cam.position.y, cam.position.z]), init: C.init,
          cine: C.cine ? { idx: C.cine.idx, t: +C.cine.t.toFixed(3), free: !!C.cine.free, close: !!C.cine.close, ride: !!C.cine.ride, sh: C.cine.shots.map((s) => ({ dur: s.dur, pos: f(s.pos), look: f(s.look), fov: s.fov, tr: !!s.track })) } : null,
          ls: C.ls ? { t: +C.ls.t.toFixed(3), F: C.ls.F ? { L: f(C.ls.F.L), D: C.ls.F.D } : null, p0: f(C.ls.p0), l0: f(C.ls.l0), pit: C.ls.pit, yaw: C.ls.yaw } : null, aim: C.loseAim ? f([C.loseAim.x, C.loseAim.z, C.loseAim.dx, C.loseAim.dz, C.loseAim.dist]) : null,
          fS: C.fS ? { L: f(C.fS.L), D: C.fS.D, th: C.fS.th } : null, fz: C.fz, gl: C.gl ? { t: C.gl.t, dur: C.gl.dur, orbit: C.gl.orbit, a: f(C.gl.a) } : null, arr: C.arr ? { w: C.arr.w } : null, ext: C.ext, armX: C.armX, armK: C.armK, yawFix: C.yawFix, swing: C.swing, win: C.win, fw: C.fw,
          hero: h ? f([h.position.x, h.position.y, h.position.z]) : null, en: e ? f([e.position.x, e.position.y, e.position.z, e.visible ? 1 : 0]) : null, sp: S ? f([S.p.x, S.p.z, S.e.x, S.e.z]) : null, stat: { kc: C.stat.kc && C.stat.kc.s, cuts: C.stat.cuts } }; };
      const up = C.update; C.update = (...a) => { const pre = W.hit ? null : snap(); up(...a); W.n++; if (W.hit) return; const v = [C.px, C.py, C.pz, C.lx, C.ly, C.lz, L.camera.position.x, L.camera.position.y], m = Math.max(...v.map((x) => (isFinite(x) ? Math.abs(x) : 1e30)));
        W.hist.push(pre); if (W.hist.length > 4) W.hist.shift(); if (m > W.max) W.max = m; if (m > 2000) W.hit = { pre: W.hist.slice(), post: snap() }; }; });
    await p.evaluate(() => { const C = window.RIDE.combat; C.bot(true, 'human'); }); await Q.tick(p, 600, false);
    await p.evaluate((d) => { const C = window.RIDE.combat; C.CFG.K.dmg = d; C.bot(true, 'runner'); }, DMG);
    let u; let rv = 0; for (let i = 0; i < 300; i++) { await Q.tick(p, 15, false); u = await Q.uiProbe(p); rv = await p.evaluate(() => { const S = window.RIDE.combat.sim(); return S ? (S.rv ? 1 : 0) + (S.lifeLeft ? S.lifeLeft() * 10 : 0) : -1; }); if (u.mode === 'defeat') break; }
    await p.evaluate(() => { const C = window.RIDE.combat; C.bot(false); C.CFG.K.dmg = 1; }); await Q.wait(p, 1200);
    for (let i = 0; i < 40; i++) await Q.wait(p, 250);
    const w = await p.evaluate(() => ({ hit: window.__dv.hit, max: window.__dv.max, n: window.__dv.n }));
    console.log(JSON.stringify({ run, rv, atLose: u && u.mode, max: w.max, frames: w.n, hit: w.hit }, null, 0).slice(0, 12000));
    await p.context().close(); }
  await b.close(); })();
