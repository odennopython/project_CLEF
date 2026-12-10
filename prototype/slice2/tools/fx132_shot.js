// 効果の前後比べ（docs/132）：同じ種（模擬は種で決まる）で、弾き・相手の振り・主人公の斬り・とどめの同じ瞬間を撮る。
//   node tools/fx132_shot.js <出力ディレクトリ> <足す query（例 fx2=0）> [seed=7]
//   出力：<出力>/<場面>_<i>.png（390×844）と frames.json。並べ絵は tools/fx132_sheet.py で作る。
const { open, launch } = require('./harness'), fs = require('fs'), path = require('path');
const [OUT, ADD = '', SEED = '7'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
// 場面ごとの撮る時刻（出来事からのコマ数、60fps）
const NUM = (k, d) => (process.env[k] || d).split(',').map(Number);
const PLAN0 = { perfect: NUM('PERF', '0,3,7,14'), parry: NUM('PARRY', '0,2,5,10'), eswing: (process.env.ESW || '-9,-5,-2,0').split(',').map(Number), cut: NUM('CUT', '-8,-3,0,6'), kill: (process.env.KILL || '0,4,9,16').split(',').map(Number) };
const PLAN = Object.fromEntries(Object.entries(PLAN0).filter(([k]) => (process.env.SCN || 'parry,eswing,cut,kill').split(',').includes(k)));   // SCN＝撮る場面（perfect を足せる）
(async () => {
  const b = await launch();
  const { p, errs } = await open(b, 390, 844, +(process.env.DPR || 1), `autostart&bot=${process.env.BOT || 'human'}&seed=${SEED}&fresh&q=high&noteach${ADD ? '&' + ADD : ''}`);
  const r = await p.evaluate(async (PLAN) => {
    const L = window.__slice, cv = L.renderer.domElement, out = {}, ring = [], need = new Set(Object.keys(PLAN)); let ev = [], at = {}, killAsked = 0, t = 0; const pk = { calls: 0, tris: 0, occ: {} }; let lab = '', pierceN = 0; const px = {}; const pxOf = () => { const c = L.fx.light[0].p.clone().project(L.camera); return [(c.x + 1) / 2 * 390, (1 - c.y) / 2 * 844]; };   // 接点の画面の位置（CSS px）
    L.R.bus.on('k', (e) => { if (e) ev.push(e); });
    { const t0 = L.fx.trailStart; L.fx.trailStart = function (...x) { if (x[5] && x[5].hot) ev.push({ type: 'killcut' }); return t0.apply(this, x); }; }   // とどめの刃が抜けたコマ（present.js の issenCut）
    const grab = () => cv.toDataURL('image/png');
    for (let i = 0; i < 60 * 120 && need.size; i++) {
      const S = L.R.combat.sim(); ev.length = 0;
      const a = S && S.action, eWin = S && S.mode === 'attack' && a && !a.resolved && a.T - S.gt < 0.25;
      const busy = (S && S.pa) || eWin || Object.keys(at).length;
      L.tick(1 / 60, !!busy); t++;
      { const pc = L.fx2 && L.fx2.stat ? L.fx2.stat.pierce : 0; if (pc > pierceN) { pierceN = pc; lab = 'kill'; } if (S && S.pa && S.pa.kind === 'issen') lab = 'kill'; }   /* とどめの構え（一閃の振り始め）からも「とどめ」 */   // とどめの一閃（fx2 の pierce）が始まったコマも「とどめ」の札に（炎の壁は trailStart の札より 1 コマ早い）
      if (eWin && lab !== 'kill') lab = 'eswing'; for (const e of ev) { if (e.type === 'parry') lab = 'parry'; else if (e.type === 'perfect') lab = 'perfect'; else if (e.type === 'cut') lab = 'cut'; else if (e.type === 'killcut') lab = 'kill'; } if (!busy) lab = '';   // 札を先に変えてから測る（docs/132 §25：前は測ってから札を変えたので、とどめの最初の 1〜2 コマが「振り」の札で測られた）
      if (busy && L.info) { pk.calls = Math.max(pk.calls, L.info.calls); pk.tris = Math.max(pk.tris, L.info.tris); if (L.occ && t % 2 === 0 && lab) { const o = L.occ(); if (o && o.charPx > 300 && o.ratioD > (pk.occ[lab] || 0)) pk.occ[lab] = +o.ratioD.toFixed(3); } }   // 場面ごとの隠れ率の最大   // 隠れ率（人物の画素のうち効果に隠れた割合、L.occ）
      if (busy) { ring.push({ i: t, d: grab() }); if (ring.length > 12) ring.shift(); } else ring.length = 0;
      // 相手の振り：着弾の瞬間（a.T）を 0 とする
      if (need.has('eswing') && eWin && a.T - S.gt <= 1 / 60 && !at.eswing) { at.eswing = t; const c = L.enemy.chest(new L.THREE.Vector3()).project(L.camera), h = L.hero.chest(new L.THREE.Vector3()).project(L.camera); px.eswing = [((c.x + h.x) / 2 + 1) / 2 * 390, (1 - (c.y + h.y) / 2) / 2 * 844]; }   // 相手の振り：二人の胸の間
      for (const e of ev) {
        if (e.type === 'parry' && need.has('parry') && !at.parry) { at.parry = t; px.parry = pxOf(); }
        if (e.type === 'perfect' && need.has('perfect') && !at.perfect) { at.perfect = t; px.perfect = pxOf(); }
        if (e.type === 'cut' && !e.ward && need.has('cut') && !at.cut) { at.cut = t; px.dbgCut = L.fx2 && L.fx2.dbg && L.fx2.dbg(); const c = L.enemy.chest(new L.THREE.Vector3()).project(L.camera); px.cut = [(c.x + 1) / 2 * 390, (1 - c.y) / 2 * 844]; }
        if (e.type === 'killcut' && need.has('kill') && !at.kill) at.kill = t;
      }
      for (const k of Object.keys(at)) { const offs = PLAN[k], got = out[k] = out[k] || [];
        for (const o of offs) { if (got.some((g) => g.o === o)) continue; const want = at[k] + o; if (want <= t) { if (k === 'cut' && L.fx2 && L.fx2.dbg) px['dbg' + o] = L.fx2.dbg(); const f = ring.find((x) => x.i === want) || ring[ring.length - 1]; got.push({ o, d: f ? f.d : grab() }); } }
        if (got.length >= offs.length) { delete at[k]; need.delete(k); } }
      // 弾きと斬りが撮れたら、とどめを呼ぶ
      if (need.has('kill') && !need.has('parry') && !need.has('cut') && !at.kill && S && S.devKill && t - killAsked > 90) { if (S.devKill()) killAsked = t; }
    }
    return { out, miss: [...need], pk, px, fx2: L.fx2 && Object.assign({}, L.fx2.stat, L.fx2.sp ? { sp: L.fx2.sp.stat } : {}) };
  }, PLAN);
  const frames = {};
  for (const [k, arr] of Object.entries(r.out)) { arr.sort((x, y) => x.o - y.o); frames[k] = arr.map((x, i) => { const f = path.join(OUT, `${k}_${i}.png`); fs.writeFileSync(f, Buffer.from(x.d.split(',')[1], 'base64')); return { f, o: x.o }; }); }
  fs.writeFileSync(path.join(OUT, 'frames.json'), JSON.stringify({ frames, miss: r.miss, pk: r.pk, px: r.px, fx2: r.fx2, errs }, null, 1));
  console.log(JSON.stringify({ pk: r.pk, fx2: r.fx2, miss: r.miss, n: Object.fromEntries(Object.entries(frames).map(([k, v]) => [k, v.length])), errs: errs.slice(0, 6) }));
  await b.close();
})();
