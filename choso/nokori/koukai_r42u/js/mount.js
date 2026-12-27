// 騎乗：海霧から馬を呼び、乗り、走り、跳び、斬る。馬が戦いを無意味にしないための決まりもここに置く
import { THREE } from './engine.js';
import { ZERO, K, pose } from './char.js';
import { QuadBody, loadQuad, quadState, ACT } from './quad.js';
const V3 = THREE.Vector3, Q = THREE.Quaternion, PI = Math.PI, TAU = PI * 2, cl = (x, a, b) => x < a ? a : x > b ? b : x, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), dmp = (k, dt) => 1 - Math.exp(-k * dt), lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const IX = Object.fromEntries(K.map((k, i) => [k, i]));

/** 調整値。ここだけ触れば手触りが変わる */
export const TUNE = {
  walk: 2.5, trot: 5.2, canter: 9, sprint: 14, acc: 13, dec: 11, brake: 16, turn0: 2.7, r0: .85, rk: .046, // 旋回半径 = r0 + rk·v²
  mountT: .50, offT: .42, mistT: .55, leaveT: 1.0, cool: 1.2, callAgain: 20,                                     // 倒れた馬は 20 秒戻らない
  jumpV: 5.4, g: 16, stm: 100, sprintCost: 13, jumpCost: 14, atkCost: 12, regen: 22, tired: 28,
  upMax: .95, wetSlow: .35, wetMax: 1.25, wetGone: 1.9, dropMax: 2.4, hp: 170
};
/** 馬が戦いを無意味にしないための決まり。騎乗攻撃は弱く、致命は出ない。強く打たれると落ちる */
export const MOUNT_RULES = { dmgK: .60, poiseK: .35, crit: false, throwPoise: 48, balance: 60, balanceRegen: 14, hurtK: 1.15, noFlask: false, aggroCallSlow: 1.8 };
/** 乗れない場所の印。拠点データや敵の側に付ける。W.noMount = [{x,z,r,why}] か ctx.noMount(pos) が理由の文字列を返す */
export const NO_MOUNT = { boss: '馬は、ここへは来ない', roof: '天井が低い', holy: '鐘の音に怯えている', deep: '水が深すぎる', fallen: '馬はまだ、海に還っている', steep: '足場が悪い' };

const REST = pose(ZERO, { R: [-.30, -.34, .20], B: [-.30, .62, .72], L: [.07, -.33, .36], fL: [.3, .3, .2, -.12], fR: [-.3, .3, .2, -.12] });
// 騎乗攻撃：上半身だけの三つの姿勢（溜め・当たり・抜け）
const SW = {
  R: [{ t: .17, tw: -.62, sd: -.05, ln: -.02, R: [-.42, .20, -.10], B: [-.35, .72, -.60] }, { t: .27, tw: .02, sd: .40, ln: .30, R: [-.44, -.12, .36], B: [-.50, -.50, .70] }, { t: .37, tw: .30, sd: .42, ln: .26, R: [-.46, -.36, -.05], B: [-.55, -.45, -.70] }],
  L: [{ t: .19, tw: -.25, sd: .02, ln: .02, R: [-.12, .30, .10], B: [-.45, .75, -.48] }, { t: .29, tw: .42, sd: -.36, ln: .32, R: [.26, -.10, .44], B: [.55, -.45, .70] }, { t: .40, tw: .74, sd: -.40, ln: .26, R: [.44, -.30, .12], B: [.80, -.45, -.40] }]
};
const ATK = { len: .72, hit: [.21, .39], free: .52 };

export class Mount {
  static load() { return loadQuad('horse'); }
  /** 馬の体と絵。題名の後に裏で読む。読めなければ、呼んだ時にもう一度読む */
  load() { return this.lp ??= loadQuad('horse').then(() => { this.has = 1; }, e => { this.lp = null; throw e; }); }
  /** 戦いの最中か（近くに気づいている敵がいる） */
  fighting() { const c = this.c; return !!c.arena || (c.foes ?? []).some(f => f.aggro && !f.dead && !f.hid && Math.hypot(f.pos.x - c.P.pos.x, f.pos.z - c.P.pos.z) < 22); }
  constructor(ctx, o = {}) {
    this.c = ctx; this.o = Object.assign({}, TUNE, o); this.pos = new V3(); this.face = 0; this.speed = 0; this.state = 'none'; this.t = 0; this.riding = false; this.stm = this.o.stm; this.hp = this.o.hp; this.bal = MOUNT_RULES.balance; this.cd = 0; this.st = quadState(); this.yv = 0; this.w = 0; this.air = false; this.atk = null; this.hit = null; this.say = ''; this.side = 1; this.tired = false;
    this.cam = { d: 0, fov: 0, h: 0, w: 0, pitch: .12, pull: 0 }; this.seat = new V3(); this.seatRot = { x: 0, z: 0 }; this.from = new V3(); this.tmpP = new Float32Array(K.length); this.a = new V3(); this.b = new V3(); this.sm = new V3(); this.B = null; this.bank = 0; this.n = new V3();
  }
  get r() { return .62; }
  get busy() { return this.state === 'mounting' || this.state === 'off'; }
  _ensure() { if (this.B) return; const R = this.c.R; this.B = new QuadBody('horse', R.scene, R); this.B.onHoof = (i, p, sp) => this._hoof(i, p, sp); this.rein = new Rein(R.scene); this.B.show(false); this.rein.m.visible = false; }
  depth(p) { const d = this.c.waterDepth; return d ? d(p) : 0; }
  /** 乗れない理由（乗れるなら空文字） */
  blocked(p = this.c.P.pos) { const c = this.c, w = c.arena ? 'boss' : c.noMount?.(p); if (w) return NO_MOUNT[w] ?? w; for (const z of c.W.noMount ?? []) if (Math.hypot(p.x - z.x, p.z - z.z) < z.r) return NO_MOUNT[z.why] ?? z.why ?? NO_MOUNT.boss; if (this.depth(p) > this.o.wetMax * .8) return NO_MOUNT.deep; return ''; }
  /** 呼ぶ・乗る・降りる。できないときは false（理由は .say） */
  toggle() {
    const c = this.c, P = c.P; this.say = ''; if (this.riding) { if (this.air || this.state !== 'ride') return false; this._off(); return true; } if (this.busy) return false; if (P.dead) return false;
    const why = this.blocked(); if (why) { this.say = why; return false; } if (this.cd > 0) { this.say = this.fallen ? NO_MOUNT.fallen : ''; return false; }
    if (this.state === 'idle' && Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z) < 3.4) { this._on(); return true; }
    if (!this.has) { this.load().then(() => { if (!P.dead && this.state === 'none' && !this.blocked()) this._call(); }).catch(() => { }); return true; } // まだ届いていない間は、届き次第現れる
    return this._call();
  }
  _call() {
    const c = this.c, P = c.P; this._ensure(); const sp = Math.hypot(P.vx || 0, P.vz || 0), f = P.face; let ok = false; // 走っていれば同じ速さで横に現れる
    for (const [s, d] of [[-1, 0], [1, 0], [-1, -.8], [1, -.8], [-1, .8], [1, .8]]) { const x = P.pos.x + Math.cos(f) * s * 1.15 + Math.sin(f) * d, z = P.pos.z - Math.sin(f) * s * 1.15 + Math.cos(f) * d, g = c.W.ground(x, z, P.pos.y + .6); this.a.copy(P.pos); c.W.move(this.a, x - P.pos.x, z - P.pos.z, .5); if (Math.abs(g - P.pos.y) < .8 && Math.hypot(this.a.x - x, this.a.z - z) < .35) { this.pos.set(x, g, z); this.g0 = g; this.side = -s; ok = true; break; } }
    if (!ok) { this.say = NO_MOUNT.steep; return false; } this.face = f; this.speed = Math.min(sp, 6.5); this.state = 'coming'; this.t = 0; this.slow = this.fighting() ? MOUNT_RULES.aggroCallSlow : 1; this.hp = this.fallen ? this.o.hp : Math.max(this.hp, this.o.hp * .5); this.fallen = false; this.bal = MOUNT_RULES.balance; this.B.first = true; this.B.show(true); this.rein.m.visible = true; this.B.dis.value = 1; this.st.act = null; this._mist(26, 1); c.A?.noise?.(.9, 260, 1300, .28, .6); c.A?.noise?.(.5, 900, 500, .16, .8, 'bandpass', .22); return true;
  }
  _mist(n, k = 1) { const F = this.c.FX, p = this.a.copy(this.pos); if (!F?.burst) return; for (const [h, m] of [[.25, 1], [.9, .8], [1.5, .5]]) { p.y = this.pos.y + h; F.burst(p, Math.round(n * m * .5), 1.1 * k, [.62, .68, .70, .20], 1.1, 1.3, { r: 1.0, g: .25, dr: 1.6, gr: 1.4 }); } p.y = this.pos.y + .2; F.burst(p, n, 2.4 * k, [.70, .76, .78, .5], .05, .8, { r: .8, up: 2.2, g: -7 }); }
  _on() { const P = this.c.P; this.state = 'mounting'; this.t = 0; this.riding = true; this.from.copy(P.pos); this.fromA = P.face; const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z; this.side = dx * Math.cos(this.face) - dz * Math.sin(this.face) >= 0 ? 1 : -1; this.fromP = Float32Array.from(P.buf ?? ZERO); this.c.vib?.(10); this.c.A?.noise?.(.18, 420, 180, .22, .8); }
  _off(force) {
    const c = this.c, P = c.P; this.state = 'off'; this.t = 0; let b = null; for (const s of [this.side, -this.side]) { const x = this.pos.x + Math.cos(this.face) * s * 1.05, z = this.pos.z - Math.sin(this.face) * s * 1.05, g = c.W.ground(x, z, this.pos.y + .6); this.a.copy(this.pos); c.W.move(this.a, x - this.pos.x, z - this.pos.z, .34); if (Math.abs(g - this.pos.y) < 1.1 && Math.hypot(this.a.x - x, this.a.z - z) < .35) { b = this.to = new V3(x, g, z); this.side = s; break; } } if (!b) this.to = this.pos.clone(); this.v0 = this.speed;
  }
  /** 跳ぶ */
  jump() { if (!this.riding || this.state !== 'ride' || this.air || this.st.act === 'stumble' || this.stm <= 0) return false; this.stm -= this.o.jumpCost; this.air = true; this.yv = this.o.jumpV + this.speed * .06; this.v0y = this.yv; this.airT = 0; this.st.act = null; this.c.A?.noise?.(.22, 500, 160, .3, .8); this.c.dust?.(this.pos, 8, .9); return true; }
  /** 騎乗攻撃。side は 'L' | 'R'。省くと視点のある側 */
  attack(side, camYaw) { if (this.state !== 'ride' || (this.atk && this.atk.t < ATK.free) || this.stm <= 0) return false; if (!side) side = wrap((camYaw ?? this.camYaw ?? this.face) - this.face) > 0 ? 'L' : 'R'; this.stm -= this.o.atkCost; this.atk = { s: side, t: 0, sw: 0 }; this.c.P.hitSet?.clear(); return true; }
  /** 騎乗中に攻撃を受けた。落ちたら 'thrown'、よろけたら 'stagger'。hp はここでは減らさない（主人公側で） */
  onHit(dm, ps, from) { if (!this.riding) return ''; const big = ps >= MOUNT_RULES.throwPoise || this.air; this.bal -= ps * (1 + this.speed / 14 * .5); this.hp -= dm * .6; this.st.side = 1; if (big || this.bal <= 0 || this.hp <= 0) { this._throw(from); return 'thrown'; } this._stumble(.65); return 'stagger'; }
  _stumble(k) { this.speed *= k; if (this.st.act !== 'stumble') { this.st.act = 'stumble'; this.st.t = 0; } this.c.shake?.(.2); this.c.vib?.(25); }
  _throw(from) {
    const c = this.c, P = c.P, v = this.speed; this.riding = false; this.atk = this.hit = null; const s = from ? -Math.sign((from.x - this.pos.x) * Math.cos(this.face) - (from.z - this.pos.z) * Math.sin(this.face)) || 1 : 1; const x = Math.cos(this.face) * s, z = -Math.sin(this.face) * s; P.pos.copy(this.pos); c.W.move(P.pos, x * 1.1, z * 1.1, .34); P.pos.y = Math.max(this.pos.y, c.W.ground(P.pos.x, P.pos.z, this.pos.y + .6)); P.kb = Math.atan2(x + Math.sin(this.face) * v * .12, z + Math.cos(this.face) * v * .12); P.face = P.kb + PI; this._loose(); P.play?.(c.M?.down ? 'down' : 'hurt', .06); c.shake?.(.6); c.vib?.(60); c.A?.slam?.(.5); this.st.act = 'stumble'; this.st.t = 0; this.fallen = this.hp <= 0; this.state = 'leaving'; this.t = 0; this.cd = this.fallen ? this.o.callAgain : 4;
  }
  _loose() { const b = this.c.P.body; if (b?.root) { b.root.rotation.order = 'XYZ'; b.root.rotation.x = b.root.rotation.z = 0; } }
  /** 消す（休む・死ぬ・場所を移るとき） */
  dismiss(now) { if (this.riding) { this.riding = false; this._loose(); } this.atk = this.hit = null; if (this.state === 'none') return; if (now) { this.state = 'none'; this.B.show(false); this.rein.m.visible = false; } else if (this.state !== 'leaving') { this.state = 'leaving'; this.t = 0; this._mist(20, .8); } }
  _hoof(i, p, sp) { const c = this.c; if (this.state === 'coming' && this.t < .1) return; const d = this.depth(p), w = d > .02, L = cl(.35 + sp * .07, .3, 1.2); c.A?.step?.(w, L); if (w) { c.splash?.(p, 4 + sp * .8 | 0, .8 + sp * .09); } else if (sp > 5) c.dust?.(p, 2, .45 + sp * .03); if (sp > 8 && this.riding) c.shake?.(.035); }

  update(dt, inp) {
    const c = this.c, o = this.o, W = c.W, st = this.st; if (this.cd > 0) this.cd -= dt; const cw = this.riding ? 1 : 0, C = this.cam; C.w += (cw - C.w) * dmp(5, dt); const sk = cl((this.speed - 8) / 6, 0, 1); C.d = lerp(C.d, lerp(1.55, 2.5, sk), dmp(2.5, dt)); C.fov = lerp(C.fov, lerp(2, 11, sk), dmp(2.5, dt)); C.h = lerp(C.h, .78 - sk * .10, dmp(4, dt)); C.pull = .5 + sk; this.stm = Math.min(o.stm, this.stm + ((this.riding && this.speed > 9.8) || this.atk ? 0 : o.regen) * dt); if (this.stm < 0) this.tired = true; if (this.stm > o.tired) this.tired = false; this.bal = Math.min(MOUNT_RULES.balance, this.bal + MOUNT_RULES.balanceRegen * dt); if (this.state === 'none') return;
    this.t += dt; const S = this.state; let mx = 0, my = 0, run = false; if (this.riding && inp && S !== 'off') { mx = inp.mx || 0; my = inp.my || 0; run = !!inp.run; this.camYaw = inp.camYaw ?? this.camYaw; }
    if (S === 'coming') { const u = this.t / (o.mistT * this.slow); this.B.dis.value = cl(1 - u * 1.15, 0, 1); if (u >= .62) { if (!c.P.dead && Math.hypot(c.P.pos.x - this.pos.x, c.P.pos.z - this.pos.z) < 3.4 && !(c.P.c && c.P.c.mv && c.P.t < .3)) this._on(); else if (u > 1) { this.state = 'idle'; this.t = 0; } } const P = c.P; if (this.state === 'coming') { this.speed = lerp(this.speed, Math.min(6.5, Math.hypot(P.vx || 0, P.vz || 0)), dmp(8, dt)); this.face = wrap(this.face + cl(wrap(P.face - this.face), -3 * dt, 3 * dt)); } }
    else if (this.B.dis.value > 0 && S !== 'leaving') this.B.dis.value = Math.max(0, this.B.dis.value - dt * 2.4);
    if (S === 'leaving') { const u = this.t / o.leaveT; this.B.dis.value = cl(u * 1.1 - .1, 0, 1); this.speed *= Math.exp(-1.6 * dt); if (Math.random() < .5) this._mist(2, .5); if (u >= 1) { this.state = 'none'; this.B.show(false); this.rein.m.visible = false; return; } }
    if (S === 'idle') { this.speed *= Math.exp(-5 * dt); const P = c.P, d = Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z); st.lookY = d < 12 ? cl(wrap(Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z) - this.face), -.9, .9) * (Math.sin(this.t * .4) > -.3 ? 1 : 0) : 0; st.lookP = Math.sin(this.t * .23) > .5 ? .55 : 0; if (d > 34 || this.depth(this.pos) > o.wetGone || this.blocked(this.pos)) this.dismiss(); if (this.t > 5 && !st.act && Math.random() < dt * .10) { st.act = 'shake'; st.t = 0; } } else { st.lookY = S === 'ride' ? this.lead ?? 0 : 0; st.lookP = this.alert && this.alert.t < 1.6 ? -.22 : this.tired ? .22 : this.balk ? -.25 : 0; }
    if (S === 'mounting') { this.speed *= Math.exp(-(Math.hypot(mx, my) > .3 ? .5 : 4) * dt); if (this.t >= o.mountT) { this.state = 'ride'; this.t = 0; const calm = this.speed < .6 && !this.fighting() && Math.hypot(mx, my) < .15; if (calm && this.newCall !== false) { st.act = 'rear'; st.t = 0; c.A?.growl?.(2.6, .22); } this.newCall = false; } }
    if (S === 'off') { this.speed *= Math.exp(-7 * dt); if (this.t >= o.offT) { const P = c.P; this.riding = false; this.state = 'idle'; this.t = 0; P.pos.copy(this.to); P.face = this.face; P.sp = this.v0 * .3; this._loose(); if (P.buf) { P.buf.set(P.st ?? P.buf); P.bl = .2; } this.newCall = true; } }
    this._breath(dt); if (S === 'ride') this._sense(dt); if (S === 'ride') this._drive(dt, mx, my, run); else if (!this.air) this._move(dt, 0);
    if (this.air) this._fly(dt);
    if (this.riding && this.state === 'ride') { const w = this.blocked(this.pos); if (w && w !== NO_MOUNT.deep) { this.say = w; this._off(); } else if (this.depth(this.pos) > o.wetGone) { this.say = NO_MOUNT.deep; this._throw(); } }
    if (this.atk) { const A = this.atk; A.t += dt; this.hit = A.t >= ATK.hit[0] && A.t <= ATK.hit[1] ? { side: A.s, dmgK: MOUNT_RULES.dmgK * (1 + cl(this.speed / 14, 0, 1) * .25), poiseK: MOUNT_RULES.poiseK, crit: false } : null; if (!A.sw && A.t > ATK.hit[0] - .05) { A.sw = 1; c.A?.swing?.(1.05, .8); } if (A.t >= ATK.len) { this.atk = null; this.hit = null; } }
    // 体
    if (st.act) { st.t += dt; const L = ACT[st.act]; if (st.act === 'rear' && Math.hypot(mx, my) > .3 && st.t > .35 && st.t < L * .56) st.t = L * .56; if (st.act === 'rear' && st.t > L * .56) st.t += dt * .5; if (st.t >= L) st.act = null; }
    st.dt = dt; st.T = c.T ?? (this.T = (this.T ?? 0) + dt); st.air = this.air ? 1 : 0; st.vy = this.yv; st.rider = this.riding ? 1 : 0; st.stir = this.stirA ?? 0; this.B.uf.value *= Math.exp(-14 * dt); this.B.apply(st, this.pos, this.face, this.gf ??= (x, z, y) => W.ground(x, z, y)); this._seat(dt); this.rein.set(this, dt);
  }
  /** 馬は人より先に気づく：待ち伏せも含め、近い敵の方へ耳と首を向けて鼻を鳴らす。alert = { foe, t, d } */
  _sense(dt) {
    const c = this.c, p = this.pos; this.sT = (this.sT ?? 0) - dt; if (this.alert && (this.alert.t += dt) > 2.2) this.alert = null; if (this.sT > 0) return; this.sT = .4; this.known ??= new WeakSet(); let b = null, bd = 21; for (const f of c.foes ?? []) { if (f.dead || f.aggro || this.known.has(f)) continue; const d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z); if (d < bd && Math.abs(f.pos.y - p.y) < 7) { bd = d; b = f; } }
    if (b) { this.known.add(b); this.alert = { foe: b, t: 0, d: bd }; c.A?.noise?.(.22, 700, 260, .34, .7); c.A?.noise?.(.16, 1500, 600, .16, .8, 'bandpass', .10); c.vib?.(8); }
  }
  /** 息：走ったあとと疲れたときは、鼻先に白く出る */
  _breath(dt) { const c = this.c, e = cl((this.speed - 7) / 7, 0, 1) + (1 - this.stm / this.o.stm) * .9; this.bT = (this.bT ?? 0) + dt * (.45 + e * 1.3); if (this.bT < 1) return; this.bT = 0; if (e < .25 || !c.FX?.burst) return; const n = this.a; this.B.at('head', n.set(0, 1.60, 1.50), n); c.FX.burst(n, 3 + e * 4 | 0, .7 + e, [.74, .78, .80, .10 + .08 * e], .16, .7, { g: .25, gr: .5, dr: 2.2 }); if (this.speed < 3) c.A?.noise?.(.30, 420, 180, .10 + .08 * e, .8); }
  _drive(dt, mx, my, run) {
    const c = this.c, o = this.o, m = Math.min(1, Math.hypot(mx, my)), st = this.st, v = this.speed; let want = 0, a = this.face; if (m > .12) { a = (this.camYaw ?? this.face) + Math.atan2(-mx, my); want = m < .55 ? lerp(1.2, o.walk, (m - .12) / .43) : m < .86 ? lerp(o.walk + 1.2, o.trot, (m - .55) / .31) : o.canter; } const d = wrap(a - this.face), ad = Math.abs(d); this.running = run && m > .5 && !this.tired && this.stm > 0; if (this.running) want = o.sprint; if (this.tired) want = Math.min(want, o.canter * .85);
    if (st.act === 'stumble' || st.act === 'rear') want = Math.min(want, st.act === 'rear' ? 0 : 3);
    // 急な切り返しは速さを落としてから曲がる
    if (ad > 2.0 && v > 4) want = Math.min(want, 2.6); else if (ad > .9) want = Math.min(want, lerp(want, 5, (ad - .9) / 1.1)); const f = this.face, fx = Math.sin(f), fz = Math.cos(f), n = c.W.normal(this.pos.x, this.pos.z, this.n), gr = -(n.x * fx + n.z * fz) / Math.max(.2, n.y); this.grade = gr;
    if (gr > .25) want *= cl(1 - (gr - .25) * 1.15, 0, 1); if (gr > o.upMax && v > 2.5) this._stumble(.3); if (gr < -.45) want = Math.min(want, lerp(o.canter, 4, cl((-gr - .45) / .5, 0, 1)));
    const ah = this.a.set(this.pos.x + fx * 1.7, this.pos.y, this.pos.z + fz * 1.7), w0 = this.depth(this.pos); ah.y = c.W.ground(ah.x, ah.z, this.pos.y + .9); const w1 = this.depth(ah); if (w0 > o.wetSlow) want = Math.min(want, lerp(o.sprint * .8, 3.2, cl((w0 - o.wetSlow) / .8, 0, 1))); let stop = 1; if (w1 > o.wetMax && w1 > w0 && ad < 1.2) { stop = 0; this.balk = '深み'; } else if (!this.air && this.pos.y - ah.y > o.dropMax && ad < 1.2) { ah.set(this.pos.x + fx * 2.6, 0, this.pos.z + fz * 2.6); if (this.pos.y - c.W.ground(ah.x, ah.z, this.pos.y + .9) > o.dropMax) { stop = 0; this.balk = '崖'; } } if (stop) this.balk = ''; else want = 0;
    if (this.air) want = v; const ac = want > v ? o.acc * (1 - v / 19) : m < .12 || !stop ? o.brake * (stop ? .75 : 1.9) : o.dec; { // 重さ：力は一瞬で出ず、溜めてから押す（約0.1秒）。止まりぎわは柔らかく抜く
      const aw = cl((want - v) * (want > v ? 7 : 6.5), -ac, ac); this.ac = this.air ? 0 : (this.ac ?? 0) + (aw - (this.ac ?? 0)) * dmp(aw * (this.ac ?? 0) < 0 ? 18 : 11, dt); this.speed = Math.max(0, v + this.ac * dt); if (want === 0 && this.speed < .12) this.speed = 0; } if (this.running && v > o.canter * .9) this.stm -= o.sprintCost * dt;
    const R = o.r0 + o.rk * v * v, wm = Math.min(o.turn0, Math.max(v, 1.6) / R) * (this.air ? .25 : 1), tw = cl(d * 4.2, -wm, wm); this.w += (tw - this.w) * dmp(v > 6 ? 6.5 : 9, dt); this.face = wrap(this.face + this.w * dt); if (st.act === 'rear') { this.w = 0; }
    this.lead = cl(d * .55, -.75, .75); { const A = this.alert; if (A && v < 7.5) { const q = wrap(Math.atan2(A.foe.pos.x - this.pos.x, A.foe.pos.z - this.pos.z) - this.face), k = ss(0, .25, A.t) * (1 - ss(1.5, 2.2, A.t)); this.lead = lerp(this.lead, cl(q, -1, 1), k); } if (v < .3 && m < .12) { this.still = (this.still ?? 0) + dt; if (this.still > 7 && !st.act) { this.still = 0; st.act = 'shake'; st.t = 0; } } else this.still = 0; } this._move(dt, this.speed);
  }
  _move(dt, sp) {
    const W = this.c.W, p = this.pos, fx = Math.sin(this.face), fz = Math.cos(this.face); sp = this.speed; const dx = fx * sp * dt, dz = fz * sp * dt, x0 = p.x, z0 = p.z; if (sp > .02) { const q = this.a.set(p.x + fx * .85, p.y, p.z + fz * .85), qx = q.x, qz = q.z; q.y = Math.max(p.y, this.air ? p.y : W.ground(qx, qz, p.y + .7)); W.move(q, dx, dz, .42); const k = cl(((q.x - qx) * fx + (q.z - qz) * fz) / (sp * dt), 0, 1), sx = (q.x - qx) - fx * sp * dt * k, sz = (q.z - qz) - fz * sp * dt * k; W.move(p, dx * k + sx * .8, dz * k + sz * .8, this.r); const got = ((p.x - x0) * fx + (p.z - z0) * fz) / dt; if (got < sp * .55) { if (sp > 8.5 && !this.air && this.state === 'ride') { this._stumble(.25); this.c.A?.slam?.(.25); } else this.speed = lerp(sp, Math.max(0, got), dmp(14, dt)); } }
    if (this.air) return; const g = W.ground(p.x, p.z, p.y); if (p.y - g > .55) { this.air = true; this.yv = Math.min(0, -this.speed * Math.max(0, -(this.grade || 0)) * .3); this.v0y = 4; this.airT = .3; } else { const m = sp * dt * 1.1 + .004; p.y += cl(g - (this.g0 ?? g), -m, m); p.y += (g - p.y) * dmp(16, dt); } this.g0 = g;
  }
  _fly(dt) {
    const c = this.c, p = this.pos, st = this.st; this.airT += dt; this.yv -= this.o.g * dt; p.y += this.yv * dt; const g = c.W.ground(p.x, p.z, p.y + .3), h = Math.max(0, p.y - g), tl = (this.yv + Math.sqrt(Math.max(0, this.yv * this.yv + 2 * this.o.g * h))) / this.o.g; st.ju = this.airT / (this.airT + tl + .001); st.ju = cl(st.ju, 0, .98);
    this.g0 = g; if (p.y <= g && this.yv <= 0) { const v = -this.yv; p.y = g; this.air = false; this.yv = 0; const w = this.depth(p) > .05; w ? c.splash?.(p, 26, 1.8) : c.dust?.(p, 14, 1.2); c.shake?.(cl(v * .03, .08, .5)); c.vib?.(18); c.A?.step?.(w, 1.4); if (v > 15) { if (this.riding) this._throw(); } else if (v > 10.5) this._stumble(.45); else { st.act = 'land'; st.t = 0; } }
  }
  // ---- 乗り手 ----
  _sway(dt) { const s = this.sw ??= { x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, pv: 0, ps: 0, py: null }, af = cl((this.speed - s.pv) / dt, -18, 18), al = cl(this.w * this.speed, -14, 14); s.pv = this.speed; const sy = this.sm.y, vy = s.py === null ? 0 : (sy - s.py) / dt, ay = cl((vy - (s.ps || 0)) / dt, -30, 30); s.py = sy; s.ps = vy; const n = 2, h = dt / n; for (let i = 0; i < n; i++) { s.vz += (-af * .55 - s.z * 95 - s.vz * 11) * h; s.vx += (al * .40 - s.x * 90 - s.vx * 11) * h; s.vy += (-ay * .22 - s.y * 160 - s.vy * 15) * h; s.z += s.vz * h; s.x += s.vx * h; s.y += s.vy * h; } }
  _seat(dt) {
    const B = this.B, i = B.info, th = B.b.thorax, a = this.a; B.at('thorax', a.set(0, i.seat[1] + .040, i.seat[2]), this.sm); const e = th.matrixWorld.elements, px = Math.asin(cl(-e[9] / B.scale, -1, 1)); // 馬の前後の傾き
    const rz = Math.atan2(e[1], e[5]); this.hp2 = px; this._sway(dt); this.seatRot.x = px * (this.st.act === 'rear' ? .55 : .35); this.seatRot.z = rz * .55; const E = this.E ??= new THREE.Euler(), q = this.q ??= new Q(); q.setFromEuler(E.set(this.seatRot.x, this.face, this.seatRot.z, 'YXZ')); this.seatQ = q; this.seat.copy(this.sm).sub(a.set(0, 1, 0).applyQuaternion(q)); this.stirA = (this.stirA ?? 0) + ((B.on * (B.g > 1.5 ? .10 : 0) - px * .5) - (this.stirA ?? 0)) * dmp(8, dt);
  }
  /** 手綱を持つ手・鐙の足・揺れを受ける腰。out は char.js の K の並び */
  riderPose(out) {
    const B = this.B, i = B.info, o = this.o, ph = B.ph, on = B.on, g = B.g, run = ss(1.2, 2.2, g) * on, gal = ss(2.1, 3, g) * on, trot = cl(1 - Math.abs(g - 1), 0, 1) * on, wk = cl(1 - g, 0, 1) * on, C = (o, n = 1) => Math.cos(TAU * n * (ph - o)), rear = this.st.act === 'rear' ? ss(.05, .3, this.st.t / 1.75) * (1 - ss(.6, .95, this.st.t / 1.75)) : 0, st = this.st, ld = st.act === 'land' ? Math.sin(cl(st.t / .35, 0, 1) * PI) : 0, sb = st.act === 'stumble' ? Math.sin(cl(st.t / .6, 0, 1) * PI) : 0, ju = this.air ? 1 : 0; this.ja = lerp(this.ja ?? 0, ju, .2);
    out.set(REST); out[1] = trot * (.040 + .042 * C(.20)) + run * (.028 - .012 * C(.63)) + gal * .085 + this.ja * .10 - ld * .05; out[2] = -trot * .01 - gal * .13 - run * .02 - this.ja * .05; out[IX.ln] = .06 + wk * .02 * C(.1, 2) + trot * (.16 + .05 * C(.2)) + run * (.17 + .07 * C(.40)) + gal * .56 + this.ja * .26 + rear * .62 + ld * .2 + sb * .35; { const s = this.sw; if (s) { out[IX.ln] += cl(s.z * 3.2, -.34, .30); out[1] += cl(s.y, -.05, .05); out[2] += cl(s.z * .35, -.05, .05); this.swx = cl(s.x * 2.4 - this.w * this.speed * .018, -.26, .26); } } out[IX.tw] = Math.sin(TAU * ph) * .035 * wk; out[IX.yaw] = Math.sin(TAU * (ph + .1)) * .04 * wk; out[IX.sd] = Math.sin(TAU * (ph + .1)) * .035 * wk + (this.swx ?? 0); out[IX.hp] = -out[IX.ln] * .55; out[IX.hh] = cl(this.w * .22, -.4, .4); this.bank = out[IX.sd];
    // 手綱の手は頭の動きに合わせて前後する
    const mv = wk * .035 * C(.18, 2) + run * .05 * C(.36); out[IX.Ly] += gal * .02 + rear * .10; out[IX.Lz] += mv + gal * .09 + rear * .08; out[IX.Lx] -= .0; out[IX.Rz] += gal * .05 + run * .02; out[IX.Ry] += .02 * C(.2, trot > .5 ? 1 : 2) * on;
    // 鐙
    const inv = this.q2 ??= new Q(); inv.copy(this.seatQ).invert(); for (const s of ['L', 'R']) { const a = this.b.set((s === 'L' ? 1 : -1) * .270, i.stirY, .12); B.at('stir' + s, a, a).sub(this.seat).applyQuaternion(inv); const k = s.toLowerCase(); out[IX[k + 'x']] = a.x; out[IX[k + 'y']] = a.y + .005; out[IX[k + 'z']] = a.z - .095; out[IX[k + 'p']] = -.16 + gal * .10; }
    const A = this.atk; if (A) { const F = SW[A.s]; let k0 = null, k1 = F[0], t0 = 0; for (const f of F) { if (A.t <= f.t) { k1 = f; break; } k0 = f; t0 = f.t; k1 = null; } const G = (n, j) => (k, d) => k ? (j === undefined ? k[n] : k[n][j]) : d, put = (ix, n, j) => { const b = out[ix], q = G(n, j), add = j === undefined ? b * .35 : 0; if (k1) { const u = (A.t - t0) / (k1.t - t0), e = k1 === F[0] ? 1 - (1 - u) ** 2 : u; out[ix] = lerp(k0 ? q(k0) + add : b, q(k1) + add, e); } else { const u = ss(F[2].t + .05, ATK.len, A.t); out[ix] = lerp(q(F[2]) + add, b, u); } }; put(IX.tw, 'tw'); put(IX.sd, 'sd'); put(IX.ln, 'ln'); for (let j = 0; j < 3; j++) { put(IX.Rx + j, 'R', j); put(IX.Bx + j, 'B', j); } out[IX.hh] += (A.s === 'R' ? -.35 : .45) * Math.sin(cl(A.t / ATK.len, 0, 1) * PI); }
    if (this.state === 'mounting' || this.state === 'off') { const up = this.state === 'mounting', u = up ? this.t / o.mountT : 1 - this.t / o.offT, F = up ? this.fromP : ZERO, w = ss(.05, .85, u), sd = this.side, b = Math.sin(cl(u, 0, 1) * PI); for (let j = 0; j < out.length; j++) out[j] = lerp(F[j], out[j], w); // 外側の足が鞍を越える
      const far = sd > 0 ? 'r' : 'l', nr = sd > 0 ? 'l' : 'r'; out[IX[far + 'y']] += b * .55; out[IX[far + 'z']] -= b * .42; out[IX[far + 'x']] += sd * b * .10; out[IX[nr + 'y']] += b * .10; out[IX.ln] += b * .45; out[IX.sd] += sd * b * .18; out[1] -= Math.sin(cl(u / .3, 0, 1) * PI) * .16; out[IX.Lx] += (sd > 0 ? 0 : .1) * b; out[IX.Lz] += .10 * b; }
    return out;
  }
  /** 主人公の体を鞍に置く。P.anim の代わりに毎フレーム呼ぶ（update の後） */
  applyRider(P = this.c.P) {
    const b = P.body, r = b.root, p = this.sp ??= new V3(); this.riderPose(this.tmpP); if (P.buf) P.buf.set(this.tmpP); let f = this.face, w = 1; p.copy(this.seat); if (this.state === 'mounting') { const u = cl(this.t / this.o.mountT, 0, 1); w = ss(.16, 1, u); p.lerpVectors(this.from, this.seat, w); p.y = lerp(this.from.y, this.seat.y, ss(.12, .8, u)) + Math.sin(u * PI) * .12; f = this.fromA + wrap(this.face - this.fromA) * ss(0, .7, u); } else if (this.state === 'off') { const u = cl(this.t / this.o.offT, 0, 1); w = 1 - ss(0, .9, u); p.lerpVectors(this.to, this.seat, w); p.y = lerp(this.to.y, this.seat.y, 1 - ss(.25, 1, u)) + Math.sin(u * PI) * .16; }
    r.rotation.order = 'YXZ'; r.rotation.x = this.seatRot.x * w; r.rotation.z = this.seatRot.z * w; b.apply(this.tmpP, p, f, null); this.rein.hand(b.b.handL.matrixWorld); P.pos.copy(this.pos); P.face = this.face; P.vx = 0; P.vz = this.speed; P.w = 0;
  }
  /** 敵とぶつかる：押し分けるだけで傷は与えず、馬が失速する */
  collide(list) { if (this.state === 'none' || this.state === 'leaving') return; for (const f of list) { if (f.dead || f.hid) continue; const dx = f.pos.x - this.pos.x, dz = f.pos.z - this.pos.z, s = Math.sin(this.face), c = Math.cos(this.face), al = cl(dx * s + dz * c, -.75, .85), ex = dx - s * al, ez = dz - c * al, d = Math.hypot(ex, ez), m = f.r + .40; if (d < m && d > .01) { const k = (m - d) / d, big = f.r > .6 ? 0 : .7; this.c.W.move(f.pos, ex * k * big, ez * k * big, f.r); this.c.W.move(this.pos, -ex * k * (1 - big), -ez * k * (1 - big), this.r); if (al > .3) this.speed *= big ? .94 : .80; } } }
  dispose() { this.B?.dispose(); this.rein?.dispose(); }
}
// 手綱：轡から左手（無人なら前橋）まで垂れる二本の革
class Rein {
  constructor(scene) { this.scene = scene; const n = this.n = 10, g = this.g = new THREE.BufferGeometry(), I = []; this.p = new Float32Array(n * 2 * 2 * 3); g.setAttribute('position', this.at = new THREE.BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.p.length).fill(.577), 3)); for (let s = 0; s < 2; s++) for (let i = 0; i < n - 1; i++) { const a = (s * n + i) * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(I); this.m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: .6, side: 2 })); this.m.frustumCulled = false; this.m.castShadow = true; scene.add(this.m); this.a = new V3(); this.b = new V3(); this.c = new V3(); this.e = new V3(); this.h = new V3(); this.held = false; this.M = null; }
  hand(m) { this.h.set(0, -.07, .01).applyMatrix4(m); this.held = true; if (this.M) this.draw(); }
  set(M) { this.M = M; if (!M.riding) this.held = false; if (!this.held) M.B.at('thorax', this.h.set(0, 1.71, .285), this.h); this.draw(); }
  draw() { const B = this.M.B, bit = B.info.bit, k = this.held ? .10 : .20; for (let s = 0; s < 2; s++) { const sg = s ? -1 : 1; B.at('head', this.a.set(sg * (bit[0] + .012), bit[1], bit[2]), this.a); B.at('neck1', this.c.set(sg * .185, 1.60, .74), this.c); B.at('thorax', this.e.set(sg * .10, 1.86, .44), this.e); for (let i = 0; i < this.n; i++) { const u = i / (this.n - 1), q = 1 - u, y = -k * 4 * u * q * .3, A = q * q * q, Bz = 3 * q * q * u, Cz = 3 * q * u * u, Dz = u * u * u, o = ((s * this.n + i) * 2) * 3; const x = A * this.a.x + Bz * this.c.x + Cz * this.e.x + Dz * this.h.x, yy = A * this.a.y + Bz * this.c.y + Cz * this.e.y + Dz * this.h.y + y, z = A * this.a.z + Bz * this.c.z + Cz * this.e.z + Dz * this.h.z; this.p[o] = this.p[o + 3] = x; this.p[o + 1] = yy + .010; this.p[o + 4] = yy - .010; this.p[o + 2] = this.p[o + 5] = z; } } this.at.needsUpdate = true; }
  dispose() { this.scene.remove(this.m); this.g.dispose(); this.m.material.dispose(); }
}
