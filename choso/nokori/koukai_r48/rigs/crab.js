// 節足：足先を世界に留める多脚。脚ごとに 腿・脛・爪、前に鋏。横へも前へも同じ解き方で歩く
import { V3, Q, v, cl, lerp, ss, dmp, X, Y, Z, PI, TAU, eul, axa, basis, Rig, Lang, Steps, Spring, restLimb, solve2, softInit, softStep } from './core.js';
export const CL = new Lang(['hx', 'hy', 'hz', 'pit', 'yaw', 'rol', 'Rx', 'Ry', 'Rz', 'Ru', 'Rs', 'Ro', 'Lx', 'Ly', 'Lz', 'Lu', 'Ls', 'Lo', 'kx', 'ky', 'kz', 'kw', 'spr', 'mx', 'eye', 'tuck', 'curl', 'roll'], { H: ['hx', 'hy', 'hz'], R: ['Rx', 'Ry', 'Rz'], L: ['Lx', 'Ly', 'Lz'], K: ['kx', 'ky', 'kz'] });
const I = CL.I, UP = v(0, 1, 0);
export class CrabBody extends Rig {
  constructor(name, scene, scale, o = {}) {
    super(name, scene, scale, o); const J = this.J, T = this.T; this.o = { bob: .012, sway: .02, ...o }; this.lang = CL;
    this.legs = this.info.legs.map((n, i) => { const a = n + 'a', b = n + 'b', c = n + 'c', tip = T[c].clone(), out = v(tip.x - J[a].x, 0, tip.z - J[a].z).normalize(), r = restLimb(J, a, b, c, UP), s = tip.x > 0 ? 1 : -1, d = tip.clone().sub(J[c]); return { n, a, b, c, r, out, home: tip, g: (Math.floor(i / 2) + (s > 0 ? 0 : 1)) % 2, dq: basis(d, v().crossVectors(UP, out)).invert(), dl: d.length(), tilt: Math.atan2(-d.y, d.dot(out)), i }; });
    this.steps = new Steps(this, this.legs, { lift: .15, time: .26, reach: .21, groups: 2, ...o.steps }); this.claws = (this.info.claws ?? []).map(n => { const a = n + 'a', b = n + 'b', c = n + 'c', s = J[a].x > 0 ? 1 : -1, k = n.endsWith('L') ? 'L' : 'R', d = T[c].clone().sub(J[c]); return { n, a, b, c, d: n + 'd', s, k, r: restLimb(J, a, b, c, v(s, .6, .1)), rest: J[c].clone().sub(J.body), hq: basis(d, UP).invert(), fd: J[n + 'd'], len: d.length() }; });
    this.sp = new Spring(CL.K.length, 420, 1.0); this.kl = -1; this.br = Math.random() * 9; this.lean = [0, 0]; this.py = 0; this.pp0 = 0; this.pr0 = 0; this.fl = this.info.fold ?? null;
  }
  /** 技に使う脚を選ぶ：的（世界）にいちばん近い足 */
  pickLeg(w) { let b = 0, d = 1e9; for (const f of this.steps.f) { const q = Math.hypot(f.w.x - w.x, f.w.z - w.z); if (q < d) { d = q; b = f.i; } } return this.kl = b; }
  apply(p0, pos, face, ground, dt, st = {}) {
    const re = this.begin(pos, face, dt), J = this.J, S = this.scale, g = ground ?? (() => pos.y), p = this.sp.step(p0, this.dt), G = k => p[I[k]]; if (re) { this.steps.reset(g); } const h = this.dt; this.br += h * (st.br ?? 1.6);
    const kw = G('kw'), sprd = 1 + G('spr'), tk = G('tuck'), F = this.steps.step(g, i => kw > .05 && i === this.kl ? s0.set(G('kx') * (this.legs[i].home.x > 0 ? 1 : -1), G('ky'), G('kz')) : null); const pl = this.steps.plane(), kk = dmp(12, h); this.py += (pl.y - this.py) * kk; this.pp0 += (cl(pl.pit, -.5, .5) - this.pp0) * kk; this.pr0 += (cl(pl.rol, -.5, .5) - this.pr0) * kk;
    // 体：足の拍に合わせて沈み、進む側へ少し傾く
    let lift = 0; for (const f of F) if (!f.on) lift += Math.sin(Math.min(1, f.t) * PI); lift /= F.length; const c = Math.cos(face), s = Math.sin(face), lv = (this.vel.x * c - this.vel.z * s) / S, lz = (this.vel.x * s + this.vel.z * c) / S; this.lean[0] += (cl(lv * .035, -.10, .10) - this.lean[0]) * kk; this.lean[1] += (cl(lz * .03, -.08, .08) - this.lean[1]) * kk; const bz = Math.sin(this.br);
    const bq = this.w.body.q; eul(G('pit') + this.pp0 + this.lean[1] + bz * .008, G('yaw'), G('rol') + this.pr0 - this.lean[0] + Math.sin(this.br * .5) * .010, bq); this.w.body.p.set(J.body.x + G('hx'), J.body.y + G('hy') + this.py * .9 - lift * .05 + bz * this.o.bob * .5, J.body.z + G('hz'));
    this.pre?.(p, st);
    // 脚
    for (const L of this.legs) {
      const f = F[L.i]; this.toLocal(f.w, tg); if (tk > .01) { ho.copy(L.home).multiplyScalar(this.o.tuckR ?? .52); ho.y = this.o.tuckY ?? .30; tg.lerp(this.at(this.par[L.a], ho, tw), tk); } const hip = this.at(this.par[L.a], J[L.a], hp), out = ot.set(tg.x - hip.x, 0, tg.z - hip.z); const D = out.length(); out.normalize(); if (D < .15) out.copy(L.out).applyQuaternion(bq).setY(0).normalize();
      // 爪は、近ければ立ち、遠ければ寝る
      const rch = cl(D / (L.home.clone().sub(J[L.a]).setY(0).length()), .4, 1.5); const usr = f.usr && L.i === this.kl; const ti = usr ? 1.15 : cl(L.tilt + (1 - rch) * .55 + (f.on ? 0 : Math.sin(Math.min(1, f.t) * PI) * .35), .75, 1.85); dn.copy(out).multiplyScalar(Math.cos(ti)); dn.y = -Math.sin(ti); if (usr) { dn.copy(tg).sub(hip).normalize(); dn.y -= .5; dn.normalize(); } const an = ak.copy(tg).addScaledVector(dn, -L.dl);
      solve2(this, L.a, L.b, L.r, hip, an, po.copy(UP).addScaledVector(out, .18)); const e = this.w[L.b], cw = this.w[L.c]; cw.p.copy(J[L.c]).sub(J[L.b]).applyQuaternion(e.q).add(e.p); ot2.subVectors(tg, cw.p); basis(ot2, cr.crossVectors(UP, out), cw.q).multiply(L.dq);
    }
    // 鋏
    for (const C of this.claws) {
      const k = C.k, sh = this.at('body', J[C.a], hp); tg.set(G(k + 'x') * C.s, G(k + 'y') + bz * .008, G(k + 'z')).add(C.rest).applyQuaternion(bq).add(this.w.body.p); solve2(this, C.a, C.b, C.r, sh, tg, po.set(C.s * .9, .75, -.15).applyQuaternion(bq)); const e = this.w[C.b], w = this.w[C.c]; w.p.copy(J[C.c]).sub(J[C.b]).applyQuaternion(e.q).add(e.p);
      const u = G(k + 'u'), sd = G(k + 's') * C.s; dn.set(Math.sin(sd) * Math.cos(u), Math.sin(u), Math.cos(sd) * Math.cos(u)).applyQuaternion(bq); ot2.set(0, Math.cos(u), -Math.sin(u)).applyQuaternion(bq); basis(dn, ot2, w.q).multiply(C.hq); const op = G(k + 'o'); this.fk(C.d, tq.copy(w.q).multiply(axa(X, 0)).premultiply(axa(cr.crossVectors(ot2, dn).normalize(), op + .02 + Math.max(0, bz) * .02)));
    }
    const mv = st.busy ? 1.6 : 1, T = this.T0 += h * mv; for (const [n, sg] of [['L', 1], ['R', -1]]) { if (this.w['eye' + n]) this.rel('eye' + n, eul(Math.sin(T * 1.1 + sg) * .10 + G('eye') * .9, sg * Math.sin(T * .7) * .14 + (st.look ?? 0) * .6, 0, tq2)); if (this.w['mx' + n]) this.rel('mx' + n, eul(0, sg * (.10 * Math.max(0, Math.sin(T * 5 + sg)) + G('mx') * .75), 0, tq2)); if (this.w['ant' + n]) this.rel('ant' + n, eul(Math.sin(T * 6.1 + sg * 2) * .22, Math.sin(T * 4.3 + sg) * .30, 0, tq2)); }
    this.extra?.(p, st); const sg = st.seg; const SG = this.info.segs?.[sg]; if (SG) { this.at(SG[0], tw.set(...SG[1]), this.seg0); this.at(SG[0], tw.set(...SG[2]), this.seg1); } else if (sg === 'K' && this.kl >= 0) { const L = this.legs[this.kl], w = this.w[L.c]; this.seg0.copy(w.p); this.seg1.copy(this.at(L.c, this.T[L.c], tw)); } else { const C = this.claws.find(q => q.k === (sg ?? 'L')) ?? this.claws[0]; if (C) { this.seg0.copy(this.w[C.c].p); this.seg1.copy(this.at(C.c, this.T[C.c], tw)); } else { this.at('body', v(0, J.body.y, .5), this.seg0); this.at('body', v(0, J.body.y, 1), this.seg1); } } this.end([this.seg0, this.seg1]);
  }
  seg0 = v(); seg1 = v();
}
/** 大具足：背板の列を丸める・転がす。curl 0..1、roll は転がった角 */
export class RollerBody extends CrabBody {
  pre(p) {
    const J = this.J, W = this.w, B = W.body, c = p[I.curl], roll = p[I.roll], pl = this.info.plates, zc = J.body.z, tot = 1.62, k = Math.max(1e-3, c * 2 * PI / tot * .93), R = 1 / k, up = c * .06; const put = n => { const s = J[n].z - zc, th = s * k; q0.setFromAxisAngle(X, th); t1.set(0, (Math.cos(th) - 1) * R, Math.sin(th) * R); if (roll) { const cy = -Math.min(R, .30) * ss(.5, 1, c); t1.y -= cy; q1.setFromAxisAngle(X, roll); t1.applyQuaternion(q1); t1.y += cy; q0.premultiply(q1); } t1.y += up + J[n].y - J.body.y; t1.applyQuaternion(B.q).add(B.p); const w = W[n]; w.p.copy(t1); w.q.copy(B.q).multiply(q0); };
    for (const n of pl) put(n); put('head'); put('tail');
  }
}
/** 腹が後ろに別にある体（蜘蛛）と、背に鐘を負う体 */
export class SpiderBody extends CrabBody { pre(p, st) { this.rel('abd', eul(-.10 - p[I.pit] * .6 + Math.sin(this.br * .8) * .03, Math.sin(this.br * .4) * .05, 0, q0)); } }
export class BellBody extends CrabBody { pre(p, st) { this.bs = (this.bs ?? 0) * Math.exp(-3.2 * this.dt); this.rel('bell', eul(Math.sin(this.br * 23) * this.bs * .10, 0, Math.sin(this.br * 29) * this.bs * .08, q0)); this.b.bell.scale.setScalar(this.nobell ? .0001 : 1); } }
const q0 = new Q(), q1 = new Q(), t1 = v();
const s0 = v(), tg = v(), ho = v(), tw = v(), hp = v(), ot = v(), ot2 = v(), dn = v(), ak = v(), po = v(), cr = v(), tq = new Q(), tq2 = new Q();
