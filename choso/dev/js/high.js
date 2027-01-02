// 高い所・壁に居る遊び手への応じ方。住人・雑兵・射手が同じ一つの決まりで動く。見失って棒立ちにならない。
//  見上げる → 見える所まで下がって石を投げる ／ 真下で待ち、足が届けば払う ／ 上へ回る道を探して歩き、縁から石を落とす・上で待つ
//  気づく側：壁を登る手足の音は、頭の上でも聞こえる（hear）
// 使い方：毎コマ、技を進める前に const r = high(f, dt, ctx)。null でなければ、それが今コマの速度 [vx, vz]。体の動きと当たりは呼ぶ側がいつもどおり進める
import { motsu } from './ochiru.js'; import { uteru } from './yasashisa.js';
import { THREE } from './engine.js';
import { MF } from './moves_foes.js';
import { pose } from './char.js';
const V3 = THREE.Vector3, cl = (x, a, b) => Math.min(b, Math.max(a, x)), S = Math.sin, C = Math.cos;
const CELL = .7, R = .30;
let jobs = [], lastThrow = -9, E = null;
export const setup = o => { E = o; };
export const reset = () => { jobs = []; lastThrow = -9; tok = new Set(); tokT = -9; };

// ---- 道を探す。床・段・坂・建物の箱を、敵が実際に歩く決まり（W.move）で確かめる。一コマに少しずつ ----
const tmp = new V3();
// 一升を三つに刻む（飛ばすと、段の横腹を登れると思い込む）
function walkTo(W, a, x, z) { tmp.set(a.x, a.y, a.z); const dx = (x - a.x) / 3, dz = (z - a.z) / 3; for (let i = 1; i < 4; i++) { W.move(tmp, dx, dz, R); if (Math.hypot(tmp.x - a.x - dx * i, tmp.z - a.z - dz * i) > .16) return null; const y = W.ground(tmp.x, tmp.z, tmp.y); if (y - tmp.y < -1.6) return null; tmp.y = y; } return { x: tmp.x, y: tmp.y, z: tmp.z }; }
// 確かめた升を覚える：遊び手が動くたびに道を引き直すので、同じ升から同じ隣へ、何度も体を動かして確かめていた。潮が動いた時と、12 秒ごとに忘れる（戸や橋が動いた時のため）
const OBOE = { m: new Map(), T: -99, tide: 0, W: null, n: 0 };
function tonari(ctx, n, gx, gz, i, k) { const W = ctx.W, O = OBOE; if (O.W !== W || ctx.T - O.T > 12 || ctx.T < O.T || Math.abs((W.tide ?? 0) - O.tide) > .3 || O.m.size > 40000) { O.m.clear(); O.W = W; O.T = ctx.T; O.tide = W.tide ?? 0; }
  const x = (gx + i) * CELL, z = (gz + k) * CELL; if (!n.p) { O.n++; return walkTo(W, n, x, z); } const key = (((gx & 4095) * 4096 + (gz & 4095)) * 9 + (i + 1) * 3 + k + 1) * 64 + (Math.floor(n.y * 4) & 63); let q = O.m.get(key); if (q === undefined) { O.n++; O.m.set(key, q = walkTo(W, n, x, z)); } return q; }
export function route(ctx, from, to, o = {}) {
  const h = n => Math.hypot(n.x - to.x, n.z - to.z) + 1.6 * Math.abs(n.y - to.y), s = { x: from.x, y: from.y, z: from.z, g: 0, p: null }; s.f = h(s);
  const j = { heap: [s], seen: new Map(), n: 0, max: o.max ?? 3000, tol: o.tol ?? .9, to, best: s, done: 0, path: null, h }; jobs.push(j); return j;
}
const push = (H, n) => { let i = H.length; H.push(n); while (i) { const p = (i - 1) >> 1; if (H[p].f <= n.f) break; H[i] = H[p]; i = p; } H[i] = n; };
const pop = H => { const r = H[0], n = H.pop(); if (H.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1].f < H[c].f) c++; if (H[c].f >= n.f) break; H[i] = H[c]; i = c; } H[i] = n; } return r; };
const back = n => { const L = []; for (let q = n; q; q = q.p) L.unshift([q.x, q.z, q.y]); return L; };
/** kado：一コマに新しく確かめる升の数。覚えている升は、ほとんど掛からない */
export function stepRoutes(ctx, kado = 88) {
  if (!jobs.length) return; OBOE.n = 0; for (const j of jobs) j.fr = (j.fr ?? 0) + 1; let budget = 66; const owari = performance.now() + 2; while (budget > 0 && OBOE.n < kado && jobs.length && (budget > 58 || performance.now() < owari /* 升の数だけで切ると、階段や箱の多い所で一コマ 7ms を越えた */)) { const j = jobs[0]; if (j.done) { jobs.shift(); continue; }
    const n = j.heap.length ? pop(j.heap) : null; if (!n || j.n > j.max) { j.done = 1; j.path = null; j.part = back(j.best); jobs.shift(); globalThis.MICHI9?.(j); continue; } if (n.off) continue;
    j.n++; budget--; if (Math.hypot(n.x - j.to.x, n.z - j.to.z) < j.tol && Math.abs(n.y - j.to.y) < 1.0) { j.done = 1; j.path = back(n); jobs.shift(); globalThis.MICHI9?.(j); continue; }
    if (j.h(n) < j.h(j.best)) j.best = n; const gx = Math.round(n.x / CELL), gz = Math.round(n.z / CELL);
    for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) { if (!i && !k) continue; const id = (gx + i) * 8192 + gz + k, L = j.seen.get(id) ?? [], g0 = n.g + CELL * Math.hypot(i, k) * .97; if (L.some(o => o.g <= g0 + .02 && Math.abs(o.y - n.y) < 1.0)) continue; const q = tonari(ctx, n, gx, gz, i, k); if (!q || ctx.waterDepth(q) > .6) continue; const g = n.g + Math.hypot(q.x - n.x, q.z - n.z) + 1.2 * Math.max(0, q.y - n.y), o = L.find(o => Math.abs(o.y - q.y) < .9); if (o && o.g <= g + .01) continue; if (o) { o.off = 1; L.splice(L.indexOf(o), 1); } const m = { x: q.x, y: q.y, z: q.z, g, p: n, f: 0 }; m.f = g + 1.25 * j.h(m); L.push(m); j.seen.set(id, L); push(j.heap, m); }
  }
}

// ---- 一度に攻めるのは二体まで。残りは 3.2〜4.8m で囲み、互いに離れながら、背の側へ回り込む ----
const FAR = { archer: 1, monk: 1, giant: 1, diver: 1, hound: 1, saltstatue: 1 }; // 遠くから撃つ者・独自の間合いを持つ者は、囲みに入らない（攻める数には数える）
let tok = new Set(), tokT = -9; const LIM = f => f.mu8?.broke || f.dis8 ? 1 : (f.def?.site ?? f.site)?.yose?.atk ?? 2;
/** 今、手を出している者の数（振っている・投げている・撃っている） */
export const busy = (ctx, f) => ctx.foes.reduce((n, o) => n + (o !== f && !o.dead && !o.boss && !!(o.c?.hit || o.c?.hit2 || o.c?.cast || o.c?.shoot || o.c?.boom || o.c?.stone)), 0);
function turns(ctx) {
  const { foes, P, T, near } = ctx; if (T - tokT < .4 && T >= tokT) return; tokT = T; const L = foes.filter(o => o.aggro && !o.dead && !o.boss && !o.under && !o.hid && !FAR[o.kind] && !o.hi?.role && near(o, P) < 16); if (!L.length) { tok.clear(); return; }
  // 近い者から。二度攻めた者は番を譲る（攻めている最中の者からは取り上げない）
  const w = o => near(o, P) + (o.rush8 > T ? -60 : 0) + (o.off8 > .25 && !o.c ? 5 : 0) /* 画面の外に居る者より、見えている者から */ + (o.c?.hit ? -99 : 0) + (tok.has(o) ? (o.tkN ?? 0) >= 2 ? 3.5 : -1.2 : 0); L.sort((a, b) => w(a) - w(b)); const n = Math.min(...L.map(LIM)), was = tok; tok = new Set(L.slice(0, n)); for (const o of tok) if (!was.has(o)) o.tkN = 0;
}
function circle(f, dt, ctx) {
  const { P, near, angTo, foes } = ctx, d = near(f, P) - f.r - P.r, a = angTo(f, P); f.turn(a, f.tr ?? 5, dt); const g = d > 4.6 ? 1 : d < 3.0 ? -1 : 0, sp = d > 7 ? 3.4 : 1.7; // 隣の者から離れる側へ。誰も居なければ背の側へ
  let e = 0; for (const o of foes) if (o !== f && !o.dead && o.aggro && near(o, P) < 9) { const q = ctx.wrap(angTo(P, o) - angTo(P, f)); if (Math.abs(q) < 1.5) e -= Math.sign(q || 1) * (1.5 - Math.abs(q)); } const bh = ctx.wrap(P.face + Math.PI - angTo(P, f)), s = e || (Math.abs(bh) > .5 ? Math.sign(bh) * .6 : 0), side = cl(s, -1, 1) * -1.35; f.ringT = ctx.T;
  return [S(a) * g * sp + C(a) * side, C(a) * g * sp - S(a) * side];
}
// ---- 聞く：登る手足、崩れる小石。0〜1 ----
export function hear(f, ctx) { const P = ctx.P, d = Math.hypot(P.pos.x - f.pos.x, P.pos.z - f.pos.z, (P.pos.y - f.pos.y) * .8); if (P.dead || !P.cl || d > 11) return 0; const v = Math.hypot(P.cl.dx ?? 0, P.cl.dy ?? 0) + (P.cl.leap > 0 ? 2 : 0); return v < .12 ? 0 : cl(1.15 - d / 11, 0, 1) * Math.min(1, .4 + v * .6); }

const clear = (ctx, a, b, r = .05) => !ctx.W.ray || ctx.W.ray(a, b, r) > .965;
// 壁から少し離れた、体の真ん中（壁に着いた体は、壁の側の点を狙うと必ず遮られる）
const aim = P => { const p = new V3(P.pos.x, P.pos.y + 1.05, P.pos.z); if (P.cl) { p.x -= S(P.cl.a) * .10; p.z -= C(P.cl.a) * .10; } return p; };
// 登り切ると立つ所
export function topOf(W, P) { const a = P.cl.a; for (const u of [.8, 1.2, 1.8, 2.6]) { const x = P.pos.x + S(a) * u, z = P.pos.z + C(a) * u, y = W.ground(x, z, P.pos.y + 30); if (y > P.pos.y + .4) return { x, y, z }; } return null; }
const lookUp = f => { f.hiSt ??= f.st; if (f.hiSrc !== f.hiSt) { f.hiSrc = f.hiSt; f.hiUp = pose(f.hiSt, { hp: -.62, ln: Math.min(.02, f.hiSt[5]) }); } return f.hiUp; };
export function leave(f) { if (!f.hi) return; if (f.hi.job) f.hi.job.done = 1; if (f.st === f.hiUp) f.st = f.hiSt; f.hi = null; f.hiSt = undefined; dropStone(f); }
function dropStone(f) { if (f.stone_) { f.stone_.removeFromParent(); f.stone_ = null; } }

// 棚の番（拠点の foes に perch:1）：持ち場の棚から離れず、下を通る者へ石を投げる。同じ高さへ来た者とは、道具で戦う
function perch(f, dt, ctx) { const { P, T, near, angTo, wrap } = ctx, d = near(f, P), up = P.pos.y - f.pos.y; if (up > -1.4 || P.dead) return null; f.turn(angTo(f, P), 5, dt); f.pcd = (f.pcd ?? .6) - dt; const see = clear(ctx, f.pos.clone().setY(f.pos.y + 1.55), aim(P)); if (see) f.seenT = T; if (see && d < 14 && f.pcd <= 0 && T - lastThrow > .9 && busy(ctx, f) < Math.min(uteru(f, ctx), LIM(f)) && Math.abs(wrap(angTo(f, P) - f.face)) < .35) { lastThrow = T; f.play(d < 2.2 && up < -1.9 ? 'hi_drop' : 'hi_stone'); f.pcd = ctx.rnd(2.2, 3.8); } const hx = f.home.x - f.pos.x, hz = f.home.z - f.pos.z, l = Math.hypot(hx, hz); return l > 1.2 ? [hx / l * 1.5, hz / l * 1.5] : [0, 0]; }
/** 今、いつもの間合いでは届かないか。壁・高い棚・行き止まり */
function need(f, dt, ctx) {
  const { P, near } = ctx, up = P.pos.y - f.pos.y, d = near(f, P), H = f.hi; if (P.dead || P.swim || d > 26) return 0; if (P.cl) return up > .45 || H?.path || up < -.6 && d < 9 || d > 2.3; if (P.inAir) return !!H; if (f.boss) return 0;
  // 行き止まり：近づこうとしているのに、進めていない
  const q = f.hiq ??= { x: f.pos.x, z: f.pos.z, t: 0 }; if (!f.c && d > 2.7 && (Math.abs(up) > .9 || !clear(ctx, f.pos.clone().setY(f.pos.y + 1.3), aim(P)))) { q.t += dt; if (Math.hypot(f.pos.x - q.x, f.pos.z - q.z) > .9) { q.x = f.pos.x; q.z = f.pos.z; q.t = 0; } } else { q.t = 0; q.x = f.pos.x; q.z = f.pos.z; }
  if (H) return up < -1.5 && d < 14 || up > 1.2 && (up > (d - .9) * 1.05 || d < 14 && H.t < 12) || (H.role === 'round' && H.path && d > 1.9 && !(d < 6 && Math.abs(up) < .8 && clear(ctx, f.pos.clone().setY(f.pos.y + 1.3), aim(P)))); return up > 1.35 && up > (d - .9) * 1.2 || q.t > .75;
}
// ---- 帆で飛ぶ遊び手：石は行く先を狙う。ほかの者は、降りる所を読んで先に走る ----
const vel = P => P.gl ? [S(P.face) * (P.vz ?? 8), C(P.face) * (P.vz ?? 8), P.gl.vy ?? -1.5] : [0, 0, 0];
/** t 秒後に居る所（射手の矢もこれを使う） */
export const ahead = (P, t) => { const [x, z, y] = vel(P); return new V3(P.pos.x + x * t, P.pos.y + 1.0 + y * t, P.pos.z + z * t); };
function air(f, dt, ctx) {
  const { P, T, near, wrap, W, angTo } = ctx, d = near(f, P), up = P.pos.y - f.pos.y; if (d > 42) return null; const H = f.hi ??= { t: 0, cd: ctx.rnd(.2, .7), role: '' }; H.no = 0; H.cd -= dt; f.seenT = T; const far = f.kind === 'archer';
  if (far) { H.role = 'bow'; f.st = f.hiSt ?? f.st; return d < 5 ? [-S(angTo(f, P)) * 2, -C(angTo(f, P)) * 2] : null; }
  const t8 = ahead(P, .8), a = Math.atan2(t8.x - f.pos.x, t8.z - f.pos.z); if (d < 13 && up < 12 && H.cd <= 0 && T - lastThrow > .8 && busy(ctx, f) < Math.min(uteru(f, ctx), LIM(f))) { f.turn(a, 7, dt); f.st = lookUp(f); if (Math.abs(wrap(a - f.face)) < .4) { lastThrow = T; H.role = 'stone'; f.play('hi_stone'); H.cd = ctx.rnd(1.6, 3); } return [0, 0]; }
  H.role = 'land'; f.st = f.hiSt ?? f.st; const g = ahead(P, cl((P.pos.y - W.ground(P.pos.x, P.pos.z, P.pos.y)) / 1.9, .5, 4)), o = f.or * 1.6, x = g.x + C(P.face) * o - f.pos.x, z = g.z - S(P.face) * o - f.pos.z, l = Math.hypot(x, z); f.turn(l > 1.5 ? Math.atan2(x, z) : angTo(f, P), 6, dt); return l > 1.2 ? [x / l * 4.0, z / l * 4.0] : [0, 0];
}
const TH = { hi_stone: 1, hi_drop: 1, hi_reach: 1 };
// 下がる・横へ動く足は、崖の縁で止まる（回り道を歩く時は、道の方が確かめてある）
export const brink = (W, f, x, z, deep = 1.2) => { const l = Math.hypot(x, z); return l > .02 && f.pos.y - W.ground(f.pos.x + x / l * .45, f.pos.z + z / l * .45, f.pos.y) > deep; };
export function high(f, dt, ctx) {
  const r = high_(f, dt, ctx); if (!r || f.hi?.role === 'round' || f.hi?.role === 'down' || !brink(ctx.W, f, r[0], r[1])) return r;
  for (const a of [1.05, -1.05, 1.9, -1.9, 2.8]) { const q = a * f.or, x = r[0] * C(q) + r[1] * S(q), z = r[1] * C(q) - r[0] * S(q); if (!brink(ctx.W, f, x, z)) return [x, z]; } return [0, 0]; // 縁に沿って動く
}
function high_(f, dt, ctx) {
  const { P, T, near, angTo, wrap, W } = ctx, c = f.c; if (f.dead) { dropStone(f); return null; } const mine = TH[f.cn]; if (!f.aggro) { leave(f); return mine ? (act(f, dt, ctx), [0, 0]) : null; } if (c && !mine) { dropStone(f); if (f.t < .05 && c.hit) f.tkN = (f.tkN ?? 0) + 1; return null; }
  if (mine) { if (f.hi) f.hi.no = 0; return act(f, dt, ctx); } if (f.def?.perch) { const r = perch(f, dt, ctx); if (r) return r; } if (P.gl) { const r = air(f, dt, ctx); if (r) return r; if (f.kind === 'archer') return null; } const H0 = f.hi; if (!need(f, dt, ctx)) { if (H0 && (H0.no = (H0.no ?? 0) + dt) < .35) return [0, 0]; leave(f); if (c || f.boss || P.dead || FAR[f.kind] || P.cl) return null; turns(ctx); if (tok.has(f) || !tok.size || f.rush8 > T) return null; return circle(f, dt, ctx); }
  const H = f.hi ??= { t: 0, at: T, cd: ctx.rnd(.25, .8), role: '' }; H.no = 0; H.t += dt; H.cd -= dt; const up = P.pos.y - f.pos.y, d = near(f, P), a = angTo(f, P); if (P.cl && hear(f, ctx) > .1 || clear(ctx, f.pos.clone().setY(f.pos.y + 1.55), aim(P))) f.seenT = T;
  // 道：登り切る所（登っていなければ、立っている所）まで
  if (f.kind !== 'archer' && !H.job && (H.pt === undefined || T - H.pt > 6)) { const to = P.cl ? topOf(W, P) : { x: P.pos.x, y: P.pos.y, z: P.pos.z }; H.pt = T; if (to && Math.hypot(to.x - f.pos.x, to.z - f.pos.z) < 26) { H.job = route(ctx, f.pos, to); H.to = to; } }
  if (H.job?.done) { const L = H.job.path, part = H.job.part, n = ctx.foes.filter(o => o !== f && !o.dead && o.hi?.role === 'round').length; H.job = null; H.path = null; if (L && L.length > 1 && n < 2 && !(up < -1.5 && !P.cl && L.length > 26)) { H.path = L; H.i = 0; H.role = 'round'; H.st = 0; } else if (part?.length > 3 && part.at(-1)[2] > f.pos.y + 1.4 && part.at(-1)[2] > P.pos.y - 2.5 && n < 1) { H.path = part; H.i = 0; H.role = 'round'; H.part = 1; H.st = 0; } }
  // 下に居る者へは、近道が無ければ飛び降りる（8m まで。棚の番と、壁に居る相手には降りない）
  if (!P.cl && up < -1.5 && up > -8 && !H.path && !H.job && H.pt !== undefined) H.role = 'down'; else if (H.role === 'down') H.role = ''; if (H.role === 'down') { f.st = f.hiSt ?? f.st; f.turn(a, 6, dt); return d > 1.2 ? [S(a) * 3.2, C(a) * 3.2] : [S(f.face) * 2, C(f.face) * 2]; }
  if (H.role === 'round' && H.path) { const r = round(f, dt, ctx, H, up, d, a); if (r) return r; }
  // 縁の上に居る：踏み外さず、下を見て、石を落とす
  if (P.cl && up < -.6) { const s = S(P.cl.a), k = C(P.cl.a), top = topOf(W, P), off = 1.05, E8 = ctx.foes.filter(o => !o.dead && o.hi?.role === 'edge' || o === f), sl = E8.length > 1 ? (E8.indexOf(f) - (E8.length - 1) / 2) * 1.1 : 0, x = P.pos.x + s * off + k * sl - f.pos.x, z = P.pos.z + k * off - s * sl - f.pos.z, l = Math.hypot(x, z); if (l < 1.5 && Math.abs((top?.y ?? f.pos.y) - f.pos.y) < 1.2) { f.turn(l < 1.2 ? wrap(P.cl.a + Math.PI) : a, 5, dt); H.role = 'edge'; f.st = f.hiSt ?? f.st; if (l < .6 && up < -1.9 && H.cd <= 0 && busy(ctx, f) < Math.min(uteru(f, ctx), LIM(f))) { f.play('hi_drop'); H.cd = ctx.rnd(1.2, 2.2); return [0, 0]; } return l > .3 ? [x / l * Math.min(3.2, l * 3), z / l * Math.min(3.2, l * 3)] : [0, 0]; } } // 真上でない別の棚に居るなら、道を探しながら、そこから投げる
  f.st = up > .6 ? lookUp(f) : f.hiSt ?? f.st; const eye = f.pos.clone().setY(f.pos.y + 1.55), tgt = aim(P);
  // 足が届くほど低ければ、下から払う
  if (up < 2.35 && up > -.6 && d < 1.9 && H.cd <= 0) { f.turn(a, 6, dt); if (Math.abs(wrap(a - f.face)) < .5 && busy(ctx, f) < Math.min(uteru(f, ctx), LIM(f))) { f.play('hi_reach'); H.cd = ctx.rnd(.7, 1.4); } return [0, 0]; }
  const L = ctx.foes.filter(o => !o.dead && o.hi && (o.hi.role === 'under' || o === f)), under = up < 2.9 && up > -.6 && !L.some(o => o !== f), bow = f.kind === 'archer', wall = P.cl ? P.cl.a : a; H.role = under && !bow ? 'under' : bow ? 'bow' : 'stone';
  if (H.role === 'under') { const x = P.pos.x - S(wall) * .92 - f.pos.x, z = P.pos.z - C(wall) * .92 - f.pos.z, l = Math.hypot(x, z); f.turn(a, 5, dt); return l > .35 ? [x / l * Math.min(3.4, l * 3), z / l * Math.min(3.4, l * 3)] : [0, 0]; }
  // 石・矢：見える所まで下がる。壁に近いほど角度がきつい
  const lo = bow ? 6 : cl(up * .62, 2.6, 7), hi = bow ? 19 : 12, see = clear(ctx, eye, tgt); f.turn(a, 5, dt); if (d >= lo && d < hi && see) { H.blind = 0; if (bow) { f.st = f.hiSt ?? f.st; return null; } if (H.cd <= 0 && T - lastThrow > .9 && busy(ctx, f) < Math.min(uteru(f, ctx), LIM(f)) && Math.abs(wrap(a - f.face)) < .35) { lastThrow = T; f.play('hi_stone'); H.cd = ctx.rnd(1.1, 2.4); } const si = .5 * f.or; return [C(a) * si, -S(a) * si]; }
  H.blind = (H.blind ?? 0) + dt; if (H.blind > 2.2) { H.blind = 0; f.or *= -1; } const g = d > hi ? 1 : d < lo || !see && d < hi - 1.5 ? -1 : 0, ba = g < 0 ? wrap(wall) : a, sp = d > hi ? 3.5 : 2.4, si = (see ? .5 : 2.3) * f.or; return [S(ba) * g * sp + C(a) * si, C(ba) * g * sp - S(a) * si];
}
// 上へ回る。道の先を二つ見て曲がる。止まったら諦めて投げる側へ
function round(f, dt, ctx, H, up, d, a) {
  const { T, P } = ctx, L = H.path; if (!P.cl && Math.hypot(P.pos.x - H.to.x, P.pos.z - H.to.z) > 3.5 || P.cl && topOf(ctx.W, P) && Math.hypot(P.pos.x - H.to.x, P.pos.z - H.to.z) > 6) { if (T - H.pt > 1.2) { H.path = null; H.role = ''; H.pt = undefined; return null; } }
  f.st = f.hiSt ?? f.st; while (H.i < L.length && Math.hypot(L[H.i][0] - f.pos.x, L[H.i][1] - f.pos.z) < (H.i + 1 < L.length && Math.abs(L[H.i + 1][2] - L[H.i][2]) > .12 ? .16 : .42) && Math.abs(L[H.i][2] - f.pos.y) < .7) H.i++; if (H.i >= L.length) { H.path = null; H.role = ''; H.pt = T; return null; }
  const p = L[H.i]; if (Math.hypot(p[0] - f.pos.x, p[1] - f.pos.z) < .5 && Math.abs(p[2] - f.pos.y) > 1.1) { H.path = null; H.role = ''; H.pt = undefined; return null; } const x = p[0] - f.pos.x, z = p[1] - f.pos.z, l = Math.hypot(x, z) || 1; f.turn(Math.atan2(x, z), 6, dt); const m = Math.hypot(f.pos.x - (H.px ?? 1e9), f.pos.z - (H.pz ?? 1e9)); if (m > .5) { H.px = f.pos.x; H.pz = f.pos.z; H.st = 0; H.bk = 0; } else if ((H.st += dt) > .8 && !H.bk) { H.bk = 1; H.i = Math.max(0, H.i - 2); } else if (H.st > 2.4) { H.path = null; H.role = ''; H.pt = T; return null; } const sp = Math.min(3.9, 1.4 + l * 6); return [x / l * sp, z / l * sp];
}
// ---- 投げる・落とす・下から払う ----
function act(f, dt, ctx) {
  const { P, A, angTo } = ctx, c = f.c, W = ctx.W; if (!c) return; /* 投げる技を始めた同じコマに打たれて、技が消えた時 */ if (c.track && f.t < c.track) f.turn(P.cl && f.pos.y > P.pos.y ? ctx.wrap(P.cl.a + Math.PI) : angTo(f, P), 5, dt);
  if (c.stone) { const [g, r, s] = c.stone; if (f.t > g && f.t < r) { const m = f.stone_ ??= (() => { const q = E.stone(s); motsu(f, q, () => f.stone_ === q && !f.dead && f.c?.stone && f.body.root.parent, { kie: 3.2, snd: 'step/gravel', r: .7, v: new V3(0, 0, 0) }); return q; })(); /* 投げる前に倒れたら、石は手を離れて落ちる */ if (!f.fl.g) { f.fl.g = 1; A.play?.('step/gravel', { p: f.pos.clone(), dB: -4, r: .8 }); if (f.cn === 'hi_drop' && P.cl) for (let i = 0; i < 9; i++) ctx.FX.add({ x: P.pos.x + ctx.rnd(-.4, .4), y: f.pos.y + .1, z: P.pos.z + ctx.rnd(-.4, .4) }, { x: 0, y: -.5, z: 0 }, [.26, .24, .20, .9], ctx.rnd(.02, .05), 1.6, -9); } const p = f.body.wp('handL', new V3()); if (c.both) p.add(f.body.wp('handR', new V3())).multiplyScalar(.5); m.position.copy(p); m.position.y += c.both ? .10 : .05; }
    if (f.t >= r && !f.fl.r) { f.fl.r = 1; const p = f.stone_ ? f.stone_.position.clone() : f.body.wp('handL', new V3()); dropStone(f); const t = aim(P); if (c.both) { const h = Math.max(.6, p.y - t.y - .3), tt = Math.sqrt(2 * h / 9.8); E.shot({ k: 'stone', s, p, v: new V3((t.x - p.x) / tt, 0, (t.z - p.z) / tt), dm: 16 * (f.dmg ?? 1), ps: 48 }); } else { if (P.gl) t.copy(ahead(P, cl(p.distanceTo(t) / 13.5, .3, 1))); const d = Math.hypot(t.x - p.x, t.z - p.z), tt = cl(Math.hypot(d, t.y - p.y) / 13.5, .30, 1.0), q = ctx.rnd(-.05, .05); E.shot({ k: 'stone', s, p, v: new V3((t.x - p.x) / tt + q * d, (t.y - p.y) / tt + 4.9 * tt, (t.z - p.z) / tt - q * d), dm: 8 * (f.dmg ?? 1), ps: 22 }); } A.swing?.(1.5, .5); } }
  if (c.hi === 'reach' && f.hitSet.has(P) && P.cl && !(P.safe > 0) && !f.fl.d) { f.fl.d = 1; knock(P, 60); } const s = f.mvs?.(dt) ?? 0; return ctx.near(f, P) < P.r + f.r + .12 ? [0, 0] : [S(f.face) * s, C(f.face) * s];
}
/** 壁で打たれた：息を削る。重い当たりは手が離れる */
export function knock(P, ps) { if (P.gl) { P.stm = (P.stm ?? 0) - ps * .7; if (ps >= 26) P.q = { k: 'roll', t: 1e9 }; return; } /* 帆に当たると息が抜け、重い石と矢は帆を畳ませる */ if (!P.cl) return; P.stm = (P.stm ?? 0) - ps * .8; if (ps >= 40) P.clDrop = 1; }
