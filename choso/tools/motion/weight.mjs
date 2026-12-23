// 重さの検査：node weight.mjs [場面…]（前の版は GAMEDIR=…）
//  高さ＝腰・頭の高さの変化が 1/30秒で背丈の何%か（最大と、その時刻。体から見た高さ＝足もとの地面から）
//  支え＝刃が通る間（技の hit の区間）、重心が着いた足（二本ならその間）から水平に何cm 外か。最大と、足が一本も着いていないコマ
import { make, THREE } from './rig.mjs'; import { S } from './scenes.mjs';
const V = () => new THREE.Vector3(), HT = 1.78, MASS = { hips: .15, spine: .14, chest: .20, head: .08, armL: .028, armR: .028, foreL: .02, foreR: .02, thighL: .1, thighR: .1, shinL: .045, shinR: .045, footL: .015, footR: .015 }, MID = { armL: 'foreL', armR: 'foreR', foreL: 'handL', foreR: 'handR', thighL: 'shinL', thighR: 'shinR', shinL: 'footL', shinR: 'footR', hips: 'spine', spine: 'chest', chest: 'neck' };
const verb = process.argv.includes('-v'), names = process.argv.slice(2).filter(a => a[0] !== '-'), rows = [];
for (const n of names.length ? names : ['l1', 'l2', 'l3', 'l123', 'hs', 'ra', 'rl', 'stop', 'stopjog', 'stopwalk', 'start', 'startjog', 'startwalk', 'run', 'jog', 'walk', 'pivot', 'curve', 'crit', 'backstep']) {
  const s = S[n], g = await make({ ...s.o, motion: true }), b = g.P.body, TY = b.J.toeL.y, F = []; let on = false, pt = null;
  g.each = (g, dt) => { if (!on) return; b.root.updateMatrixWorld(true); const v = V(), w = V(), gy = g.W.ground(g.P.pos.x, g.P.pos.z, g.P.pos.y), sup = []; for (const s of 'LR') { b.wp('toe' + s, v); if (v.y - g.W.ground(v.x, v.z) - TY < .012) sup.push(v.clone()); }
    const c = V(); let m = 0; for (const k in MASS) { b.wp(k, v); if (MID[k]) v.lerp(b.wp(MID[k], w), .5); c.addScaledVector(v, MASS[k]); m += MASS[k]; } c.divideScalar(m); let com = null; if (sup.length) { const a = sup[0], e = sup[1] ?? a, dx = e.x - a.x, dz = e.z - a.z, u = Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz + 1e-6))); com = Math.max(0, Math.hypot(c.x - a.x - dx * u, c.z - a.z - dz * u) * 100); }
    const hw = g.P.c?.hit, cut = hw && g.P.t >= hw[0] - .02 && g.P.t <= hw[1] + .02; F.push({ cut, h: b.wp('hips', V()).y - gy, d: b.wp('head', V()).y - gy, com, n: sup.length, sp: pt ? b.tip.distanceTo(pt) / dt : 0, cn: g.P.cn, t: g.P.t ?? 0, on: !!g.P.c }); (pt ??= V()).copy(b.tip); };
  s.pre?.(g); on = true; s.run(g); const R = { 場面: n };
  for (const [k, jn] of [['h', '腰'], ['d', '頭']]) { let mx = 0, t = 0, o = []; for (let i = 2; i < F.length; i++) { const e = (F[i][k] - F[i - 2][k]) / HT * 100; if (Math.abs(e) > Math.abs(mx)) mx = e, t = i; if (Math.abs(e) > 4) o.push((i / 60).toFixed(2) + ':' + e.toFixed(0)); } R[jn + '%/コマ'] = +mx.toFixed(1); R[jn + '秒'] = +(t / 60).toFixed(2); R[jn + '超'] = o.length; if (verb) console.log(n, jn, o.join(' ')); }
  if (F.some(f => f.on)) { let i = 0; const cu = []; while (i < F.length) { if (!F[i].on) { i++; continue; } let j = i; while (j < F.length && F[j].on && F[j].cn === F[i].cn) j++; const pk = Math.max(...F.slice(i, j).map(f => f.sp)); if (pk > 15 && F.slice(i, j).some(f => f.cut)) { let com = 0, no = 0, tt = 0, a = 1e9, z = 0; for (let k = i; k < j; k++) if (F[k].cut) { a = Math.min(a, k); z = k; if (F[k].com === null) no++; else if (F[k].com > com) com = F[k].com, tt = k; } cu.push(`${F[i].cn} ${(a / 60).toFixed(2)}〜${(z / 60).toFixed(2)} 外${com.toFixed(0)}@${(tt / 60).toFixed(2)} 浮${no}`); } i = j; } R.刃が通る間 = cu.join('｜'); }
  rows.push(R);
}
for (const r of rows) console.log(r.場面.padEnd(9), `腰 ${r['腰%/コマ']}@${r.腰秒}(${r.腰超})  頭 ${r['頭%/コマ']}@${r.頭秒}(${r.頭超})  ${r.刃が通る間 ?? ''}`);
