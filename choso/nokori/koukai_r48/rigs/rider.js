// 乗る者：馬（quad.js の体）と、乗り手（limbs.js の体）を鞍で結ぶ。外からは一つの体に見える
import { THREE } from '../engine.js';
import { QuadBody, quadState, loadQuad } from '../quad.js';
import { v, cl, ss, dmp, PI } from './core.js';
import { LimbBody, LL } from './limbs.js';
const I = LL.I; export const loadMount = () => loadQuad('horse');
export class RiderBody {
  constructor(name, scene, scale, o = {}) { this.h = new QuadBody('horse', scene, null, scale, o.tint ?? 1, o.horse ?? {}); this.r = new LimbBody(name, scene, scale, o); this.scale = scale; this.st = quadState(); this.st.rider = 1; this.lang = LL; this.uf = this.r.uf; this.dis = this.r.dis; this.h.uf = this.uf; this.grip = this.r.grip; this.tip = this.r.tip; this.mid = this.r.mid; this.mesh = this.r.mesh; this.mat = this.r.mat; const self = this; this.root = { get visible() { return self.r.root.visible; }, set visible(b) { self.r.root.visible = b; self.h.show ? self.h.show(b) : (self.h.root.visible = b); }, get position() { return self.r.root.position; } }; this.b = this.r.b; this.seat = v(); this.buf = new Float32Array(LL.K.length); }
  wp(n, o = v()) { return n === 'thorax' || n === 'pelvis' || n === 'neck2' || n === 'horse' ? o.setFromMatrixPosition(this.h.b[n === 'horse' ? 'head' : n].matrixWorld) : this.r.wp(n, o); }
  apply(p, pos, face, ground, dt, st = {}) {
    const S = this.st, f = st.f, h = this.h; S.dt = dt; S.T = (S.T ?? 0) + dt; S.act = f?.act ?? null; S.t = f?.at ?? 0; S.lookY = (st.look ?? 0) * .4; h.apply(S, pos, face, ground); const i = h.info, a = t0; h.at('thorax', a.set(0, i.seat[1] + .02, i.seat[2]), this.seat); const e = h.b.thorax.matrixWorld.elements, px = Math.asin(cl(-e[9] / h.scale, -1, 1)), rz = Math.atan2(e[1], e[5]); this.px = (this.px ?? px) + (px - (this.px ?? px)) * dmp(9, dt); this.buf.set(p); this.buf[I.pit] += this.px * (S.act === 'rear' ? .35 : .55); this.buf[I.rol] += rz * .5; this.buf[I.ln] += -this.px * .25; this.r.apply(this.buf, this.seat, face, null, dt, st);
  }
  dispose() { this.r.dispose(); this.h.dispose?.(); if (!this.h.dispose) this.h.scene.remove(this.h.root); }
}
const t0 = v();
