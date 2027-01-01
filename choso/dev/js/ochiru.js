// 手を離れた物が地に落ちて寝る（棺・灯の竿・袋・箱）。担ぎ手が死んでも、宙に残さない（オーナー、実機 r134）
//  ochiru(ctx, 物, { tate: [[x, y, z]…] 底の点（物の座標）, v: 初めの速さ, kaku: 寝る時の傾き（横へ、ラジアン）, taosu: 1 なら立つ竿を前へ倒す, snd, nokoru: この距離より離れたら片づける, kie: この秒の後に崩れて消える })
//  寝る向きは地面の傾きに合わせ、一番低い点が地に触れる高さで止まる。片づけは、見えない所へ離れてから
import { THREE } from './engine.js';
const { sin: S, cos: C, hypot: H, min, max, random } = Math, V3 = THREE.Vector3, Q4 = THREE.Quaternion, rnd = (a, b) => a + random() * (b - a), L = [], a = new V3(), n = new V3(), Y = new V3(0, 1, 0), q0 = new Q4();
const soko = (o, W) => { let y = -1e9; const s = o.m.scale; for (const t of o.tate) { a.set(t[0] * s.x, t[1] * s.y, t[2] * s.z).applyQuaternion(o.q); y = max(y, W.ground(o.m.position.x + a.x, o.m.position.z + a.z, o.y0 + .6) - a.y); } return y; };
export function ochiru(ctx, m, o = {}) {
  const W = ctx.W, p = m.position, T = o.tate ?? [[0, 0, 0]], ya = o.ashi ?? p.y, sc = m.scale, e = max(.5, min(1.6, T.reduce((n, t) => max(n, H(t[0] * sc.x, (o.taosu ? t[1] : t[2]) * sc.z)), 0) * .8)); /* 傾きは、物の長さの分だけ離れた所の高さから。近くだけを見ると、段に掛かって端が浮く */
  const g = (x, z) => W.ground(x, z, ya + .7), f = new V3(0, 0, 1).applyQuaternion(m.quaternion).setY(0); if (f.lengthSq() < .01) f.set(1, 0, 0); f.normalize();
  /** (x,z) に寝た時の向きと、底のすき間の平均 */
  const neru = (x, z) => { const k = v => max(-.7, min(.7, v)), sx = k((g(x + e, z) - g(x - e, z)) / (2 * e)), sz = k((g(x, z + e) - g(x, z - e)) / (2 * e)), q = new Q4().setFromAxisAngle(Y, Math.atan2(f.x, f.z)); if (o.taosu) q.multiply(q0.setFromAxisAngle(a.set(1, 0, 0), Math.PI / 2)); else if (o.kaku) q.multiply(q0.setFromAxisAngle(a.set(0, 0, 1), o.kaku)); q.premultiply(q0.setFromUnitVectors(Y, n.set(-sx, 1, -sz).normalize())); let y = -1e9, s = 0, c = 0; const L = T.map(t => { a.set(t[0] * sc.x, t[1] * sc.y, t[2] * sc.z).applyQuaternion(q); const h = g(x + a.x, z + a.z); y = max(y, h - a.y); return [a.y, h]; }), lo = Math.min(...L.map(t => t[0])); for (const [u, h] of L) if (u < lo + .30) { s += min(2, y + u - h); c++; } return { q, x, z, s: s / c + (y > ya + 1.2 ? 2 : 0) }; };
  /* 石や段の角に掛かると端が浮くので、そばの、いちばんぴったり寝られる所へ転がす */ let r = neru(p.x, p.z); for (const d of [.5, 1, 1.6, 2.3]) { if (r.s < .14) break; for (let i = 0; i < 8; i++) { const u = neru(p.x + S(i * .785) * d, p.z + C(i * .785) * d); if (u.s < r.s - .04) r = u; } } const q = r.q;
  const b = { m, q, qa: m.quaternion.clone(), tate: T, v: (o.v ?? new V3(0, .4, 0)).clone(), y0: ya, sx: r.x - p.x, sz: r.z - p.z, x0: p.x, z0: p.z, yoko: H(r.x - p.x, r.z - p.z) > .1 ? 1 : 0, t: 0, T: o.taosu ? .75 : .42, h: 0, snd: o.snd ?? 'impact/wood_hammer', dB: o.dB ?? 4, r: o.r ?? 1, nokoru: o.nokoru ?? 55, kie: o.kie ?? 0, fin: o.fin }; L.push(b); return b;
}
/** 手に持っている間だけ宙に在る物（持ち上げた石）。m は場に居る。motte() が偽になったら（倒れた・ひるんだ・消えた）、その場で手を離れて落ちる */
const MOTI = new Set(); export const motsu = (f, m, motte, o) => MOTI.add({ f, m, motte, o });
export function ochiruTick(ctx, dt) {
  for (const q of MOTI) { if (!q.m.parent) { MOTI.delete(q); continue; } if (q.motte()) continue; MOTI.delete(q); if (q.f.stone_ === q.m) q.f.stone_ = null; ochiru(ctx, q.m, { tate: tate(q.m), ashi: q.f.pos.y, ...q.o }); }
  const P = ctx.P; for (let i = L.length; i--;) { const b = L[i], p = b.m.position; b.t += dt; const d = H(p.x - P.pos.x, p.z - P.pos.z); if (b.kie && b.t > b.kie) b.m.scale.multiplyScalar(Math.max(.01, 1 - dt * 5)); if (b.t > 6 && d > b.nokoru || b.kie && b.t > b.kie + .8 || !b.m.parent) { b.m.removeFromParent(); b.fin?.(); L.splice(i, 1); continue; } if (b.ne) continue;
    b.v.y -= 11 * dt; const k = min(1, b.t / b.T), u = k * k * (3 - 2 * k); b.m.quaternion.slerpQuaternions(b.qa, b.q, u); if (b.yoko) { p.x = b.x0 + b.sx * u; p.z = b.z0 + b.sz * u; } else { p.x += b.v.x * dt; p.z += b.v.z * dt; } p.y += b.v.y * dt; const y = soko(b, ctx.W); if (y < -1e8) { b.ne = 1; continue; }
    if (p.y <= y) { p.y = y; if (b.v.y < -1) { ctx.A?.play?.(b.snd, { p: p.clone(), dB: b.dB - b.h * 7, r: b.r * (1 + b.h * .15) }); if (!b.h) ctx.dust?.(p, 12, 1); } b.h++; b.v.y = b.v.y < -2.2 ? -b.v.y * .20 : 0; b.v.x *= .35; b.v.z *= .35; if (!b.v.y && k >= 1) { b.ne = 1; b.v.set(0, 0, 0); } } }
}
/** 検査：いま落ちている・寝ている物 */
export const ochiruL = () => L;
/** 物の、いちばん低い点の一覧を形から一度だけ作る（箱の八つの角と、六つの向きの端の点） */
export function tate(o) { if (o.userData.tate) return o.userData.tate; const T = [], inv = new THREE.Matrix4(), M = new THREE.Matrix4(), v = new V3(); o.updateWorldMatrix(true, true); inv.copy(o.matrixWorld).invert(); const D = []; for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) if (x || y || z) D.push([x, y, z]); const B = D.map(() => -1e9); o.traverse(q => { const g = q.geometry?.attributes?.position; if (!g) return; M.multiplyMatrices(inv, q.matrixWorld); for (let i = 0; i < g.count; i++) { v.fromBufferAttribute(g, i).applyMatrix4(M); D.forEach((d, j) => { const s = d[0] * v.x + d[1] * v.y + d[2] * v.z; if (s > B[j]) { B[j] = s; T[j] = [v.x, v.y, v.z]; } }); } }); return o.userData.tate = T.filter(Boolean); }
