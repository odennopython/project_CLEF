// 構え・弾きの止めの絵を、遊びのカメラで寄って撮り、刃の向きを数える（docs/78 §12.4）。node tools/pose.js [duel=1] [名前=pose]
//  出力：shots/<名前>_guard.png（構えの保ち）、<名前>_parry_0..3.png（弾きの当たり＝止めの絵から 4 枚）、刃の仰角（水平から。負＝剣先が下）、画面上の刃の角度、柄・切っ先・頭の画面位置、足首の間隔、接点の位置（刃の上の割合）
const { open, launch, SLICE2 } = require('./harness'), path = require('path');
(async () => { const b = await launch(); const duel = +(process.argv[2] || 1), name = process.argv[3] || 'pose';
  const { p, errs } = await open(b, 390, 844, 2, `autostart&seed=${process.env.SEED || 11}&q=high&noteach&duel=${duel}`);
  const until = (cond, max = 3000) => p.evaluate(([c, max]) => { const L = window.__slice, S = () => L.R.combat.sim(), f = new Function('S', 'return ' + c); for (let i = 0; i < max; i++) { L.tick(1 / 60, false); if (f(S())) return true; } return false; }, [cond, max]);
  const act = (code) => p.evaluate((c) => { const S = window.__slice.R.combat.sim(); return new Function('S', 'L', c)(S, window.__slice); }, code);
  const tick = (n) => p.evaluate((n) => { const L = window.__slice; for (let i = 0; i < n; i++) L.tick(1 / 60, i === n - 1); }, n);
  const probe = () => p.evaluate(() => { const L = window.__slice, T = L.THREE, h = L.hero, cam = L.camera, [w, hh] = L.css, V = () => new T.Vector3();
    const sc = (v) => { const q = v.clone().project(cam); return [Math.round((q.x * 0.5 + 0.5) * w), Math.round((1 - (q.y * 0.5 + 0.5)) * hh)]; };
    const g = h.grip(V()), t = h.tip(V()), d = t.clone().sub(g), hd = h.head(V()), ch = h.chest(V()), sg = sc(g), st = sc(t);
    const rig = h.rig, la = rig.wp.leftFoot, ra = rig.wp.rightFoot, lk = rig.wp.leftLowerLeg, rk = rig.wp.rightLowerLeg, s = rig.s;
    const lastC = L.present.stat.contact || null;
    return { 刃の仰角: +(Math.asin(d.y / d.length()) * 180 / Math.PI).toFixed(1), 刃の長さ: +d.length().toFixed(2), 画面の刃の角度: +(Math.atan2(-(st[1] - sg[1]), Math.abs(st[0] - sg[0])) * 180 / Math.PI).toFixed(1), 画面の刃の長さpx: Math.round(Math.hypot(st[0] - sg[0], st[1] - sg[1])), 柄: sg, 切っ先: st, 頭: sc(hd), 胸: sc(ch), 柄の高さ: +g.y.toFixed(2), 切っ先の高さ: +t.y.toFixed(2), 頭の高さ: +hd.y.toFixed(2),
      足首の間隔: +(la.distanceTo(ra) / s).toFixed(3), 膝の間隔: +(lk.distanceTo(rk) / s).toFixed(3), 接点: lastC, anim: h.anim }; });
  const shot = async (n) => { const q = await probe(), cx = (q.胸[0] + q.柄[0]) / 2, cy = q.胸[1]; await p.screenshot({ path: path.join(SLICE2, 'shots', n), clip: { x: Math.max(0, Math.min(390 - 250, cx - 125)), y: Math.max(0, cy - 200), width: 250, height: 360 } }); return q; };
  const out = {};
  await until("S.mode === 'stalk'", 900); await tick(20); await act("S.flick('D')"); await tick(12); out.構え = await shot(`${name}_guard.png`);
  await until("S.mode === 'stalk' && !S.pa", 900); await until("S.action && !S.action.resolved && !S.action.peril && !S.action.move.rush && S.gt >= S.action.T - 0.12", 6000); await act("S.flick('D')");
  await until("S.stats.parry > 0 || S.stats.perfect > 0", 60); await tick(1); out.弾き = []; for (let i = 0; i < 4; i++) { out.弾き.push(await shot(`${name}_parry_${i}.png`)); await tick(i === 0 ? 2 : 4); }
  await p.screenshot({ path: path.join(SLICE2, 'shots', `${name}_parry_full.png`) });
  console.log(JSON.stringify(out, null, 0).replace(/\},/g, '},\n')); console.log(JSON.stringify(errs), await p.evaluate(() => document.getElementById('err').textContent)); await b.close(); })();
