// 動きの滑らかさを数値で取る（docs/78 §14）。描画なしで模擬を 1/60 秒ずつ進め、主人公（SUBJ=e で相手）の骨の回転・手先・刃先を毎コマ読む。
//  node tools/smooth.js <タグ> [場面,場面,...]   → shots/smooth_<タグ>.json（場面ごとの数値）と、標準出力に表
//  場面：idle／guard／parry／counter／slash（3連）／mikiri／dodge／dash／hit／defeat／kill
//  数値（1 コマ＝1/60 秒。v＝位置の差分 m/コマ、a＝v の差分、j＝a の差分。模型の座標＝体の中の動きだけ／乗り物の座標＝画面で見える動き）：
//   aMax・aSpike（|a|>0.12 m/コマ²＝432 m/s² のコマ数）・jRms・kink（速さ 0.02 m/コマ以上で進む向きが 1 コマに 50° 以上折れた数）、
//   骨：wMax（1 コマの回転の最大 °）・pop（1 コマに 35° 以上回った骨×コマ数）・alSpike（角速度の変化が 1 コマに 18° を超えた骨×コマ数）、足：板からの浮き（IK が届かない量の最大 m）
const { open, launch, SLICE2 } = require('./harness'), path = require('path'), fs = require('fs');
const BONES = ['hips', 'spine', 'chest', 'upperChest', 'neck', 'head', 'leftUpperArm', 'leftLowerArm', 'leftHand', 'rightUpperArm', 'rightLowerArm', 'rightHand', 'leftUpperLeg', 'leftLowerLeg', 'leftFoot', 'rightUpperLeg', 'rightLowerLeg', 'rightFoot'];
const SCENES = { idle: 120, guard: 50, parry: 60, counter: 80, slash: 110, mikiri: 100, dodge: 50, dash: 70, hit: 60, defeat: 150, kill: 140 };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(a[0], a[1], a[2]);
function track(ps) {   // 位置の列 → 数値
  const v = [], a = [], j = []; for (let i = 1; i < ps.length; i++) v.push(sub(ps[i], ps[i - 1])); for (let i = 1; i < v.length; i++) a.push(sub(v[i], v[i - 1])); for (let i = 1; i < a.length; i++) j.push(sub(a[i], a[i - 1]));
  let kink = 0; for (let i = 1; i < v.length; i++) { const l0 = len(v[i - 1]), l1 = len(v[i]); if (l0 > 0.02 && l1 > 0.02) { const c = (v[i][0] * v[i - 1][0] + v[i][1] * v[i - 1][1] + v[i][2] * v[i - 1][2]) / (l0 * l1); if (c < Math.cos(50 * Math.PI / 180)) kink++; } }
  const al = a.map(len), jl = j.map(len), vl = v.map(len);
  return { vMax: +Math.max(0, ...vl).toFixed(3), aMax: +Math.max(0, ...al).toFixed(3), aSpike: al.filter((x) => x > 0.12).length, jRms: +Math.sqrt(jl.reduce((s, x) => s + x * x, 0) / Math.max(1, jl.length)).toFixed(4), jMax: +Math.max(0, ...jl).toFixed(3), kink };
}
const qAng = (a, b) => { const d = Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]); return 2 * Math.acos(Math.min(1, d)) * 180 / Math.PI; };
function bones(fr) {   // 骨ごとの 1 コマの回転
  let wMax = 0, pop = 0, alSpike = 0, flip = 0, worst = ''; const per = {};   // flip＝前後のコマの 2.2 倍を超えて 1 コマだけ 30° 以上回った（速い振りではなく、跳び）
  for (const n of BONES) { const ws = [0]; for (let i = 1; i < fr.length; i++) ws.push(fr[i].lq[n] && fr[i - 1].lq[n] ? qAng(fr[i].lq[n], fr[i - 1].lq[n]) : 0); let m = 0;
    for (let i = 1; i < ws.length; i++) { const w = ws[i]; if (w > m) m = w; if (w > 35) pop++; if (i > 1 && Math.abs(w - ws[i - 1]) > 18) alSpike++; if (w > 30 && i > 1 && i < ws.length - 1 && w > 2.2 * Math.max(ws[i - 1], ws[i + 1])) flip++; } per[n] = +m.toFixed(1); if (m > wMax) { wMax = m; worst = n; } }
  return { wMax: +wMax.toFixed(1), worst, pop, alSpike, flip, per };
}
(async () => { const tag = process.argv[2] || 'run', list = (process.argv[3] || Object.keys(SCENES).join(',')).split(','), subj = process.env.SUBJ || 'h', duel = +(process.env.DUEL || 1); const b = await launch(), out = {}, allErrs = [];
  for (const scene of list) {
    const { p, errs } = await open(b, 390, 844, 1, `autostart&seed=${process.env.SEED || 11}&q=low&noteach&duel=${duel}`);
    const until = (cond, max = 3000) => p.evaluate(([c, max]) => { const L = window.__slice, S = () => L.R.combat.sim(), f = new Function('S', 'return ' + c); for (let i = 0; i < max; i++) { L.tick(1 / 60, false); if (f(S())) return true; } return false; }, [cond, max]);
    const act = (code) => p.evaluate((c) => { const S = window.__slice.R.combat.sim(); return new Function('S', 'L', c)(S, window.__slice); }, code);
    // n コマ進めながら読む。plan：{コマ番号: 実行する式}
    const rec = (n, plan = {}) => p.evaluate(([n, plan, BONES, subj]) => { const L = window.__slice, T = L.THREE, fr = [], v = new T.Vector3(), A = (x) => [+x.x.toFixed(5), +x.y.toFixed(5), +x.z.toFixed(5)];
      for (let i = 0; i < n; i++) { const S = L.R.combat.sim(); if (plan[i]) new Function('S', 'L', plan[i])(S, L); L.tick(1 / 60, false);
        const h = subj === 'e' ? (L.enemyNow ? L.enemyNow() : L.enemy) : L.hero, rig = h.rig, tw = h.tip(new T.Vector3()), o = { anim: h.anim, pa: S.pa && S.pa.kind, mode: S.mode, sc: +S.scale.toFixed(2) };
        o.tipL = A(L.ride.worldToLocal(tw.clone())); o.tipM = A(h.rr.worldToLocal(tw.clone())); o.handM = A(rig.wp.rightHand); o.lhandM = A(rig.wp.leftHand); o.hipsM = A(rig.wp.hips); o.headM = A(rig.wp.head); o.elbM = A(rig.wp.rightLowerArm); o.kneeL = A(rig.wp.leftLowerLeg); o.kneeR = A(rig.wp.rightLowerLeg);
        o.root = A(h.root.position); { const en = L.enemyNow ? L.enemyNow() : L.enemy; o.eRoot = A(en.root.position); o.gripL = A(L.ride.worldToLocal(h.grip(new T.Vector3()))); o.hitDt = S.pa && S.pa.def.hitAt !== undefined ? +(S.gt - S.pa.t0 - S.pa.def.hitAt).toFixed(3) : null; } o.rootY = +h.root.rotation.y.toFixed(4); o.mvY = +h.mv.position.y.toFixed(4); o.gap = rig.footGap ? +Math.max(rig.footGap.left || 0, rig.footGap.right || 0).toFixed(4) : null;
        o.lq = {}; for (const b of BONES) if (rig.wq[b]) o.lq[b] = [rig.wq[b].x, rig.wq[b].y, rig.wq[b].z, rig.wq[b].w].map((x) => +x.toFixed(5)); fr.push(o); }
      return fr; }, [n, plan, BONES, subj]);
    const parry = async (pre = 0.12) => { await until("S.mode === 'stalk'", 900); await until(`S.action && !S.action.resolved && !S.action.peril && !S.action.move.rush && S.gt >= S.action.T - ${pre}`, 6000); await act("S.flick('D')"); };
    await until("S.mode === 'stalk'", 600); const N = SCENES[scene] || 60; let fr = [];
    if (scene === 'idle') fr = await rec(N);
    else if (scene === 'guard') { await p.evaluate(() => { for (let i = 0; i < 20; i++) window.__slice.tick(1 / 60, false); }); fr = await rec(N, { 2: "S.flick('D')" }); }
    else if (scene === 'parry') { await until("S.mode === 'stalk'", 900); await until("S.action && !S.action.resolved && !S.action.peril && !S.action.move.rush && S.gt >= S.action.T - 0.16", 6000); fr = await rec(N, { 2: "S.flick('D')" }); }
    else if (scene === 'counter') { await parry(); await until("S.stats.parry > 0 || S.stats.perfect > 0", 60); await until('S.rt >= S.slowUntil - 0.1', 200); fr = await rec(N, { 2: "S.flick('U')" }); }
    else if (scene === 'slash') { await parry(); await until("S.stats.parry > 0 || S.stats.perfect > 0", 60); await act("S.flick('U')"); await until('S.stats.cut > 0', 200); await until('!S.pa', 200); fr = await rec(N, { 2: "S.flick('U')", 20: "S.flick('U')", 38: "S.flick('U')" }); }
    else if (scene === 'mikiri') { await until("S.mode === 'stalk'", 900); await until('S.action && !S.action.resolved && S.gt >= S.action.T - 0.12', 6000); fr = await rec(N, { 1: "S.flick('R')", 45: "S.flick('U')" }); }
    else if (scene === 'dodge') { await p.evaluate(() => { for (let i = 0; i < 20; i++) window.__slice.tick(1 / 60, false); }); fr = await rec(N, { 2: "S.flick('R')" }); }
    else if (scene === 'dash') { await until("S.mode === 'stalk' && S.dirPE().d > 3.6 && !S.action", 3000); fr = await rec(N, { 2: "S.flick('U')" }); }
    else if (scene === 'hit') { await until('S.action && !S.action.resolved && S.gt >= S.action.T - 0.1', 6000); fr = await rec(N); }
    else if (scene === 'defeat') { await until('S.action && !S.action.resolved && S.gt >= S.action.T - 0.1', 6000); await act('S.p.P = 99'); fr = await rec(N); }
    else if (scene === 'kill') { await parry(); await until("S.stats.parry > 0 || S.stats.perfect > 0", 60); await act("S.e.B = 97; S.phase = S.E.phases; S.flick('U')"); await until("S.mode === 'broken'", 300); await p.evaluate(() => { for (let i = 0; i < 12; i++) window.__slice.tick(1 / 60, false); }); fr = await rec(N, { 1: "S.flick('U')" }); }
    const col = (k) => fr.map((f) => f[k]); const m = { n: fr.length, anims: [...new Set(col('anim'))].join('>'), pas: [...new Set(col('pa').map(String))].join('>') };
    for (const k of ['tipM', 'handM', 'lhandM', 'hipsM', 'headM', 'elbM', 'kneeL', 'kneeR', 'tipL']) m[k] = track(col(k)); m.bones = bones(fr); m.gapMax = Math.max(0, ...col('gap').map((x) => x || 0));
    m.reach = await p.evaluate(() => { const r = window.__slice.present.stat.reach; return r ? r.byKind : null; });
    m.err = await p.evaluate(() => document.getElementById('err').textContent); out[scene] = { m, fr }; allErrs.push(...errs); await p.close();
  }
  fs.writeFileSync(path.join(SLICE2, 'shots', `smooth_${tag}${subj === 'e' ? '_e' : ''}.json`), JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, v.m]))));
  fs.writeFileSync(path.join(process.env.OUT || '/tmp', `smooth_${tag}${subj === 'e' ? '_e' : ''}_frames.json`), JSON.stringify(out));
  const pad = (s, n) => String(s).padEnd(n); console.log(pad('場面', 9) + pad('刃先 aMax/aSpike/jRms/kink（模型）', 34) + pad('手 aMax/aSpike/kink', 22) + pad('腰 aMax/aSpike', 16) + pad('刃先（乗り物）aSpike/kink', 26) + '骨 wMax(骨)/pop/alSpike/flip  浮き');
  const tot = { tipSp: 0, tipK: 0, handSp: 0, hipsSp: 0, pop: 0, al: 0, flip: 0, tipLSp: 0, tipLK: 0, tipJ: 0 };
  for (const [k, v] of Object.entries(out)) { const m = v.m; tot.tipSp += m.tipM.aSpike; tot.tipK += m.tipM.kink; tot.handSp += m.handM.aSpike; tot.hipsSp += m.hipsM.aSpike; tot.pop += m.bones.pop; tot.al += m.bones.alSpike; tot.flip += m.bones.flip; tot.tipJ = +(tot.tipJ + m.tipM.jRms).toFixed(3); tot.tipLSp += m.tipL.aSpike; tot.tipLK += m.tipL.kink;
    console.log(pad(k, 9) + pad(`${m.tipM.aMax}/${m.tipM.aSpike}/${m.tipM.jRms}/${m.tipM.kink}`, 34) + pad(`${m.handM.aMax}/${m.handM.aSpike}/${m.handM.kink}`, 22) + pad(`${m.hipsM.aMax}/${m.hipsM.aSpike}`, 16) + pad(`${m.tipL.aSpike}/${m.tipL.kink}`, 26) + `${m.bones.wMax}(${m.bones.worst})/${m.bones.pop}/${m.bones.alSpike}/${m.bones.flip}  ${m.gapMax}  [${m.anims}]${m.err ? ' ERR ' + m.err : ''}${m.reach && Object.keys(m.reach).length ? ' 届き ' + JSON.stringify(m.reach) : ''}`); }
  console.log('合計', JSON.stringify(tot), 'errs', JSON.stringify(allErrs.slice(0, 5))); await b.close(); })();
