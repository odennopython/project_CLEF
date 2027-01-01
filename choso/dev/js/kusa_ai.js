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
