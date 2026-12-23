// 群れ：一匹ずつが自分の行き先を持つ。体力は数で見える。形（敷物・輪・山・川）は姿勢の欄で決める
import { THREE } from '../engine.js';
import { v, cl, lerp, ss, dmp, wrap, PI, Lang, Rig } from './core.js';
export const FL = new Lang(['r', 'pile', 'agit', 'fx', 'ring', 'scat'], {}); const I = FL.I;
/** 欄：r 広がりの半径(m) pile 積み上がる高さ agit 落ち着きの無さ fx 前へずれる ring 輪になる度合い scat 散る */
export class FlockBody {
  constructor(name, scene, scale, o = {}) {
    const proto = new Rig(name, scene, 1, { ...o, bug: 1 }); proto.root.remove(proto.mesh); scene.remove(proto.root); this.proto = proto; this.o = { size: .16, n: 70, big: 3.2, ...o }; const N = this.n = this.o.n; this.lang = FL; this.scale = scale; this.scene = scene; this.uf = proto.uf; this.dis = proto.dis; this.mat = proto.mat; const m = this.mesh = new THREE.InstancedMesh(proto.A.g, proto.mat, N); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.root = new THREE.Group(); this.root.add(m); scene.add(this.root); this.b = {}; this.grip = v(); this.tip = v(); this.mid = v(); this.c = v();
    this.it = [...Array(N)].map((_, i) => ({ a: i * 2.4, k: Math.sqrt((i + .5) / N), x: 0, z: 0, y: 0, vx: 0, vz: 0, f: Math.random() * 6.28, s: i ? .65 + Math.random() * .7 : this.o.big, ph: Math.random() * 9, w: .6 + Math.random() * .8, up: 0, st: Math.random() })); this.first = true; this.alive = N; this.t = 0;
  }
  wp(n, o = v()) { return o.set(this.c.x, this.c.y + (this.ph0 ?? 0) + .18, this.c.z); }
  apply(p, pos, face, ground, dt, st = {}) {
    dt = cl(dt || .016, 1e-4, .05); this.t += dt; const g = ground, r = p[I.r], pile = p[I.pile], ag = p[I.agit], sc = p[I.scat], rg = p[I.ring], s = Math.sin(face), c = Math.cos(face), cx = pos.x + s * p[I.fx], cz = pos.z + c * p[I.fx]; this.c.set(cx, pos.y, cz); this.ph0 = pile; const re = this.first; this.first = false; const f = st.f, goal = f?.eat;
    for (let i = 0; i < this.n; i++) {
      const q = this.it[i], on = i < this.alive; let k = q.k, a = q.a + Math.sin(this.t * .23 * q.w + q.ph) * .8; if (rg > .01) k = lerp(k, .82 + .18 * q.k, rg), a += this.t * 1.4 * rg; if (i === 0) k *= .15; const rr = r * k * (1 + sc * (1 + q.w * 1.6)); let tx = cx + Math.sin(a) * rr, tz = cz + Math.cos(a) * rr; if (goal && i) { tx = goal.x + Math.sin(q.a) * goal.r * q.k; tz = goal.z + Math.cos(q.a) * goal.r * q.k * .6; }
      if (re) { q.x = tx; q.z = tz; } const jx = Math.sin(this.t * 3.1 * q.w + q.ph) * .10 * (1 + ag), jz = Math.cos(this.t * 2.7 * q.w + q.ph * 2) * .10 * (1 + ag); const dx = tx + jx - q.x, dz = tz + jz - q.z, d = Math.hypot(dx, dz), stp = Math.sin(this.t * q.w * .9 + q.ph * 3) > -.2 || d > .35 || ag > .5 ? 1 : 0, sp = Math.min(d * 7, (2.2 + q.w * 2.4) * (1 + ag * .9 + sc * 1.2)) * stp; q.vx += ((d > .02 ? dx / d * sp : 0) - q.vx) * dmp(12, dt); q.vz += ((d > .02 ? dz / d * sp : 0) - q.vz) * dmp(12, dt); q.x += q.vx * dt; q.z += q.vz * dt; const v2 = Math.hypot(q.vx, q.vz); if (v2 > .06) q.f += wrap(Math.atan2(q.vx, q.vz) - q.f) * dmp(14, dt); q.run = v2;
      // 積み上がる：中心ほど高く
      const cr = Math.hypot(q.x - cx, q.z - cz) / Math.max(r, .1), h = pile * Math.max(0, 1 - cr) * (.55 + .45 * Math.sin(q.ph * 7 + i)); q.up += ((goal && i ? .16 * (1 - q.k) : h) - q.up) * dmp(9, dt); if (!on) { q.dead = (q.dead ?? 0) + dt; } else q.dead = 0; const S = this.o.size * q.s * this.scale * (q.dead ? Math.max(.001, 1 - Math.max(0, q.dead - 1.4)) : 1); const y = g(q.x, q.z, pos.y + 1.2) + q.up;
      E.set(q.up > .05 ? Math.sin(q.ph * 9) * .7 : 0, q.f, q.dead ? Math.min(PI, q.dead * 9) : q.up > .05 ? Math.cos(q.ph * 5) * .7 : 0, 'YXZ'); this.mesh.setMatrixAt(i, M.compose(P.set(q.x, y + (q.dead ? S * .22 : 0), q.z), Qn.setFromEuler(E), Sv.setScalar(S)));
    }
    this.mesh.instanceMatrix.needsUpdate = true; if (this.mat.userData.t) this.mat.userData.t.value = this.t; this.grip.copy(this.c); this.tip.copy(this.c); this.mid.copy(this.c);
  }
  dispose() { this.scene.remove(this.root); this.mesh.dispose(); this.mat.dispose(); }
}
const E = new THREE.Euler(), M = new THREE.Matrix4(), P = v(), Qn = new THREE.Quaternion(), Sv = v();
