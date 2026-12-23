// 敵の動きを1コマずつ測る。 node tools/check_motion.mjs [種類…] [-v]   画面は要らない
//  重心は、両足が着いたまま0.15秒を超えて足の間から外れたときだけ違反（踏み替えの途中は動いている歩きと同じ）
//  足の滑り（つま先の付け根が地面に着いている間の水平のずれ）、武器の床へのめり込み、重心が足の間にあるか、手が目標へ届くか、判定の届く距離
import { THREE, C, F, MF, COMBOS, ctx, inW, clamp, clock } from './foe_rig.mjs';
const v = new THREE.Vector3(), w = new THREE.Vector3(), rows = [], bad = [], verb = process.argv.includes('-v'), want = process.argv.slice(2).filter(a => a[0] !== '-');
const LIM = { slip: .02, tip: -.03, com: .16, miss: .10 };
function run(k, cn, secs, vel) {
  const f = F.FOES[k].make(ctx, { k, x: 0, z: 0, a: 0 }), S = f.sc, dt = 1 / 60, c = MF[cn]; f.under = f.hid = 0; f.body.root.visible = true; f.face = 0; const st = { L: null, R: null }; let slip = 0, at = 0, tip = 9, com = 0, comT = 0, off = 0, miss = 0, mt = 0, two = 0, tt = 0, r0 = 9, r1 = 0; for (let i = 0; i < 30; i++) { clock.T += dt; f.go(dt, 0, 0); f.anim(dt); } if (c) f.play(cn);
  for (let i = 0; i < secs / dt; i++) {
    clock.T += dt; let vz = vel ?? (c ? f.mvs(dt) : 0); if (c?.jump) { const [a, b, h] = c.jump; if (f.t >= a && f.t < b) { f.air = 1; const u = (f.t - a) / (b - a); f.pos.y = h * 4 * u * (1 - u); vz = 6; } else if (f.air) { f.air = 0; f.pos.y = 0; } } f.go(dt, 0, vz); f.anim(dt); const t = c ? f.t : i * dt; if (c && !f.c) break; const low = f.pos.y < .01 && !(c?.dive) && !(c === MF.d_rise && t < .95) && !/die/.test(cn);
    let on = 0, cx = 0, cz = 0; const pt = []; for (const s of 'LR') { f.body.wp('toe' + s, v); const g = v.y < (f.body.J['toe' + s].y + .012) * S; if (g && low) { on++; pt.push(v.clone()); st[s] ??= v.clone(); const d = Math.hypot(v.x - st[s].x, v.z - st[s].z); if (d > slip) slip = d, at = t; } else st[s] = null; }
    if (low && on === 2 && !/hurt|stag|broken/.test(cn)) { f.body.wp('hips', w); const a = pt[0], b = pt[1], dx = b.x - a.x, dz = b.z - a.z, u = clamp(((w.x - a.x) * dx + (w.z - a.z) * dz) / (dx * dx + dz * dz + 1e-6), 0, 1), d = Math.hypot(w.x - a.x - dx * u, w.z - a.z - dz * u) / S - .10; if (d > LIM.com) { off += dt; } else off = 0; if (d > com && (off > .15 || d <= LIM.com)) com = d, comT = t; } else off = 0;
    if (low && f.body.weapon) { const y = f.body.tip.y; if (y < tip) tip = y; }
    if (c?.hit && (inW(t, c.hit) || inW(t, c.hit2)) && f.body.weapon) for (let u = 0; u <= 1; u += .1) { v.lerpVectors(f.body.grip, f.body.tip, u); if (v.y < 1.75 && v.y > .05) { const d = v.z - f.pos.z; r1 = Math.max(r1, d); r0 = Math.min(r0, d); } }
    if (low && f.body.p[16] > .95) { const g = f.body.gw, B = f.body.bw; v.copy(g).addScaledVector(B, -.26); w.copy(f.body.w.handL.p); const d = v.distanceTo(w) - .075; if (d > two) two = d, tt = t; } { const p = f.body.p, ch = f.body.w.chest, h = f.body.w.handR.p; v.set(p[7], p[8], p[9]).applyQuaternion(ch.q).add(ch.p); const d = v.distanceTo(h); if (d > miss && !/die|hurt/.test(cn)) miss = d, mt = t; }
  }
  const row = { 種: k, 動き: cn, 滑りcm: +(slip * 100).toFixed(1), 刃の下cm: tip > 8 ? '' : +(tip * 100).toFixed(0), 重心外cm: +(com * S * 100).toFixed(0), 手の届かなさcm: +(miss * 100).toFixed(0), 左手の離れcm: +(two * 100).toFixed(0), 届く: r1 ? `${Math.max(0, r0).toFixed(1)}〜${r1.toFixed(1)}m` : '' }; rows.push(row);
  if (slip > LIM.slip) bad.push(`${cn}: 足が ${(slip * 100).toFixed(1)}cm 滑る（${at.toFixed(2)}s）`); if (tip < LIM.tip) bad.push(`${cn}: 刃が床へ ${(-tip * 100).toFixed(0)}cm`); if (com > LIM.com) bad.push(`${k} ${cn}: 重心が足の外へ ${(com * 100).toFixed(0)}cm（${comT.toFixed(2)}s、身長1.8m換算）`); if (two > .05) bad.push(`${k} ${cn}: 両手持ちの左手が柄から ${(two * 100).toFixed(0)}cm 離れる（${tt.toFixed(2)}s）`); if (miss > LIM.miss) bad.push(`${k} ${cn}: 手が目標へ ${(miss * 100).toFixed(0)}cm 届かない（${mt.toFixed(2)}s）`);
  f.body.dispose();
}
for (const k of Object.keys(COMBOS)) { if (want.length && !want.includes(k)) continue; run(k, 'idle', 2, 0); run(k, 'walk', 3, 1.4 * Math.sqrt(F.FOES[k].sc ?? 1)); run(k, 'run', 3, 3.3); const pre = { knight: 'k_', archer: 'a_', monk: 'm_', diver: 'd_', giant: 'g_', boss_salt: 'bs_' }[k]; for (const n of Object.keys(MF)) if (n.startsWith(pre)) run(k, n, Math.min(MF[n].len, 7)); }
if (verb || !bad.length) console.table(rows); for (const b of bad) console.log('違反', b); console.log(bad.length ? `違反 ${bad.length} 件 / ${rows.length} 動き` : `合格 ${rows.length} 動き`); process.exit(bad.length ? 1 : 0);
