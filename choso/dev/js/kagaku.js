// 化学：ゼルダの伝説 BotW の作り手が語った三つの決まり（GDC 2017）を、この世界に当てる
//  1. 火・水・風は、物の状態を変える　2. 火・水・風どうしも、変え合う　3. 物どうしは変え合わない
//  場面ごとの仕掛けは書かない。燃える・移る・消える・昇る の決まりだけを置き、起きる事は任せる
//  火の元：灯火に刃を通す（武器に火が移る）、燃えている敵、燃えている草。燃える物：草の生えた升。消す物：水（潮・浅瀬）、時間
import { status } from './arms.js';
import { WINDDIR, gustAt } from './flora.js';
import { CELL, put } from './yaki.js';
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = (a, b) => a + Math.random() * (b - a), key = (i, j) => i + ',' + j;
const MAX = 40, HI = [1, .78, .52]; // 一度に燃える升の数
export class Kagaku {
  constructor(c) { this.c = c; this.m = new Map(); this.hot = []; this.t = 0; this.tk = 0; this.n = 0; }
  // この升に、燃える草がどれだけ有るか 0〜1（草を植える式と同じ量から）
  fuel(x, z) {
    const W = this.c.W, F = W.flora; if (!F?.E) return 0; const y = W.raw(x, z); if (this.c.waterDepth({ x, y, z }) > -.05) return 0; const cd = W.t?.code?.(x, z) ?? 0; if (cd && cd !== 11) return 0;
    const e = F.env(x, z); e.y = y - F.sea; if (e.s0 > .82 && !(e.k > .5) || e.D < .16 || e.y < .1) return 0; const H = 2560, p = W.path.at(cl(Math.round((z + H) / 2), 0, H) * 2561 + cl(Math.round((x + H) / 2), 0, H)) / 255; if (p > .45 || F._in(x, z) || Math.abs(W.ground(x, z, y + 1.5) - y) > .35) return 0; const d = F._dens(x, z, y, e); return d < .12 ? 0 : cl(.35 + d * .8) * (1 - .45 * cl((e.W - .6) / .4));
  }
  // 火を点ける。燃える物が無ければ何も起きない
  hi(x, z, k = 1) {
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL), q = key(i, j), o = this.m.get(q); if (o || this.hot.length >= MAX) return 0; const X = (i + .5) * CELL, Z = (j + .5) * CELL, f = this.fuel(X, Z); if (f * k < .12) return 0;
    const c = { i, j, x: X + rnd(-.3, .3), z: Z + rnd(-.3, .3), y: 0, f, t: 0, L: rnd(4.2, 6.8) * (.6 + .5 * f), nx: rnd(.7, 1.3), w: rnd(.5, .85) * (.6 + .5 * f), s: 1, me: { hiq: null } }; c.y = this.c.W.ground(c.x, c.z, this.c.W.raw(c.x, c.z) + 1); this.m.set(q, c); this.hot.push(c); return 1;
  }
  // 火の上の昇る気流。燃える升が多いほど強い
  nobori(p) { let n = 0; for (const c of this.hot) { const d = Math.hypot(p.x - c.x, p.z - c.z), h = p.y - c.y; if (d < 4.2 && h > -1.5 && h < 26) n += (1 - d / 5) * cl((26 - h) / 8); } return n < .5 ? 0 : Math.min(8.6, 3.6 + n * .9); }
  // 火の移った武器が当たった
  ataru(f) { if (this.c.P.hiT > 0 && !f.dead) status(f, 'ember', 26); }
  _kesu(c, yu) { c.s = 2; c.t = 0; c.R = rnd(110, 170); const { FX, A } = this.c; if (yu) { for (let k = 0; k < 5; k++) FX.add({ x: c.x + rnd(-.5, .5), y: c.y + .2, z: c.z + rnd(-.5, .5) }, { x: rnd(-.3, .3), y: rnd(.8, 1.7), z: rnd(-.3, .3) }, [.80, .82, .84, .30], .55, rnd(1.4, 2.4), .3, .8, 1.1); A.play?.('world/steam', { p: c, dB: -6, late: .5 }); } }
  _ken(dt) { // 刃と灯火・草
    const { P, W, FX, A, S } = this.c, on = P.c?.hit && P.t >= P.c.hit[0] - .04 && P.t <= P.c.hit[1] + .05 && P.body?.tip; if (P.hiT > 0) { P.hiT -= dt; if (this.c.waterDepth(P.pos) > .75 || P.swim || P.dead) { P.hiT = 0; A.play?.('world/steam', { p: P.pos, dB: -4 }); } }
    if (!S.osh?.hi9 && (this.ht = (this.ht ?? 4) - dt) < 0) { this.ht = 1.2; if (!this.c.foes.some(f => f.aggro && !f.dead) && this.c.aki?.(1)) for (const l of W.lamps ?? []) if (l.c.x > l.c.z * 1.3 && Math.abs(l.p.x - P.pos.x) < 2.6 && Math.abs(l.p.z - P.pos.z) < 2.6 && Math.abs(l.p.y - P.pos.y - 1.2) < 1.1) { (S.osh ??= {}).hi9 = 1; this.c.tip?.('灯火で武器に着火', 3); break; } }
    if (on) {
      const b = P.body.tip, a = P.body.mid; let hi = 0; const LA = W.lamps; if (LA) for (let i = 0; i < LA.length; i++) { const l = LA[i]; if (!(l.c.r > l.c.b * 1.3) && !(l.c.x > l.c.z * 1.3)) continue; const dx = l.p.x - P.pos.x, dz = l.p.z - P.pos.z; if (dx * dx + dz * dz > 12) continue; if (Math.min(l.p.distanceTo(b), l.p.distanceTo(a)) < 1.15) { hi = 1; break; } }
      if (!hi) for (const c of this.hot) if (Math.hypot(b.x - c.x, b.z - c.z) < 1.1 && b.y - c.y < 1.6) { hi = 1; break; }
      if (hi) { if (!(P.hiT > 0)) { A.play?.('world/fire', { p: P.pos, pri: 8, dB: 5 }); FX.hikari?.(b, HI, 14, 4, .25); this.c.hap?.('swing'); } P.hiT = 16; (S.osh ??= {}).hi9 = 1; }
      if (P.hiT > 0 && b.y - W.ground(b.x, b.z, b.y + .5) < 1.1) this.hi(b.x, b.z, 1.4);
    }
    if (P.hiT > 0 && P.body?.tip) { const a = P.body.mid, b = P.body.tip, me = this.kn ??= {}; const p = { x: a.x + (b.x - a.x) * .55, y: a.y + (b.y - a.y) * .55 - .12, z: a.z + (b.z - a.z) * .55 }; FX.hi(me, p, .26 * Math.min(1, P.hiT / 1.5), HI, .9); if (Math.random() < dt * 22) { const k = Math.random(); FX.add({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }, { x: rnd(-.4, .4), y: rnd(.5, 1.4), z: rnd(-.4, .4) }, [5, 1.7, .4], .03, rnd(.5, .9), 1.2); } if ((this.lt = (this.lt ?? 0) - dt) < 0) { this.lt = .07; FX.hikari?.(b, HI, 3.6 * Math.min(1, P.hiT / 1.5), 4.2, .12); } }
  }
  tick(dt, T) {
    const { W, P, FX, A, foes } = this.c; if (!FX || dt <= 0) return; const up = this.up ??= p => Math.max(this.un?.(p) ?? 0, this.nobori(p), this.c.kib9?.(p) ?? 0, globalThis.TK?.kaze9(p) ?? 0); if (W.updraft !== up) { this.un = W.updraft?.bind(W); W.updraft = up; }
    this._ken(dt); if (!this.m.size && !foes.some(f => f.arms?.ember > 35)) return; this.t += dt;
    for (const f of foes) if (!f.dead && f.arms?.ember > 35 && Math.random() < dt * 1.6) this.hi(f.pos.x, f.pos.z); // 燃えている敵が、草に火を移す
    const g = this.hot.length ? gustAt(P.pos.x, P.pos.z) : 0; let k = 0;
    for (const c of [...this.hot]) {
      c.t += dt; const u = cl(c.t / .9) * cl((c.L - c.t) / 1.3), wet = this.c.waterDepth({ x: c.x, y: c.y, z: c.z }) > .01; if (wet || c.t > c.L) { this.hot.splice(this.hot.indexOf(c), 1); this._kesu(c, wet); put(c.i, c.j, 1); continue; }
      put(c.i, c.j, cl(c.t / c.L * 1.25)); const near = Math.hypot(c.x - P.pos.x, c.z - P.pos.z); if (near < 55) FX.hi(c.me, c, c.w * (.35 + .85 * u) * (1 + .12 * Math.sin(T * 9 + c.i)), HI, .55 + .45 * u, .18 * g);
      if (near < 40 && Math.random() < dt * 3.2) FX.add({ x: c.x + rnd(-.5, .5), y: c.y + rnd(.3, 1), z: c.z + rnd(-.5, .5) }, { x: WINDDIR[0] * (1 + 2 * g) + rnd(-.4, .4), y: rnd(1.6, 3.4), z: WINDDIR[1] * (1 + 2 * g) + rnd(-.4, .4) }, [5, 1.6, .35], .03, rnd(.8, 1.7), .6);
      if (near < 40 && Math.random() < dt * 1.1) FX.add({ x: c.x, y: c.y + 1.1, z: c.z }, { x: WINDDIR[0] * (.8 + 1.6 * g), y: rnd(1.4, 2.3), z: WINDDIR[1] * (.8 + 1.6 * g) }, [.085, .080, .075, .30], .75, rnd(2.2, 3.6), .4, .5, 1.4);
      if (c.t > c.nx) { c.nx = c.t + rnd(.28, .6); const a = rnd(0, 6.283), dx = Math.cos(a), dz = Math.sin(a), w = dx * WINDDIR[0] + dz * WINDDIR[1]; if (Math.random() < (.34 + .52 * w * (.35 + g)) * (.5 + .6 * c.f)) this.hi(c.x + dx * CELL * 1.25, c.z + dz * CELL * 1.25, 1); } // 風下へ移る
      if (near < 1.15 && !P.gl && !P.cl && P.c?.inv === undefined && P.pos.y - c.y < .9 && !P.dead) { k = 1; }
    }
    if (k) { P.hp = Math.max(1, P.hp - 9 * dt); if ((this.itT = (this.itT ?? 0) - dt) < 0) { this.itT = .55; this.c.itami?.(.25); A.play?.('breath/hurt', { self: 1, dB: -5, pri: 6 }); } }
    if (this.hot.length) { for (const f of foes) { if (f.dead || f.hid || f.inv) continue; for (const c of this.hot) if (Math.hypot(f.pos.x - c.x, f.pos.z - c.z) < 1.25 + (f.r ?? .4) && Math.abs(f.pos.y - c.y) < 1.4) { status(f, 'ember', 55 * dt); if (!f.boss && (f.mass ?? 1) < 1 && f.arms) f.arms.fear = Math.max(f.arms.fear, 1.4); break; } } /* 小さな獣は、火から逃げる */
      if ((this.st = (this.st ?? 0) - dt) < 0) { this.st = rnd(1.8, 2.8); let b = null, m = 45; for (const c of this.hot) { const d = Math.hypot(c.x - P.pos.x, c.z - P.pos.z); if (d < m) { m = d; b = c; } } if (b) { A.play?.('world/fire', { p: b, ref: 3 + this.hot.length * .15, max: 48, pri: 3, dB: Math.min(8, this.hot.length * .4), late: .8 }); FX.hikari?.({ x: b.x, y: b.y + .8, z: b.z }, HI, 6, 7, .2); } } }
    if ((this.tk += dt) > 1) { const d = this.tk; this.tk = 0; for (const [q, c] of this.m) if (c.s === 2) { c.t += d; put(c.i, c.j, cl((c.R - c.t) / 40)); if (c.t > c.R || Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 68) { put(c.i, c.j, 0); this.m.delete(q); } } else if (Math.hypot(c.x - P.pos.x, c.z - P.pos.z) > 66) { this.hot.splice(this.hot.indexOf(c), 1); put(c.i, c.j, 0); this.m.delete(q); } } // 灰の下から、また生える
  }
}
