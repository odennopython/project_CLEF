// 主を葬る道の骨（docs/27-core.md）。もの → だれか → 葬られた、を六つの地の主にも通す。瞬間の作られ方と、葬る一手は、一人ずつ別のファイルで決める
//  ここにあるのは、誰でも同じでなければ困る事だけ：
//   ・体力55%で殻が割れ、人が出る。それまでは半分から先へ減らない（だれか分からないまま終わらない。力で倒しても記録1が残る）
//   ・who.id は主の種の名。葬れば S.who=2・S.slain、力で倒せば S.who=1・S.slain（土地の変わり方は 'laid:' と 'slain:' で分かれる）
//   ・葬られた体は、倒れる代わりに自分の動き（lay）をする。持っていた物は手を離れて、床に寝る
import { THREE } from './engine.js';
import { keep } from './mure.js';
import { stagger } from './kara.js';
const V3 = THREE.Vector3, v = (x = 0, y = 0, z = 0) => new V3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), cl = (x, a, b) => Math.min(b, Math.max(a, x));
let due = [], live = null; // live：いま向き合っている主
export const later = (t, f) => due.push({ t, f });
export const snd = (ctx, n, at, o) => ctx.A.play?.(n, { p: at.clone ? at.clone() : at, ...o });
export const now = () => live;
/** 主のための音（nushi/…）。素材がまだ無い間は、代わりの音で鳴らす */
export const oto = (ctx, n, at, o, n2, o2) => ctx.A.has?.(n) ? snd(ctx, n, at, o) : snd(ctx, n2, at, { ...o, ...o2 });
/** 主に、葬る道を足す。o：{ see, who, end, ware（殻が割れる動き。crack 秒）, lay（葬られる動き。put 秒に持ち物を置く）, make, think, after, hit, use, dead } */
export function hito(E, k, o) {
  const F = E.FOES[k], mk = F.make, ai0 = F.ai;
  F.make = (ctx, d) => {
    const f = mk(ctx, d); f.kind = k; f.who = d.who ?? { id: k, see: o.see, who: o.who, name: '〔仮〕' }; f.h8 = { t0: -99, n: 0, sign: 0 };
    const h0 = f.onHit; f.onHit = h => { let r = h0 ? h0(h) ?? h : h; r = o.hit?.(f, r, ctx) ?? r; return keep(f, r); };
    const pl = f.play; f.play = (c, b) => { if (f.laid && (c === 's_die' || c === 'b_die' || c === f.clips?.die)) return pl.call(f, o.lay, b); return pl.call(f, c, b); };
    stagger(f, ctx); const ds = f.dispose; f.dispose = () => { f.h8.put?.removeFromParent(); o.free?.(f, ctx); ds?.call(f); if (live?.f === f) live = null; }; o.make?.(f, ctx); return f;
  };
  F.ai = (f, dt, ctx) => {
    const { P, T } = ctx; if (f.sleep) { o.sleep?.(f, dt, ctx); return ai0(f, dt, ctx); } live = { f, ctx, o }; f.hush = 0; P.still8 = !P.c && Math.hypot(P.vx ?? 0, P.vz ?? 0) < .7 ? (P.still8 ?? 0) + dt : 0;
    const h = f.h8; h.sk = !f.bare && f.hp <= f.max * .502 ? (h.sk ?? 0) + dt : 0; const soko = h.sk > 3.8 && P.cn !== 'crit'; if (soko && f.phase === 1 && !f.under) f.phase = 2; // 半分で止まったら、3.8秒のうちに必ず人が出る。いま開いている隙は取り上げない（崩し続けられて、終わらなくなるのを防ぐ）
    if (f.phase === 2 && !f.bare && f.cn !== o.ware && !f.air && !f.under && (soko || !f.c?.open) && !(f.c?.hit && f.t < f.c.hit[1]) && !(f.c?.cast && f.t < f.c.cast[0])) { f.comb = []; f.open = 0; f.play(o.ware); }
    if (f.cn === o.ware && f.t > f.c.crack && !f.fl.k) { f.fl.k = 1; f.bare = 1; const h = f.body.wp('head', v()); E.shatter(ctx, h.clone().setY(h.y - .4 * f.sc / 2), .5, 14, E.MT.saltbit, 2.0); snd(ctx, 'world/salt_spike', h, { dB: 0, r: .85 }); snd(ctx, 'breath/gasp', h, { dB: 2, r: o.vo ?? .8 }); for (let i = 0; i < 36; i++) ctx.FX.add(f.body.wp(i % 3 ? 'head' : 'chest', v()), { x: rnd(-1.7, 1.7), y: rnd(-.2, 2.3), z: rnd(-1.7, 1.7) }, [.64, .62, .57, .8], rnd(.010, .034), rnd(.6, 1.2), -6); ctx.WHO?.know(f.who.id); if (o.st) f.st = o.st; o.bare?.(f, ctx); }
    if (o.think?.(f, dt, ctx) !== 1) ai0(f, dt, ctx); o.after?.(f, dt, ctx);
  };
}
/** 葬る。剣でなくても、ここを通る */
export function lay(f, ctx, end) { if (f.dead) return; if (end) f.end = end; f.calm = 1; f.hush = 1; ctx.killFoe(f); }
/** 持ち物が手を離れて、床に寝る */
export function put(f, ctx, y, n = 'impact/metal_hammer', r = .6) { const w = f.body.weapon; if (!w || f.h8.put) return; f.h8.put = w; ctx.R.scene.attach(w); const q0 = w.quaternion.clone(), p0 = w.position.clone(), d = v(0, 1, 0).applyQuaternion(q0), flat = v(d.x, 0, d.z); if (flat.lengthSq() < 1e-4) flat.set(Math.cos(f.face), 0, -Math.sin(f.face)); flat.normalize(); const q1 = new THREE.Quaternion().setFromUnitVectors(d, flat).multiply(q0), t0 = ctx.T; f.h8.lie = T => { const k = cl((T - t0) / .55, 0, 1), e = k * k; w.quaternion.slerpQuaternions(q0, q1, e); w.position.lerpVectors(p0, v(p0.x, y, p0.z), e); if (k === 1) { f.h8.lie = null; snd(ctx, n, w.position, { dB: 0, r }); } }; }
/** 剣で葬る瞬間：動きの look の間だけ。止めの一撃が始まったら、終わるまで動きを止めて待つ */
export function hush(f, ctx) { const { P } = ctx, L = f.c?.look; if (!f.bare || !L) return; const on = P.crit === f && P.cn === 'crit'; if (on && f.t > L[1] - .1) f.t = L[1] - .1; if (on || f.t > L[0] && f.t < L[1]) f.hush = 1; }
/** 剣でない手：主の前で剣を止めて立つと、手元に言葉が出る。o：{ s, r, ok(f, ctx), clip, t, f(f, ctx) } */
const BTN = { x: 0, z: 0, r: 4, s: '', ok() { const L = live, o = L?.o.use, f = L?.f; if (!o || f.dead || !f.bare) return false; const P = L.ctx.P; return !P.c && !P.cl && (P.still8 ?? 0) > .3 && !!o.ok(f, L.ctx); }, f() { const { f, ctx, o: { use: o } } = live, P = ctx.P; P.play(o.clip); P.face = ctx.angTo(P, f); snd(ctx, 'foley/cloth', P.pos, { dB: -6 }); f.h8.act = 1; later(ctx.T + (o.t ?? .7), () => { if (!f.dead && !P.dead && P.cn === o.clip) o.f(f, ctx); f.h8.act = 0; }); } };
export const button = BTN;
/** 毎コマ。倒れた後も続く */
export function update(dt, ctx) {
  const { T } = ctx; if (due.length) { const L = due.filter(q => q.t <= T); due = due.filter(q => q.t > T); for (const q of L) q.f(); }
  const f = live?.f, u = live?.o.use; ctx.uses ??= []; if (u && f) { BTN.x = f.pos.x; BTN.z = f.pos.z; BTN.r = f.r + u.r; BTN.s = u.s; if (!ctx.uses.includes(BTN)) ctx.uses.push(BTN); } if (!f?.dead) return; if (f.laid && f.cn === live.o.lay && f.c?.put && f.t > f.c.put && !f.h8.put) { const q = f.body.weapon?.getWorldPosition(v()) ?? f.pos; put(f, ctx, ctx.W.ground(q.x, q.z, f.pos.y + 1.2) + (live.o.putY ?? .1), live.o.putS, live.o.putR); }; f.h8.lie?.(T); live.o.dead?.(f, dt, ctx);
}
export function clear() { due = []; live = null; }
