// qa_float.js（QA、統括 2026-12-16「ステージ3 敵が宙に浮いている」、docs/154 §32）：敵の足（板の底）と、その場の地面の差を毎コマ測る。
//   node tools/qa_float.js           環境変数 STAGE（既定 3）・SEED（既定 7）・MIN（遊びの上限の分、既定 25）・KZ_SHELL=1・FLOAT_Q（URL に足す問い）
//   地面：敵の足より 0.6m 上から真下へ光線を打ち、最初に当たる、描かれていて不透明な形（人物・板・効果の透ける物は除く）。道・段・屋根・車両などの「立つ面」
//   測る人：番の相手と、画に出ている待ち手の全員（R.char.charOf）。浮き＝板の底 − 地面 > 0.15m が 0.3 秒以上続く所。沈み＝地面 − 板の底 > 0.15m が 0.3 秒以上
//   戦いは bot human、主人公は倒れない（毎コマ P=0）。ステージを通し切る（clear）か MIN 分で止める
const Q = require('./qa_lib'), path = require('path'), fs = require('fs');
const STAGE = +(process.env.STAGE || 3), SEED = +(process.env.SEED || 7), MIN = +(process.env.MIN || 25), SHELL = process.env.KZ_SHELL === '1';
const OUT = process.env.QA_OUT || path.join(Q.SLICE2, 'shots', 'qa', 'float'); fs.mkdirSync(OUT, { recursive: true });
const TAG = `s${STAGE}_seed${SEED}_${SHELL ? 'shell' : 'plain'}`, STRIPS = +(process.env.STRIPS || 8), SKINDS = (process.env.STRIP_KINDS || 'float').split(',');   // 浮き（既定）が 0.3 秒続いた所から 0.1 秒ごと 10 枚を撮る（最初の STRIPS 件）
const CLEARED = {}; for (let i = 1; i < STAGE; i++) CLEARED[i] = 1;
const PROBE = () => {
  const L = window.__slice, T = L.THREE, R = L.R, Cm = R.combat;
  const st = window.__fl = window.__fl || { f: 0, list: null, at: -99, run: {}, ev: [], n: 0, nChar: 0, dmin: 99, dmax: -99, hist: {} };
  const rc = new T.Raycaster(), v = new T.Vector3(), dn = new T.Vector3(0, -1, 0), bb = new T.Box3();
  const chars = () => { const out = new Set(); const e = R.enemy || L.enemy; if (e && e.root) out.add(e); const C = R.char; const n = (Cm.CFG && Cm.CFG.rounds && Cm.CFG.rounds.length) || 0; if (C && C.charOf) for (let i = 0; i < n; i++) { const c = C.charOf(i); if (c && c.root && !c.disposed) out.add(c); } return [...out]; };
  const shown = (o) => { for (let x = o; x; x = x.parent) if (x.visible === false) return false; return true; };
  window.__flStep = () => {
    const S = Cm.sim(); st.f++; if (!S) return; L.scene.updateMatrixWorld();   /* 描かないコマでも、動く形（越屋根・帯の屋根）の行列を今のコマに合わせる（EB docs/161 §17.6） */
    const cs = chars().filter((c) => shown(c.root));
    if (!st.list || st.f - st.at > 30) { const skip = new Set(); for (const c of chars()) c.root.traverse((x) => skip.add(x)); if (L.hero && L.hero.root) L.hero.root.traverse((x) => skip.add(x));
      const list = []; L.scene.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || skip.has(o)) return; const m = o.material; if (!m || Array.isArray(m) ? false : (m.transparent || m.depthWrite === false || m.visible === false)) return; list.push(o); }); st.list = list; st.at = st.f; }
    for (const c of cs) {
      { const was = c.root.matrixWorldAutoUpdate; c.root.matrixWorldAutoUpdate = true; c.root.updateWorldMatrix(true, true); c.root.matrixWorldAutoUpdate = was; }   /* main.js は見えない相手の matrixWorldAutoUpdate を切る＝描かないコマでは scene の更新でも古いまま（EB docs/161 §17.7）。測る人は毎コマ自分で更新する（戻して、遊びは変えない） */
      const bd = c.board && c.board.visible !== false ? c.board : c.root; bb.setFromObject(bd); if (bb.isEmpty()) continue;
      const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, foot = bb.min.y;
      rc.set(v.set(cx, foot + 0.6, cz), dn); rc.far = 8; rc.near = 0;
      const hs = rc.intersectObjects(st.list.filter((o) => shown(o)), false); const h = hs[0]; if (!h) continue;
      const TRr = R.terrain && R.terrain.on && R.terrain.rel ? R.terrain.rel(h.point.z) : 0, gy = h.point.y + TRr, d = foot - gy;   /* 描かれた面＝光線の当たった形（上下する前）＋地形の上下（mat.js の bendW、EB docs/161 §17.1） */ st.n++; st.dmin = Math.min(st.dmin, d); st.dmax = Math.max(st.dmax, d);
      const b = Math.max(-1, Math.min(1, Math.round(d * 20) / 20)).toFixed(2); st.hist[b] = (st.hist[b] || 0) + 1;
      const id = c.root.uuid, kind = d > 0.15 ? 'float' : d < -0.15 ? 'sink' : '', isE = c === (R.enemy || L.enemy);
      const r0 = st.run[id];
      if (kind && (!r0 || r0.kind !== kind)) { if (r0) close(id); const ci = (() => { const n = (Cm.CFG.rounds || []).length; for (let i = 0; i < n; i++) if (R.char.charOf(i) === c) return i; return -1; })(), wl = S.waiters ? S.waiters().map((w) => w.ei) : []; st.run[id] = { ci, inWait: wl.includes(ci), warm: c._warm, standOn: !!c.standOn, loc: [+c.root.position.x.toFixed(2), +c.root.position.y.toFixed(2), +c.root.position.z.toFixed(2)], relRoot: R.terrain && R.terrain.on ? +R.terrain.rel(R.terrain.rideZ + c.root.position.z).toFixed(2) : null, relHit: +TRr.toFixed(2), hitZ: +h.point.z.toFixed(2), rootWZ: +c.root.getWorldPosition(v).z.toFixed(2), rootWY: +v.y.toFixed(2), bz: +cz.toFixed(2), kind, f0: st.f, gt0: +S.gt.toFixed(2), ei: S.ei, set: (Cm.CFG.rounds[S.ei] || {}).set, who: isE ? 'enemy' : 'waiter', look: c.lookId || c.look || '', mode: isE ? S.mode : 'wait', pa: S.action ? (S.action.name || S.action.id) : '', hy: +((S.e && S.e.hy) || 0).toFixed(2), onLedge: !!S.onLedge, lane: S.lane ? +(S.lane.dy || 0).toFixed(2) : null, x: +cx.toFixed(2), z: +cz.toFixed(2), foot: +foot.toFixed(2), g: +gy.toFixed(2), gobj: (h.object.name || (h.object.parent && h.object.parent.name) || '') + '|' + ((h.object.material && h.object.material.name) || '') + '|' + h.object.geometry.type, dmax: d, modes: {} }; }
      const r = st.run[id]; if (r && kind === r.kind) { r.f1 = st.f; if (r.f1 - r.f0 === 17) st.newRun = { kind, f: r.f0, who: isE ? 'enemy' : 'waiter' };   // 0.3 秒続いた所で撮り始める
        if (Math.abs(d) > Math.abs(r.dmax)) { r.dmax = d; r.atMax = { f: st.f, x: +cx.toFixed(2), z: +cz.toFixed(2), foot: +foot.toFixed(2), g: +gy.toFixed(2), rootY: +c.root.getWorldPosition(v).y.toFixed(2), anim: c.anim || '', animT: +(c.animT || 0).toFixed(2), boardY: c.board ? +c.board.position.y.toFixed(2) : null,  mode: isE ? S.mode : 'wait', hy: +((S.e && S.e.hy) || 0).toFixed(2) }; } const md = (isE ? S.mode : 'wait') + ':' + (c.anim || ''); r.modes[md] = (r.modes[md] || 0) + 1; const cz2 = isE && Math.abs((S.e && S.e.hy) || 0) > 0.15 ? 'hy' : isE ? 'anim' : 'waiter'; r.cause = r.cause || {}; r.cause[cz2] = (r.cause[cz2] || 0) + 1; /* 元：模擬の高さ（En.hy）か、動きの形（跳び・倒れの転がり）か */ }
      else if (!kind && r0) close(id);
    }
    for (const id of Object.keys(st.run)) if (!cs.some((c) => c.root.uuid === id)) close(id);
    function close(id) { const r = st.run[id]; delete st.run[id]; if (!r) return; const dur = (r.f1 - r.f0 + 1) / 60; if (dur >= 0.3) st.ev.push(Object.assign(r, { dur: +dur.toFixed(2), dmax: +r.dmax.toFixed(2) })); }
    st.nChar = Math.max(st.nChar, cs.length);
  };
  window.__flEnd = () => { for (const id of Object.keys(st.run)) { const r = st.run[id]; delete st.run[id]; const dur = (r.f1 - r.f0 + 1) / 60; if (dur >= 0.3) st.ev.push(Object.assign(r, { dur: +dur.toFixed(2), dmax: +r.dmax.toFixed(2) })); } return st; };
};
(async () => {
  const b = await Q.launch(); const t0 = Date.now();
  const r = await Q.openQA(b, `stage=${STAGE}&autostart&bot=human&seed=${SEED}&q=low&noteach` + (process.env.FLOAT_Q ? '&' + process.env.FLOAT_Q : ''), { init: Q.seed(Q.PROG({ cleared: CLEARED, skills: { mawari: 1, kazenori: 1, kuzushi: 1, iaigiri: 1 } }), Q.META()) });
  const p = r.p; await Q.wait(p, 1500); await p.evaluate(`(${PROBE.toString()})()`);
  let g = 0, ph = '', last = null, nStrip = 0; await Q.games(p)[0].evaluate((k) => { window.__flWant = k; }, STRIPS > 0 ? SKINDS : []);
  while ((Date.now() - t0) / 60000 < MIN) {
    const s = await Q.games(p)[0].evaluate(() => { const L = window.__slice; if (!window.__flStep) return { lost: 1 }; window.__fl.newRun = null; for (let i = 0; i < 60; i++) { const S = L.R.combat.sim(); if (S) S.p.P = 0; L.tick(1 / 60, i === 59); window.__flStep(); if (window.__fl.newRun && window.__flWant.includes(window.__fl.newRun.kind)) break; } const S = L.R.combat.sim(); return { ph: L.R.state.phase, ei: S ? S.ei : -1, mode: S ? S.mode : '', nr: window.__fl.newRun }; }).catch((e) => ({ err: String(e.message).slice(0, 120) }));
    g++; if (s.err || s.lost) { last = s; break; } ph = s.ph; if (g % 30 === 0) console.log('t', g, JSON.stringify(s));
    if (ph === 'clear' || ph === 'over') break;
    if (s.nr && SKINDS.includes(s.nr.kind) && nStrip < STRIPS) { nStrip++; for (let k = 0; k < 10; k++) { await Q.shot(p, OUT, `${TAG}_${s.nr.kind}_f${s.nr.f}_${String(k).padStart(2, '0')}`); await Q.games(p)[0].evaluate(() => { const L = window.__slice; for (let i = 0; i < 6; i++) { const S = L.R.combat.sim(); if (S) S.p.P = 0; L.tick(1 / 60, i === 5); window.__flStep(); } }); } }
  }
  const st = await Q.games(p)[0].evaluate(() => window.__flEnd()).catch(() => null);
  const o = { tag: TAG, sec: g, ph, last, errs: r.errs ? r.errs.length : 0, n: st && st.n, nChar: st && st.nChar, dmin: st && +st.dmin.toFixed(3), dmax: st && +st.dmax.toFixed(3), hist: st && st.hist, ev: st ? st.ev : [] };
  fs.writeFileSync(path.join(OUT, TAG + '.json'), JSON.stringify(o, null, 1));
  const main = (e) => Object.entries(e.cause || {}).sort((a, b) => b[1] - a[1])[0]; o.ev.forEach((e) => { e.why = (main(e) || ['?'])[0]; }); o.hyFloat = o.ev.filter((x) => x.kind === 'float' && (x.cause || {}).hy >= 18).length;   // 門：模擬の高さで 0.3 秒以上浮いた件（段・帯の上で地面がそこに無い）
  fs.writeFileSync(path.join(OUT, TAG + '.json'), JSON.stringify(o, null, 1));
  console.log('end', JSON.stringify({ tag: TAG, sec: g, ph, n: o.n, nChar: o.nChar, dmin: o.dmin, dmax: o.dmax, float: o.ev.filter((x) => x.kind === 'float').length, sink: o.ev.filter((x) => x.kind === 'sink').length, hyFloat: o.hyFloat }));
  for (const e of o.ev) console.log('ev', JSON.stringify(e).slice(0, 600));
  await b.close();
})();
