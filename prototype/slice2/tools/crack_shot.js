// 得物の崩れ（docs/100 §6.3、js/signs.js・shade.js の USE_CRK）の確かめ：遊ぶ画のまま、同じコマで崩れだけを 0 / 0.5 / とどめ に替えて撮る。
//   T＝止める秒（戦いの最中を選ぶ）、Q＝URL（ステージ・敵）。KS＝崩れの段（既定 0,0.5,1r。r＝とどめが入る）。時計はほぼ止めて（1e-4 秒）撮る＝同じ姿勢
//   NAME=x T=5 node tools/crack_shot.js → shots/signs/<NAME>_<段>.png（全体）・<NAME>_<段>_z.png（相手のまわりを 2 倍）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
(async () => { const NAME = process.env.NAME || 'crack', OUT = path.join(SLICE2, 'shots', 'signs'); fs.mkdirSync(OUT, { recursive: true });
  const T = +(process.env.T || 5), KS = (process.env.KS || '0,0.5,1r').split(','), DPR = +(process.env.DPR || 1);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, DPR, process.env.Q || 'autostart&bot=human&seed=7&fresh&q=high'); let t = 0;
  while (t < T - 1e-6) { const n = Math.min(60, Math.round((T - t) * 60)); await p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n); t += n / 60; }
  const out = [];
  for (const k of KS) { const v = parseFloat(k), r = /r/.test(k);
    const m = await p.evaluate(([v, r]) => { const L = window.__slice, s = L.present.signs, e = L.enemy; s.st.force = [v, r]; s.crack(e, v, r); const c = s.st.crack.get(e); c.v = v; c.g = r ? 1 : 0; c.last = v; c.want = v; c.vmax = v; c.snap = false; c.pw = /^rv_.*_[ts][A-Z]*$|^k_|^intro$/.test(e.animRaw || "") ? 0 : 1;   /* 崩れの姿勢の重み：時計を止めて撮るので、なじむのを待たずに置く */
      for (let i = 0; i < 2; i++) L.tick(1e-4, i === 1);
      const cam = L.cam.camera || L.camera, q = e.chest(new (cam.position.constructor)()).project(cam); return { es: [Math.round((q.x * 0.5 + 0.5) * innerWidth), Math.round((0.5 - q.y * 0.5) * innerHeight)], crack: e.own.uCrack.value.toArray().map((x) => +x.toFixed(2)), info: L.info, mode: L.R.combat.sim() && L.R.combat.sim().mode }; }, [v, r]);
    const tag = k.replace('.', ''), f = path.join(OUT, `${NAME}_${tag}.png`); await p.screenshot({ path: f });
    const W = 260, H = 340, x = Math.max(0, Math.min(390 - W, m.es[0] - W / 2)), y = Math.max(0, Math.min(844 - H, m.es[1] - H / 2));
    await p.screenshot({ path: path.join(OUT, `${NAME}_${tag}_z.png`), clip: { x, y, width: W, height: H }, scale: 'device' });
    m.k = k; out.push(m); }
  console.log(JSON.stringify({ errs, out })); await b.close(); })();
