// ea_play.js：雑魚の型（docs/139、kumi.js）を遊ぶ距離で撮る。番の相手が型（kumiKey）を持ち、画に 2 人以上の相手が居る戦いのコマだけを撮る。
//   node tools/ea_play.js <stage> <出力の頭> [枚=4] [limit=180] [mob=3]   環境変数 Q＝足す問い、SEED（既定 7）、TYPE＝型（kumi.js の TYPES）：役が合う画の中の相手を全部その型にしてから撮る、FORM＝2（主の第二形）
//   出力：<頭>_<n>.png（390×844）と <頭>.json（撮ったコマの型・相手の数・頭の画素の位置）
const { open, launch } = require('./harness'), fs = require('fs');
(async () => {
  const [stage = '1', out = 'shots/ea_play', nShot = '4', limit = '180', mob = '3'] = process.argv.slice(2);
  const b = await launch(); const { p, errs } = await open(b, 390, 844, 1, `autostart&bot=human&seed=${process.env.SEED || 7}&stage=${stage}&mob=${mob}&q=high&fresh${process.env.Q ? '&' + process.env.Q : ''}`);
  let t = 0, last = -9; const got = [];
  while (t < +limit && got.length < +nShot) {
    const r = await p.evaluate(async ([TY, FM]) => { const L = window.__slice, C = L.R.combat; for (let i = 0; i < 12; i++) L.tick(1 / 60, i === 11); const S = C.sim(), e = L.R.enemy, ui = L.R.state.phase;
      if (FM && e && e.kumiForm && e.kumi && !e._eaForm) { e.kumiForm(FM); e._eaForm = 1; }   // FORM＝2：主の第二形（羽織を脱ぐ）で撮る
      if (TY && e) { const K = await import('/slice2/js/kumi.js'), roles = [].concat(K.TYPES[TY].role); if (roles.includes(e.role)) for (const c of [...new Set([e, ...Object.values(L.enemies || {})])]) if (c && !c.disposed && roles.includes(c.role) && c.kumiKey !== TY && c.setLook) c.setLook('k_' + TY); }
      if ((ui === 'over' || ui === 'clear') && document.querySelector('#ui .res')) { const el = document.querySelector('#ui .res'); if (el._go && L.R.time.real - L.R.ui._resAt > 1.0) el._go(); }
      const cs = [...new Set([e, ...Object.values(L.enemies || {})])].filter((c) => c && !c.disposed && c.root.visible), T = L.THREE;
      const pr = (v) => { const q = v.clone().project(L.camera); return [Math.round((q.x * 0.5 + 0.5) * 390), Math.round((0.5 - q.y * 0.5) * 844), q.z]; };
      const inF = cs.filter((c) => { const a = pr(c.head(new T.Vector3())); return a[2] < 1 && a[0] > 0 && a[0] < 390 && a[1] > 0 && a[1] < 844; });
      return { mode: S && S.mode, key: e && e.kumiKey, n: inF.length, keys: inF.map((c) => c.kumiKey || c.lookName), heads: inF.map((c) => pr(c.head(new T.Vector3())).slice(0, 2)), cine: !!(L.cam.cine), occ: (() => { try { const o = L.occ && L.occ(); return o ? +(o.ratioD || 0).toFixed(3) : null; } catch (e) { return null; } })() }; }, [process.env.TYPE || '', +(process.env.FORM || 0)]);   // occ：主人公の隠れ率（mob_run と同じ L.occ）
    t += 12 / 60;
    if (r.key && (!process.env.TYPE || r.key === process.env.TYPE) && r.n >= +(process.env.MINN || 2) && /stalk|approach/.test(r.mode || '') && !r.cine && t - last > 2.5) { const f = `${out}_${got.length}.png`; await p.screenshot({ path: f }); got.push(Object.assign({ f, t: +t.toFixed(1) }, r)); last = t; }
  }
  fs.writeFileSync(`${out}.json`, JSON.stringify({ stage, q: process.env.Q || '', errs: errs.length, errList: errs.slice(0, 5), got }, null, 1)); console.log(JSON.stringify({ stage, got: got.length, errs: errs.length })); await b.close();
})();
