// O1（docs/154 §29・docs/149 §21）：修練の崩しの試す（bot human）で、倒れ（falling）の 0.3〜1.0 秒に顔がカメラを向くかを、決まった形で探す。
// node tools/dj_o1probe.js [warm,…]   warm＝bot を入れる前に進めるコマの数（qa_regress の O1 は、入るまでの待ちが実時間なので、ここが回ごとに揺れる）
//   1 コマごとに R.dojo.step() を回し、倒れに入った所から 0.1 秒ごとに：顔とカメラの角（< 60 で向く）・カメラの寄せ（cine 等）・主人公と木人の位置・主人公の滑り（P.tw）
const { open, launch } = require('./harness');
const WARM = (process.argv[2] || '0,7,13,29,41,60').split(',').map(Number), FALLS = +(process.env.FALLS || 3), SHOT = process.env.SHOT, EXTRA = process.env.Q ? '&' + process.env.Q : '', path = require('path'), fs = require('fs');   // SHOT=dir：倒れの 0.3〜1.0 秒を 0.1 秒ごとに撮る（FALLS 回目の倒れ）。Q=djhead=0 で直しを外す
const FACE = () => { const L = window.__slice, T = L.THREE, S = L.R.combat.sim(); if (!S) return null; const hd = L.hero.vrm.humanoid.getNormalizedBoneNode('head'), f = new T.Vector3(0, 0, -1).applyQuaternion(hd.getWorldQuaternion(new T.Quaternion())); f.y = 0; f.normalize(); const tc = L.camera.getWorldPosition(new T.Vector3()).sub(hd.getWorldPosition(new T.Vector3())); tc.y = 0; tc.normalize();
  const cam = L.cam, P = S.p, E = S.e, cp = L.camera.position, hp = L.hero.root.position;
  return { mode: S.mode, pa: S.pa ? S.pa.kind : '', face: Math.round(Math.acos(Math.max(-1, Math.min(1, f.dot(tc)))) * 57.3), cine: !!(cam && cam.cine), close: !!(cam && cam.closeQ), vista: !!(cam && cam.vistaQ), gl: !!(cam && cam.gl), fw: cam ? +(cam.fw || 0).toFixed(2) : 0,
    pe: [+(E.x - P.x).toFixed(2), +(E.z - P.z).toFixed(2)], ptw: !!P.tw, cam: [+(cp.x - hp.x).toFixed(1), +(cp.y - hp.y).toFixed(1), +(cp.z - hp.z).toFixed(1)], yaw: +L.hero.root.rotation.y.toFixed(2), ndc: (() => { const q = hd.getWorldPosition(new T.Vector3()).project(L.camera); return [+q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(3)]; })(), dist: +L.camera.getWorldPosition(new T.Vector3()).distanceTo(hd.getWorldPosition(new T.Vector3())).toFixed(2) }; };
(async () => { const b = await launch();
  for (const W of WARM) { const { p, errs } = await open(b, 390, 844, 1, 'q=low&stage=1&dojo=kuzushi&dm=try&autostart=1&seed=7&skills=all' + EXTRA, {});
    const res = await p.evaluate(async ([W, F, FALLS]) => { const L = window.__slice, D = window.RIDE.dojo, fn = (0, eval)('(' + F + ')'); const st = (n) => { for (let i = 0; i < n; i++) { L.tick(1 / 60, false); if (D && D.step) D.step(); } };
      st(W); window.RIDE.combat.bot(true, 'human'); const falls = []; let armed = true, k0 = -1, t = 0, cur = null;
      for (let i = 0; i < 60 * 240 && falls.length < FALLS + (cur ? 1 : 0); i++) { st(1); t++; const x = fn(); if (!x) continue;
        if (!cur && armed && x.mode === 'falling') { cur = { at: t, s: [] }; armed = false; k0 = t; }
        if (!armed && !cur && x.mode !== 'falling') armed = true;
        if (cur) { const dt = t - k0; if (dt % 6 === 0 && dt >= 18 && dt <= 60) cur.s.push(Object.assign({ t: +(dt / 60).toFixed(1) }, x)); if (dt > 60) { falls.push(cur); cur = null; } } }
      return falls; }, [W, FACE.toString(), FALLS]);
    if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); const at = res[FALLS - 1].at; await p.reload(); await p.waitForFunction('window.__slice && window.__slice.ready', null, { timeout: 300000 });
      await p.evaluate(([W, at]) => { const L = window.__slice, D = window.RIDE.dojo; const st = (n) => { for (let i = 0; i < n; i++) { L.tick(1 / 60, false); if (D && D.step) D.step(); } }; st(W); window.RIDE.combat.bot(true, 'human'); st(at + 17); }, [W, at]);
      for (let j = 0; j < 8; j++) { const fc = await p.evaluate((F) => { const L = window.__slice, D = window.RIDE.dojo; L.tick(1 / 60, true); if (D && D.step) D.step(); return (0, eval)('(' + F + ')')(); }, FACE.toString()); await p.screenshot({ path: path.join(SHOT, `f${j}_${fc.face}.png`) }); if (j < 7) await p.evaluate(() => { const L = window.__slice, D = window.RIDE.dojo; for (let i = 0; i < 5; i++) { L.tick(1 / 60, false); if (D && D.step) D.step(); } }); } }
    for (const f of res) { const bad = f.s.filter((x) => x.face < 60); console.log('W' + W, 'fall@' + f.at, bad.length ? 'FACE ' + bad.map((x) => x.t + 's:' + x.face).join(' ') : 'ok min' + Math.min(...f.s.map((x) => x.face)));
      if (bad.length || process.env.ALL) for (const x of f.s) console.log('   ', JSON.stringify(x)); }
    console.log('W' + W, 'errs=' + errs.length); await p.context().close(); }
  await b.close(); })();
