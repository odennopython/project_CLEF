// 手応えの層の記録（docs/101）。同じ種・同じ動作（autostart&bot=${process.env.BOT || 'human'}&seed=7&fresh）を 60fps で 1 コマずつ進め、各コマの層の値を JSON に、指定した瞬間の前後を PNG に残す。
//   走査：node tools/feel_rec.js $PWD <出力> scan [feel] [最大コマ]       → <出力>/scan_<feel>.json（各コマ：時間の倍率・止め・カメラ・画面・音・体の動きの量・出来事）
//   撮影：node tools/feel_rec.js $PWD <出力> shoot [feel] <窓の JSON>    → <出力>/f<feel>/<名>_<コマ>.png（窓＝[{ name, f0, f1 }]、f は走査のコマ番号）
//   出来事で撮る：node tools/feel_rec.js $PWD <出力> shootev [feel] <JSON>  → <出力>/f<feel>/<名>_<コマ>.png と ev_win.json（JSON＝[{ name, ev:'parry', nth:2, post:48 }]、nth は 0 から）
//     **戦いの間の継ぎ目は、次の相手を作る非同期の読み込みと描画に左右され、走査と撮影でコマがずれる**（docs/101 §3.3）。そのため、2 戦目より後の瞬間はこちらで撮る：
//     相手の打ち（'strike'）で描き始め、狙う出来事が 40 コマ以内に来ればその後 post コマまで残し、来なければ捨てる（前は打ちから＝おおよそ 11 コマ）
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
        ev: (() => {   // 乗りこなしの瞬間（どの feel でも同じ判定）：r:land／r:landBig＝跳びの高さ jy が 0.05 を下回ったコマ（0.6 m 以上は大）、r:turn＝板の向き by が 1 コマで 0.05 rad 超（0.3 秒に 1 回）
          const jy = h.ext.jy || 0, by = h.ext.by || 0, rs = L._rs || (L._rs = { air: false, by, cd: 0, jm: 0 });
          if (jy > 0.05) { rs.air = true; rs.jm = Math.max(rs.jm, jy); } else if (rs.air) { rs.air = false; L._ev.push(rs.jm >= 0.6 ? 'r:landBig' : 'r:land'); rs.jm = 0; }
          rs.cd--; if (Math.abs(by - rs.by) > 0.05 && jy <= 0.03 && rs.cd <= 0 && S && !['arrive', 'intro', 'victory', 'falling'].includes(S.mode)) { rs.cd = 18; L._ev.push('r:turn'); } rs.by = by;
          return L._ev.splice(0); })(), sfx: L._sfx.splice(0),
        fovK: +C.fovKick.toFixed(3), shFov: +(SH.fov || 0).toFixed(3), shE: +(SH.e || 0).toFixed(3), roll: +((SH.roll || 0) + (SH.rz || 0)).toFixed(3), kx: +(C.kx * 0.08).toFixed(4), ky: +(C.ky * 0.05).toFixed(4), kz: +((C.kz || 0) * 0.12).toFixed(4), shake: +(C.shake).toFixed(4), fov: +cam.fov.toFixed(2),
        camMv: d(cp, pv.cam), camRot: ang,
        kick: +pc.uKick.value.toFixed(3), white: +pc.uWhite.value.toFixed(3), shade: +pc.uShade.value.toFixed(3), sat: +(L.FE.satT < L.FE.satD + L.FE.satR ? L.FE.satK : 1).toFixed(2), shock: L.post.shockNow ? L.post.shockNow() : 0, quiet: +(L.FE.quietL || 0).toFixed(2),
        sparks: L.fx.stat.sparks || 0, chips: L.fx.stat.chips || 0,
        hA: h.anim, eA: en && en.root.visible ? en.anim : '', hJ: +((h.ext.jy || 0)).toFixed(3), hSpin: +((h.ext.bspin || 0)).toFixed(2), eRim: en ? +(en.rimT || 0).toFixed(2) : 0,
        hMv: d(hc, pv.h), hTip: d(ht, pv.ht), eMv: d(ec, pv.e), eTip: d(et, pv.et),
        eD: S ? +S.dirPE().d.toFixed(3) : 0,
        hx: +h.root.position.x.toFixed(4), hz: +h.root.position.z.toFixed(4), hRz: +h.mv.rotation.z.toFixed(4), hRx: +h.mv.rotation.x.toFixed(4), hBy: +((h.ext.by || 0)).toFixed(3), hY: +h.mv.position.y.toFixed(4), v: R.roll ? +(R.roll.v || 0).toFixed(3) : 0,
        ex: en ? +en.root.position.x.toFixed(4) : 0, ez: en ? +en.root.position.z.toFixed(4) : 0, eRz: en ? +en.mv.rotation.z.toFixed(4) : 0, eRx: en ? +en.mv.rotation.x.toFixed(4) : 0, clash: L.clash && L.clash.act ? L.clash.act.length : 0, stop: L.clash && L.clash.isStop ? 1 : 0, edge: pc.uEdgeW ? +pc.uEdgeW.value.toFixed(3) : 0,
        hW: h.own && h.own.uFlash && h.own.uFlash.value.r != null ? +h.own.uFlash.value.r.toFixed(3) : 0, eW: en && en.own && en.own.uFlash && en.own.uFlash.value.r != null ? +en.own.uFlash.value.r.toFixed(3) : 0 };
      pv.h = hc; pv.ht = ht; pv.e = ec; pv.et = et; pv.cam = cp; pv.q = cq; return r; };
    // 次の相手の人物は非同期で作られる（main.js の buildEnemy）。作っている間にコマを進めると、継ぎ目の長さがその時の処理の速さで変わる（scan と shoot で時刻がずれる）。
    // そのため、作っている間はコマを進めず、実時間で待つ（L._busy）。これで scan と shoot のコマが一致する
    L._busy = () => Object.keys(L.building || {}).length > 0;
    L._step = (want) => { L.tick(1 / 60, !!want); L._fr++; return L._row(); };
  });
  if (MODE === 'scan') {
    const MAX = +(process.argv[6] || 5400), rows = [];
    for (let k = 0; k < MAX; k += 300) {
      const part = await p.evaluate((n) => { const L = window.__slice, out = []; for (let i = 0; i < n && !L._busy(); i++) out.push(L._step(false)); return out; }, Math.min(300, MAX - k));
      rows.push(...part); k += part.length - Math.min(300, MAX - k); while (await p.evaluate(() => window.__slice._busy())) await new Promise((ok) => setTimeout(ok, 250)); const fin = part.find((r) => r.ev.includes('issen:fin')); if (fin && rows.length > fin.f + 240) break; }
    const feelSt = await p.evaluate(() => { const L = window.__slice; return { feel: L.feel ? L.feel.st.n : null, clash: L.clash && L.clash.stat ? L.clash.stat : null }; });
    fs.writeFileSync(path.join(OUT, `scan_${FEEL === '' ? 'def' : FEEL}.json`), JSON.stringify({ q, rows, feelSt, errs }));
    console.log(JSON.stringify({ frames: rows.length, ev: rows.filter((r) => r.ev.length).map((r) => r.f + ':' + r.ev.join('+')).join(' '), feelSt, errs: errs.slice(0, 5) }));
  } else if (MODE === 'shootev') {
    const SP = JSON.parse(fs.readFileSync(process.argv[6], 'utf8')), dir = path.join(OUT, 'f' + (FEEL === '' ? 'def' : FEEL)); fs.mkdirSync(dir, { recursive: true });
    const ARM = (process.env.ARM || 'strike').split(','), WITHIN = +(process.env.WITHIN || 40);   // 描き始めの出来事（既定は相手の打ち）と、狙う出来事が来るまでの上限のコマ
    const cnt = {}, out = []; let buf = null, f = 0, left = SP.slice(); const MAXF = +(process.env.MAXF || 4000);
    while (left.length && f < MAXF) {
      while (await p.evaluate(() => window.__slice._busy())) await new Promise((ok) => setTimeout(ok, 250));
      if (!buf) {   // 描かずに進め、打ちが来たら止まる
        const r = await p.evaluate(([n, ARM]) => { const L = window.__slice, ev = []; let i = 0; for (; i < n && !L._busy(); i++) { const row = L._step(false); ev.push([row.f, row.ev]); if (row.ev.some((x) => ARM.includes(x))) { i++; break; } } return { i, ev }; }, [300, ARM]);
        f += r.i; let armed = false;
        for (const [fr, es] of r.ev) for (const e of es) { cnt[e] = (cnt[e] || 0) + 1; if (ARM.includes(e) && fr === f) armed = true; for (const sp of left) if (e === sp.ev && cnt[e] - 1 === sp.nth) console.error('打ちの外で来た', sp.name, fr); }
        if (armed) buf = { t0: f, imgs: [], hit: null };
        continue; }
      const r = await p.evaluate(() => { const L = window.__slice; const row = L._step(true); return { row, img: L.renderer.domElement.toDataURL('image/png') }; });
      f = r.row.f; buf.imgs.push([f, r.img]);
      for (const e of r.row.ev) { cnt[e] = (cnt[e] || 0) + 1; if (!buf.hit) { const sp = left.find((x) => x.ev === e && x.nth === cnt[e] - 1); if (sp) buf.hit = { sp, at: f }; } }
      if (!buf.hit && f - buf.t0 > WITHIN) { buf = null; continue; }
      if (buf.hit && f >= buf.hit.at + (buf.hit.sp.post || 48)) { const { sp, at } = buf.hit;
        for (const [fr, img] of buf.imgs) fs.writeFileSync(path.join(dir, `${sp.name}_${String(fr).padStart(5, '0')}.png`), Buffer.from(img.split(',')[1], 'base64'));
        out.push({ name: sp.name, at, f0: buf.imgs[0][0], f1: f }); left = left.filter((x) => x !== sp); buf = null; console.error('撮った', sp.name, at); }
    }
    fs.writeFileSync(path.join(dir, 'ev_win.json'), JSON.stringify(out));
    console.log(JSON.stringify({ shot: out, left: left.map((x) => x.name), errs: errs.slice(0, 5) }));
  } else {
    const W = JSON.parse(fs.readFileSync(process.argv[6], 'utf8')), dir = path.join(OUT, 'f' + (FEEL === '' ? 'def' : FEEL)); fs.mkdirSync(dir, { recursive: true });
    const want = new Map(); for (const w of W) for (let f = w.f0; f <= w.f1; f++) { if (!want.has(f)) want.set(f, []); want.get(f).push(w.name); }
    const last = Math.max(...want.keys()); const log = [];
    for (let f = 1; f <= last;) {
      const nxt = [...want.keys()].filter((x) => x >= f).sort((a, b) => a - b)[0];
      while (await p.evaluate(() => window.__slice._busy())) await new Promise((ok) => setTimeout(ok, 250));
      if (nxt - f > 2) { const done = await p.evaluate((n) => { const L = window.__slice; let i = 0; for (; i < n && !L._busy(); i++) L._step(false); return i; }, nxt - 2 - f); f += done; continue; }
      const r = await p.evaluate(() => { const L = window.__slice; const row = L._step(true); return { row, img: L.renderer.domElement.toDataURL('image/png') }; });
      if (want.has(f)) for (const nm of want.get(f)) fs.writeFileSync(path.join(dir, `${nm}_${String(f).padStart(5, '0')}.png`), Buffer.from(r.img.split(',')[1], 'base64'));
      log.push(r.row); f++;
    }
    fs.writeFileSync(path.join(dir, 'rows.json'), JSON.stringify(log));
    console.log(JSON.stringify({ shot: want.size, errs: errs.slice(0, 5) }));
  }
  await b.close();
})();
