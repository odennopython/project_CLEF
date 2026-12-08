// 得物の種類の確かめ（docs/78 §62・§63）：弓の戦いで、相手・主人公・カメラの位置と、相手が画に入っているか、画の高さに占める背丈の割合（hfrac＝頭の天辺〜足、画の高さ＝1）を 0.5 秒ごとに出す（測りの道具。数字だけ）
//   node tools/arms_probe.js [stage=5] [set=3] [foe=2] [秒=12]
const { open, launch } = require('./harness');
(async () => {
  const [st = '5', set = '3', foe = '2', sec = '12'] = process.argv.slice(2);
  const b = await launch();
  const { p, errs } = await open(b, 390, 844, 2, `autostart&bot=human&seed=7&q=high&fresh&noteach&mob=${process.env.MOB || '0'}&stage=${st}&set=${set}&foe=${foe}`);
  const rows = await p.evaluate((sec) => { const L = window.__slice, T = L.THREE, out = [];
    for (let i = 0; i < sec * 2; i++) { for (let k = 0; k < 30; k++) L.tick(1 / 60, k === 29); const S = L.R.combat.sim(), e = L.enemyNow ? L.enemyNow() : L.R.enemy, cam = L.camera;
      const hd = e && e.head ? e.head(new T.Vector3()) : null, q = hd ? hd.clone().project(cam) : null, qt = hd ? hd.clone().add(new T.Vector3(0, 0.13, 0)).project(cam) : null, f = e ? e.root.getWorldPosition(new T.Vector3()).project(cam) : null;
      out.push({ gt: +S.gt.toFixed(1), mode: S.mode, E: [+S.e.x.toFixed(2), +S.e.z.toFixed(2), +(S.hOf ? S.hOf(S.e.x) : 0).toFixed(2)], P: [+S.p.x.toFixed(2), +S.p.z.toFixed(2)], vis: e && e.root.visible, role: e && e.role, head: q && [+q.x.toFixed(2), +q.y.toFixed(2)], feet: f && [+f.x.toFixed(2), +f.y.toFixed(2)], hfrac: qt && f ? +((qt.y - f.y) / 2).toFixed(3) : null, act: S.action ? S.action.name : '', B: Math.round(S.e.B), vg: S.vg && S.vg.stat, calls: L.info && L.info.calls }); }
    return out; }, +sec);
  for (const r of rows) console.log(JSON.stringify(r));
  console.log('errs', errs.length, errs[0] || ''); await b.close();
})();
