// 骨の無い体：背の列を縮め膨らませて進む。前が細れば後ろが太る（体の量は変わらない）
import { v, cl, ss, dmp, PI, Lang, Rig } from './core.js';
import { ChainBody, NL } from './chain.js';
export const SL = new Lang([...NL.K, 'swell', 'frnt', 'rear', 'pulse'], { H: ['x', 'y', 'z'] }); const I = SL.I;
/** 欄は ChainBody と同じ＋ swell 全体の膨れ、frnt/rear 前・後ろの太さ、pulse 蠕動の強さ */
export class SoftBody extends ChainBody {
  constructor(name, scene, scale, o = {}) { super(name, scene, scale, { amp: .10, wave: 2.6, rise: .5, keep: .1, spring: 90, ...o }); this.sp.x = new Float32Array(SL.K.length); this.sp.u = new Float32Array(SL.K.length); this.lang = SL; this.ps = 0; this.R0 = this.rad; }
  apply(p, pos, face, ground, dt, st = {}) { const f = st.f; this.bulk = (this.bulk ?? 1) + ((f?.bulk ?? 1) - (this.bulk ?? 1)) * dmp(1.6, dt); this.rad = this.R0 * (1 + p[I.swell] * .5) * this.bulk; super.apply(p, pos, face, ground, dt, st); }
  extra(p, st) {
    const sp = Math.hypot(this.vel.x, this.vel.z) / this.scale, n = this.S0.length; this.ps += this.dt * (1.2 + sp * 9); const a = .035 + p[I.pulse] * .10 + Math.min(.10, sp * .16), sw = (1 + p[I.swell]) * this.bulk; for (let i = 0; i < n; i++) { const t = i / (n - 1), w = Math.sin(this.ps - t * PI * 3.2) * a, k = Math.max(.35, sw * (1 + w + p[I.frnt] * ss(.55, 0, t) + p[I.rear] * ss(.45, 1, t))), b = this.b[this.S0[i]]; b.scale.set(k, k * (1 - Math.max(0, w) * .2), 1 / Math.sqrt(k)); }
    const h = this.b.head, o = 1 + Math.sin(this.ps * .7) * .06 + p[I.jaw] * .5; h.scale.set(o * this.bulk ** .5, o * this.bulk ** .5, 1 + p[I.jaw] * .35);
  }
}
