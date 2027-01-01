// 声預かりのゾルムンドの取鍋（形は katachi/nushi/zoru.py、docs/83「取鍋」。docs/119 §23）：手の中の柄を回し、傾け、手を離せば床へ置く
//  口：技の振りかぶりと溜めの間は、中の赤を必ず人へ向ける（赤が見えたら来る）。それ以外は上へ（こぼさない）
//  引きずる：技でない時は、鍋の底が床に着くまで柄を傾ける。動けば床を擦って粉と火の粉が立つ
//  置く：鐘を両手で持つ動き（kg_ubugi・kg_lay・kg_ware）と始まりの映像の間は、手を離れて床に寝る。動きが終われば手へ戻る
import { THREE } from './engine.js';
const V3 = THREE.Vector3, v = () => new V3(), q = () => new THREE.Quaternion(), UP = new V3(0, 1, 0), Y = new V3(0, 1, 0), cl = (x, a, b) => Math.min(b, Math.max(a, x)), NABE = 1.85, SOKO = .40, OKU = /^(kg_ubugi|kg_ubugi1|kg_lay|kg_ware|eg_kg_)|_die$/, NERAU = /^kg_(arm|wait|oroshi|coal)$/;
const a = v(), x = v(), u = v(), g = v(), p = v(), a2 = v(), qp = q(), qt = q(), qy = q(), qw = q(), s3 = v();
/** 持たせる。mo：aru('toribe') */
export function motsu(f, mo) {
  if (!mo) return; if (mo.mat.U?.uAge) mo.mat.U.uAge.value = 1; mo.mat.envMapIntensity = .30; mo.mat.color?.setRGB(.46, .42, .38); /* 煤けた鉄。明るいと新品に見えた */ f.body.arm(mo.geo, mo.mat, 1, 2.1); const m = f.body.weapon; f.tb9 = { m, p0: m.position.clone(), q0: m.quaternion.clone(), th: 0, w: 1, k: 1, st: 0, t: 0, P: v(), Q: q(), lx: 0, lz: 0, kt: 0 }; const ds = f.dispose; f.dispose = (...z) => { m.removeFromParent(); return ds?.apply(f, z); };
}
/** 毎コマ、体の姿が決まった後に */
export function koma(f, dt, ctx) {
  const o = f.tb9; if (!o || !f.body.root.visible && !f.dead) { if (o?.st) o.m.visible = f.body.root.visible; return; } const { m } = o, h = f.body.b.handR, S = f.sc ?? 1, W = ctx.W, oku = OKU.test(f.cn ?? '') || f.dead; m.visible = true;
  h.updateWorldMatrix(true, false); h.matrixWorld.decompose(g, qp, s3); const k = s3.x;
  // 手の中での向き
  qw.copy(qp).multiply(o.q0); g.copy(o.p0).applyMatrix4(h.matrixWorld); a.copy(Y).applyQuaternion(qw); const c = f.c, w1 = c ? 0 : 1; o.w += cl(w1 - o.w, -dt * 5, dt * 2.2);
  const L = NABE * k, yk = W.ground(g.x + a.x * L, g.z + a.z * L, f.pos.y + 1.4) + SOKO * k, hl = Math.hypot(a.x, a.z) || 1, yy = cl((yk - g.y) / L, -.95, .95); let ny = a.y + (yy - a.y) * o.w; if (ny < yy) ny = yy; /* 振っている間も、床より下へは行かない */ if (Math.abs(ny - a.y) > 1e-4) { const r = Math.sqrt(1 - ny * ny); a2.set(a.x / hl * r, ny, a.z / hl * r); qt.setFromUnitVectors(a, a2); qw.premultiply(qt); a.copy(a2); }
  // 口の向き：柄のまわりに回す
  const ne = NERAU.test(f.cn ?? '') && f.t < (c?.hit?.[0] ?? c?.boom?.[0] ?? c?.shoot?.[0] ?? 0) + .04; if (ne && a.y > .5) u.set(Math.sin(f.face), .1, Math.cos(f.face)); /* 立てている間は、人へ向く線が柄と重なって定まらない */ else if (ne) u.copy(ctx.P.pos).setY(ctx.P.pos.y + 1.2).sub(p.copy(g).addScaledVector(a, L)); else u.copy(UP); u.addScaledVector(a, -u.dot(a)); if (u.lengthSq() > 1e-4) { u.normalize(); x.set(1, 0, 0).applyQuaternion(qw); const z = p.crossVectors(x, u).dot(a), d = Math.atan2(z, x.dot(u)) - o.th, e = Math.atan2(Math.sin(d), Math.cos(d)); o.th += e * Math.min(1, dt * (ne ? 7 : 4)); } qw.multiply(qy.setFromAxisAngle(Y, o.th));
  // 手を離す・戻す
  if (oku && !o.st) { o.st = 1; o.t = 0; o.ok = 0; ctx.R.scene.attach(m); o.P.copy(m.position); o.Q.copy(m.quaternion); const F = Math.sin(f.face), G = Math.cos(f.face), l = Math.hypot(a.x, a.z) < .2 ? null : 1; u.set(l ? a.x : -F, 0, l ? a.z : -G).normalize(); /* 寝かせた時の柄の向き */ p.copy(f.pos); p.x += -G * .62 * k; p.z += F * .62 * k; const y0 = W.ground(p.x, p.z, f.pos.y + 1), y1 = W.ground(p.x + u.x * L, p.z + u.z * L, f.pos.y + 1.4) + SOKO * .8 * k; o.Pz = p.clone().setY(y0 + .10 * k); u.set(u.x * L, y1 - o.Pz.y, u.z * L).normalize(); o.Qz = q().setFromUnitVectors(Y, u); x.set(1, 0, 0).applyQuaternion(o.Qz); p.copy(UP).addScaledVector(u, -u.y).normalize(); o.Qz.multiply(q().setFromAxisAngle(Y, Math.atan2(s3.crossVectors(x, p).dot(u), x.dot(p)))); }
  if (o.st) { o.t += dt; if (oku && o.st === 2) { o.st = 1; o.t = 0; o.ok = 0; o.P.copy(m.position); o.Q.copy(m.quaternion); } if (!oku && o.st === 1) { o.st = 2; o.t = 0; o.P.copy(m.position); o.Q.copy(m.quaternion); }
    if (o.st === 1) { const e = Math.min(1, o.t / .55), z = e * e; m.position.lerpVectors(o.P, o.Pz, z); m.quaternion.slerpQuaternions(o.Q, o.Qz, z); if (e === 1 && !o.ok) { o.ok = 1; p.copy(o.Pz).addScaledVector(Y.clone().applyQuaternion(o.Qz), L); p.y = W.ground(p.x, p.z, p.y + 1); if (!ctx.eiga9) { ctx.dust(p, 16, 1.4); ctx.A.play?.('impact/metal_colossal', { p: p.clone(), dB: -4, r: .62 }); } } }
    else { const e = Math.min(1, o.t / .4), z = e * e * (3 - 2 * e); m.position.lerpVectors(o.P, g, z); m.quaternion.slerpQuaternions(o.Q, qw, z); if (e === 1) { o.st = 0; h.add(m); m.scale.setScalar(1); } } m.updateMatrixWorld(true); if (o.st) return; }
  m.position.copy(o.p0); m.quaternion.copy(qp).invert().multiply(qw); m.updateMatrixWorld(true);
  // 床を擦る
  p.copy(g).addScaledVector(a, L); const vx = p.x - o.lx, vz = p.z - o.lz, sp = dt > 0 ? Math.hypot(vx, vz) / dt : 0; o.lx = p.x; o.lz = p.z; if (o.w > .6 && sp > .6 && sp < 12 && (o.kt -= dt) < 0) { o.kt = .16 + Math.random() * .1; p.y = W.ground(p.x, p.z, p.y + .5) + .06; ctx.dust(p, 3, .7); if (!f.cold) ctx.spark(p, 3); if ((o.n = (o.n ?? 0) + 1) % 4 === 1) ctx.A.play?.('impact/metal_dagger', { p: p.clone(), dB: -15, r: .34 + Math.random() * .08 }); }
}
/** 鍋の真ん中（焼けた鉄の飛び出す所） */
export const naka = f => { const o = f.tb9; if (!o) return null; const m = o.m; return new V3(.2, NABE, 0).applyMatrix4(m.matrixWorld); };
