// 上から下がる者：縄の列は重さで垂れ、先だけが意志を持つ。蝙蝠は逆さに下がり、落ちながら身を返して飛ぶ
import { V3, Q, v, cl, lerp, ss, dmp, X, Y, Z, PI, eul, axa, Rig, Lang, Spring, Dangle } from './core.js';
export const HL = new Lang(['len', 'x', 'y', 'z', 'w', 'curl', 'jaw', 'sway', 'thin'], { T: ['x', 'y', 'z'] }); const I = HL.I;
/** 欄：len 縄の伸び(0..1) T 先の的（根からの差、体の座標） w 的へ寄る強さ curl 途中のたるみ sway 揺れ thin 縄の細り */
export class HangBody extends Rig {
  constructor(name, scene, scale, o = {}) { super(name, scene, scale, o); this.o = { top: 3.3, ...o }; this.lang = HL; this.sp = new Spring(HL.K.length, o.spring ?? 220, .9); this.S0 = this.info.spine; const J = this.J, T = this.T; this.ls = this.S0.map(b => T[b].distanceTo(J[b])); this.n = this.S0.length; this.seg = this.info.len / this.n; this.d = new Dangle(this.n + 1, this.seg * scale, { g: 9, d: .985 }); this.P = [...Array(this.n + 1)].map(() => v()); this.br = Math.random() * 9; this.lk = 0; this.steps = null; }
  apply(p0, pos, face, ground, dt, st = {}) {
    this.begin(pos, face, dt); const h = this.dt, W = this.w, p = this.sp.step(p0, h), P = k => p[I[k]], S = this.scale; this.br += h * 1.1; W.body.p.set(0, this.o.top, 0); W.body.q.identity(); const A = this.toWorld(W.body.p, t0), len = cl(P('len'), .12, 1.6), m = this.info.tail; this.d.s = this.seg * S * len; const pts = this.d.step(A, t1.set(0, -1, 0), h, ground, .004); const sw = P('sway'); pts[this.n].x += Math.sin(this.br * 1.7) * .004 * sw; pts[this.n].z += Math.cos(this.br * 1.3) * .004 * sw; const w = cl(P('w'), 0, 1), tg = this.toWorld(t2.set(P('x'), P('y'), P('z')), t2), c = P('curl');
    for (let i = 0; i <= this.n; i++) { const u = i / this.n; this.P[i].copy(pts[i]); if (w > .005) { t3.lerpVectors(A, tg, u); const b = Math.sin(u * PI) * c; t3.x += Math.sin(this.face) * b; t3.z += Math.cos(this.face) * b; t3.y += Math.sin(u * PI * 2) * c * .3; this.P[i].lerp(t3, w * ss(0, .25, u)); } }
    let up = Q0; for (let i = 0; i < this.n; i++) { const b = this.S0[i], a = this.toLocal(this.P[i], t3), e = this.toLocal(this.P[i + 1], t4), k = a.distanceTo(e) / this.seg; W[b].p.copy(a); e.sub(a).normalize(); W[b].q.setFromUnitVectors(DN, e); const f = i < this.n - m ? k : lerp(1, k, .6), r = i < this.n - m ? Math.min(1.35, 1 / Math.sqrt(Math.max(.2, k))) * (1 - P('thin') * .3) : (1 + .10 * Math.sin(this.br * 2.6 - i)) / Math.sqrt(Math.max(.5, f)); this.b[b].scale.set(r, f, r); }
    if (W.tree) { W.tree.p.copy(this.J.tree).add(t1.set(0, this.o.top, 0)); W.tree.q.identity(); } this.extra?.(p, st); this.end(null); this.grip.copy(this.P[this.n - m]); this.tip.copy(this.P[this.n]); this.mid.lerpVectors(this.grip, this.tip, .5);
  }
}
export const BL = new Lang(['y', 'pit', 'yaw', 'rol', 'fold', 'flap', 'jaw', 'hp', 'hh', 'dive', 'shiver'], {}); const J_ = BL.I;
/** 欄：fold 1で翼を巻く flap 羽ばたき dive 頭を下へ向けて細くなる shiver 震え */
export class BatBody extends Rig {
  constructor(name, scene, scale, o = {}) { super(name, scene, scale, o); this.lang = BL; this.sp = new Spring(BL.K.length, o.spring ?? 420, .95); this.air = 0; this.ph = Math.random() * 6; this.br = Math.random() * 6; this.lk = 0; this.steps = null; }
  apply(p0, pos, face, ground, dt, st = {}) {
    this.begin(pos, face, dt); const h = this.dt, W = this.w, p = this.sp.step(p0, h), P = k => p[J_[k]]; this.br += h * 1.6; this.ph += h * (17 + 8 * P('flap')); this.air += ((st.fly ? 1 : 0) - this.air) * dmp(9, h); const a = this.air, dv = P('dive'), fl = P('flap') * a, fs = Math.sin(this.ph), sh = P('shiver') * Math.sin(this.br * 40) * .05;
    // 下がる：足が上。飛ぶ：体を前へ寝かせ、腹を下へ返す
    q1.copy(axa(Z, PI * a, q2)).multiply(axa(X, lerp(Math.sin(this.br * .7) * .03, -1.15 + dv * 1.15, a), q3)); W.body.q.copy(eul(P('pit'), P('yaw'), P('rol') - cl(this.av * .2, -.7, .7) * a + sh, q4)).multiply(q1); t1.copy(this.J.body).applyQuaternion(W.body.q); W.body.p.copy(t1).multiplyScalar(1 - a * .8); W.body.p.y += P('y') + fs * .05 * fl * -1; this.rel('head', eul(P('hp') - a * .75 * (1 - dv), P('hh') + (st.look ?? 0) * .6 * (a > .5 ? -1 : 1), sh, q2)); this.rel('jaw', axa(X, -P('jaw'), q2));
    for (const [n, s] of [['L', 1], ['R', -1]]) { const f = cl(P('fold'), 0, 1), up = fl * fs * .95 + a * .15; this.rel('W' + n + '1', q2.copy(axa(Y, s * (lerp(-up, 1.15, f)), q3)).multiply(axa(Z, s * lerp(.10, -1.75, f), q4))); this.rel('W' + n + '2', q2.copy(axa(Y, s * lerp(-fl * Math.sin(this.ph - .7) * .5, .5, f), q3)).multiply(axa(Z, s * lerp(0, 2.55, f), q4))); this.rel('W' + n + '3', q2.copy(axa(Y, s * lerp(-fl * Math.sin(this.ph - 1.3) * .5, .2, f), q3)).multiply(axa(Z, s * lerp(0, -2.3, f), q4))); const k = lerp(1, .72, f); this.b['W' + n + '3'].scale.set(1, k, 1); }
    this.extra?.(p, st); this.at('head', this.J.head, t1); this.at('head', this.T.head, t2); this.end([t1, t2]);
  }
}
const DN = v(0, -1, 0), Q0 = new Q(), t0 = v(), t1 = v(), t2 = v(), t3 = v(), t4 = v(), q1 = new Q(), q2 = new Q(), q3 = new Q(), q4 = new Q();
