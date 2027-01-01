// 葦や高い草の中から打って来る敵の知らせ（七人目の初見「何に殺されたか分からない」、docs/112）
//  草の深い所に居る者が打つ構えに入ると、その者のまわりの葦が割れて穂くずが跳ね、葉の鳴る音がし、目が一度光る。獣は、跳ぶ前に .32 秒伏せる（当たるまで .86〜.92 秒）
import { THREE } from './engine.js';
const rnd = (a, b) => a + Math.random() * (b - a), v = new THREE.Vector3();
/** そこの草の深さ 0〜1（背の高い草と葦だけ） */
export const fukai = (W, p) => W.flora?.kusa?.(p.x, p.z) ?? 0;
export function kusaYure(ctx, f) {
  if (f.hid || f.dead || ctx.near(f, ctx.P) > 16) return 0; const k = fukai(ctx.W, f.pos); if (k < .22) return 0; const F = ctx.FX, h = (f.h ?? 1) + .5;
  for (let i = 0; i < 16; i++) { const a = rnd(0, 6.283), r = rnd(.2, .9) + (f.r ?? .4); F?.put?.(5, { x: f.pos.x + Math.sin(a) * r, y: f.pos.y + rnd(.5, h), z: f.pos.z + Math.cos(a) * r }, { x: Math.sin(a) * rnd(.6, 2.4), y: rnd(1.2, 3.4), z: Math.cos(a) * rnd(.6, 2.4) }, rnd(.010, .026), [.62, .54, .34], 1, rnd(.6, 1.1), { g: -5, d: 1.2, st: .06, tu: 1.2, wi: .6 }); }
  ctx.A.play?.('step/grass', { p: f.pos.clone(), dB: 9, r: rnd(.62, .78), pri: 8 }); ctx.A.play?.('foley/cloth_big', { p: f.pos.clone(), dB: 2, r: 1.5 }); try { const b = f.body, H = b.wp ? b.wp('head', v) : b.at?.('head', v.set(0, .80, .62), v); if (H) F?.hikari?.(H, [1.5, 1.2, .55], 4, 1.4, .22); } catch { } return 1;
}

// 葦の中の敵は、動く所の葦が割れて見える（九人目の初見「何に斬られたか分からない」、docs/119 §9）。近い三人まで。打つ構えに入った者が居れば三つの席を全部使い、その者から主人公へ向けて葦を寝かせ、体を見せる。目から相手までの線は、部屋12 の sen9（flora.js・yabu.js）が開ける
const D9 = 14, mitsu = [0, .42, .84];
export function kusaWake(ctx, dt) {
  const F = ctx.W.flora; if (!F || !(dt > 0)) return; const K = F.teki9 ??= [0, 1, 2].map(() => new THREE.Vector4(0, -999, 0, 0)), M = F.tekiF9 ??= [null, null, null], P = ctx.P; let utsu = null, ud = D9; const A = F.tekiA9 ??= []; A.length = 0;
  for (let i = 0, L = ctx.foes; i < L.length; i++) { const f = L[i]; if (f.dead || f.hid || f.boss || !f.aggro) { f.ks9 = 0; continue; } const d = ctx.near(f, P); if (d > D9) { f.ks9 = 0; continue; } if (!((f.kt9 = (f.kt9 ?? 0) - dt) > 0)) { f.kt9 = .22; f.kf9 = Math.max(fukai(ctx.W, f.pos), d > 1.6 ? fukai(ctx.W, v.copy(f.pos).lerp(P.pos, .5)) : 0); } if (!(f.kf9 > .22)) { f.ks9 = 0; continue; }
    f.kd9 = d; A.push(f); if ((f.ne9 > 0 || f.c && (f.c.hit ? f.t < f.c.hit[1] + .12 : !/hurt|stag|die|down|wall/.test(f.cn || ''))) && d < ud) { utsu = f; ud = d; } const s = Math.hypot(f.pos.x - (f.kx9 ?? f.pos.x), f.pos.z - (f.kz9 ?? f.pos.z)); f.kx9 = f.pos.x; f.kz9 = f.pos.z; f.ks9 = (f.ks9 ?? 0) + s; if (f.ks9 > 1.5) { f.ks9 = 0; ctx.A.play?.('step/grass', { p: f.pos, dB: 5, r: rnd(.74, .9), pri: 6, ref: 4, max: 26, occ: 0 }); } }
  F.utsu9 = utsu; if (!utsu) A.sort((a, b) => a.kd9 - b.kd9);
  for (let i = 0; i < 3; i++) { const k = K[i], f = utsu ?? A[i]; let t = 0; if (f) { const d = Math.max(.01, f.kd9), q = utsu ? Math.min(d * mitsu[i], i * 1.5) / d : 0, x = f.pos.x + (P.pos.x - f.pos.x) * q, z = f.pos.z + (P.pos.z - f.pos.z) * q; if (M[i] !== f || Math.hypot(k.x - x, k.z - z) > 1.2) k.w = Math.min(k.w, .15); M[i] = f; k.x = x; k.z = z; k.y = f.pos.y + 1000; t = utsu ? 1 : .8; } k.w += Math.max(-dt / .8, Math.min(dt / .13, t - k.w)); }
}
