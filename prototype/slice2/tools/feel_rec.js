// 手応えの層の記録（docs/101）。同じ種・同じ動作（autostart&bot=${process.env.BOT || 'human'}&seed=7&fresh）を 60fps で 1 コマずつ進め、各コマの層の値を JSON に、指定した瞬間の前後を PNG に残す。
//   走査：node tools/feel_rec.js $PWD <出力> scan [feel] [最大コマ]       → <出力>/scan_<feel>.json（各コマ：時間の倍率・止め・カメラ・画面・音・体の動きの量・出来事）
//   撮影：node tools/feel_rec.js $PWD <出力> shoot [feel] <窓の JSON>    → <出力>/f<feel>/<名>_<コマ>.png（窓＝[{ name, f0, f1 }]、f は走査のコマ番号）
//   feel を '' にすると ?feel なし（＝今の既定）。DPR=1・W=390・H=844 が既定。Q=… で引数を足す。
const SL = process.argv[2], OUT = process.argv[3], MODE = process.argv[4] || 'scan', FEEL = process.argv[5] == null ? '' : process.argv[5];
const { open, launch } = require(SL + '/tools/harness'), path = require('path'), fs = require('fs');
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await launch();
  const q = `autostart&bot=${process.env.BOT || 'human'}&seed=${process.env.SEED || 7}&fresh&q=high${FEEL !== '' ? '&feel=' + FEEL : ''}${process.env.Q ? '&' + process.env.Q : ''}`;
  const { p, errs } = await open(b, +(process.env.W || 390), +(process.env.H || 844), +(process.env.DPR || 1), q);
  await p.evaluate(() => { const L = window.__slice, R = L.R, T = L.THREE; L._fr = 0; L._ev = []; L._sfx = [];
    R.bus.on('k', (e) => { if (e && e.type) L._ev.push(e.type + (e.type === 'issen' ? (e.final ? ':fin' : '') : e.type === 'cut' && e.big ? ':big' : '')); });
    const s0 = R.audio.sfx; R.audio.sfx = function (n, o) { L._sfx.push(n); return s0.call(this, n, o); };
    L._pv = { h: null, e: null, cam: null, q: null };
    L._row = () => { const S = R.combat.sim(), C = L.cam, SH = C.sh || {}, pc = L.post.comp, cam = L.camera, h = L.hero, e = R.char && R.char.createEnemy ? null : null; const en = L.enemy;
      const hc = h.chest(new T.Vector3()).sub(h.root.getWorldPosition(new T.Vector3())), ht = h.tip ? h.tip(new T.Vector3()).sub(h.root.getWorldPosition(new T.Vector3())) : null;
      const ec = en && en.root.visible ? en.chest(new T.Vector3()).sub(en.root.getWorldPosition(new T.Vector3())) : null, et = en && en.tip && en.root.visible ? en.tip(new T.Vector3()).sub(en.root.getWorldPosition(new T.Vector3())) : null;
      const cp = cam.getWorldPosition(new T.Vector3()).sub(L.ride.position), cq = cam.quaternion.clone(), pv = L._pv;
      const d = (a, b) => (a && b ? +a.distanceTo(b).toFixed(4) : 0);
      const ang = pv.q ? +(2 * Math.acos(Math.min(1, Math.abs(cq.dot(pv.q)))) * 180 / Math.PI).toFixed(3) : 0;
      const r = { f: L._fr, rt: S ? +S.rt.toFixed(4) : 0, gt: S ? +S.gt.toFixed(4) : 0, sc: +R.time.scale.toFixed(3), held: L.fx.held() ? 1 : 0, flow: +(L.FE.flow).toFixed(3), mode: S ? S.mode : '',
        ev: L._ev.splice(0), sfx: L._sfx.splice(0),
        fovK: +C.fovKick.toFixed(3), shFov: +(SH.fov || 0).toFixed(3), shE: +(SH.e || 0).toFixed(3), roll: +((SH.roll || 0) + (SH.rz || 0)).toFixed(3), kx: +(C.kx * 0.08).toFixed(4), ky: +(C.ky * 0.05).toFixed(4), kz: +((C.kz || 0) * 0.12).toFixed(4), shake: +(C.shake).toFixed(4), fov: +cam.fov.toFixed(2),
        camMv: d(cp, pv.cam), camRot: ang,
        kick: +pc.uKick.value.toFixed(3), white: +pc.uWhite.value.toFixed(3), shade: +pc.uShade.value.toFixed(3), sat: +(L.FE.satT < L.FE.satD + L.FE.satR ? L.FE.satK : 1).toFixed(2), shock: L.post.shockNow ? L.post.shockNow() : 0, quiet: +(L.FE.quietL || 0).toFixed(2),
        sparks: L.fx.stat.sparks || 0, chips: L.fx.stat.chips || 0,
        hA: h.anim, eA: en && en.root.visible ? en.anim : '', hJ: +((h.ext.jy || 0)).toFixed(3), hSpin: +((h.ext.bspin || 0)).toFixed(2), eRim: en ? +(en.rimT || 0).toFixed(2) : 0,
        hMv: d(hc, pv.h), hTip: d(ht, pv.ht), eMv: d(ec, pv.e), eTip: d(et, pv.et),
        eD: S ? +S.dirPE().d.toFixed(3) : 0 };
      pv.h = hc; pv.ht = ht; pv.e = ec; pv.et = et; pv.cam = cp; pv.q = cq; return r; };
  });
  if (MODE === 'scan') {
    const MAX = +(process.argv[6] || 5400), rows = [];
    for (let k = 0; k < MAX; k += 300) {
      const part = await p.evaluate((n) => { const L = window.__slice, out = []; for (let i = 0; i < n; i++) { L.tick(1 / 60, false); L._fr++; out.push(L._row()); } return out; }, Math.min(300, MAX - k));
      rows.push(...part); const fin = part.find((r) => r.ev.includes('issen:fin')); if (fin && rows.length > fin.f + 240) break; }
    const feelSt = await p.evaluate(() => (window.__slice.feel ? window.__slice.feel.st.n : null));
    fs.writeFileSync(path.join(OUT, `scan_${FEEL === '' ? 'def' : FEEL}.json`), JSON.stringify({ q, rows, feelSt, errs }));
    console.log(JSON.stringify({ frames: rows.length, ev: rows.filter((r) => r.ev.length).map((r) => r.f + ':' + r.ev.join('+')).join(' '), feelSt, errs: errs.slice(0, 5) }));
  } else {
    const W = JSON.parse(fs.readFileSync(process.argv[6], 'utf8')), dir = path.join(OUT, 'f' + (FEEL === '' ? 'def' : FEEL)); fs.mkdirSync(dir, { recursive: true });
    const want = new Map(); for (const w of W) for (let f = w.f0; f <= w.f1; f++) { if (!want.has(f)) want.set(f, []); want.get(f).push(w.name); }
    const last = Math.max(...want.keys()); const log = [];
    for (let f = 1; f <= last;) {
      const nxt = [...want.keys()].filter((x) => x >= f).sort((a, b) => a - b)[0];
      if (nxt - f > 2) { await p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) { L.tick(1 / 60, false); L._fr++; L._row(); } }, nxt - 2 - f); f = nxt - 2; continue; }
      const r = await p.evaluate(() => { const L = window.__slice; L.tick(1 / 60, true); L._fr++; const row = L._row(); return { row, img: L.renderer.domElement.toDataURL('image/png') }; });
      if (want.has(f)) for (const nm of want.get(f)) fs.writeFileSync(path.join(dir, `${nm}_${String(f).padStart(5, '0')}.png`), Buffer.from(r.img.split(',')[1], 'base64'));
      log.push(r.row); f++;
    }
    fs.writeFileSync(path.join(dir, 'rows.json'), JSON.stringify(log));
    console.log(JSON.stringify({ shot: want.size, errs: errs.slice(0, 5) }));
  }
  await b.close();
})();
