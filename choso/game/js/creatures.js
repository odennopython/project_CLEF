// 図鑑の獣。foes.js と同じ口：register(ctx) → FOES[種類].make(ctx,def) / ai(f,dt,ctx)、update(dt,ctx)、clear()
// 骨組みの解き方は rigs/*.js、動きは moves_creatures.js。ここは頭（間合い・選び方・暮らし）と、体ごとの当たり
import { THREE } from './engine.js';
import { loadRig, hasRig, evalClip, cl, ss, dmp } from './rigs/core.js';
import { CrabBody } from './rigs/crab.js';
import { addProjectile } from './foes.js';
import { STC, MC, CC } from './moves_creatures.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), PI = Math.PI;
const NEED = new Set(); let C = null; const live = new Set();
export const FOES = {};
/** 種類を一つ登録する。素材の無い種類は make が投げる（黙って別の姿にしない） */
function def(k, o) { const a = o.asset === undefined ? 'c_' + k : o.asset; if (a) NEED.add(a); FOES[k] = { make: (ctx, d) => { if (a && !hasRig(a)) throw Error(`獣の素材 ${a} が読めていない`); return o.make(ctx, d); }, ai: o.ai, state: 'candidate' }; }
export async function register(ctx) {
  C = ctx; patchStrike(ctx.Actor); const r = await Promise.allSettled([...NEED].map(loadRig)); r.forEach((x, i) => x.status === 'rejected' && console.warn('獣', [...NEED][i], x.reason.message));
}
/** 大きい体・長い体は、球の集まりで当たりを取る（f.parts=[{p,r}]）。無い相手は今までどおり */
function patchStrike(A) {
  const P = A.prototype; if (P.strike.parts) return; const old = P.strike; const T = v();
  P.strike = function (list, on) {
    const a = this.pa, e = this.pb, g = this.body.grip, t = this.body.tip, big = on && a ? list.filter(o => o.parts && !o.dead && !this.hitSet.has(o)) : null;
    if (big?.length) for (const o of big) { const rr = this.c?.rad ?? .13; let h = null; for (let s = 1; s <= 4 && !h; s++) for (let i = 0; i <= 6 && !h; i++) { const u = i / 6, f = s / 4; T.set((a.x + (g.x - a.x) * f) * (1 - u) + (e.x + (t.x - e.x) * f) * u, (a.y + (g.y - a.y) * f) * (1 - u) + (e.y + (t.y - e.y) * f) * u, (a.z + (g.z - a.z) * f) * (1 - u) + (e.z + (t.z - e.z) * f) * u); for (const q of o.parts) if (!q.off && T.distanceToSquared(q.p) < (q.r + rr) ** 2) { h = T.clone(); o.hitPart = q; break; } } if (h) { this.hitSet.add(o); on(o, h); } }
    return old.call(this, big?.length ? list.filter(o => !o.parts) : list.filter(o => !o.parts), on);
  }; P.strike.parts = 1;
}
const gy = (x, z, y = 1e4) => C.W.ground(x, z, y), FACE = f => v(Math.sin(f.face), 0, Math.cos(f.face));

// ---------- 生まれる ----------
export function spawn(ctx, d, o) {
  const { Actor, R, rnd } = ctx, lv = ctx.level?.(d.site) ?? 1, sc = o.sc * (o.boss || o.exact ? 1 : rnd(.94, 1.06)), k = o.kind;
  const f = new Actor({ x: d.x, z: d.z, sc, st: STC[k], face: d.a ?? rnd(-3, 3), ph0: rnd(0, 6), br: o.br ?? 1.6, kind: k, r: o.r * sc, h: o.h * sc, metal: o.metal }); if (d.y !== undefined) f.pos.y = d.y;
  f.body = o.body(R.scene, sc, o.boss ? 1 : rnd(.86, 1.12)); f.max = f.hp = Math.round(o.hp * lv); f.pz = f.poise = o.pz; f.echo = Math.round(o.echo * lv ** 1.6); f.dmg = 1 + (lv - 1) * .7; f.cd = rnd(.4, 1.2); f.or = rnd() < .5 ? 1 : -1; f.def = d; f.fl = {}; f.fln = 0; f.view = o.view ?? 15; f.tough = o.tough; f.cn = ''; f.tr = o.tr ?? 3; f.leash = o.leash ?? 34; f.wade = o.wade ?? .7; f.life = rnd(3, 9); f.lookT = 0; f.comb = []; f.swims = o.swims;
  if (o.boss) { f.boss = true; f.name = o.name; f.end = o.end; f.sleep = 1; f.phase = 1; } if (d.path) f.path = d.path.map(p => [(d.site?.x ?? 0) + p[0], (d.site?.z ?? 0) + p[1]]);
  f.clips = { hurt: 'hurt', stag: 'stag', die: 'die' }; const M = MC[k], pl = f.play.bind(f);
  f.play = (c, b) => { if (c === 's_die' || c === 'b_die' || c === 'die') { f.comb = []; return pl(M.die, b); } if (c === 'b_stag') { f.open = 1; f.comb = []; return pl(M.stag, b); } if (c === 's_hurt') { if (f.c?.open) return ctx.P.cn === 'crit' ? (f.open = 0, pl(M.hurt, b)) : undefined; if (f.poise >= f.pz) { f.open = 1; f.comb = []; ctx.A.clang?.(.7); return pl(M.stag, b); } if (f.tough || ++f.fln > 2) return; return pl(M.hurt, b); } const q = typeof c === 'string' ? M[c] : c; if (!q) throw Error(`${k} に技 ${c} が無い`); return pl(q, b); };
  // 動きの一コマ：技 → 構え → 体へ。歩きは体の側が足場から作る
  f.anim = dt => { if (f.c) { f.t += dt; evalClip(f.c, f.t, f.from, f.buf); if (!f.c.hold && f.t >= f.c.len) { f.from.set(f.buf); f.c = null; f.cn = ''; f.bl = .16; } } if (!f.c) { const g = f.bl > 0 ? dmp(12, dt) : dmp(18, dt); f.bl -= dt; f.tmp.set(f.st); f.mood?.(f.tmp, dt); for (let i = 0; i < f.buf.length; i++) f.buf[i] += (f.tmp[i] - f.buf[i]) * g; } const c = f.c, seg = c?.hit2 && f.t > (c.hit[1] + c.hit2[0]) / 2 ? c.seg2 ?? c.seg : c?.seg; f.body.apply(f.buf, f.pos, f.face, (x, z, y) => C.W.ground(x, z, y), dt, { busy: !!f.c, br: f.br, seg, look: f.lookY ?? 0, f }); if (f.sg !== seg) { f.sg = seg; f.pa?.copy(f.body.grip); f.pb?.copy(f.body.tip); } f.hold?.(dt); };
  const st = ctx.steps?.(o.step ?? .5, 1); if (f.body.steps) f.body.steps.on = q => { const di = Math.hypot(q.w.x - ctx.P.pos.x, q.w.z - ctx.P.pos.z); if (di > 26) return; f.sl = ctx.T - (f.slT ?? -9) > .07; if (f.sl) { f.slT = ctx.T; st?.call({ pos: q.w, sc }, 1); if (o.quake && di < 16) ctx.shake(o.quake * (1 - di / 16)); } };
  f.dispose = () => { live.delete(f); o.dispose?.(f); }; live.add(f); f.anim(1 / 60); return f;
}
// ---------- 技の進行 ----------
function run(f, dt, ctx) {
  const { P, inW, wrap, angTo, near, A } = ctx, c = f.c, d = near(f, P), sd = c.side ? c.side * PI / 2 : 0, a = angTo(f, P) - sd; let vx = 0, vz = 0;
  if (c.track && f.t < c.track) f.turn(a, (c.tr ?? f.tr) * (f.t > c.track - .25 ? .6 : 1), dt); if (inW(f.t, c.track2)) f.turn(a, c.tr ?? f.tr, dt);
  let s = f.mvs(dt); const dir = f.cn === 'hurt' || c === MC[f.kind].hurt ? angTo(P, f) + PI : f.face + sd; if (!c.touch && s > 0 && d < P.r + f.r + .25) s = 0; vx = Math.sin(dir) * s; vz = Math.cos(dir) * s;
  if (c.jump) { const [t0, t1, h, off = 2.2] = c.jump, y0 = f.arena?.y ?? gy(f.pos.x, f.pos.z, f.pos.y + 1); if (f.t >= t0 && f.t < t1) { if (!f.air) { f.air = 1; f.jv = cl((d - off) / (t1 - t0), 0, 16); A.swing?.(2.2, .7); ctx.dust(f.pos, 12, 1.4); } const u = (f.t - t0) / (t1 - t0); f.pos.y = y0 + h * 4 * u * (1 - u); vx = Math.sin(f.face) * f.jv; vz = Math.cos(f.face) * f.jv; } else if (f.air && f.t >= t1) { f.air = 0; f.pos.y = y0; } }
  const once = (k, t) => t !== undefined && f.t >= t && !f.fl[k] && (f.fl[k] = 1);
  if (once('b', c.boom?.[0])) { const [, fw, r, dm, ps] = c.boom, q = f.pos.clone().addScaledVector(FACE(f), fw * f.sc); if (c.boomAt) q.copy(f.body.tip); q.y = gy(q.x, q.z, f.pos.y + 1.4) + .08; const k = cl(1.3 - d / 20, 0, 1); A.slam?.(k * (c.loud ?? .6)); ctx.shake((c.quake ?? .35) * k); ctx.dust(q, 18, 1.2 * Math.sqrt(f.sc)); if (ctx.waterDepth?.(q) > .02) ctx.splash(q, 26, 1.6); if (r > 1.4) ctx.ring(q, r * 1.25, 9, 0); if (dm && !f.hitSet.has(P) && Math.hypot(P.pos.x - q.x, P.pos.z - q.z) < r * f.sc + P.r && Math.abs(P.pos.y - q.y) < 2 && ctx.hurtMe(dm * f.dmg, ps ?? 40, q, 0)) f.hitSet.add(P); }
  if (once('r', c.ring?.[0])) { const [, mx, sp, dm] = c.ring; A.bell?.(.6); ctx.shake(.3); ctx.ring(f.pos.clone().setY(gy(f.pos.x, f.pos.z, f.pos.y + 1) + .1), mx, sp, dm * f.dmg); }
  if (c.touch) { const on = inW(f.t, c.hit) || inW(f.t, c.hit2); if (on && !f.fl.tw) { f.fl.tw = 1; A.swing?.(1.8, .8); } if (on && !f.hitSet.has(P) && !P.dead && Math.abs(P.pos.y - f.pos.y) < f.h) { const T = f.parts && !c.round ? f.parts.some(q => !q.off && q.p.distanceTo(tv.set(P.pos.x, cl(q.p.y, P.pos.y + .1, P.pos.y + P.h), P.pos.z)) < q.r + P.r) : d < c.touch * f.sc + P.r; if (T) { const h = inW(f.t, c.hit) ? c.hit : c.hit2; f.hitSet.add(P); ctx.hurtMe(h[2] * f.dmg, h[3], f.pos, h[3] >= 50); } } if (on && Math.random() < dt * 24) ctx.dust(f.pos, 2, .7); }
  if (once('s', c.shoot?.[0])) f.shoot?.(c.shoot[1], ctx); if (once('c', c.cast?.[0])) f.cast?.(c.cast[1], c.cast[2], ctx); if (once('l', c.call?.[0])) f.call?.(ctx); if (once('roar', c.roar)) { A.roar?.(); ctx.shake(.7); } f.during?.(c, dt, ctx);
  if (c.chain && f.t > c.chain && f.comb.length) f.play(f.comb.shift()); f.open = c.open && inW(f.t, c.open) ? 1 : 0; return [vx, vz];
}
const tv = v();
// ---------- 頭 ----------
function pick(f, L, ctx) { const { P, near, angTo, wrap, T } = ctx, g = near(f, P) - f.r - P.r, bh = Math.abs(wrap(angTo(f, P) - f.face)) > 1.9, o = L.filter(o => g >= o.near && g <= o.far && (!o.p || f.phase === o.p) && (o.q === 'behind' ? bh : !bh || o.any) && (!o.cool || T - (f.ct?.[o.c[0]] ?? -99) > o.cool) && (!o.if || o.if(f, ctx)) && (L.length < 3 || o.c.join() !== f.last)); if (!o.length) return null; let r = Math.random() * o.reduce((s, x) => s + x.w, 0); for (const x of o) if ((r -= x.w) <= 0) { f.last = x.c.join(); if (x.cool) (f.ct ??= {})[x.c[0]] = T; return x.c; } return null; }
const busy = (f, ctx) => ctx.foes.filter(o => o !== f && !o.boss && !o.dead && (o.c?.hit || o.c?.cast || o.c?.shoot || o.c?.boom)).length;
export function gate(f, ctx, far = 62) { const { P, W } = ctx, hid = !f.arena && !f.swims && f.home.y < W.tide - .35 && W.tide > 0; if (hid) { f.hid = true; f.body.root.visible = false; return false; } if (f.hid && !f.under) f.hid = false; const d = ctx.near(f, P); if (d > far) { f.body.root.visible = false; return false; } f.body.root.visible = !f.under; f.body.mesh.castShadow = d < 34; return true; }
function sense(f, ctx) {
  const { P, W, near, angTo, wrap } = ctx, d = near(f, P); f.lookY = f.aggro || d < 11 ? cl(wrap(angTo(f, P) - f.face), -1.2, 1.2) : (f.lookY ?? 0) * .97;
  if (!f.aggro && !P.dead) { const s = Math.abs(wrap(angTo(f, P) - f.face)); if ((d < f.view && s < 1.25 || d < Math.max(4.2, f.r + 3)) && Math.abs(P.pos.y - f.pos.y) < 9 && (!W.ray || W.ray(f.pos.clone().setY(f.pos.y + Math.max(.8, f.h * .7)), P.pos.clone().setY(P.pos.y + 1.4), .1) > .96)) { f.aggro = 1; f.cd = Math.max(f.cd, .6); if (f.c?.idle) { f.from.set(f.buf); f.c = null; } ctx.A.growl?.(1.3 / Math.sqrt(f.sc), .35); for (const o of ctx.foes) if (!o.boss && !o.under && near(o, f) < 7) o.aggro = 1; } }
  if (f.aggro && (P.dead || Math.hypot(f.pos.x - f.home.x, f.pos.z - f.home.z) > f.leash)) { f.aggro = 0; f.back = 1; }
}
/** 誰も見ていない時の暮らし：道を回る、ときどき自分の仕事をする */
function calm(f, dt, ctx, o) {
  const go = (x, z, sp) => { const hx = x - f.pos.x, hz = z - f.pos.z, l = Math.hypot(hx, hz); if (l < .8) return null; const a = Math.atan2(hx, hz) - (o.crab ? f.or * PI / 2 * .8 : 0); f.turn(a, 1.6, dt); return [hx / l * sp, hz / l * sp]; };
  if (f.back) { const r = go(f.home.x, f.home.z, o.walk); if (r) return r; f.back = 0; f.hp = f.max; }
  f.life -= dt; if (f.life < 0 && o.chores) { f.life = ctx.rnd(5, 13); f.play(o.chores[Math.random() * o.chores.length | 0]); return [0, 0]; }
  if (f.path?.length) { const p = f.path[f.pi ??= 0], r = go(p[0], p[1], o.walk * .6); if (r) return r; f.pi = (f.pi + 1) % f.path.length; } else if (o.roam) { f.goal ??= [f.home.x + ctx.rnd(-o.roam, o.roam), f.home.z + ctx.rnd(-o.roam, o.roam)]; const r = f.life > 2.5 ? null : go(...f.goal, o.walk * .55); if (r) return r; if (f.life <= 2.5) f.goal = null; }
  f.face += Math.sin(ctx.T * .35 + f.ph0) * .10 * dt; return [0, 0];
}
function space(f, dt, ctx, o) { const { P, near, angTo } = ctx, d = near(f, P) - f.r - P.r, a = angTo(f, P); f.turn(a, f.tr, dt); const go = d > o.hi ? 1 : d < o.lo ? -(o.bk ?? .6) : 0, s = (d > o.hi + (o.dash ?? 4) ? o.run : o.walk) * (f.mk ?? 1), si = d < o.hi + 3 ? o.side * f.or * (Math.sin(ctx.T * .6 + f.ph0) > -.3 ? 1 : 0) : 0; return [Math.sin(a) * go * s + Math.cos(a) * si, Math.cos(a) * go * s - Math.sin(a) * si]; }
function finish(f, dt, ctx, vx, vz) {
  const { near, W, T, P } = ctx; for (const o of ctx.foes) if (o !== f && !o.dead && !o.under) { const q = near(f, o), m = f.r + o.r + .2; if (q < m && q > .01) { vx += (f.pos.x - o.pos.x) / q * 1.4; vz += (f.pos.z - o.pos.z) / q * 1.4; } }
  if (!f.boss && !f.swims && (W.raw?.(f.pos.x + vx * .3, f.pos.z + vz * .3) ?? 0) < W.tide - f.wade) vx = vz = 0; f.go(dt, vx, vz); if (f.arena) { const a = f.arena; f.pos.x = cl(f.pos.x, a.x - a.w + f.r, a.x + a.w - f.r); f.pos.z = cl(f.pos.z, a.z - a.l + f.r, a.z + a.l - f.r); }
  f.anim(dt); if (!f.c?.touch) ctx.atkFoe(f, f.c); if (f.trail && !ctx.inW(f.t, f.c?.hit) && !ctx.inW(f.t, f.c?.hit2)) f.trail.push(false, f.body.mid, f.body.tip); if (T - (f.pzT ?? 0) > 4) f.poise = f.pz; if (f.open && !f.c?.open) f.open = 0; if (f.wake) { f.wake = 0; if (f.c?.open) f.t = Math.max(f.t, f.c.len - .7); }
  if (f.q?.length) f.q = f.q.filter(e => { if (T < e.t) return true; e.fn(); return false; });
  if (f.parts && !f.dead && !P.dead) for (const q of f.parts) if (!q.off && q.solid !== 0 && P.pos.y < q.p.y + q.r && P.pos.y + P.h > q.p.y - q.r) { const x = P.pos.x - q.p.x, z = P.pos.z - q.p.z, l = Math.hypot(x, z), m = q.r + P.r * .8; if (l < m && l > .01) { P.pos.x += x / l * (m - l) * .5; P.pos.z += z / l * (m - l) * .5; } }
}
export function brain(f, dt, ctx, o) {
  if (!gate(f, ctx, o.far)) return; sense(f, ctx); const { P, wrap, angTo, rnd } = ctx; let r;
  if (f.c) r = run(f, dt, ctx); else if (!f.aggro) r = calm(f, dt, ctx, o); else { f.cd -= dt; if (f.cd <= 0 && !P.dead && (f.boss || busy(f, ctx) < 2)) { let c = pick(f, CC[f.kind], ctx); if (c && (o.anyface || Math.abs(wrap(angTo(f, P) - f.face)) < (o.cone ?? .6))) { c = c.map(n => f.alias?.(n, ctx) ?? n); f.comb = c.slice(1); f.play(c[0]); f.fln = 0; f.or = Math.random() < .5 ? 1 : -1; f.cd = rnd(...o.cd) / (f.mk ?? 1); r = [0, 0]; } } r ??= o.move ? o.move(f, dt, ctx) : space(f, dt, ctx, o); }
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
