// 図鑑の獣。foes.js と同じ口：register(ctx) → FOES[種類].make(ctx,def) / ai(f,dt,ctx)、update(dt,ctx)、clear()
// 骨組みの解き方は rigs/*.js、動きは moves_creatures.js。ここは頭（間合い・選び方・暮らし）と、体ごとの当たり
import { kamae9 } from './hajimeyasu.js'; import { tameT } from './anim/tamema.js'; import { tsugi, tsugiKime } from './tsugi.js';
import { tomaru, sumi } from './todoku.js';
import { nawa, ou, sagasu, ikiV, yurusu } from './oikake.js';
import { THREE } from './engine.js';
import { Rig, loadRig, hasRig, evalClip, cl, ss, dmp } from './rigs/core.js';
import { CrabBody, RollerBody, SpiderBody, BellBody } from './rigs/crab.js';
import { LimbBody } from './rigs/limbs.js';
import { ChainBody } from './rigs/chain.js';
import { WingBody } from './rigs/wings.js';
import { SoftBody } from './rigs/soft.js';
import { FlockBody } from './rigs/flock.js';
import { RiderBody, loadMount } from './rigs/rider.js';
import { addProjectile, okuriashi } from './foes.js'; import { uteru } from './yasashisa.js';
import { nearR, viewK } from './mure.js';
import { intoView } from './rule.js';
import { STC, MC, CC } from './moves_creatures.js';
import { install as jobs } from './creatures_jobs.js';
import { install as beasts } from './creatures_beasts.js';
import { NOMI, nomu } from './nomi.js'; import { install as ura } from './ura.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), PI = Math.PI;
const NEED = new Set(); let C = null; const live = new Set();
export const FOES = {};
/** 種類を一つ登録する。素材の無い種類は make が投げる（黙って別の姿にしない） */
function def(k, o) { const a = o.asset === undefined ? 'c_' + k : o.asset; if (a) NEED.add(a); FOES[k] = { make: (ctx, d) => { if (a && !hasRig(a)) throw Error(`獣の素材 ${a} が読めていない`); return o.make(ctx, d); }, ai: o.ai, state: 'candidate', ready: () => (a ? [a, ...(o.more ?? [])] : o.more ?? []).every(hasRig) && (!o.mount || mounted), load: () => Promise.all([...(a ? [a] : []), ...(o.more ?? [])].map(loadRig).concat(o.mount ? loadMount().then(() => { mounted = true; }) : [])) }; for (const m of o.more ?? []) NEED.add(m); }
let mounted = false;
/** 既定では素材を読まない（一種あたり約2.3MB）。要る種類だけ FOES[k].load()。all を渡すと全部読む（撮影と検査用） */
export async function register(ctx, o = {}) { ctx.waza9 = CC;
  C = ctx; patchStrike(ctx.Actor); if (!o.all) return; const ks = o.all === true || o.all === 1 ? Object.keys(FOES) : o.all; const r = await Promise.allSettled(ks.map(k => FOES[k].load())); r.forEach((x, i) => x.status === 'rejected' && console.warn('獣', ks[i], x.reason.message));
}
/** 大きい体・長い体は、球の集まりで当たりを取る（f.parts=[{p,r}]）。無い相手は今までどおり */
function patchStrike(A) {
  const P = A.prototype; if (P.strike.parts) return; const old = P.strike; const T = v();
  P.strike = function (list, on) {
    const a = this.pa, e = this.pb, g = this.body.grip, t = this.body.tip, big = on && a ? list.filter(o => o.parts && !o.dead && !this.hitSet.has(o)) : null;
    if (big?.length) for (const o of big) { const rr = this.c?.rad ?? .13; let h = null; for (let s = 1; s <= 4 && !h; s++) for (let i = 0; i <= 6 && !h; i++) { const u = i / 6, f = s / 4; T.set((a.x + (g.x - a.x) * f) * (1 - u) + (e.x + (t.x - e.x) * f) * u, (a.y + (g.y - a.y) * f) * (1 - u) + (e.y + (t.y - e.y) * f) * u, (a.z + (g.z - a.z) * f) * (1 - u) + (e.z + (t.z - e.z) * f) * u); for (const q of o.parts) if (!q.off && T.distanceToSquared(q.p) < (q.r + rr) ** 2) { h = T.clone(); o.hitPart = q; break; } } if (h && (!this.tooru || this.tooru(o, h))) { this.hitSet.add(o); on(o, h); } }
    return old.call(this, big?.length ? list.filter(o => !o.parts) : list.filter(o => !o.parts), on);
  }; P.strike.parts = 1;
}
const gy = (x, z, y = 1e4) => C.W.ground(x, z, y), FACE = f => v(Math.sin(f.face), 0, Math.cos(f.face));

// ---------- 生まれる ----------
export function spawn(ctx, d, o) {
  const { Actor, R, rnd } = ctx, lv = ctx.level?.(d.site) ?? 1, sc = o.sc * (d.sc ?? 1) * (o.boss || o.exact ? 1 : rnd(.94, 1.06)), k = o.kind;
  const f = new Actor({ x: d.x, z: d.z, sc, st: STC[k], face: d.a ?? rnd(-3, 3), ph0: rnd(0, 6), br: o.br ?? 1.6, kind: k, r: o.r * sc, h: o.h * sc, metal: o.metal }); if (d.y !== undefined) f.pos.y = d.y;
  f.body = o.body(R.scene, sc, o.boss ? 1 : rnd(.86, 1.12)); f.max = f.hp = Math.round(o.hp * lv * (o.boss ? .85 : 1)); f.pz = f.poise = o.pz * (o.boss ? 1 : 1 + (lv - 1) * .3); f.echo = Math.round(o.echo * lv ** 1.6); f.dmg = 1 + (lv - 1) * .7; f.cd = rnd(.4, 1.2); f.or = rnd() < .5 ? 1 : -1; f.def = d; f.sc0 = o.sc; f.fl = {}; f.fln = 0; f.view = o.view ?? 15; f.tough = o.tough; f.cn = ''; f.tr = o.tr ?? 3; f.leash = nawa({}, d.site?.yose?.leash < 20 ? d.site.yose.leash : o.leash ?? 36); f.wade = o.wade ?? .7; f.life = rnd(3, 9); f.lookT = 0; f.comb = []; f.swims = o.swims;
  if (o.boss) { f.boss = true; f.name = o.name; f.sleep = 1; f.phase = 1; } if (d.path) f.path = d.path.map(p => [(d.site?.x ?? 0) + p[0], (d.site?.z ?? 0) + p[1]]);
  f.clips = { hurt: 'hurt', stag: 'stag', die: 'die' }; const M = MC[k], pl0 = f.play.bind(f), pl = (q, b) => { pl0(q, b); f.cn = Object.keys(M).find(n => M[n] === q) ?? ''; };
  f.play = (c, b) => { if (c === 's_die' || c === 'b_die' || c === 'die') { f.comb = []; return pl(M.die, b); } if (c === 'b_stag') { f.open = 1; f.comb = []; return pl(M.stag, b); } if (c === 's_hurt') { if (f.c?.open) return ctx.P.cn === 'crit' ? (f.open = 0, pl(M.hurt, b)) : undefined; if (f.poise >= f.pz) { f.open = 1; f.comb = []; ctx.A.clang?.(.7); return pl(M.stag, b); } if (f.tough || ++f.fln > 2) return; return pl(M.hurt, b); } if (c === 's_wall') return pl(M.hurt, b); const q = typeof c === 'string' ? M[c] : c; if (!q) throw Error(`${k} に技 ${c} が無い`); if (q.leg && f.body.pickLeg) { f.body.kl = f.body.legs.findIndex(l => l.home.z > .8 && (l.home.x > 0) === (f.or > 0)); f.or *= -1; } pl(q, b); f.cn = typeof c === 'string' ? c : Object.keys(M).find(n => M[n] === q) ?? '技'; };
  // ばねは速さの角を丸める代わりに d/k 秒だけ遅れる。その分だけ先の姿勢を渡し、刃が目に見えて届く時と判定を合わせる
  f.lead = f.body.sp ? f.body.sp.d / f.body.sp.k : 0;
  // 動きの一コマ：技 → 構え → 体へ。歩きは体の側が足場から作る
  f.anim = dt => { if (f.act !== (f.c?.act ?? null)) { f.act = f.c?.act ?? null; f.at = 0; } else f.at = (f.at ?? 0) + dt; if (f.c) { f.t += f.yw9 ? kamae9(f, dt) : dt; evalClip(f.c, tameT(f.c, f.t + f.lead), f.from, f.buf); if (!f.c.hold && f.t >= f.c.len) { if (f.c.spin && f.body.lang?.I.roll !== undefined) { const i = f.body.lang.I.roll; f.buf[i] = 0; f.body.sp.x[i] -= 4 * PI; } f.from.set(f.buf); f.c = null; f.cn = ''; f.bl = .16; } } if (!f.c) { const g = f.bl > 0 ? dmp(12, dt) : dmp(18, dt); f.bl -= dt; f.tmp.set(f.st); f.mood?.(f.tmp, dt); for (let i = 0; i < f.buf.length; i++) f.buf[i] += (f.tmp[i] - f.buf[i]) * g; } const c = f.c, seg = c?.hit2 && f.t > (c.hit[1] + c.hit2[0]) / 2 ? c.seg2 ?? c.seg : c?.seg; f.body.apply(f.buf, f.pos, f.face, (x, z, y) => C.W.ground(x, z, y), dt, { busy: !!f.c, br: f.br, seg, look: f.lookY ?? 0, fly: f.fly, f }); if (f.sg !== seg) { f.sg = seg; f.pa?.copy(f.body.grip); f.pb?.copy(f.body.tip); } f.hold?.(dt); };
  const st = ctx.steps?.(o.step ?? .5, 1); if (f.body.steps) f.body.steps.on = q => { const di = Math.hypot(q.w.x - ctx.P.pos.x, q.w.z - ctx.P.pos.z); if (di > 26) return; f.sl = ctx.T - (f.slT ?? -9) > .07; if (f.sl) { f.slT = ctx.T; st?.call({ pos: q.w, sc }, 1); if (o.quake && di < 16) ctx.shake(o.quake * (1 - di / 16)); } };
  f.dispose = () => { live.delete(f); o.dispose?.(f); }; live.add(f); f.anim(1 / 60); return f;
}
// ---------- 技の進行 ----------
function run(f, dt, ctx) {
  const { P, inW, wrap, angTo, near, A } = ctx, c = f.c, d = near(f, P), sd = c.side ? c.side * PI / 2 : 0, a = angTo(f, P) - sd; let vx = 0, vz = 0;
  if (c.track && f.t < c.track) f.turn(a, (c.tr ?? f.tr) * (f.t > c.track - .25 ? .6 : 1), dt); if (inW(f.t, c.track2)) f.turn(a, c.tr ?? f.tr, dt);
  if (inW(f.t, c.turn)) { const [t0, t1, r] = c.turn, u = (f.t - t0) / (t1 - t0); f.face = wrap(f.face + r / (t1 - t0) * 6 * u * (1 - u) * dt); }
  let s = f.mvs(dt) * REL(f); if (c.back) s = -s; const dir = c === MC[f.kind].hurt ? angTo(P, f) + PI : c.turn && c.round && f.t >= c.turn[0] ? (f.fl.d0 ??= f.face) : f.face + sd; if (!c.touch && !c.back) s += okuriashi(f, P, c, angTo(f, P)); if (!c.touch && s > 0 && d < P.r + f.r + (c.yose ?? .25)) s = 0; /* yose：腕の短い技は、もっと寄る */ if (c.back) s = -Math.abs(s); vx = Math.sin(dir) * s; vz = Math.cos(dir) * s; if (c.ride && !f.fl.rv) { const K9 = REL(f); f.fl.rv = c.ride[2] > 9 ? cl((d - 2) / 1.28, 5, c.ride[2]) : K9 > 1 && c.tome ? cl((d - c.tome * K9) / .75, -2.4, c.ride[2] * K9 * 1.25) || .01 : c.ride[2] || .01; } /* 大きい体の駆け：技を出す間合い（pick）は倍率で伸びるのに、駆けの速さだけ伸びず、遠くからは刃が 1〜2.6m 手前で終わり、近いと寄り過ぎて竿が頭の上を通っていた。tome：刃の中ほどが当たる隔（体 1 倍の m）。近過ぎれば、手綱を引いて下がる（docs/88 §90） */ if (c.burst && f.t >= c.ride[0] && !f.fl.bu) { f.fl.bu = 1; f.fl.rv = f.spd = cl((d - 1.0) / (c.hit[0] + .05 - c.ride[0]), 3, 13); } /* 一息に間を詰める技：当たる時刻にちょうど届く速さ */ if (inW(f.t, c.ride)) { f.spd = (f.spd ?? 0) + cl(f.fl.rv - (f.spd ?? 0), -14 * dt, 9 * dt); vx = Math.sin(f.face) * f.spd; vz = Math.cos(f.face) * f.spd; }
  if (inW(f.t, c.circle)) { const R0 = 2.6 * f.sc, th = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z), w = f.or * 5.6 / R0, n = th + w * dt * 6, tx = P.pos.x * 0 + (f.cx ??= P.pos.x) + Math.sin(n) * R0, tz = (f.cz ??= P.pos.z) + Math.cos(n) * R0, hx = tx - f.pos.x, hz = tz - f.pos.z; f.turn(Math.atan2(hx, hz), 7, dt); vx = Math.sin(f.face) * 7.2; vz = Math.cos(f.face) * 7.2; } else if (c.circle) f.t < c.circle[0] && (f.cx = f.cz = undefined);
  if (c.jump) { const [t0, t1, h, off = 2.2] = c.jump, y0 = f.arena?.y ?? gy(f.pos.x, f.pos.z, f.pos.y + 1); if (f.t >= t0 && f.t < t1) { if (!f.air) { f.air = 1; f.tb9 = c; f.jv = cl((d - off) / (t1 - t0), 0, 16); A.swing?.(2.2, .7); ctx.dust(f.pos, 12, 1.4); } const u = (f.t - t0) / (t1 - t0); f.pos.y = y0 + h * 4 * u * (1 - u); vx = Math.sin(f.face) * f.jv; vz = Math.cos(f.face) * f.jv; } else if (f.air && f.t >= t1) { f.air = 0; f.tb9 = null; f.pos.y = y0; } }
  const once = (k, t) => t !== undefined && f.t >= t && !f.fl[k] && (f.fl[k] = 1);
  if (once('b', c.boom?.[0])) { const [, fw, r, dm, ps] = c.boom, q = f.pos.clone().addScaledVector(FACE(f), fw * f.sc); if (c.boomAt) q.copy(f.body.tip); q.y = gy(q.x, q.z, f.pos.y + 1.4) + .08; const k = cl(1.3 - d / 20, 0, 1); A.slam?.(k * (c.loud ?? .6)); ctx.shake((c.quake ?? .35) * k); ctx.dust(q, 18, 1.2 * Math.sqrt(f.sc)); if (ctx.waterDepth?.(q) > .02) ctx.splash(q, 26, 1.6); if (r > 1.4) ctx.ring(q, r * 1.25, 9, 0); if (dm && !f.hitSet.has(P) && Math.hypot(P.pos.x - q.x, P.pos.z - q.z) < r * f.sc + P.r && Math.abs(P.pos.y - q.y) < 2 && ctx.hurtMe(dm * f.dmg, ps ?? 40, q, 0)) f.hitSet.add(P); }
  if (once('r', c.ring?.[0])) { const [, mx, sp, dm] = c.ring; A.bell?.(.6); ctx.shake(.3); ctx.ring(f.pos.clone().setY(gy(f.pos.x, f.pos.z, f.pos.y + 1) + .1), mx, sp, dm * f.dmg); }
  if (c.touch) { const on = inW(f.t, c.hit) || inW(f.t, c.hit2); if (on && !f.fl.tw) { f.fl.tw = 1; A.swing?.(1.8, .8); } if (on && !f.hitSet.has(P) && !P.dead && Math.abs(P.pos.y - f.pos.y) < f.h) { const T = f.parts && !c.round ? f.parts.some(q => !q.off && q.p.distanceTo(tv.set(P.pos.x, cl(q.p.y, P.pos.y + .1, P.pos.y + P.h), P.pos.z)) < q.r + P.r) : d < c.touch * f.sc + P.r; if (T) { const h = inW(f.t, c.hit) ? c.hit : c.hit2; f.hitSet.add(P); ctx.hurtMe(h[2] * f.dmg, h[3], f.pos, h[3] >= 50); } } if (on && Math.random() < dt * 24) ctx.dust(f.pos, 2, .7); }
  if (once('ih', c.inhale)) A.play?.('breath/in_hard', { p: f.body.tip ?? f.pos, dB: 4, r: cl(.95 / Math.sqrt(f.sc), .5, 1.2), ref: 5, max: 24, pri: 6 }); /* 待つ版 */ if (once('s', c.shoot?.[0])) f.shoot?.(c.shoot[1], ctx); if (once('c', c.cast?.[0])) f.cast?.(c.cast[1], c.cast[2], ctx); if (once('l', c.call?.[0])) f.call?.(ctx); if (once('bl', c.bell)) { A.bell?.(1); if (f.body.bs !== undefined) f.body.bs = 1.4; } if (once('roar', c.roar)) { A.roar?.(); ctx.shake(.7); } f.during?.(c, dt, ctx);
  if (c.chain && f.t > c.chain && f.comb.length) f.play(f.comb.shift()); f.open = c.open && inW(f.t, c.open) ? 1 : 0; return [vx, vz];
}
const tv = v();
// ---------- 頭 ----------
const REL = f => { const k = f.boss ? 1 : f.sc / (f.sc0 ?? f.sc); return Math.abs(k - 1) < .08 ? 1 : k; }; // 大きく置いた者は、間合いと踏み込みも同じだけ伸びる
function pick(f, L, ctx) { const { P, near, angTo, wrap, T } = ctx, g0 = (near(f, P) - f.r - P.r) / REL(f), n0 = L.reduce((m, q) => (!q.p || f.phase === q.p) && (!(q.ok ?? q.if) || (q.ok ?? q.if)(f, ctx)) ? Math.min(m, q.near) : m, 9), g = n0 < 9 ? Math.max(n0, g0) : g0, bh = Math.abs(wrap(angTo(f, P) - f.face)) > 1.9, o = L.filter(o => g >= o.near && g <= o.far && (!o.p || f.phase === o.p) && (o.q === 'behind' ? bh : !bh || o.any) && (!o.cool || T - (f.ct?.[o.c[0]] ?? -99) > o.cool) && (!o.if || o.if(f, ctx)) && (L.length < 3 || o.c.join() !== f.last)); if (!o.length) return null; let r = Math.random() * o.reduce((s, x) => s + x.w, 0); for (const x of o) if ((r -= x.w) <= 0) { f.last = x.c.join(); if (x.cool) (f.ct ??= {})[x.c[0]] = T; return x.c; } return null; }
const busy = (f, ctx) => ctx.foes.filter(o => o !== f && !o.boss && !o.dead && (o.c?.hit || o.c?.cast || o.c?.shoot || o.c?.boom)).length;
export function gate(f, ctx, far = 62) { far = Math.max(far, f.far8 ?? 0); const { P, W } = ctx, hid = !f.arena && !f.swims && !f.chief /* 名のある強敵は、底が沈む間も見える。水の底に立ったまま待つ */ && f.home.y < W.tide - .35 && W.tide > 0; if (hid) { f.hid = true; f.body.root.visible = false; return false; } if (f.hid && !f.under) f.hid = false; const d = ctx.near(f, P); if (d > far) { f.body.root.visible = false; return false; } f.body.root.visible = !f.under; f.body.mesh.castShadow = d < 34; return true; }
function sense(f, ctx) {
  const { P, W, near, angTo, wrap } = ctx, d = near(f, P); f.lookY = f.aggro || d < 11 ? cl(wrap(angTo(f, P) - f.face), -1.2, 1.2) : (f.lookY ?? 0) * .97;
  const H8 = Math.hypot(f.pos.x - f.home.x, f.pos.z - f.home.z); if (!f.aggro && !P.dead && !f.passive && !(f.back && H8 > f.leash * .9) && yurusu(f, ctx)) { const s = Math.abs(wrap(angTo(f, P) - f.face)); if ((d < f.view * viewK(f, P) && s < 1.25 || d < nearR(f, ctx, Math.max(4.2, f.r + 3))) && Math.abs(P.pos.y - f.pos.y) < 9 && (!W.ray || W.ray(f.pos.clone().setY(f.pos.y + Math.max(.8, f.h * .7)), P.pos.clone().setY(P.pos.y + 1.4), .1) > .96)) { f.aggro = 1; f.cd = Math.max(f.cd, .6); if (f.c?.idle) { f.from.set(f.buf); f.c = null; } ctx.A.growl?.(1.3 / Math.sqrt(f.sc), .35); for (const o of ctx.foes) if (!o.boss && !o.under && near(o, f) < 7) o.aggro = 1; } }
  f.oi9 = f.aggro ? f.boss ? 0 : ou(f, f.hdt ?? .016, ctx, f.leash) : (f.oK9 = null, 0); /* 持ち場の縁でも、相手が目の前に居る間は戦い続ける（oikake.js） */
}
/** 誰も見ていない時の暮らし：道を回る、ときどき自分の仕事をする */
function calm(f, dt, ctx, o) {
  const go = (x, z, sp) => { const hx = x - f.pos.x, hz = z - f.pos.z, l = Math.hypot(hx, hz); if (l < .8) return null; const a = Math.atan2(hx, hz) - (o.crab ? f.or * PI / 2 * .8 : 0); f.turn(a, 1.6, dt); return [hx / l * sp, hz / l * sp]; };
  if (f.back) { const r = go(f.home.x, f.home.z, Math.max(o.walk, Math.min(o.run ?? 2.4, 2.8))); if (r) return r; f.back = 0; f.hp = f.max; }
  f.life -= dt; if (f.life < 0 && o.chores) { f.life = ctx.rnd(5, 13); f.play(o.chores[Math.random() * o.chores.length | 0]); return [0, 0]; }
  if (f.path?.length) { const p = f.path[f.pi ??= 0], r = go(p[0], p[1], o.walk * .6); if (r) return r; f.pi = (f.pi + 1) % f.path.length; } else if (o.roam) { f.goal ??= [f.home.x + ctx.rnd(-o.roam, o.roam), f.home.z + ctx.rnd(-o.roam, o.roam)]; const r = f.life > 2.5 ? null : go(...f.goal, o.walk * .55); if (r) return r; if (f.life <= 2.5) f.goal = null; }
  f.face += Math.sin(ctx.T * .35 + f.ph0) * .10 * dt; return [0, 0];
}
const still = (f, dt, ctx) => { f.turn(ctx.angTo(f, ctx.P), f.tr, dt); return [0, 0]; };
function space(f, dt, ctx, o) { const K8 = REL(f), rush = f.rush8 > ctx.T; if (rush) o = { ...o, hi: o.hi * .8, dash: 0 }; if (K8 !== 1) o = { ...o, lo: o.lo * K8, hi: o.hi * K8, walk: o.walk * Math.sqrt(K8), run: o.run * Math.sqrt(K8) }; const { P, near, angTo } = ctx, d = near(f, P) - f.r - P.r, a = angTo(f, P); f.turn(a - (f.offA ?? 0), f.tr, dt); const go = d > o.hi ? 1 : d < o.lo ? -(o.bk ?? .6) : 0, s = (d > o.hi + (o.dash ?? 4) ? o.run : o.walk) * (f.mk ?? 1), si = intoView(f, ctx) ?? (rush ? 0 : d < o.hi + 3 ? o.side * f.or * (Math.sin(ctx.T * .6 + f.ph0) > -.3 ? 1 : 0) : 0); return [Math.sin(a) * go * s + Math.cos(a) * si, Math.cos(a) * go * s - Math.sin(a) * si]; }
function finish(f, dt, ctx, vx, vz) {
  const { near, W, T, P } = ctx; for (const o of ctx.foes) if (o !== f && !o.dead && !o.under) { const q = near(f, o), m = f.r + o.r + .2; if (q < m && q > .01) { vx += (f.pos.x - o.pos.x) / q * 1.4; vz += (f.pos.z - o.pos.z) / q * 1.4; } }
  if (!f.boss && !f.swims && (W.raw?.(f.pos.x + vx * .3, f.pos.z + vz * .3) ?? 0) < W.tide - f.wade) vx = vz = 0; f.go(dt, vx, vz); if (f.arena) { const a = f.arena; f.pos.x = cl(f.pos.x, a.x - a.w + f.r, a.x + a.w - f.r); f.pos.z = cl(f.pos.z, a.z - a.l + f.r, a.z + a.l - f.r); }
  f.anim(dt); if (!f.c?.touch) ctx.atkFoe(f, f.c); if (f.trail && !ctx.inW(f.t, f.c?.hit) && !ctx.inW(f.t, f.c?.hit2)) f.trail.push(false, f.body.mid, f.body.tip); if (T - (f.pzT ?? 0) > 4) f.poise = f.pz; if (f.open && !f.c?.open) f.open = 0; if (f.wake) { f.wake = 0; if (f.c?.open) f.t = Math.max(f.t, f.c.len - .7); }
  if (f.q?.length) f.q = f.q.filter(e => { if (T < e.t) return true; e.fn(); return false; });
  if (f.parts && !f.dead && !P.dead) for (const q of f.parts) if (!q.off && q.solid !== 0 && P.pos.y < q.p.y + q.r && P.pos.y + P.h > q.p.y - q.r) { const x = P.pos.x - q.p.x, z = P.pos.z - q.p.z, l = Math.hypot(x, z), m = q.r + P.r * .8; if (l < m && l > .01) { P.pos.x += x / l * (m - l) * .5; P.pos.z += z / l * (m - l) * .5; } }
}
const alias8 = (f, n, ctx) => { if (!/_ma[LR]?$/.test(n)) return f.alias?.(n, ctx) ?? n; const m = n.replace('_ma', ''), a = f.alias?.(m, ctx) ?? m; return a === m ? n : a.replace(/([LR]?)$/, '_ma$1'); }; // 左右のある技の、待つ方
export function brain(f, dt, ctx, o) {
  if (!gate(f, ctx, o.far)) { if (f.aggro && !f.boss) { f.aggro = 0; f.back = 1; f.oK9 = null; } return; } f.hdt = dt; sense(f, ctx); const { P, wrap, angTo, rnd } = ctx; let r;
  if (f.c) r = run(f, dt, ctx); else if (!f.aggro) r = calm(f, dt, ctx, o); else if (f.oi9 === 2 && (o.run ?? 2) > 0) r = sagasu(f, dt, ctx, o.run ?? 2.4); else { f.cd -= dt * (ctx.seme?.(f) ?? 1); const n9 = f.chief ? tsugi(f, ctx) : null; if (n9) { f.play(alias8(f, n9, ctx)); f.fln = 0; r = [0, 0]; } const N8 = f.rush8 > ctx.T && !P.dead && !f.boss && NOMI[f.kind] ? nomu(f, dt, ctx, ctx.near(f, P) - f.r - P.r) : null; /* 瓶を飲む所を見た：種ごとの応え方で */ if (N8?.c) { const c = N8.c.map(n => alias8(f, n, ctx)); if (c[0] === 'lift') f.rush8 = ctx.T + 2.6; else f.rush8 = -9; f.comb = c.slice(1); f.last = N8.c.join(); f.play(c[0]); f.fln = 0; f.cd = rnd(...o.cd) / (f.mk ?? 1); r = [0, 0]; } else if (N8) r = N8.v; f.wait8 = f.cd <= 0 && !P.dead ? (f.wait8 ?? 0) + dt : 0; if (!r && f.cd <= 0 && !P.dead && (f.boss || busy(f, ctx) < Math.min(2, uteru(f, ctx)))) { let c = pick(f, CC[f.kind], ctx); if (!c && f.wait8 > 3 && ctx.near(f, P) < 14) { const L = CC[f.kind].filter(q => (!q.p || f.phase === q.p) && (!q.if || q.if(f, ctx))), g = ctx.near(f, P) - f.r - P.r, m = q => (q.any ? 0 : 3) + Math.max(0, q.near - g, g - q.far); c = L.sort((a, b) => m(a) - m(b))[0]?.c ?? null; if (c) f.force8 = 1; } /* 間合いの隙間や、逃げ続ける足で、三秒手が出なければ、いちばん近い技を出す */ if (c && (f.force8 || o.anyface || f.wait8 > 2.2 && CC[f.kind].find(q => q.c === c)?.any /* 背を追われ続けたら、向きを待たずに出せる技を出す（追いかけっこで止まらない） */ || Math.abs(wrap(angTo(f, P) - f.face)) < (o.cone ?? .6))) { c = c.map(n => alias8(f, n, ctx)); f.force8 = 0; f.comb = c.slice(1); f.play(c[0]); f.fln = 0; f.or = Math.random() < .5 ? 1 : -1; f.cd = rnd(...o.cd) / (f.mk ?? 1); if (f.chief) tsugiKime(f, c, CC[f.kind], n => !!MC[f.kind]?.[n]?.hit); r = [0, 0]; } } r ??= o.move ? o.move(f, dt, ctx) : ikiV(f, dt, ctx, space(f, dt, ctx, o)); }
  finish(f, dt, ctx, ...r);
}
const later = (f, ctx, w, fn) => (f.q ??= []).push({ t: ctx.T + w, fn });
export function update(dt, ctx) { C = ctx; }
export function clear() { }

// ==================== 種類 ====================
// 塩負い蟹：潮が満ちると背の塩が溶け、守りを失う代わりに速くなる。背の塩は重い一撃三つで割れる
def('saltcrab', {
  make(ctx, d) {
    const f = spawn(ctx, d, { kind: 'saltcrab', sc: 1.12, r: .72, h: 1.15, hp: 150, pz: 70, echo: 140, tough: 1, tr: 2.2, step: .35, view: 13, br: 1.4, wade: 1.2, body: (s, sc, t) => new CrabBody('c_saltcrab', s, sc, { tint: t, grain: 4.5, gamt: .0018 }) }); f.salt = 3; f.parts = [{ p: v(), r: .52 * f.sc }, { p: v(), r: .34 * f.sc }, { p: v(), r: .34 * f.sc }];
    f.hold = () => { const b = f.body; b.toWorld(tv.copy(b.w.body.p).setY(b.w.body.p.y + .02), f.parts[0].p); for (const [i, n] of [[1, 'CL'], [2, 'CR']]) b.toWorld(b.w[n + 'c'].p, f.parts[i].p); f.parts[1].solid = f.parts[2].solid = 0; };
    f.alias = n => n === 'rush' ? (f.or > 0 ? 'rushL' : 'rushR') : n;
    f.onHit = h => { if (f.dead || f.salt <= 0 || f.hitPart !== f.parts[0]) return h; if (h.hv) { f.salt--; ctx.dust(h.at ?? f.pos, 16, 1); ctx.A.clang?.(.5); if (f.salt <= 0) { f.open = 1; f.play('stag'); return { ...h, broke: 1 }; } } else f.salt -= .34; return { ...h, dm: h.dm * .45, ps: h.ps * .7, blocked: 1 }; }; return f;
  }, ai(f, dt, ctx) { const wet = ctx.W.tide > 1; if (wet && f.salt > 0 && ctx.waterDepth?.(f.pos) > .1) f.salt = 0; f.mk = f.salt > 0 ? 1 : 1.28; brain(f, dt, ctx, { lo: .5, hi: 1.3, walk: 1.25, run: 3.2, dash: 2.5, side: 1.0, cd: [.8, 1.8], crab: 1, roam: 5, chores: ['mend', 'mend', 'guard'] }); }
});

// 手繰り：継いだ腕の片側を続けて打つと、その側の腕が利かなくなって傾く（左右で体勢を別に持つ）
def('handcrawler', {
  make(ctx, d) {
    const f = spawn(ctx, d, { kind: 'handcrawler', sc: 1.25, r: .55, h: 1.15, hp: 175, pz: 56, echo: 190, tough: 1, tr: 4.2, step: .3, view: 16, br: 1.8, wade: .9, body: (s, sc, t) => new LimbBody('c_handcrawler', s, sc, { tint: t, grain: 6, gamt: .0010, sss: .5, sway: .6, dip: .03, phase: [0, 1, 1, 0, 0, 1], steps: { reach: .34, time: .30, lift: .15 } }) }); f.side = [0, 0]; f.parts = [{ p: v(), r: .30 * f.sc }, { p: v(), r: .26 * f.sc }, { p: v(), r: .19 * f.sc }];
    f.hold = () => { for (const [i, n] of [[0, 'body'], [1, 'hips'], [2, 'head']]) f.body.wp(n, f.parts[i].p); }; f.onHit = h => { if (f.dead || !h.at) return h; const a = ctx.wrap(Math.atan2(h.at.x - f.pos.x, h.at.z - f.pos.z) - f.face), k = a > 0 ? 1 : 0; f.side[k] += h.ps; f.side[1 - k] *= .5; if (f.side[k] > 60) { f.side[k] = 0; f.open = 1; f.play('stag'); return { ...h, broke: 1 }; } return h; }; return f;
  }, ai: (f, dt, ctx) => brain(f, dt, ctx, { lo: .5, hi: 1.5, walk: 1.5, run: 4.0, dash: 2.2, side: 1.5, cd: [.6, 1.5], roam: 4, chores: ['haul'] })
});

// 鐘呑み鰻：頭が通った道を体がたどる。巻き締めの輪は、体そのものが壁になる。腹の鐘を鳴らした後だけ大きく口が開いて止まる
def('eelbell', {
  make(ctx, d) {
    const f = spawn(ctx, d, { kind: 'eelbell', sc: 1.0, exact: 1, r: .50, h: 1.3, hp: 260, pz: 90, echo: 320, tough: 1, tr: 3.0, step: .2, view: 17, br: 1.2, swims: 1, leash: 40, body: (s, sc, t) => new ChainBody('c_eelbell', s, sc, { tint: t, grain: 5, gamt: .0009, sss: .2 }) }); f.parts = ['head', 's1', 's3', 's5', 's7', 's9', 's11', 's13', 's15'].map((n, i) => ({ p: v(), n, r: (i === 0 ? .30 : i > 6 ? .22 : .30) * f.sc }));
    f.hold = () => { for (const q of f.parts) f.body.wp(q.n, q.p); }; f.play('listen'); f.c = null; f.buf.set(f.st); return f;
  }, ai(f, dt, ctx) { if (f.c === MC.eelbell.toll && f.t > 1.14 && !f.fl.bell) { f.fl.bell = 1; ctx.A.bell?.(1); for (const o of ctx.foes) if (o !== f && !o.boss && !o.under && ctx.near(o, f) < 16) o.aggro = 1; } const wet = (ctx.waterDepth?.(f.pos) ?? 0) > .3; f.mk = wet ? 1.3 : .85; brain(f, dt, ctx, { lo: 1.2, hi: 2.4, walk: 1.6, run: 4.6, dash: 2, side: 1.9, cd: [.9, 1.9], cone: .8, roam: 9, chores: ['listen'], far: 70 }); }
});

// 背合わせの塩引き：背中が無い。後ろへ回ると後ろの者が振る。縫い目（真横）だけ、腕が届かない
def('backpullers', {
  make(ctx, d) {
    const f = spawn(ctx, d, { kind: 'backpullers', sc: 1.06, r: .48, h: 1.85, hp: 190, pz: 64, echo: 170, tr: 2.8, step: .4, view: 14, br: 1.7, body: (s, sc, t) => new LimbBody('c_backpullers', s, sc, { tint: t, grain: 6, gamt: .0010, sss: .4, sway: .45, dip: .02, phase: [0, 1, 1, 0], steps: { reach: .26, time: .32, lift: .12 }, dangle: { g: 9, d: .94 } }) });
    f.body.reach = .36;
    f.onHit = h => { if (f.dead) return h; const a = Math.abs(ctx.wrap(ctx.angTo(f, ctx.P) - f.face)); if (a > 1.15 && a < 1.99) return { ...h, dm: h.dm * 1.25, ps: h.ps * 1.6 }; return h; }; return f;
  }, ai: (f, dt, ctx) => brain(f, dt, ctx, { lo: .5, hi: 1.4, walk: 1.2, run: 2.6, dash: 3, side: .8, cd: [.7, 1.6], anyface: 1, roam: 3, chores: ['quarrel'] })
});
// 纜切り：縦割りが柱や石に当たると、斧が食い込んで抜けない。その間、首の鎖が目の高さに来る
def('headsman', {
  make(ctx, d) {
    const f = spawn(ctx, d, { kind: 'headsman', sc: 2.0, exact: 1, r: .40, h: 1.72, hp: 520, pz: 140, echo: 520, tough: 1, tr: 2.1, step: 1.2, quake: .20, view: 20, br: 1.0, metal: 0, body: (s, sc, t) => new LimbBody('c_headsman', s, sc, { tint: t, grain: 3.5, gamt: .0012, sss: .35, spring: 240, sway: .55, dip: .022, fwd: .04, phase: [0, 1], steps: { reach: .30, time: .40, lift: .13 }, dangle: { g: 10, d: .96 } }) }); f.trail = new ctx.Trail(ctx.R.scene, [.6, .56, .5]); f.o_dispose = f.dispose;
    f.during = c => { if (c.bite && !f.fl.stk && f.t > c.bite[0]) { f.fl.stk = 1; const p = f.body.tip, W = ctx.W; const wall = W.ray && W.ray(f.pos.clone().setY(f.pos.y + 1.2), p.clone().setY(f.pos.y + 1.2), .1) < .97; if (wall) { ctx.A.clang?.(1.3); ctx.spark(p, 26); f.stuck = 1; f.open = 1; f.play('stag'); f.t = .3; } } };
    f.tk = 0; f.hold = dt => { if (!f.dead && f.aggro && !f.c && ctx.T - f.tk > .55) { f.tk = ctx.T; if (ctx.near(f, ctx.P) < 24) ctx.A.tone?.(2100 + 260 * Math.sin(ctx.T * 3), 2000, .10, .012); } }; return f;
  }, ai: (f, dt, ctx) => brain(f, dt, ctx, { lo: .5, hi: 1.9, walk: 1.7, run: 3.0, dash: 2.4, side: .4, cd: [.9, 1.8], chores: ['count'], far: 70 })
});

// 濡れ鵜：濡れている間は飛べない。干し終えると飛び、輪を描いて影へ落ちる。空にいるのは長くて6.5秒。盗んだ残響は、倒すと戻る
def('cormorant', {
  make(ctx, d) {
    const f = spawn(ctx, d, { kind: 'cormorant', sc: 1.0, r: .30, h: 1.45, hp: 74, pz: 26, echo: 84, tr: 5.0, step: .15, view: 17, br: 2.2, wade: .4, body: (s, sc, t) => new WingBody('c_cormorant', s, sc, { tint: t, grain: 9, gamt: .0004 }) }); f.wet = 1; f.alt = 0; f.fly = 0; f.parts = [{ p: v(), r: .27 }, { p: v(), r: .15 }]; f.hold = () => { f.body.wp('body', f.parts[0].p); f.body.wp('head', f.parts[1].p); }; f.base = f.play;
    f.land = () => { f.fly = 0; f.air = 0; f.wet = Math.min(1, f.wet + .4); }; return f;
  }, ai(f, dt, ctx) {
    const { P, T, near, angTo } = ctx, o = { lo: .3, hi: 1.1, walk: 1.0, run: 2.4, dash: 2.4, side: .7, cd: [.6, 1.4], roam: 3, chores: f.wet > .2 ? ['dry', 'dry', 'preen'] : ['preen'], cone: f.fly ? 3.2 : .6, move: null }; if ((ctx.waterDepth?.(f.pos) ?? 0) > .1) f.wet = 1; if (f.c === MC.cormorant.dry && !f.aggro) f.wet = Math.max(0, f.wet - dt * .3); else f.wet = Math.max(0, f.wet - dt * .05);
    if (f.aggro && !f.fly && !f.c && f.wet < .55 && near(f, P) < 14 && T > (f.nf ?? 0) && Math.random() < dt * .9) { f.play('lift'); f.up0 = 0; }
    if (f.c === MC.cormorant.lift && f.t > .55 && !f.fly) { f.fly = 1; f.air = 1; f.ft = T; ctx.dust(f.pos, 10, 1); ctx.A.swing?.(1.6, .5); }
    const gy0 = gy(f.pos.x, f.pos.z, f.pos.y + 1), c = f.c;
    if (f.fly) { let want = 3.1; if (c?.dive) { const [a, b] = c.dive; if (f.t < a) want = 3.4; else { const u = cl((f.t - a) / (b - a), 0, 1); want = 3.4 * (1 - u * u); if (!f.fl.aim) { f.fl.aim = 1; f.jv = cl((near(f, P) - .5) / (b - a), 0, 17); } if (f.t < b) { f.pos.x += Math.sin(f.face) * f.jv * dt; f.pos.z += Math.cos(f.face) * f.jv * dt; } else if (!f.fl.ld) { f.fl.ld = 1; f.land(); f.nf = T + 4; ctx.dust(f.pos, 14, 1.2); ctx.A.slam?.(.15); } } } else if (c?.skim) { want = f.t < 1.0 ? lerpN(3, .55, f.t) : lerpN(.55, 3, f.t - 1.1); { const v0 = f.fl.sk ??= cl(near(f, P) / 1.05, 3, 11); f.pos.x += Math.sin(f.face) * v0 * dt; f.pos.z += Math.cos(f.face) * v0 * dt; } }
      const ty = gy0 + want; f.pos.y += (ty - f.pos.y) * dmp(c?.dive && f.t > c.dive[0] ? 26 : 4.5, dt); if (f.pos.y < gy0) f.pos.y = gy0; if (!c && T - f.ft > 6.5) f.cd = 0; o.move = (f, dt) => { const a = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z) + f.or * .9, R0 = 5.2, tx = P.pos.x + Math.sin(a) * R0, tz = P.pos.z + Math.cos(a) * R0; f.turn(Math.atan2(tx - f.pos.x, tz - f.pos.z), 2.6, dt); return [Math.sin(f.face) * 5.4, Math.cos(f.face) * 5.4]; }; f.tmpP = 1; } else f.air = 0;
    f.mood = t => { if (f.fly) { t[WI.fold] = 0; t[WI.flap] = .9; t[WI.nz] = .1; t[WI.ny] = -.05; } }; if (f.fly && P.dead && !f.c) { f.land(); f.pos.y = gy0; } const hp0 = f.loot; brain(f, dt, ctx, o); if (c?.steal && f.hitSet.has(P) && !f.loot) { const n = Math.min(120, ctx.G?.echo ?? 0); if (n) ctx.G.echo -= n; f.loot = n || 1; f.echo += n; ctx.tip?.('貝を奪われた'); }
  }
});
const lerpN = (a, b, t) => a + (b - a) * cl(t, 0, 1), WI = Object.fromEntries(['hx', 'hy', 'hz', 'pit', 'yaw', 'rol', 'nx', 'ny', 'nz', 'hp', 'hh', 'hr', 'jaw', 'fold', 'up', 'sw', 'tw', 'upR', 'swR', 'foldR', 'flap', 'tail', 'fan', 'tuck'].map((k, i) => [k, i]));

// 苦汁海鼠：道を塞ぐだけ。打たれると、縮んだ端から腸を吐く。乾いた塩（後の道具）か、待つか、潮を引かせるかで通れる
def('slug', {
  make(ctx, d) {
    const f = spawn(ctx, d, { kind: 'slug', sc: 1.05, r: .42, h: .75, hp: 120, pz: 999, echo: 60, tough: 1, tr: .7, step: .1, view: 0, br: .8, swims: 1, body: (s, sc, t) => new SoftBody('c_slug', s, sc, { tint: t, grain: 4, gamt: .0012, sss: .3 }) }); f.bulk = 1; f.parts = ['head', 's2', 's4', 's6', 's8'].map(n => ({ p: v(), n, r: .32 * f.sc })); f.hold = () => { for (const q of f.parts) { f.body.wp(q.n, q.p); q.r = .32 * f.sc * (f.body.bulk ?? 1); } };
    f.onHit = h => { if (!f.dead && !f.c && ctx.T - (f.gt ?? -9) > 3) { f.gt = ctx.T; f.aggro = 1; f.play('spew'); } return h; }; f.cast = (k, tell) => { const F = FACE(f); for (const [r, a] of [[1.3, 0], [2.6, -.35], [2.6, .35], [3.7, 0]]) { const p = f.pos.clone().add(v(Math.sin(f.face + a) * r, .5, Math.cos(f.face + a) * r)); addProjectile({ k: 'zone', p, r: 1.0, tell, dm: 13 * f.dmg, ps: 20 }); } }; return f;
  }, ai(f, dt, ctx) { const near = ctx.near(f, ctx.P); if (!f.dead && !f.c && !ctx.P.dead && near < f.r + 2.4 && ctx.T - (f.gt ?? -9) > 5) { f.gt = ctx.T; f.aggro = 1; f.play('spew'); } if (f.aggro && ctx.T - (f.gt ?? 0) > 9) f.aggro = 0; f.bulk = ctx.W.tide > 1 ? 1.75 : 1; f.r = .42 * f.sc * (f.body.bulk ?? 1); brain(f, dt, ctx, { lo: 0, hi: 1.2, walk: .28, run: .34, side: 0, cd: [2.5, 4], roam: 6, chores: ['drink'], cone: .5 }); }
});
// 舟虫：倒れた者へ集まって食べ、潮の前に高い側へ逃げる。強い踏み込みで散る。芯の大きな一匹だけに刃が効く
def('funamushi', {
  make(ctx, d) {
    const f = spawn(ctx, d, { kind: 'funamushi', sc: 1, exact: 1, r: .55, h: .35, hp: 48, pz: 18, echo: 34, tr: 9, step: .02, view: 9, wade: .15, body: (s, sc, t) => new FlockBody('c_funamushi', s, sc, { tint: t, grain: 1.2, gamt: .004, n: 72, size: .15 }) }); f.parts = [{ p: v(), r: .24, core: 1, solid: 0 }, { p: v(), r: .72, solid: 0 }];
    f.hold = () => { const b = f.body, q = b.it[0]; f.parts[0].p.set(q.x, f.pos.y + .12 + q.up, q.z); f.parts[1].p.set(b.c.x, f.pos.y + .05, b.c.z); f.parts[1].r = Math.max(.4, f.buf[0] * .7); b.alive = f.dead ? Math.max(0, Math.round(14 - f.dt * 10)) : Math.max(8, Math.round(b.n * f.hp / f.max)); }; f.onHit = h => { const core = f.hitPart === f.parts[0]; if (h.hv && !f.dead) f.play('scatter'); return { ...h, dm: h.dm * (core ? 1.3 : .4) }; }; return f;
  }, ai(f, dt, ctx) {
    const W = ctx.W; if (!f.aggro && !f.c) { const b = ctx.foes.find(o => o.dead && o !== f && o.kind !== 'funamushi' && o.dt < 3.6 && ctx.near(o, f) < 13); f.eat = b ? { x: b.pos.x, z: b.pos.z, r: .55 * (b.sc ?? 1) } : null; if (b) { f.pos.x += (b.pos.x - f.pos.x) * dmp(1.2, dt); f.pos.z += (b.pos.z - f.pos.z) * dmp(1.2, dt); } } else f.eat = null;
    if (W.tideTo !== undefined && W.tideTo > W.tide + .4 && !f.dead) { // 潮の一息前に、高い側へ
      let best = [0, 0], y0 = -1e9; for (let i = 0; i < 8; i++) { const a = i * PI / 4, y = W.raw?.(f.pos.x + Math.sin(a) * 5, f.pos.z + Math.cos(a) * 5) ?? 0; if (y > y0) y0 = y, best = [Math.sin(a), Math.cos(a)]; } f.go(dt, best[0] * 4.2, best[1] * 4.2); f.anim(dt); return; }
    brain(f, dt, ctx, { lo: 0, hi: .4, walk: 1.6, run: 3.6, dash: 1.2, side: .8, cd: [.7, 1.4], anyface: 1, roam: 4 });
  }
});
// 根付き：動かない。枝の届く輪（4.6m）と、根の線。満ちると根が緩み、少しだけ歩く。うろの中の顔は、抱え込みの後だけ届く
def('rootman', {
  make(ctx, d) {
    const f = spawn(ctx, d, { kind: 'rootman', sc: 1.0, r: .62, h: 3.6, hp: 380, pz: 130, echo: 340, tough: 1, tr: .45, step: 0, view: 9, br: .55, leash: 99, body: (s, sc, t) => new LimbBody('c_rootman', s, sc, { tint: t, grain: 2.2, gamt: .0045, spring: 120, sway: 0, dangle: { g: 6, d: .985 } }) }); f.parts = [{ p: v(), r: .62 }, { p: v(), r: .30, face: 1, solid: 0 }]; f.hold = () => { f.parts[0].p.set(f.pos.x, f.pos.y + 1.0, f.pos.z); f.body.wp('neck', f.parts[1].p); f.parts[1].off = !f.open; };
    f.alias = n => n === 'sweep' ? (ctx.wrap(ctx.angTo(f, ctx.P) - f.face) > 0 ? 'sweepL' : 'sweepR') : n; f.onHit = h => f.hitPart === f.parts[1] ? { ...h, dm: h.dm * 1.8 } : { ...h, dm: h.dm * .55 };
    f.cast = (k, tell) => { const a = ctx.angTo(f, ctx.P); for (let i = 0; i < 9; i++) { const r = 1.5 + i * .85, p = v(f.pos.x + Math.sin(a) * r, f.pos.y + .5, f.pos.z + Math.cos(a) * r); addProjectile({ k: 'spike', p, r: .72, tell: tell + i * .07, dm: 26 * f.dmg, ps: 46 }); } }; return f;
  }, ai: (f, dt, ctx) => brain(f, dt, ctx, { move: ctx.W.tide > 1 ? null : still, lo: 1.0, hi: 2.2, walk: .4, run: .5, side: 0, cd: [1.0, 2.0], anyface: 1, chores: ['breathe'], far: 80 })
});

// 流れ追い：離れて、寝かせた竿で駆け抜け、また離れる。左の鐙が切れていて左へは大回り。馬を先に崩すか、すれ違いに乗り手を斬るか
def('tiderider', {
  mount: 1, make(ctx, d) {
    const f = spawn(ctx, d, { kind: 'tiderider', sc: 1.0, exact: 1, r: .75, h: 2.35, hp: 230, pz: 78, echo: 260, tough: 1, tr: 1.6, step: .1, view: 26, leash: 60, wade: 1.1, body: (s, sc, t) => new RiderBody('c_tiderider', s, sc, { tint: t, grain: 6, gamt: .0010, sss: .3, dangle: { g: 7, d: .95 } }) }); f.parts = [{ p: v(), r: .46, n: 'thorax' }, { p: v(), r: .46, n: 'pelvis' }, { p: v(), r: .30, n: 'neck2', solid: 0 }, { p: v(), r: .34, n: 'chest', rider: 1, solid: 0 }]; f.hold = () => { for (const q of f.parts) f.body.wp(q.n, q.p); }; f.spd = 0;
    { const H = f.body.r.info.haft; if (H && !f.body.r.long) { f.body.r.long = 1; const u = H[1].map((q, i) => q - H[0][i]), l = Math.hypot(...u); f.body.r.info = { ...f.body.r.info, haft: [H[1].map((q, i) => q - u[i] / l * 1.9), H[1]] }; } } // 竿は穂先だけでなく、柄の手前まで当たる
    f.kabe9 = 1.3; /* この倍率より大きい体（倍率は後から掛かるので、当てる時に見る）の長い竿は、振り始めに後ろの岩や柱へ当たって毎回のように弾かれ、薙ぎの半分が途切れていた。弾かれずに振り抜く。壁の向こうの人には当たらない（game.js の atkFoe） */
    f.onHit = h => { if (f.dead) return h; return f.hitPart?.rider ? { ...h, dm: h.dm * 1.35, ps: h.ps * 1.4 } : { ...h, dm: h.dm * .8 }; }; return f;
  }, ai(f, dt, ctx) {
    const { P, near, angTo, wrap } = ctx; if (!f.c && !f.aggro) f.spd *= Math.exp(-2 * dt); // 五秒近づけなければ、相手の行く先へまっすぐ駆けて来る（追いかけっこにしない）
    { const q = f.pv8 ??= { x: P.pos.x, z: P.pos.z, vx: 0, vz: 0 }, k = Math.min(1, dt * 6), i = 1 / Math.max(dt, 1e-3); q.vx += (cl((P.pos.x - q.x) * i, -9, 9) - q.vx) * k; q.vz += (cl((P.pos.z - q.z) * i, -9, 9) - q.vz) * k; q.x = P.pos.x; q.z = P.pos.z; f.away8 = !f.aggro || near(f, P) - f.r - P.r < 1.6 ? 0 : (f.away8 ?? 0) + dt; }
    brain(f, dt, ctx, { walk: 1.6, run: 6, lo: 0, hi: 1, side: 0, cd: [.2, .6], cone: .30, chores: ['sound'], roam: 14, far: 95, move: (f, dt) => { const d = near(f, P), a = angTo(f, P), e = wrap(a - f.face); let want, tg; if (d < 10.5 && Math.abs(e) > 1.5) f.run8 = (f.run8 ?? 0) + dt; /* 背を見せて離れるのは 1.4秒まで。その後は手綱を返して向かって来る */ if (f.run8 > 1.4 && (d < 2.4 || (f.turn8 = (f.turn8 ?? 0) + dt) > 4)) f.run8 = f.turn8 = 0; if (f.away8 > 5 || f.run8 > 1.4) { const u = Math.min(1.1, d / 9), x = P.pos.x + f.pv8.vx * u - f.pos.x, z = P.pos.z + f.pv8.vz * u - f.pos.z; f.ret = 0; const b = Math.atan2(x, z), e8 = Math.abs(wrap(b - f.face)); f.turn(b, e8 > 1 ? 3.0 : 2.2, dt); f.spd += cl((e8 > 1.2 ? 4.2 : 9.2) - f.spd, -9 * dt, 9 * dt); return [Math.sin(f.face) * f.spd, Math.cos(f.face) * f.spd]; } if (d < 10.5 && !f.ret) { tg = Math.abs(e) < 1.5 ? a + f.or * 1.9 : a + PI; want = 7.4; } else { f.ret = 1; tg = a; want = Math.abs(e) > .5 ? 4.6 : 6.4; if (d < 7) f.ret = 0; } const k = wrap(tg - f.face); f.turn(tg, (k > 0 ? 1.25 : 1.95) * (want < 5 ? 1.35 : 1), dt); f.spd += cl(want - f.spd, -9 * dt, 7 * dt); return [Math.sin(f.face) * f.spd, Math.cos(f.face) * f.spd]; } });
    if (f.c && !f.c.ride) f.spd *= Math.exp(-3 * dt);
  }
});

// 鉱滓蟹：熱い間は刃が弾かれ、水に触れると甲が割れる。冷えた後も九秒で塗り直す
def('slagcrab', {
  make(ctx, d) {
    const f = spawn(ctx, d, { kind: 'slagcrab', sc: 1.05, r: .70, h: 1.0, hp: 165, pz: 74, echo: 165, tough: 1, tr: 2.4, step: .35, view: 13, br: 1.1, wade: 1.6, body: (s, sc, t) => new CrabBody('c_slagcrab', s, sc, { tint: t, grain: 4, gamt: .0014 }) }); f.heat = 1; f.parts = [{ p: v(), r: .52 * f.sc }, { p: v(), r: .33 * f.sc, solid: 0 }, { p: v(), r: .33 * f.sc, solid: 0 }]; f.hold = () => { const b = f.body, k = f.heat * (.75 + .25 * Math.sin(ctx.T * 2.3 + f.ph0)) * (f.dead ? Math.max(0, 1 - f.dt) : 1); b.glow.value.set(2.6 * k, .30 * k, .015 * k); b.toWorld(b.w.body.p, f.parts[0].p); for (const [i, n] of [[1, 'CL'], [2, 'CR']]) b.toWorld(b.w[n + 'c'].p, f.parts[i].p); if (f.heat > .5 && Math.random() < .06 && !f.dead) ctx.FX.add(f.parts[0].p, { x: 0, y: .8, z: 0 }, [2.4, .7, .15, 1], .03, .9, .4); };
    f.onHit = h => { if (f.dead || f.heat < .4) return h; ctx.spark(h.at ?? f.pos, 12); ctx.A.clang?.(.6); return { ...h, dm: h.dm * .28, ps: h.ps * .5, blocked: 1 }; }; f.shoot = () => { const p = f.body.wp('head'), a = ctx.angTo(f, ctx.P), n = ctx.near(f, ctx.P); for (const [q, r] of [[0, n], [-.35, n * .85], [.35, n * .85]]) { const to = v(f.pos.x + Math.sin(a + q) * r, f.pos.y + 1, f.pos.z + Math.cos(a + q) * r); to.y = gy(to.x, to.z, to.y + 1); const T = cl(r / 11, .55, 1.1); addProjectile({ k: 'rock', p: p.clone(), to, T, H: 1.2, s: .7 }); addProjectile({ k: 'zone', kind: 'rock', p: to, r: 1.0, tell: T, dm: 20 * f.dmg, ps: 24 }); } }; return f;
  }, ai(f, dt, ctx) { const wet = (ctx.waterDepth?.(f.pos) ?? -1) > .06; if (wet && f.heat > .4 && !f.dead) { f.heat = 0; f.cool = ctx.T + 9; f.open = 1; f.comb = []; f.play('crack'); ctx.A.clang?.(1.1); for (let i = 0; i < 26; i++) ctx.FX.add({ x: f.pos.x + ctx.rnd(-.5, .5), y: f.pos.y + .6, z: f.pos.z + ctx.rnd(-.5, .5) }, { x: ctx.rnd(-.5, .5), y: ctx.rnd(1, 3), z: ctx.rnd(-.5, .5) }, [.7, .72, .74, .4], .35, 1.4, .6, 1, .9); } else if (!wet && f.heat < 1 && ctx.T > (f.cool ?? 0)) f.heat = Math.min(1, f.heat + dt * .5); f.mk = f.heat > .4 ? 1 : .8; brain(f, dt, ctx, { lo: .5, hi: 1.2, walk: 1.1, run: 2.7, side: .9, cd: [.8, 1.7], crab: 1, roam: 4, chores: ['smear'] }); }
});
// 大具足：丸まると刃が立たない。立ち上がった腹と、裏返った時だけ。低い所では丸まった背を打つと転がって行く
def('tickroller', {
  make(ctx, d) {
    const f = spawn(ctx, d, { kind: 'tickroller', sc: 1.05, r: .50, h: .75, hp: 118, pz: 60, echo: 104, tough: 1, tr: 1.7, step: .15, view: 11, br: 1.0, wade: 9, swims: 1, body: (s, sc, t) => new RollerBody('c_tickroller', s, sc, { tint: t, grain: 4.5, gamt: .0016, tuckR: .42, tuckY: .16, spring: 300, steps: { reach: .15, time: .17, lift: .06 } }) }); f.parts = [{ p: v(), r: .42 * f.sc }, { p: v(), r: .34 * f.sc }, { p: v(), r: .34 * f.sc }]; f.hold = () => { f.body.wp('body', f.parts[0].p); f.body.wp('p1', f.parts[1].p); f.body.wp('p8', f.parts[2].p); };
    f.onHit = h => { if (f.dead) return h; const c = f.c, soft = f.open || c?.soft && f.t > c.soft[0] && f.t < c.soft[1]; if (soft) { if (c?.soft) { f.poise = 0; return { ...h, dm: h.dm * 1.6, ps: 99 }; } return h; } const balled = f.buf[f.body.lang.I.curl] > .6; if (balled && h.hv) { f.poise = 0; ctx.A.clang?.(.8); const a = ctx.angTo(ctx.P, f); f.push = { x: Math.sin(a) * 6, z: Math.cos(a) * 6 }; return { ...h, dm: h.dm * .4, ps: 99 }; } if (!c && f.aggro && Math.random() < .35) f.play('ball'); return { ...h, dm: h.dm * (balled ? .1 : .45), ps: h.ps * .5, blocked: 1 }; }; return f;
  }, ai(f, dt, ctx) { if (f.push) { const W = ctx.W, sx = (W.raw?.(f.pos.x + 1, f.pos.z) ?? 0) - (W.raw?.(f.pos.x - 1, f.pos.z) ?? 0), sz = (W.raw?.(f.pos.x, f.pos.z + 1) ?? 0) - (W.raw?.(f.pos.x, f.pos.z - 1) ?? 0); f.push.x += -sx * 9 * dt; f.push.z += -sz * 9 * dt; f.push.x *= Math.exp(-1.6 * dt); f.push.z *= Math.exp(-1.6 * dt); f.go(dt, f.push.x, f.push.z); if (Math.hypot(f.push.x, f.push.z) < .5) f.push = null; } brain(f, dt, ctx, { lo: .2, hi: 1.0, walk: 1.1, run: 2.2, side: .5, cd: [.9, 1.9], roam: 6, chores: ['graze', 'graze', 'ball'] }); }
});
// 霜蜘蛛
def('rimeweaver', {
  make(ctx, d) {
    const f = spawn(ctx, d, { kind: 'rimeweaver', sc: 1.0, r: .55, h: 1.4, hp: 132, pz: 44, echo: 150, tr: 4.2, step: .12, view: 18, br: 1.3, body: (s, sc, t) => new SpiderBody('c_rimeweaver', s, sc, { tint: t, grain: 5, gamt: .0010, spring: 460, tuckR: .30, tuckY: .75, steps: { reach: .42, time: .20, lift: .26 } }) }); f.parts = [{ p: v(), r: .27 }, { p: v(), r: .33 }]; f.hold = () => { f.body.wp('body', f.parts[0].p); f.parts[0].p.y += .05; f.body.at('abd', tv.copy(f.body.T.abd), tv); f.body.toWorld(tv, f.parts[1].p); };
    f.cast = (k, tell) => { const P = ctx.P, a = ctx.angTo(f, P), n = Math.max(1.5, ctx.near(f, P)); for (let i = 0; i < 3; i++) { const r = n * (i === 0 ? 1 : .62), q = i === 0 ? 0 : i === 1 ? .30 : -.30; addProjectile({ k: 'zone', p: v(f.pos.x + Math.sin(a + q) * r, f.pos.y + .5, f.pos.z + Math.cos(a + q) * r), r: 1.15, tell: tell + i * .12, dm: 10 * f.dmg, ps: 14 }); } }; return f;
  }, ai: (f, dt, ctx) => brain(f, dt, ctx, { lo: 1.2, hi: 2.4, bk: 1, walk: 2.0, run: 5.2, dash: 2, side: 1.8, cd: [.6, 1.4], roam: 7, chores: ['mend'] })
});
// ==== 主：鐘負い蟹 ====
// 澄んだ面（左・後ろ）は弾き、濁った面（右）に罅。蟹は右を隠して回る。横へ走らせると右が来る。割れたら空の鐘へ入り直す：先に塞げば3.2秒の隙
def('boss_ashi_kaneo', {
  asset: 'c_bellcrab', more: ['c_emptybell'], make(ctx, d) {
    const f = spawn(ctx, d, { kind: 'boss_ashi_kaneo', boss: 1, name: '鐘楼蟹', sc: 2.05, r: .62, h: 1.25, hp: 1700, pz: 150, echo: 3000, tough: 1, tr: 1.5, step: .8, quake: .10, br: .8, swims: 1, body: (s, sc, t) => new BellBody('c_bellcrab', s, sc, { grain: 3.2, gamt: .0022, spring: 260, steps: { reach: .22, time: .30, lift: .13 } }) }); f.bell = f.bmax = 520; f.parts = [{ p: v(), r: .50 * f.sc }, { p: v(), r: .34 * f.sc, solid: 0 }, { p: v(), r: .34 * f.sc, solid: 0 }, { p: v(), r: .46 * f.sc, bell: 1 }]; f.comb = []; f.pits = [];
    f.hold = () => { const b = f.body; b.toWorld(b.w.body.p, f.parts[0].p); for (const [i, n] of [[1, 'CL'], [2, 'CR']]) b.toWorld(b.w[n + 'c'].p, f.parts[i].p); b.toWorld(b.at('bell', tv.copy(b.T.bell), tv), f.parts[3].p); f.parts[3].off = b.nobell; };
    f.alias = n => n === 'rush' ? (Math.sin(ctx.angTo(f, ctx.P) - f.face) > 0 ? 'rushL' : 'rushR') : n;
    // 音が答えを教える：澄んだ高い余韻＝硬い、濁って短い音＝罅
    f.onHit = h => { if (f.dead) return h; const a = ctx.wrap(Math.atan2((h.at ?? ctx.P.pos).x - f.pos.x, (h.at ?? ctx.P.pos).z - f.pos.z) - f.face); if (f.body.nobell) return { ...h, dm: h.dm * 1.15 }; if (f.hitPart && !f.hitPart.bell && f.hitPart !== f.parts[0]) return { ...h, dm: h.dm * .7 }; const crack = a < -.55 && a > -2.5; f.body.bs = Math.min(1.5, (f.body.bs ?? 0) + (h.hv ? 1 : .5)); if (crack) { ctx.A.tone?.(196, 150, .28, .10); ctx.A.clang?.(.5); f.bell -= h.dm * (h.hv ? 1.5 : 1); if (f.bell <= 0) { f.body.nobell = true; f.phase = 2; f.comb = []; f.open = 1; f.play('shatter'); f.doneAt = ctx.T + 15; ctx.A.bell?.(1.2); ctx.shake(.9); for (let i = 0; i < 40; i++) ctx.FX.add(f.parts[3].p, { x: ctx.rnd(-4, 4), y: ctx.rnd(1, 6), z: ctx.rnd(-4, 4) }, [.32, .26, .13, 1], ctx.rnd(.05, .16), 1.1, -12); } return { ...h, dm: h.dm * .9 }; } ctx.A.tone?.(784, 780, 1.1, .08); ctx.A.bell?.(.25); ctx.spark(h.at ?? f.pos, 12); return { ...h, dm: h.dm * .22, ps: h.ps * .4, blocked: 1 }; };
    f.shoot = () => { const o = f.body.wp('handR'); for (let i = 0; i < 7; i++) { const a = f.face + (i - 3) * .175, r = 4.2 + (i % 2) * 2.6, to = v(f.pos.x + Math.sin(a) * r, f.pos.y + 1, f.pos.z + Math.cos(a) * r); to.y = gy(to.x, to.z, to.y + 1); addProjectile({ k: 'rock', p: o.clone(), to, T: .62, H: 1.1, s: .8 }); addProjectile({ k: 'zone', p: to, r: 1.0, tell: .62, dm: 16 * f.dmg, ps: 22 }); } };
    f.o2 = f.dispose; f.dispose = () => { f.pits.forEach(b => b.dispose()); f.pits = []; f.o2(); }; return f;
  }, ai(f, dt, ctx) {
    const { P, T, near } = ctx, ar = f.arena ??= ctx.arena ?? { x: f.home.x, z: f.home.z, w: 14, l: 14, y: f.home.y }; if (near(f, P) > 170) { f.body.root.visible = false; return; } f.body.root.visible = true;
    if (!f.pits.length && hasRig('c_emptybell')) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .4, b = new Rig('c_emptybell', ctx.R.scene, 2.05, { grain: 3.2, gamt: .0022 }); const r = Math.min(ar.w, ar.l) * .88; b.pos.set(ar.x + Math.sin(a) * r, 0, ar.z + Math.cos(a) * r); b.pos.y = gy(b.pos.x, b.pos.z, ar.y + 2) - 1.05; b.face = a * 3; b.set('body', b.J.body, IQ); b.set('bell', tv.set(0, .55, 0), QT.setFromAxisAngle(XA, PI + .55)); b.end(); f.pits.push(b); }
    if (f.sleep) { f.mood = t => { t.set(MC.boss_ashi_kaneo.wake.ks[0].p); }; f.anim(dt); if (!P.dead && Math.abs(P.pos.x - ar.x) < ar.w - 1 && Math.abs(P.pos.z - ar.z) < ar.l - 1 && near(f, P) < 26) { f.sleep = 0; f.mood = null; f.aggro = 1; ctx.startFight?.(f); f.play('wake'); } return; }
    // 入り直し：いちばん近い空の鐘へ走る。先に傍へ立てば入れない
    let o = { lo: .8, hi: 2.4, walk: 1.5, run: 3.6, dash: 3, side: 1.2, cd: f.phase === 2 ? [.5, 1.1] : [.9, 1.8], cone: .75, far: 999 }; f.leash = 999; f.mk = f.body.nobell ? 1.3 : (ctx.W.tide > 1 ? 1 : .9);
    if (f.body.nobell && T > f.doneAt && !f.c && !f.dead) { f.goal ??= f.pits.filter(b => !b.used).sort((a, b) => a.pos.distanceTo(f.pos) - b.pos.distanceTo(f.pos))[0]; if (!f.goal) f.doneAt = 1e9; else { const g = f.goal.pos, dx = g.x - f.pos.x, dz = g.z - f.pos.z, l = Math.hypot(dx, dz), tm = l >= 2.6 && tomaru(f, 'kane', l, T); if (tm) sumi(f, 'kane'); if (tm && l > 5) { f.goal.used = 1; f.goal = null; /* 着けない鐘は諦めて、次へ */ } else if (l < 2.6 || tm) { if (Math.hypot(P.pos.x - g.x, P.pos.z - g.z) < 3.4 && !P.dead) { f.goal = null; f.doneAt = T + 13; f.open = 1; f.play('shatter'); ctx.A.clang?.(1); } else { f.goal.used = 1; f.goal.root.visible = false; f.goal = null; f.play('don'); f.body.nobell = false; f.bell = f.bmax * .5; f.phase = 1; } } else { o.cd = [9, 9]; f.cd = 9; o.move = f => { f.turn(Math.atan2(dx, dz) - PI / 2 * f.or, 3, dt); return [dx / l * 6.2, dz / l * 6.2]; }; } } } else if (f.cd > 5) f.cd = .5;
    // 右の罅を隠すように、左前を向け続ける
    if (!f.c && !f.goal && !f.body.nobell) f.offA = .42; else f.offA = 0; brain(f, dt, ctx, o);
  }
});
const IQ = new THREE.Quaternion(), QT = new THREE.Quaternion(), XA = v(1, 0, 0);

// 宙鮫：傷を負った者を追う。輪を描き、一度だけ霧に消えて、消えた側から来る。壁へ誘えば落ちて喘ぐ
def('drifter', {
  make(ctx, d) {
    const f = spawn(ctx, d, { kind: 'drifter', sc: 1.0, exact: 1, r: .55, h: 1.7, hp: 176, pz: 62, echo: 200, tough: 1, tr: 1.8, step: 0, view: 16, br: 1.0, swims: 1, leash: 46, body: (s, sc, t) => new ChainBody('c_drifter', s, sc, { tint: t, grain: 5, gamt: .0009, amp: .02, rise: .75, keep: .2, hover: .42, swim: .34, spring: 240 }) }); f.spd = 2; f.parts = ['head', 's1', 's3', 's5', 's7', 's9'].map((n, i) => ({ p: v(), n, r: [.24, .30, .32, .28, .20, .14][i], solid: 0 })); f.hold = () => { for (const q of f.parts) f.body.wp(q.n, q.p); };
    f.during = (c, dt) => { if (c.fog && f.t < c.fog[1]) { const k = 1 - Math.abs(f.t / c.fog[1] * 2 - 1); f.body.dis.value = .55 * k; for (let i = 0; i < 2; i++) ctx.FX.add({ x: f.pos.x + ctx.rnd(-1, 1), y: f.pos.y + ctx.rnd(.3, 1.4), z: f.pos.z + ctx.rnd(-1, 1) }, { x: 0, y: .1, z: 0 }, [.42, .47, .48, .22], .9, .9, 0, 1, .7); } else if (!f.dead) f.body.dis.value = 0; if (c.ride && f.t > c.ride[0] && f.t < c.ride[1] && !f.fl.wall) { const W = ctx.W, a = f.pos.clone().setY(f.pos.y + .9), b = a.clone().addScaledVector(FACE(f), 1.6); if (W.ray && W.ray(a, b, .2) < .8) { f.fl.wall = 1; ctx.A.slam?.(.4); ctx.shake(.3); f.open = 1; f.play('stag'); } } }; return f;
  }, ai(f, dt, ctx) {
    const { P, near, angTo, wrap } = ctx, wet = (ctx.waterDepth?.(f.pos) ?? 0) > .4; f.mk = (wet ? 1.5 : 1) * (P.hp < (P.max ?? 100) * .6 ? 1.15 : 1); const b = f.body; b.hov = (b.hov ?? 0) + ((f.c?.sink ? -.42 : 0) - (b.hov ?? 0)) * dmp(5, dt); if (!f.c && !f.dead) b.dis.value = 0;
    if (!f.aggro && !f.dead && !f.c) { f.face += .28 * f.or * dt; } brain(f, dt, ctx, { lo: 0, hi: 1, walk: 1.8, run: 4, side: 0, cd: [.8, 1.8], cone: 2.2, roam: 10, chores: ['rest'], move: (f, dt) => { const d = near(f, P), a = angTo(f, P), R0 = 6.2, tg = d > R0 + 2.5 ? a : a + f.or * (PI / 2 + cl((R0 - d) * .25, -.7, .7)); f.turn(tg, 1.9, dt); f.spd += cl(4.3 * f.mk - f.spd, -6 * dt, 5 * dt); return [Math.sin(f.face) * f.spd, Math.cos(f.face) * f.spd]; } });
  }
});

// ==== 主：臼背負い ====
// 背の上臼は三回りごとに噛んで一拍（0.95秒）止まる。回りと逆に回り込んでいた時だけ、その一拍に背へ刃が入り、臼が噛む（3.0秒）。潮で回る向きが変わる
class MillBody extends LimbBody { constructor(...a) { super(...a); this.ax = v(...this.info.axis); this.mill = 0; } extra() { this.rel('mill', QT.setFromAxisAngle(this.ax, this.mill)); this.b.mill.scale.setScalar(this.off ? .0001 : 1); } }
def('boss_ashi_usu', {
  asset: 'c_millback', more: ['c_millstone'], make(ctx, d) {
    const f = spawn(ctx, d, { kind: 'boss_ashi_usu', boss: 1, name: '挽き潰すもの', sc: 2.75, r: .40, h: 1.62, hp: 1650, pz: 150, echo: 2900, tough: 1, tr: 1.7, step: 1.3, quake: .18, br: .8, body: (s, sc) => new MillBody('c_millback', s, sc, { grain: 3, gamt: .0014, sss: .3, spring: 220, sway: .5, dip: .02, phase: [0, 1], steps: { reach: .28, time: .42, lift: .12 }, dangle: { g: 10, d: .95 } }) }); f.trail = new ctx.Trail(ctx.R.scene, [.62, .58, .5]); f.dir = 1; f.turns = 0; f.rate = 1.9; f.pause = 0; f.parts = [{ p: v(), r: .30 * f.sc }, { p: v(), r: .40 * f.sc, back: 1, solid: 0 }]; f.orb = 0;
    f.hold = () => { f.body.wp('body', f.parts[0].p); f.body.toWorld(f.body.at('chest', tv.copy(f.body.J.mill), tv), f.parts[1].p); };
    f.onHit = h => { if (f.dead) return h; const back = f.hitPart?.back; if (!back) return h; if (f.body.off) return { ...h, dm: h.dm * 1.2 }; const counter = f.orb * f.dir < -.25; if (f.pause > 0 && counter && !f.open) { ctx.A.clang?.(1.3); ctx.spark(h.at ?? f.pos, 30); f.pause = 0; f.comb = []; f.open = 1; f.play('jam'); f.jams = (f.jams ?? 0) + 1; return { ...h, dm: h.dm * 1.6, ps: 0, broke: 1 }; } ctx.spark(h.at ?? f.pos, 14); ctx.A.clang?.(.5); return { ...h, dm: h.dm * (f.pause > 0 ? .6 : .2), ps: h.ps * .3, blocked: 1 }; };
    f.cast = (k, tell) => { for (const [r, a] of [[2.6, -.7], [2.6, 0], [2.6, .7], [4.4, -.45], [4.4, .45]]) { const p = v(f.pos.x + Math.sin(f.face + a) * r, f.pos.y + .5, f.pos.z + Math.cos(f.face + a) * r); addProjectile({ k: 'zone', kind: 'rock', p, r: 1.25, tell, dm: 14 * f.dmg, ps: 18 }); } };
    f.stone = () => { const b = new Rig('c_millstone', ctx.R.scene, f.sc, { grain: 3, gamt: .0014 }); f.stones.push({ b, p: f.pos.clone().addScaledVector(FACE(f), 1.6), a: f.face, v: 0, r: 0, t: 0 }); return f.stones.at(-1); }; f.stones = []; f.shoot = () => { const s = f.stone(); s.v = 9.5; s.life = 2.3; f.body.off = true; f.backAt = ctx.T + 3.2; ctx.A.slam?.(.5); };
    f.o2 = f.dispose; f.dispose = () => { f.stones.forEach(s => s.b.dispose()); f.stones = []; f.o2(); }; return f;
  }, ai(f, dt, ctx) {
    const { P, T, near, wrap } = ctx, ar = f.arena ??= ctx.arena ?? { x: f.home.x, z: f.home.z, w: 15, l: 15, y: f.home.y }, b = f.body; if (near(f, P) > 170) { b.root.visible = false; return; } b.root.visible = true; f.dir = ctx.W.tide > 1 ? -1 : 1;
    // 遊び手が背のまわりをどちらへ回っているか（一秒ぶん）
    const th = Math.atan2(P.pos.x - f.pos.x, P.pos.z - f.pos.z); f.orb += (cl(wrap(th - (f.th0 ?? th)) / Math.max(dt, .001), -3, 3) - f.orb) * dmp(2.2, dt); f.th0 = th;
    if (!b.off && !f.dead) { if (f.pause > 0) f.pause -= dt; else { const w = f.rate * (f.c?.fast ? 2.1 : 1) * (f.c?.mill === 0 && f.t < 1.1 ? 0 : 1) * (f.sleep ? .5 : 1) * (f.open ? 0 : 1); b.mill += w * f.dir * dt; f.turns += w * dt; if (f.turns > 18.85) { f.turns = 0; f.pause = .95; ctx.A.slam?.(.12); ctx.A.tone?.(120, 90, .25, .06); } else if (Math.floor(f.turns * 1.3) !== Math.floor((f.turns - w * dt) * 1.3) && near(f, P) < 24) ctx.A.noise?.(.10, 320, 180, .03, 1); } }
    for (const s of f.stones) { s.t += dt; s.r += s.v / (.415 * f.sc) * dt; if (s.orbit) { s.a += s.w * dt; s.p.x = ar.x + Math.sin(s.a) * s.R; s.p.z = ar.z + Math.cos(s.a) * s.R; s.v = Math.abs(s.w) * s.R; } else { s.p.x += Math.sin(s.a) * s.v * dt; s.p.z += Math.cos(s.a) * s.v * dt; } s.p.y = gy(s.p.x, s.p.z, ar.y + 2); const hd = s.orbit ? s.a + PI / 2 * Math.sign(s.w) : s.a; b_set(s, hd, f.sc); const q = Math.hypot(P.pos.x - s.p.x, P.pos.z - s.p.z); if (q < .75 + P.r && s.v > 1 && !(s.hitT > T) && !P.dead) { s.hitT = T + 1.2; ctx.hurtMe((s.orbit ? 24 : 34) * f.dmg, 60, s.p, 1); } if (s.orbit && !f.dead && Math.hypot(f.pos.x - s.p.x, f.pos.z - s.p.z) < 1.7 && !(s.selfT > T)) { s.selfT = T + 11; f.open = 1; f.comb = []; f.play('jam'); f.hp = Math.max(1, f.hp - 60); ctx.A.slam?.(.9); ctx.shake(.6); } if (Math.random() < dt * 18) ctx.dust(s.p, 2, .8); }
    f.stones = f.stones.filter(s => s.orbit || s.t < s.life || (s.b.dispose(), false)); if (b.off && f.phase === 1 && T > f.backAt && !f.c) b.off = false;
    if (f.sleep) { f.mood = t => { t.set(MC.boss_ashi_usu.wake.ks[0].p); }; f.anim(dt); if (!P.dead && Math.abs(P.pos.x - ar.x) < ar.w - 1 && Math.abs(P.pos.z - ar.z) < ar.l - 1 && near(f, P) < 27) { f.sleep = 0; f.mood = null; f.aggro = 1; ctx.startFight?.(f); f.play('wake'); } return; }
    if (f.phase === 1 && f.hp < f.max * .5 && !f.c) { f.phase = 2; f.comb = []; f.play('unstone'); b.off = true; const s = f.stone(); s.orbit = 1; s.a = Math.atan2(f.pos.x - ar.x, f.pos.z - ar.z); s.R = Math.min(ar.w, ar.l) * .58; s.w = .62 * f.dir; s.hitT = T + 2.5; s.selfT = T + 4; }
    f.leash = 999; brain(f, dt, ctx, { lo: .5, hi: 2.0, walk: 1.7, run: 3.1, dash: 3, side: .6, cd: f.phase === 2 ? [.6, 1.3] : [.9, 1.8], cone: .7, far: 999 });
  }
});
const b_set = (s, hd, sc) => { const b = s.b; b.pos.copy(s.p); b.pos.y += .415 * sc; b.face = hd; QT.setFromAxisAngle(XA, s.r); b.set('body', b.J.body, QT.multiply(QZ)); b.end(); }, QZ = new THREE.Quaternion().setFromAxisAngle(v(0, 0, 1), PI / 2);
for (const f of [jobs, beasts]) f({ def, spawn, brain, run, finish, later, gy, FACE, STC, MC, CC, addProjectile, CrabBody, RollerBody, SpiderBody, BellBody, LimbBody, ChainBody, WingBody, SoftBody, FlockBody, RiderBody });
// 裏の道の、動けない者（ura.js、docs/126）
ura({ def, spawn, finish, STC, MC, CC, gy });
