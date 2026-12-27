// 仕掛け。設計（design/regions/<地方>.json の mech）にある物を、本物の世界で動かす。
// 口は foes.js と同じ：register(ctx)／build(world, site, d)／update(dt, ctx)／clear()／TYPES
// 拠点が近づくと作り、離れると捨てる。眠っている拠点の仕掛けは動かさない。
// 働きは mech/ の中：water 水と浮く物／floor 床／burst 噴く・落ちる・燃える／sound 音／hand 手で動かす／acts 炉浜の一つずつの仕掛け
import { THREE } from './engine.js';
import * as B from './mech/base.js';
import * as water from './mech/water.js';
import * as floor from './mech/floor.js';
import * as burst from './mech/burst.js';
import * as sound from './mech/sound.js';
import * as hand from './mech/hand.js';
import * as kini from './mech/kini.js';
import { tamaM as tama } from './mech/tama.js';
import { nui } from './mech/nui.js';
import { ori } from './mech/ori.js';
import { entotsu } from './mech/entotsu.js';
import { kane } from './mech/kane.js';
import { ki } from './mech/ki.js';
import { gonin } from './mech/gonin.js';
import { nami } from './mech/nami.js';
import { usu } from './mech/usu.js';
import { ootenbin } from './mech/tenbin.js';
import { tsuri } from './mech/tsuri.js';
import { tsurube } from './mech/tsurube.js';
import { naru } from './mech/naru.js';
import { mawaru } from './mech/mawaru.js';
import { act, maker, hitsugi, nokosu } from './mech/acts.js';
const { X, bind, world, miss, clean, live, clamp, wrap, veil, murk, dist } = B;
export const missing = B.missing, parts = B.parts, flags = B.flags; // 動かせなかった物／代わりの形で済ませている部品
const COMP = water.companion, own = d => d.type === 'lift' && d.y_low !== undefined && d.w > 0 && d.l > 0; // 形と動きを world.js が持つ物
// 種類 → 作る関数。同じ働きの別名は一つに束ねてある
export const TYPES = {
  float: water.float, basin: water.basin, airpocket: water.airpocket, hole: water.hole, dune: water.dune, walker: water.walker, tidepool: water.tidepool, surge: water.surge, floatship: COMP, sluice: COMP, floodroom: COMP, lift: (M, d) => own(d) ? COMP(M, d) : floor.lift(M, d),
  skin: floor.skin, mire: floor.mire, sink: floor.sink, tilt: floor.tilt, scale: floor.scale, spin: floor.spin, turn: floor.turn, fold: floor.fold, plate: floor.plate, snare: floor.snare, jaw: floor.jaw, kelp: floor.kelp, breath: floor.breath, beam: floor.beam, pulse: floor.pulse,
  vent: burst.vent, gust: burst.gust, cannon: burst.cannon, wave: burst.wave, bolt: burst.bolt, gas: burst.gas, fire: burst.fire, fog: burst.fog, fogdam: burst.fogdam, pour: burst.pour, drop: burst.drop, starfall: burst.starfall, swarm: burst.swarm, fuse: burst.fuse,
  chime: sound.chime, sound: sound.sound, silence: sound.silence, listen: sound.listen, decoy: sound.decoy, shadow: sound.shadow, ring_mark: sound.ring_mark,
  ferry: hand.ferry, rope: hand.rope, ride: hand.ride, zip: hand.zip, oneway: hand.oneway, act, hitsugi, nokosu, tama, nui, ori, entotsu, kane, ki, gonin, nami, ootenbin, tsuri, tsurube, naru, mawaru, usu
};
const RAD = { ootenbin: 19, tsuri: 6, tsurube: 3, naru: 1, mawaru: 5, hitsugi: 1, nokosu: 1, chime: 1, act: 1, sound: 6, float: 0, sluice: 0, floodroom: 0, lift: 2, ferry: 1, fogdam: 1, scale: 2, zip: 1, oneway: 2, pour: 2, fuse: 1, cannon: 2, plate: 1.3, beam: 1, hole: 1.2, ring_mark: 12, dune: 0, floatship: 0 }; // 半径の書かれていない型の既定
let ctx = null, sites = [], idx = new WeakMap(); const recs = [];
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };

/** 仕掛けを一つ作る。返り値 M は update(dt)・dispose() を持つ。作れない物は null（missing に理由が残る） */
export function build(w, site, d, id) {
  if (w && w !== B.W) world(w); const W = B.W, n = site.mech?.indexOf(d) ?? -1; id ??= d.id ?? `${site.id}/${n < 0 ? d.type : n}`; const f = TYPES[d.type]; if (!f) { miss(d.type, id, 'まだ作られていない型'); return null; }
  const x = site.x + (+d.x || 0), z = site.z + (+d.z || 0), a = +d.a || 0; if (!Number.isFinite(x + z + a)) { miss(d.type, id, '位置が数でない'); return null; }
  const M = { type: d.type, d, site, id, x, z, a, c: Math.cos(a), s: Math.sin(a), w: d.rect?.[0] ?? d.w ?? 0, l: d.rect?.[1] ?? d.l ?? 0, r: d.r ?? 0, y: 0, ph: hash(id) * 6.283, lvl: ctx?.level?.(site) ?? 1 };
  if (d.r === undefined && !M.w) { if (d.type in RAD) M.r = RAD[d.type]; else if (!d.p) miss(d.type, id, 'r も rect も無い。6m とした'), M.r = 6; } M.y = W.raw(x, z);
  M.root = new THREE.Group(); M.g = new THREE.Group(); M.g.rotation.order = 'YXZ'; M.root.add(M.g); M.g.position.set(x, M.y, z); M.g.rotation.y = a; W.scene.add(M.root); B.reseed(hash(id) * 1e6 + 7); M.dispose = () => { clean(M); const L = live.get(site), i = L?.indexOf(M) ?? -1; if (i >= 0) L.splice(i, 1); };
  try { f(M, d); } catch (e) { miss(d.type, id, e); clean(M); return null; } if (!M.update) { clean(M); return null; } return M;
}
maker((site, d, id) => { const M = build(null, site, d, id); if (M) { if (!live.has(site)) live.set(site, []); live.get(site).push(M); M.kid = 1; } return M; });

export async function register(c) {
  ctx = c; bind(c); const W = c.W; if (!W.mechV) miss('world.js', '差分', '仕掛けのための差分（rooms の空気・視線・_mech の分担）が入っていない'); W.blind = B.blind; recs.length = 0;
  prime(W); B.reopen();
  for (const s of W.sites) { if (!s.mech?.length) continue; let R = 0; for (const d of s.mech) R = Math.max(R, Math.hypot(+d.x || 0, +d.z || 0) + (d.r ?? Math.max(d.rect?.[0] ?? 0, d.rect?.[1] ?? 0))); recs.push({ s, R: Math.max(138, Math.min(230, R + 75), ...s.mech.map(d => +d.tooi || 0), s.kini?.near ?? 0), on: 0, q: 0 }); }
}
// 噴煙・湯・床の質感を先に組み立てておく。初めて近づいた時に絵が止まらないように
function prime(W) { const r = ctx.R?.r; if (!r?.compileAsync) return; try { const g = new THREE.Group(), M = { g, pl: [], site: {} }; for (const k of ['steam', 'water', 'fire']) B.plume(M, k); const q = new THREE.PlaneGeometry(1, 1); g.add(new THREE.Mesh(q, B.meltMat())); const S = new B.Shape().board(1, .2, 1, 0, 0, 0).done(); for (const k of ['plank', 'iron', 'ice']) g.add(Object.assign(new THREE.Mesh(S, B.mat(k)), { receiveShadow: true })); g.traverse(o => { o.visible = true; o.frustumCulled = false; }); r.compileAsync(g, ctx.R.cam, W.scene).catch(() => { }); prime.keep = g; } catch (e) { miss('先に組み立てる質感', '起動', e); } }
const wakeUp = (r, all) => { if (!r.on) { r.on = 1; r.q = 0; live.set(r.s, live.get(r.s) ?? []); } const L = live.get(r.s); let n = all ? 1e9 : 1; while (r.q < r.s.mech.length && n-- > 0) { const M = build(null, r.s, r.s.mech[r.q++]); if (M) L.push(M); } };
const nap = r => { for (const M of live.get(r.s) ?? []) clean(M); live.delete(r.s); r.on = 0; r.q = 0; };
const sky = () => { const W = B.W; X.T = ctx.T; X.k = W.mk ?? W.kOf(W.tideTo); X.hi = W.kOf(W.tideTo) > .5; }; // 潮のいま。作る時にも要る
/** 周りの拠点を起こし、離れた拠点を眠らせる。all なら一度に全部作る */
const CK = { x: 1e9, z: 0, n: -1, r0: null, L: [] };
export function awake(all) { sky(); const p = ctx.P.pos; if (CK.n !== recs.length || CK.r0 !== recs[0] || Math.hypot(p.x - CK.x, p.z - CK.z) > 30) { CK.n = recs.length; CK.r0 = recs[0]; CK.x = p.x; CK.z = p.z; CK.L = recs.filter(r => r.on || Math.hypot(p.x - r.s.x, p.z - r.s.z) < r.R + 35); } for (const r of CK.L) { const D = Math.hypot(p.x - r.s.x, p.z - r.s.z); if (D < r.R) { if (!r.on || r.q < r.s.mech.length) wakeUp(r, all); } else if (r.on && D > r.R + 40 && !live.get(r.s)?.some(m => m.busy)) nap(r); } }

// このコマの当たり：武器が通っている間の刃の線。敵の一撃も同じに数える
let sid = 0; const push = (who, heavy, first, a, b) => { const h = X.hit[X.nh] ??= {}; X.nh++; h.who = who; h.heavy = heavy; h.first = first; h.id = who.sid8; h.ax = a.x; h.ay = a.y; h.az = a.z; h.bx = b.x; h.by = b.y; h.bz = b.z; };
// 主人公の刃：コマとコマの間に通った所も当てる（30コマで、細い的に届く距離が 0.9m 縮んでいた）。前後のコマの4点を通る曲線で間を五つ補う。曲がりを知るため、一コマ遅れて足す。当たりの時刻の外は足さない
const HA = [0, 1, 2, 3].map(() => ({ c: null, t: 0, h: 0, l: 0, g: { x: 0, y: 0, z: 0 }, e: { x: 0, y: 0, z: 0 } })), ga = { x: 0, y: 0, z: 0 }, ea = { x: 0, y: 0, z: 0 }, cp3 = (o, v) => { o.x = v.x; o.y = v.y; o.z = v.z; };
const magari = (o, a, b, c, d, u) => { const w0 = u * (u * (2 - u) - 1) / 2, w1 = (u * u * (3 * u - 5) + 2) / 2, w2 = u * (u * (4 - 3 * u) + 1) / 2, w3 = u * u * (u - 1) / 2; o.x = a.x * w0 + b.x * w1 + c.x * w2 + d.x * w3; o.y = a.y * w0 + b.y * w1 + c.y * w2 + d.y * w3; o.z = a.z * w0 + b.z * w1 + c.z * w2 + d.z * w3; };
function yaiba(b, hajiki) { if (!b.body?.tip || !b.c && !HA[0].c) return; const L = HA[0], c = hajiki ? L.c : b.c, t = hajiki ? L.t + X.dt : b.t; if (L.c === c && t <= L.t + 1e-6 && t >= L.t - 1e-6) return; /* 当たりの止め */ const n = HA.pop(); HA.unshift(n); n.c = c ?? null; n.t = t; n.h = c?.heavy ? 1 : 0; cp3(n.g, b.body.grip ?? b.pos); cp3(n.e, b.body.tip); n.l = Math.hypot(n.e.x - n.g.x, n.e.y - n.g.y, n.e.z - n.g.z); const [d, q, p, a] = HA; if (!q.c || q.c !== p.c || q.t <= p.t || q.t - p.t > .12 || !q.c.hit) return; const A = a.c === p.c && a.t < p.t ? a : p, D = d.c === q.c && d.t > q.t || hajiki ? d : q; for (let i = 1; i < 6; i++) { const u = i / 6, tm = p.t + (q.t - p.t) * u; if (!ctx.inW(tm, q.c.hit) && !ctx.inW(tm, q.c.hit2)) continue; magari(ga, A.g, p.g, q.g, D.g, u); magari(ea, A.e, p.e, q.e, D.e, u); const x = ea.x - ga.x, y = ea.y - ga.y, z = ea.z - ga.z, k = (q.l * u + p.l * (1 - u)) / (Math.hypot(x, y, z) || 1); ea.x = ga.x + x * k; ea.y = ga.y + y * k; ea.z = ga.z + z * k; /* 刃の長さは変わらない */ push(b, !!q.h, false, ga, ea); } }
const fa = { x: 0, y: 0, z: 0 }; function blows() {
  X.nh = 0; const P = ctx.P; for (const b of X.B) { if (b === P) yaiba(b, b.cn === 'wall' && (b.wc8 !== 'wall' || b.t < b.wt8) && !b.hw8); const c = b.c, inn = c && (ctx.inW(b.t, c.hit) || ctx.inW(b.t, c.hit2)) || b === P && ctx.mount?.hit; if (inn && b.body?.tip) { const first = !b.hw8; if (first) { b.hw8 = 1; b.sid8 = ++sid; b.seen8?.clear(); if (b.temper > X.T && b === P) P.pw = (P.pw ?? 1) * 1.35; } const h = c?.hit; push(b, b === P ? !!c?.heavy : (h?.[3] ?? 0) >= 50, first, b.body.grip ?? b.pos, b.body.tip); } else if (!inn) { if (b === P && b.cn === 'wall' && (b.wc8 !== 'wall' || b.t < b.wt8) && !b.hw8 && b.body?.tip) { b.sid8 = ++sid; b.seen8?.clear(); push(b, !!b.wh8, true, b.body.grip ?? b.pos, b.body.tip); } /* 刃が石に当たって弾かれた時も、打ったと数える（当たりの始まりのコマで壁に止められると、仕掛けに届かなかった） */ b.hw8 = 0; } if (b === P) { b.wc8 = b.cn; b.wt8 = b.t; if (b.cn !== 'wall') b.wh8 = c?.heavy; }
    if (c?.boom && b.t >= c.boom[0]) { if (b.bm8 !== c) { b.bm8 = c; b.sid8 = ++sid; b.seen8?.clear(); const f = c.boom[1] * (b.sc ?? 1); fa.x = b.pos.x + Math.sin(b.face) * f; fa.y = b.pos.y + .3; fa.z = b.pos.z + Math.cos(b.face) * f; push(b, true, true, fa, fa); } } else b.bm8 = null; } }

let hi0 = null; const eye = new THREE.Vector3(), him = new THREE.Vector3();
export function update(dt, c) {
  if (!(dt > 0)) return; if (c && c !== ctx) { ctx = c; bind(c); } const W = B.W, P = ctx.P; if (W !== ctx.W) world(ctx.W); awake(false);
  kini.tick(); X.dt = dt; X.turned = hi0 === null || hi0 === X.hi ? 0 : X.hi ? 1 : -1; hi0 = X.hi; veil.quiet = 1;
  X.B.length = 0; if (!P.dead) X.B.push(P); for (const f of ctx.foes) if (!f.dead && !f.hid && !f.under) X.B.push(f); const k = 1 / Math.max(dt, .004); for (const b of X.B) { if (Math.abs(b.pos.x - b.mx) + Math.abs(b.pos.z - b.mz) > 6) b.mx = undefined; b.sp2 = b.mx === undefined ? 0 : Math.min(14, Math.hypot(b.pos.x - b.mx, b.pos.z - b.mz) * k); } /* 旅・復活で一度に飛んだコマは「前の所」を忘れる。覚えたままだと、泥や海藻が前の場所へ引き戻す */ blows();
  for (const [s, L] of live) for (let i = 0; i < L.length; i++) { const M = L[i]; if (M.gone === 1) { L.splice(i--, 1); continue; } if (M.mute) { if (M.pl) for (const p of M.pl) p.want = 0; } else try { M.update(dt); } catch (e) { miss(M.type, M.id, e); M.update = () => { }; } B.breathe(M, dt); M.root.visible = M.busy || dist(P, M.x, M.z) < (+M.d.tooi || 170 + Math.max(M.r, M.w, M.l)) && !(M.d.tooi && W.far?.find(T => M.x >= T.x && M.x < T.x + 256 && M.z >= T.z && M.z < T.z + 256)?.far?.on); }
  B.fly(dt); B.holding(dt); B.luring(dt); smithy(); lost(dt); for (const f of ctx.foes) if (f.op8) { if (f.op8 > X.T && !f.dead) f.open = 1; else { f.op8 = 0; f.open = 0; } } for (const b of X.B) { b.mx = b.pos.x; b.mz = b.pos.z; }
  if (P.clean8 > X.T) for (const f of ctx.foes) if (/hound|crawl|crab|fin|eel|worm/.test(f.kind ?? '') && !(ctx.T - (f.shown ?? -99) < 4)) { f.deaf8 = X.T + .5; if (f.aggro) { f.aggro = 0; f.back = 1; } } // 血と匂いを落とした間、獣は追わない
  if (flags.nest) for (const f of ctx.foes) if (f.kind === 'emberbird' && !f.aggro) f.deaf8 = X.T + .5;
}
// 赤くした刃を水へ入れると、しばらく鎧を通す
function smithy() { for (const b of X.B) { if (b.red8 > X.T && ctx.waterDepth(b.pos) > .15) { b.red8 = 0; b.temper = X.T + 45; if (b !== ctx.P && !b.tp8) { b.tp8 = 1; b.dmg = (b.dmg ?? 1) * 1.25; } B.snd('world/steam', b.pos, { dB: 8 }); ctx.splash(b.pos, 14, 1); } else if (b.tp8 && !(b.temper > X.T)) { b.tp8 = 0; b.dmg /= 1.25; } } }
// 見失う：霧や影の中へ入った主人公を、三秒追えなければ持ち場へ戻る
function lost(dt) { if (veil.t < X.T && !murk.size) return; const P = ctx.P; him.set(P.pos.x, P.pos.y + 1.4, P.pos.z); for (const f of ctx.foes) { if (!f.aggro || f.boss || f.dead) continue; if (ctx.near(f, P) > 5 && B.blind(eye.set(f.pos.x, f.pos.y + 1.5, f.pos.z), him)) { f.lo8 = (f.lo8 ?? 0) + dt; if (f.lo8 > 3) { f.lo8 = 0; f.aggro = 0; f.back = 1; } } else f.lo8 = 0; } }

/** 触れる物の札。near1 から呼ぶ。いちばん近い一つを返す */
const card = { s: '', f: null, s2: undefined, f2: undefined }, val = v => typeof v === 'function' ? v() : v;
export function prompt() { const P = ctx.P; if (P.dead) return null; let b = null, bs = 1e9; for (const L of live.values()) for (const M of L) { if (!M.uses || M.mute || M.gone === 1) continue; for (const u of M.uses) { const ux = u.x, uz = u.z, x = u.wx ? ux : u.abs ? M.x + ux : M.x + ux * M.c + uz * M.s, z = u.wx ? uz : u.abs ? M.z + uz : M.z - ux * M.s + uz * M.c, D = Math.hypot(P.pos.x - x, P.pos.z - z), r = u.any ? Math.max(u.any === 1 ? 12 : u.any * 2.6, 2.3) : u.r ?? 2.3; if (D > r || D - (u.r ?? 2.3) >= bs) continue; if (!u.any && !u.deck && u.r !== 9 && Math.abs(P.pos.y - (u.y ?? (M.top ?? M.y))) > 3.4 && Math.abs(P.pos.y - M.y) > 3.4) continue; if (u.ok && !u.ok()) continue; bs = D - (u.r ?? 2.3); b = u; } } if (!b) return null; card.s = val(b.s); card.f = b.f; card.s2 = val(b.s2); card.f2 = b.f2; return card; }

/** 休んだ・倒れた：休むまでの状態を忘れ、近くの仕掛けを作り直す */
export function clear() { if (!ctx) return; B.ground0(); B.unhold(); B.unlure(); for (const r of recs) if (r.on) nap(r); for (const M of [...live.values()].flat()) clean(M); live.clear(); B.forget(); murk.clear(); veil.t = 0; const P = ctx.P; if (P) { P.air = 0; P.clean8 = P.fire8 = P.cup8 = P.mask8 = P.red8 = P.temper = P.dp8 = 0; P.mi8 = null; } for (const f of ctx.foes ?? []) { f.deaf8 = 0; f.lu8 = null; } flags.hush = null; }
export const awakeList = () => [...live.values()].flat();
